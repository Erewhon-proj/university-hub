"""Tests of the subject service. The rules of its copies are in `test_course_copies.py`."""

from datetime import UTC, datetime, timedelta

import pytest

from hub_backend.models.subjects import CourseSubjects, Semester, Subject, SubjectCatalogue
from hub_backend.services.course_copies import CourseCopy
from hub_backend.services.subjects import SubjectService

COURSE_ID = "maths"
START = datetime(2026, 10, 1, 8, 0, tzinfo=UTC)
SUBJECTS = CourseSubjects(
    academic_year="2026/2027",
    subjects=[
        Subject(code="101", name="ALGEBRA", credits=6, years=[1], semester=Semester.FIRST),
    ],
)


class FakeSource:
    """Source that always gives the same subjects."""

    def collect(self, course_id: str) -> CourseSubjects:
        return SUBJECTS


class FakeRepository:
    """Repository that keeps the copies in a dictionary."""

    def __init__(self) -> None:
        self.copies: dict[str, CourseCopy[CourseSubjects]] = {}

    def load(self, course_id: str) -> CourseCopy[CourseSubjects] | None:
        return self.copies.get(course_id)

    def save(self, course_id: str, copy: CourseCopy[CourseSubjects]) -> None:
        self.copies[course_id] = copy


@pytest.fixture
def service() -> SubjectService:
    """Service of one course, whose subjects were collected."""
    subjects = SubjectService(
        FakeSource(), FakeRepository(), [COURSE_ID], timedelta(days=1), lambda: START
    )
    subjects.refresh()
    return subjects


def test_find_returns_the_subjects_with_the_moment_they_were_collected(
    service: SubjectService,
) -> None:
    # arrange
    expected = SubjectCatalogue(
        academic_year="2026/2027", subjects=SUBJECTS.subjects, collected_at=START
    )

    # act
    catalogue = service.find(COURSE_ID)

    # assert
    assert catalogue == expected


def test_find_with_an_unknown_course_returns_none(service: SubjectService) -> None:
    # arrange
    unknown_course = "history"

    # act
    catalogue = service.find(unknown_course)

    # assert
    assert catalogue is None
