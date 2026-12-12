import asyncio
import importlib.util
import os
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import ChatAcknowledgement, ChatMessage, EndSessionContent, TextContent

PATH = Path(__file__).resolve().parents[1] / "agent" / "uagents_chat.py"
spec = importlib.util.spec_from_file_location("audit_chat_adapter", PATH)
chat = importlib.util.module_from_spec(spec)
spec.loader.exec_module(chat)


class AuditChatTests(unittest.TestCase):
    def sender_address(self):
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            return chat.Agent(name="test", seed="test-only-seed").address
        finally:
            loop.close()
            asyncio.set_event_loop(None)

    def handler(self, args=(), sender=None, key=True):
        sender = sender or self.sender_address()
        env = {"UAGENT_SEED": "test-only-seed", "LUXOR_AUDIT_SENDER": sender}
        if key:
            env["LUXOR_API_KEY"] = "test-only-key"
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            with patch.dict(os.environ, env, clear=False):
                with patch.object(chat.Agent, "include", lambda agent, protocol, publish_manifest=False: agent._signed_message_handlers.update(protocol._signed_message_handlers)):
                    agent = chat.create_agent(luxor_once="--luxor-once" in args)
        finally:
            loop.close()
            asyncio.set_event_loop(None)
        return next(fn for fn in agent._signed_message_handlers.values() if fn.__name__ == "handle_message")

    def context(self):
        return SimpleNamespace(session=uuid4(), send=AsyncMock())

    def run_msg(self, handler, ctx, sender, *texts, msg_id=None):
        msg = ChatMessage(msg_id=msg_id or uuid4(), content=[TextContent(type="text", text=t) for t in texts])
        asyncio.run(handler(ctx, sender, msg))
        return msg

    def response(self, ctx):
        return ctx.send.await_args_list[-1].args[1]

    def test_local_audit_acknowledges_replies_ends_and_clears_pending(self):
        handler, ctx = self.handler(), self.context()
        audit = AsyncMock(return_value="local report")
        pending_question = ChatMessage(content=[TextContent(type="text", text="Does the 44 run every half hour?")])
        with patch.object(chat, "check_claim", return_value={"status": "clarify", "caseId": "thanet-44", "answer": "Which place?"}), patch.dict(sys.modules, {"agent.luxor_audit": SimpleNamespace(audit_edition=audit)}):
            asyncio.run(handler(ctx, "operator", pending_question))
            command = self.run_msg(handler, ctx, "operator", "audit edition")
            reply = self.response(ctx)
            self.assertIsInstance(ctx.send.await_args_list[-2].args[1], ChatAcknowledgement)
            self.assertEqual(reply.text(), "local report")
            self.assertTrue(any(isinstance(c, EndSessionContent) for c in reply.content))
            self.assertEqual(audit.await_args_list, [unittest.mock.call(live=False)])
            # Replayed message is acknowledged but never runs the audit twice.
            asyncio.run(handler(ctx, "operator", command))
        self.assertEqual(audit.await_count, 1)
        self.assertIsInstance(self.response(ctx), ChatAcknowledgement)
        # A follow-up is not prefixed with the cleared case context.
        with patch.object(chat, "check_claim", return_value={"status": "unsupported", "answer": "No match"}) as checker:
            self.run_msg(handler, ctx, "operator", "another question")
        self.assertNotIn("Ramsgate–Canterbury", checker.call_args.args[0])

    def test_live_deny_by_default_sender_and_exact_raw_command(self):
        invalid_sender = self.handler(args=("--luxor-once",), sender="agent1" + "a" * 57)
        audit = AsyncMock(return_value="unexpected")
        with patch.dict(sys.modules, {"agent.luxor_audit": SimpleNamespace(audit_edition=audit)}):
            ctx = self.context()
            self.run_msg(invalid_sender, ctx, "agent1" + "a" * 57, "audit edition live")
            self.assertIn("unavailable", self.response(ctx).text())
            self.assertFalse(audit.called)
            handler = self.handler()
            sender = self.sender_address()
            for invalid in ("audit edition live please", "audit edition\nlive", "audit edition live\x00", " audit edition live", "audit edition live "):
                self.run_msg(handler, ctx, sender, invalid)
            self.run_msg(handler, ctx, sender, "audit edition", "live")
            mixed = ChatMessage(content=[
                TextContent(type="text", text="audit edition live"),
                EndSessionContent(type="end-session"),
            ])
            asyncio.run(handler(self.context(), sender, mixed))
            self.assertFalse(audit.called)
            self.assertFalse(audit.called)

    def test_authorized_live_is_atomic_one_shot_and_failure_consumes(self):
        sender = self.sender_address()
        handler = self.handler(args=("--luxor-once",), sender=sender)
        audit = AsyncMock(side_effect=RuntimeError("private failure detail"))
        with patch.dict(sys.modules, {"agent.luxor_audit": SimpleNamespace(audit_edition=audit)}):
            ctx = self.context()
            self.run_msg(handler, ctx, sender, "audit edition live")
            self.assertIn("could not be completed safely", self.response(ctx).text())
            self.assertEqual(audit.await_args_list, [unittest.mock.call(live=True)])
            self.run_msg(handler, ctx, sender, "audit edition live")
            self.assertIn("unavailable", self.response(ctx).text())
            self.assertEqual(audit.await_count, 1)

    def test_postcode_and_quota_prevent_audit(self):
        sender = self.sender_address()
        handler, ctx = self.handler(args=("--luxor-once",), sender=sender), self.context()
        audit = AsyncMock(return_value="report")
        with patch.dict(sys.modules, {"agent.luxor_audit": SimpleNamespace(audit_edition=audit)}):
            self.run_msg(handler, ctx, sender, "audit edition SW1A 1AA")
            self.assertIn("postcodes", self.response(ctx).text())
            self.assertFalse(audit.called)
            quota = next(cell.cell_contents for cell in handler.__closure__ or () if isinstance(cell.cell_contents, chat.LocalQuota))
            for _ in range(chat.MAX_PER_SENDER_PER_MINUTE - 1):
                quota.allow(sender, chat.time.monotonic())
            self.run_msg(handler, ctx, sender, "audit edition")
            self.assertIn("request limit", self.response(ctx).text())
            self.assertFalse(audit.called)


if __name__ == "__main__":
    unittest.main()
