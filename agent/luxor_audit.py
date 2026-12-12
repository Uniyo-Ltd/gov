"""Deterministic source-loss stress audit for the fixed public edition."""
import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

from agent import editor_desk

WORKER_PATH = Path(__file__).with_name("edition_audit.py")
WORKER_SOURCE = WORKER_PATH.read_text(encoding="utf-8")


def _publisher(url):
    host = url.split('/')[2].lower()
    return {"media.reading.gov.uk": "Reading Borough Council", "www.reading-buses.co.uk": "Reading Buses",
            "www.stagecoachbus.com": "Stagecoach", "pollybillington.org.uk": "Polly Billington"}.get(host)


def _payload(brief):
    stories = []
    for case_id, _, _ in editor_desk.CASES:
        required = editor_desk.REQUIRED[case_id]
        heading = "Reading" if case_id == "reading-22" else "East Thanet"
        title = "Reading Pink 22" if case_id == "reading-22" else "Thanet 44"
        if not isinstance(brief, str) or f"## {heading}" not in brief:
            raise ValueError("edition validation failed")
        sources = []
        for _, date, url in required:
            publisher = _publisher(url)
            if (not publisher or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date)
                    or url not in brief or date not in brief or not url.startswith("https://")):
                raise ValueError("edition validation failed")
            sources.append({"publisher": publisher, "date": date, "url": url})
        stories.append({"title": title, "sources": sources, "minimum": len(required),
                        "correction": "Withhold the correction until required independent source support is restored."})
    if len(editor_desk.CASES) != 2 or set(editor_desk.REQUIRED) != {"reading-22", "thanet-44"}:
        raise ValueError("edition validation failed")
    return {"stories": stories}


def _result(payload):
    result = subprocess.run([sys.executable, str(WORKER_PATH)], input=json.dumps(payload), text=True,
                            capture_output=True, check=True, timeout=5,
                            env={"PATH": os.defpath, "LANG": "C.UTF-8"})
    value = json.loads(result.stdout)
    publishers = sorted({s["publisher"] for story in payload["stories"] for s in story["sources"]})
    expected = {"rows": []}
    for publisher in publishers:
        affected = []
        for story in payload["stories"]:
            remaining = [s for s in story["sources"] if s["publisher"] != publisher]
            if len(remaining) < story["minimum"]:
                affected.append({"story": story["title"], "remaining": len(remaining), "withhold": story["correction"]})
        expected["rows"].append({"publisher": publisher, "affected": affected})
    if value != expected:
        raise ValueError("worker result invalid")
    return value


def _render(value, local, reference=None):
    lines = ["Local source-loss simulation, not Luxor" if local else "Luxor isolated audit"]
    if reference:
        lines.extend((f"Audit time {datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')} UTC",
                      f"Reference {reference}"))
    lines.append("Hypothetical outage. This does not mean a source is currently unavailable.")
    for row in value["rows"]:
        for item in row["affected"]:
            case_id = "reading-22" if item["story"] == "Reading Pink 22" else "thanet-44"
            restore = " ".join(f"{date} {url}" for _, date, url in editor_desk.REQUIRED[case_id]
                               if _publisher(url) == row["publisher"])
            lines.append(f"{item['story']} if {row['publisher']} is unavailable")
            lines.append(f"Withhold correction. Restore support from {restore}")
        if not row["affected"]:
            lines.append(f"No story falls below its required source count if {row['publisher']} is unavailable.")
    text = "\n".join(lines)
    if len(text) > 2800:
        raise ValueError("audit output exceeds limit")
    return text


async def audit_edition(*, live: bool = False) -> str:
    try:
        payload = _payload(await editor_desk.build_brief())
        local = await asyncio.to_thread(_result, payload)
        if not live:
            return _render(local, True)
        key = os.environ.get("LUXOR_API_KEY")
        if not key:
            raise ValueError("LUXOR_API_KEY required")
        from luxor_ai import AsyncSandbox, CommandResult
        reference = uuid.uuid4().hex[:12]
        sandbox_name = f"westminster-audit-{reference}"
        sb = await AsyncSandbox.create(api_key=key, name=sandbox_name, cpu_cores=1,
            memory_mb=1024, disk_size_gb=5, max_duration=120, allow_inbound=False,
            allow_outbound=False, disable_storage_defaults=True, timeout=30, wait=False)
        async with sb:
            await sb.wait_ready(timeout=45)
            result = await sb.exec("python3", "-c", WORKER_SOURCE, input=json.dumps(payload),
                                   timeout=15, check=False, max_output_bytes=8192)
            if not isinstance(result, CommandResult) or not result.ok or result.stdout_truncated:
                raise ValueError("remote command failed")
            stdout = result.stdout.decode("utf-8") if isinstance(result.stdout, bytes) else result.stdout
        remote = json.loads(stdout)
        if json.dumps(remote, sort_keys=True, separators=(",", ":")) != json.dumps(local, sort_keys=True, separators=(",", ":")):
            raise ValueError("remote audit mismatch")
        return _render(remote, False, reference)
    except Exception:
        raise ValueError("edition audit failed") from None


async def _main():
    parser = argparse.ArgumentParser(allow_abbrev=False)
    parser.add_argument("--live", action="store_true")
    args = parser.parse_args()
    try:
        print(await audit_edition(live=args.live))
    except ValueError:
        print("Audit unavailable; no result was produced.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(_main()))
