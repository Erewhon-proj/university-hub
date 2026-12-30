"""The text of a notice of a site, as plain paragraphs and absolute links.

The app shows the text with its own style, so no HTML of the site reaches it. Images are left out.

Teacher notices publish results in tables, by student id. No table is kept: the first one becomes
`TABLE_NOTICE`, which sends the reader to the official page. A paragraph or a link with a student
id is dropped as well, and so is a notice with one in its title, so that no id is stored. Some
notices, such as those of exam shifts or results, list students by name, in any format: the
short lines that name people become `NAME_LIST_NOTICE` when they name more than three people,
whatever the notice is about. A line names a student with a common first name or a surname and an
initial, unless a staff title such as "Prof." comes just before.
"""

import re
from urllib.parse import urljoin

from bs4 import Tag
from bs4.element import Comment, NavigableString

from hub_backend.collectors.dmi_site import text_of
from hub_backend.collectors.first_names import FIRST_NAMES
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
# A word, without the apostrophes and hyphens around it: "D'Amico" holds "D" and "Amico".
WORD = re.compile(r"[^\W\d_]+")
# A line of a list of people is short: a name, perhaps with a mark, an outcome, a time or the
# title of a thesis. A longer paragraph that names someone is ordinary text.
MOST_WORDS_IN_A_LINE_OF_A_LIST = 15
# More people than this, named in the short lines of one notice, are a list of people, even when
# headings such as "Turno 1" stand between them. So is one paragraph naming more people than this.
MOST_PEOPLE_NAMED = 3
# A name right after one of these words, such as "Prof. Mario Rossi" or "Dott.ssa Anna Verdi", is
# of a member of the staff, a public role, and does not count. "Dott.ssa" is read as two words.
STAFF_TITLES = frozenset(
    {"prof", "ssa", "dott", "dr", "ing", "avv", "relatore", "relatrice", "correlatore"}
)
WORDS_BEFORE_A_NAME = 2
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
    """Replace the lines that name people with `NAME_LIST_NOTICE`, once, when they are a list.

    The short lines that name people are a list when they name more than three people in all, as
    four lines of "Rossi Maria 28" do, and so is one paragraph naming more than three people, as
    "Rossi Maria, Bianchi Luca, Verdi Anna, Neri Paolo" does.
    """
    people = [_people_in(paragraph) for paragraph in paragraphs]
    short_lines = {
        index
        for index, paragraph in enumerate(paragraphs)
        if people[index] > 0 and len(WORD.findall(paragraph)) <= MOST_WORDS_IN_A_LINE_OF_A_LIST
    }
    hidden = {index for index, named in enumerate(people) if named > MOST_PEOPLE_NAMED}
    if sum(people[index] for index in short_lines) > MOST_PEOPLE_NAMED:
        hidden |= short_lines

    kept: list[str] = []
    for index, paragraph in enumerate(paragraphs):
        if index not in hidden:
            kept.append(paragraph)
        elif NAME_LIST_NOTICE not in kept:
            kept.append(NAME_LIST_NOTICE)
    return tuple(kept)


def _people_in(paragraph: str) -> int:
    """How many students a paragraph names: by a first name written with a capital letter, or by
    a surname and an initial, as "Rossi M." does, unless a staff title comes just before."""
    words = list(WORD.finditer(paragraph))
    named = 0
    for index, word in enumerate(words):
        is_a_name = _is_a_first_name(word[0]) or _is_a_surname_before_an_initial(
            paragraph, words, index
        )
        before = words[max(0, index - WORDS_BEFORE_A_NAME) : index]
        if is_a_name and not any(other[0].casefold() in STAFF_TITLES for other in before):
            named += 1
    return named


def _is_a_first_name(word: str) -> bool:
    """Whether a word is a first name written with a capital letter."""
    return word[0].isupper() and word.casefold() in FIRST_NAMES


def _is_a_surname_before_an_initial(paragraph: str, words: list[re.Match[str]], index: int) -> bool:
    """Whether a word with a capital letter is followed by an initial, as "Rossi" in "Rossi M."."""
    if index + 1 >= len(words):
        return False
    word, following = words[index], words[index + 1]
    return (
        len(word[0]) > 1
        and word[0][0].isupper()
        and len(following[0]) == 1
        and following[0].isupper()
        and paragraph[word.end() : following.start()].isspace()
        and paragraph[following.end() : following.end() + 1] == "."
    )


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
