"""Nebius Token Factory client: turns gathered evidence into a structured reply.

The model only selects and phrases; it may cite evidence ids it was given and
nothing else. The caller validates the ids and renders links itself, so the
model can never introduce a URL. Any failure raises, and the caller falls back
to the deterministic offline answer.
"""
from __future__ import annotations

import json
import os
import re
import time
from urllib.request import Request, urlopen

SYSTEM_PROMPT = """You answer questions about UK MPs and local public changes using ONLY the evidence items given.
Rules:
- Use only facts stated in the evidence. If the evidence does not answer the question, say so plainly.
- Cite evidence by id (e.g. "E2"). Never write URLs.
- A campaign, a promise, a published timetable and an actual outcome are different things. Never give sole credit
  to one person unless the evidence says so. Election margins are not evidence of performance.
- Never write "did not", "has not", "never" or "no evidence that X happened" about a person's actions. The evidence is
  only a sample of the record. Write "The record shows … but does not show …" instead. Only use "contradicted" when an
  evidence item directly states the opposite of the claim.
- No accusations, no party-political advice.
- If the user quoted a claim to check, give a verdict: supported, partly supported, contradicted, or not enough evidence,
  and a corrected sentence that the evidence supports.
Reply with JSON only, no prose around it:
{"answer": "<=90 words", "verdict": "supported|partly supported|contradicted|not enough evidence|null",
 "corrected": "<corrected sentence or null>", "evidence_ids": ["E1"], "limits": "<=40 words on what the evidence cannot show"}"""

VERDICTS = {"supported", "partly supported", "contradicted", "not enough evidence"}


def enabled() -> bool:
    return bool(os.environ.get("NEBIUS_API_KEY", "").strip())


def _endpoint() -> str:
    return os.environ.get("NEBIUS_BASE_URL", "https://api.tokenfactory.nebius.com/v1/").rstrip("/") + "/"


def _post(path: str, body: dict, timeout: float) -> dict:
    req = Request(_endpoint() + path, data=json.dumps(body).encode(), method="POST", headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {os.environ['NEBIUS_API_KEY'].strip()}",
    })
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read(200_000))


def list_models(timeout: float = 10) -> list[str]:
    req = Request(_endpoint() + "models", headers={"Authorization": f"Bearer {os.environ['NEBIUS_API_KEY'].strip()}"})
    with urlopen(req, timeout=timeout) as resp:
        return sorted(m["id"] for m in json.loads(resp.read()).get("data", []))


def compose(question: str, member: dict, evidence: list[dict]) -> dict:
    """Return {"answer", "verdict", "corrected", "evidence_ids", "limits", "model", "latency_s"}."""
    model = os.environ.get("NEBIUS_MODEL", "").strip() or "Qwen/Qwen3-30B-A3B-Instruct-2507"
    timeout = float(os.environ.get("NEBIUS_TIMEOUT_S", "8"))
    payload = {
        "member": {"name": member["name"], "constituency": member["seat"], "party": member.get("party")},
        "evidence": [{"id": e["id"], "kind": e["kind"], "date": e.get("date"), "text": e["text"]} for e in evidence],
    }
    started = time.monotonic()
    data = _post("chat/completions", {
        "model": model,
        "temperature": 0.1,
        "max_tokens": 450,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Evidence:\n{json.dumps(payload, ensure_ascii=False)}\n\nQuestion: {question}"},
        ],
    }, timeout)
    content = data["choices"][0]["message"]["content"] or ""
    result = _parse(content)
    known = {e["id"] for e in evidence}
    ids = [i for i in result.get("evidence_ids") or [] if isinstance(i, str) and i in known]
    if not isinstance(result.get("answer"), str) or not result["answer"].strip():
        raise ValueError("model returned no answer")
    if not ids:
        raise ValueError("model cited no valid evidence")
    verdict = result.get("verdict")
    return {
        "answer": _no_urls(result["answer"]),
        "verdict": verdict if verdict in VERDICTS else None,
        "corrected": _no_urls(result["corrected"]) if isinstance(result.get("corrected"), str) and result["corrected"].strip() else None,
        "evidence_ids": ids,
        "limits": _no_urls(result["limits"]) if isinstance(result.get("limits"), str) else None,
        "model": model,
        "latency_s": round(time.monotonic() - started, 2),
    }


def _parse(content: str) -> dict:
    content = re.sub(r"<think>.*?</think>", "", content, flags=re.S).strip()  # reasoning models
    match = re.search(r"\{.*\}", content, re.S)
    if not match:
        raise ValueError("model reply was not JSON")
    return json.loads(match.group(0))


def _no_urls(text: str) -> str:
    return re.sub(r"https?://\S+", "", text).strip()
