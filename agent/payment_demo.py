"""Opt-in, strictly offline Agent Payment Protocol demonstration.

No ledger, invoice, network access, agent startup, or registration is used.
"""
from __future__ import annotations

import asyncio
import inspect
import time
import uuid

from uagents import Protocol
from dataclasses import dataclass
from typing import Awaitable, Callable

from uagents_core.contrib.protocols.payment import (
    CancelPayment, CommitPayment, CompletePayment, Funds, RejectPayment,
    RequestPayment, payment_protocol_spec,
)

PRICE = Funds(amount="1.00", currency="GBP", payment_method="offline-demo")
SELLER = "local-newsroom-demo"


@dataclass(frozen=True)
class _Quote:
    quote_id: str
    buyer: str
    session: str
    expires: float


class _LocalVerifierFixture:
    """Test-only stand-in; client-provided payment claims are never evidence."""
    def __init__(self, verified: bool = True):
        self.verified = verified
        self.calls = 0

    async def verify(self, transaction_id: str, *, buyer: str, quote_id: str) -> bool:
        self.calls += 1
        return self.verified and transaction_id == f"fixture:{buyer}:{quote_id}"


class _SellerSimulation:
    def __init__(self, build_brief, verifier, *, clock=time.monotonic):
        self.build_brief, self.verifier, self.clock = build_brief, verifier, clock
        self.quotes: dict[str, _Quote] = {}
        self.used: set[str] = set()
        self.deliveries = 0
        self.protocol = Protocol(spec=payment_protocol_spec, role="seller")
        self._register_handlers()

    def _register_handlers(self):
        @self.protocol.on_message(CommitPayment)
        async def on_commit(ctx, sender, msg):
            reply, body = await self.commit(sender, ctx.session, msg.reference, msg)
            return reply, body

    async def handle(self, buyer: str, session: str, msg: CommitPayment):
        """Exercise the registered protocol callback without an agent or network."""
        from uagents_core.models import Model
        digest = Model.build_schema_digest(CommitPayment)
        from types import SimpleNamespace
        return await self.protocol._signed_message_handlers[digest](SimpleNamespace(session=session), buyer, msg)

    def request(self, buyer: str, session: str, *, ttl: int = 60) -> RequestPayment:
        qid = uuid.uuid4().hex
        self.quotes[qid] = _Quote(qid, buyer, session, self.clock() + ttl)
        return RequestPayment(accepted_funds=[PRICE], recipient=SELLER,
                              deadline_seconds=ttl, reference=qid,
                              description="Optional newsroom batch report (simulation only)")

    async def commit(self, buyer: str, session: str, quote_id: str, msg: CommitPayment):
        q = self.quotes.get(quote_id)
        if not q or quote_id in self.used:
            return CancelPayment(transaction_id=msg.transaction_id, reason="unknown or replayed quote"), None
        # Invalid identity/context must not consume a legitimate buyer quote.
        if q.buyer != buyer or q.session != session:
            return CancelPayment(transaction_id=msg.transaction_id, reason="quote owner mismatch"), None
        # Reserve before awaits to make concurrent valid repeats single-delivery.
        self.used.add(quote_id)
        if (self.clock() >= q.expires
                or msg.funds != PRICE or msg.recipient != SELLER
                or msg.reference != quote_id):
            return CancelPayment(transaction_id=msg.transaction_id, reason="quote mismatch or expired"), None
        try:
            if not await self.verifier.verify(msg.transaction_id, buyer=buyer, quote_id=quote_id):
                return CancelPayment(transaction_id=msg.transaction_id, reason="fixture did not verify"), None
            result = self.build_brief()
            if inspect.isawaitable(result):
                result = await result
            if result is None or not str(result).strip():
                return CancelPayment(transaction_id=msg.transaction_id, reason="empty delivery"), None
        except Exception:
            return CancelPayment(transaction_id=msg.transaction_id, reason="verification or delivery failed"), None
        self.deliveries += 1
        return CompletePayment(transaction_id=msg.transaction_id), str(result)


def _invoke_callback(callback):
    result = callback()
    return result


async def run_demo(build_brief: Callable[[], str | Awaitable[str]]) -> str:
    """Run a local simulation and return a labelled transcript; never contacts a rail."""
    verifier = _LocalVerifierFixture()
    seller = _SellerSimulation(build_brief, verifier)
    lines = ["OFFLINE SIMULATION — no charge, invoice, or real payment rail.",
             "Free checks remain free; optional £1 GBP newsroom batch report.",
             f"Protocol: {payment_protocol_spec.name} seller role."]
    buyer, session = "buyer-demo", "session-demo"
    req = seller.request(buyer, session)
    lines.append(f"RequestPayment quote={req.reference} funds=£1.00 GBP (offline-demo)")
    msg = CommitPayment(funds=PRICE, recipient=SELLER,
                        transaction_id=f"fixture:{buyer}:{req.reference}", reference=req.reference)
    reply, brief = await seller.handle(buyer, session, msg)
    if isinstance(reply, CompletePayment):
        lines.append("CompletePayment: locally verified fixture; delivery follows.")
        lines.append(f"DELIVERED (simulation): {brief}")
    else:
        lines.append(f"CancelPayment: {reply.reason}; no delivery.")
    return "\n".join(lines)


if __name__ == "__main__":
    from agent.editor_desk import build_brief
    print(asyncio.run(run_demo(build_brief)))
