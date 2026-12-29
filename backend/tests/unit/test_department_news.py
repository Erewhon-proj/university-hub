"""Tests of the collector of the news of a department, on pages recorded from the DMI and DIEEI.

The recorded pages keep only the lists. Every person is replaced: teachers are "Teacher" with a
number, the authors of the feeds "Author", and the student ids in tables are invented. Replace
them again when a page is recorded anew: this repository is public.
"""

from collections.abc import Callable, Iterator
from datetime import UTC, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import httpx
import pytest
import respx

from hub_backend.collectors.department_news import (
    DepartmentNewsCollector,
    parse_cards,
    parse_event_list,
    parse_feed,
)
from hub_backend.collectors.notice_body import TABLE_NOTICE
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.news import CollectedNotice, PageKind

SITE_URL = "https://web.dmi.unict.it"
ROME = ZoneInfo("Europe/Rome")
Parser = Callable[[str], list[CollectedNotice]]


def read_feed(page: str) -> list[CollectedNotice]:
    return parse_feed(page)


def read_course_notices(page: str) -> list[CollectedNotice]:
    return parse_cards(page, SITE_URL, signed=False)


def read_teacher_notices(page: str) -> list[CollectedNotice]:
    return parse_cards(page, SITE_URL, signed=True)


def read_events(page: str) -> list[CollectedNotice]:
    return parse_event_list(page, SITE_URL)


def read_recorded(recorded_pages: Path, name: str, parser: Parser) -> list[CollectedNotice]:
    """Parse a recorded page of the news."""
    return parser((recorded_pages / "news" / name).read_text(encoding="utf-8"))


def build_feed(items: str) -> str:
    """Write an RSS feed with the given items."""
    return f'<?xml version="1.0"?><rss version="2.0"><channel>{items}</channel></rss>'


def build_feed_item(
    description: str = "&lt;p&gt;Testo&lt;/p&gt;",
    date: str = "Mon, 21 Dec 2026 07:12:51 +0000",
    link: str = "https://web.dmi.unict.it/it/notizie/avviso",
) -> str:
    """Write one item of a feed, with its HTML escaped as the sites do."""
    return (
        f"<item><title>Avviso</title><link>{link}</link><description>{description}</description>"
        f"<pubDate>{date}</pubDate><dc:creator xmlns:dc='http://purl.org/dc/elements/1.1/'>"
        "Author</dc:creator></item>"
    )


def build_event(dates: str, link: str = '<a href="/it/content/evento"><h5>Evento</h5></a>') -> str:
    """Write a page with one row of a list of events."""
    return f'<div class="views-row">{dates}{link}<p>Sommario.</p></div>'


@pytest.mark.parametrize(
    ("name", "parser", "count", "title", "published_at"),
    [
        pytest.param(
            "dmi_feed.xml",
            read_feed,
            10,
            "AVVISO DI CHIUSURA",
            datetime(2026, 12, 21, 8, 12, 51, tzinfo=ROME),
            id="dmi_feed",
        ),
        pytest.param(
            "dieei_feed.xml",
            read_feed,
            10,
            "Mobilità internazionale per doppio titolo: assegnazione contributi integrativi MUR "
            "\u2013 D.R. n. 4722 del 29/12/2026",
            datetime(2026, 12, 29, 11, 20, 28, tzinfo=ROME),
            id="dieei_feed",
        ),
        pytest.param(
            "dmi_course_l-31.html",
            read_course_notices,
            8,
            "Recupero Debiti OFA-MAT e/o OFA-INF",
            datetime(2026, 12, 9, tzinfo=ROME),
            id="course_notices",
        ),
        pytest.param(
            "dmi_teacher_l-31.html",
            read_teacher_notices,
            10,
            "Appello di Reti di Calcolatori - Dicembre 2026",
            datetime(2026, 12, 23, tzinfo=ROME),
            id="teacher_notices",
        ),
        pytest.param(
            "dmi_events.html",
            read_events,
            10,
            "Catania Qiskit Fall Fest 2026",
            datetime(2026, 10, 27, tzinfo=ROME),
            id="events",
        ),
    ],
)
def test_recorded_page_gives_its_notices(
    recorded_pages: Path,
    name: str,
    parser: Parser,
    count: int,
    title: str,
    published_at: datetime,
) -> None:
    # arrange
    # act
    notices = read_recorded(recorded_pages, name, parser)

    # assert
    assert len(notices) == count
    assert notices[0].title == title
    assert notices[0].published_at == published_at
    assert all(notice.published_at.tzinfo is not None for notice in notices)
    assert all(notice.url.startswith("https://") for notice in notices)
    assert all(
        link.url.startswith(("https://", "http://", "mailto:"))
        for notice in notices
        for link in notice.links
    )


@pytest.mark.parametrize(
    ("name", "parser", "signed"),
    [
        pytest.param("dmi_feed.xml", read_feed, False, id="feed"),
        pytest.param("dmi_course_l-31.html", read_course_notices, False, id="course_notices"),
        pytest.param("dmi_teacher_l-31.html", read_teacher_notices, True, id="teacher_notices"),
        pytest.param("dmi_events.html", read_events, False, id="events"),
    ],
)
def test_only_teacher_notices_have_an_author(
    recorded_pages: Path, name: str, parser: Parser, signed: bool
) -> None:
    # arrange
    # act
    notices = read_recorded(recorded_pages, name, parser)

    # assert
    if signed:
        assert [notice.author for notice in notices[:3]] == ["Teacher 1", "Teacher 2", "Teacher 3"]
    else:
        assert all(notice.author is None for notice in notices)


def test_teacher_notices_keep_no_table_and_no_student_id(recorded_pages: Path) -> None:
    # arrange
    # act
    notices = read_recorded(recorded_pages, "dmi_teacher_l-31.html", read_teacher_notices)

    # assert
    paragraphs = [paragraph for notice in notices for paragraph in notice.paragraphs]
    assert not any("100000000" in paragraph for paragraph in paragraphs)
    assert [notice.paragraphs.count(TABLE_NOTICE) for notice in notices[:5]] == [0, 1, 0, 0, 1]


def test_card_keeps_neither_its_date_nor_its_title_nor_its_signature(
    recorded_pages: Path,
) -> None:
    # arrange
    # act
    [first, *_] = read_recorded(recorded_pages, "dmi_teacher_l-31.html", read_teacher_notices)

    # assert
    assert first.paragraphs[0] == "Esiti complessivi delle prove"
    assert not any("Teacher" in paragraph for paragraph in first.paragraphs)


@pytest.mark.parametrize(
    ("dates", "published_at", "first_paragraph"),
    [
        pytest.param(
            '<span class="date-display-range"><span class="date-display-start">27/10/2026</span>'
            ' to <span class="date-display-end">25/11/2026</span></span>',
            datetime(2026, 10, 27, tzinfo=ROME),
            "Dal 27/10/2026 al 25/11/2026",
            id="range",
        ),
        pytest.param(
            '<span class="date-display-single">18/05/2026</span>',
            datetime(2026, 5, 18, tzinfo=ROME),
            "Sommario.",
            id="single_day",
        ),
        pytest.param(
            "<span>08/05/2026</span>",
            datetime(2026, 5, 8, tzinfo=ROME),
            "08/05/2026",
            id="day_in_plain_text",
        ),
    ],
)
def test_event_starts_on_its_first_day(
    dates: str, published_at: datetime, first_paragraph: str
) -> None:
    # arrange
    page = build_event(dates)

    # act
    [event] = parse_event_list(page, SITE_URL)

    # assert
    assert event.published_at == published_at
    assert event.paragraphs[0] == first_paragraph
    assert event.url == "https://web.dmi.unict.it/it/content/evento"


def test_empty_list_of_events_has_no_notices(recorded_pages: Path) -> None:
    # arrange
    # act
    notices = read_recorded(recorded_pages, "dmi_international.html", read_events)

    # assert
    assert notices == []


@pytest.mark.parametrize(
    ("description", "language"),
    [
        pytest.param(
            "&lt;p&gt;Text&lt;/p&gt;&lt;div class='form-item'&gt;&lt;label&gt;Lingua "
            "&lt;/label&gt; Inglese&lt;/div&gt;",
            "en",
            id="english",
        ),
        pytest.param(
            "&lt;p&gt;Testo&lt;/p&gt;&lt;div class='form-item'&gt;&lt;label&gt;Lingua "
            "&lt;/label&gt; Klingon&lt;/div&gt;",
            "it",
            id="unknown_language",
        ),
        pytest.param(
            "&lt;p&gt;Testo&lt;/p&gt;&lt;div class='form-item'&gt;&lt;label&gt;Altro "
            "&lt;/label&gt; Inglese&lt;/div&gt;",
            "it",
            id="other_field",
        ),
        pytest.param(
            "&lt;p&gt;Testo&lt;/p&gt;&lt;div class='form-item'&gt;Inglese&lt;/div&gt;",
            "it",
            id="field_without_label",
        ),
    ],
)
def test_feed_item_takes_its_language_from_its_field(description: str, language: str) -> None:
    # arrange
    feed = build_feed(build_feed_item(description=description))

    # act
    [notice] = parse_feed(feed)

    # assert
    assert notice.language == language
    assert len(notice.paragraphs) == 1
    assert notice.author is None


@pytest.mark.parametrize(
    "date",
    [
        pytest.param("Mon, 21 Dec 2026 07:12:51 -0000", id="unknown_zone"),
        pytest.param("Mon, 21 Dec 2026 07:12:51", id="no_zone"),
    ],
)
def test_feed_date_without_a_zone_is_in_utc(date: str) -> None:
    # arrange
    feed = build_feed(build_feed_item(date=date))

    # act
    [notice] = parse_feed(feed)

    # assert
    assert notice.published_at == datetime(2026, 12, 21, 7, 12, 51, tzinfo=UTC)


@pytest.mark.parametrize(
    "feed",
    [
        pytest.param("<rss><channel>", id="invalid_xml"),
        pytest.param(build_feed(""), id="no_items"),
        pytest.param(build_feed(build_feed_item(link="")), id="item_without_link"),
        pytest.param(build_feed(build_feed_item(date="ieri")), id="unreadable_date"),
    ],
)
def test_unusable_feed_is_a_source_error(feed: str) -> None:
    # arrange
    # act
    # assert
    with pytest.raises(SourceError):
        parse_feed(feed)


@pytest.mark.parametrize(
    "page",
    [
        pytest.param("<main><p>Pagina in manutenzione</p></main>", id="no_rows_no_empty_text"),
        pytest.param(build_event("<span>presto</span>"), id="no_date"),
        pytest.param(build_event("<span>31/02/2026</span>"), id="impossible_date"),
        pytest.param(build_event("<span>08/05/2026</span>", link="<h5>Evento</h5>"), id="no_link"),
    ],
)
def test_unusable_list_of_events_is_a_source_error(page: str) -> None:
    # arrange
    # act
    # assert
    with pytest.raises(SourceError):
        parse_event_list(page, SITE_URL)


@pytest.fixture
def collector() -> Iterator[DepartmentNewsCollector]:
    """Collector of the DMI with no delay between requests."""
    with httpx.Client() as http:
        yield DepartmentNewsCollector(PoliteClient(http, delay_seconds=0), SITE_URL)


@pytest.mark.parametrize(
    ("path", "kind", "recorded", "count"),
    [
        pytest.param("it/notizie.xml", PageKind.FEED, "dmi_feed.xml", 10, id="feed"),
        pytest.param("tuttiglieventi", PageKind.EVENTS, "dmi_events.html", 10, id="events"),
        pytest.param(
            "it/news_international",
            PageKind.INTERNATIONAL,
            "dmi_international.html",
            0,
            id="international",
        ),
        pytest.param(
            "corsi/l-31/avvisi",
            PageKind.COURSE_NOTICES,
            "dmi_course_l-31.html",
            8,
            id="course_notices",
        ),
        pytest.param(
            "corsi/l-31/avvisi-docente",
            PageKind.TEACHER_NOTICES,
            "dmi_teacher_l-31.html",
            10,
            id="teacher_notices",
        ),
        pytest.param(
            "corsi/l-31/avvisi-tirocini",
            PageKind.INTERNSHIPS,
            "dmi_internships_l-31.html",
            0,
            id="internships",
        ),
    ],
)
@respx.mock
def test_collect_reads_the_page_of_the_site_as_its_kind(
    collector: DepartmentNewsCollector,
    recorded_pages: Path,
    path: str,
    kind: PageKind,
    recorded: str,
    count: int,
) -> None:
    # arrange
    page = (recorded_pages / "news" / recorded).read_text(encoding="utf-8")
    route = respx.get(f"{SITE_URL}/{path}").respond(text=page)

    # act
    notices = collector.collect(path, kind)

    # assert
    assert route.call_count == 1
    assert len(notices) == count
    assert all(
        (notice.author is not None) == (kind is PageKind.TEACHER_NOTICES) for notice in notices
    )


@respx.mock
def test_collect_refuses_a_kind_that_department_sites_do_not_have(
    collector: DepartmentNewsCollector,
) -> None:
    # arrange
    respx.get(f"{SITE_URL}/it/ateneo/news").respond(text="<main></main>")

    # act
    # assert
    with pytest.raises(ValueError, match="university_news"):
        collector.collect("it/ateneo/news", PageKind.UNIVERSITY_NEWS)


@respx.mock
def test_collect_leaves_out_a_notice_with_a_student_id_in_its_title(
    collector: DepartmentNewsCollector,
) -> None:
    # arrange
    cards = "".join(
        f'<div class="card-body"><div><span class="data">09/12/2026</span></div>'
        f'<a href="/avvisi/{slug}"><h5>{title}</h5></a></div>'
        for slug, title in (("esiti", "Esiti matricola O46001234"), ("aula", "Cambio aula"))
    )
    respx.get(f"{SITE_URL}/it/corsi/l-31/avvisi").respond(text=cards)

    # act
    notices = collector.collect("it/corsi/l-31/avvisi", PageKind.COURSE_NOTICES)

    # assert
    assert [notice.title for notice in notices] == ["Cambio aula"]
