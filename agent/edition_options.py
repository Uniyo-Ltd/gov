"""Small, opt-in edition choices for the civic editor."""
import json

from uagents_core.contrib.protocols.chat import MetadataContent, TextContent

_MENU = (
    "Choose an edition: reply exactly ‘plain’ for a free, ad-free two-town editor brief, "
    "or ‘sponsored’ for the same brief with a clearly labelled fictional stationery preview. "
    "Reply ‘edition’ to see these choices again. You can also paste or type your own text."
)
_CHOICES = {"plain": "plain", "sponsored": "sponsored"}


_CARD_PAYLOAD = {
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
}


def menu_content():
    """Return an interactive edition card and a usable text fallback."""
    return [
        TextContent(type="text", text=_MENU),
        MetadataContent(
            type="metadata",
            metadata={
                "card_protocol_version": "1",
                "requires_card_interaction": "true",
                "card_kind": "form",
                "card_payload": json.dumps(_CARD_PAYLOAD),
            },
        ),
    ]


def edition_choice(text: str) -> str | None:
    """Recognize only explicit words or the exact choice reply JSON."""
    value = text.strip()
    normalized = value.casefold()
    if normalized == "edition":
        return "menu"
    if normalized in ("plain edition", "plain"):
        return "plain"
    if normalized in ("sponsored edition", "sponsored"):
        return "sponsored"
    try:
        reply = json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return None
    if (
        isinstance(reply, dict)
        and len(reply) == 2
        and reply.get("edition") in _CHOICES.values()
        and reply.get("action") == "choose_edition"
    ):
        return reply["edition"]
    return None


def render_edition(brief: str, sponsored: bool) -> str:
    """Append a static fictional ad only after an explicitly sponsored choice."""
    if not sponsored:
        return brief
    return brief + "\n\nAdvertisement · fictional demo\nA small preview from Paper Finch: a pocket notebook for everyday lists."
