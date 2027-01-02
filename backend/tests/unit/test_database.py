"""Tests of the database file, its migrations and the moments it stores."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import Engine, inspect, select
from sqlalchemy.exc import StatementError
from sqlalchemy.orm import Session

from hub_backend.repositories.database import (
    MIGRATIONS,
    create_database_engine,
    upgrade_database,
)
from hub_backend.repositories.news_tables import CollectionRow, UtcDateTime
from hub_backend.repositories.tables import Base


@pytest.fixture
def engine(tmp_path: Path) -> Iterator[Engine]:
    """A database in a folder that does not exist yet, upgraded to the last migration."""
    database = create_database_engine(tmp_path / "data" / "hub.sqlite3")
    upgrade_database(database)
    yield database
    database.dispose()


def test_upgrade_creates_the_tables(engine: Engine) -> None:
    # arrange
    # act
    tables = set(inspect(engine).get_table_names())

    # assert
    assert {
        "news",
        "collections",
        "spotted_posts",
        "spotted_collections",
        "course_copies",
        "alembic_version",
    } <= tables


def test_upgrade_twice_changes_nothing(engine: Engine) -> None:
    # arrange
    # act
    upgrade_database(engine)

    # assert
    assert {
        "news",
        "collections",
        "spotted_posts",
        "spotted_collections",
        "course_copies",
    } <= set(inspect(engine).get_table_names())


def test_models_and_migrations_agree(engine: Engine) -> None:
    # arrange
    with engine.connect() as connection:
        context = MigrationContext.configure(connection, opts={"render_as_batch": True})

        # act
        differences = compare_metadata(context, Base.metadata)

    # assert
    assert differences == []


@pytest.mark.parametrize(
    "moment",
    [
        pytest.param(datetime(2026, 12, 29, 10, 44, tzinfo=UTC), id="utc"),
        pytest.param(
            datetime(2026, 12, 29, 11, 44, tzinfo=timezone(timedelta(hours=1))), id="rome_winter"
        ),
    ],
)
def test_moment_is_read_back_as_the_same_moment_in_utc(engine: Engine, moment: datetime) -> None:
    # arrange
    with Session(engine) as session:
        session.add(CollectionRow(id=1, finished_at=moment))
        session.commit()

    # act
    with Session(engine) as session:
        stored = session.scalars(select(CollectionRow.finished_at)).one()

    # assert
    assert stored == moment
    assert stored.tzinfo is UTC


def test_moment_without_time_zone_is_refused(engine: Engine) -> None:
    # arrange
    with Session(engine) as session:
        session.add(CollectionRow(id=1, finished_at=datetime(2026, 12, 29, 10, 44)))

        # act
        # assert
        with pytest.raises(StatementError, match="without a time zone"):
            session.commit()


def test_command_line_upgrades_and_downgrades_the_file_of_its_url(tmp_path: Path) -> None:
    # arrange
    path = tmp_path / "cli.sqlite3"
    config = Config()
    config.set_main_option("script_location", MIGRATIONS)
    config.set_main_option("sqlalchemy.url", f"sqlite:///{path}")

    # act
    command.upgrade(config, "head")
    command.downgrade(config, "base")

    # assert
    database = create_database_engine(path)
    tables = set(inspect(database).get_table_names())
    database.dispose()
    assert tables == {"alembic_version"}


@pytest.mark.parametrize(
    "direction",
    [pytest.param("bind", id="written"), pytest.param("result", id="read")],
)
def test_empty_moment_stays_empty(engine: Engine, direction: str) -> None:
    # arrange
    moment = UtcDateTime()

    # act
    if direction == "bind":
        value = moment.process_bind_param(None, engine.dialect)
    else:
        value = moment.process_result_value(None, engine.dialect)

    # assert
    assert value is None


def test_stored_value_that_is_not_a_moment_is_refused(engine: Engine) -> None:
    # arrange
    moment = UtcDateTime()

    # act
    # assert
    with pytest.raises(TypeError, match="not a moment"):
        moment.process_result_value("2026-12-29", engine.dialect)
