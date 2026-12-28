"""Exam dates of the degree courses of the DMI, one page for each session of the year.

The page is a table. A row with the class `row_skip` is the header or opens a section, which is a
year of the course or "Altri insegnamenti". Every other row is a subject with one of its teachers:

    9799560 | Deep Learning | teacher | 02/02/2027 15:00 DMI | 18/02/2027 15:00 DMI
"""

import re
from collections.abc import Iterable
from datetime import date, time

from bs4 import BeautifulSoup, Tag

from hub_backend.collectors.dmi_site import DMI_SITE_URL, read_academic_year, text_of
from hub_backend.core.clock import Clock
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.exams import CourseExams, ExamDate, ExamSession, SubjectExams

SECTION_ROW_CLASS = "row_skip"
OTHER_SUBJECTS_TITLE = "Altri insegnamenti"
YEAR_TITLE = re.compile(r"(\d)° anno")
# Code, name and teacher. The date cells come after them, in a number that changes with the page.
CELLS_BEFORE_DATES = 3

# "01/02/2027 09:00 DMI": the time and the place can be missing.
DATE_CELL = re.compile(r"(\d{2})/(\d{2})/(\d{4})(?: (\d{2}):(\d{2}))?(?!\d)(.*)")
# Never part of a place: a time in another format, "9:00" or "09.00", or a second date.
TIME_OR_DATE = re.compile(r"\d[:.]\d{2}|\d/\d{1,2}/")
# Some places end with a sign that separates them from nothing: "DMI -", "DMI,".
PLACE_EDGES = " -,"

# The numbers of the sessions in the addresses of the site.
SESSION_NUMBERS = {
    ExamSession.FIRST: 1,
    ExamSession.SECOND: 2,
    ExamSession.THIRD: 3,
    ExamSession.SPECIAL: 4,
}
# In the addresses an academic year is the year in which it ends, counted from 1900.
FIRST_YEAR_OF_THE_SITE = 1900
# The calendar of a new academic year starts in this month.
FIRST_MONTH_OF_THE_CALENDAR = 11


class DmiExamCollector:
    """Reads the exam dates of a degree course from the site of the DMI."""

    def __init__(self, client: PoliteClient, clock: Clock) -> None:
        self._client = client
        self._clock = clock

    def collect(self, course_id: str) -> CourseExams:
        """Download and join the pages of every session, in the academic year in progress.

        The client waits between two pages, so this takes several times the delay of the site.
        """
        end_year = academic_year_end(self._clock().date())
        academic_year = f"{end_year - 1}/{end_year}"
        subjects: list[SubjectExams] = []
        for session, number in SESSION_NUMBERS.items():
            # Without the year, the site can answer with the calendar of the previous one.
            page = self._client.get_text(
                f"{DMI_SITE_URL}/corsi/{course_id}/esami"
                f"?aa={end_year - FIRST_YEAR_OF_THE_SITE}&sessione={number}"
            )
            course = parse_exams(page, session)
            if course.academic_year != academic_year:
                raise SourceError(f"exams of {course.academic_year} instead of {academic_year}")
            subjects.extend(course.subjects)
        return CourseExams(academic_year=academic_year, subjects=join_subjects(subjects))


def academic_year_end(today: date) -> int:
    """Return the year in which the academic year in progress ends."""
    return today.year + 1 if today.month >= FIRST_MONTH_OF_THE_CALENDAR else today.year


def parse_exams(page: str, session: ExamSession) -> CourseExams:
    """Read the exams from the page of one session.

    A single unreadable row is an error: a missing date would otherwise go unnoticed.
    """
    document = BeautifulSoup(page, "html.parser")
    academic_year = read_academic_year(document)
    rows: list[SubjectExams] = []
    years: list[int] | None = None

    for row in document.select("table#table-exams tr"):
        if SECTION_ROW_CLASS not in row.get_attribute_list("class"):
            if years is None:
                raise SourceError("the first exam comes before any section")
            rows.append(_read_exam(row, years, session))
        elif row.find("th") is None:
            years = _read_section(row)

    if not rows:
        raise SourceError(f"the page of the {session} session has no exams")
    return CourseExams(academic_year=academic_year, subjects=join_subjects(rows))


def join_subjects(subjects: Iterable[SubjectExams]) -> list[SubjectExams]:
    """Join the entries with the same code: other teachers, other years or other sessions.

    The subjects are ordered by their first year and then by name, those without a year at the end.
    """
    joined: dict[str, SubjectExams] = {}
    for subject in subjects:
        earlier = joined.get(subject.code)
        joined[subject.code] = SubjectExams(
            code=subject.code,
            name=subject.name,
            years=sorted({*(earlier.years if earlier else []), *subject.years}),
            dates=_join_dates([*(earlier.dates if earlier else []), *subject.dates]),
        )
    return sorted(
        joined.values(),
        key=lambda subject: (not subject.years, subject.years[:1], subject.name.casefold()),
    )


def _join_dates(dates: Iterable[ExamDate]) -> list[ExamDate]:
    """Put the dates in order, and keep once those that a teacher has in more than one row."""
    unique: dict[tuple[date, time, str, str], ExamDate] = {}
    for exam in dates:
        # A date without a time comes before the others of the same day.
        key = (exam.day, exam.start_time or time.min, exam.teacher, exam.place or "")
        unique.setdefault(key, exam)
    return [unique[key] for key in sorted(unique)]


def _read_section(row: Tag) -> list[int]:
    """Return the year of the course that a section is about, or no year."""
    title = text_of(row)
    if title == OTHER_SUBJECTS_TITLE:
        return []
    match = YEAR_TITLE.fullmatch(title)
    if not match:
        raise SourceError(f"unknown section: '{title}'")
    return [int(match[1])]


def _read_exam(row: Tag, years: list[int], session: ExamSession) -> SubjectExams:
    # The messages name only the code: if the columns move, any other cell can be a teacher.
    cells = row.find_all("td")
    if len(cells) <= CELLS_BEFORE_DATES:
        raise SourceError(f"exam with {len(cells)} cells, too few to have a date")
    code, name, teacher = (text_of(cell) for cell in cells[:CELLS_BEFORE_DATES])
    if not code.isdecimal():
        raise SourceError("exam without a numeric code")
    if not name or not teacher:
        raise SourceError(f"exam '{code}' without a name or a teacher")

    date_cells = [_text_with_place_apart(cell) for cell in cells[CELLS_BEFORE_DATES:]]
    return SubjectExams(
        code=code,
        name=name,
        years=years,
        dates=[_read_date(text, code, session, teacher) for text in date_cells if text],
    )


def _text_with_place_apart(cell: Tag) -> str:
    """Return the text of a date cell, with a space between the date and the place after it.

    Without the space, a place that starts with a number would continue the time.
    """
    return " ".join(cell.get_text(" ").split())


def _read_date(text: str, code: str, session: ExamSession, teacher: str) -> ExamDate:
    match = DATE_CELL.fullmatch(text)
    if not match or TIME_OR_DATE.search(match[6]):
        raise SourceError(f"unreadable date of the exam '{code}'")
    day, month, year, hour, minute, place = match.groups()
    try:
        return ExamDate(
            day=date(int(year), int(month), int(day)),
            start_time=time(int(hour), int(minute)) if hour else None,
            place=place.strip(PLACE_EDGES) or None,
            session=session,
            teacher=teacher,
        )
    except ValueError as error:
        raise SourceError(f"impossible date of the exam '{code}': {day}/{month}/{year}") from error
