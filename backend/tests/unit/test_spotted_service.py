"""Tests of the collection and the answers of the Spotted posts, with a repository in memory."""

import copy
import logging
from collections.abc import Collection, Sequence
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest

from hub_backend.core.errors import SourceError
from hub_backend.models.catalogue import Channel
from hub_backend.models.index import University
from hub_backend.models.spotted import ChannelRead, CollectedPost, SpottedMedia
from hub_backend.services.spotted import (
    KEEP_SPOTTED_FOR,
    SpottedChannelEntry,
    SpottedService,
    StoredPost,
    spotted_channels,
)

NOW = datetime(2027, 1, 1, 12, 0, tzinfo=UTC)
SINCE = NOW - KEEP_SPOTTED_FOR
DMI = SpottedChannelEntry(
    username="Spotted_DMI",
    bot="Spotted_DMI_bot",
    name={"it": "Spotted DMI", "en": "Spotted DMI"},
    university="unict",
    department="dmi",
)
UNICT = SpottedChannelEntry(
    username="Spotted_Unict",
    bot="Spotted_Unict_bot",
    name={"it": "Spotted Unict", "en": "Spotted Unict"},
    university="unict",
    department=None,
)


def collected(number: int, days_ago: int, text: str = "Invented post") -> CollectedPost:
    return CollectedPost(
        number=number,
        published_at=NOW - timedelta(days=days_ago),
        text=text,
        media=SpottedMedia.NONE,
    )


def stored(channel: str, number: int, days_ago: int) -> StoredPost:
    post = collected(number, days_ago)
    return StoredPost(
        channel=channel,
        number=number,
        published_at=post.published_at,
        text=post.text,
        media=post.media,
    )


class MemoryRepository:
    """Keeps the posts in a dictionary, as the database would."""

    def __init__(self, *posts: StoredPost) -> None:
        self.posts = {(post.channel, post.number): post for post in posts}
        self.finished_at: datetime | None = None
        self.deleted_before: datetime | None = None

    def replace_window(
        self, channel: str, posts: Sequence[StoredPost], covered_from: datetime
    ) -> None:
        numbers = {post.number for post in posts}
        self.posts = {
            key: post
            for key, post in self.posts.items()
            if post.channel != channel or post.published_at < covered_from or post.number in numbers
        }
        self.posts.update({(post.channel, post.number): post for post in posts})

    def delete_older_than(self, moment: datetime) -> int:
        self.deleted_before = moment
        old = [key for key, post in self.posts.items() if post.published_at < moment]
        for key in old:
            del self.posts[key]
        return len(old)

    def posts_of(self, channels: Collection[str], since: datetime) -> list[StoredPost]:
        return [
            post
            for post in self.posts.values()
            if post.channel in channels and post.published_at >= since
        ]

    def finish_collection(self, moment: datetime) -> None:
        self.finished_at = moment

    def last_collection(self) -> datetime | None:
        return self.finished_at


class FakeReader:
    """Answers each channel with its read, or fails for the channels it has no read of."""

    def __init__(self, reads: dict[str, ChannelRead]) -> None:
        self.reads = reads
        self.asked_since: list[datetime] = []

    def read(self, username: str, since: datetime) -> ChannelRead:
        self.asked_since.append(since)
        if username not in self.reads:
            raise SourceError(f"{username} is down")
        return self.reads[username]


def unict(university_data: dict[str, Any], *department_ids: str) -> University:
    """The sample university as `unict`, with these departments."""
    data = copy.deepcopy(university_data)
    data["id"] = "unict"
    department = data["departments"][0]
    data["departments"] = [{**department, "id": department_id} for department_id in department_ids]
    return University.model_validate(data)


def service(
    repository: MemoryRepository,
    reader: FakeReader,
    universities: Sequence[University],
    channels: Sequence[SpottedChannelEntry] = (DMI, UNICT),
) -> SpottedService:
    return SpottedService(repository, channels, universities, reader, clock=lambda: NOW)


def test_refresh_replaces_the_window_that_each_channel_covers(
    university_data: dict[str, Any],
) -> None:
    # arrange
    repository = MemoryRepository(
        stored("Spotted_DMI", 1, days_ago=20),
        stored("Spotted_DMI", 2, days_ago=10),
        stored("Spotted_DMI", 3, days_ago=5),
    )
    reader = FakeReader(
        {
            "Spotted_DMI": ChannelRead(
                posts=(collected(3, days_ago=5, text="Edited"), collected(4, days_ago=1)),
                covered_from=NOW - timedelta(days=15),
            ),
            "Spotted_Unict": ChannelRead(posts=(), covered_from=SINCE),
        }
    )

    # act
    service(repository, reader, [unict(university_data, "dmi")]).refresh()

    # assert
    assert sorted(repository.posts) == [("Spotted_DMI", 1), ("Spotted_DMI", 3), ("Spotted_DMI", 4)]
    assert repository.posts[("Spotted_DMI", 3)].text == "Edited"
    assert reader.asked_since == [SINCE, SINCE]
    assert repository.deleted_before == SINCE


def test_channel_that_fails_keeps_its_posts_and_the_others_are_read(
    university_data: dict[str, Any], caplog: pytest.LogCaptureFixture
) -> None:
    # arrange
    repository = MemoryRepository(stored("Spotted_DMI", 1, days_ago=3))
    reader = FakeReader(
        {"Spotted_Unict": ChannelRead(posts=(collected(7, 1),), covered_from=SINCE)}
    )

    # act
    with caplog.at_level(logging.WARNING):
        service(repository, reader, [unict(university_data, "dmi")]).refresh()

    # assert
    assert sorted(repository.posts) == [("Spotted_DMI", 1), ("Spotted_Unict", 7)]
    assert "Spotted_DMI" in caplog.text


def test_unexpected_failure_of_a_channel_does_not_stop_the_others(
    university_data: dict[str, Any], caplog: pytest.LogCaptureFixture
) -> None:
    # arrange
    class BrokenReader(FakeReader):
        def read(self, username: str, since: datetime) -> ChannelRead:
            if username == "Spotted_DMI":
                raise RuntimeError("unexpected")
            return super().read(username, since)

    repository = MemoryRepository()
    reader = BrokenReader(
        {"Spotted_Unict": ChannelRead(posts=(collected(7, 1),), covered_from=SINCE)}
    )

    # act
    with caplog.at_level(logging.ERROR):
        service(repository, reader, [unict(university_data, "dmi")]).refresh()

    # assert
    assert list(repository.posts) == [("Spotted_Unict", 7)]
    assert "Spotted_DMI" in caplog.text


@pytest.mark.parametrize(
    ("channels_read", "finished_at"),
    [
        pytest.param((), None, id="every_channel_fails"),
        pytest.param(("Spotted_DMI",), NOW, id="one_channel_fails"),
        pytest.param(("Spotted_DMI", "Spotted_Unict"), NOW, id="no_channel_fails"),
    ],
)
def test_collection_counts_only_when_a_channel_was_read(
    university_data: dict[str, Any], channels_read: tuple[str, ...], finished_at: datetime | None
) -> None:
    # arrange
    repository = MemoryRepository()
    reader = FakeReader({name: ChannelRead(posts=(), covered_from=SINCE) for name in channels_read})

    # act
    service(repository, reader, [unict(university_data, "dmi")]).refresh()

    # assert
    assert repository.finished_at == finished_at


def test_time_until_due_counts_from_the_last_collection(university_data: dict[str, Any]) -> None:
    # arrange
    repository = MemoryRepository()
    repository.finished_at = NOW - timedelta(minutes=10)

    # act
    due_in = service(repository, FakeReader({}), [unict(university_data, "dmi")]).time_until_due(
        timedelta(minutes=15)
    )

    # assert
    assert due_in == timedelta(minutes=5)


def test_department_gets_its_channels_and_their_posts_newest_first(
    university_data: dict[str, Any],
) -> None:
    # arrange
    repository = MemoryRepository(
        stored("Spotted_DMI", 1, days_ago=3),
        stored("Spotted_Unict", 9, days_ago=1),
        stored("Spotted_DMI", 2, days_ago=2),
    )
    repository.finished_at = NOW

    # act
    feed = service(repository, FakeReader({}), [unict(university_data, "dmi")]).find("dmi")

    # assert
    assert feed is not None
    assert [(channel.username, channel.department) for channel in feed.channels] == [
        ("Spotted_DMI", "dmi"),
        ("Spotted_Unict", None),
    ]
    assert feed.channels[0].url == "https://t.me/Spotted_DMI"
    assert feed.channels[0].bot_url == "https://t.me/Spotted_DMI_bot"
    assert [(post.channel, post.number) for post in feed.posts] == [
        ("Spotted_Unict", 9),
        ("Spotted_DMI", 2),
        ("Spotted_DMI", 1),
    ]
    assert feed.posts[0].url == "https://t.me/Spotted_Unict/9"
    assert feed.collected_at == NOW


def test_department_without_its_own_channel_gets_that_of_the_university(
    university_data: dict[str, Any],
) -> None:
    # arrange
    universities = [unict(university_data, "dmi", "dieei")]

    # act
    feed = service(MemoryRepository(), FakeReader({}), universities).find("dieei")

    # assert
    assert feed is not None
    assert [channel.username for channel in feed.channels] == ["Spotted_Unict"]
    assert feed.posts == []
    assert feed.collected_at is None


def test_department_with_no_channel_gets_empty_lists(university_data: dict[str, Any]) -> None:
    # arrange
    universities = [unict(university_data, "dmi", "dieei")]
    repository = MemoryRepository(stored("Spotted_DMI", 1, 2))
    repository.finish_collection(NOW)

    # act
    feed = service(repository, FakeReader({}), universities, channels=[DMI]).find("dieei")

    # assert
    assert feed is not None
    assert feed.channels == []
    assert feed.posts == []
    assert feed.collected_at == NOW


class RepositoryDuringACollection(MemoryRepository):
    """A collection finishes right after the posts are read."""

    def posts_of(self, channels: Collection[str], since: datetime) -> list[StoredPost]:
        posts = super().posts_of(channels, since)
        self.finish_collection(NOW)
        return posts


def test_answer_during_a_collection_does_not_say_the_old_posts_are_fresh(
    university_data: dict[str, Any],
) -> None:
    # arrange
    repository = RepositoryDuringACollection()

    # act
    feed = service(repository, FakeReader({}), [unict(university_data, "dmi")]).find("dmi")

    # assert
    assert feed is not None
    assert feed.posts == []
    assert feed.collected_at is None


def test_unknown_department_gets_none(university_data: dict[str, Any]) -> None:
    # arrange
    universities = [unict(university_data, "dmi")]

    # act
    feed = service(MemoryRepository(), FakeReader({}), universities).find("unknown")

    # assert
    assert feed is None


def test_forget_old_posts_deletes_those_before_the_window(
    university_data: dict[str, Any],
) -> None:
    # arrange
    repository = MemoryRepository(stored("Spotted_DMI", 1, 31), stored("Spotted_DMI", 2, 29))

    # act
    service(repository, FakeReader({}), [unict(university_data, "dmi")]).forget_old_posts()

    # assert
    assert repository.deleted_before == SINCE
    assert [post.number for post in repository.posts.values()] == [2]


def test_spotted_channels_are_the_channels_of_the_catalogue_that_give_spotted() -> None:
    # arrange
    channel = {
        "department": "dmi",
        "platform": "telegram",
        "form": "channel",
        "category": "activities",
        "official": False,
        "maintainer": "UNICT Devs",
    }
    spotted = Channel.model_validate(
        channel
        | {
            "id": "spotted-dmi",
            "name": {"it": "Spotted DMI", "en": "Spotted DMI"},
            "url": "https://t.me/Spotted_DMI",
            "spottedBot": "https://t.me/Spotted_DMI_bot",
        }
    )
    other = Channel.model_validate(
        channel
        | {"id": "ask-dmi", "name": {"it": "Ask DMI", "en": "Ask DMI"}, "url": "https://t.me/Ask"}
    )

    # act
    channels = spotted_channels([("unict", spotted), ("unict", other)])

    # assert
    assert channels == [DMI]
