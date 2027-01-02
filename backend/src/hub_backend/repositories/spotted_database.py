"""The collected Spotted posts in the SQLite database.

Every method opens its own session: the background collection and the requests run in different
threads.
"""

from collections.abc import Collection, Sequence
from datetime import datetime

from sqlalchemy import Engine, delete, select
from sqlalchemy.orm import Session

from hub_backend.models.spotted import SpottedMedia
from hub_backend.repositories.spotted_tables import SpottedCollectionRow, SpottedPostRow
from hub_backend.services.spotted import StoredPost

# The only row of the table of the collections.
COLLECTION_ROW_ID = 1


class SqlSpottedRepository:
    """Keeps the posts in the tables `spotted_posts` and `spotted_collections`."""

    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def replace_window(
        self, channel: str, posts: Sequence[StoredPost], covered_from: datetime
    ) -> None:
        """In one transaction, delete the stored posts of `channel` published from `covered_from`
        on that are not among `posts`, then add or update `posts`."""
        with Session(self._engine) as session, session.begin():
            session.execute(
                delete(SpottedPostRow).where(
                    SpottedPostRow.channel == channel,
                    SpottedPostRow.published_at >= covered_from,
                    SpottedPostRow.number.not_in([post.number for post in posts]),
                )
            )
            for post in posts:
                session.merge(_row(post))

    def delete_older_than(self, moment: datetime) -> int:
        """Delete the posts published before `moment`, and return how many they were."""
        with Session(self._engine) as session, session.begin():
            # The connection of the session, because its answer to a delete counts the rows.
            result = session.connection().execute(
                delete(SpottedPostRow).where(SpottedPostRow.published_at < moment)
            )
            return result.rowcount

    def posts_of(self, channels: Collection[str], since: datetime) -> list[StoredPost]:
        """Return the posts of these channels published from `since` on."""
        with Session(self._engine) as session:
            rows = session.scalars(
                select(SpottedPostRow).where(
                    SpottedPostRow.channel.in_(channels), SpottedPostRow.published_at >= since
                )
            )
            return [_stored(row) for row in rows]

    def finish_collection(self, moment: datetime) -> None:
        """Record when the last collection finished."""
        with Session(self._engine) as session, session.begin():
            session.merge(SpottedCollectionRow(id=COLLECTION_ROW_ID, finished_at=moment))

    def last_collection(self) -> datetime | None:
        """Return when the last collection finished, or None before the first one."""
        with Session(self._engine) as session:
            row = session.get(SpottedCollectionRow, COLLECTION_ROW_ID)
            return row.finished_at if row else None


def _row(post: StoredPost) -> SpottedPostRow:
    return SpottedPostRow(
        channel=post.channel,
        number=post.number,
        published_at=post.published_at,
        text=post.text,
        media=post.media.value,
    )


def _stored(row: SpottedPostRow) -> StoredPost:
    return StoredPost(
        channel=row.channel,
        number=row.number,
        published_at=row.published_at,
        text=row.text,
        media=SpottedMedia(row.media),
    )
