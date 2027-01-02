"""Tests of the exam service. The rules of its copies are in `test_course_copies.py`."""

from datetime import UTC, date, datetime, time, timedelta

import pytest

from hub_backend.models.exams import CourseExams, ExamCalendar, ExamDate, ExamSession, SubjectExams
from hub_backend.services.course_copies import CourseCopy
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
    """Source that always gives the same exams."""

    def collect(self, course_id: str) -> CourseExams:
        return EXAMS


class FakeRepository:
    """Repository that keeps the copies in a dictionary."""

    def __init__(self) -> None:
        self.copies: dict[str, CourseCopy[CourseExams]] = {}

    def load(self, course_id: str) -> CourseCopy[CourseExams] | None:
        return self.copies.get(course_id)

    def save(self, course_id: str, copy: CourseCopy[CourseExams]) -> None:
        self.copies[course_id] = copy


@pytest.fixture
def service() -> ExamService:
    """Service of one course, whose exams were collected."""
    exams = ExamService(
        FakeSource(), FakeRepository(), [COURSE_ID], timedelta(days=1), lambda: START
    )
    exams.refresh()
    return exams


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
