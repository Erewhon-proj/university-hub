"""Tests of the collector of the university news, on pages recorded from the site of the university.

The recorded pages keep only the list and the article. The names of people are replaced: replace
them again when a page is recorded anew, this repository is public.
"""

import logging
from collections.abc import Iterator
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import httpx
import pytest
import respx

from hub_backend.collectors.unict_news import (
    UNICT_NEWS_URL,
    UnictNewsCollector,
    parse_news_item,
    parse_news_list,
)
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.news import NewsLink

ROME = ZoneInfo("Europe/Rome")
ITEM_URL = "https://www.unict.it/it/ateneo/news/chiusura"
BODY = '<div class="field-name-body"><p>Testo.</p><a href="/bando.pdf">Bando</a></div>'


def build_item(
    body: str = BODY,
    last_change: str = "18/12/2026 - 10:44",
    documents: str = "",
) -> str:
    """Write the page of one university news item."""
    date = (
        '<div class="field-name-field-ultima-modifica"><div class="field-label">Ultima modifica:'
        f'</div><div class="field-items">{last_change}</div></div>'
        if last_change
        else ""
    )
    return f"<article>{body}{documents}{date}</article>"


def build_list(*links: str) -> str:
    """Write a list of university news with one row for each link given."""
    rows = "".join(
        f'<div class="views-row"><div class="views-field-title">{link}</div></div>'
        for link in links
    )
    return f'<div class="view-content">{rows}</div>'


def test_recorded_list_gives_every_item_with_its_address(recorded_pages: Path) -> None:
    # arrange
    page = (recorded_pages / "news" / "unict_list.html").read_text(encoding="utf-8")

    # act
    items = parse_news_list(page)

    # assert
    assert len(items) == 5
    assert items[-1] == (
        "https://www.unict.it/it/ateneo/news/chiusura-generale-dei-locali-dell%E2%80%99ateneo-"
        "%E2%80%93-anno-2026",
        "Chiusura generale dei locali dell\u2019Ateneo \u2013 anno 2026",
    )


def test_recorded_item_gives_its_text_its_document_and_its_date(recorded_pages: Path) -> None:
    # arrange
    page = (recorded_pages / "news" / "unict_item.html").read_text(encoding="utf-8")

    # act
    notice = parse_news_item(page, ITEM_URL, "Chiusura")

    # assert
    assert notice.published_at == datetime(2026, 12, 18, 10, 44, tzinfo=ROME)
    assert (
        notice.paragraphs[0]
        == "Tutti i locali dell\u2019Ateneo rimarranno chiusi nei seguenti giorni:"
    )
    assert len(notice.paragraphs) == 9
    assert notice.links == (
        NewsLink(
            text="Scarica la circolare",
            url="https://www.unict.it/sites/default/files/documenti_sito/82911.pdf",
        ),
    )
    assert (notice.title, notice.language, notice.author) == ("Chiusura", "it", None)


@pytest.mark.parametrize(
    ("documents", "links"),
    [
        pytest.param("", ("https://www.unict.it/bando.pdf",), id="no_documents"),
        pytest.param(
            '<div class="field-name-field-documenti"><a href="/allegato.pdf">Allegato</a>'
            '<a href="/bando.pdf">Bando</a></div>',
            ("https://www.unict.it/bando.pdf", "https://www.unict.it/allegato.pdf"),
            id="documents_after_the_text_each_once",
        ),
    ],
)
def test_item_links_are_those_of_its_text_and_its_documents(
    documents: str, links: tuple[str, ...]
) -> None:
    # arrange
    page = build_item(documents=documents)

    # act
    notice = parse_news_item(page, ITEM_URL, "Chiusura")

    # assert
    assert tuple(link.url for link in notice.links) == links
    assert notice.paragraphs == ("Testo.", "Bando")


@pytest.mark.parametrize(
    "page",
    [
        pytest.param(build_item(body=""), id="no_text"),
        pytest.param(build_item(last_change=""), id="no_date"),
        pytest.param(build_item(last_change="ieri"), id="unreadable_date"),
        pytest.param(build_item(last_change="31/02/2026 - 10:44"), id="impossible_date"),
    ],
)
def test_unusable_item_is_a_source_error(page: str) -> None:
    # arrange
    # act
    # assert
    with pytest.raises(SourceError):
        parse_news_item(page, ITEM_URL, "Chiusura")


@pytest.mark.parametrize(
    "page",
    [
        pytest.param("<main><p>Pagina in manutenzione</p></main>", id="no_rows"),
        pytest.param(build_list("<span>Senza link</span>"), id="row_without_link"),
        pytest.param(build_list('<a href="/x"> </a>'), id="row_without_title"),
    ],
)
def test_unusable_list_is_a_source_error(page: str) -> None:
    # arrange
    # act
    # assert
    with pytest.raises(SourceError):
        parse_news_list(page)


@pytest.fixture
def collector() -> Iterator[UnictNewsCollector]:
    """Collector of the university news with no delay between requests."""
    with httpx.Client() as http:
        yield UnictNewsCollector(PoliteClient(http, delay_seconds=0))


@respx.mock
def test_collect_opens_only_the_items_it_does_not_know(collector: UnictNewsCollector) -> None:
    # arrange
    known, new = (
        "https://www.unict.it/it/ateneo/news/vecchia",
        "https://www.unict.it/it/ateneo/news/nuova",
    )
    respx.get(UNICT_NEWS_URL).respond(
        text=build_list(
            '<a href="/it/ateneo/news/vecchia">Vecchia</a>',
            '<a href="/it/ateneo/news/nuova">Nuova</a>',
        )
    )
    known_page = respx.get(known).respond(text=build_item())
    new_page = respx.get(new).respond(text=build_item())

    # act
    notices = collector.collect(frozenset({known}))

    # assert
    assert [(notice.url, notice.title) for notice in notices] == [(new, "Nuova")]
    assert (known_page.call_count, new_page.call_count) == (0, 1)


@respx.mock
def test_collect_skips_an_item_that_cannot_be_read(
    collector: UnictNewsCollector, caplog: pytest.LogCaptureFixture
) -> None:
    # arrange
    broken, good = (
        "https://www.unict.it/it/ateneo/news/rotta",
        "https://www.unict.it/it/ateneo/news/buona",
    )
    respx.get(UNICT_NEWS_URL).respond(
        text=build_list(
            '<a href="/it/ateneo/news/rotta">Rotta</a>', '<a href="/it/ateneo/news/buona">Buona</a>'
        )
    )
    respx.get(broken).respond(status_code=500)
    respx.get(good).respond(text=build_item())

    # act
    with caplog.at_level(logging.WARNING):
        notices = collector.collect(frozenset())

    # assert
    assert [notice.url for notice in notices] == [good]
    assert broken in caplog.text


@respx.mock
def test_collect_fails_when_the_list_cannot_be_read(collector: UnictNewsCollector) -> None:
    # arrange
    respx.get(UNICT_NEWS_URL).respond(status_code=503)

    # act
    # assert
    with pytest.raises(SourceError):
        collector.collect(frozenset())


@respx.mock
def test_collect_never_opens_an_item_with_a_student_id_in_its_title(
    collector: UnictNewsCollector,
) -> None:
    # arrange
    private = "https://www.unict.it/it/ateneo/news/esito"
    respx.get(UNICT_NEWS_URL).respond(
        text=build_list('<a href="/it/ateneo/news/esito">Esito matricola 1000092057</a>')
    )
    private_page = respx.get(private).respond(text=build_item())

    # act
    notices = collector.collect(frozenset())

    # assert
    assert notices == []
    assert private_page.call_count == 0
