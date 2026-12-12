import json
import unittest

from agent.edition_options import edition_choice, menu_content, render_edition
from uagents_core.contrib.protocols.chat import MetadataContent, TextContent


class EditionOptionsTests(unittest.TestCase):
    def test_menu_has_card_and_text_fallback(self):
        content = menu_content()
        self.assertEqual(len(content), 2)
        self.assertIsInstance(content[0], TextContent)
        self.assertIsInstance(content[1], MetadataContent)
        self.assertIn("type your own text", content[0].text)
        self.assertIn("ad-free", content[0].text)
        metadata = content[1].metadata
        self.assertEqual(metadata["card_protocol_version"], "1")
        self.assertEqual(metadata["requires_card_interaction"], "true")
        self.assertEqual(metadata["card_kind"], "form")
        self.assertEqual(json.loads(metadata["card_payload"]), {
            "title": "Choose an edition",
            "fields": [{
                "name": "edition",
                "kind": "select",
                "label": "Edition",
                "required": True,
                "options": [
                    {"value": "plain", "label": "Free · no ad"},
                    {"value": "sponsored", "label": "Free · fictional ad preview"},
                ],
            }],
            "submit_cta": {
                "label": "Build brief",
                "selection": {"action": "choose_edition"},
            },
        })


class ExistingEditionBehaviorTests(unittest.TestCase):
    def test_only_explicit_choices_and_exact_reply_json(self):
        self.assertEqual(edition_choice(" EDITION "), "menu")
        self.assertEqual(edition_choice("Plain Edition"), "plain")
        self.assertEqual(edition_choice("Sponsored"), "sponsored")
        self.assertEqual(edition_choice('{"edition":"plain","action":"choose_edition"}'), "plain")
        self.assertEqual(edition_choice('{"edition":"sponsored","action":"choose_edition"}'), "sponsored")
        for text in (
            "please sponsor this",
            '{"edition":"sponsored"}',
            '{"edition":"sponsored","action":"other"}',
            '{"edition":"plain","action":"choose_edition","extra":1}',
            '{"choice":"plain"}',
            "",
        ):
            self.assertIsNone(edition_choice(text))

    def test_ad_is_opt_in_and_follows_unchanged_brief(self):
        brief = "Town A / Town B\nThe unchanged report."
        self.assertEqual(render_edition(brief, False), brief)
        result = render_edition(brief, True)
        self.assertTrue(result.startswith(brief + "\n\nAdvertisement · fictional demo\n"))
        self.assertIn("Paper Finch", result)
        self.assertNotIn("http", result)


if __name__ == "__main__":
    unittest.main()
