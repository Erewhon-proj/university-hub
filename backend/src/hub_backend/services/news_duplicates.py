"""Notices published by more than one source, such as a university news item that a department
republishes, are shown once.

Two notices are the same when they come from different sources of the same department (or one of
them comes from the university), are published within a week of each other and their title and
text are at least 90 % alike. Notices of two departments are never joined: the students of one
department would lose a notice kept for the other. A notice that says more than another
is less alike, so both are kept: the second one may add something new.

Titles such as "Esiti prova scritta" or "Risultati Analisi 1" and "Risultati Analisi 2" repeat or
differ by one character, so a title alone does not tell a notice. A notice with no text of its own,
such as a teacher notice, is joined only with one at the same page: a department site lists the
same teacher notice in each course at one address, which only names the course in its
`COURSE_PARAMETER`.
"""

import re
import unicodedata
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta
from difflib import SequenceMatcher
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

SIMILARITY_THRESHOLD = 0.90
SAME_NOTICE_WINDOW = timedelta(days=7)
PUNCTUATION = re.compile(r"[^\w\s]")
# The query parameter of a department site that names the course a notice is listed in.
COURSE_PARAMETER = "cdl"


@dataclass(frozen=True)
class DedupCandidate:
    """What the search for duplicates needs to know of a stored notice."""

    url: str
    source_key: str
    # Null for the university.
    department: str | None
    # 0 for the university, 1 for a page of a whole department, 2 for a page of a course: the
    # most general notice of a group is kept.
    rank: int
    published_at: datetime
    title: str
    # Empty when the notice keeps no text of its own, as a teacher notice does.
    text: str


def find_duplicates(candidates: Sequence[DedupCandidate]) -> dict[str, str]:
    """Map the address of every duplicate to the address of the notice kept in its place.

    Duplicates are grouped through each other: if A is like B and B is like C, one of the three
    is kept. The kept one has the lowest rank, then the earliest date, then the smallest address.
    """
    ordered = sorted(candidates, key=lambda candidate: candidate.published_at)
    words = [normalize(f"{candidate.title} {candidate.text}") for candidate in ordered]
    groups = _Groups(len(ordered))
    for first, candidate in enumerate(ordered):
        for second in range(first + 1, len(ordered)):
            other = ordered[second]
            if other.published_at - candidate.published_at > SAME_NOTICE_WINDOW:
                break
            if _may_be_the_same(candidate, other) and _same_notice(
                candidate, other, words[first], words[second]
            ):
                groups.join(first, second)

    duplicates: dict[str, str] = {}
    for members in groups.with_more_than_one():
        kept, *others = sorted(
            (ordered[member] for member in members),
            key=lambda candidate: (candidate.rank, candidate.published_at, candidate.url),
        )
        duplicates.update((other.url, kept.url) for other in others)
    return duplicates


def normalize(text: str) -> str:
    """The words of a text in lowercase, without accents and punctuation, with single spaces."""
    decomposed = unicodedata.normalize("NFKD", text.casefold())
    letters = "".join(char for char in decomposed if not unicodedata.combining(char))
    return " ".join(PUNCTUATION.sub(" ", letters).split())


def similarity(first: str, second: str) -> float:
    """How alike two normalized texts are, from 0 to 1."""
    return SequenceMatcher(None, first, second, autojunk=False).ratio()


def notice_page(url: str) -> str:
    """The address of a notice without the course it is listed in."""
    parts = urlsplit(url)
    query = [(key, value) for key, value in parse_qsl(parts.query) if key != COURSE_PARAMETER]
    return urlunsplit(parts._replace(query=urlencode(query)))


def _may_be_the_same(first: DedupCandidate, second: DedupCandidate) -> bool:
    """Notices of the same source are always different; departments are kept apart."""
    if first.source_key == second.source_key:
        return False
    return (
        first.department is None
        or second.department is None
        or first.department == second.department
    )


def _same_notice(first: DedupCandidate, second: DedupCandidate, words: str, others: str) -> bool:
    """Notices with a text are compared by their words, the others by their page."""
    if first.text and second.text:
        return _alike(words, others)
    return notice_page(first.url) == notice_page(second.url)


def _alike(first: str, second: str) -> bool:
    # The quick bounds are never below the ratio, so they skip the slow comparison safely.
    matcher = SequenceMatcher(None, first, second, autojunk=False)
    return (
        matcher.real_quick_ratio() >= SIMILARITY_THRESHOLD
        and matcher.quick_ratio() >= SIMILARITY_THRESHOLD
        and matcher.ratio() >= SIMILARITY_THRESHOLD
    )


class _Groups:
    """Groups of positions joined two at a time (union-find)."""

    def __init__(self, size: int) -> None:
        self._parent = list(range(size))

    def join(self, first: int, second: int) -> None:
        self._parent[self._root(second)] = self._root(first)

    def with_more_than_one(self) -> list[list[int]]:
        groups: dict[int, list[int]] = {}
        for position in range(len(self._parent)):
            groups.setdefault(self._root(position), []).append(position)
        return [members for members in groups.values() if len(members) > 1]

    def _root(self, position: int) -> int:
        while self._parent[position] != position:
            self._parent[position] = self._parent[self._parent[position]]
            position = self._parent[position]
        return position
