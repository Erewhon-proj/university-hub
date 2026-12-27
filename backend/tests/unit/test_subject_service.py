"""Tests of the subject service, with a fake source and a clock moved by hand."""

from concurrent.futures import ThreadPoolExecutor
from contextlib import suppress
from datetime import UTC, datetime, timedelta
from threading import Barrier, BrokenBarrierError

import pytest

from hub_backend.core.errors import SourceError
from hub_backend.models.subjects import CourseSubjects, Semester, Subject
from hub_backend.services.subjects import SubjectService

COURSE_ID = "maths"
OTHER_COURSE_ID = "physics"
START = datetime(2026, 10, 1, 8, 0, tzinfo=UTC)


class FakeClock:
    """Moment that changes only when a test asks for it."""

    def __init__(self) -> None:
        self.now = START

    def __call__(self) -> datetime:
        return self.now

    def advance(self, interval: timedelta) -> None:
        self.now += interval


class FakeCollector:
    """Source that records its calls and fails for the courses in `broken_courses`."""

    def __init__(self) -> None:
        self.calls: list[str] = []
        self.broken_courses: set[str] = set()

    def collect(self, course_id: str) -> CourseSubjects:
        self.calls.append(course_id)
        if course_id in self.broken_courses:
            raise SourceError("the site is down")
        subject = Subject(code="101", name="ALGEBRA", credits=6, years=[1], semester=Semester.FIRST)
        return CourseSubjects(academic_year="2026/2027", subjects=[subject])


class SlowCollector(FakeCollector):
    """Source that takes long enough for a second download to start, if nothing prevents it."""

    def __init__(self) -> None:
        super().__init__()
        self._second_download = Barrier(2)

    def collect(self, course_id: str) -> CourseSubjects:
        subjects = super().collect(course_id)
        with suppress(BrokenBarrierError):
            self._second_download.wait(timeout=0.1)
        return subjects


@pytest.fixture
def clock() -> FakeClock:
    """Clock shared by the test and the service."""
    return FakeClock()


@pytest.fixture
def collector() -> FakeCollector:
    """Source that works until a test breaks it."""
    return FakeCollector()


@pytest.fixture
def service(collector: FakeCollector, clock: FakeClock) -> SubjectService:
    """Service of two courses, with nothing in memory."""
    return SubjectService(collector, [COURSE_ID, OTHER_COURSE_ID], clock)


def test_find_returns_the_subjects_with_the_moment_they_were_collected(
    service: SubjectService,
) -> None:
    # arrange
    expected_codes = ["101"]

    # act
    catalogue = service.find(COURSE_ID)

    # assert
    assert catalogue is not None
    assert [subject.code for subject in catalogue.subjects] == expected_codes
    assert catalogue.academic_year == "2026/2027"
    assert catalogue.collected_at == START


def test_find_with_an_unknown_course_returns_none_without_asking_the_source(
    service: SubjectService, collector: FakeCollector
) -> None:
    # arrange
    unknown_course = "history"

    # act
    catalogue = service.find(unknown_course)

    # assert
    assert catalogue is None
    assert collector.calls == []


@pytest.mark.parametrize(
    ("time_between", "expected_downloads"),
    [
        pytest.param(timedelta(0), 1, id="immediately_after"),
        pytest.param(timedelta(hours=23, minutes=59), 1, id="within_a_day"),
        pytest.param(timedelta(days=1), 2, id="after_a_day"),
    ],
)
def test_find_asks_the_source_again_only_after_a_day(
    service: SubjectService,
    collector: FakeCollector,
    clock: FakeClock,
    time_between: timedelta,
    expected_downloads: int,
) -> None:
    # arrange
    service.find(COURSE_ID)
    clock.advance(time_between)

    # act
    service.find(COURSE_ID)

    # assert
    assert collector.calls == [COURSE_ID] * expected_downloads


def test_simultaneous_requests_make_one_download(clock: FakeClock) -> None:
    # arrange
    collector = SlowCollector()
    service = SubjectService(collector, [COURSE_ID], clock)
    request_count = 8
    start_together = Barrier(request_count)

    def request() -> bool:
        start_together.wait(timeout=5)
        return service.find(COURSE_ID) is not None

    # act
    with ThreadPoolExecutor(max_workers=request_count) as threads:
        answers = [threads.submit(request) for _ in range(request_count)]

    # assert
    assert all(answer.result() for answer in answers)
    assert collector.calls == [COURSE_ID]


def test_failure_with_an_earlier_copy_returns_it_with_its_original_moment(
    service: SubjectService, collector: FakeCollector, clock: FakeClock
) -> None:
    # arrange
    earlier = service.find(COURSE_ID)
    clock.advance(timedelta(days=2))
    collector.broken_courses.add(COURSE_ID)

    # act
    catalogue = service.find(COURSE_ID)

    # assert
    assert catalogue is not None
    assert catalogue == earlier
    assert catalogue.collected_at == START
    assert len(collector.calls) == 2


def test_failure_without_a_copy_raises_source_error(
    service: SubjectService, collector: FakeCollector
) -> None:
    # arrange
    collector.broken_courses.add(COURSE_ID)

    # act
    with pytest.raises(SourceError) as raised:
        service.find(COURSE_ID)

    # assert
    assert COURSE_ID in str(raised.value)


def test_source_is_left_alone_for_a_minute_after_a_failure(
    service: SubjectService, collector: FakeCollector, clock: FakeClock
) -> None:
    # arrange
    collector.broken_courses.add(COURSE_ID)
    with pytest.raises(SourceError):
        service.find(COURSE_ID)
    collector.broken_courses.clear()
    clock.advance(timedelta(seconds=59))

    # act
    with pytest.raises(SourceError):
        service.find(COURSE_ID)

    # assert
    assert collector.calls == [COURSE_ID]


def test_earlier_copy_is_served_without_asking_the_source_after_a_failure(
    service: SubjectService, collector: FakeCollector, clock: FakeClock
) -> None:
    # arrange
    earlier = service.find(COURSE_ID)
    clock.advance(timedelta(days=2))
    collector.broken_courses.add(COURSE_ID)
    service.find(COURSE_ID)
    clock.advance(timedelta(seconds=59))

    # act
    catalogue = service.find(COURSE_ID)

    # assert
    assert catalogue == earlier
    assert collector.calls == [COURSE_ID, COURSE_ID]


def test_source_is_asked_again_a_minute_after_a_failure(
    service: SubjectService, collector: FakeCollector, clock: FakeClock
) -> None:
    # arrange
    collector.broken_courses.add(COURSE_ID)
    with pytest.raises(SourceError):
        service.find(COURSE_ID)
    collector.broken_courses.clear()
    clock.advance(timedelta(minutes=1))

    # act
    catalogue = service.find(COURSE_ID)

    # assert
    assert catalogue is not None
    assert collector.calls == [COURSE_ID, COURSE_ID]


def test_failure_of_a_course_does_not_touch_another(
    service: SubjectService, collector: FakeCollector
) -> None:
    # arrange
    collector.broken_courses.add(COURSE_ID)
    with pytest.raises(SourceError):
        service.find(COURSE_ID)

    # act
    catalogue = service.find(OTHER_COURSE_ID)

    # assert
    assert catalogue is not None
    assert collector.calls == [COURSE_ID, OTHER_COURSE_ID]
