"""The news of the university and of its departments: their collection and their answers.

A collection reads every source, stores what it finds, forgets the news older than six months
and marks the duplicates. An answer reads only the stored news, so it never waits for a site.
"""

import logging
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Protocol

from hub_backend.core.clock import Clock
from hub_backend.core.errors import SourceError
from hub_backend.models.news import (
    CollectedNotice,
    NewsFeed,
    NewsItem,
    NewsLink,
    NewsType,
    PageKind,
)
from hub_backend.services.news_duplicates import DedupCandidate, find_duplicates
from hub_backend.services.news_types import announces_a_list_of_people, classify

KEEP_NEWS_FOR = timedelta(days=180)
# The whole text of a notice whose title announces a list of people.
TEXT_ON_THE_OFFICIAL_PAGE = (
    "Questo avviso può contenere un elenco di persone: aprilo sul sito ufficiale."
)

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class StoredNews:
    """A news item as it is stored, with its source and the item it duplicates."""

    url: str
    source_key: str
    kind: PageKind
    rank: int
    department: str | None
    courses: tuple[str, ...]
    title: str
    published_at: datetime
    type: NewsType
    author: str | None
    paragraphs: tuple[str, ...]
    links: tuple[NewsLink, ...]
    language: str
    duplicate_of: str | None
    first_seen_at: datetime


class NewsRepository(Protocol):
    """Where the collected news are kept."""

    def known_urls(self, source_key: str) -> frozenset[str]:
        """Return the addresses of the stored news of a source."""
        ...

    def save(self, items: Sequence[StoredNews]) -> None:
        """Add the new items and update the others, keeping when each was first seen."""
        ...

    def all_since(self, moment: datetime) -> list[StoredNews]:
        """Return every item published from `moment` on, duplicates included."""
        ...

    def set_duplicates(self, duplicate_of: Mapping[str, str]) -> None:
        """Mark these items as duplicates of others, and every other item as shown."""
        ...

    def delete_older_than(self, moment: datetime) -> int:
        """Delete the items published before `moment`, and return how many they were."""
        ...

    def finish_collection(self, moment: datetime) -> None:
        """Record when the last collection finished."""
        ...

    def last_collection(self) -> datetime | None:
        """Return when the last collection finished, or None before the first one."""
        ...


@dataclass(frozen=True)
class NewsSource:
    """One page of news, with the place in the university of what it publishes."""

    # Unique, for example "unict" or "dmi/l-31/corsi/l-31/avvisi-docente".
    key: str
    kind: PageKind
    # Null for the university.
    department: str | None
    # Null for a page of a whole department.
    course: str | None
    rank: int
    # Receives the addresses already stored for this source, and returns what the page shows.
    collect: Callable[[frozenset[str]], list[CollectedNotice]]


class NewsService:
    """Collects the news of every source and answers with those of one department."""

    def __init__(
        self,
        repository: NewsRepository,
        sources: Sequence[NewsSource],
        departments: frozenset[str],
        clock: Clock,
    ) -> None:
        self._repository = repository
        self._sources = sources
        self._departments = departments
        self._clock = clock

    def refresh(self) -> None:
        """Read every source once. A source that fails keeps the news it had.

        The collection is recorded as finished only when at least one source was read, so that
        `collectedAt` never says the news are fresh when no site could be reached.
        """
        read_any = False
        for source in self._sources:
            try:
                notices = source.collect(self._repository.known_urls(source.key))
                seen_at = self._clock()
                self._repository.save([_stored(source, notice, seen_at) for notice in notices])
                read_any = True
            except SourceError as error:
                logger.warning("The news of '%s' were not updated: %s", source.key, error)
            except Exception:
                # An unexpected failure of one source must not stop the others.
                logger.exception("The news of '%s' could not be read", source.key)

        oldest = self._clock() - KEEP_NEWS_FOR
        self._repository.delete_older_than(oldest)
        self._repository.set_duplicates(
            find_duplicates([_candidate(item) for item in self._repository.all_since(oldest)])
        )
        if read_any:
            self._repository.finish_collection(self._clock())

    def time_until_due(self, interval: timedelta) -> timedelta:
        """How long until a collection is due, when they run every `interval`.

        A server that restarts, for example at every change in development, does not read the
        sites again before the interval has passed since the last collection that read at least one
        site: a collection where every site failed does not count. The wait is never
        longer than one interval, even when the last collection seems to lie in the future
        because the clock was moved back.
        """
        last = self._repository.last_collection()
        if last is None:
            return timedelta(0)
        return min(interval, max(timedelta(0), last + interval - self._clock()))

    def find(self, department_id: str) -> NewsFeed | None:
        """Return the news of the university and of a department, or None if it is unknown."""
        if department_id not in self._departments:
            return None
        stored = self._repository.all_since(self._clock() - KEEP_NEWS_FOR)
        courses_of_duplicates: dict[str, set[str]] = {}
        for item in stored:
            if item.duplicate_of is not None:
                courses_of_duplicates.setdefault(item.duplicate_of, set()).update(item.courses)

        shown = [
            item
            for item in stored
            if item.duplicate_of is None and item.department in (None, department_id)
        ]
        shown.sort(key=_order, reverse=True)
        return NewsFeed(
            news=[_item(item, courses_of_duplicates.get(item.url, set())) for item in shown],
            collected_at=self._repository.last_collection(),
        )


def _stored(source: NewsSource, notice: CollectedNotice, seen_at: datetime) -> StoredNews:
    return StoredNews(
        url=notice.url,
        source_key=source.key,
        kind=source.kind,
        rank=source.rank,
        department=source.department,
        courses=(source.course,) if source.course else (),
        title=notice.title,
        published_at=notice.published_at,
        type=classify(notice.title, source.kind),
        author=notice.author,
        paragraphs=_text_to_keep(notice),
        links=notice.links,
        language=notice.language,
        duplicate_of=None,
        first_seen_at=seen_at,
    )


def _text_to_keep(notice: CollectedNotice) -> tuple[str, ...]:
    """The paragraphs of a notice, or only a pointer to the official page when its title announces
    a list of people: such a list may be written in a way no rule recognises."""
    if announces_a_list_of_people(notice.title):
        return (TEXT_ON_THE_OFFICIAL_PAGE,)
    return notice.paragraphs


def _order(item: StoredNews) -> datetime:
    """When an item counts as new. An event dated by its start, which may be months ahead, counts
    from when it was first seen, so that it does not stay above the notices published after it.
    """
    return min(item.published_at, item.first_seen_at)


def _candidate(item: StoredNews) -> DedupCandidate:
    return DedupCandidate(
        url=item.url,
        source_key=item.source_key,
        department=item.department,
        rank=item.rank,
        published_at=item.published_at,
        title=item.title,
        # The pointer to the official page is the same in every notice, so it is no text of its own.
        text="" if item.paragraphs == (TEXT_ON_THE_OFFICIAL_PAGE,) else " ".join(item.paragraphs),
        author=item.author,
    )


def _item(item: StoredNews, courses_of_duplicates: set[str]) -> NewsItem:
    """The item as the API serves it. A course item also names the courses of its duplicates."""
    courses = sorted({*item.courses, *courses_of_duplicates}) if item.courses else []
    return NewsItem(
        url=item.url,
        title=item.title,
        published_at=item.published_at,
        department=item.department,
        courses=courses,
        type=item.type,
        author=item.author,
        paragraphs=list(item.paragraphs),
        links=list(item.links),
        language=item.language,
    )
