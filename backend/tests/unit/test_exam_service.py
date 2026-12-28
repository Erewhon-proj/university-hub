"""Tests of the exam service, with a fake source and a clock moved by hand.

The rules of the copy in memory are tested with the subjects, which use the same code.
"""

from datetime import UTC, date, datetime, time, timedelta

import pytest

from hub_backend.core.errors import SourceError
from hub_backend.models.exams import CourseExams, ExamCalendar, ExamDate, ExamSession, SubjectExams
from hub_backend.services.exams import ExamService

COURSE_ID = "maths"
START = datetime(2027, 1, 10, 8, 0, tzinfo=UTC)
EXAM_DATE = ExamDate(
    day=date(2027, 2, 1),
    start_time=time(9),
    place=None,
    session=ExamSession.FIRST,
    teacher="M. Rossi",
)
EXAMS = CourseExams(
    academic_year="2026/2027",
    subjects=[SubjectExams(code="101", name="ALGEBRA", years=[1], dates=[EXAM_DATE])],
)


class FakeSource:
    """Collector and clock of the service: it works until a test breaks it."""

    def __init__(self) -> None:
        self.now = START
        self.is_broken = False

    def collect(self, course_id: str) -> CourseExams:
        if self.is_broken:
            raise SourceError(f"no page for {course_id}")
        return EXAMS

    def clock(self) -> datetime:
        return self.now


@pytest.fixture
def source() -> FakeSource:
    """Source shared by the test and the service."""
    return FakeSource()


@pytest.fixture
def service(source: FakeSource) -> ExamService:
    """Service of one course, with nothing in memory."""
    return ExamService(source, [COURSE_ID], source.clock)


def test_find_returns_the_exams_with_the_moment_they_were_collected(service: ExamService) -> None:
    # arrange
    expected = ExamCalendar(academic_year="2026/2027", subjects=EXAMS.subjects, collected_at=START)

    # act
    calendar = service.find(COURSE_ID)

    # assert
    assert calendar == expected


def test_find_with_an_unknown_course_returns_none(service: ExamService) -> None:
    # arrange
    unknown_course = "history"

    # act
    calendar = service.find(unknown_course)

    # assert
    assert calendar is None


def test_find_returns_the_earlier_exams_when_the_source_breaks(
    service: ExamService, source: FakeSource
) -> None:
    # arrange
    earlier = service.find(COURSE_ID)
    source.now += timedelta(days=2)
    source.is_broken = True

    # act
    calendar = service.find(COURSE_ID)

    # assert
    assert calendar == earlier
    assert calendar is not None
    assert calendar.collected_at == START


def test_find_without_earlier_exams_raises_source_error(
    service: ExamService, source: FakeSource
) -> None:
    # arrange
    source.is_broken = True

    # act
    with pytest.raises(SourceError) as raised:
        service.find(COURSE_ID)

    # assert
    assert str(raised.value) == f"no exams available for '{COURSE_ID}'"
