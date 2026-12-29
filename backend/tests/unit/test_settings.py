"""Tests of the settings read from the environment."""

from datetime import timedelta
from pathlib import Path

import pytest

from hub_backend.core.settings import Settings

SETTING_VARIABLES = (
    "HUB_INDEX_FOLDER",
    "HUB_DATABASE_PATH",
    "HUB_NEWS_REFRESH_INTERVAL",
    "HUB_COLLECT_NEWS",
)


def test_settings_without_configuration_use_the_repository_and_collect_every_15_minutes(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # arrange
    for variable in SETTING_VARIABLES:
        monkeypatch.delenv(variable, raising=False)

    # act
    settings = Settings()

    # assert
    assert settings.index_folder == Path("../index")
    assert settings.database_path == Path("hub.sqlite3")
    assert settings.news_refresh_interval == timedelta(minutes=15)
    assert settings.collect_news is True


@pytest.mark.parametrize(
    ("variable", "value", "field", "expected"),
    [
        pytest.param(
            "HUB_INDEX_FOLDER", "/data/index", "index_folder", Path("/data/index"), id="index"
        ),
        pytest.param(
            "HUB_DATABASE_PATH",
            "/data/hub.sqlite3",
            "database_path",
            Path("/data/hub.sqlite3"),
            id="database",
        ),
        pytest.param(
            "HUB_NEWS_REFRESH_INTERVAL",
            "P2D",
            "news_refresh_interval",
            timedelta(days=2),
            id="every_two_days",
        ),
        pytest.param("HUB_COLLECT_NEWS", "false", "collect_news", False, id="no_collection"),
    ],
)
def test_settings_read_each_value_from_the_environment(
    monkeypatch: pytest.MonkeyPatch, variable: str, value: str, field: str, expected: object
) -> None:
    # arrange
    monkeypatch.setenv(variable, value)

    # act
    settings = Settings()

    # assert
    assert getattr(settings, field) == expected
