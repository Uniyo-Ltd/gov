"""Westminster Watch Agent: follow an MP's new written questions, or get one Unwrapped door a day.

Commands (sent directly in chat, or forwarded by the chat agent):
  watch <MP or constituency>   follow new written questions from the UK Parliament API
  unwatch <MP> | unwatch all   stop following
  advent | daily door          one Westminster Unwrapped door per day, 1-24 December
  stop advent
  my watches                   list what you follow
  what's new                   check now for anything new since you last looked

Every WATCH_INTERVAL_S (default 3600) it checks followed MPs and today's door and
messages subscribers. Only agent addresses and member ids are stored, in the agent's
local storage file; nothing is sent anywhere except the numeric member id to the
UK Parliament API.

Settings (environment):
  WATCH_AGENT_SEED        private seed (required, different from the other agents)
  WATCH_AGENT_PORT        default 8003
  WATCH_ALLOWED_SENDERS   chat agent address(es) allowed to forward commands for users
  WATCH_INTERVAL_S        polling interval in seconds (minimum 300)
  WATCH_STORAGE_DIR       where subscriptions are kept (default ~/.ask-westminster), outside the repo
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import importlib
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from uagents import Agent, Context, Protocol
from uagents.storage import KeyValueStore
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement, ChatMessage, EndSessionContent, TextContent, chat_protocol_spec,
)

if __package__:
    from .watch_protocol import WatchRequest, WatchResponse, watch_protocol
else:
    from watch_protocol import WatchRequest, WatchResponse, watch_protocol

MAX_MEMBERS_PER_SUBSCRIBER = 5
MAX_SUBSCRIBERS = 500
MAX_TEXT = 300
LIVE_TIMEOUT_S = 6


def _chat():
    return importlib.import_module("agent.uagents_chat" if __package__ else "uagents_chat")


def allowed_senders() -> set[str]:
    return {a.strip() for a in os.environ.get("WATCH_ALLOWED_SENDERS", "").split(",") if a.strip()}


def interval_s() -> float:
    try:
        return max(300.0, float(os.environ.get("WATCH_INTERVAL_S", "3600")))
    except ValueError:
        return 3600.0


class WatchStore:
    """Subscriptions in the agent's key-value storage (or a dict in tests)."""

    def __init__(self, storage):
        self.storage = storage

    def _get(self, key, default):
        value = self.storage.get(key)
        return default if value is None else value

    def subs(self) -> dict:
        return self._get("subs", {})

    def save_subs(self, subs: dict) -> None:
        self.storage.set("subs", subs)

    def seen(self) -> dict:
        return self._get("seen", {})

    def save_seen(self, seen: dict) -> None:
        self.storage.set("seen", seen)

    def entry(self, subs: dict, subscriber: str) -> dict:
        return subs.setdefault(subscriber, {"members": [], "advent": False, "advent_day": 0})


class DictStorage(dict):
    def set(self, key, value):
        self[key] = value


# --- helpers -------------------------------------------------------------------

def today_door(now: datetime | None = None) -> dict | None:
    """Today's Unwrapped door (1-24 December, UTC), or None outside the calendar."""
    now = now or datetime.now(timezone.utc)
    if now.month != 12 or not 1 <= now.day <= 24:
        return None
    return next((d for d in _chat().ADVENT if str(d.get("day")) == str(now.day)), None)


SITE_URL = "https://commons-critter-christmas.vercel.app"
STORIES_PATH = Path(__file__).resolve().parents[1] / "public" / "mp-directory" / "christmas" / "stories.json"
_stories: dict[tuple[str, str], dict] | None = None


def illustrated_story(door: dict) -> dict | None:
    """The website's illustrated version of a door (same day and MP), if available."""
    global _stories
    if _stories is None:
        try:
            rows = json.loads(STORIES_PATH.read_text(encoding="utf-8"))
            _stories = {(str(r.get("day")), str(r.get("id"))): r for r in rows if isinstance(r, dict)}
        except (OSError, ValueError):
            _stories = {}
    return _stories.get((str(door.get("day")), str(door.get("id"))))


def door_text(door: dict) -> str:
    chat = _chat()
    story = illustrated_story(door)
    lines = [f"Westminster Unwrapped, door {door['day']}"
             + (f": {chat.clean(story['title'], 80)}" if story and story.get("title") else "")]
    if story and isinstance(story.get("lines"), list):
        lines.append(chat.clean(" ".join(str(x) for x in story["lines"]), 300))
    lines += [chat.clean(door["title"], 200), chat.clean(door["question"], 400), chat.clean(door["answer"], 600),
              f"MP: {door['name']} ({door['seat']}). Source ({door['date']}): {door['source']}"]
    if story:
        lines.append(f"Illustration: {SITE_URL}/mp-directory/christmas/story-{int(door['day'])}.webp")
    lines += [f"Open the full calendar: {SITE_URL}/",
              "A parliamentary answer describes a plan or statement, not proof of an outcome."]
    return "\n".join(lines)


def question_lines(member: dict, rows: list[dict]) -> str:
    return "\n".join(
        f"- {r['date']}: {r['heading']}" + (f" ({r['department']})" if r.get("department") else "")
        + (f", answered {r['answered']}" if r.get("answered") else ", awaiting answer") + f" {r['url']}"
        for r in rows)


async def live_rows(member_id: int) -> list[dict] | None:
    """Latest written questions, or None if the API is unavailable."""
    try:
        return await asyncio.wait_for(
            asyncio.to_thread(_chat().live_written_questions, member_id, 5), LIVE_TIMEOUT_S)
    except Exception:
        return None


def member_by_id(member_id: int) -> dict | None:
    return next((m for m in _chat().MEMBERS if m["id"] == member_id), None)


def resolve_member(text: str) -> dict | None:
    chat = _chat()
    folded = f" {chat.normalized(text)} "
    by_name = [m for m in chat.MEMBERS if f" {chat.normalized(m['name'])} " in folded]
    if by_name:
        return max(by_name, key=lambda m: len(m["name"]))
    return chat.find_member(text)


# --- commands ------------------------------------------------------------------

async def handle_command(store: WatchStore, subscriber: str, text: str) -> str:
    chat = _chat()
    text = chat.clean(text or "", MAX_TEXT)
    lower = text.lower()
    subs = store.subs()

    if re.match(r"^\s*(?:stop\s+advent)\b", lower):
        if subscriber in subs:
            subs[subscriber]["advent"] = False
            store.save_subs(subs)
        return "Stopped the daily Westminster Unwrapped door."

    if re.match(r"^\s*(?:advent|daily\s+door)\b", lower):
        if subscriber not in subs and len(subs) >= MAX_SUBSCRIBERS:
            return "The watch list is full right now. Please try again later."
        entry = store.entry(subs, subscriber)
        entry["advent"] = True
        door = today_door()
        if door:
            entry["advent_day"] = int(door["day"])
        store.save_subs(subs)
        intro = "You'll get one Westminster Unwrapped door a day until 24 December. Say \"stop advent\" to stop."
        return f"{intro}\n\n{door_text(door)}" if door else intro + " The calendar runs 1-24 December."

    if re.match(r"^\s*my\s+watch", lower):
        entry = subs.get(subscriber)
        if not entry or (not entry["members"] and not entry["advent"]):
            return "You're not following anything yet. Try \"watch Rachel Blake\" or \"advent\"."
        names = [f"{m['name']} ({m['seat']})" for m in map(member_by_id, entry["members"]) if m]
        lines = [f"Following: {', '.join(names)}" if names else "Not following any MPs."]
        lines.append("Daily Unwrapped door: on" if entry["advent"] else "Daily Unwrapped door: off")
        return "\n".join(lines)

    if re.match(r"^\s*(?:what'?s\s+new|any\s+updates|updates)\b", lower):
        entry = subs.get(subscriber)
        if not entry or not entry["members"]:
            return "You're not following any MPs yet. Try \"watch Rachel Blake\"."
        parts = []
        seen = store.seen()
        for member_id in entry["members"]:
            member = member_by_id(member_id)
            rows = await live_rows(member_id)
            if member is None or rows is None:
                continue
            key = f"{subscriber}|{member_id}"
            new = [r for r in rows if r["url"] not in set(seen.get(key, []))]
            seen[key] = sorted({*seen.get(key, []), *(r["url"] for r in rows)})[-50:]
            if new:
                parts.append(f"{member['name']} ({member['seat']}):\n{question_lines(member, new)}")
        store.save_seen(seen)
        return ("New written questions, live from the UK Parliament API:\n\n" + "\n\n".join(parts)) if parts \
            else "Nothing new since you last checked."

    unwatch = re.match(r"^\s*(?:unwatch|unfollow|stop\s+(?:watching|following))\s*(.*)$", text, re.I)
    if unwatch:
        entry = subs.get(subscriber)
        target = unwatch.group(1).strip()
        if not entry:
            return "You're not following anything."
        if target.lower() in {"all", "everything", "everyone"}:
            entry["members"] = []
            store.save_subs(subs)
            return "Stopped following all MPs."
        member = resolve_member(target)
        if not member or member["id"] not in entry["members"]:
            return "You're not following that MP. Say \"my watches\" to see your list."
        entry["members"].remove(member["id"])
        store.save_subs(subs)
        return f"Stopped following {member['name']}."

    watch = re.match(r"^\s*(?:watch|follow)\s+(.+)$", text, re.I)
    if watch:
        member = resolve_member(watch.group(1))
        if not member:
            return "I couldn't find that MP or constituency. Try a full name like \"watch Rachel Blake\"."
        if subscriber not in subs and len(subs) >= MAX_SUBSCRIBERS:
            return "The watch list is full right now. Please try again later."
        entry = store.entry(subs, subscriber)
        if member["id"] in entry["members"]:
            return f"You're already following {member['name']}."
        if len(entry["members"]) >= MAX_MEMBERS_PER_SUBSCRIBER:
            return f"You can follow up to {MAX_MEMBERS_PER_SUBSCRIBER} MPs. Unwatch one first."
        entry["members"].append(member["id"])
        store.save_subs(subs)
        rows = await live_rows(member["id"])
        if rows:  # baseline: only questions after today will be sent
            seen = store.seen()
            seen[f"{subscriber}|{member['id']}"] = sorted(r["url"] for r in rows)
            store.save_seen(seen)
        latest = f"\n\nLatest, live from the UK Parliament API:\n{question_lines(member, rows[:1])}" if rows else ""
        return (f"Following {member['name']} ({member['seat']}). I'll message you when they table a new written "
                f"question. Say \"what's new\" any time, or \"unwatch {member['name']}\" to stop.{latest}\n"
                "Asking a question shows parliamentary activity, not an outcome.")

    return ("I can follow MPs and send Westminster Unwrapped doors. Try \"watch Rachel Blake\", \"advent\", "
            "\"my watches\" or \"what's new\".")


async def collect_updates(store: WatchStore, now: datetime | None = None) -> list[tuple[str, str]]:
    """(subscriber, message) pairs for new questions and today's door; updates seen state."""
    subs, seen = store.subs(), store.seen()
    door = today_door(now)
    out: list[tuple[str, str]] = []
    cache: dict[int, list[dict] | None] = {}
    for subscriber, entry in subs.items():
        parts = []
        for member_id in entry.get("members", []):
            if member_id not in cache:
                cache[member_id] = await live_rows(member_id)
            rows, member = cache[member_id], member_by_id(member_id)
            if not rows or member is None:
                continue
            key = f"{subscriber}|{member_id}"
            if key not in seen:  # first check: set the baseline silently
                seen[key] = sorted(r["url"] for r in rows)
                continue
            new = [r for r in rows if r["url"] not in set(seen[key])]
            if new:
                parts.append(f"{member['name']} tabled new written questions:\n{question_lines(member, new)}")
                seen[key] = sorted({*seen[key], *(r["url"] for r in rows)})[-50:]
        if entry.get("advent") and door and int(door["day"]) > int(entry.get("advent_day", 0)):
            parts.append(door_text(door))
            entry["advent_day"] = int(door["day"])
        if parts:
            out.append((subscriber, "\n\n".join(parts)))
    store.save_subs(subs)
    store.save_seen(seen)
    return out


# --- agent -------------------------------------------------------------------------

def chat_reply(text: str) -> ChatMessage:
    return ChatMessage(timestamp=datetime.now(timezone.utc), msg_id=uuid4(),
                       content=[TextContent(type="text", text=text[:3200]), EndSessionContent(type="end-session")])


def create_agent() -> Agent:
    seed = os.environ.get("WATCH_AGENT_SEED")
    if not seed:
        raise RuntimeError("Set WATCH_AGENT_SEED to a private seed (different from the other agents).")
    agent = Agent(name="Westminster Watch Agent", seed=seed,
                  port=int(os.environ.get("WATCH_AGENT_PORT", "8003")), mailbox=True, publish_agent_details=True)
    storage_dir = Path(os.environ.get("WATCH_STORAGE_DIR") or Path.home() / ".ask-westminster")
    storage_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    store = WatchStore(KeyValueStore(f"watch-{agent.address[:16]}", cwd=str(storage_dir)))
    forwarded = watch_protocol()
    chat_proto = Protocol(spec=chat_protocol_spec)

    @forwarded.on_message(WatchRequest, replies=WatchResponse)
    async def handle_forwarded(ctx: Context, sender: str, request: WatchRequest):
        if sender not in allowed_senders():
            await ctx.send(sender, WatchResponse(request_id=request.request_id, text="", error="sender not allowed"))
            return
        if not re.fullmatch(r"agent1[0-9a-z]{20,90}", request.subscriber or ""):
            await ctx.send(sender, WatchResponse(request_id=request.request_id, text="", error="bad subscriber"))
            return
        ctx.logger.info("watch command (forwarded): action=%s subscriber=%s",
                        (request.text.split() or ["?"])[0].lower()[:12],
                        hashlib.sha256(request.subscriber.encode()).hexdigest()[:8])
        text = await handle_command(store, request.subscriber, request.text)
        await ctx.send(sender, WatchResponse(request_id=request.request_id, text=text))

    @chat_proto.on_message(ChatMessage)
    async def handle_chat(ctx: Context, sender: str, msg: ChatMessage):
        await ctx.send(sender, ChatAcknowledgement(timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id))
        text = " ".join(item.text for item in msg.content if isinstance(item, TextContent)).strip()
        if text:
            ctx.logger.info("watch command (direct chat): action=%s subscriber=%s",
                            (text.split() or ["?"])[0].lower()[:12], hashlib.sha256(sender.encode()).hexdigest()[:8])
            await ctx.send(sender, chat_reply(await handle_command(store, sender, text)))

    @chat_proto.on_message(ChatAcknowledgement)
    async def handle_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
        return

    @agent.on_interval(period=interval_s())
    async def check_watches(ctx: Context):
        for subscriber, message in await collect_updates(store):
            try:
                await ctx.send(subscriber, chat_reply(message))
            except Exception as exc:
                ctx.logger.info("watch delivery failed: %s", type(exc).__name__)
        ctx.logger.info("watch check done: %d subscriber(s)", len(store.subs()))

    agent.include(forwarded, publish_manifest=True)
    agent.include(chat_proto, publish_manifest=True)
    return agent


if __name__ == "__main__":
    create_agent().run()
