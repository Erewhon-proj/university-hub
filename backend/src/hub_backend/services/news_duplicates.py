"""Notices published by more than one source, such as a university news item that a department
republishes, are shown once.

Two notices are the same when they come from different sources of the same department (or one of
them comes from the university), are published within a week of each other and their title and
text are at least 90 % alike. Notices of two departments are never joined: the students of one
department would lose a notice kept for the other. A notice that says more than another
is less alike, so both are kept: the second one may add something new.

Titles such as "Esiti prova scritta" repeat, so a title alone does not tell a notice. Notices
signed by two different teachers are never joined, and a notice with no text of its own is
joined only with one of the same teacher, who publishes the same notice on the page of each
of their courses.
"""

import re
import unicodedata
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta
from difflib import SequenceMatcher

SIMILARITY_THRESHOLD = 0.90
SAME_NOTICE_WINDOW = timedelta(days=7)
PUNCTUATION = re.compile(r"[^\w\s]")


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
    # The teacher who signed the notice, or None.
    author: str | None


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
            if _may_be_the_same(candidate, other) and _alike(words[first], words[second]):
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


def _may_be_the_same(first: DedupCandidate, second: DedupCandidate) -> bool:
    """Notices of the same source or of two teachers are always different, a notice with no text
    is compared only with those of its teacher, and departments are kept apart."""
    if first.source_key == second.source_key or first.author != second.author:
        return False
    if first.author is None and not (first.text and second.text):
        return False
    return (
        first.department is None
        or second.department is None
        or first.department == second.department
    )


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
