"""Subjects of the degree courses of the DMI, the maths and computer science department in Catania.

The page of a course is a table. A row with the class `table-row-anno` opens a year, a row with the
class `mod-row` is a module of the subject above it, and every other row is a subject:

    9795526 - ALGEBRA LINEARE E GEOMETRIA A - E | 6 | 1° | teacher
"""

import re

from bs4 import BeautifulSoup, Tag

from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.subjects import CourseSubjects, Semester, Subject

DMI_SITE_URL = "https://web.dmi.unict.it"
# The delay written in the robots.txt of the site.
DMI_CRAWL_DELAY_SECONDS = 10
# The same ids are in the index and in the addresses of the site.
DMI_COURSE_IDS = ("l-31", "l-35", "lm-18", "lm-40")

YEAR_ROW_CLASS = "table-row-anno"
MODULE_ROW_CLASS = "mod-row"
SUBJECT_CELLS = 4

ACADEMIC_YEAR = re.compile(r"\d{4}/\d{4}")
YEAR_TITLE = re.compile(r"(\d)° anno")
CODE_AND_NAME = re.compile(r"(\d+) - (.+)")
# Students are split into groups by surname: "FISICA A - E", "FISICA F - N".
GROUP_SUFFIX = re.compile(r" [A-Z] - [A-Z]$")

SEMESTERS = {
    "1°": Semester.FIRST,
    "2°": Semester.SECOND,
    "Annuale": Semester.FULL_YEAR,
}


class DmiSubjectCollector:
    """Reads the subjects of a degree course from the site of the DMI."""

    def __init__(self, client: PoliteClient) -> None:
        self._client = client

    def collect(self, course_id: str) -> CourseSubjects:
        """Download and read the page of a course, in the current academic year."""
        return parse_subjects(self._client.get_text(f"{DMI_SITE_URL}/corsi/{course_id}/programmi"))


def parse_subjects(page: str) -> CourseSubjects:
    """Read the subjects from the page of a degree course.

    A single unreadable row is an error: a missing subject would otherwise go unnoticed.
    """
    document = BeautifulSoup(page, "html.parser")
    academic_year = _read_academic_year(document)
    subjects: dict[str, Subject] = {}
    year: int | None = None

    for row in document.select("table.table tbody tr"):
        row_classes = row.get_attribute_list("class")
        if YEAR_ROW_CLASS in row_classes:
            year = _read_year(row)
        elif MODULE_ROW_CLASS not in row_classes:
            if year is None:
                raise SourceError("the first subject comes before any year of the course")
            subject = _read_subject(row, year)
            earlier = subjects.get(subject.code)
            subjects[subject.code] = _merge(earlier, subject) if earlier else subject

    if not subjects:
        raise SourceError("the page has no subjects")
    return CourseSubjects(academic_year=academic_year, subjects=list(subjects.values()))


def _read_academic_year(document: BeautifulSoup) -> str:
    """Return the year selected in the menu of the page, for example `2026/2027`."""
    option = document.select_one("select#aa option[selected]")
    academic_year = _text(option) if option else ""
    if not ACADEMIC_YEAR.fullmatch(academic_year):
        raise SourceError(f"unreadable academic year: '{academic_year}'")
    return academic_year


def _read_year(row: Tag) -> int:
    match = YEAR_TITLE.fullmatch(_text(row))
    if not match:
        raise SourceError(f"unreadable year of the course: '{_text(row)}'")
    return int(match[1])


def _read_subject(row: Tag, year: int) -> Subject:
    cells = [_text(cell) for cell in row.find_all("td")]
    if len(cells) != SUBJECT_CELLS:
        # The cells are not in the message: one of them is the name of a teacher.
        raise SourceError(f"subject with {len(cells)} cells instead of {SUBJECT_CELLS}")

    # The last cell is the teacher, who is not collected.
    code_and_name, course_credits, semester, _ = cells
    match = CODE_AND_NAME.fullmatch(code_and_name)
    if not match:
        raise SourceError(f"unreadable code and name: '{code_and_name}'")
    if not course_credits.isdecimal():
        raise SourceError(f"unreadable credits of '{code_and_name}': '{course_credits}'")
    if semester not in SEMESTERS:
        raise SourceError(f"unknown semester of '{code_and_name}': '{semester}'")

    return Subject(
        code=match[1],
        name=GROUP_SUFFIX.sub("", match[2]),
        credits=int(course_credits),
        years=[year],
        semester=SEMESTERS[semester],
    )


def _merge(earlier: Subject, repeated: Subject) -> Subject:
    """Join two rows with the same code: another group, or the same subject in another year.

    The name and the semester are those of the first row. A subject whose groups are in different
    semesters is still listed, because an error would hide every other subject of the course.
    """
    return earlier.model_copy(
        update={
            # When the groups disagree, the lower number is a mistake of the site.
            "credits": max(earlier.credits, repeated.credits),
            "years": sorted({*earlier.years, *repeated.years}),
        }
    )


def _text(tag: Tag) -> str:
    """Return the text of a tag, with every run of spaces and line breaks as one space."""
    return " ".join(tag.get_text().split())
