"""Fetch.ai Chat Protocol adapter for Westminster's public-record agent.

The agent is Chat Protocol compatible and runs without ASI:One or Nebius keys.
Optionally set CIVIC_ASK_ENDPOINT to the server-side /api/ask URL for constrained
online record selection; it falls back to local exact catalogue facts on failure.
"""
from __future__ import annotations

import asyncio
import json
import os
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen
from uuid import uuid4

from uagents import Agent, Context, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement,
    ChatMessage,
    EndSessionContent,
    TextContent,
    chat_protocol_spec,
)

MAX_TEXT = 600
MAX_REPLY = 3_200
MAX_PER_SENDER_PER_MINUTE = 5
MAX_TOTAL_PER_HOUR = 60
MAX_SENDERS_TRACKED = 256
DATA_DIR = Path(__file__).resolve().parents[1] / "public" / "mp-directory"
POSTCODE = re.compile(r"\b(?:[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}|GIR\s*0AA)\b", re.I)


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


def create_agent() -> Agent:
    seed = os.environ.get("UAGENT_SEED")
    if not seed:
        raise RuntimeError("Set UAGENT_SEED to a private uAgents seed before startup.")
    agent = Agent(name="Westminster Public Records Agent", seed=seed,
                  port=int(os.environ.get("UAGENT_PORT", "8001")), mailbox=True, publish_agent_details=True)
    protocol = Protocol(spec=chat_protocol_spec)
    quota = LocalQuota()

    @protocol.on_message(ChatAcknowledgement)
    async def handle_acknowledgement(ctx: Context, sender: str, msg: ChatAcknowledgement):
        ctx.logger.debug("Chat acknowledgement received from %s", sender)

    @protocol.on_message(ChatMessage)
    async def handle_message(ctx: Context, sender: str, msg: ChatMessage):
        await ctx.send(sender, ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id))
        question = clean(" ".join(item.text for item in msg.content if isinstance(item, TextContent)), MAX_TEXT)
        if not question:
            answer = "Please ask a short question about a named current MP or constituency in the public record."
            links = []
        elif not quota.allow(sender, time.monotonic()):
            answer, links = "This public agent has reached its request limit. Please try again later.", []
        elif POSTCODE.search(question):
            answer, links = "This agent does not need or use postcodes. Ask by MP name or constituency instead.", []
        else:
            member = find_member(question)
            if not member:
                answer, links = "I can answer about a named current MP or constituency in the local catalogue. No postcode is needed; this agent does not infer impact or policy positions.", []
            else:
                answer, links = offline_response(member, question)
                try:
                    answer, links = await asyncio.to_thread(ask_web_endpoint, question, member["id"])
                except (KeyError, OSError, URLError, TimeoutError, ValueError, RuntimeError, json.JSONDecodeError):
                    pass
        if links:
            answer = clean(answer + "\n\nSources: " + " · ".join(f"{row.get('label', 'Public record')}: {row['url']}" for row in links), MAX_REPLY)
        await ctx.send(sender, ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(),
                                           content=[TextContent(type="text", text=answer), EndSessionContent(type="end-session")]))

    agent.include(protocol, publish_manifest=True)
    return agent


if __name__ == "__main__":
    create_agent().run()
