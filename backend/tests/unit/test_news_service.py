"""Tests of the collection and the answers of the news, with a repository in memory."""

import logging
from collections.abc import Mapping, Sequence
from dataclasses import replace
from datetime import UTC, datetime, timedelta

import pytest

from hub_backend.core.errors import SourceError
from hub_backend.models.news import CollectedNotice, NewsLink, NewsType, PageKind
from hub_backend.services.news import (
    KEEP_NEWS_FOR,
    TEXT_ON_THE_OFFICIAL_PAGE,
    NewsService,
    NewsSource,
    StoredNews,
)

NOW = datetime(2026, 12, 29, 12, 0, tzinfo=UTC)
TEXT = (
    "In allegato le date per gli esami della pausa invernale. I giorni a disposizione sono tre: "
    "17, 18 e 22 dicembre 2026. Le date saranno inserite sul portale prima possibile."
)


class MemoryRepository:
    """Keeps the news in a dictionary, as the database would."""

    def __init__(self) -> None:
        self.items: dict[str, StoredNews] = {}
        self.finished_at: datetime | None = None

    def known_urls(self, source_key: str) -> frozenset[str]:
        return frozenset(url for url, item in self.items.items() if item.source_key == source_key)

    def save(self, items: Sequence[StoredNews]) -> None:
        for item in items:
            earlier = self.items.get(item.url)
            self.items[item.url] = (
                replace(item, first_seen_at=earlier.first_seen_at) if earlier else item
            )

    def all_since(self, moment: datetime) -> list[StoredNews]:
        return [item for item in self.items.values() if item.published_at >= moment]

    def set_duplicates(self, duplicate_of: Mapping[str, str]) -> None:
        self.items = {
            url: replace(item, duplicate_of=duplicate_of.get(url))
            for url, item in self.items.items()
        }

    def delete_older_than(self, moment: datetime) -> int:
        old = [url for url, item in self.items.items() if item.published_at < moment]
        for url in old:
            del self.items[url]
        return len(old)

    def finish_collection(self, moment: datetime) -> None:
        self.finished_at = moment

    def last_collection(self) -> datetime | None:
        return self.finished_at


def notice(
    url: str,
    title: str = "Esami pausa invernale",
    text: str = TEXT,
    days_ago: int = 1,
    author: str | None = None,
) -> CollectedNotice:
    """A notice as a collector returns it."""
    return CollectedNotice(
        url=url,
        title=title,
        published_at=NOW - timedelta(days=days_ago),
        paragraphs=(text,),
        links=(NewsLink(text="Allegato", url=f"{url}/allegato.pdf"),),
        language="it",
        author=author,
    )


def source(
    key: str,
    notices: list[CollectedNotice] | None = None,
    kind: PageKind = PageKind.COURSE_NOTICES,
    department: str | None = "dmi",
    course: str | None = "l-31",
    rank: int = 2,
    calls: list[frozenset[str]] | None = None,
) -> NewsSource:
    """A source that returns the given notices, or fails when there are none."""

    def collect(known: frozenset[str]) -> list[CollectedNotice]:
        if calls is not None:
            calls.append(known)
        if notices is None:
            raise SourceError("the site is down")
        return notices

    return NewsSource(
        key=key, kind=kind, department=department, course=course, rank=rank, collect=collect
    )


def service(
    repository: MemoryRepository, sources: list[NewsSource], departments: frozenset[str]
) -> NewsService:
    return NewsService(repository, sources, departments, clock=lambda: NOW)


def test_failing_source_keeps_its_news_and_the_others_are_saved(
    caplog: pytest.LogCaptureFixture,
) -> None:
    # arrange
    repository = MemoryRepository()
    service(repository, [source("l-31", [notice("old")])], frozenset({"dmi"})).refresh()
    sources = [source("l-31"), source("lm-18", [notice("new", text="Altro testo.")])]

    # act
    with caplog.at_level(logging.WARNING):
        service(repository, sources, frozenset({"dmi"})).refresh()

    # assert
    assert set(repository.items) == {"old", "new"}
    assert "l-31" in caplog.text
    assert repository.finished_at == NOW


def test_unexpected_failure_of_a_source_does_not_stop_the_collection(
    caplog: pytest.LogCaptureFixture,
) -> None:
    # arrange
    repository = MemoryRepository()

    def broken(known: frozenset[str]) -> list[CollectedNotice]:
        raise RuntimeError("the page changed")

    sources = [
        replace(source("l-31"), collect=broken),
        source("lm-18", [notice("new")]),
    ]

    # act
    with caplog.at_level(logging.ERROR):
        service(repository, sources, frozenset({"dmi"})).refresh()

    # assert
    assert set(repository.items) == {"new"}
    assert "l-31" in caplog.text
    assert repository.finished_at == NOW


def test_collection_where_every_source_fails_is_not_recorded() -> None:
    # arrange
    repository = MemoryRepository()
    repository.finished_at = NOW - timedelta(hours=1)
    sources = [source("l-31"), source("lm-18")]

    # act
    service(repository, sources, frozenset({"dmi"})).refresh()

    # assert
    assert repository.finished_at == NOW - timedelta(hours=1)


def test_each_source_receives_the_addresses_it_already_has() -> None:
    # arrange
    repository = MemoryRepository()
    service(repository, [source("unict", [notice("a")])], frozenset({"dmi"})).refresh()
    unict_calls: list[frozenset[str]] = []
    dmi_calls: list[frozenset[str]] = []
    sources = [source("unict", [], calls=unict_calls), source("dmi", [], calls=dmi_calls)]

    # act
    service(repository, sources, frozenset({"dmi"})).refresh()

    # assert
    assert (unict_calls, dmi_calls) == ([frozenset({"a"})], [frozenset()])


def test_saved_news_get_their_place_type_and_author() -> None:
    # arrange
    repository = MemoryRepository()
    teacher_page = source(
        "dmi/l-31/avvisi-docente",
        [notice("a", title="Risultati Sistemi Operativi", author="Teacher 1")],
        kind=PageKind.TEACHER_NOTICES,
    )

    # act
    service(repository, [teacher_page], frozenset({"dmi"})).refresh()

    # assert
    item = repository.items["a"]
    assert (item.department, item.courses, item.rank) == ("dmi", ("l-31",), 2)
    assert (item.type, item.author, item.first_seen_at) == (NewsType.EXAMS, "Teacher 1", NOW)


def test_notice_announcing_a_list_of_people_keeps_only_a_pointer_to_its_page() -> None:
    # arrange
    repository = MemoryRepository()
    notices = [
        notice("results", title="Esiti della prova del 10 dicembre", text="Rossi, Maria 28"),
        notice("lesson", title="Lezione del 10 dicembre", text="La lezione si terrà online."),
    ]

    # act
    service(repository, [source("l-31", notices)], frozenset({"dmi"})).refresh()

    # assert
    assert repository.items["results"].paragraphs == (TEXT_ON_THE_OFFICIAL_PAGE,)
    assert repository.items["results"].links == notices[0].links
    assert repository.items["lesson"].paragraphs == ("La lezione si terrà online.",)


SEMINAR = "https://web.dmi.unict.it/avvisi-docente/seminario"


@pytest.mark.parametrize(
    ("second_url", "served"),
    [
        pytest.param(
            f"{SEMINAR}?cdl=l-35",
            [(f"{SEMINAR}?cdl=l-31", ["l-31", "l-35"])],
            id="same_page_is_one_item_of_both_courses",
        ),
        pytest.param(
            f"{SEMINAR}-2?cdl=l-35",
            [(f"{SEMINAR}?cdl=l-31", ["l-31"]), (f"{SEMINAR}-2?cdl=l-35", ["l-35"])],
            id="two_pages_with_the_same_title_are_two_items",
        ),
    ],
)
def test_teacher_notices_without_text_are_joined_by_their_page(
    second_url: str, served: list[tuple[str, list[str]]]
) -> None:
    # arrange
    repository = MemoryRepository()
    title = "Risultati prova scritta"
    sources = [
        source("l-31", [replace(notice(f"{SEMINAR}?cdl=l-31", title=title), paragraphs=())]),
        source("l-35", [replace(notice(second_url, title=title), paragraphs=())], course="l-35"),
    ]
    news = service(repository, sources, frozenset({"dmi"}))
    news.refresh()

    # act
    feed = news.find("dmi")

    # assert
    assert feed is not None
    assert [(item.url, item.courses) for item in feed.news] == served


def test_news_older_than_the_limit_are_deleted() -> None:
    # arrange
    repository = MemoryRepository()
    old = notice("old", days_ago=KEEP_NEWS_FOR.days + 1)

    # act
    service(
        repository, [source("l-31", [old, notice("new", text="Altro.")])], frozenset()
    ).refresh()

    # assert
    assert set(repository.items) == {"new"}


def test_department_gets_its_news_and_the_university_ones_newest_first() -> None:
    # arrange
    repository = MemoryRepository()
    sources = [
        source(
            "unict", [notice("u", text="Ateneo.", days_ago=3)], department=None, course=None, rank=0
        ),
        source("dmi/feed", [notice("d", text="Dipartimento.", days_ago=1)], course=None, rank=1),
        source(
            "dieei/feed", [notice("e", text="Altro dipartimento.")], department="dieei", course=None
        ),
    ]
    news = service(repository, sources, frozenset({"dmi", "dieei"}))
    news.refresh()

    # act
    feed = news.find("dmi")

    # assert
    assert feed is not None
    assert [(item.url, item.department, item.courses) for item in feed.news] == [
        ("d", "dmi", []),
        ("u", None, []),
    ]
    assert feed.collected_at == NOW


def test_future_event_counts_from_when_it_was_first_seen() -> None:
    # arrange
    repository = MemoryRepository()
    event = notice("event", text="Evento.", days_ago=-90)
    events = source("dmi/events", [event], kind=PageKind.EVENTS, course=None, rank=1)
    two_days_ago = NOW - timedelta(days=2)
    NewsService(repository, [events], frozenset({"dmi"}), clock=lambda: two_days_ago).refresh()
    news = service(
        repository, [source("dmi/feed", [notice("notice")], course=None)], frozenset({"dmi"})
    )
    news.refresh()

    # act
    feed = news.find("dmi")

    # assert
    assert feed is not None
    assert [item.url for item in feed.news] == ["notice", "event"]


def test_duplicate_is_not_served_and_the_university_one_is() -> None:
    # arrange
    repository = MemoryRepository()
    sources = [
        source("dmi/feed", [notice("dmi")], course=None, rank=1),
        source("unict", [notice("unict", days_ago=2)], department=None, course=None, rank=0),
    ]
    news = service(repository, sources, frozenset({"dmi"}))
    news.refresh()

    # act
    feed = news.find("dmi")

    # assert
    assert feed is not None
    assert [(item.url, item.courses) for item in feed.news] == [("unict", [])]


def test_same_notice_of_two_courses_is_one_item_of_both() -> None:
    # arrange
    repository = MemoryRepository()
    sources = [
        source("dmi/lm-18/avvisi", [notice("lm-18")], course="lm-18"),
        source("dmi/l-31/avvisi", [notice("l-31", days_ago=2)], course="l-31"),
    ]
    news = service(repository, sources, frozenset({"dmi"}))
    news.refresh()

    # act
    feed = news.find("dmi")

    # assert
    assert feed is not None
    assert [(item.url, item.courses) for item in feed.news] == [("l-31", ["l-31", "lm-18"])]


def test_unknown_department_has_no_feed() -> None:
    # arrange
    news = service(MemoryRepository(), [], frozenset({"dmi"}))

    # act
    feed = news.find("dbt")

    # assert
    assert feed is None


class RepositoryDuringACollection(MemoryRepository):
    """A collection finishes right after the news are read."""

    def all_since(self, moment: datetime) -> list[StoredNews]:
        items = super().all_since(moment)
        self.finish_collection(NOW)
        return items


def test_answer_during_a_collection_does_not_say_the_old_news_are_fresh() -> None:
    # arrange
    repository = RepositoryDuringACollection()

    # act
    feed = service(repository, [], frozenset({"dmi"})).find("dmi")

    # assert
    assert feed is not None
    assert feed.news == []
    assert feed.collected_at is None


def test_before_any_collection_the_feed_is_empty() -> None:
    # arrange
    news = service(MemoryRepository(), [], frozenset({"dmi"}))

    # act
    feed = news.find("dmi")

    # assert
    assert feed is not None
    assert (feed.news, feed.collected_at) == ([], None)


@pytest.mark.parametrize(
    ("finished_ago", "due_in"),
    [
        pytest.param(None, timedelta(0), id="never_collected"),
        pytest.param(timedelta(minutes=5), timedelta(minutes=10), id="collected_recently"),
        pytest.param(timedelta(hours=1), timedelta(0), id="collection_overdue"),
        pytest.param(-timedelta(days=1), timedelta(minutes=15), id="last_one_in_the_future"),
    ],
)
def test_collection_is_due_an_interval_after_the_last_one(
    finished_ago: timedelta | None, due_in: timedelta
) -> None:
    # arrange
    repository = MemoryRepository()
    if finished_ago is not None:
        repository.finished_at = NOW - finished_ago

    # act
    found = service(repository, [], frozenset()).time_until_due(timedelta(minutes=15))

    # assert
    assert found == due_in
