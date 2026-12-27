"""Subjects of a degree course."""

from enum import StrEnum

from pydantic import AwareDatetime

from hub_backend.models.base import ApiModel


class Semester(StrEnum):
    """Part of the academic year in which a subject is taught."""

    FIRST = "first"
    SECOND = "second"
    FULL_YEAR = "fullYear"


class Subject(ApiModel):
    """A subject, listed once even when it has several groups of students."""

    code: str
    name: str
    credits: int
    # An optional subject can be taken in more than one year of the course.
    years: list[int]
    semester: Semester


class CourseSubjects(ApiModel):
    """Subjects of a degree course in one academic year, in the order of the source."""

    academic_year: str
    subjects: list[Subject]


class SubjectCatalogue(CourseSubjects):
    """Subjects of a degree course, with the moment they were read from the source."""

    collected_at: AwareDatetime
