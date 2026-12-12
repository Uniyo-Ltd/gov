"""Fetch.ai Chat Protocol adapter for Westminster's public-record agent.

The agent is Chat Protocol compatible and runs without ASI:One or Nebius keys.
Optionally set CIVIC_ASK_ENDPOINT to the server-side /api/ask URL for constrained
online record selection; it falls back to local exact catalogue facts on failure.
"""
from __future__ import annotations

import asyncio
import hashlib
import logging
import json
import importlib
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import uuid4
from uagents import Agent, Context, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement,
    ChatMessage,
    EndSessionContent,
    StartSessionContent,
    TextContent,
    chat_protocol_spec,
)
POSTCODE = re.compile(r"\b(?:[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}|GIR\s*0AA)\b", re.I)
CLAIM_CLI = Path(__file__).resolve().with_name("claim-cli.mjs")
PENDING_TTL = 300
MAX_PENDING = 256
CLAIM_CASES = {
    "thanet-44": "the Ramsgate–Canterbury 44 bus service",
    "reading-22": "the Reading Pink 22 bus service",
}
CLAIM_MEMBER_IDS = {"thanet-44": 5123, "reading-22": 4654}
ROUTE_FREQUENCY = re.compile(
    r"(?=.*\b44\b)(?=.*\b(?:half\s+hour|30\s+minutes?)\b)", re.I
)
ROUTE_FREQUENCY_TAG = "route-frequency"


def check_claim(question: str, member_id: int | None) -> dict | None:
    try:
        verify_sources = os.getenv("CIVIC_VERIFY_SOURCES") == "1"
        payload = {"question": question, "memberId": member_id}
        if verify_sources:
            payload["verifySources"] = True
        result = subprocess.run(
            ["node", str(CLAIM_CLI)],
            input=json.dumps(payload),
            capture_output=True, text=True, timeout=6 if verify_sources else 2, check=True,
            cwd=CLAIM_CLI.parent.parent,
            env={"PATH": os.environ.get("PATH", "")},
        )
        value = json.loads(result.stdout)
        return value if isinstance(value, dict) else None
    except (OSError, subprocess.SubprocessError, json.JSONDecodeError):
        return None


def checked_answer(result: dict) -> tuple[str, list[dict]]:
    rows = result.get("sources", [])
    valid = [row for row in rows if isinstance(row, dict)
             and isinstance(row.get("url"), str)
             and re.match(r"^https://[A-Za-z0-9.-]+(?::\d+)?(?:/|$)", row["url"])
             and isinstance(row.get("date"), str) and row["date"]]
    source_status = result.get("sourceStatus")
    if result.get("status") == "checked" and (
            source_status not in {"verified", "snapshot"} or not valid):
        return "I can’t verify the dated sources right now, so I’m withholding a correction.", []
    if result.get("status") in {"partial", "unsupported"}:
        return "I can’t verify this claim from the available sources, so I’m withholding a correction.", []
    if result.get("status") == "clarify":
        return clean(result.get("answer", ""), MAX_REPLY), []

    sections = ["Verdict\n" + result.get("answer", "")]
    findings = []
    for finding in result.get("findings", []):
        if isinstance(finding, dict):
            phrase = finding.get("phrase", "Claim")
            verdict = finding.get("verdict", "reviewed")
            reason = finding.get("reason", "")
            detail = f" — {reason}" if reason and reason.casefold() not in result.get("answer", "").casefold() else ""
            findings.append(f"{phrase}: {verdict}{detail}")
    if findings:
        sections[0] += "\n" + "\n".join(findings)
    corrected = result.get("correctedCopy")
    if isinstance(corrected, str) and corrected.strip():
        sections.append("Corrected copy\n" + corrected)
    caveats = result.get("limitations")
    if isinstance(caveats, list) and caveats:
        sections.append("Caveats\n" + "\n".join(str(item) for item in caveats))
    if valid:
        sources = "\n".join(
            f"{row.get('label', row.get('id', 'Public record'))} ({row['date']})\n{row['url']}"
            for row in valid
        )
        sections.append("Sources\n" + sources)
    formatted = re.sub(r"[ \t]+", " ", "\n\n".join(sections))
    formatted = re.sub(r"\n{3,}", "\n\n", formatted).strip()
    return formatted[:MAX_REPLY], []

EVIDENCE_TIMEOUT = 8


def evidence_agent_address() -> str:
    """Address of the Westminster Evidence Agent, if configured (EVIDENCE_AGENT_ADDRESS)."""
    value = os.environ.get("EVIDENCE_AGENT_ADDRESS", "").strip()
    return value if re.fullmatch(r"agent1[0-9a-z]{20,90}", value) else ""


# A reviewed case only answers claims that are actually about it. Without this guard the
# reviewed checker can return the East Thanet or Reading bus verdict for any claim about
# those MPs (for example a vote on an unrelated bill).
REVIEWED_CASE_TOPICS = {
    "thanet-44": re.compile(r"\b(?:44|43|ramsgate|canterbury|stagecoach|thanet bus|westwood cross)\b", re.I),
    "reading-22": re.compile(r"\b(?:pink\s*22|bus\s*22|route\s*22|reading buses)\b", re.I),
}


def reviewed_case_applies(question: str, result: dict | None) -> bool:
    """False when a reviewed result belongs to a different topic than the question."""
    if not isinstance(result, dict) or result.get("mode") == "open":
        return True
    pattern = REVIEWED_CASE_TOPICS.get(result.get("caseId"))
    return pattern is None or bool(pattern.search(question))


OPEN_CHECK_EVIDENCE_TIMEOUT = 17


def claim_like(question: str) -> bool:
    """A statement to check, or a yes/no question about what an MP did."""
    return is_claim(question) or bool(re.match(r"^(?:did|has|have|is|was|were|does|do)\b", question.strip(), re.I))


def open_check_module():
    package = "" if __package__ is None else "agent."
    return importlib.import_module(f"{package}open_check")


async def run_claim_check(ctx: Context, question: str, member_id: int | None,
                          open_check: bool = False) -> tuple[dict | None, str | None]:
    """Ask the Evidence Agent when configured; otherwise, or if it fails, check locally.

    With open_check, claims that match no reviewed case get an automated check of the
    MP's live parliamentary record (result["mode"] == "open").
    Returns (result, evidence_agent_address_or_None).
    """
    address = evidence_agent_address()
    if address:
        package = "" if __package__ is None else "agent."
        try:
            proto = importlib.import_module(f"{package}evidence_protocol")
            request_id = str(uuid4())
            response, _status = await ctx.send_and_receive(
                address,
                proto.EvidenceRequest(request_id=request_id, question=question, member_id=member_id,
                                      open_check=open_check),
                response_type=proto.EvidenceResponse,
                timeout=OPEN_CHECK_EVIDENCE_TIMEOUT if open_check else EVIDENCE_TIMEOUT,
            )
            if response is not None and response.request_id == request_id and not response.error:
                result = response.result if isinstance(response.result, dict) else None
                return (result if reviewed_case_applies(question, result) else None), address
        except Exception:
            pass  # fall back to the local reviewed checker below (no slow open check on this path)
        result = await asyncio.to_thread(check_claim, question, member_id)
        return (result if reviewed_case_applies(question, result) else None), None
    result = await asyncio.to_thread(check_claim, question, member_id)
    if not reviewed_case_applies(question, result):
        result = None
    if result is None and open_check and member_id is not None:
        member = next((m for m in MEMBERS if m["id"] == member_id), None)
        if member is not None:
            try:
                result = await asyncio.wait_for(asyncio.to_thread(open_check_module().check, question, member), 15)
            except Exception:
                result = None
    return result, None


def live_check_note(result: dict) -> str:
    """'Live source check via Tavily …' line, from checks the Evidence Agent attached."""
    checks = [c for c in result.get("liveSourceChecks") or [] if isinstance(c, dict)
              and c.get("status") in {"confirmed", "changed", "unreachable"}
              and isinstance(c.get("id"), str) and isinstance(c.get("checked"), str)]
    if not checks:
        return ""
    confirmed = sum(c["status"] == "confirmed" for c in checks)
    notes = [f"{c['id'].rsplit('-', 3)[0].replace('-', ' ')} {c['status']}" for c in checks if c["status"] != "confirmed"]
    tail = f" ({'; '.join(notes)}; the dated snapshot is used for those)" if notes else ""
    return "\n\n" + clean(f"Live source check via Tavily ({checks[0]['checked'][:24]}): "
                           f"{confirmed}/{len(checks)} sources confirmed{tail}.", 300)


def evidence_attribution(address: str) -> str:
    return f"\n\nChecked by Westminster Evidence Agent ({address[:12]}…{address[-6:]})"


WATCH_TIMEOUT = 10


def watch_agent_address() -> str:
    """Address of the Westminster Watch Agent, if configured (WATCH_AGENT_ADDRESS)."""
    value = os.environ.get("WATCH_AGENT_ADDRESS", "").strip()
    return value if re.fullmatch(r"agent1[0-9a-z]{20,90}", value) else ""


def is_watch_request(text: str) -> bool:
    package = "" if __package__ is None else "agent."
    try:
        return importlib.import_module(f"{package}watch_protocol").is_watch_command(text)
    except ModuleNotFoundError:
        return False


async def forward_watch(ctx: Context, subscriber: str, text: str) -> str:
    """Hand a watch command to the Watch Agent on behalf of the user and return its reply."""
    package = "" if __package__ is None else "agent."
    try:
        proto = importlib.import_module(f"{package}watch_protocol")
        request_id = str(uuid4())
        response, _status = await ctx.send_and_receive(
            watch_agent_address(), proto.WatchRequest(request_id=request_id, subscriber=subscriber, text=text),
            response_type=proto.WatchResponse, timeout=WATCH_TIMEOUT)
        if response is not None and response.request_id == request_id and not response.error and response.text:
            return response.text[:MAX_REPLY - 60] + "\n\nHandled by Westminster Watch Agent."
    except Exception:
        pass
    return "The watch service isn't reachable right now. Please try again later; claim checks still work."


def log_info(ctx: object, message: str, *args) -> None:
    """Log through the agent's logger when there is one (tests may pass a bare context)."""
    (getattr(ctx, "logger", None) or logging.getLogger("westminster.chat")).info(message, *args)


def sender_tag(sender: str) -> str:
    """Short one-way tag for logs: counts unique senders without recording who they are."""
    return hashlib.sha256(sender.encode()).hexdigest()[:8]


async def send_chat_reply(ctx: Context, sender: str, contents: list, started: float) -> None:
    message = ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(), content=contents)
    await ctx.send(sender, message)
    log_info(ctx, "chat reply sent: sender=%s chars=%d latency=%.1fs",
                    sender_tag(sender), len(message.text()), time.monotonic() - started)


def pending_key(sender: str, session: object) -> tuple[str, str]:
    return sender, str(session)

MAX_TEXT = 600
MAX_REPLY = 3_200
MAX_PER_SENDER_PER_MINUTE = 5
MAX_TOTAL_PER_HOUR = 60
MAX_SENDERS_TRACKED = 256
DATA_DIR = Path(__file__).resolve().parents[1] / "public" / "mp-directory"


def load_records() -> tuple[list[dict], dict, list[dict], dict, list[dict]]:
    def load(name: str):
        with (DATA_DIR / name).open(encoding="utf-8") as f:
            return json.load(f)

    return (load("members.json")["members"], load("elections.json"), load("scored-cases.json"),
            load("everyday.json"), load("advent.json"))


MEMBERS, ELECTIONS, SCORED_CASES, EVERYDAY, ADVENT = load_records()


def clean(text: str, limit: int) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\x7f]", " ", text)).strip()[:limit]


def normalized(text: str) -> str:
    value = re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()
    return re.sub(r"^(?:the )?(?:rt hon|right honourable|hon|mr|mrs|ms|miss|dr|sir|dame|lord|lady)\s+", "", value)


def find_member(text: str) -> dict | None:
    folded = normalized(clean(text, MAX_TEXT))
    matches = [m for m in MEMBERS if normalized(m["name"]) in folded or normalized(m["seat"]) in folded]
    return max(matches, key=lambda m: max(len(normalized(m["name"])), len(normalized(m["seat"]))), default=None)


def record_context(member: dict) -> tuple[dict | None, list[dict], dict | None, list[dict]]:
    election = ELECTIONS.get(str(member["id"]))
    case_record = next((row for row in SCORED_CASES if row["id"] == member["id"]), None)
    cases = case_record["cases"][:5] if case_record else []
    story = EVERYDAY.get(str(member["id"]))
    written = [row for row in ADVENT if row["id"] == member["id"]][:3]
    return election, cases, story, written


def offline_response(member: dict, question: str) -> tuple[str, list[dict]]:
    election, cases, story, written = record_context(member)
    text = [f"{member['name']} is listed in the current Parliament directory for {member['seat']}; party: {member.get('party') or 'not listed'}. "]
    links = [{"label": "Parliament members directory", "url": "https://members-api.parliament.uk/api/Members/Search?House=1&IsCurrentMember=true"}]
    if not cases:
        text.append("No reviewed case in this edition for this MP. This does not mean the MP has had zero public impact.")
    election_question = bool(re.search(r"\b(election|vote|result|turnout|majority|margin|runner-up)\b", question, re.I))
    impact_question = bool(re.search(r"\b(impact|work|role|campaign|contribut|success|achievement|what did|case)\b", question, re.I))
    if election_question and election:
        text.append(f"{election['title']} ({election['date']}): {election['winnerVotes']:,} votes for the winning candidate; {election['runnerName']} received {election['runnerVotes']:,} votes; recorded majority {election['majority']:,} votes; turnout {election['turnout'] * 100:.1f}%. These are election results, not evidence of the MP’s personal impact.")
        links.append({"label": "Official election result", "url": f"https://members.parliament.uk/member/{member['id']}/electionresult"})
    elif cases:
        for item in cases[:2]:
            text.append(f"Reviewed case: {item['title']}. {item['after']} Reported role and attribution limits: {item['role']}")
            if item.get("source"):
                links.append({"label": item.get("sourceLabel") or "Case-study reporting", "url": item["source"]})
        if story and not impact_question:
            text.append(f"Public-record item: {story['headline']}. {story['change']} Limitation: {story['limit']}")
        if written and impact_question:
            row = written[0]
            text.append(f"Written parliamentary record: {row['name']} asked: {row['question']} The recorded answer says: {row['answer']}")
            if row.get("source"):
                links.append({"label": "Written parliamentary question", "url": row["source"]})
    elif story:
        text.append(f"Public-record item: {story['headline']}. {story['change']} Limitation: {story['limit']}")
        if written and written[0].get("source"):
            links.append({"label": "Related written parliamentary question", "url": written[0]["source"]})
    elif written:
        row = written[0]
        text.append(f"Written parliamentary record: {row['name']} asked: {row['question']} The recorded answer says: {row['answer']}")
        if row.get("source"):
            links.append({"label": "Written parliamentary question", "url": row["source"]})
    else:
        if election:
            text.append(f"{election['title']} ({election['date']}): {election['winnerVotes']:,} votes for the winning candidate; {election['runnerName']} received {election['runnerVotes']:,} votes; recorded majority {election['majority']:,} votes. These are election results, not evidence of the MP’s personal impact.")
    if election and not election_question:
        links.append({"label": "Official election result", "url": f"https://members.parliament.uk/member/{member['id']}/electionresult"})
    unique = list({item["url"]: item for item in links}.values())
    return clean("\n\n".join(text), MAX_REPLY), unique


def ask_web_endpoint(question: str, member_id: int) -> tuple[str, list[dict]]:
    endpoint = os.environ.get("CIVIC_ASK_ENDPOINT", "").strip()
    if not endpoint:
        raise RuntimeError("No civic selection endpoint configured")
    if POSTCODE.search(question):
        raise ValueError("Postcode questions are never sent to the online endpoint")
    request = Request(endpoint, data=json.dumps({"question": question, "memberId": member_id}).encode(),
                      headers={"Content-Type": "application/json"}, method="POST")
    with urlopen(request, timeout=9) as response:
        payload = json.loads(response.read(12_000))
    if payload.get("mode") not in {"ai", "offline"} or not isinstance(payload.get("answer"), str):
        raise ValueError("Invalid civic endpoint result")
    answer = clean(payload["answer"], MAX_REPLY)
    if not answer:
        raise ValueError("Empty civic endpoint answer")
    sources = payload.get("sources", [])
    if not isinstance(sources, list):
        sources = []
    valid_sources = [s for s in sources[:6] if isinstance(s, dict) and isinstance(s.get("url"), str)
                     and s["url"].startswith("https://")]
    return answer, valid_sources


LIVE_QUESTIONS_URL = "https://questions-statements-api.parliament.uk/api/writtenquestions/questions"
LIVE_TIMEOUT = 4
PARLIAMENT_START = "2024-07-04"  # the API defaults to a recent window; ask for this Parliament
LIVE_CACHE_TTL = 900
_live_cache: dict[int, tuple[float, list[dict]]] = {}


def live_parliament_enabled() -> bool:
    return os.environ.get("CIVIC_LIVE_PARLIAMENT") == "1"


def live_written_questions(member_id: int, limit: int = 3) -> list[dict]:
    """The member's latest written questions from the UK Parliament API, newest first.

    Raises on network or format errors; callers treat that as "no live data". Only the
    numeric member id is sent. Results are cached for 15 minutes per member.
    """
    member_id = int(member_id)
    hit = _live_cache.get(member_id)
    if hit and time.monotonic() - hit[0] < LIVE_CACHE_TTL:
        return hit[1][:limit]
    query = urlencode({"askingMemberId": member_id, "tabledWhenFrom": PARLIAMENT_START, "take": 20})
    request = Request(f"{LIVE_QUESTIONS_URL}?{query}",
                      headers={"Accept": "application/json", "User-Agent": "ask-westminster-agent/1.0"})
    with urlopen(request, timeout=LIVE_TIMEOUT) as response:
        payload = json.loads(response.read(400_000))
    rows = []
    for item in payload.get("results") or []:
        value = item.get("value") if isinstance(item, dict) else None
        if not isinstance(value, dict) or value.get("askingMemberId") != member_id:
            continue
        tabled, uin = str(value.get("dateTabled") or "")[:10], str(value.get("uin") or "")
        if not (re.fullmatch(r"\d{4}-\d{2}-\d{2}", tabled) and re.fullmatch(r"[0-9A-Za-z]{1,12}", uin)):
            continue
        answered = str(value.get("dateAnswered") or "")[:10]
        rows.append({
            "date": tabled,
            "heading": clean(str(value.get("heading") or "Written question"), 120),
            "department": clean(str(value.get("answeringBodyName") or ""), 80),
            "answered": answered if re.fullmatch(r"\d{4}-\d{2}-\d{2}", answered) else None,
            "url": f"https://questions-statements.parliament.uk/written-questions/detail/{tabled}/{uin}",
        })
    rows.sort(key=lambda row: row["date"], reverse=True)
    if len(_live_cache) >= MAX_SENDERS_TRACKED:
        _live_cache.pop(next(iter(_live_cache)))
    _live_cache[member_id] = (time.monotonic(), rows)
    return rows[:limit]


def live_questions_text(rows: list[dict]) -> str:
    if not rows:
        return ""
    checked = datetime.now(timezone.utc).strftime("%d %b %Y %H:%M UTC")
    items = " · ".join(
        f"{row['date']} {row['heading']}" + (f" ({row['department']}" if row["department"] else " (")
        + (f", answered {row['answered']})" if row["answered"] else ", awaiting answer)") + f" {row['url']}"
        for row in rows)
    return (f"Latest written questions, live from the UK Parliament API (checked {checked}): {items}. "
            "Asking a question shows parliamentary activity, not an outcome.")


def nebius_module():
    package = "" if __package__ is None else "agent."
    return importlib.import_module(f"{package}nebius_compose")


def grounded_evidence(member: dict, live_rows: list[dict]) -> list[dict]:
    """Numbered evidence items (E1, E2, …) from the reviewed records and live Parliament data."""
    election, cases, story, written = record_context(member)
    items: list[dict] = []

    def add(kind: str, text: str, url: str | None = None, date: str | None = None, label: str | None = None):
        safe_url = url if isinstance(url, str) and re.match(r"^https://[A-Za-z0-9.-]+(?:/|$)", url) else None
        items.append({"id": f"E{len(items) + 1}", "kind": kind, "text": clean(text, 700), "url": safe_url,
                      "date": date, "label": clean(label or kind, 120)})

    add("directory", f"{member['name']} is the current MP for {member['seat']}; party: {member.get('party') or 'not listed'}.",
        "https://members-api.parliament.uk/api/Members/Search?House=1&IsCurrentMember=true", None,
        "Parliament members directory")
    for case in cases[:3]:
        add("reviewed case", f"{case.get('title', '')}. Before: {case.get('before', '')} After: {case.get('after', '')} "
            f"Role and attribution limits: {case.get('role', '')}", case.get("source"), case.get("date"),
            case.get("sourceLabel") or "Reviewed case source")
    if story:
        add("public-record item", f"{story.get('headline', '')}. {story.get('change', '')} Limitation: {story.get('limit', '')}")
    for row in written[:2]:
        add("written question (reviewed)", f"{row.get('name', '')} asked: {row.get('question', '')} Answer: {row.get('answer', '')}",
            row.get("source"), None, "Written parliamentary question")
    for row in live_rows:
        status = f"answered {row['answered']}" if row.get("answered") else "awaiting answer"
        add("written question (live)", f"{row['heading']} to {row.get('department') or 'a department'}, tabled {row['date']}, {status}.",
            row["url"], row["date"], f"Written question, {row['date']}")
    if election:
        add("election result", f"{election['title']} ({election['date']}): majority {election['majority']:,} votes. "
            "Election results are not evidence of an MP's personal impact.",
            f"https://members.parliament.uk/member/{member['id']}/electionresult", election.get("date"),
            "Official election result")
    return items


def is_claim(question: str) -> bool:
    """A pasted statement to check, rather than a question."""
    return not question.rstrip().endswith("?") and not re.match(
        r"^(?:who|what|when|where|why|how|which|tell|show|list|is|are|did|does|has|have|can|could)\b", question.strip(), re.I)


def composed_answer(member: dict, body: dict, evidence: list[dict], question: str = "") -> str:
    """Render a Nebius-composed reply; links come only from the cited evidence items."""
    by_id = {item["id"]: item for item in evidence}
    lines = [f"{member['name']} · MP for {member['seat']} ({member.get('party') or 'party not listed'})", "",
             clean(body["answer"], 900)]
    if is_claim(question):  # verdicts only for pasted statements, never for ordinary questions
        if body.get("verdict"):
            lines += ["", f"Verdict: {body['verdict']}"]
        if body.get("corrected") and clean(body["corrected"], 400) != clean(body["answer"], 400):
            lines += ["", f"Wording the evidence supports: {clean(body['corrected'], 400)}"]
    cited = [by_id[i] for i in body["evidence_ids"] if i in by_id]
    lines += ["", "Evidence"] + [
        f"[{item['id']}] {item['label']}" + (f" ({item['date']})" if item.get("date") and item["date"] not in item["label"] else "")
        + (f": {item['url']}" if item.get("url") else "")
        for item in cited]
    if body.get("limits"):
        lines += ["", f"Limits: {clean(body['limits'], 300)}"]
    lines += ["", f"Written by an open model ({body['model'].split('/')[-1]}) on Nebius Token Factory from the evidence listed; it cannot add sources."]
    return "\n".join(lines)[:MAX_REPLY]


class LocalQuota:
    """Per-process protections; production also needs platform/provider spend ceilings."""
    def __init__(self):
        self.senders: dict[str, list[float]] = {}
        self.calls: list[float] = []

    def allow(self, sender: str, now: float) -> bool:
        self.calls = [t for t in self.calls if now - t < 3600]
        if len(self.calls) >= MAX_TOTAL_PER_HOUR:
            return False
        if sender not in self.senders and len(self.senders) >= MAX_SENDERS_TRACKED:
            oldest = min(self.senders, key=lambda key: self.senders[key][-1] if self.senders[key] else 0)
            del self.senders[oldest]
        recent = [t for t in self.senders.get(sender, []) if now - t < 60]
        if len(recent) >= MAX_PER_SENDER_PER_MINUTE:
            self.senders[sender] = recent
            return False
        recent.append(now)
        self.senders[sender] = recent
        self.calls.append(now)
        return True


def create_agent(*, luxor_once: bool = False) -> Agent:
    seed = os.environ.get("UAGENT_SEED")
    if not seed:
        raise RuntimeError("Set UAGENT_SEED to a private uagents seed before startup.")
    agent = Agent(
        name="Westminster Public Records Agent", seed=seed,
        port=int(os.environ.get("UAGENT_PORT", "8001")), mailbox=True,
        publish_agent_details=True,
        readme_path=str(Path(__file__).resolve().with_name("README.md")),
        description="Evidence-led Westminster public-record answers with dated sources and cautious corrections.",
    )
    protocol = Protocol(spec=chat_protocol_spec)
    quota = LocalQuota()
    authorized_sender = os.environ.get("LUXOR_AUDIT_SENDER", "")
    from uagents_core.identity import is_valid_address
    audit_allowed = (
        luxor_once and authorized_sender.startswith("agent1")
        and is_valid_address(authorized_sender) and bool(os.environ.get("LUXOR_API_KEY"))
    )
    @protocol.on_message(ChatAcknowledgement)
    async def handle_acknowledgement(ctx: Context, sender: str, msg: ChatAcknowledgement):
        return

    pending: dict[tuple[str, str], tuple[str, float]] = {}
    replied: dict[tuple[str, str], float] = {}

    @protocol.on_message(ChatMessage)
    async def handle_message(ctx: Context, sender: str, msg: ChatMessage):
        nonlocal audit_allowed
        key = pending_key(sender, getattr(ctx, "session", ""))
        now = time.monotonic()
        for old_key, expires in list(replied.items()):
            if expires <= now:
                del replied[old_key]
        reply_key = (sender, str(msg.msg_id))
        if reply_key in replied:
            await ctx.send(sender, ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id))
            return
        replied[reply_key] = now + PENDING_TTL
        if len(replied) > MAX_PENDING:
            replied.pop(next(iter(replied)))
        await ctx.send(sender, ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id))
        started = time.monotonic()
        log_info(ctx, "chat message received: sender=%s chars=%d", sender_tag(sender),
                        sum(len(item.text) for item in msg.content if isinstance(item, TextContent)))
        for old_key, (_, expires) in list(pending.items()):
            if expires <= now:
                del pending[old_key]
        text_parts = [item.text for item in msg.content if isinstance(item, TextContent)]
        has_lifecycle = any(isinstance(item, (StartSessionContent, EndSessionContent)) for item in msg.content)
        if any(isinstance(item, StartSessionContent) for item in msg.content):
            pending.pop(key, None)
        if has_lifecycle and not text_parts:
            pending.pop(key, None)
            return
        raw_audit_command = (
            len(msg.content) == 1
            and isinstance(msg.content[0], TextContent)
            and msg.content[0].text in {"audit edition", "audit edition live"}
        )
        question = clean(" ".join(text_parts), MAX_TEXT)
        if not question:
            pending.pop(key, None)
            return
        if not quota.allow(sender, now):
            answer, clarify = "This public agent has reached its request limit. Please try again later.", False
            status = "unsupported"
        elif POSTCODE.search(question):
            answer, clarify = "This agent does not need or use postcodes. Ask by MP name or constituency instead.", False
        elif raw_audit_command:
            pending.pop(key, None)
            live = text_parts[0] == "audit edition live"
            if live and (not audit_allowed or sender != authorized_sender):
                answer = "Live audit is unavailable. Confirm the authorized Agent address, Luxor configuration and single-use approval with the operator."
            else:
                if live:
                    audit_allowed = False
                try:
                    package = "" if __package__ is None else "agent."
                    audit = importlib.import_module(f"{package}luxor_audit")
                    answer = await asyncio.wait_for(audit.audit_edition(live=live), timeout=90 if live else 20)
                    if not isinstance(answer, str) or not answer or len(answer) > MAX_REPLY:
                        raise ValueError("invalid audit response")
                except Exception:
                    answer = "The edition audit could not be completed safely. Check startup, Luxor configuration, network availability, and the operator-approved one-shot setting; review local logs without sharing secrets."
            contents = [TextContent(type="text", text=answer), EndSessionContent(type="end-session")]
            await send_chat_reply(ctx, sender, contents, started)
            return
        elif watch_agent_address() and is_watch_request(question):
            pending.pop(key, None)
            answer = await forward_watch(ctx, sender, question)
            contents = [TextContent(type="text", text=answer), EndSessionContent(type="end-session")]
            await send_chat_reply(ctx, sender, contents, started)
            return
        elif question.casefold() == "payment demo":
            pending.pop(key, None)
            package = "" if __package__ is None else "agent."
            try:
                desk = importlib.import_module(f"{package}editor_desk")
                payment_demo = importlib.import_module(f"{package}payment_demo")
                answer = await asyncio.wait_for(payment_demo.run_demo(desk.build_brief), timeout=12)
                if not isinstance(answer, str) or len(answer) > MAX_REPLY:
                    raise ValueError("payment demo reply too long")
            except Exception:
                answer = "The offline payment simulation could not be completed."
            contents = [TextContent(type="text", text=answer), EndSessionContent(type="end-session")]
            await send_chat_reply(ctx, sender, contents, started)
            return
        else:
            # Edition choices are opt-in and isolated from the public-record flow.
            package = "" if __package__ is None else "agent."
            try:
                options = importlib.import_module(f"{package}edition_options")
            except ModuleNotFoundError as exc:
                if exc.name not in {"agent.edition_options", "agent", "edition_options"}:
                    raise
                options = None
            choice = options.edition_choice(question) if options else None
            if choice in {"menu", "plain", "sponsored"}:
                pending.pop(key, None)
                if choice == "menu":
                    contents = options.menu_content()
                    await send_chat_reply(ctx, sender, contents, started)
                    return
                try:
                    desk = importlib.import_module(f"{package}editor_desk")
                    brief = await asyncio.wait_for(desk.build_brief(), timeout=12)
                    rendered = options.render_edition(brief, sponsored=(choice == "sponsored"))
                    if not isinstance(rendered, str) or len(rendered) > MAX_REPLY:
                        raise ValueError("edition reply too long")
                    answer = rendered
                except Exception:
                    answer = "I couldn’t prepare that edition. Please try again; regular public-record checks remain free."
                contents = [TextContent(type="text", text=answer), EndSessionContent(type="end-session")]
                await send_chat_reply(ctx, sender, contents, started)
                return
            pending_case = pending.get(key)
            selected_id = None
            if pending_case:
                case_id, _ = pending_case
                if case_id == ROUTE_FREQUENCY_TAG:
                    if re.search(r"\b(?:ramsgate|canterbury|thanet)\b", question, re.I):
                        question = f"Did the 44 run every 30 minutes? {question}"
                    else:
                        pending.pop(key, None)
                else:
                    question = f"{CLAIM_CASES[case_id]}; {question}"
                    selected_id = CLAIM_MEMBER_IDS[case_id]
            member = find_member(question)
            member_id = selected_id if selected_id is not None else (member["id"] if member else None)
            wants_open = False
            if member_id is not None and claim_like(question):
                topic_member = next((m for m in MEMBERS if m["id"] == member_id), None)
                wants_open = bool(topic_member and open_check_module().topic_terms(question, topic_member))
            checked, via = await run_claim_check(ctx, question, member_id, open_check=wants_open)
            if isinstance(checked, dict) and checked.get("mode") == "open":
                answer = open_check_module().render(checked, MAX_REPLY - 80)
                if via:
                    answer += evidence_attribution(via)
                clarify, status = False, "open-check"
                pending.pop(key, None)
            elif checked is not None:
                status = checked.get("status", "unsupported")
                answer, _ = checked_answer(checked)
                if via and status == "checked" and answer.startswith("Verdict"):
                    note = live_check_note(checked) + evidence_attribution(via)
                    answer = answer[:MAX_REPLY - len(note)] + note
                clarify = status == "clarify"
                case_id = checked.get("caseId")
                if clarify and not case_id and ROUTE_FREQUENCY.search(question):
                    case_id = ROUTE_FREQUENCY_TAG
                if clarify and case_id in (*CLAIM_CASES, ROUTE_FREQUENCY_TAG):
                    if len(pending) >= MAX_PENDING and key not in pending:
                        pending.pop(next(iter(pending)))
                    pending[key] = (case_id, now + PENDING_TTL)
                else:
                    pending.pop(key, None)
            elif re.search(r"\b(?:pink\s*22|bus\s*22|bus\s*44|pink\s+22)\b", question, re.I):
                answer, clarify = "I can’t verify the dated sources right now, so I’m withholding a correction. Please try again later.", False
                status = "unsupported"
                pending.pop(key, None)
            elif not member:
                answer, clarify = "I can answer about a named current MP or constituency in the local catalogue. No postcode is needed; this agent does not infer impact or policy positions.", False
                status = "unsupported"
            else:
                rows: list[dict] = []
                if live_parliament_enabled():
                    try:
                        rows = await asyncio.wait_for(
                            asyncio.to_thread(live_written_questions, member["id"]), LIVE_TIMEOUT + 1)
                    except Exception:
                        rows = []  # live data is optional; the dated answer still stands
                composed = None
                nebius = nebius_module() if os.environ.get("NEBIUS_API_KEY", "").strip() else None
                if nebius is not None:
                    evidence = grounded_evidence(member, rows)
                    try:
                        body = await asyncio.wait_for(
                            asyncio.to_thread(nebius.compose, question, member, evidence),
                            float(os.environ.get("NEBIUS_TIMEOUT_S", "8")) + 1)
                        composed = composed_answer(member, body, evidence, question)
                        log_info(ctx, "nebius composed reply: model=%s latency=%ss", body["model"], body["latency_s"])
                    except Exception as exc:  # timeout, bad JSON, unknown evidence ids: use the dated answer
                        log_info(ctx, "nebius fallback: %s", type(exc).__name__)
                if composed:
                    answer = composed
                else:
                    answer, links = offline_response(member, question)
                    try:
                        answer, links = await asyncio.to_thread(ask_web_endpoint, question, member["id"])
                    except (KeyError, OSError, URLError, TimeoutError, ValueError, RuntimeError, json.JSONDecodeError):
                        pass
                    if rows:
                        answer = clean(answer + " " + live_questions_text(rows), MAX_REPLY)
                    if links:
                        answer = clean(answer + "\n\nSources: " + " · ".join(f"{row.get('label', 'Public record')}: {row['url']}" for row in links), MAX_REPLY)
                clarify = False
                status = "legacy"
        contents = [TextContent(type="text", text=answer)]
        if not clarify:
            contents.append(EndSessionContent(type="end-session"))
        await send_chat_reply(ctx, sender, contents, started)

    agent.include(protocol, publish_manifest=True)
    return agent


if __name__ == "__main__":
    create_agent(luxor_once="--luxor-once" in sys.argv[1:]).run()
