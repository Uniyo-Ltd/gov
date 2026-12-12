"""Westminster Evidence Agent: checks a public claim against dated sources for other agents.

The chat agent (agent/uagents_chat.py) sends an EvidenceRequest and gets an
EvidenceResponse back. This agent runs the same reviewed claim checker as the chat
agent (agent/claim-cli.mjs via check_claim) and, when asked, the member's latest
written questions from the UK Parliament API. It never writes prose for users and
never sees who the end user is: only the question text and an optional member id.

Settings (environment):
  EVIDENCE_AGENT_SEED       private seed for this agent's identity (required)
  EVIDENCE_AGENT_PORT       local port, default 8002
  EVIDENCE_ALLOWED_SENDERS  optional comma-separated agent addresses allowed to ask
  TAVILY_API_KEY            optional: recheck the reviewed source pages live via Tavily Extract
"""
from __future__ import annotations

import asyncio
import importlib
import os
import time
from pathlib import Path

from uagents import Agent, Context

if __package__:
    from . import tavily_sources
    from .evidence_protocol import EvidenceRequest, EvidenceResponse, evidence_protocol
else:  # run as a script: python agent/evidence_agent.py
    import tavily_sources
    from evidence_protocol import EvidenceRequest, EvidenceResponse, evidence_protocol

MAX_QUESTION = 600
MAX_PER_SENDER_PER_MINUTE = 20
LIVE_TIMEOUT_S = 5


def _chat_module():
    """The chat agent's module, for its claim checker and live lookup helpers."""
    return importlib.import_module("agent.uagents_chat" if __package__ else "uagents_chat")


OPEN_CHECK_TIMEOUT_S = 15


def _open_check():
    return importlib.import_module("agent.open_check" if __package__ else "open_check")


def allowed_senders() -> set[str]:
    return {item.strip() for item in os.environ.get("EVIDENCE_ALLOWED_SENDERS", "").split(",") if item.strip()}


class SenderQuota:
    def __init__(self, per_minute: int = MAX_PER_SENDER_PER_MINUTE):
        self.per_minute = per_minute
        self.calls: dict[str, list[float]] = {}

    def allow(self, sender: str, now: float) -> bool:
        recent = [t for t in self.calls.get(sender, []) if now - t < 60]
        if len(recent) >= self.per_minute:
            self.calls[sender] = recent
            return False
        recent.append(now)
        self.calls[sender] = recent
        if len(self.calls) > 256:
            self.calls.pop(next(iter(self.calls)))
        return True


async def gather_evidence(request: EvidenceRequest) -> EvidenceResponse:
    """Run the claim checker and optional live lookup. Never raises."""
    chat = _chat_module()
    question = chat.clean(request.question or "", MAX_QUESTION)
    if not question:
        return EvidenceResponse(request_id=request.request_id, error="empty question")
    result = await asyncio.to_thread(chat.check_claim, question, request.member_id)
    live: list[dict] = []
    if request.include_live and request.member_id is not None:
        try:
            live = await asyncio.wait_for(
                asyncio.to_thread(chat.live_written_questions, request.member_id), LIVE_TIMEOUT_S)
        except Exception:
            live = []
    if not chat.reviewed_case_applies(question, result):
        result = None  # a reviewed case about a different topic must not answer this claim
    if result is None and request.open_check and request.member_id is not None:
        member = next((m for m in chat.MEMBERS if m["id"] == request.member_id), None)
        if member is not None:
            try:
                result = await asyncio.wait_for(asyncio.to_thread(_open_check().check, question, member), OPEN_CHECK_TIMEOUT_S)
            except Exception:
                result = None  # the chat agent then gives its usual safe answer
    if isinstance(result, dict) and result.get("mode") != "open" and tavily_sources.enabled():
        sources = result.get("sources") if isinstance(result.get("sources"), list) else []
        checks = tavily_sources.cached_checks(sources)
        if checks:
            result = {**result, "liveSourceChecks": checks}
        stale = tavily_sources.stale_ids(sources)
        if stale:  # refresh off the reply path; the next request gets the live result
            _refresh_in_background(stale)
    # result None means "no reviewed claim matched" (or the checker failed closed); the chat
    # agent then takes its own safe path, exactly as when it runs the checker locally.
    return EvidenceResponse(request_id=request.request_id, result=result, live_questions=live)


_refreshing: set[str] = set()


def _refresh_in_background(source_ids: list[str] | None = None) -> None:
    ids = [i for i in (source_ids or list(tavily_sources.CANONICAL)) if i not in _refreshing]
    if not ids:
        return
    _refreshing.update(ids)

    async def run():
        try:
            await asyncio.to_thread(tavily_sources.refresh, ids)
        except Exception:
            pass  # Tavily down: replies simply carry no live check
        finally:
            _refreshing.difference_update(ids)

    asyncio.get_running_loop().create_task(run())


def create_agent() -> Agent:
    seed = os.environ.get("EVIDENCE_AGENT_SEED")
    if not seed:
        raise RuntimeError("Set EVIDENCE_AGENT_SEED to a private seed (different from the chat agent's).")
    agent = Agent(name="Westminster Evidence Agent", seed=seed,
                  port=int(os.environ.get("EVIDENCE_AGENT_PORT", "8002")), mailbox=True, publish_agent_details=True)
    protocol = evidence_protocol()
    quota = SenderQuota()

    @agent.on_event("startup")
    async def warm_source_cache(ctx: Context):
        if tavily_sources.enabled():
            _refresh_in_background()

    @protocol.on_message(EvidenceRequest, replies=EvidenceResponse)
    async def handle_request(ctx: Context, sender: str, request: EvidenceRequest):
        allowed = allowed_senders()
        if allowed and sender not in allowed:
            await ctx.send(sender, EvidenceResponse(request_id=request.request_id, error="sender not allowed"))
            return
        if not quota.allow(sender, time.monotonic()):
            await ctx.send(sender, EvidenceResponse(request_id=request.request_id, error="rate limited"))
            return
        response = await gather_evidence(request)
        ctx.logger.info("evidence request %s: %s", request.request_id[:8], response.error or "ok")
        await ctx.send(sender, response)

    agent.include(protocol, publish_manifest=True)
    return agent


if __name__ == "__main__":
    create_agent().run()
