"""Tests of the catalogue of the pages of news, and of its sources for the news service."""

from collections import Counter
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import httpx
import pytest
import respx

from hub_backend.collectors.department_news import DepartmentNewsCollector
from hub_backend.collectors.dmi_site import DMI_COURSE_IDS, DMI_SITE_URL
from hub_backend.collectors.news_catalogue import (
    NEWS_PAGES,
    NEWS_UNIVERSITY_ID,
    NewsPage,
    news_sources,
    pages_in_index,
)
from hub_backend.collectors.unict_news import UNICT_NEWS_URL, UnictNewsCollector
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.index import University
from hub_backend.models.news import PageKind
from hub_backend.repositories.index_files import load_index

INDEX_FOLDER = Path(__file__).parents[3] / "index"


def university_with(university_data: dict[str, Any], course_ids: list[str]) -> University:
    """The sample university as `dmi`, with these degree courses."""
    department = university_data["departments"][0]
    department["id"] = "dmi"
    department["degreeCourses"] = [
        {
            "id": course_id,
            "name": {"it": course_id},
            "level": "bachelor",
            "website": f"https://web.dmi.unict.it/corsi/{course_id}",
        }
        for course_id in course_ids
    ]
    return University.model_validate(university_data)


def test_committed_index_reads_every_dmi_page_and_the_dieei_feed() -> None:
    # arrange
    [unict] = [
        university for university in load_index(INDEX_FOLDER) if university.id == NEWS_UNIVERSITY_ID
    ]

    # act
    pages = pages_in_index(NEWS_PAGES, unict)

    # assert
    by_department = Counter(page.department for page in pages)
    assert by_department == {None: 1, "dmi": 3 + 3 * len(DMI_COURSE_IDS), "dieei": 1}


def test_pages_of_courses_missing_from_the_index_are_left_out(
    university_data: dict[str, Any],
) -> None:
    # arrange
    university = university_with(university_data, ["l-31"])

    # act
    pages = pages_in_index(NEWS_PAGES, university)

    # assert
    assert {page.course for page in pages} == {None, "l-31"}
    assert all(page.department in (None, "dmi") for page in pages)


def test_no_university_has_no_pages() -> None:
    # arrange
    # act
    pages = pages_in_index(NEWS_PAGES, None)

    # assert
    assert pages == []


def test_every_page_has_its_own_key() -> None:
    # arrange
    # act
    keys = [page.key for page in NEWS_PAGES]

    # assert
    assert len(keys) == len(set(keys))


@pytest.mark.parametrize("course_id", DMI_COURSE_IDS)
def test_every_dmi_course_has_its_teacher_notices(course_id: str) -> None:
    # arrange
    # act
    teacher_pages = [
        page
        for page in NEWS_PAGES
        if page.kind is PageKind.TEACHER_NOTICES and page.course == course_id
    ]

    # assert
    assert [page.path for page in teacher_pages] == [f"corsi/{course_id}/avvisi-docente"]


@pytest.fixture
def http() -> Iterator[httpx.Client]:
    with httpx.Client() as client:
        yield client


@respx.mock
def test_sources_read_their_page_with_the_collector_of_their_site(
    http: httpx.Client, recorded_pages: Path
) -> None:
    # arrange
    client = PoliteClient(http, delay_seconds=0)
    pages = [
        NewsPage("https://www.unict.it", "it/ateneo/news", PageKind.UNIVERSITY_NEWS, None, None),
        NewsPage(DMI_SITE_URL, "it/notizie.xml", PageKind.FEED, "dmi", None),
    ]
    feed = (recorded_pages / "news" / "dmi_feed.xml").read_text(encoding="utf-8")
    listing = respx.get(UNICT_NEWS_URL).respond(text="<p>Nessuna riga</p>")
    feed_page = respx.get(f"{DMI_SITE_URL}/it/notizie.xml").respond(text=feed)
    sources = news_sources(
        pages,
        {DMI_SITE_URL: DepartmentNewsCollector(client, DMI_SITE_URL)},
        UnictNewsCollector(client),
    )

    # act
    feed_notices = sources[1].collect(frozenset())

    # assert
    assert [(source.key, source.rank) for source in sources] == [
        ("unict/it/ateneo/news", 0),
        ("dmi/it/notizie.xml", 1),
    ]
    assert len(feed_notices) == 10
    assert (listing.call_count, feed_page.call_count) == (0, 1)
