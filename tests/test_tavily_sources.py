"""Tavily source rechecks in the Evidence Agent. Tavily is mocked; no key or network is used."""
import asyncio
import importlib
import json
import os
import unittest
from unittest.mock import patch

tavily = importlib.import_module("agent.tavily_sources")
evidence = importlib.import_module("agent.evidence_agent")
proto = importlib.import_module("agent.evidence_protocol")
chat = importlib.import_module("agent.uagents_chat")

READING_BUSES = tavily.CANONICAL["reading-buses-2026-07-15"][0]
READING_COUNCIL = tavily.CANONICAL["reading-council-2026-07-15"][0]
GOOD_PAGE = "Pink 22 will continue with a new timetable from Monday 20 July; continuation agreed."
VERDICT = {"status": "checked", "caseId": "reading-22", "answer": "Continued.", "findings": [],
           "correctedCopy": "It continued.", "limitations": [], "sourceStatus": "snapshot",
           "sources": [{"id": "reading-buses-2026-07-15", "url": READING_BUSES, "date": "2026-07-15", "label": "Buses"},
                       {"id": "reading-council-2026-07-15", "url": READING_COUNCIL, "date": "2026-07-15", "label": "Council"}]}


class FakeResponse:
    def __init__(self, payload):
        self.body = json.dumps(payload).encode()

    def read(self, *_):
        return self.body

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def tavily_returns(pages: dict, failed=()):
    payload = {"results": [{"url": u, "raw_content": t} for u, t in pages.items()],
               "failed_results": [{"url": u, "error": "Failed to fetch url"} for u in failed]}
    return patch.object(tavily, "urlopen", return_value=FakeResponse(payload))


class TavilySourceTests(unittest.TestCase):
    def setUp(self):
        tavily._cache.clear()
        self.env = patch.dict(os.environ, {"TAVILY_API_KEY": "tvly-test"})
        self.env.start()

    def tearDown(self):
        self.env.stop()

    def test_only_canonical_urls_are_sent_and_statuses_assigned(self):
        with tavily_returns({READING_BUSES: GOOD_PAGE, READING_COUNCIL: "unrelated page"}) as opened:
            tavily.refresh(["reading-buses-2026-07-15", "reading-council-2026-07-15", "not-a-source"])
        sent = json.loads(opened.call_args.args[0].data)
        self.assertEqual(sorted(sent["urls"]), sorted([READING_BUSES, READING_COUNCIL]))
        self.assertEqual(sent["extract_depth"], "advanced")
        checks = {c["id"]: c["status"] for c in tavily.cached_checks(VERDICT["sources"])}
        self.assertEqual(checks, {"reading-buses-2026-07-15": "confirmed", "reading-council-2026-07-15": "changed"})

    def test_unreachable_page(self):
        with tavily_returns({}, failed=[READING_BUSES]):
            tavily.refresh(["reading-buses-2026-07-15"])
        self.assertEqual(tavily.cached_checks(VERDICT["sources"])[0]["status"], "unreachable")

    def test_mismatched_url_for_known_id_is_ignored(self):
        with tavily_returns({READING_BUSES: GOOD_PAGE}):
            tavily.refresh(["reading-buses-2026-07-15"])
        spoofed = [{"id": "reading-buses-2026-07-15", "url": "https://evil.example/"}]
        self.assertEqual(tavily.cached_checks(spoofed), [])
        self.assertEqual(tavily.stale_ids(spoofed), [])

    def test_stale_ids(self):
        self.assertEqual(tavily.stale_ids(VERDICT["sources"]),
                         ["reading-buses-2026-07-15", "reading-council-2026-07-15"])

    def test_disabled_without_key(self):
        with patch.dict(os.environ, {"TAVILY_API_KEY": ""}):
            self.assertFalse(tavily.enabled())


class EvidenceAgentTavilyTests(unittest.TestCase):
    def setUp(self):
        tavily._cache.clear()

    def run_gather(self, env):
        async def go():
            with patch.dict(os.environ, env), patch.object(chat, "check_claim", return_value=VERDICT), \
                    patch.object(evidence, "_refresh_in_background") as refresh:
                response = await evidence.gather_evidence(
                    proto.EvidenceRequest(request_id="r", question="Pink 22 cancelled?", member_id=4654))
                return response, refresh
        return asyncio.run(go())

    def test_attaches_cached_checks_and_refreshes_stale(self):
        with patch.dict(os.environ, {"TAVILY_API_KEY": "tvly-test"}), \
                tavily_returns({READING_BUSES: GOOD_PAGE}, failed=[READING_COUNCIL]):
            tavily.refresh(["reading-buses-2026-07-15"])
        response, refresh = self.run_gather({"TAVILY_API_KEY": "tvly-test"})
        self.assertEqual([c["id"] for c in response.result["liveSourceChecks"]], ["reading-buses-2026-07-15"])
        refresh.assert_called_once_with(["reading-council-2026-07-15"])

    def test_no_key_no_checks(self):
        response, refresh = self.run_gather({"TAVILY_API_KEY": ""})
        self.assertNotIn("liveSourceChecks", response.result)
        refresh.assert_not_called()


class ChatLiveNoteTests(unittest.TestCase):
    def test_note_text(self):
        note = chat.live_check_note({"liveSourceChecks": [
            {"id": "reading-buses-2026-07-15", "status": "confirmed", "checked": "2026-12-12 15:00 UTC"},
            {"id": "reading-council-2026-07-15", "status": "unreachable", "checked": "2026-12-12 15:00 UTC"}]})
        self.assertIn("Live source check via Tavily (2026-12-12 15:00 UTC): 1/2 sources confirmed", note)
        self.assertIn("reading council unreachable", note)
        self.assertIn("dated snapshot", note)

    def test_rejects_malformed_checks(self):
        self.assertEqual(chat.live_check_note({"liveSourceChecks": [{"id": 3, "status": "hacked"}]}), "")
        self.assertEqual(chat.live_check_note({}), "")


if __name__ == "__main__":
    unittest.main()
