"""Messages between the chat agent and the Westminster Watch Agent."""
from __future__ import annotations

import re

from uagents import Model, Protocol

PROTOCOL_NAME = "WestminsterWatch"
PROTOCOL_VERSION = "0.1.0"

WATCH_COMMAND = re.compile(
    r"^\s*(?:watch|follow|unwatch|unfollow|stop\s+(?:watching|following)|my\s+watch(?:es|list)?|"
    r"what'?s\s+new|any\s+updates|updates|advent|daily\s+door|stop\s+advent)\b",
    re.I,
)


def is_watch_command(text: str) -> bool:
    return bool(WATCH_COMMAND.match(text or ""))


class WatchRequest(Model):
    request_id: str
    subscriber: str   # the end user's agent address, as seen by the chat agent
    text: str


class WatchResponse(Model):
    request_id: str
    text: str
    error: str = ""


def watch_protocol() -> Protocol:
    return Protocol(name=PROTOCOL_NAME, version=PROTOCOL_VERSION)
