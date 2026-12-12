"""Offline, signed local editorial collaboration; not a registered agent."""

import asyncio
import hashlib
import json
import os
from pathlib import Path
from typing import Any

from uagents import Context, Model, Protocol
from uagents_core.identity import Identity

ROOT = Path(__file__).resolve().parents[1]
CASES = [
    ("reading-22", "Was the Reading Pink 22 cancelled in July?", 4654),
    (
        "thanet-44",
        "Did Polly Billington single-handedly get the Thanet 44 every half hour from Ramsgate to Canterbury in September 2026?",
        5123,
    ),
]
REQUIRED = {
    "reading-22": [
        (
            "reading-council-2026-07-15",
            "2026-07-15",
            "https://media.reading.gov.uk/news/council-steps-in-to-save-pink-22",
        ),
        (
            "reading-buses-2026-07-15",
            "2026-07-15",
            "https://www.reading-buses.co.uk/pink-22-saved",
        ),
    ],
    "thanet-44": [
        (
            "stagecoach-2026-08-24",
            "2026-08-24",
            "https://www.stagecoachbus.com/news/south-east/2026/august/thanet-and-dover-network-changes-from-20-september-2026",
        ),
        (
            "billington-2026-09-04",
            "2026-09-04",
            "https://pollybillington.org.uk/2026/09/04/polly-attends-launch-of-new-ramsgate-to-canterbury-bus-link-she-campaigned-for/",
        ),
    ],
}
CLAIMS = {"reading-22": ("continuation",), "thanet-44": ("frequency", "sole credit")}


class ResearchTask(Model):
    case_id: str
    question: str
    member_id: int


class ResearchResult(Model):
    case_id: str
    result: dict[str, Any]
    error: str = ""


class EditorialTask(Model):
    case_id: str
    result: dict[str, Any]


class EditorialDecision(Model):
    case_id: str
    accepted: bool
    text: str


RESEARCH_PROTOCOL = Protocol(name="local-research")
EDITORIAL_PROTOCOL = Protocol(name="local-editorial")
_RESEARCH_IDENTITY = Identity.generate()
_EDITORIAL_IDENTITY = Identity.generate()


def _require_sender(sender: str, expected: Identity) -> None:
    if sender != expected.address:
        raise ValueError("untrusted message sender")


async def _research_handler(ctx: Context, sender: str, task: ResearchTask):
    _require_sender(sender, _EDITORIAL_IDENTITY)
    result = await _research(task)
    return _signed(_RESEARCH_IDENTITY, result)


def _editorial_handler(ctx: Context, sender: str, task: EditorialTask):
    _require_sender(sender, _RESEARCH_IDENTITY)
    return _signed(_EDITORIAL_IDENTITY, _edit(task))


@RESEARCH_PROTOCOL.on_message(ResearchTask, replies=ResearchResult)
async def receive_research(ctx: Context, sender: str, task: ResearchTask):
    return await _research_handler(ctx, sender, task)


@EDITORIAL_PROTOCOL.on_message(EditorialTask, replies=EditorialDecision)
async def receive_editorial(ctx: Context, sender: str, task: EditorialTask):
    return _editorial_handler(ctx, sender, task)


def _signed(identity: Identity, model: Model) -> tuple[bytes, str]:
    data = model.model_dump_json().encode()
    return data, identity.sign_digest(hashlib.sha256(data).digest())


def _verified_model(
    sender: str,
    data: bytes,
    signature: str,
    model_type: type[Model],
    expected: Identity,
):
    _require_sender(sender, expected)
    try:
        valid = Identity.verify_digest(sender, hashlib.sha256(data).digest(), signature)
    except Exception:
        valid = False
    if not valid:
        raise ValueError("message signature failed")
    return model_type.model_validate_json(data)


async def _deliver(protocol, sender_identity: Identity, message: Model):
    digest = Model.build_schema_digest(type(message))
    handler = protocol.signed_message_handlers.get(digest)
    if handler is None:
        raise ValueError("no signed handler for message")
    wire, signature = _signed(sender_identity, message)
    expected_sender = (
        _EDITORIAL_IDENTITY if protocol is RESEARCH_PROTOCOL else _RESEARCH_IDENTITY
    )
    decoded = _verified_model(
        sender_identity.address, wire, signature, type(message), expected_sender
    )
    response = await handler(None, sender_identity.address, decoded)
    response_type = {
        ResearchTask: ResearchResult,
        EditorialTask: EditorialDecision,
    }[type(message)]
    return _verified_model(
        protocol is RESEARCH_PROTOCOL
        and _RESEARCH_IDENTITY.address
        or _EDITORIAL_IDENTITY.address,
        response[0],
        response[1],
        response_type,
        _RESEARCH_IDENTITY if protocol is RESEARCH_PROTOCOL else _EDITORIAL_IDENTITY,
    )


async def build_brief() -> str:
    sections = []
    for case_id, question, member_id in CASES:
        request = ResearchTask(case_id=case_id, question=question, member_id=member_id)
        result = await _deliver(RESEARCH_PROTOCOL, _EDITORIAL_IDENTITY, request)
        if result.error or result.case_id != case_id:
            raise ValueError("research failed")
        decision = await _deliver(
            EDITORIAL_PROTOCOL,
            _RESEARCH_IDENTITY,
            EditorialTask(case_id=case_id, result=result.result),
        )
        if decision.case_id != case_id or not decision.accepted:
            raise ValueError("editorial validation failed")
        sections.append(decision.text)
    return "\n\n".join(sections)


async def _research(task: ResearchTask) -> ResearchResult:
    try:
        process = await asyncio.create_subprocess_exec(
            "node",
            str(ROOT / "agent/claim-cli.mjs"),
            cwd=ROOT,
            env={"PATH": os.environ.get("PATH", "")},
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            output, _ = await asyncio.wait_for(
                process.communicate(
                    json.dumps(
                        {"question": task.question, "memberId": task.member_id}
                    ).encode()
                ),
                3,
            )
        except asyncio.TimeoutError:
            process.kill()
            await process.communicate()
            raise
        if process.returncode:
            return ResearchResult(
                case_id=task.case_id, result={}, error="research failed"
            )
        data = json.loads(output)
        return ResearchResult(
            case_id=task.case_id,
            result=data if isinstance(data, dict) else {},
        )
    except Exception:
        return ResearchResult(case_id=task.case_id, result={}, error="research failed")


def _edit(task: EditorialTask) -> EditorialDecision:
    result = task.result
    if result.get("caseId") != task.case_id or result.get("status") != "checked":
        return EditorialDecision(case_id=task.case_id, accepted=False, text="")
    citations = REQUIRED[task.case_id]
    sources = result.get("sources")
    if not isinstance(sources, list) or not all(
        any(
            isinstance(source, dict)
            and (source.get("id"), source.get("date"), source.get("url")) == citation
            for source in sources
        )
        for citation in citations
    ):
        return EditorialDecision(case_id=task.case_id, accepted=False, text="")
    findings = result.get("findings")
    if not isinstance(findings, list) or not findings:
        return EditorialDecision(case_id=task.case_id, accepted=False, text="")
    for claim in CLAIMS[task.case_id]:
        matching = [
            finding
            for finding in findings
            if isinstance(finding, dict)
            and claim in str(finding.get("phrase", "")).lower()
        ]
        verdict = "contradicted" if claim != "sole credit" else "unsupported"
        if not matching or any(
            finding.get("verdict") != verdict for finding in matching
        ):
            return EditorialDecision(case_id=task.case_id, accepted=False, text="")
    answer = result.get("answer")
    corrected = result.get("correctedCopy")
    if not isinstance(answer, str) or not answer.strip():
        return EditorialDecision(case_id=task.case_id, accepted=False, text="")
    if not isinstance(corrected, str) or not corrected.strip():
        return EditorialDecision(case_id=task.case_id, accepted=False, text="")
    references = "; ".join(
        f"Public record ({date}): {url}" for _, date, url in citations
    )
    label = "Reading" if task.case_id == "reading-22" else "East Thanet"
    text = f"## {label}\n{corrected.strip()}\n{answer.strip()}\nSources: {references}"
    return EditorialDecision(case_id=task.case_id, accepted=True, text=text)
