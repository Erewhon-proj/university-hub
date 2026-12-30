"""News of a department of the university, from the pages that every department site shares.

All the department sites are built on the same template, so one collector reads them all:

- the news of the department, as an RSS feed whose items hold the HTML of the notice;
- the lists of notices of a degree course, its teachers and its internships, one card per notice
  with its date, its title, its text and, for a teacher, a signature. The text of a teacher
  notice is not kept;
- the lists of events and of international news, one row per item with its dates and a summary.

Only the first page of each list is read: the collection runs every few minutes, so it never falls
behind. A notice whose date has passed leaves the list, but stays stored.
An empty list shows a sentence such as "Nessun avviso presente in archivio".
"""

import re
import xml.etree.ElementTree as ElementTree
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup, Tag

from hub_backend.collectors.dmi_site import text_of
from hub_backend.collectors.notice_body import read_body, without_student_ids_in_titles
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.news import CollectedNotice, PageKind

SITE_TIME_ZONE = ZoneInfo("Europe/Rome")
EMPTY_LIST_TEXTS = ("Nessun avviso presente in archivio", "Nessun avviso recente")
DAY = re.compile(r"(\d{2})/(\d{2})/(\d{4})")
# The language of a feed item, as the "Lingua" field writes it.
LANGUAGES = {"italiano": "it", "inglese": "en", "english": "en"}
DEFAULT_LANGUAGE = "it"
TEACHER_TITLE = "Prof. "
CARD_KINDS = frozenset({PageKind.COURSE_NOTICES, PageKind.TEACHER_NOTICES, PageKind.INTERNSHIPS})
EVENT_LIST_KINDS = frozenset({PageKind.EVENTS, PageKind.INTERNATIONAL})


class DepartmentNewsCollector:
    """Reads the pages of news of one department site."""

    def __init__(self, client: PoliteClient, site_url: str) -> None:
        self._client = client
        self._site_url = site_url

    def collect(self, path: str, kind: PageKind) -> list[CollectedNotice]:
        """Download the page at `path` of the site and read it as a page of that kind."""
        page = self._client.get_text(urljoin(self._site_url + "/", path))
        return without_student_ids_in_titles(self._parse(page, kind))

    def _parse(self, page: str, kind: PageKind) -> list[CollectedNotice]:
        if kind is PageKind.FEED:
            return parse_feed(page)
        if kind in EVENT_LIST_KINDS:
            return parse_event_list(page, self._site_url)
        if kind in CARD_KINDS:
            return parse_cards(page, self._site_url, signed=kind is PageKind.TEACHER_NOTICES)
        raise ValueError(f"a department site has no page of kind '{kind}'")


def parse_feed(xml: str) -> list[CollectedNotice]:
    """Read the notices of an RSS feed.

    The author of an item is the person who typed it on the site, so it is never read.
    """
    try:
        channel = ElementTree.fromstring(xml)
    except ElementTree.ParseError as error:
        raise SourceError(f"unreadable feed: {error}") from error
    notices = [_read_feed_item(item) for item in channel.iter("item")]
    if not notices:
        raise SourceError("the feed has no items")
    return notices


def parse_cards(page: str, site_url: str, signed: bool) -> list[CollectedNotice]:
    """Read a list of notices shown as cards. With `signed`, a card ends with its teacher."""
    document = BeautifulSoup(page, "html.parser")
    cards = document.select("div.card-body")
    if not cards:
        return _empty_list(document)
    return [_read_card(card, site_url, signed) for card in cards]


def parse_event_list(page: str, site_url: str) -> list[CollectedNotice]:
    """Read a list of events or of international news, one row with a summary each."""
    document = BeautifulSoup(page, "html.parser")
    rows = document.select("div.views-row")
    if not rows:
        return _empty_list(document)
    return [_read_event(row, site_url) for row in rows]


def is_empty_list(document: BeautifulSoup) -> bool:
    """Whether the page says that its list has no notices."""
    text = text_of(document)
    return any(empty_text in text for empty_text in EMPTY_LIST_TEXTS)


def _empty_list(document: BeautifulSoup) -> list[CollectedNotice]:
    """No notice is fine only if the page says so: otherwise the page has changed."""
    if not is_empty_list(document):
        raise SourceError("the page has neither notices nor the text of an empty list")
    return []


def _read_feed_item(item: ElementTree.Element) -> CollectedNotice:
    url = (item.findtext("link") or "").strip()
    title = " ".join((item.findtext("title") or "").split())
    if not url or not title:
        raise SourceError("feed item without a link or a title")
    try:
        published_at = parsedate_to_datetime(item.findtext("pubDate") or "")
    except ValueError as error:
        raise SourceError(f"feed item '{title}' without a readable date") from error
    if published_at.tzinfo is None:
        # A date written with "-0000", or with no zone at all, is in UTC (RFC 2822).
        published_at = published_at.replace(tzinfo=UTC)

    body = BeautifulSoup(item.findtext("description") or "", "html.parser")
    language = DEFAULT_LANGUAGE
    for field in body.select("div.form-item"):
        language = _language_of(field) or language
        field.decompose()
    paragraphs, links = read_body(body, url)
    return CollectedNotice(
        url=url,
        title=title,
        published_at=published_at,
        paragraphs=paragraphs,
        links=links,
        language=language,
        author=None,
    )


def _language_of(field: Tag) -> str | None:
    """The language that a "Lingua" field names, if the field is one."""
    label = field.find("label")
    if label is None or text_of(label) != "Lingua":
        return None
    label.decompose()
    return LANGUAGES.get(text_of(field).casefold())


def _read_card(card: Tag, site_url: str, signed: bool) -> CollectedNotice:
    date = card.select_one("span.data")
    heading = card.find("h5")
    anchor = heading.find_parent("a", href=True) if heading else None
    if date is None or heading is None or anchor is None:
        raise SourceError("notice card without a date, a title or a link")
    url = urljoin(site_url, str(anchor["href"]))
    published_at = _day(text_of(date))
    title = text_of(heading)

    signature = card.select_one("span.card-signature")
    author = text_of(signature).removeprefix(TEACHER_TITLE) if signature and signed else None
    for part in (date.find_parent("div") or date, anchor, signature):
        if part is not None:
            part.decompose()
    # The text of a teacher notice often holds marks next to the names of the students, in forms
    # no rule recognises, so it is never stored: the notice links to its official page.
    paragraphs, links = ((), ()) if signed else read_body(card, url)
    return CollectedNotice(
        url=url,
        title=title,
        published_at=published_at,
        paragraphs=paragraphs,
        links=links,
        language=DEFAULT_LANGUAGE,
        author=author or None,
    )


def _read_event(row: Tag, site_url: str) -> CollectedNotice:
    heading = row.find("h5")
    anchor = heading.find_parent("a", href=True) if heading else None
    if heading is None or anchor is None:
        raise SourceError("event without a title or a link")
    url = urljoin(site_url, str(anchor["href"]))
    title = text_of(heading)

    start = row.select_one("span.date-display-start") or row.select_one("span.date-display-single")
    end = row.select_one("span.date-display-end")
    match = DAY.search(text_of(start) if start else text_of(row))
    if match is None:
        raise SourceError(f"event '{title}' without a date")
    published_at = _day(match[0])
    dates = f"Dal {match[0]} al {text_of(end)}" if end else None

    for part in (*row.select("span[class^=date-display]"), anchor):
        part.decompose()
    paragraphs, links = read_body(row, url)
    return CollectedNotice(
        url=url,
        title=title,
        published_at=published_at,
        paragraphs=(dates, *paragraphs) if dates else paragraphs,
        links=links,
        language=DEFAULT_LANGUAGE,
        author=None,
    )


def _day(text: str) -> datetime:
    """The start of a day written as dd/mm/yyyy, in the time zone of the sites."""
    match = DAY.fullmatch(text)
    try:
        if match is None:
            raise ValueError(text)
        day, month, year = (int(part) for part in match.groups())
        return datetime(year, month, day, tzinfo=SITE_TIME_ZONE)
    except ValueError as error:
        raise SourceError(f"unreadable date: '{text}'") from error
