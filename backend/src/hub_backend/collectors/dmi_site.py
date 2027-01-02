"""What the pages of the DMI, the maths and computer science department in Catania, share."""

import re

from bs4 import BeautifulSoup, Tag

from hub_backend.core.errors import SourceError
from hub_backend.models.index import University

DMI_SITE_URL = "https://web.dmi.unict.it"
# The delay written in the robots.txt of the site.
DMI_CRAWL_DELAY_SECONDS = 10
DMI_DEPARTMENT_ID = "dmi"
# The same ids are in the index and in the addresses of the site. They are in the order in which the
# courses are read: computer science, then mathematics.
DMI_COURSE_IDS = ("l-31", "lm-18", "l-35", "lm-40")

ACADEMIC_YEAR = re.compile(r"\d{4}/\d{4}")


def dmi_courses_in_index(university: University | None) -> tuple[str, ...]:
    """Return the courses of the DMI that the university has in the index, in reading order."""
    departments = university.departments if university else []
    in_index = {
        course.id
        for department in departments
        if department.id == DMI_DEPARTMENT_ID
        for course in department.degree_courses
    }
    return tuple(course_id for course_id in DMI_COURSE_IDS if course_id in in_index)


def read_academic_year(document: BeautifulSoup) -> str:
    """Return the year selected in the menu of the page, for example `2026/2027`."""
    option = document.select_one("select#aa option[selected]")
    academic_year = text_of(option) if option else ""
    if not ACADEMIC_YEAR.fullmatch(academic_year):
        raise SourceError(f"unreadable academic year: '{academic_year}'")
    return academic_year


def text_of(tag: Tag) -> str:
    """Return the text of a tag, with every run of spaces and line breaks as one space."""
    return " ".join(tag.get_text().split())
