"""Exam dates of the subjects of a degree course."""

from datetime import date, time
from enum import StrEnum

from pydantic import AwareDatetime

from hub_backend.models.base import ApiModel


class ExamSession(StrEnum):
    """Part of the academic year in which an exam can be taken."""

    FIRST = "first"
    SECOND = "second"
    THIRD = "third"
    # Extra dates, some of them only for certain students.
    SPECIAL = "special"


class ExamDate(ApiModel):
    """One date of the exam of a subject, in the local time of the university."""

    day: date
    start_time: time | None
    place: str | None
    session: ExamSession
    # Teachers of the same subject can have different dates.
    teacher: str


class SubjectExams(ApiModel):
    """A subject with all its exam dates, from every session and every teacher."""

    code: str
    name: str
    # Empty for a subject that the source lists outside the years of the course.
    years: list[int]
    dates: list[ExamDate]


class CourseExams(ApiModel):
    """Exams of a degree course in one academic year, by year of the course and then by name."""

    academic_year: str
    subjects: list[SubjectExams]


class ExamCalendar(CourseExams):
    """Exams of a degree course, with the moment they were read from the source."""

    collected_at: AwareDatetime
