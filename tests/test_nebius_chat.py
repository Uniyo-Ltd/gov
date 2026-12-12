"""Nebius Token Factory composition for general MP questions. The model is mocked; no key or network."""
import asyncio
import importlib
import json
import os
import unittest
from unittest.mock import AsyncMock, Mock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import ChatMessage, EndSessionContent, TextContent

chat = importlib.import_module("agent.uagents_chat")
nebius = importlib.import_module("agent.nebius_compose")


def model_reply(payload):
    return patch.object(nebius, "_post", return_value={"choices": [{"message": {"content": json.dumps(payload)}}]})


class NebiusChatTests(unittest.TestCase):
    def setUp(self):
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            def include_without_publishing(agent, protocol, publish_manifest=False):
                agent._signed_message_handlers.update(protocol._signed_message_handlers)

            with patch.dict(os.environ, {"UAGENT_SEED": "test-only-seed-do-not-use"}), \
                    patch.object(chat.Agent, "include", include_without_publishing):
                agent = chat.create_agent()
        finally:
            loop.close()
            asyncio.set_event_loop(None)
        self.handler = next(fn for fn in agent._signed_message_handlers.values() if fn.__name__ == "handle_message")

    def ask(self, text, env):
        class Ctx:
            session = uuid4()
            send = AsyncMock()
            logger = Mock()

        ctx = Ctx()
        base = {"NEBIUS_API_KEY": "test-key", "CIVIC_LIVE_PARLIAMENT": "", "CIVIC_ASK_ENDPOINT": "",
                "EVIDENCE_AGENT_ADDRESS": ""}
        with patch.dict(os.environ, {**base, **env}), patch.object(chat, "check_claim", return_value=None):
            asyncio.run(self.handler(ctx, "sender", ChatMessage(content=[TextContent(type="text", text=text)])))
        reply = ctx.send.await_args_list[-1].args[1]
        self.assertTrue(any(isinstance(item, EndSessionContent) for item in reply.content))
        return reply.text(), ctx

    def test_composed_reply_cites_record_links_only(self):
        with model_reply({"answer": "Rachel Blake is the Labour (Co-op) MP for the seat [E1]. See https://evil.example",
                          "verdict": None, "corrected": None, "evidence_ids": ["E1", "E2"],
                          "limits": "Election results do not show impact."}):
            text, ctx = self.ask("Tell me about Rachel Blake", {})
        self.assertIn("Rachel Blake · MP for Cities of London and Westminster", text)
        self.assertIn("[E1] Parliament members directory: https://members-api.parliament.uk/", text)
        self.assertIn("Nebius Token Factory", text)
        self.assertNotIn("evil.example", text)
        ctx.logger.info.assert_any_call("nebius composed reply: model=%s latency=%ss",
                                        "Qwen/Qwen3-30B-A3B-Instruct-2507", unittest.mock.ANY)

    def test_unknown_evidence_id_falls_back_to_dated_answer(self):
        with model_reply({"answer": "Invented.", "evidence_ids": ["E99"], "limits": ""}):
            text, _ = self.ask("Tell me about Rachel Blake", {})
        self.assertNotIn("Invented", text)
        self.assertNotIn("Nebius Token Factory", text)
        self.assertIn("listed in the current Parliament directory", text)

    def test_timeout_falls_back(self):
        with patch.object(nebius, "_post", side_effect=TimeoutError()):
            text, _ = self.ask("Tell me about Rachel Blake", {})
        self.assertIn("listed in the current Parliament directory", text)

    def test_no_key_never_calls_model(self):
        with patch.object(nebius, "_post") as post:
            text, _ = self.ask("Tell me about Rachel Blake", {"NEBIUS_API_KEY": ""})
        post.assert_not_called()

    def test_verdict_only_for_pasted_statements(self):
        payload = {"answer": "She is the MP [E1].", "verdict": "supported", "corrected": "She is the MP for the seat.",
                   "evidence_ids": ["E1"], "limits": ""}
        with model_reply(payload):
            question_text, _ = self.ask("Tell me about Rachel Blake?", {})
        with model_reply(payload):
            claim_text, _ = self.ask("Rachel Blake is the MP for Cities of London and Westminster", {})
        self.assertNotIn("Verdict:", question_text)
        self.assertIn("Verdict: supported", claim_text)
        self.assertIn("Wording the evidence supports: She is the MP for the seat.", claim_text)

    def test_live_rows_become_evidence(self):
        rows = [{"date": "2026-12-04", "heading": "Heathrow Airport: Construction", "department": "Department for Transport",
                 "answered": "2026-12-09", "url": "https://questions-statements.parliament.uk/written-questions/detail/2026-12-04/49764"}]
        member = chat.find_member("Rachel Blake")
        evidence = chat.grounded_evidence(member, rows)
        live = [e for e in evidence if e["kind"] == "written question (live)"]
        self.assertEqual(live[0]["url"], rows[0]["url"])
        self.assertIn("answered 2026-12-09", live[0]["text"])

    def test_claims_never_go_to_the_model(self):
        verdict = {"status": "checked", "caseId": "reading-22", "answer": "Continued.", "findings": [],
                   "correctedCopy": "It continued.", "limitations": [], "sourceStatus": "snapshot",
                   "sources": [{"id": "c", "label": "Council", "url": "https://council.example/", "date": "2026-07-15"}]}

        class Ctx:
            session = uuid4()
            send = AsyncMock()
            logger = Mock()

        with patch.dict(os.environ, {"NEBIUS_API_KEY": "test-key", "EVIDENCE_AGENT_ADDRESS": ""}), \
                patch.object(chat, "check_claim", return_value=verdict), patch.object(nebius, "_post") as post:
            asyncio.run(self.handler(Ctx(), "s", ChatMessage(content=[TextContent(type="text", text="Pink 22 cancelled?")])))
        post.assert_not_called()


if __name__ == "__main__":
    unittest.main()
