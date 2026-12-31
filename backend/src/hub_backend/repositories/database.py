"""The SQLite database of the backend, and the migrations that keep its tables up to date."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, create_engine

# A package resource, so the migrations are found in the installed package as well.
MIGRATIONS = "hub_backend:migrations"


def create_database_engine(path: Path) -> Engine:
    """Open the database file at `path`, creating its folder if needed.

    The engine is shared by the requests and by the background collection, which run in
    different threads.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    return create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})


def upgrade_database(engine: Engine) -> None:
    """Apply every migration the database does not have yet."""
    config = Config()
    config.set_main_option("script_location", MIGRATIONS)
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
