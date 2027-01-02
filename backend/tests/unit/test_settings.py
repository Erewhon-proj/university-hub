"""Tests of the settings read from the environment."""

from datetime import timedelta
from pathlib import Path

import pytest
from pydantic import ValidationError

from hub_backend.core.settings import Settings

SETTING_VARIABLES = (
    "HUB_INDEX_FOLDER",
    "HUB_DATABASE_PATH",
    "HUB_NEWS_REFRESH_INTERVAL",
    "HUB_COLLECT_NEWS",
    "HUB_COURSES_REFRESH_INTERVAL",
    "HUB_COLLECT_COURSES",
)


def test_settings_without_configuration_use_the_repository_and_collect_everything(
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
    assert settings.courses_refresh_interval == timedelta(days=1)
    assert settings.collect_courses is True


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
        pytest.param(
            "HUB_COURSES_REFRESH_INTERVAL",
            "P2D",
            "courses_refresh_interval",
            timedelta(days=2),
            id="courses_every_two_days",
        ),
        pytest.param("HUB_COLLECT_COURSES", "false", "collect_courses", False, id="no_courses"),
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


@pytest.mark.parametrize("value", ["PT0S", "-PT1H"])
@pytest.mark.parametrize(
    "variable",
    [
        "HUB_NEWS_REFRESH_INTERVAL",
        "HUB_COURSES_REFRESH_INTERVAL",
        "HUB_SPOTTED_REFRESH_INTERVAL",
    ],
)
def test_settings_refuse_an_interval_that_leaves_no_pause(
    monkeypatch: pytest.MonkeyPatch, variable: str, value: str
) -> None:
    # arrange
    monkeypatch.setenv(variable, value)

    # act
    with pytest.raises(ValidationError) as caught:
        Settings()

    # assert
    assert "greater than 0" in str(caught.value)
