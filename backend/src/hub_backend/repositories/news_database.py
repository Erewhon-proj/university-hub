"""The collected news in the SQLite database.

Every method opens its own session: the background collection and the requests run in different
threads.
"""

from collections.abc import Mapping, Sequence
from datetime import datetime

from sqlalchemy import Engine, delete, select, update
from sqlalchemy.orm import Session

from hub_backend.models.news import NewsLink, NewsType, PageKind
from hub_backend.repositories.news_tables import CollectionRow, NewsRow
from hub_backend.services.news import StoredNews

# The only row of the table of the collections.
COLLECTION_ROW_ID = 1


class SqlNewsRepository:
    """Keeps the news in the tables `news` and `collections`."""

    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def known_urls(self, source_key: str) -> frozenset[str]:
        """Return the addresses of the stored news of a source."""
        with Session(self._engine) as session:
            urls = session.scalars(select(NewsRow.url).where(NewsRow.source_key == source_key))
            return frozenset(urls)

    def save(self, items: Sequence[StoredNews]) -> None:
        """Add the new items and update the others, keeping when each was first seen."""
        with Session(self._engine) as session, session.begin():
            for item in items:
                row = _row(item)
                existing = session.get(NewsRow, item.url)
                if existing is not None:
                    row.first_seen_at = existing.first_seen_at
                    row.duplicate_of = existing.duplicate_of
                session.merge(row)

    def all_since(self, moment: datetime) -> list[StoredNews]:
        """Return every item published from `moment` on, duplicates included."""
        with Session(self._engine) as session:
            rows = session.scalars(select(NewsRow).where(NewsRow.published_at >= moment))
            return [_stored(row) for row in rows]

    def set_duplicates(self, duplicate_of: Mapping[str, str]) -> None:
        """Mark these items as duplicates of others, and every other item as shown."""
        with Session(self._engine) as session, session.begin():
            session.execute(update(NewsRow).values(duplicate_of=None))
            for url, kept in duplicate_of.items():
                session.execute(update(NewsRow).where(NewsRow.url == url).values(duplicate_of=kept))

    def delete_older_than(self, moment: datetime) -> int:
        """Delete the items published before `moment`, and return how many they were."""
        with Session(self._engine) as session, session.begin():
            old = session.scalars(select(NewsRow.url).where(NewsRow.published_at < moment)).all()
            session.execute(delete(NewsRow).where(NewsRow.url.in_(old)))
            return len(old)

    def finish_collection(self, moment: datetime) -> None:
        """Record when the last collection finished."""
        with Session(self._engine) as session, session.begin():
            session.merge(CollectionRow(id=COLLECTION_ROW_ID, finished_at=moment))

    def last_collection(self) -> datetime | None:
        """Return when the last collection finished, or None before the first one."""
        with Session(self._engine) as session:
            row = session.get(CollectionRow, COLLECTION_ROW_ID)
            return row.finished_at if row else None


def _row(item: StoredNews) -> NewsRow:
    return NewsRow(
        url=item.url,
        source_key=item.source_key,
        kind=item.kind.value,
        rank=item.rank,
        department=item.department,
        courses=list(item.courses),
        title=item.title,
        published_at=item.published_at,
        type=item.type.value,
        author=item.author,
        paragraphs=list(item.paragraphs),
        links=[{"text": link.text, "url": link.url} for link in item.links],
        language=item.language,
        duplicate_of=item.duplicate_of,
        first_seen_at=item.first_seen_at,
    )


def _stored(row: NewsRow) -> StoredNews:
    return StoredNews(
        url=row.url,
        source_key=row.source_key,
        kind=PageKind(row.kind),
        rank=row.rank,
        department=row.department,
        courses=tuple(row.courses),
        title=row.title,
        published_at=row.published_at,
        type=NewsType(row.type),
        author=row.author,
        paragraphs=tuple(row.paragraphs),
        links=tuple(NewsLink(text=link["text"], url=link["url"]) for link in row.links),
        language=row.language,
        duplicate_of=row.duplicate_of,
        first_seen_at=row.first_seen_at,
    )
