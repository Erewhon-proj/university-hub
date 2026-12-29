"""The text of a notice of a site, as plain paragraphs and absolute links.

The app shows the text with its own style, so no HTML of the site reaches it. Images are left out.

Teacher notices publish results in tables, by student id. No table is kept: the first one becomes
`TABLE_NOTICE`, which sends the reader to the official page. A paragraph or a link with a student
id is dropped as well, and so is a notice with one in its title, so that no id is stored. Some
notices, such as those of graduation sessions or of exam shifts, list students by name, one per
line: such a list becomes `NAME_LIST_NOTICE`, whatever the notice is about.
"""

import re
from urllib.parse import urljoin

from bs4 import Tag
from bs4.element import Comment, NavigableString

from hub_backend.collectors.dmi_site import text_of
from hub_backend.models.news import CollectedNotice, NewsLink

# Tags that start a new paragraph. A block that holds other blocks is read inside.
BLOCK_TAGS = frozenset(
    {
        "p",
        "li",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "div",
        "section",
        "article",
        "blockquote",
        "ul",
        "ol",
        "figure",
    }
)
SKIPPED_TAGS = frozenset({"script", "style", "img", "picture", "svg", "iframe"})
TABLE_NOTICE = "Questo avviso contiene una tabella: aprilo sul sito ufficiale."
# A student id after the word "matricola", or a token in one of the two forms of the ids of the
# university: one or two capital letters followed by six or more digits ("O46001234"), or ten
# digits starting with 1000 ("1000092057"). Phone numbers and other codes are kept.
ID_AFTER_THE_WORD = re.compile(r"\bmatricol\w*\W{0,3}[A-Z]{0,2}\d{5,}", re.IGNORECASE)
NAME_LIST_NOTICE = "Questo avviso contiene un elenco di nomi: aprilo sul sito ufficiale."
# A line made only of a name: two to five words, each starting with a capital letter, such as
# "Rossi Maria" or "D'Amico Gian-Luca". A line with a digit or other punctuation is not a name.
# The apostrophe is also written as U+2019.
NAME_LINE = re.compile(r"[A-ZÀ-Ý][\w'\u2019-]*(?: [A-ZÀ-Ý][\w'\u2019-]*){1,4}")
# More names in a row than this are a list of people.
MOST_NAMES_IN_A_ROW = 3
# A <br> ends a line: it is read as the end of a paragraph, so the words on its two sides stay
# apart. The character is whitespace for `str.split`, so it is split on before spaces are joined.
LINE_BREAK = "\u2028"
ID_TOKEN = re.compile(r"\b(?:[A-Z]{1,2}\d{6,}|1000\d{6})\b")
# Links that lead nowhere outside the page.
NOT_A_LINK = ("#", "javascript:")


def read_body(body: Tag, page_url: str) -> tuple[tuple[str, ...], tuple[NewsLink, ...]]:
    """Return the paragraphs and the links of the body of a notice found at `page_url`."""
    for line_break in body.find_all("br"):
        line_break.replace_with(LINE_BREAK)
    paragraphs = hide_name_lists(tuple(_kept_paragraphs(_paragraphs(body))))
    return paragraphs, tuple(_links(body, page_url))


def without_student_ids_in_titles(notices: list[CollectedNotice]) -> list[CollectedNotice]:
    """Leave out the notices whose title holds a student id: a title cannot lose a part."""
    return [notice for notice in notices if not contains_student_id(notice.title)]


def hide_name_lists(paragraphs: tuple[str, ...]) -> tuple[str, ...]:
    """Replace every run of more than three names in a row with `NAME_LIST_NOTICE`, once."""
    kept: list[str] = []
    run: list[str] = []

    def end_run() -> None:
        if len(run) <= MOST_NAMES_IN_A_ROW:
            kept.extend(run)
        elif NAME_LIST_NOTICE not in kept:
            kept.append(NAME_LIST_NOTICE)
        run.clear()

    for paragraph in paragraphs:
        if NAME_LINE.fullmatch(paragraph) and not any(char.isdigit() for char in paragraph):
            run.append(paragraph)
        else:
            end_run()
            kept.append(paragraph)
    end_run()
    return tuple(kept)


def contains_student_id(text: str) -> bool:
    """Whether a text holds something that looks like a student id."""
    return ID_AFTER_THE_WORD.search(text) is not None or ID_TOKEN.search(text) is not None


def _kept_paragraphs(paragraphs: list[str]) -> list[str]:
    """The paragraphs with no student id, with the table notice only once."""
    kept: list[str] = []
    for paragraph in paragraphs:
        if contains_student_id(paragraph):
            continue
        if paragraph == TABLE_NOTICE and TABLE_NOTICE in kept:
            continue
        kept.append(paragraph)
    return kept


def _paragraphs(container: Tag) -> list[str]:
    """Read the paragraphs of a tag, keeping the text that lies between its blocks."""
    paragraphs: list[str] = []
    loose_text: list[str] = []

    def end_loose_text() -> None:
        paragraphs.extend(_lines("".join(loose_text)))
        loose_text.clear()

    for child in container.children:
        if isinstance(child, Comment):
            continue
        if isinstance(child, NavigableString):
            loose_text.append(str(child))
        elif isinstance(child, Tag) and child.name not in SKIPPED_TAGS:
            if child.name == "table":
                end_loose_text()
                paragraphs.append(TABLE_NOTICE)
            elif child.name in BLOCK_TAGS:
                end_loose_text()
                paragraphs.extend(_block(child))
            else:
                loose_text.append(child.get_text())
    end_loose_text()
    return paragraphs


def _block(block: Tag) -> list[str]:
    """A block with blocks or tables inside is read inside, any other one is one paragraph."""
    if block.find(lambda tag: tag.name in BLOCK_TAGS or tag.name == "table") is not None:
        return _paragraphs(block)
    return _lines(block.get_text())


def _lines(text: str) -> list[str]:
    """The lines of a text, split at its line breaks, each with single spaces."""
    lines = (" ".join(line.split()) for line in text.split(LINE_BREAK))
    return [line for line in lines if line]


def _links(body: Tag, page_url: str) -> list[NewsLink]:
    """Every link of the body once, in its order, with its address made absolute.

    A link whose text or address holds a student id is left out.
    """
    links: list[NewsLink] = []
    seen: set[str] = set()
    for anchor in body.find_all("a", href=True):
        href = str(anchor["href"]).strip()
        if not href or href.startswith(NOT_A_LINK):
            continue
        url = urljoin(page_url, href)
        text = text_of(anchor) or url
        if url in seen or contains_student_id(text) or contains_student_id(url):
            continue
        seen.add(url)
        links.append(NewsLink(text=text, url=url))
    return links
