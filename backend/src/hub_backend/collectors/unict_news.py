"""News of the University of Catania, from the news page of its site.

The list shows the title and a summary of each news item, with no date, so every new item is
opened once for its text, its documents and its date. An item already collected is not opened
again: that keeps every collection to a few requests.
"""

import logging
import re
from datetime import datetime
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup

from hub_backend.collectors.dmi_site import text_of
from hub_backend.collectors.notice_body import contains_student_id, read_body
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.news import CollectedNotice, NewsLink

UNICT_SITE_URL = "https://www.unict.it"
UNICT_NEWS_URL = f"{UNICT_SITE_URL}/it/ateneo/news"
# The delay written in the robots.txt of the site.
UNICT_CRAWL_DELAY_SECONDS = 10

SITE_TIME_ZONE = ZoneInfo("Europe/Rome")
# "18/12/2026 - 10:44", in the field "Ultima modifica" of an item.
LAST_CHANGE = re.compile(r"(\d{2})/(\d{2})/(\d{4}) - (\d{2}):(\d{2})")
LANGUAGE = "it"

logger = logging.getLogger(__name__)


class UnictNewsCollector:
    """Reads the news of the university, opening only the items it does not know yet."""

    def __init__(self, client: PoliteClient) -> None:
        self._client = client

    def collect(self, known_urls: frozenset[str]) -> list[CollectedNotice]:
        """Download the list and every item of it whose address is not in `known_urls`.

        An item that cannot be read is skipped, and tried again at the next collection. An item
        with a student id in its title is never opened: it would never be stored.
        """
        notices: list[CollectedNotice] = []
        for url, title in parse_news_list(self._client.get_text(UNICT_NEWS_URL)):
            if url in known_urls or contains_student_id(title):
                continue
            try:
                notices.append(parse_news_item(self._client.get_text(url), url, title))
            except SourceError as error:
                logger.warning("The university news '%s' was skipped: %s", url, error)
        return notices


def parse_news_list(page: str) -> list[tuple[str, str]]:
    """Return the absolute address and the title of each item of the list."""
    document = BeautifulSoup(page, "html.parser")
    items: list[tuple[str, str]] = []
    for row in document.select("div.views-row"):
        anchor = row.select_one("div.views-field-title a[href]")
        title = text_of(anchor) if anchor else ""
        if anchor is None or not title:
            raise SourceError("university news without a title or a link")
        items.append((urljoin(UNICT_SITE_URL, str(anchor["href"])), title))
    if not items:
        raise SourceError("the list of the university news is empty")
    return items


def parse_news_item(page: str, url: str, title: str) -> CollectedNotice:
    """Read the text, the documents and the date of the page of one item."""
    document = BeautifulSoup(page, "html.parser")
    body = document.select_one("div.field-name-body")
    last_change = document.select_one("div.field-name-field-ultima-modifica div.field-items")
    if body is None or last_change is None:
        raise SourceError(f"university news '{url}' without a text or a date")

    paragraphs, links = read_body(body, url)
    documents = document.select_one("div.field-name-field-documenti")
    if documents is not None:
        links = _join_links(links, read_body(documents, url)[1])
    return CollectedNotice(
        url=url,
        title=title,
        published_at=_last_change(text_of(last_change), url),
        paragraphs=paragraphs,
        links=links,
        language=LANGUAGE,
        author=None,
    )


def _join_links(first: tuple[NewsLink, ...], second: tuple[NewsLink, ...]) -> tuple[NewsLink, ...]:
    """The links of both, each address once."""
    seen = {link.url for link in first}
    return (*first, *(link for link in second if link.url not in seen))


def _last_change(text: str, url: str) -> datetime:
    match = LAST_CHANGE.fullmatch(text)
    try:
        if match is None:
            raise ValueError(text)
        day, month, year, hour, minute = (int(part) for part in match.groups())
        return datetime(year, month, day, hour, minute, tzinfo=SITE_TIME_ZONE)
    except ValueError as error:
        raise SourceError(f"university news '{url}' with an unreadable date: '{text}'") from error
