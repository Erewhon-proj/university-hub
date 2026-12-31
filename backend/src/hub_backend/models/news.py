"""News of the university and of its departments, as the API serves them."""

from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from pydantic import AwareDatetime

from hub_backend.models.base import ApiModel


class NewsType(StrEnum):
    """What a news item is about, read from its page or from its title."""

    EXAMS = "exams"
    # Calls for applications: grants, prizes, selections.
    CALLS = "calls"
    # Lessons, timetables, rooms, tutoring and office hours.
    TEACHING = "teaching"
    GRADUATION = "graduation"
    EVENTS = "events"
    # Internships, stages and other opportunities outside the university.
    INTERNSHIPS = "internships"
    OTHER = "other"


class PageKind(StrEnum):
    """The kind of page a notice is read from, which also tells its rank and its default type."""

    UNIVERSITY_NEWS = "university_news"
    # The news of a whole department, as RSS.
    FEED = "feed"
    EVENTS = "events"
    INTERNATIONAL = "international"
    COURSE_NOTICES = "course_notices"
    # Signed by a teacher of the course: results, lessons, exam rooms.
    TEACHER_NOTICES = "teacher_notices"
    INTERNSHIPS = "internships"


class NewsLink(ApiModel):
    """A link of the text of a news item, attachments included."""

    text: str
    # Always absolute, so it opens with one tap.
    url: str


class NewsItem(ApiModel):
    """One news item, with only its most precise place in the university.

    The place is university → department → degree course. An item names only its own level:
    `department` is null for the university, and `courses` is empty for a whole department. The
    levels above it are in the index, so they are not repeated here.
    """

    # The original page, absolute. It is unique, so it also identifies the item.
    url: str
    title: str
    published_at: AwareDatetime
    department: str | None
    courses: list[str]
    type: NewsType
    # The teacher who signed a teacher notice, a public role. Null for every other notice.
    author: str | None
    # Plain text, one entry per paragraph, with no HTML.
    paragraphs: list[str]
    links: list[NewsLink]
    # Two letters, as in ISO 639-1.
    language: str


class NewsFeed(ApiModel):
    """The news of a department and of its university, newest first."""

    news: list[NewsItem]
    # Null until a collection that read at least one site has finished.
    collected_at: AwareDatetime | None


@dataclass(frozen=True)
class CollectedNotice:
    """A notice as a collector reads it from a site, before it gets its place and its type."""

    url: str
    title: str
    # With its time zone.
    published_at: datetime
    paragraphs: tuple[str, ...]
    links: tuple[NewsLink, ...]
    language: str
    author: str | None
