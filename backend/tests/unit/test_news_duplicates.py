"""Tests of the search for the same notice published by more than one source."""

from datetime import UTC, datetime, timedelta

import pytest

from hub_backend.services.news_duplicates import (
    DedupCandidate,
    find_duplicates,
    normalize,
    similarity,
)

DAY = datetime(2026, 12, 10, 9, 0, tzinfo=UTC)
TITLE = "Esami pausa invernale"
TEXT = (
    "In allegato le date per gli esami della pausa invernale. Come già detto in consiglio, i "
    "giorni a disposizione sono tre: 17, 18 e 22 dicembre 2026. Le date saranno inserite sul "
    "portale prima possibile."
)
REWORDED = TEXT.replace("Come già detto in consiglio", "Come detto nel consiglio")
LONGER = f"{TEXT} Gli studenti fuori corso possono sostenere anche gli esami del primo semestre."


def candidate(
    url: str,
    source_key: str,
    rank: int = 2,
    days_later: int = 0,
    text: str = TEXT,
    department: str | None = "dmi",
    author: str | None = None,
) -> DedupCandidate:
    """A notice of a source, published some days after `DAY`."""
    return DedupCandidate(
        url=url,
        source_key=source_key,
        department=department,
        rank=rank,
        published_at=DAY + timedelta(days=days_later),
        title=TITLE,
        text=text,
        author=author,
    )


@pytest.mark.parametrize(
    ("candidates", "duplicates"),
    [
        pytest.param(
            [candidate("a", "dmi/l-31/avvisi"), candidate("b", "dmi/lm-18/avvisi", text=REWORDED)],
            {"b": "a"},
            id="reworded_slightly_is_the_same",
        ),
        pytest.param(
            [candidate("a", "dmi/l-31/avvisi"), candidate("b", "dmi/lm-18/avvisi", text=LONGER)],
            {},
            id="adding_news_keeps_both",
        ),
        pytest.param(
            [candidate("a", "dmi/l-31/avvisi"), candidate("b", "dmi/lm-18/avvisi", days_later=8)],
            {},
            id="more_than_a_week_apart_keeps_both",
        ),
        pytest.param(
            [candidate("a", "dmi/l-31/avvisi"), candidate("b", "dmi/l-31/avvisi", days_later=1)],
            {},
            id="same_source_keeps_both",
        ),
        pytest.param(
            [
                candidate("dmi", "dmi/feed", rank=1),
                candidate("unict", "unict", rank=0, days_later=1, text=REWORDED, department=None),
            ],
            {"dmi": "unict"},
            id="university_kept_before_department",
        ),
        pytest.param(
            [
                candidate("dmi", "dmi/feed", rank=1),
                candidate("dieei", "dieei/feed", rank=1, text=REWORDED, department="dieei"),
            ],
            {},
            id="two_departments_keep_both",
        ),
        pytest.param(
            [
                candidate("dmi", "dmi/feed", rank=1),
                candidate("unict", "unict", rank=0, days_later=1, department=None),
                candidate("dieei", "dieei/feed", rank=1, text=REWORDED, department="dieei"),
            ],
            {"dmi": "unict", "dieei": "unict"},
            id="university_joins_two_departments",
        ),
        pytest.param(
            [
                candidate("late", "dmi/lm-18/avvisi", days_later=2),
                candidate("early", "dmi/l-31/avvisi", text=REWORDED),
            ],
            {"late": "early"},
            id="earliest_kept_among_courses",
        ),
        pytest.param(
            [
                candidate("b", "dmi/lm-18/avvisi"),
                candidate("a", "dmi/l-31/avvisi", text=REWORDED),
            ],
            {"b": "a"},
            id="smallest_address_kept_on_the_same_day",
        ),
        pytest.param(
            [
                candidate("a", "dmi/l-31/avvisi"),
                candidate("b", "dmi/lm-18/avvisi", days_later=6, text=REWORDED),
                candidate("c", "dmi/l-35/avvisi", days_later=12),
            ],
            {"b": "a", "c": "a"},
            id="group_joined_through_each_other",
        ),
        pytest.param(
            [
                candidate("a", "dmi/l-31/avvisi-docente", text="", author="Teacher 1"),
                candidate("b", "dmi/l-35/avvisi-docente", text="", author="Teacher 1"),
            ],
            {"b": "a"},
            id="same_teacher_in_two_courses_is_the_same",
        ),
        pytest.param(
            [
                candidate("a", "dmi/l-31/avvisi-docente", text="", author="Teacher 1"),
                candidate(
                    "b", "dmi/l-35/avvisi-docente", days_later=2, text="", author="Teacher 2"
                ),
            ],
            {},
            id="two_teachers_keep_both",
        ),
        pytest.param(
            [
                candidate("a", "dmi/l-31/avvisi-docente", author="Teacher 1"),
                candidate("b", "dmi/l-31/avvisi"),
            ],
            {},
            id="teacher_and_course_keep_both",
        ),
        pytest.param(
            [
                candidate("a", "dmi/l-31/avvisi", text=""),
                candidate("b", "dmi/l-35/avvisi", text=""),
            ],
            {},
            id="no_text_without_a_teacher_keeps_both",
        ),
    ],
)
def test_duplicates_point_to_the_kept_notice(
    candidates: list[DedupCandidate], duplicates: dict[str, str]
) -> None:
    # arrange
    # act
    found = find_duplicates(candidates)

    # assert
    assert found == duplicates


@pytest.mark.parametrize(
    ("first", "second", "alike"),
    [
        pytest.param(TEXT, REWORDED, True, id="reworded"),
        pytest.param(TEXT, LONGER, False, id="longer"),
        pytest.param(TEXT.upper(), TEXT.replace("à", "a"), True, id="case_and_accents"),
    ],
)
def test_similarity_reaches_the_threshold_only_for_the_same_notice(
    first: str, second: str, alike: bool
) -> None:
    # arrange
    # act
    ratio = similarity(normalize(first), normalize(second))

    # assert
    assert (ratio >= 0.90) is alike


def test_normalize_keeps_only_the_words() -> None:
    # arrange
    # act
    words = normalize("  Più  INFO: «qui»!\nGrazie. ")

    # assert
    assert words == "piu info qui grazie"
