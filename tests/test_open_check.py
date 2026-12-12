"""Automated checks of claims about any MP. Parliament APIs and the model are mocked; no network."""
import asyncio
import importlib
import json
import os
import unittest
from unittest.mock import AsyncMock, Mock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import ChatMessage, TextContent

oc = importlib.import_module("agent.open_check")
chat = importlib.import_module("agent.uagents_chat")
evidence = importlib.import_module("agent.evidence_agent")
proto = importlib.import_module("agent.evidence_protocol")
nebius = importlib.import_module("agent.nebius_compose")

POLLY = chat.find_member("Polly Billington")
VOTE = {"kind": "Commons vote", "date": "2025-09-10", "label": "Commons vote: Bus Services (No.2) Bill: Third Reading",
        "title": "Bus Services (No.2) Bill: Third Reading", "body": "Voted for (Aye) on 'Bus Services (No.2) Bill: Third Reading'.",
        "url": "https://votes.parliament.uk/votes/commons/division/2118"}
SPEECH = {"kind": "Hansard speech", "date": "2026-01-05", "label": "Hansard: Free Bus Travel: Over-60s",
          "title": "Free Bus Travel: Over-60s", "body": "Bus services matter to Ramsgate residents.",
          "url": "https://hansard.parliament.uk/Commons/2026-01-05/debates/B84513B0-9668-4082-B440-DCFB18F22112/FreeBusTravelOver-60s"}
OFF_TOPIC = {"kind": "Hansard speech", "date": "2026-02-01", "label": "Hansard: Fisheries", "title": "Fisheries",
             "body": "Fishing quotas.", "url": "https://hansard.parliament.uk/Commons/2026-02-01/debates/x/Fisheries"}


class TermTests(unittest.TestCase):
    def test_drops_name_seat_verbs_and_keeps_topic(self):
        self.assertEqual(oc.topic_terms("Polly Billington voted for the Bus Services Bill in East Thanet", POLLY),
                         ["bus", "services", "bill"])
        self.assertEqual(oc.topic_terms("Polly Billington campaigned against Heathrow expansion", POLLY),
                         ["heathrow", "expansion"])
        self.assertEqual(oc.topic_terms("Polly Billington is the MP for East Thanet", POLLY), [])


class GatherTests(unittest.TestCase):
    def test_ranks_relevant_records_and_drops_off_topic(self):
        with patch.object(oc, "hansard", return_value=[SPEECH, OFF_TOPIC]), patch.object(oc, "votes", return_value=[VOTE]), \
                patch.object(oc, "written", return_value=[]):
            rows = oc.gather(POLLY, ["bus", "services", "bill"])
        self.assertEqual([r["url"] for r in rows], [VOTE["url"], SPEECH["url"]])

    def test_source_outage_is_tolerated(self):
        with patch.object(oc, "hansard", side_effect=OSError("down")), patch.object(oc, "votes", return_value=[VOTE]), \
                patch.object(oc, "written", side_effect=TimeoutError()):
            rows = oc.gather(POLLY, ["bus", "services"])
        self.assertEqual([r["url"] for r in rows], [VOTE["url"]])

    def test_hansard_parser_validates_rows(self):
        payload = {"Results": [
            {"MemberId": POLLY["id"], "DebateSectionExtId": "B84513B0-9668-4082-B440-DCFB18F22112",
             "SittingDate": "2026-01-05T00:00:00", "DebateSection": "Free Bus Travel: Over-60s", "ContributionTextFull": "Bus"},
            {"MemberId": 1, "DebateSectionExtId": "B84513B0-9668-4082-B440-DCFB18F22112", "SittingDate": "2026-01-05"},
            {"MemberId": POLLY["id"], "DebateSectionExtId": "../evil", "SittingDate": "2026-01-05"}]}
        with patch.object(oc, "_get", return_value=payload):
            rows = oc.hansard(POLLY["id"], "bus")
        self.assertEqual(len(rows), 1)
        self.assertTrue(rows[0]["url"].startswith("https://hansard.parliament.uk/Commons/2026-01-05/debates/B84513B0"))


class CheckAndRenderTests(unittest.TestCase):
    def run_check(self, rows, model_payload=None, key="test-key"):
        post = patch.object(nebius, "_post", return_value={"choices": [{"message": {"content": json.dumps(model_payload)}}]}) \
            if model_payload else patch.object(nebius, "_post", side_effect=TimeoutError())
        with patch.dict(os.environ, {"NEBIUS_API_KEY": key}), patch.object(oc, "gather", return_value=rows), post:
            return oc.check("Polly Billington voted for the Bus Services Bill", POLLY)

    def test_model_verdict_with_cited_records(self):
        result = self.run_check([VOTE, SPEECH], {"answer": "She voted for the Bill at Third Reading [E1].", "verdict": "supported",
                                                 "corrected": "Polly Billington voted for the Bus Services (No.2) Bill at Third Reading.",
                                                 "evidence_ids": ["E1"], "limits": "A vote is not the outcome."})
        text = oc.render(result)
        self.assertIn("Automated check · Ms Polly Billington", text)
        self.assertIn("Verdict: supported", text)
        self.assertIn("[E1] Commons vote: Bus Services (No.2) Bill: Third Reading (2025-09-10): https://votes.parliament.uk/", text)
        self.assertIn("not a reviewed case", text)
        self.assertIn("Nebius Token Factory", text)

    def test_without_model_lists_records_but_gives_no_verdict(self):
        text = oc.render(self.run_check([VOTE], key=""))
        self.assertIn("Verdict: not verified automatically", text)
        self.assertIn("votes.parliament.uk", text)

    def test_model_failure_falls_back_to_records(self):
        self.assertIn("not verified automatically", oc.render(self.run_check([VOTE])))

    def test_nothing_found_is_not_false(self):
        text = oc.render(self.run_check([]))
        self.assertIn("That does not make the claim false", text)
        self.assertNotIn("Verdict: contradicted", text)


class AgentIntegrationTests(unittest.TestCase):
    def test_evidence_agent_runs_open_check_only_without_a_reviewed_case(self):
        fake = {"mode": "open", "member": {"id": POLLY["id"], "name": POLLY["name"], "seat": POLLY["seat"]},
                "terms": ["bus"], "evidence": [], "body": None}
        req = proto.EvidenceRequest(request_id="r", question="Polly Billington voted for the Bus Services Bill",
                                    member_id=POLLY["id"], open_check=True)
        with patch.object(chat, "check_claim", return_value=None), patch.object(oc, "check", return_value=fake) as run:
            response = asyncio.run(evidence.gather_evidence(req))
        self.assertEqual(response.result["mode"], "open")
        run.assert_called_once()
        with patch.object(chat, "check_claim", return_value={"status": "checked", "sources": []}), \
                patch.object(oc, "check") as run:
            asyncio.run(evidence.gather_evidence(req))
        run.assert_not_called()

    def test_chat_shows_open_check_from_evidence_agent(self):
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            with patch.dict(os.environ, {"UAGENT_SEED": "test-only-seed-do-not-use"}), \
                    patch.object(chat.Agent, "include", lambda a, p, publish_manifest=False: a._signed_message_handlers.update(p._signed_message_handlers)):
                agent = chat.create_agent()
        finally:
            loop.close()
            asyncio.set_event_loop(None)
        handler = next(f for f in agent._signed_message_handlers.values() if f.__name__ == "handle_message")
        result = {"mode": "open", "member": {"id": POLLY["id"], "name": POLLY["name"], "seat": POLLY["seat"], "party": "Labour"},
                  "terms": ["bus"], "evidence": [], "body": None}

        class Ctx:
            session = uuid4()
            send = AsyncMock()
            logger = Mock()

        async def respond(address, request, response_type, timeout):
            self.assertTrue(request.open_check)
            self.assertEqual(timeout, chat.OPEN_CHECK_EVIDENCE_TIMEOUT)
            return proto.EvidenceResponse(request_id=request.request_id, result=result), None

        ctx = Ctx()
        ctx.send_and_receive = AsyncMock(side_effect=respond)
        with patch.dict(os.environ, {"EVIDENCE_AGENT_ADDRESS": "agent1q" + "e" * 58, "NEBIUS_API_KEY": ""}):
            asyncio.run(handler(ctx, "sender", ChatMessage(content=[TextContent(
                type="text", text="Polly Billington voted for the Bus Services Bill")])))
        text = ctx.send.await_args_list[-1].args[1].text()
        self.assertIn("Automated check · Ms Polly Billington", text)
        self.assertIn("Checked by Westminster Evidence Agent", text)




class ReviewedCaseGuardTests(unittest.TestCase):
    def test_reviewed_case_only_answers_its_own_topic(self):
        thanet = {"status": "checked", "caseId": "thanet-44"}
        reading = {"status": "checked", "caseId": "reading-22"}
        self.assertTrue(chat.reviewed_case_applies("Polly Billington got a bus every 30 minutes on the 44", thanet))
        self.assertTrue(chat.reviewed_case_applies("Did the Pink 22 get cancelled?", reading))
        self.assertFalse(chat.reviewed_case_applies("Polly Billington voted against the Bus Services Bill", thanet))
        self.assertFalse(chat.reviewed_case_applies("Matt Rodda never spoke about road safety", reading))
        self.assertTrue(chat.reviewed_case_applies("anything", None))

    def test_evidence_agent_ignores_off_topic_reviewed_case_and_runs_open_check(self):
        fake = {"mode": "open", "member": {"id": POLLY["id"], "name": POLLY["name"], "seat": POLLY["seat"]},
                "terms": ["bus"], "evidence": [], "body": None}
        req = proto.EvidenceRequest(request_id="r", question="Polly Billington voted against the Bus Services Bill",
                                    member_id=POLLY["id"], open_check=True)
        with patch.object(chat, "check_claim", return_value={"status": "checked", "caseId": "thanet-44", "sources": []}), \
                patch.object(oc, "check", return_value=fake) as run:
            response = asyncio.run(evidence.gather_evidence(req))
        run.assert_called_once()
        self.assertEqual(response.result["mode"], "open")


if __name__ == "__main__":
    unittest.main()
