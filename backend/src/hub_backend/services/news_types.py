"""The type of a news item, from the page it comes from and then from its title.

The sites publish no categories. Some pages hold one type only, such as the events; on every
other page the first keyword found in the title decides, and a title with none gets the default
type of its page.
"""

import re
import unicodedata

from hub_backend.models.news import NewsType, PageKind

TYPE_OF_PAGE = {
    PageKind.EVENTS: NewsType.EVENTS,
    PageKind.INTERNSHIPS: NewsType.INTERNSHIPS,
}
# A teacher writes about the lessons and the exams of the subject.
DEFAULT_TYPE_OF_PAGE = {PageKind.TEACHER_NOTICES: NewsType.TEACHING}

# Starts of words, without accents and in lowercase, tried in this order: the first type with a
# keyword in the title wins. "Esiti delle borse" is about exams before calls, for example.
TYPE_KEYWORDS: tuple[tuple[NewsType, tuple[str, ...]], ...] = (
    (
        NewsType.EXAMS,
        ("appell", "esam", "esit", "risultat", "prova in itinere", "ofa", "prenotazion"),
    ),
    (
        NewsType.CALLS,
        (
            "band",
            "bors",
            "premi",
            "concors",
            "selezion",
            "graduatori",
            "contribut",
            "erasmus",
            "mobilit",
        ),
    ),
    (
        NewsType.TEACHING,
        ("lezion", "orari", "aula", "didattic", "tutorat", "ricevimento"),
    ),
    (NewsType.GRADUATION, ("sessione di laurea", "laure", "tesi", "proclamazion")),
    (NewsType.EVENTS, ("seminari", "convegn", "workshop", "event", "incontr", "hackathon")),
    (NewsType.INTERNSHIPS, ("tirocin", "stage", "internship", "programma estivo")),
)
# The name of a degree course says nothing about graduations.
COURSE_NAME = re.compile(r"\bcors[oi] di laurea\b")
KEYWORD_PATTERNS = tuple(
    (news_type, re.compile("|".join(rf"\b{re.escape(keyword)}" for keyword in keywords)))
    for news_type, keywords in TYPE_KEYWORDS
)


def classify(title: str, kind: PageKind) -> NewsType:
    """Return the type of a news item with this title, found on a page of this kind."""
    if kind in TYPE_OF_PAGE:
        return TYPE_OF_PAGE[kind]
    words = COURSE_NAME.sub(" ", _normalized(title))
    for news_type, pattern in KEYWORD_PATTERNS:
        if pattern.search(words):
            return news_type
    return DEFAULT_TYPE_OF_PAGE.get(kind, NewsType.OTHER)


def _normalized(title: str) -> str:
    """The title in lowercase, without accents, with single spaces."""
    decomposed = unicodedata.normalize("NFKD", title.casefold())
    letters = "".join(char for char in decomposed if not unicodedata.combining(char))
    return " ".join(letters.split())
