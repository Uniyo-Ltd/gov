"""Opt-in live UK Parliament lookups in the chat agent (CIVIC_LIVE_PARLIAMENT=1). No network is used."""
import asyncio
import importlib.util
import io
import json
import os
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import ChatMessage, EndSessionContent, TextContent

MODULE_PATH = Path(__file__).resolve().parents[1] / "agent" / "uagents_chat.py"
spec = importlib.util.spec_from_file_location("uagents_chat_live", MODULE_PATH)
chat = importlib.util.module_from_spec(spec)
spec.loader.exec_module(chat)


def api_payload(*rows):
    return {"totalResults": len(rows), "results": [{"value": row} for row in rows]}


ROW_NEW = {"askingMemberId": 4654, "uin": "49764", "dateTabled": "2026-12-04T00:00:00", "heading": "Buses: Reading",
           "answeringBodyName": "Department for Transport", "dateAnswered": "2026-12-09T00:00:00"}
ROW_OLD = {"askingMemberId": 4654, "uin": "125931", "dateTabled": "2026-04-10T00:00:00", "heading": "Rail Fares",
           "answeringBodyName": "Department for Transport", "dateAnswered": None}


class FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def serve(payload):
    return patch.object(chat, "urlopen", return_value=FakeResponse(json.dumps(payload).encode()))


class LiveQuestionTests(unittest.TestCase):
    def setUp(self):
        chat._live_cache.clear()

    def test_parses_sorts_and_links_rows(self):
        with serve(api_payload(ROW_OLD, ROW_NEW)) as opened:
            rows = chat.live_written_questions(4654)
        request = opened.call_args.args[0]
        self.assertIn("askingMemberId=4654", request.full_url)
        self.assertIn("tabledWhenFrom=2024-07-04", request.full_url)
        self.assertEqual(opened.call_args.kwargs["timeout"], chat.LIVE_TIMEOUT)
        self.assertEqual([row["date"] for row in rows], ["2026-12-04", "2026-04-10"])
        self.assertEqual(rows[0]["url"], "https://questions-statements.parliament.uk/written-questions/detail/2026-12-04/49764")
        self.assertEqual(rows[0]["answered"], "2026-12-09")
        self.assertIsNone(rows[1]["answered"])

    def test_drops_other_members_and_malformed_rows(self):
        other = {**ROW_NEW, "askingMemberId": 5123}
        bad_uin = {**ROW_NEW, "uin": "../../evil"}
        bad_date = {**ROW_NEW, "dateTabled": "yesterday"}
        with serve(api_payload(other, bad_uin, bad_date, ROW_OLD)):
            rows = chat.live_written_questions(4654)
        self.assertEqual([row["url"].rsplit("/", 1)[-1] for row in rows], ["125931"])

    def test_results_are_cached_per_member(self):
        with serve(api_payload(ROW_NEW)) as opened:
            chat.live_written_questions(4654)
            chat.live_written_questions(4654)
        self.assertEqual(opened.call_count, 1)

    def test_text_says_activity_is_not_outcome(self):
        text = chat.live_questions_text([{"date": "2026-12-04", "heading": "Buses: Reading", "department": "DfT",
                                          "answered": None, "url": "https://questions-statements.parliament.uk/x"}])
        self.assertIn("live from the UK Parliament API", text)
        self.assertIn("awaiting answer", text)
        self.assertIn("not an outcome", text)
        self.assertEqual(chat.live_questions_text([]), "")


class LiveChatHandlerTests(unittest.TestCase):
    def setUp(self):
        chat._live_cache.clear()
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
            self.handler = next(fn for fn in agent._signed_message_handlers.values() if fn.__name__ == "handle_message")
        finally:
            loop.close()
            asyncio.set_event_loop(None)
            if previous_seed is None:
                os.environ.pop("UAGENT_SEED", None)
            else:
                os.environ["UAGENT_SEED"] = previous_seed

    def ask(self, text, env):
        class ContextSpy:
            session = uuid4()
            send = AsyncMock()

        context = ContextSpy()
        message = ChatMessage(content=[TextContent(type="text", text=text)])
        with patch.dict(os.environ, env), patch.object(chat, "check_claim", return_value=None):
            asyncio.run(self.handler(context, "sender", message))
        reply = context.send.await_args_list[-1].args[1]
        self.assertTrue(any(isinstance(item, EndSessionContent) for item in reply.content))
        return reply.text()

    def test_enabled_adds_live_section_and_keeps_sources(self):
        with serve(api_payload(ROW_NEW)):
            text = self.ask("What has the MP for Reading Central asked recently?",
                            {"CIVIC_LIVE_PARLIAMENT": "1", "CIVIC_ASK_ENDPOINT": ""})
        self.assertIn("Matt Rodda", text)
        self.assertIn("live from the UK Parliament API", text)
        self.assertIn("written-questions/detail/2026-12-04/49764", text)
        self.assertIn("Sources:", text)

    def test_disabled_by_default_makes_no_request(self):
        with patch.object(chat, "urlopen") as opened:
            text = self.ask("What has the MP for Reading Central asked recently?",
                            {"CIVIC_LIVE_PARLIAMENT": "", "CIVIC_ASK_ENDPOINT": ""})
        opened.assert_not_called()
        self.assertNotIn("live from the UK Parliament API", text)

    def test_outage_still_returns_dated_answer(self):
        with patch.object(chat, "urlopen", side_effect=OSError("down")):
            text = self.ask("What has the MP for Reading Central asked recently?",
                            {"CIVIC_LIVE_PARLIAMENT": "1", "CIVIC_ASK_ENDPOINT": ""})
        self.assertIn("Matt Rodda", text)
        self.assertNotIn("live from the UK Parliament API", text)


if __name__ == "__main__":
    unittest.main()
