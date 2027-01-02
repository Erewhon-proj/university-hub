"""Posts of the Spotted channels on Telegram, as the API serves them."""

from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from pydantic import AwareDatetime

from hub_backend.models.base import ApiModel
from hub_backend.models.index import LocalizedText

# The addresses of the channels, of their bots and of their posts all start here.
TELEGRAM_URL = "https://t.me"


class SpottedMedia(StrEnum):
    """What a post shows besides its text. Only the kind is kept, never the media itself."""

    # Text only.
    NONE = "none"
    PHOTO = "photo"
    VIDEO = "video"
    # Nothing the web page shows, such as a poll, a file or a sticker: the post opens on Telegram.
    OTHER = "other"


class SpottedChannel(ApiModel):
    """A Spotted channel, and the bot that receives the posts to publish in it."""

    username: str
    # The name to show, in each language of the catalogue.
    name: LocalizedText
    # Null for a channel of the whole university.
    department: str | None
    url: str
    bot_url: str


class SpottedPost(ApiModel):
    """One post of a Spotted channel."""

    # The username of its channel.
    channel: str
    # The number of the post in its channel.
    number: int
    published_at: AwareDatetime
    # The original post on Telegram.
    url: str
    # Plain text, with a line break between two lines. Empty for a post with only media.
    text: str
    media: SpottedMedia


class SpottedFeed(ApiModel):
    """The Spotted channels of a department and of its university, and their posts."""

    channels: list[SpottedChannel]
    # Newest first.
    posts: list[SpottedPost]
    # Null until a collection that read at least one channel has finished.
    collected_at: AwareDatetime | None


@dataclass(frozen=True)
class CollectedPost:
    """A post as the collector reads it from the web page of its channel."""

    number: int
    # With its time zone.
    published_at: datetime
    text: str
    media: SpottedMedia


@dataclass(frozen=True)
class ChannelRead:
    """The posts of a channel read in one collection, and how far back the read saw them all."""

    posts: tuple[CollectedPost, ...]
    # From this moment on the read saw every post of the channel: a stored post from then on that
    # is not in `posts` has left the channel.
    covered_from: datetime
