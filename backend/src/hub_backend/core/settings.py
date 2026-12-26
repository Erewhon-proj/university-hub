"""Backend settings, read from environment variables with the prefix `HUB_`."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Every setting has a default, so the backend starts with no configuration."""

    model_config = SettingsConfigDict(env_prefix="HUB_")

    app_name: str = "University Hub"
    # Relative to `backend/`, the folder where every command runs.
    index_folder: Path = Path("../index")
