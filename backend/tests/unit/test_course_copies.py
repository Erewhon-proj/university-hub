"""Tests of the copies of the courses, with a fake source, a repository in memory and a clock moved
by hand. The data are plain texts: the rules are the same for the subjects and the exam dates."""

import logging
from datetime import UTC, datetime, timedelta

import pytest

from hub_backend.core.errors import NotCollectedError, SourceError
from hub_backend.services.course_copies import CourseCopies, CourseCopy

COURSE_ID = "maths"
OTHER_COURSE_ID = "physics"
START = datetime(2026, 10, 1, 8, 0, tzinfo=UTC)
LIFETIME = timedelta(days=1)


class FakeClock:
    """Moment that changes only when a test asks for it."""

    def __init__(self) -> None:
        self.now = START

    def __call__(self) -> datetime:
        return self.now

    def advance(self, interval: timedelta) -> None:
        self.now += interval


class FakeSource:
    """Source that records its calls, and fails for the courses in `errors`."""

    def __init__(self) -> None:
        self.calls: list[str] = []
        self.errors: dict[str, Exception] = {}

    def collect(self, course_id: str) -> str:
        self.calls.append(course_id)
        if course_id in self.errors:
            raise self.errors[course_id]
        return f"answer {len(self.calls)}"


class FakeRepository:
    """Repository that keeps the copies in a dictionary."""

    def __init__(self) -> None:
        self.copies: dict[str, CourseCopy[str]] = {}

    def load(self, course_id: str) -> CourseCopy[str] | None:
        return self.copies.get(course_id)

    def save(self, course_id: str, copy: CourseCopy[str]) -> None:
        self.copies[course_id] = copy


@pytest.fixture
def clock() -> FakeClock:
    """Clock shared by the test and the copies."""
    return FakeClock()


@pytest.fixture
def source() -> FakeSource:
    """Source that works until a test breaks it."""
    return FakeSource()


@pytest.fixture
def copies(source: FakeSource, clock: FakeClock) -> CourseCopies[str]:
    """Copies of two courses, with nothing collected yet."""
    return CourseCopies(
        "subjects",
        source.collect,
        FakeRepository(),
        [COURSE_ID, OTHER_COURSE_ID],
        LIFETIME,
        clock,
    )


def test_refresh_reads_every_course_in_order_and_keeps_its_moment(
    copies: CourseCopies[str], source: FakeSource
) -> None:
    # arrange
    # act
    copies.refresh()

    # assert
    assert source.calls == [COURSE_ID, OTHER_COURSE_ID]
    assert copies.find(COURSE_ID) == CourseCopy("answer 1", START)
    assert copies.find(OTHER_COURSE_ID) == CourseCopy("answer 2", START)


@pytest.mark.parametrize(
    ("time_between", "expected_downloads"),
    [
        pytest.param(timedelta(0), 1, id="immediately_after"),
        pytest.param(timedelta(hours=23, minutes=59), 1, id="within_a_day"),
        pytest.param(timedelta(days=1), 2, id="after_a_day"),
        pytest.param(timedelta(hours=-1), 2, id="clock_moved_back"),
    ],
)
def test_refresh_reads_a_course_again_only_after_its_lifetime(
    copies: CourseCopies[str],
    source: FakeSource,
    clock: FakeClock,
    time_between: timedelta,
    expected_downloads: int,
) -> None:
    # arrange
    copies.refresh()
    clock.advance(time_between)

    # act
    copies.refresh()

    # assert
    assert source.calls.count(COURSE_ID) == expected_downloads


def test_failure_with_an_earlier_copy_returns_it_with_its_original_moment(
    copies: CourseCopies[str], source: FakeSource, clock: FakeClock
) -> None:
    # arrange
    copies.refresh()
    clock.advance(timedelta(days=2))
    source.errors[COURSE_ID] = SourceError("the site is down")

    # act
    copies.refresh()

    # assert
    assert source.calls.count(COURSE_ID) == 2
    assert copies.find(COURSE_ID) == CourseCopy("answer 1", START)


@pytest.mark.parametrize(
    ("error", "level"),
    [
        pytest.param(SourceError("the site is down"), logging.WARNING, id="site_down"),
        pytest.param(ValueError("a mistake in the code"), logging.ERROR, id="unexpected_error"),
    ],
)
def test_failure_of_a_course_is_logged_and_does_not_stop_the_next_one(
    copies: CourseCopies[str],
    source: FakeSource,
    caplog: pytest.LogCaptureFixture,
    error: Exception,
    level: int,
) -> None:
    # arrange
    source.errors[COURSE_ID] = error

    # act
    copies.refresh()

    # assert
    assert copies.find(OTHER_COURSE_ID) is not None
    assert [(record.levelno, COURSE_ID in record.getMessage()) for record in caplog.records] == [
        (level, True)
    ]


def test_next_refresh_tries_again_only_the_course_that_failed(
    copies: CourseCopies[str], source: FakeSource, clock: FakeClock
) -> None:
    # arrange
    source.errors[COURSE_ID] = SourceError("the site is down")
    copies.refresh()
    source.errors.clear()
    source.calls.clear()
    clock.advance(timedelta(hours=1))

    # act
    copies.refresh()

    # assert
    assert source.calls == [COURSE_ID]
    assert copies.find(COURSE_ID) == CourseCopy("answer 1", START + timedelta(hours=1))


def test_find_before_the_first_collection_raises_without_asking_the_source(
    copies: CourseCopies[str], source: FakeSource
) -> None:
    # arrange
    # act
    with pytest.raises(NotCollectedError, match=f"no subjects stored for '{COURSE_ID}'"):
        copies.find(COURSE_ID)

    # assert
    assert source.calls == []


def test_find_with_an_unknown_course_returns_none(copies: CourseCopies[str]) -> None:
    # arrange
    copies.refresh()

    # act
    copy = copies.find("history")

    # assert
    assert copy is None
