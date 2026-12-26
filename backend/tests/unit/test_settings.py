"""Tests of the settings read from the environment."""

from pathlib import Path

import pytest

from hub_backend.core.settings import Settings


def test_settings_without_configuration_use_the_index_of_the_repository(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # arrange
    monkeypatch.delenv("HUB_INDEX_FOLDER", raising=False)

    # act
    settings = Settings()

    # assert
    assert settings.index_folder == Path("../index")


def test_settings_read_the_index_folder_from_the_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # arrange
    folder = Path("/data/index")
    monkeypatch.setenv("HUB_INDEX_FOLDER", str(folder))

    # act
    settings = Settings()

    # assert
    assert settings.index_folder == folder
