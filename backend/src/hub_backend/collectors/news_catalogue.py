"""The pages of news to read, for the departments and the degree courses in the index.

The list follows the notice groups of Telegram-UNICT-Bot by UNICT Devs
(https://github.com/UNICT-DMI/Telegram-UNICT-Bot), released under GPL-3.0 like this project.
Only the list of pages is taken from it, not its code. A new page or a new department is one more
entry here; a page is read only when its department, and its course if any, are in the index.
"""

from collections.abc import Callable, Mapping
from dataclasses import dataclass

from hub_backend.collectors.department_news import DepartmentNewsCollector
from hub_backend.collectors.dmi_site import DMI_COURSE_IDS, DMI_SITE_URL
from hub_backend.collectors.unict_news import UNICT_SITE_URL, UnictNewsCollector
from hub_backend.models.index import University
from hub_backend.models.news import CollectedNotice, PageKind
from hub_backend.services.news import NewsSource

NEWS_UNIVERSITY_ID = "unict"
DIEEI_SITE_URL = "https://www.dieei.unict.it"
# The delay written in the robots.txt of the site.
DIEEI_CRAWL_DELAY_SECONDS = 10
# The degree courses of the DIEEI that the bot follows. Pages of courses missing from the index
# are not read.
DIEEI_COURSE_IDS = ("l-8-inf", "l-8-ele", "l-9", "lm-25", "lm-27", "lm-28", "lm-29", "lm-32")

# The university first, then the pages of a whole department, then those of a course: the most
# general copy of a notice is kept.
RANK_OF_KIND = {
    PageKind.UNIVERSITY_NEWS: 0,
    PageKind.FEED: 1,
    PageKind.EVENTS: 1,
    PageKind.INTERNATIONAL: 1,
    PageKind.COURSE_NOTICES: 2,
    PageKind.TEACHER_NOTICES: 2,
    PageKind.INTERNSHIPS: 2,
}


@dataclass(frozen=True)
class NewsPage:
    """One page of news of a site, and the place in the university of what it publishes."""

    site: str
    path: str
    kind: PageKind
    # Null for the university.
    department: str | None
    # Null for a page of a whole department.
    course: str | None

    @property
    def key(self) -> str:
        """A name of the page, unique in the catalogue, that stays the same across restarts."""
        return f"{self.department or NEWS_UNIVERSITY_ID}/{self.path}"

    @property
    def rank(self) -> int:
        return RANK_OF_KIND[self.kind]


def _course_pages(
    site: str, department: str, course_ids: tuple[str, ...], kinds: Mapping[str, PageKind]
) -> tuple[NewsPage, ...]:
    return tuple(
        NewsPage(site, f"corsi/{course}/{page}", kind, department, course)
        for course in course_ids
        for page, kind in kinds.items()
    )


DMI_COURSE_PAGES = {
    "avvisi": PageKind.COURSE_NOTICES,
    "avvisi-docente": PageKind.TEACHER_NOTICES,
    "avvisi-tirocini": PageKind.INTERNSHIPS,
}
DIEEI_COURSE_PAGES = {
    "avvisi": PageKind.COURSE_NOTICES,
    "avvisi-docente": PageKind.TEACHER_NOTICES,
}

NEWS_PAGES: tuple[NewsPage, ...] = (
    NewsPage(UNICT_SITE_URL, "it/ateneo/news", PageKind.UNIVERSITY_NEWS, None, None),
    NewsPage(DMI_SITE_URL, "it/notizie.xml", PageKind.FEED, "dmi", None),
    NewsPage(DMI_SITE_URL, "tuttiglieventi", PageKind.EVENTS, "dmi", None),
    NewsPage(DMI_SITE_URL, "it/news_international", PageKind.INTERNATIONAL, "dmi", None),
    *_course_pages(DMI_SITE_URL, "dmi", DMI_COURSE_IDS, DMI_COURSE_PAGES),
    NewsPage(DIEEI_SITE_URL, "it/notizie.xml", PageKind.FEED, "dieei", None),
    *_course_pages(DIEEI_SITE_URL, "dieei", DIEEI_COURSE_IDS, DIEEI_COURSE_PAGES),
)


def pages_in_index(pages: tuple[NewsPage, ...], university: University | None) -> list[NewsPage]:
    """Keep the pages whose department, and course if any, are in the university of the index."""
    if university is None:
        return []
    courses = {
        department.id: {course.id for course in department.degree_courses}
        for department in university.departments
    }
    return [
        page
        for page in pages
        if page.department is None
        or (
            page.department in courses
            and (page.course is None or page.course in courses[page.department])
        )
    ]


def news_sources(
    pages: list[NewsPage],
    collectors: Mapping[str, DepartmentNewsCollector],
    unict: UnictNewsCollector,
) -> list[NewsSource]:
    """Turn each page into a source of the news service, read by the collector of its site."""
    return [
        NewsSource(
            key=page.key,
            kind=page.kind,
            department=page.department,
            course=page.course,
            rank=page.rank,
            collect=unict.collect
            if page.kind is PageKind.UNIVERSITY_NEWS
            else _department_page(collectors[page.site], page),
        )
        for page in pages
    ]


def _department_page(
    collector: DepartmentNewsCollector, page: NewsPage
) -> Callable[[frozenset[str]], list[CollectedNotice]]:
    """A department page is read whole every time: its list already holds the full text."""

    def collect(known_urls: frozenset[str]) -> list[CollectedNotice]:
        return collector.collect(page.path, page.kind)

    return collect
