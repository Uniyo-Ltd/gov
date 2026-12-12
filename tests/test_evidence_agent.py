"""Westminster Evidence Agent and the chat agent's use of it. No network is used."""
import asyncio
import importlib
import os
import unittest
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import ChatMessage, EndSessionContent, TextContent

evidence = importlib.import_module("agent.evidence_agent")
proto = importlib.import_module("agent.evidence_protocol")
chat = importlib.import_module("agent.uagents_chat")

EVIDENCE_ADDRESS = "agent1q" + "a" * 58
CHECKED = {"status": "checked", "caseId": "reading-22", "answer": "Pink 22 continued on a revised timetable.",
           "findings": [{"phrase": "cancelled", "verdict": "contradicted", "reason": "Route continued"}],
           "correctedCopy": "Pink 22 continued from 20 July 2026.", "limitations": ["Dated snapshot."],
           "sources": [{"id": "council", "label": "Council", "url": "https://council.example/", "date": "2026-07-15"}],
           "sourceStatus": "snapshot", "mode": "offline"}


def build(create, env):
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        def include_without_publishing(agent, protocol, publish_manifest=False):
            agent._signed_message_handlers.update(protocol._signed_message_handlers)
            agent._unsigned_message_handlers.update(protocol._unsigned_message_handlers)

        with patch.dict(os.environ, env), patch("uagents.Agent.include", include_without_publishing):
            return create()
    finally:
        loop.close()
        asyncio.set_event_loop(None)


def handler_named(agent, name):
    return next(fn for fn in agent._signed_message_handlers.values() if fn.__name__ == name)


class Ctx:
    def __init__(self):
        self.session = uuid4()
        self.send = AsyncMock()
        self.send_and_receive = AsyncMock()
        self.logger = unittest.mock.Mock()


class EvidenceAgentTests(unittest.TestCase):
    def setUp(self):
        self.agent = build(evidence.create_agent, {"EVIDENCE_AGENT_SEED": "test-only-evidence-seed"})
        self.handle = handler_named(self.agent, "handle_request")

    def ask(self, request, sender="agent1qchat", env=None):
        ctx = Ctx()
        with patch.dict(os.environ, env or {"EVIDENCE_ALLOWED_SENDERS": ""}):
            asyncio.run(self.handle(ctx, sender, request))
        return ctx.send.await_args.args[1]

    def test_requires_its_own_seed(self):
        with patch.dict(os.environ, {"EVIDENCE_AGENT_SEED": ""}), self.assertRaises(RuntimeError):
            evidence.create_agent()

    def test_returns_checker_result_with_same_request_id(self):
        with patch.object(chat, "check_claim", return_value=CHECKED) as checker:
            reply = self.ask(proto.EvidenceRequest(request_id="r1", question="Was the Pink 22 cancelled?", member_id=4654))
        self.assertIsInstance(reply, proto.EvidenceResponse)
        self.assertEqual((reply.request_id, reply.error), ("r1", ""))
        self.assertEqual(reply.result["caseId"], "reading-22")
        checker.assert_called_once_with("Was the Pink 22 cancelled?", 4654)

    def test_no_matching_claim_is_not_an_error(self):
        with patch.object(chat, "check_claim", return_value=None):
            reply = self.ask(proto.EvidenceRequest(request_id="r2", question="Tell me about Rachel Blake"))
        self.assertEqual((reply.result, reply.error), (None, ""))

    def test_allowlist_rejects_unknown_senders(self):
        with patch.object(chat, "check_claim") as checker:
            reply = self.ask(proto.EvidenceRequest(request_id="r3", question="Pink 22"), sender="agent1qstranger",
                             env={"EVIDENCE_ALLOWED_SENDERS": "agent1qchat"})
        self.assertEqual(reply.error, "sender not allowed")
        checker.assert_not_called()

    def test_live_questions_included_when_asked(self):
        rows = [{"date": "2026-12-04", "heading": "Buses", "department": "DfT", "answered": None,
                 "url": "https://questions-statements.parliament.uk/x"}]
        with patch.object(chat, "check_claim", return_value=None), \
                patch.object(chat, "live_written_questions", return_value=rows):
            reply = self.ask(proto.EvidenceRequest(request_id="r4", question="Rodda", member_id=4654, include_live=True))
        self.assertEqual(reply.live_questions, rows)

    def test_rate_limit(self):
        quota = evidence.SenderQuota(per_minute=2)
        self.assertEqual([quota.allow("a", 0), quota.allow("a", 1), quota.allow("a", 2), quota.allow("b", 2)],
                         [True, True, False, True])


class ChatUsesEvidenceAgentTests(unittest.TestCase):
    def setUp(self):
        self.agent = build(chat.create_agent, {"UAGENT_SEED": "test-only-seed-do-not-use"})
        self.handle = handler_named(self.agent, "handle_message")

    def ask(self, text, env, respond=None, local=None):
        ctx = Ctx()
        if respond is not None:
            ctx.send_and_receive.side_effect = respond
        message = ChatMessage(content=[TextContent(type="text", text=text)])
        with patch.dict(os.environ, env), patch.object(chat, "check_claim", return_value=local) as checker:
            asyncio.run(self.handle(ctx, "sender", message))
        reply = ctx.send.await_args_list[-1].args[1]
        return ctx, checker, reply

    def test_asks_evidence_agent_and_credits_it(self):
        async def respond(address, request, response_type, timeout):
            self.assertEqual(address, EVIDENCE_ADDRESS)
            self.assertIsInstance(request, proto.EvidenceRequest)
            self.assertEqual(request.member_id, 4654)
            self.assertIn(timeout, (chat.EVIDENCE_TIMEOUT, chat.OPEN_CHECK_EVIDENCE_TIMEOUT))
            self.assertTrue(request.open_check)  # a claim about a named MP asks for the open check too
            return proto.EvidenceResponse(request_id=request.request_id, result=CHECKED), None

        ctx, checker, reply = self.ask("Was the Pink 22 in Reading Central cancelled?",
                                       {"EVIDENCE_AGENT_ADDRESS": EVIDENCE_ADDRESS}, respond)
        checker.assert_not_called()
        text = reply.text()
        self.assertIn("Corrected copy", text)
        self.assertIn("Checked by Westminster Evidence Agent (agent1qaaaaa", text)
        self.assertTrue(any(isinstance(item, EndSessionContent) for item in reply.content))

    def test_falls_back_locally_when_evidence_agent_times_out(self):
        async def respond(*args, **kwargs):
            return None, None

        ctx, checker, reply = self.ask("Was the Pink 22 in Reading Central cancelled?",
                                       {"EVIDENCE_AGENT_ADDRESS": EVIDENCE_ADDRESS}, respond, local=CHECKED)
        checker.assert_called_once()
        self.assertIn("Corrected copy", reply.text())
        self.assertNotIn("Checked by Westminster Evidence Agent", reply.text())

    def test_ignores_reply_for_a_different_request(self):
        async def respond(address, request, response_type, timeout):
            return proto.EvidenceResponse(request_id="someone-else", result=CHECKED), None

        ctx, checker, reply = self.ask("Was the Pink 22 in Reading Central cancelled?",
                                       {"EVIDENCE_AGENT_ADDRESS": EVIDENCE_ADDRESS}, respond, local=CHECKED)
        checker.assert_called_once()
        self.assertNotIn("Checked by Westminster Evidence Agent", reply.text())

    def test_not_configured_means_no_agent_call(self):
        ctx, checker, reply = self.ask("Was the Pink 22 in Reading Central cancelled?",
                                       {"EVIDENCE_AGENT_ADDRESS": ""}, local=CHECKED)
        ctx.send_and_receive.assert_not_called()
        checker.assert_called_once()

    def test_invalid_address_is_ignored(self):
        ctx, checker, reply = self.ask("Was the Pink 22 in Reading Central cancelled?",
                                       {"EVIDENCE_AGENT_ADDRESS": "https://evil.example"}, local=CHECKED)
        ctx.send_and_receive.assert_not_called()


if __name__ == "__main__":
    unittest.main()
