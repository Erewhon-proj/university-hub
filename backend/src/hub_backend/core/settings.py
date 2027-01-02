"""Backend settings, read from environment variables with the prefix `HUB_`."""

from datetime import timedelta
from pathlib import Path
from typing import Annotated

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# A collection that repeats with no pause would never stop reading its source.
RefreshInterval = Annotated[timedelta, Field(gt=timedelta(0))]


class Settings(BaseSettings):
    """Every setting has a default, so the backend starts with no configuration."""

    model_config = SettingsConfigDict(env_prefix="HUB_")

    app_name: str = "University Hub"
    # Relative to `backend/`, the folder where every command runs.
    index_folder: Path = Path("../index")
    # The SQLite file that keeps the collected data across restarts, also relative to `backend/`.
    database_path: Path = Path("hub.sqlite3")
    # Time between two collections of the news. The sites drop a notice from their lists once its
    # date has passed, and students expect a notice soon after it appears. A collection takes a few
    # minutes, because of the delay between pages. An ISO 8601 duration such as `PT1H` is accepted.
    news_refresh_interval: RefreshInterval = timedelta(minutes=15)
    # Off in the tests, so that starting the backend never contacts the sites.
    collect_news: bool = True
    # Age at which the subjects and the exam dates of a degree course are read again. They rarely
    # change, and reading every course takes some minutes.
    courses_refresh_interval: RefreshInterval = timedelta(days=1)
    # Off in the tests, so that starting the backend never contacts the sites.
    collect_courses: bool = True
    # Relative to `backend/`, like the index.
    catalogue_folder: Path = Path("catalogue")
    # Time between two collections of the Spotted posts. Posts appear and disappear within
    # minutes, and one collection reads only a few pages.
    spotted_refresh_interval: RefreshInterval = timedelta(minutes=15)
    # Off in the tests, so that starting the backend never contacts Telegram.
    collect_spotted: bool = True
