import asyncio
import unittest

from uagents_core.contrib.protocols.payment import CancelPayment, CommitPayment, CompletePayment, Funds

from agent.payment_demo import (
    PRICE, SELLER, _LocalVerifierFixture, _SellerSimulation, run_demo,
)


class PaymentDemoTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.calls = 0
        async def build():
            self.calls += 1
            return "report"
        self.build = build
        self.clock = [100.0]
        self.verifier = _LocalVerifierFixture()
        self.sim = _SellerSimulation(build, self.verifier, clock=lambda: self.clock[0])
        self.quote = self.sim.request("buyer", "session")

    def commit(self, *, buyer="buyer", session="session", quote=None, funds=PRICE,
               recipient=SELLER, transaction_id=None):
        qid = quote or self.quote.reference
        return CommitPayment(funds=funds, recipient=recipient,
            transaction_id=transaction_id or f"fixture:{buyer}:{qid}", reference=qid)

    async def test_verified_delivers_once_and_replay_rejected(self):
        reply, body = await self.sim.commit("buyer", "session", self.quote.reference, self.commit())
        self.assertIsInstance(reply, CompletePayment)
        self.assertEqual(body, "report")
        reply, body = await self.sim.commit("buyer", "session", self.quote.reference, self.commit())
        self.assertIsInstance(reply, CancelPayment)
        self.assertIsNone(body)
        self.assertEqual((self.calls, self.sim.deliveries), (1, 1))

    async def test_concurrent_repeats_deliver_at_most_once(self):
        q = self.sim.request("buyer", "session")
        msg = self.commit(quote=q.reference)
        results = await asyncio.gather(*(
            self.sim.commit("buyer", "session", q.reference, msg) for _ in range(8)
        ))
        self.assertEqual(sum(isinstance(reply, CompletePayment) for reply, _ in results), 1)
        self.assertEqual((self.calls, self.sim.deliveries), (1, 1))

    async def test_wrong_buyer_and_session_do_not_deliver(self):
        for buyer, session in (("intruder", "session"), ("buyer", "other")):
            q = self.sim.request("buyer", "session")
            reply, body = await self.sim.commit(buyer, session, q.reference,
                self.commit(buyer=buyer, session=session, quote=q.reference))
            self.assertIsInstance(reply, CancelPayment)
            self.assertIsNone(body)
        self.assertEqual(self.calls, 0)

    async def test_wrong_sender_does_not_burn_valid_quote(self):
        q = self.sim.request("buyer", "session")
        reply, _ = await self.sim.commit("intruder", "session", q.reference,
            self.commit(buyer="intruder", quote=q.reference))
        self.assertIsInstance(reply, CancelPayment)
        reply, body = await self.sim.commit("buyer", "session", q.reference,
            self.commit(quote=q.reference))
        self.assertIsInstance(reply, CompletePayment)
        self.assertEqual(body, "report")

    async def test_empty_or_failed_delivery_cancels(self):
        self.sim.build_brief = lambda: "  "
        reply, body = await self.sim.commit("buyer", "session", self.quote.reference, self.commit())
        self.assertIsInstance(reply, CancelPayment)
        self.assertIsNone(body)
        self.assertEqual(self.sim.deliveries, 0)

    async def test_protocol_handler_callback_is_exercised(self):
        reply, body = await self.sim.handle("buyer", "session", self.commit())
        self.assertIsInstance(reply, CompletePayment)
        self.assertEqual(body, "report")

    async def test_wrong_amount_expiry_and_unverified_do_not_deliver(self):
        q = self.sim.request("buyer", "session")
        bad = Funds(amount="0.01", currency=PRICE.currency, payment_method=PRICE.payment_method)
        reply, body = await self.sim.commit("buyer", "session", q.reference, self.commit(quote=q.reference, funds=bad))
        self.assertIsInstance(reply, CancelPayment); self.assertIsNone(body)
        q = self.sim.request("buyer", "session")
        self.clock[0] += 61
        reply, body = await self.sim.commit("buyer", "session", q.reference, self.commit(quote=q.reference))
        self.assertIsInstance(reply, CancelPayment); self.assertIsNone(body)
        self.clock[0] = 100
        q = self.sim.request("buyer", "session")
        self.verifier.verified = False
        reply, body = await self.sim.commit("buyer", "session", q.reference, self.commit(quote=q.reference))
        self.assertIsInstance(reply, CancelPayment); self.assertIsNone(body)
        self.assertEqual((self.calls, self.sim.deliveries), (0, 0))

    async def test_standalone_transcript_explicitly_simulated(self):
        calls = []
        transcript = await run_demo(lambda: calls.append(1) or "demo report")
        self.assertIn("OFFLINE SIMULATION", transcript)
        self.assertIn("DELIVERED (simulation): demo report", transcript)
        self.assertEqual(len(calls), 1)
        self.assertIn("no charge", transcript)


if __name__ == "__main__":
    unittest.main()
