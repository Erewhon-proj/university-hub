"""Tests of the news kept in a real SQLite database, in a temporary file."""

from collections.abc import Iterator
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from sqlalchemy import Engine

from hub_backend.models.news import NewsType, PageKind
from hub_backend.repositories.database import create_database_engine, upgrade_database
from hub_backend.repositories.news_database import SqlNewsRepository
from hub_backend.services.news import StoredNews

DAY = datetime(2026, 12, 21, 8, 0, tzinfo=UTC)


@pytest.fixture
def engine(tmp_path: Path) -> Iterator[Engine]:
    """An upgraded database in a temporary file."""
    database = create_database_engine(tmp_path / "news.sqlite3")
    upgrade_database(database)
    yield database
    database.dispose()


@pytest.fixture
def repository(engine: Engine) -> SqlNewsRepository:
    """The repository of the news on that database."""
    return SqlNewsRepository(engine)


def test_saved_item_is_read_back_whole(
    repository: SqlNewsRepository, sample_news: StoredNews
) -> None:
    # arrange
    item = replace(
        sample_news,
        kind=PageKind.TEACHER_NOTICES,
        courses=("l-31",),
        type=NewsType.EXAMS,
        author="Teacher 1",
    )

    # act
    repository.save([item])

    # assert
    assert repository.all_since(DAY) == [item]


def test_saving_again_updates_the_item_and_keeps_when_it_was_first_seen(
    repository: SqlNewsRepository, sample_news: StoredNews
) -> None:
    # arrange
    first = sample_news
    repository.save([first])
    repository.set_duplicates({first.url: "https://www.unict.it/x"})
    later = replace(sample_news, title="Avviso corretto", first_seen_at=DAY + timedelta(days=1))

    # act
    repository.save([later])

    # assert
    [stored] = repository.all_since(DAY)
    assert stored.title == "Avviso corretto"
    assert stored.first_seen_at == first.first_seen_at
    assert stored.duplicate_of == "https://www.unict.it/x"


def test_known_urls_are_those_of_one_source(
    repository: SqlNewsRepository, sample_news: StoredNews
) -> None:
    # arrange
    repository.save(
        [
            replace(sample_news, url="https://www.unict.it/a", source_key="unict"),
            replace(sample_news, url="https://web.dmi.unict.it/b"),
        ]
    )

    # act
    known = repository.known_urls("unict")

    # assert
    assert known == frozenset({"https://www.unict.it/a"})


def test_all_since_leaves_out_older_items(
    repository: SqlNewsRepository, sample_news: StoredNews
) -> None:
    # arrange
    repository.save([replace(sample_news, url="old", published_at=DAY - timedelta(seconds=1))])

    # act
    found = repository.all_since(DAY)

    # assert
    assert found == []


def test_delete_older_than_removes_only_older_items(
    repository: SqlNewsRepository, sample_news: StoredNews
) -> None:
    # arrange
    repository.save(
        [
            replace(sample_news, url="old", published_at=DAY - timedelta(days=1)),
            replace(sample_news, url="new", published_at=DAY),
        ]
    )

    # act
    deleted = repository.delete_older_than(DAY)

    # assert
    assert deleted == 1
    assert [item.url for item in repository.all_since(DAY - timedelta(days=2))] == ["new"]


def test_new_duplicate_marks_replace_the_old_ones(
    repository: SqlNewsRepository, sample_news: StoredNews
) -> None:
    # arrange
    repository.save([replace(sample_news, url=url) for url in ("a", "b", "c")])
    repository.set_duplicates({"b": "a"})

    # act
    repository.set_duplicates({"c": "a"})

    # assert
    marks = {item.url: item.duplicate_of for item in repository.all_since(DAY)}
    assert marks == {"a": None, "b": None, "c": "a"}


def test_last_collection_is_none_then_the_last_one_recorded(
    repository: SqlNewsRepository,
) -> None:
    # arrange
    before = repository.last_collection()

    # act
    repository.finish_collection(DAY)
    repository.finish_collection(DAY + timedelta(days=1))

    # assert
    assert before is None
    assert repository.last_collection() == DAY + timedelta(days=1)
