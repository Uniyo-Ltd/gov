"""Westminster Watch Agent and the chat agent's forwarding. Live data is mocked; no network."""
import asyncio
import importlib
import os
import tempfile
import unittest
from datetime import datetime, timezone
from unittest.mock import AsyncMock, Mock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import ChatMessage, EndSessionContent, TextContent

watch = importlib.import_module("agent.watch_agent")
proto = importlib.import_module("agent.watch_protocol")
chat = importlib.import_module("agent.uagents_chat")

USER = "agent1q" + "u" * 58
CHAT_AGENT = "agent1q" + "c" * 58
WATCH_ADDRESS = "agent1q" + "w" * 58
OLD = {"date": "2026-12-04", "heading": "Heathrow Airport: Construction", "department": "DfT", "answered": "2026-12-09",
       "url": "https://questions-statements.parliament.uk/written-questions/detail/2026-12-04/49764"}
NEW = {"date": "2026-12-12", "heading": "Night Buses", "department": "DfT", "answered": None,
       "url": "https://questions-statements.parliament.uk/written-questions/detail/2026-12-12/51000"}


def run(coro):
    return asyncio.run(coro)


class CommandTests(unittest.TestCase):
    def setUp(self):
        self.store = watch.WatchStore(watch.DictStorage())

    def cmd(self, text, rows=(OLD,)):
        with patch.object(chat, "live_written_questions", return_value=list(rows)):
            return run(watch.handle_command(self.store, USER, text))

    def test_watch_sets_baseline_and_shows_latest(self):
        reply = self.cmd("watch Rachel Blake")
        self.assertIn("Following Rachel Blake (Cities of London and Westminster)", reply)
        self.assertIn("Heathrow Airport: Construction", reply)
        member_id = chat.find_member("Rachel Blake")["id"]
        self.assertEqual(self.store.seen()[f"{USER}|{member_id}"], [OLD["url"]])

    def test_duplicate_limit_and_unknown(self):
        self.cmd("watch Rachel Blake")
        self.assertIn("already following", self.cmd("watch Rachel Blake"))
        self.assertIn("couldn't find", self.cmd("watch Nobody Atall"))
        with patch.object(watch, "MAX_MEMBERS_PER_SUBSCRIBER", 1):
            self.assertIn("up to 1 MPs", self.cmd("watch Matt Rodda"))

    def test_whats_new_only_reports_new_questions(self):
        self.cmd("watch Rachel Blake")
        self.assertEqual(self.cmd("what's new", rows=(OLD,)), "Nothing new since you last checked.")
        reply = self.cmd("what's new", rows=(NEW, OLD))
        self.assertIn("Night Buses", reply)
        self.assertNotIn("Heathrow", reply)
        self.assertEqual(self.cmd("what's new", rows=(NEW, OLD)), "Nothing new since you last checked.")

    def test_list_and_unwatch(self):
        self.cmd("watch Rachel Blake")
        self.assertIn("Following: Rachel Blake", self.cmd("my watches"))
        self.assertIn("Stopped following Rachel Blake", self.cmd("unwatch Rachel Blake"))
        self.assertIn("not following anything yet", self.cmd("my watches"))

    def test_advent_sends_todays_door(self):
        with patch.object(watch, "today_door", return_value=next(d for d in chat.ADVENT if str(d["day"]) == "12")):
            reply = self.cmd("advent")
        self.assertIn("Westminster Unwrapped, door 12", reply)
        self.assertIn("Jim Shannon", reply)
        self.assertIn("not proof of an outcome", reply)
        self.assertTrue(self.store.subs()[USER]["advent"])
        self.assertIn("Stopped the daily", self.cmd("stop advent"))

    def test_door_uses_the_websites_illustrated_story(self):
        door = next(d for d in chat.ADVENT if str(d["day"]) == "1")
        text = watch.door_text(door)
        self.assertIn("Westminster Unwrapped, door 1: Firefighter Hero", text)
        self.assertIn("regular checks", text)
        self.assertIn("/mp-directory/christmas/story-1.webp", text)
        self.assertIn("Neil Duncan-Jordan", text)

    def test_door_without_illustration_still_works(self):
        door = next(d for d in chat.ADVENT if str(d["day"]) == "1")
        with patch.object(watch, "illustrated_story", return_value=None):
            text = watch.door_text(door)
        self.assertIn("Westminster Unwrapped, door 1\n", text)
        self.assertNotIn(".webp", text)

    def test_today_door_calendar(self):
        self.assertEqual(str(watch.today_door(datetime(2026, 12, 12, tzinfo=timezone.utc))["day"]), "12")
        self.assertIsNone(watch.today_door(datetime(2026, 12, 25, tzinfo=timezone.utc)))
        self.assertIsNone(watch.today_door(datetime(2026, 11, 30, tzinfo=timezone.utc)))


class UpdateTests(unittest.TestCase):
    def test_interval_check_baselines_then_notifies(self):
        store = watch.WatchStore(watch.DictStorage())
        member_id = chat.find_member("Rachel Blake")["id"]
        store.save_subs({USER: {"members": [member_id], "advent": True, "advent_day": 11}})
        day12 = datetime(2026, 12, 12, 9, tzinfo=timezone.utc)
        with patch.object(chat, "live_written_questions", return_value=[OLD]):
            first = run(watch.collect_updates(store, day12))
        self.assertEqual(len(first), 1)  # only the door; questions just baselined
        self.assertIn("door 12", first[0][1])
        with patch.object(chat, "live_written_questions", return_value=[NEW, OLD]):
            second = run(watch.collect_updates(store, day12))
        self.assertEqual(second[0][0], USER)
        self.assertIn("Night Buses", second[0][1])
        self.assertNotIn("door 12", second[0][1])  # door not repeated the same day

    def test_api_outage_sends_nothing(self):
        store = watch.WatchStore(watch.DictStorage())
        store.save_subs({USER: {"members": [chat.find_member("Rachel Blake")["id"]], "advent": False, "advent_day": 0}})
        with patch.object(chat, "live_written_questions", side_effect=OSError("down")):
            self.assertEqual(run(watch.collect_updates(store)), [])


def build(create, env):
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        def include_without_publishing(agent, protocol, publish_manifest=False):
            agent._signed_message_handlers.update(protocol._signed_message_handlers)

        with patch.dict(os.environ, env), patch("uagents.Agent.include", include_without_publishing):
            return create()
    finally:
        loop.close()
        asyncio.set_event_loop(None)


class Ctx:
    def __init__(self):
        self.session = uuid4()
        self.send = AsyncMock()
        self.send_and_receive = AsyncMock()
        self.logger = Mock()


class AgentHandlerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.agent = build(watch.create_agent, {"WATCH_AGENT_SEED": "test-only-watch-seed",
                                                "WATCH_STORAGE_DIR": self.tmp.name})
        self.forwarded = next(f for f in self.agent._signed_message_handlers.values() if f.__name__ == "handle_forwarded")

    def test_forwarded_requests_need_an_allowed_sender(self):
        ctx = Ctx()
        with patch.dict(os.environ, {"WATCH_ALLOWED_SENDERS": CHAT_AGENT}):
            run(self.forwarded(ctx, "agent1qstranger", proto.WatchRequest(request_id="r", subscriber=USER, text="advent")))
        self.assertEqual(ctx.send.await_args.args[1].error, "sender not allowed")

    def test_storage_stays_out_of_the_repo(self):
        files = os.listdir(self.tmp.name)
        self.assertTrue(any(f.startswith("watch-agent1") for f in files) or files == [])
        ctx = Ctx()
        with patch.dict(os.environ, {"WATCH_ALLOWED_SENDERS": CHAT_AGENT}):
            run(self.forwarded(ctx, CHAT_AGENT, proto.WatchRequest(request_id="r", subscriber=USER, text="advent")))
        self.assertTrue(any(f.startswith("watch-agent1") and f.endswith("_data.json") for f in os.listdir(self.tmp.name)))

    def test_forwarded_request_from_chat_agent(self):
        ctx = Ctx()
        with patch.dict(os.environ, {"WATCH_ALLOWED_SENDERS": CHAT_AGENT}), \
                patch.object(chat, "live_written_questions", return_value=[OLD]):
            run(self.forwarded(ctx, CHAT_AGENT, proto.WatchRequest(request_id="r", subscriber=USER, text="watch Rachel Blake")))
        reply = ctx.send.await_args.args[1]
        self.assertEqual((reply.request_id, reply.error), ("r", ""))
        self.assertIn("Following Rachel Blake", reply.text)


class ChatForwardingTests(unittest.TestCase):
    def setUp(self):
        agent = build(chat.create_agent, {"UAGENT_SEED": "test-only-seed-do-not-use"})
        self.handle = next(f for f in agent._signed_message_handlers.values() if f.__name__ == "handle_message")

    def ask(self, text, env, respond=None):
        ctx = Ctx()
        if respond:
            ctx.send_and_receive.side_effect = respond
        with patch.dict(os.environ, {"NEBIUS_API_KEY": "", "EVIDENCE_AGENT_ADDRESS": "", **env}), \
                patch.object(chat, "check_claim", return_value=None):
            run(self.handle(ctx, USER, ChatMessage(content=[TextContent(type="text", text=text)])))
        return ctx, ctx.send.await_args_list[-1].args[1]

    def test_watch_command_is_forwarded_and_credited(self):
        async def respond(address, request, response_type, timeout):
            self.assertEqual((address, request.subscriber, request.text), (WATCH_ADDRESS, USER, "watch Rachel Blake"))
            return proto.WatchResponse(request_id=request.request_id, text="Following Rachel Blake."), None

        ctx, reply = self.ask("watch Rachel Blake", {"WATCH_AGENT_ADDRESS": WATCH_ADDRESS}, respond)
        self.assertIn("Following Rachel Blake.", reply.text())
        self.assertIn("Handled by Westminster Watch Agent", reply.text())
        self.assertTrue(any(isinstance(i, EndSessionContent) for i in reply.content))

    def test_watch_agent_down(self):
        async def respond(*a, **k):
            return None, None

        _, reply = self.ask("advent", {"WATCH_AGENT_ADDRESS": WATCH_ADDRESS}, respond)
        self.assertIn("watch service isn't reachable", reply.text())

    def test_not_configured_means_normal_answer(self):
        ctx, reply = self.ask("watch Rachel Blake", {"WATCH_AGENT_ADDRESS": ""})
        ctx.send_and_receive.assert_not_called()
        self.assertNotIn("Watch Agent", reply.text())

    def test_command_detection(self):
        for text in ("watch Rachel Blake", "Follow Matt Rodda", "unwatch all", "my watches", "what's new", "advent"):
            self.assertTrue(proto.is_watch_command(text), text)
        for text in ("Was the Pink 22 cancelled?", "Tell me about Rachel Blake", "I watched the debate"):
            self.assertFalse(proto.is_watch_command(text), text)


if __name__ == "__main__":
    unittest.main()
