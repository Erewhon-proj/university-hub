"""What the pages of the DMI, the maths and computer science department in Catania, share."""

import re

from bs4 import BeautifulSoup, Tag

from hub_backend.core.errors import SourceError

DMI_SITE_URL = "https://web.dmi.unict.it"
# The delay written in the robots.txt of the site.
DMI_CRAWL_DELAY_SECONDS = 10
# The same ids are in the index and in the addresses of the site.
DMI_COURSE_IDS = ("l-31", "l-35", "lm-18", "lm-40")

ACADEMIC_YEAR = re.compile(r"\d{4}/\d{4}")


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
