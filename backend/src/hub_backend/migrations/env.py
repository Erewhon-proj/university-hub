"""How Alembic reaches the database: the connection of the backend, or the URL of alembic.ini."""

from alembic import context
from sqlalchemy import Connection, engine_from_config, pool

from hub_backend.repositories.news_tables import Base

config = context.config


def run_on(connection: Connection) -> None:
    # SQLite cannot alter most columns, so a change rebuilds the table ("batch" mode).
    context.configure(connection=connection, target_metadata=Base.metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


given: Connection | None = config.attributes.get("connection")
if given is not None:
    run_on(given)
else:
    engine = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with engine.connect() as connection:
        run_on(connection)
    engine.dispose()
