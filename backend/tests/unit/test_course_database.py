"""Tests of the data of the degree courses in a real SQLite database."""

import logging
from collections.abc import Iterator
from datetime import UTC, date, datetime, time, timedelta
from pathlib import Path

import pytest
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from hub_backend.models.exams import CourseExams, ExamDate, ExamSession, SubjectExams
from hub_backend.models.subjects import CourseSubjects, Semester, Subject
from hub_backend.repositories.course_database import SqlCourseCopyRepository
from hub_backend.repositories.course_tables import CourseCopyRow
from hub_backend.repositories.database import create_database_engine, upgrade_database
from hub_backend.services.course_copies import CourseCopy

COURSE_ID = "maths"
NOW = datetime(2027, 1, 2, 12, 0, tzinfo=UTC)


def subjects(name: str) -> CourseSubjects:
    """The catalogue of a course with one invented subject."""
    subject = Subject(code="101", name=name, credits=6, years=[1, 2], semester=Semester.FULL_YEAR)
    return CourseSubjects(academic_year="2026/2027", subjects=[subject])


def exams() -> CourseExams:
    """The calendar of a course with one date complete and one without a time and a place."""
    dates = [
        ExamDate(
            day=date(2027, 2, 1),
            start_time=time(9, 30),
            place="Aula 1",
            session=ExamSession.FIRST,
            teacher="M. Rossi",
        ),
        ExamDate(
            day=date(2027, 6, 1),
            start_time=None,
            place=None,
            session=ExamSession.SPECIAL,
            teacher="M. Rossi",
        ),
    ]
    return CourseExams(
        academic_year="2026/2027",
        subjects=[SubjectExams(code="101", name="Algebra", years=[], dates=dates)],
    )


@pytest.fixture
def engine(tmp_path: Path) -> Iterator[Engine]:
    """A database upgraded to the last migration."""
    database = create_database_engine(tmp_path / "hub.sqlite3")
    upgrade_database(database)
    yield database
    database.dispose()


@pytest.fixture
def subject_copies(engine: Engine) -> SqlCourseCopyRepository[CourseSubjects]:
    return SqlCourseCopyRepository(engine, "subjects", CourseSubjects)


@pytest.fixture
def exam_copies(engine: Engine) -> SqlCourseCopyRepository[CourseExams]:
    return SqlCourseCopyRepository(engine, "exams", CourseExams)


def test_subjects_and_exams_of_a_course_are_read_back_as_they_were_saved(
    subject_copies: SqlCourseCopyRepository[CourseSubjects],
    exam_copies: SqlCourseCopyRepository[CourseExams],
) -> None:
    # arrange
    saved_subjects = CourseCopy(subjects("Algebra"), NOW)
    saved_exams = CourseCopy(exams(), NOW + timedelta(hours=1))

    # act
    subject_copies.save(COURSE_ID, saved_subjects)
    exam_copies.save(COURSE_ID, saved_exams)

    # assert
    assert subject_copies.load(COURSE_ID) == saved_subjects
    assert exam_copies.load(COURSE_ID) == saved_exams


def test_save_replaces_the_earlier_copy_of_that_course_only(
    subject_copies: SqlCourseCopyRepository[CourseSubjects],
) -> None:
    # arrange
    other_course = "physics"
    earlier = CourseCopy(subjects("Algebra"), NOW)
    newer = CourseCopy(subjects("Geometry"), NOW + timedelta(days=1))
    subject_copies.save(COURSE_ID, earlier)
    subject_copies.save(other_course, earlier)

    # act
    subject_copies.save(COURSE_ID, newer)

    # assert
    assert subject_copies.load(COURSE_ID) == newer
    assert subject_copies.load(other_course) == earlier


def test_load_of_a_course_never_saved_returns_none(
    subject_copies: SqlCourseCopyRepository[CourseSubjects],
) -> None:
    # arrange
    subject_copies.save("physics", CourseCopy(subjects("Algebra"), NOW))

    # act
    copy = subject_copies.load(COURSE_ID)

    # assert
    assert copy is None


@pytest.mark.parametrize(
    "document",
    [
        pytest.param("not json", id="not_json"),
        pytest.param('{"academic_year": "2026/2027"}', id="field_missing"),
    ],
)
def test_stored_document_that_does_not_fit_the_model_counts_as_missing(
    engine: Engine,
    subject_copies: SqlCourseCopyRepository[CourseSubjects],
    caplog: pytest.LogCaptureFixture,
    document: str,
) -> None:
    # arrange
    subject_copies.save(COURSE_ID, CourseCopy(subjects("Algebra"), NOW))
    with Session(engine) as session, session.begin():
        session.execute(update(CourseCopyRow).values(data=document))

    # act
    with caplog.at_level(logging.WARNING):
        copy = subject_copies.load(COURSE_ID)

    # assert
    assert copy is None
    assert f"The stored subjects of '{COURSE_ID}' cannot be read" in caplog.text
