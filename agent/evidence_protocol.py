"""Message models shared by the chat agent and the Westminster Evidence Agent."""
from __future__ import annotations

from typing import Any

from uagents import Model, Protocol

PROTOCOL_NAME = "WestminsterEvidence"
PROTOCOL_VERSION = "0.1.0"


class EvidenceRequest(Model):
    request_id: str
    question: str
    member_id: int | None = None
    include_live: bool = False
    open_check: bool = False  # when no reviewed case matches, check the MP's live parliamentary record


class EvidenceResponse(Model):
    request_id: str
    result: dict[str, Any] | None = None
    live_questions: list[dict[str, Any]] = []
    error: str = ""


def evidence_protocol() -> Protocol:
    return Protocol(name=PROTOCOL_NAME, version=PROTOCOL_VERSION)
