"""Live recheck of the reviewed claim sources through Tavily Extract.

Only the canonical source pages below are ever sent to Tavily, never user text.
Each page is checked for the passages the reviewed verdict relies on (the same
signals as agent/verify-sources.mjs). Results are cached so chat replies stay fast;
the Evidence Agent warms the cache at startup.
"""
from __future__ import annotations

import json
import os
import re
import threading
import time
from datetime import datetime, timezone
from urllib.request import Request, urlopen

TAVILY_EXTRACT_URL = "https://api.tavily.com/extract"
TIMEOUT_S = 20          # advanced extraction takes a few seconds; only used off the reply path
CACHE_TTL_S = 30 * 60

# id -> (url, signals that must all appear in the extracted page)
CANONICAL: dict[str, tuple[str, list[str]]] = {
    "stagecoach-2026-08-24": (
        "https://www.stagecoachbus.com/news/south-east/2026/august/thanet-and-dover-network-changes-from-20-september-2026",
        [r"44", r"hourly|every hour|60 minutes", r"43|half.hour|30.minute"]),
    "billington-2026-09-04": (
        "https://pollybillington.org.uk/2026/09/04/polly-attends-launch-of-new-ramsgate-to-canterbury-bus-link-she-campaigned-for/",
        [r"Ramsgate", r"Canterbury", r"campaign"]),
    "reading-buses-2026-07-15": (
        "https://www.reading-buses.co.uk/pink-22-saved",
        [r"Pink\s*22", r"20 July", r"timetable"]),
    "reading-council-2026-07-15": (
        "https://media.reading.gov.uk/news/council-steps-in-to-save-pink-22",
        [r"Pink\s*22", r"20 July", r"timetable", r"continu(?:e|ation)"]),
}
_URL_TO_ID = {url: source_id for source_id, (url, _) in CANONICAL.items()}
_cache: dict[str, tuple[float, dict]] = {}
_lock = threading.Lock()


def enabled() -> bool:
    return bool(os.environ.get("TAVILY_API_KEY", "").strip())


def _status(source_id: str, content: str | None) -> str:
    if content is None:
        return "unreachable"
    signals = CANONICAL[source_id][1]
    return "confirmed" if all(re.search(s, content, re.I) for s in signals) else "changed"


def _extract(urls: list[str]) -> dict[str, str | None]:
    """url -> extracted text, or None if Tavily could not fetch it. Raises on API errors."""
    request = Request(TAVILY_EXTRACT_URL, method="POST",
                      data=json.dumps({"urls": urls, "extract_depth": "advanced"}).encode(),
                      headers={"Authorization": f"Bearer {os.environ['TAVILY_API_KEY'].strip()}",
                               "Content-Type": "application/json"})
    with urlopen(request, timeout=TIMEOUT_S) as response:
        data = json.loads(response.read(2_000_000))
    found: dict[str, str | None] = {url: None for url in urls}
    for row in data.get("results") or []:
        if isinstance(row, dict) and row.get("url") in found and isinstance(row.get("raw_content"), str):
            found[row["url"]] = row["raw_content"]
    return found


def refresh(source_ids: list[str] | None = None) -> None:
    """Fetch the given (default: all) canonical sources and update the cache. Raises on API errors."""
    ids = [i for i in (source_ids or list(CANONICAL)) if i in CANONICAL]
    if not ids:
        return
    extracted = _extract([CANONICAL[i][0] for i in ids])
    checked = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    with _lock:
        for source_id in ids:
            url = CANONICAL[source_id][0]
            _cache[source_id] = (time.monotonic(), {
                "id": source_id, "url": url, "status": _status(source_id, extracted.get(url)), "checked": checked})


def _source_id(source: object) -> str | None:
    """Canonical id for a verdict source, only if both id/url match the allowlist."""
    if not isinstance(source, dict):
        return None
    source_id = source.get("id") if source.get("id") in CANONICAL else _URL_TO_ID.get(source.get("url"))
    if source_id is None:
        return None
    url = source.get("url")
    return source_id if url in (None, CANONICAL[source_id][0]) else None


def _fresh(source_id: str, now: float) -> dict | None:
    hit = _cache.get(source_id)
    return hit[1] if hit and now - hit[0] < CACHE_TTL_S else None


def cached_checks(sources: list[dict]) -> list[dict]:
    """Fresh cached checks for the canonical sources among a verdict's source list."""
    now, checks, seen = time.monotonic(), [], set()
    with _lock:
        for source in sources or []:
            source_id = _source_id(source)
            if source_id and source_id not in seen and (check := _fresh(source_id, now)):
                checks.append(dict(check))
                seen.add(source_id)
    return checks


def stale_ids(sources: list[dict]) -> list[str]:
    """Canonical sources in the list that have no fresh cached check."""
    now = time.monotonic()
    with _lock:
        ids = {_source_id(source) for source in sources or []}
        return sorted(i for i in ids if i and not _fresh(i, now))
