import asyncio
import unittest
from unittest.mock import patch

from agent import editor_desk as desk


class EditorDeskTests(unittest.TestCase):
    def result(self, case="reading-22"):
        citations = desk.REQUIRED[case]
        findings = (
            [
                {
                    "phrase": "Pink 22 continuation",
                    "verdict": "contradicted",
                    "evidenceIds": [c[0] for c in citations],
                }
            ]
            if case == "reading-22"
            else [
                {"phrase": "44 frequency", "verdict": "contradicted"},
                {"phrase": "sole credit for the link", "verdict": "unsupported"},
            ]
        )
        return {
            "caseId": case,
            "status": "checked",
            "answer": "Reviewed.",
            "correctedCopy": "Corrected.",
            "sources": [{"id": i, "date": d, "url": u} for i, d, u in citations],
            "findings": findings,
        }

    def test_signed_offline_build_returns_both_dated_sections(self):
        text = asyncio.run(desk.build_brief())
        self.assertIn("## Reading", text)
        self.assertIn("## East Thanet", text)
        self.assertIn("2026-07-15", text)
        self.assertIn("https://www.reading-buses.co.uk/pink-22-saved", text)
        self.assertNotIn("service-revisions-mon-20-july", text)
        self.assertIn(
            "https://www.stagecoachbus.com/news/south-east/2026/august/thanet-and-dover-network-changes-from-20-september-2026",
            text,
        )

    def test_refuses_changed_missing_citations_and_wrong_verdicts(self):
        good = self.result()
        self.assertTrue(
            desk._edit(desk.EditorialTask(case_id="reading-22", result=good)).accepted
        )
        for change in (
            lambda r: r["sources"].pop(),
            lambda r: r["sources"][1].update(url="https://wrong.invalid"),
            lambda r: r["sources"][1].update(date="2020-01-01"),
            lambda r: r["findings"][0].update(verdict="supported"),
        ):
            broken = {
                **good,
                "sources": [dict(x) for x in good["sources"]],
                "findings": [dict(x) for x in good["findings"]],
            }
            change(broken)
            self.assertFalse(
                desk._edit(
                    desk.EditorialTask(case_id="reading-22", result=broken)
                ).accepted
            )
        east = self.result("thanet-44")
        self.assertTrue(
            desk._edit(desk.EditorialTask(case_id="thanet-44", result=east)).accepted
        )
        east["findings"][1]["verdict"] = "supported"
        self.assertFalse(
            desk._edit(desk.EditorialTask(case_id="thanet-44", result=east)).accepted
        )

    def test_parallel_builds_keep_results_session_local(self):
        async def research(task):
            return desk.ResearchResult(
                case_id=task.case_id, result=self.result(task.case_id)
            )

        async def run():
            with patch.object(desk, "_research", side_effect=research):
                return await asyncio.gather(desk.build_brief(), desk.build_brief())

        first, second = asyncio.run(run())
        self.assertEqual(first, second)

    def test_rejects_self_sender(self):
        with self.assertRaises(ValueError):
            asyncio.run(
                desk._deliver(
                    desk.RESEARCH_PROTOCOL,
                    desk._RESEARCH_IDENTITY,
                    desk.ResearchTask(
                        case_id="reading-22", question="test", member_id=4654
                    ),
                )
            )

    def test_tampered_signed_message_is_rejected(self):
        wire, signature = desk._signed(
            desk._RESEARCH_IDENTITY,
            desk.ResearchResult(case_id="reading-22", result=self.result()),
        )
        with self.assertRaises(ValueError):
            desk._verified_model(
                desk._RESEARCH_IDENTITY.address,
                wire + b" ",
                signature,
                desk.ResearchResult,
                desk._RESEARCH_IDENTITY,
            )

    def test_failure_withholds_entire_brief(self):
        with patch.object(
            desk,
            "_research",
            side_effect=[
                desk.ResearchResult(case_id="reading-22", result=self.result()),
                desk.ResearchResult(
                    case_id="thanet-44", result={}, error="research failed"
                ),
            ],
        ):
            with self.assertRaises(ValueError):
                asyncio.run(desk.build_brief())


if __name__ == "__main__":
    unittest.main()
