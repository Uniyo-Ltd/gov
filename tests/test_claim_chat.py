import asyncio
import importlib.util
import json
import os
import subprocess
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement, ChatMessage, EndSessionContent, TextContent, chat_protocol_spec,
)

MODULE_PATH = Path(__file__).resolve().parents[1] / "agent" / "uagents_chat.py"
spec = importlib.util.spec_from_file_location("uagents_chat", MODULE_PATH)
chat = importlib.util.module_from_spec(spec)
spec.loader.exec_module(chat)


class ClaimChatTests(unittest.TestCase):
    def test_protocol_version_and_message_models(self):
        self.assertEqual((chat_protocol_spec.name, chat_protocol_spec.version), ("AgentChatProtocol", "0.3.0"))
        message = ChatMessage(content=[TextContent(type="text", text="question"), EndSessionContent(type="end-session")])
        self.assertEqual(message.text(), "question")

    @patch.object(chat.subprocess, "run")
    def test_claim_cli_json_contract_and_bounded_call(self, run):
        payload = {"status": "checked", "caseId": "reading-22", "answer": "Corrected wording", "mode": "offline",
                   "findings": [], "correctedCopy": "The route continued.", "limitations": [],
                   "sources": [{"id": "council", "label": "Council", "url": "https://example.org", "date": "2026-07-20"}],
                   "sourceStatus": "snapshot"}
        run.return_value = subprocess.CompletedProcess([], 0, json.dumps(payload), "")
        self.assertEqual(chat.check_claim("Pink 22", 4654), payload)
        args, kwargs = run.call_args
        self.assertEqual(args[0][0], "node")
        self.assertEqual(json.loads(kwargs["input"]), {"question": "Pink 22", "memberId": 4654})
        self.assertEqual(kwargs["timeout"], 2)
        self.assertTrue(kwargs["capture_output"])

    @patch.object(chat.subprocess, "run", side_effect=subprocess.TimeoutExpired("node", 2))
    def test_timeout_fails_closed_for_related_claim(self, _run):
        self.assertIsNone(chat.check_claim("Pink 22 was cancelled", 4654))

    def test_sources_are_dated_and_only_https_and_pending_isolation(self):
        result = {"answer": "Correction", "sources": [
            {"label": "Council", "date": "2026-07-20", "url": "https://council.example/"},
            {"label": "Unsafe", "date": "today", "url": "http://invalid.example/"}],
            "findings": [{"phrase": "cancelled", "verdict": "contradicted", "reason": "Route continued"}]}
        answer, links = chat.checked_answer(result)
        self.assertIn("Council (2026-07-20)\nhttps://council.example/", answer)
        self.assertNotIn("invalid.example", answer)
        self.assertIn("cancelled: contradicted", answer)
        self.assertEqual(links, [])
        self.assertNotEqual(chat.pending_key("sender", "session-a"), chat.pending_key("sender", "session-b"))
        self.assertNotEqual(chat.pending_key("sender-a", "session"), chat.pending_key("sender-b", "session"))

    def test_checked_result_without_sources_abstains(self):
        answer, links = chat.checked_answer({"status": "checked", "sourceStatus": "unavailable", "sources": [], "answer": "Unsupported!"})
        self.assertIn("withholding a correction", answer)
        self.assertNotIn("Unsupported", answer)
        self.assertEqual(links, [])

    def test_chat_handler_acknowledges_then_clarifies_and_completes_followup(self):
        previous_seed = os.environ.get("UAGENT_SEED")
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        os.environ["UAGENT_SEED"] = "test-only-seed-do-not-use"
        try:
            def include_without_publishing(agent, protocol, publish_manifest=False):
                agent._signed_message_handlers.update(protocol._signed_message_handlers)
                agent._unsigned_message_handlers.update(protocol._unsigned_message_handlers)

            with patch.object(chat.Agent, "include", include_without_publishing):
                agent = chat.create_agent()
            handler = next(fn for fn in agent._signed_message_handlers.values() if fn.__name__ == "handle_message")
        finally:
            loop.close()
            asyncio.set_event_loop(None)
            if previous_seed is None:
                os.environ.pop("UAGENT_SEED", None)
            else:
                os.environ["UAGENT_SEED"] = previous_seed

        class ContextSpy:
            session = uuid4()
            send = AsyncMock()

        context = ContextSpy()
        clarification = {"status": "clarify", "caseId": "thanet-44", "answer": "Which place and period?",
                         "mode": "offline", "findings": [], "correctedCopy": "", "limitations": [],
                         "sources": [], "sourceStatus": "snapshot"}
        completed = {**clarification, "status": "checked", "answer": "The historical schedule was hourly.",
                     "sources": [{"id": "operator", "label": "Operator", "url": "https://operator.example/",
                                  "date": "2026-09-20"}]}
        first = ChatMessage(content=[TextContent(type="text", text="Does the 44 run every half hour?")])
        followup = ChatMessage(content=[TextContent(type="text", text="Ramsgate, in September 2026")])
        with patch.object(chat, "check_claim", side_effect=[clarification, completed]) as checker:
            asyncio.run(handler(context, "sender", first))
            asyncio.run(handler(context, "sender", followup))
        self.assertEqual(context.send.await_count, 4)
        self.assertIsInstance(context.send.await_args_list[0].args[1], ChatAcknowledgement)
        clarification_reply = context.send.await_args_list[1].args[1]
        self.assertEqual(clarification_reply.text(), "Which place and period?")
        self.assertFalse(any(isinstance(item, EndSessionContent) for item in clarification_reply.content))
        self.assertIn("Ramsgate–Canterbury 44 bus service", checker.call_args_list[1].args[0])
        self.assertEqual(checker.call_args_list[1].args[1], 5123)
        final_reply = context.send.await_args_list[3].args[1]
        self.assertIn("Operator (2026-09-20)\nhttps://operator.example/", final_reply.text())
        self.assertTrue(any(isinstance(item, EndSessionContent) for item in final_reply.content))

    def test_t18_real_claim_roundtrip_and_pending_context_isolation(self):
        previous_seed = os.environ.get("UAGENT_SEED")
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        os.environ["UAGENT_SEED"] = "test-only-seed-do-not-use"
        try:
            def include_without_publishing(agent, protocol, publish_manifest=False):
                agent._signed_message_handlers.update(protocol._signed_message_handlers)
                agent._unsigned_message_handlers.update(protocol._unsigned_message_handlers)

            with patch.object(chat.Agent, "include", include_without_publishing):
                agent = chat.create_agent()
            handler = next(fn for fn in agent._signed_message_handlers.values() if fn.__name__ == "handle_message")
        finally:
            loop.close()
            asyncio.set_event_loop(None)
            if previous_seed is None:
                os.environ.pop("UAGENT_SEED", None)
            else:
                os.environ["UAGENT_SEED"] = previous_seed

        class ContextSpy:
            def __init__(self, session):
                self.session = session
                self.send = AsyncMock()

        context = ContextSpy(uuid4())
        first = ChatMessage(content=[TextContent(type="text", text="Does the 44 run every half hour?")])
        followup = ChatMessage(content=[TextContent(type="text", text="Ramsgate to Canterbury in September 2026")])
        with patch.object(chat.Agent, "include", include_without_publishing):
            asyncio.run(handler(context, "sender-t18", first))
            first_ack = context.send.await_args_list[0].args[1]
            self.assertIsInstance(first_ack, ChatAcknowledgement)
            self.assertEqual(first_ack.acknowledged_msg_id, first.msg_id)
            clarification = context.send.await_args_list[1].args[1]
            self.assertIn("Which", clarification.text())
            self.assertFalse(any(isinstance(item, EndSessionContent) for item in clarification.content))
            # A repeated message id is acknowledged, but must not run another claim check.
            asyncio.run(handler(context, "sender-t18", first))
            self.assertEqual(context.send.await_count, 3)
            self.assertIsInstance(context.send.await_args_list[2].args[1], ChatAcknowledgement)

            # Neither another session nor another sender inherits the pending case.
            other_session = ContextSpy(uuid4())
            other_sender = ContextSpy(context.session)
            other_session_followup = ChatMessage(content=[TextContent(type="text", text=followup.text())])
            other_sender_followup = ChatMessage(content=[TextContent(type="text", text=followup.text())])
            asyncio.run(handler(other_session, "sender-t18", other_session_followup))
            asyncio.run(handler(other_sender, "sender-other", other_sender_followup))
            asyncio.run(handler(context, "sender-t18", followup))

        self.assertEqual(other_session.send.await_args_list[0].args[1].acknowledged_msg_id, other_session_followup.msg_id)
        self.assertEqual(other_sender.send.await_args_list[0].args[1].acknowledged_msg_id, other_sender_followup.msg_id)
        self.assertNotIn("Stagecoach", other_session.send.await_args_list[1].args[1].text())
        self.assertNotIn("Stagecoach", other_sender.send.await_args_list[1].args[1].text())
        final_reply = context.send.await_args_list[-1].args[1]
        self.assertTrue(any(isinstance(item, EndSessionContent) for item in final_reply.content))
        self.assertIn("contradicted", final_reply.text().lower())
        self.assertIn("https://www.stagecoachbus.com/news/south-east/2026/august/thanet-and-dover-network-changes-from-20-september-2026", final_reply.text())
        self.assertIn("Corrected copy\n", final_reply.text())
        reply_text = final_reply.text()
        self.assertIn("Verdict\n", reply_text)
        self.assertIn("Corrected copy\n", reply_text)
        self.assertIn("Sources\n", reply_text)
        self.assertRegex(reply_text, r"Stagecoach.*\(2026")
        self.assertRegex(reply_text, r"\(2026[^)]*\)\nhttps://")

    def test_both_offline_claim_cases_have_readable_sections_and_sources(self):
        for question, member_id, expected_name in (
            ("Did Polly Billington campaign for the 44?", 5123, "Polly Billington"),
            ("What happened to the Pink 22?", 4654, "Reading"),
        ):
            with self.subTest(case=expected_name):
                result = chat.check_claim(question, member_id)
                self.assertIsNotNone(result)
                answer, _ = chat.checked_answer(result)
                self.assertIn("Verdict\n", answer)
                self.assertIn("Corrected copy\n", answer)
                self.assertIn("Sources\n", answer)
                self.assertIn(expected_name, answer)
                self.assertRegex(answer, r"\nhttps://")


if __name__ == "__main__":
    unittest.main()
