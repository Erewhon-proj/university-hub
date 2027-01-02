"""Tests of the Spotted posts in a real SQLite database."""

from collections.abc import Iterator
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from sqlalchemy import Engine

from hub_backend.models.spotted import SpottedMedia
from hub_backend.repositories.database import create_database_engine, upgrade_database
from hub_backend.repositories.spotted_database import SqlSpottedRepository
from hub_backend.services.spotted import StoredPost

NOW = datetime(2027, 1, 1, 12, 0, tzinfo=UTC)


def post(channel: str, number: int, days_ago: int) -> StoredPost:
    return StoredPost(
        channel=channel,
        number=number,
        published_at=NOW - timedelta(days=days_ago),
        text="Invented post",
        media=SpottedMedia.NONE,
    )


@pytest.fixture
def engine(tmp_path: Path) -> Iterator[Engine]:
    """A database upgraded to the last migration."""
    database = create_database_engine(tmp_path / "hub.sqlite3")
    upgrade_database(database)
    yield database
    database.dispose()


@pytest.fixture
def repository(engine: Engine) -> SqlSpottedRepository:
    return SqlSpottedRepository(engine)


def keys(posts: list[StoredPost]) -> list[tuple[str, int]]:
    return sorted((stored.channel, stored.number) for stored in posts)


def test_window_deletes_only_the_missing_posts_of_its_channel_and_time(
    repository: SqlSpottedRepository,
) -> None:
    # arrange
    repository.replace_window(
        "Spotted_DMI",
        [post("Spotted_DMI", 1, 20), post("Spotted_DMI", 2, 10), post("Spotted_DMI", 3, 5)],
        NOW - timedelta(days=30),
    )
    repository.replace_window("Spotted_Unict", [post("Spotted_Unict", 2, 5)], NOW)

    # act
    repository.replace_window(
        "Spotted_DMI", [post("Spotted_DMI", 3, 5), post("Spotted_DMI", 4, 1)], NOW - timedelta(15)
    )

    # assert
    assert keys(repository.posts_of({"Spotted_DMI", "Spotted_Unict"}, NOW - timedelta(30))) == [
        ("Spotted_DMI", 1),
        ("Spotted_DMI", 3),
        ("Spotted_DMI", 4),
        ("Spotted_Unict", 2),
    ]


def test_edited_post_gets_its_new_text_and_media(repository: SqlSpottedRepository) -> None:
    # arrange
    original = post("Spotted_DMI", 1, 2)
    repository.replace_window("Spotted_DMI", [original], NOW - timedelta(days=30))
    edited = replace(original, text="Edited", media=SpottedMedia.PHOTO)

    # act
    repository.replace_window("Spotted_DMI", [edited], NOW - timedelta(days=30))

    # assert
    assert repository.posts_of({"Spotted_DMI"}, NOW - timedelta(days=30)) == [edited]


def test_old_posts_are_deleted_and_counted(repository: SqlSpottedRepository) -> None:
    # arrange
    repository.replace_window(
        "Spotted_DMI",
        [post("Spotted_DMI", 1, 40), post("Spotted_DMI", 2, 35), post("Spotted_DMI", 3, 1)],
        NOW - timedelta(days=60),
    )

    # act
    deleted = repository.delete_older_than(NOW - timedelta(days=30))

    # assert
    assert deleted == 2
    assert keys(repository.posts_of({"Spotted_DMI"}, NOW - timedelta(days=60))) == [
        ("Spotted_DMI", 3)
    ]


def test_posts_of_keeps_the_channels_and_the_time_asked(repository: SqlSpottedRepository) -> None:
    # arrange
    repository.replace_window(
        "Spotted_DMI", [post("Spotted_DMI", 1, 20), post("Spotted_DMI", 2, 2)], NOW - timedelta(30)
    )
    repository.replace_window("Spotted_Unict", [post("Spotted_Unict", 5, 2)], NOW - timedelta(30))

    # act
    found = repository.posts_of({"Spotted_DMI"}, NOW - timedelta(days=10))

    # assert
    assert keys(found) == [("Spotted_DMI", 2)]


def test_last_collection_is_none_then_the_moment_recorded(
    repository: SqlSpottedRepository,
) -> None:
    # arrange
    before = repository.last_collection()

    # act
    repository.finish_collection(NOW)
    repository.finish_collection(NOW + timedelta(minutes=15))

    # assert
    assert before is None
    assert repository.last_collection() == NOW + timedelta(minutes=15)
