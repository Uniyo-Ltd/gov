import asyncio
import os
import subprocess
import sys
import unittest
from unittest.mock import AsyncMock, create_autospec, patch

from luxor_ai import AsyncSandbox, CommandResult
from agent import editor_desk, luxor_audit as audit


class LuxorAuditTests(unittest.TestCase):
    def test_offline_source_loss_names_each_publisher_and_withholds(self):
        text = asyncio.run(audit.audit_edition())
        self.assertIn("Local source-loss simulation, not Luxor", text)
        self.assertIn("Hypothetical outage", text)
        self.assertIn("Restore support from", text)
        self.assertEqual(text.count("Withhold correction."), 4)
        rows = editor_desk.REQUIRED
        for publisher in ("Reading Borough Council", "Reading Buses", "Stagecoach", "Polly Billington"):
            line = next(line for line in text.splitlines() if f"if {publisher} is unavailable" in line)
            case_id = "reading-22" if "Pink 22" in line else "thanet-44"
            restore_line = text.splitlines()[text.splitlines().index(line) + 1]
            cited = [url for _, _, url in rows[case_id] if audit._publisher(url) == publisher]
            self.assertTrue(cited)
            self.assertTrue(all(url in restore_line for url in cited))
            self.assertFalse(any(url in restore_line for _, _, url in rows[case_id]
                                 if audit._publisher(url) != publisher))
        self.assertLessEqual(len(text), 2800)

    def test_missing_key_fails_closed(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaisesRegex(ValueError, "edition audit failed"):
                asyncio.run(audit.audit_edition(live=True))

    def sandbox(self):
        sb = create_autospec(AsyncSandbox, instance=True)
        sb.__aenter__.return_value = sb
        sb.__aexit__.return_value = None
        sb.wait_ready.return_value = None
        return sb

    def test_live_uses_async_sdk_api_commandresult_and_closes(self):
        sb = self.sandbox()
        async def run_worker(*argv, **kwargs):
            proc = subprocess.run([sys.executable, str(audit.WORKER_PATH)], input=kwargs["input"],
                                  text=True, capture_output=True, check=True,
                                  env={"PATH": os.defpath, "LANG": "C.UTF-8"})
            return CommandResult(argv=list(argv), exit_code=0, stdout=proc.stdout.encode())
        sb.exec.side_effect = run_worker
        with patch.dict(os.environ, {"LUXOR_API_KEY": "synthetic-test-key"}), \
             patch.object(AsyncSandbox, "create", new=AsyncMock(return_value=sb)) as create:
            text = asyncio.run(audit.audit_edition(live=True))
        create.assert_awaited_once()
        self.assertIn("UTC", text)
        reference = next(line.removeprefix("Reference ") for line in text.splitlines()
                         if line.startswith("Reference "))
        self.assertEqual(create.await_args.kwargs["name"], f"westminster-audit-{reference}")
        self.assertEqual(len(reference), 12)
        sb.__aexit__.assert_awaited_once()
    def test_wait_failure_and_cancellation_close_sandbox(self):
        for cancelled in (False, True):
            sb = self.sandbox()
            sb.wait_ready.side_effect = asyncio.CancelledError if cancelled else RuntimeError("private readiness failure")
            with patch.dict(os.environ, {"LUXOR_API_KEY": "synthetic-test-key"}), \
                 patch.object(AsyncSandbox, "create", new=AsyncMock(return_value=sb)):
                if cancelled:
                    with self.assertRaises(asyncio.CancelledError):
                        asyncio.run(audit.audit_edition(live=True))
                else:
                    with self.assertRaisesRegex(ValueError, "edition audit failed"):
                        asyncio.run(audit.audit_edition(live=True))
            sb.__aexit__.assert_awaited_once()

    def test_failed_or_truncated_or_interrupted_command_is_rejected(self):
        cases = (CommandResult(argv=["python3"], exit_code=1),
                 CommandResult(argv=["python3"], exit_code=0, stdout=b"{}", stdout_truncated=True),
                 CommandResult(argv=["python3"], exit_code=0, stdout=b"{}", timed_out=True),
                 CommandResult(argv=["python3"], exit_code=0, stdout=b"{}", signal="TERM"))
        for result in cases:
            sb = self.sandbox()
            sb.exec.return_value = result
            with patch.dict(os.environ, {"LUXOR_API_KEY": "synthetic-test-key"}), \
                 patch.object(AsyncSandbox, "create", new=AsyncMock(return_value=sb)):
                with self.assertRaisesRegex(ValueError, "edition audit failed"):
                    asyncio.run(audit.audit_edition(live=True))
            sb.__aexit__.assert_awaited_once()
    def test_cli_rejects_abbreviated_flags(self):
        result = subprocess.run([sys.executable, "-m", "agent.luxor_audit", "--l"],
                                text=True, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("unrecognized arguments", result.stderr)

    def test_tampered_edition_fails_closed(self):
        async def changed():
            return "## Reading\n"
        with patch.object(editor_desk, "build_brief", changed):
            with self.assertRaisesRegex(ValueError, "edition audit failed"):
                asyncio.run(audit.audit_edition())


if __name__ == "__main__":
    unittest.main()
