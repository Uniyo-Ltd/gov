import asyncio
import importlib.util
import os
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from uagents_core.contrib.protocols.chat import ChatMessage, EndSessionContent, MetadataContent, TextContent
from agent import edition_options, editor_desk

PATH = Path(__file__).resolve().parents[1] / "agent" / "uagents_chat.py"
spec = importlib.util.spec_from_file_location("edition_chat_adapter", PATH)
chat = importlib.util.module_from_spec(spec)
spec.loader.exec_module(chat)


class EditionChatTests(unittest.TestCase):
    def get_handler(self):
        previous = os.environ.get("UAGENT_SEED")
        os.environ["UAGENT_SEED"] = "test-only-seed"
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            def include(agent, protocol, publish_manifest=False):
                agent._signed_message_handlers.update(protocol._signed_message_handlers)
            with patch.object(chat.Agent, "include", include):
                agent = chat.create_agent()
            return next(fn for fn in agent._signed_message_handlers.values() if fn.__name__ == "handle_message")
        finally:
            loop.close()
            asyncio.set_event_loop(None)
            if previous is None: os.environ.pop("UAGENT_SEED", None)
            else: os.environ["UAGENT_SEED"] = previous

    def test_menu_returns_module_content_without_ending_session(self):
        options = types.ModuleType("agent.edition_options")
        options.edition_choice = lambda text: "menu"
        options.menu_content = edition_options.menu_content
        ctx = types.SimpleNamespace(session=uuid4(), send=AsyncMock())
        with patch.dict(sys.modules, {"agent.edition_options": options}):
            asyncio.run(self.get_handler()(ctx, "sender", ChatMessage(content=[TextContent(type="text", text="menu")])) )
        reply = ctx.send.await_args_list[-1].args[1]
        self.assertEqual([type(item) for item in reply.content], [TextContent, MetadataContent])
        self.assertFalse(any(isinstance(item, EndSessionContent) for item in reply.content))

    def test_plain_edition_uses_bounded_builder_and_ends(self):
        options = types.ModuleType("agent.edition_options")
        options.edition_choice = lambda text: "plain"
        options.render_edition = lambda brief, sponsored: brief + (" sponsored" if sponsored else "")
        desk = types.ModuleType("agent.editor_desk")
        desk.build_brief = AsyncMock(return_value="Full issue https://example.test/path")
        ctx = types.SimpleNamespace(session=uuid4(), send=AsyncMock())
        with patch.dict(sys.modules, {"agent.edition_options": options, "agent.editor_desk": desk}):
            asyncio.run(self.get_handler()(ctx, "sender", ChatMessage(content=[TextContent(type="text", text="plain")])) )
        reply = ctx.send.await_args_list[-1].args[1]
        self.assertIn("Full issue https://example.test/path", reply.text())
        self.assertTrue(any(isinstance(item, EndSessionContent) for item in reply.content))
        desk.build_brief.assert_awaited_once()

    def test_builder_failure_is_safe_and_free(self):
        options = types.ModuleType("agent.edition_options")
        options.edition_choice = lambda text: "sponsored"
        options.render_edition = lambda brief, sponsored: brief
        desk = types.ModuleType("agent.editor_desk")
        async def fail(): raise RuntimeError("provider failure")
        desk.build_brief = fail
        ctx = types.SimpleNamespace(session=uuid4(), send=AsyncMock())
        with patch.dict(sys.modules, {"agent.edition_options": options, "agent.editor_desk": desk}):
            asyncio.run(self.get_handler()(ctx, "sender", ChatMessage(content=[TextContent(type="text", text="sponsored")])) )
        reply = ctx.send.await_args_list[-1].args[1]
        self.assertIn("regular public-record checks remain free", reply.text())
        self.assertNotIn("Advertisement · fictional demo", reply.text())


    def test_real_menu_and_brief_plain_and_fictional_ad(self):
        self.assertIsNone(edition_options.edition_choice("please sponsor me"))
        menu = edition_options.menu_content()
        self.assertEqual([type(item) for item in menu], [TextContent, MetadataContent])
        self.assertEqual(menu[1].type, "metadata")
        outputs = {}
        for choice in ("plain", "sponsored"):
            options = types.ModuleType("agent.edition_options")
            options.edition_choice = edition_options.edition_choice
            options.menu_content = edition_options.menu_content
            options.render_edition = edition_options.render_edition
            ctx = types.SimpleNamespace(session=uuid4(), send=AsyncMock())
            with patch.dict(sys.modules, {"agent.edition_options": options}):
                asyncio.run(self.get_handler()(ctx, "sender", ChatMessage(
                    content=[TextContent(type="text", text=choice)])))
            reply = ctx.send.await_args_list[-1].args[1]
            outputs[choice] = reply.text()
            self.assertTrue(any(isinstance(item, EndSessionContent) for item in reply.content))
            self.assertTrue(reply.content[-1].type == "end-session")
            self.assertEqual(reply.text().count("https://"), 4)
        self.assertEqual(outputs["plain"], asyncio.run(editor_desk.build_brief()))
        self.assertNotIn("pay", outputs["plain"].lower())
        self.assertEqual(outputs["sponsored"].removesuffix(
            "\n\nAdvertisement · fictional demo\nA small preview from Paper Finch: a pocket notebook for everyday lists."
        ), outputs["plain"])
        self.assertIn("Advertisement · fictional demo", outputs["sponsored"])
    def test_exact_payment_demo_returns_offline_transcript_and_ends(self):
        ctx = types.SimpleNamespace(session=uuid4(), send=AsyncMock())
        asyncio.run(self.get_handler()(ctx, "sender", ChatMessage(
            content=[TextContent(type="text", text="PAYMENT DEMO")])))
        reply = ctx.send.await_args_list[-1].args[1]
        self.assertIn("OFFLINE SIMULATION", reply.text())
        self.assertIn("no charge", reply.text())
        self.assertIn("DELIVERED (simulation)", reply.text())
        self.assertEqual([type(item) for item in reply.content], [TextContent, EndSessionContent])
        self.assertEqual(len(reply.text()), len(reply.content[0].text))

    def test_nonexact_requests_do_not_enter_payment_demo(self):
        payment_demo = types.ModuleType("agent.payment_demo")
        payment_demo.run_demo = AsyncMock(return_value="unexpected")
        options = types.ModuleType("agent.edition_options")
        options.edition_choice = edition_options.edition_choice
        options.menu_content = edition_options.menu_content
        options.render_edition = edition_options.render_edition
        for text in ("payment demos", "please payment demo", "sponsored payment demo", "plain"):
            ctx = types.SimpleNamespace(session=uuid4(), send=AsyncMock())
            with patch.dict(sys.modules, {
                "agent.payment_demo": payment_demo,
                "agent.edition_options": options,
            }):
                asyncio.run(self.get_handler()(ctx, "sender", ChatMessage(
                    content=[TextContent(type="text", text=text)])))
        payment_demo.run_demo.assert_not_awaited()

if __name__ == "__main__": unittest.main()
