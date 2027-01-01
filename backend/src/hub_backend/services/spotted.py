"""The posts of the Spotted channels: their collection and the answers by department.

A collection reads the last 30 days of every channel again, so that a post removed from the
channel is removed here too. An answer reads only the stored posts, so it never waits for Telegram.
"""

import logging
from collections.abc import Collection, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Protocol

from hub_backend.core.background import time_until_due
from hub_backend.core.clock import Clock
from hub_backend.core.errors import SourceError
from hub_backend.models.index import University
from hub_backend.models.spotted import (
    TELEGRAM_URL,
    ChannelRead,
    SpottedChannel,
    SpottedFeed,
    SpottedMedia,
    SpottedPost,
)

KEEP_SPOTTED_FOR = timedelta(days=30)

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class SpottedChannelEntry:
    """A Spotted channel, its bot, and its place in the university."""

    username: str
    # The bot that receives the posts to publish in the channel.
    bot: str
    # The name to show.
    name: str
    university: str
    # Null for a channel of the whole university.
    department: str | None


@dataclass(frozen=True)
class StoredPost:
    """A post as it is stored: no more than what the answer gives."""

    channel: str
    number: int
    published_at: datetime
    text: str
    media: SpottedMedia


class ChannelReader(Protocol):
    """Reads the posts of a channel."""

    def read(self, username: str, since: datetime) -> ChannelRead:
        """Return the posts published from `since` on, and how far back they are complete."""
        ...


class SpottedRepository(Protocol):
    """Where the collected posts are kept."""

    def replace_window(
        self, channel: str, posts: Sequence[StoredPost], covered_from: datetime
    ) -> None:
        """In one transaction, delete the stored posts of `channel` published from `covered_from`
        on that are not among `posts`, then add or update `posts`."""
        ...

    def delete_older_than(self, moment: datetime) -> int:
        """Delete the posts published before `moment`, and return how many they were."""
        ...

    def posts_of(self, channels: Collection[str], since: datetime) -> list[StoredPost]:
        """Return the posts of these channels published from `since` on."""
        ...

    def finish_collection(self, moment: datetime) -> None:
        """Record when the last collection finished."""
        ...

    def last_collection(self) -> datetime | None:
        """Return when the last collection finished, or None before the first one."""
        ...


class SpottedService:
    """Collects the posts of every channel and answers with those of one department."""

    def __init__(
        self,
        repository: SpottedRepository,
        channels: Sequence[SpottedChannelEntry],
        universities: Sequence[University],
        reader: ChannelReader,
        clock: Clock,
    ) -> None:
        self._repository = repository
        self._channels = channels
        self._reader = reader
        self._clock = clock
        self._university_of = _university_of_departments(
            [university for university in universities if _has_channels(university, channels)]
        )

    def refresh(self) -> None:
        """Read every channel once. A channel that fails keeps the posts it had.

        The collection is recorded as finished only when at least one channel was read, so that
        `collectedAt` never says the posts are fresh when Telegram could not be reached.
        """
        since = self._clock() - KEEP_SPOTTED_FOR
        read_any = False
        for channel in self._channels:
            try:
                read = self._reader.read(channel.username, since)
                self._repository.replace_window(
                    channel.username, _stored(channel.username, read), read.covered_from
                )
                read_any = True
            except SourceError as error:
                logger.warning("The posts of '%s' were not updated: %s", channel.username, error)
            except Exception:
                # An unexpected failure of one channel must not stop the others.
                logger.exception("The posts of '%s' could not be read", channel.username)

        self.forget_old_posts()
        if read_any:
            self._repository.finish_collection(self._clock())

    def forget_old_posts(self) -> None:
        """Delete the posts older than the days that are kept.

        A collection does it, and so does the start of the backend, so that old posts are not
        kept even while the collection is off.
        """
        self._repository.delete_older_than(self._clock() - KEEP_SPOTTED_FOR)

    def time_until_due(self, interval: timedelta) -> timedelta:
        """How long until a collection of the posts is due, when they run every `interval`."""
        return time_until_due(self._repository.last_collection(), interval, self._clock())

    def find(self, department_id: str) -> SpottedFeed | None:
        """Return the channels of a department and of its university with their posts, or None
        for an unknown department. A department with no channel gets empty lists."""
        university = self._university_of.get(department_id)
        if university is None:
            return None
        channels = [
            channel
            for channel in self._channels
            if channel.university == university and channel.department in (None, department_id)
        ]
        stored = self._repository.posts_of(
            {channel.username for channel in channels}, self._clock() - KEEP_SPOTTED_FOR
        )
        stored.sort(key=lambda post: (post.published_at, post.number), reverse=True)
        return SpottedFeed(
            channels=[_channel(channel) for channel in channels],
            posts=[_post(post) for post in stored],
            collected_at=self._repository.last_collection(),
        )


def _has_channels(university: University, channels: Sequence[SpottedChannelEntry]) -> bool:
    return any(channel.university == university.id for channel in channels)


def _university_of_departments(universities: Sequence[University]) -> dict[str, str]:
    """Each department id with its university. The route has the department id alone, so it must
    belong to one university."""
    university_of: dict[str, str] = {}
    for university in universities:
        for department in university.departments:
            if department.id in university_of:
                raise ValueError(
                    f"department '{department.id}' is in both '{university_of[department.id]}' "
                    f"and '{university.id}'"
                )
            university_of[department.id] = university.id
    return university_of


def _stored(channel: str, read: ChannelRead) -> list[StoredPost]:
    return [
        StoredPost(
            channel=channel,
            number=post.number,
            published_at=post.published_at,
            text=post.text,
            media=post.media,
        )
        for post in read.posts
    ]


def _channel(channel: SpottedChannelEntry) -> SpottedChannel:
    return SpottedChannel(
        username=channel.username,
        name=channel.name,
        department=channel.department,
        url=f"{TELEGRAM_URL}/{channel.username}",
        bot_url=f"{TELEGRAM_URL}/{channel.bot}",
    )


def _post(post: StoredPost) -> SpottedPost:
    return SpottedPost(
        channel=post.channel,
        number=post.number,
        published_at=post.published_at,
        url=f"{TELEGRAM_URL}/{post.channel}/{post.number}",
        text=post.text,
        media=post.media,
    )
