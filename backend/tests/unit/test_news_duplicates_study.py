"""The same notice published by two courses of one department is shown once."""

from datetime import UTC, datetime

from hub_backend.services.news_duplicates import DedupCandidate, find_duplicates

DAY = datetime(2026, 12, 10, 9, 0, tzinfo=UTC)
TITLE = "Chiusura del dipartimento"
TEXT = "In data 20/12/2026 il dipartimento resterà chiuso"


def test_same_notice_of_two_courses_is_kept_once() -> None:
    # arrange
    first = DedupCandidate(
        url="a",
        source_key="dmi/l-31/avvisi",
        department="dmi",
        rank=2,
        published_at=DAY,
        title=TITLE,
        text=TEXT,
        author=None,
    )
    second = DedupCandidate(
        url="b",
        source_key="dmi/lm-18/avvisi",
        department="dmi",
        rank=2,
        published_at=DAY,
        title=TITLE,
        text=TEXT,
        author=None,
    )

    # act
    duplicates = find_duplicates([first, second])

    # assert
    assert duplicates == {"b": "a"}
