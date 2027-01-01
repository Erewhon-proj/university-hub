"""Tests of the list of the Spotted channels, and of its filter by the index."""

import copy
from pathlib import Path
from typing import Any

import pytest

from hub_backend.collectors.spotted_channels import SPOTTED_CHANNELS, channels_in_index
from hub_backend.models.index import University
from hub_backend.repositories.index_files import load_index
from hub_backend.services.spotted import SpottedChannelEntry

INDEX_FOLDER = Path(__file__).parents[3] / "index"
DMI_CHANNEL = SpottedChannelEntry(
    username="Spotted_DMI",
    bot="Spotted_DMI_bot",
    name="Spotted DMI",
    university="unict",
    department="dmi",
)
UNIVERSITY_CHANNEL = SpottedChannelEntry(
    username="Spotted_Unict",
    bot="Spotted_Unict_bot",
    name="Spotted Unict",
    university="unict",
    department=None,
)


def university(
    university_data: dict[str, Any], university_id: str, department_id: str
) -> University:
    """The sample university with this id, and its only department with this id."""
    data = copy.deepcopy(university_data)
    data["id"] = university_id
    data["departments"][0]["id"] = department_id
    return University.model_validate(data)


def test_list_starts_with_the_channel_of_the_dmi() -> None:
    # arrange
    # act
    channels = SPOTTED_CHANNELS

    # assert
    assert channels == (DMI_CHANNEL,)


def test_committed_index_reads_the_channel_of_the_dmi() -> None:
    # arrange
    universities = load_index(INDEX_FOLDER)

    # act
    channels = channels_in_index(SPOTTED_CHANNELS, universities)

    # assert
    assert channels == [DMI_CHANNEL]


@pytest.mark.parametrize(
    ("university_id", "department_id", "channel", "kept"),
    [
        pytest.param("unict", "dmi", DMI_CHANNEL, True, id="department_in_the_index"),
        pytest.param("unict", "dieei", DMI_CHANNEL, False, id="department_missing"),
        pytest.param("polito", "dmi", DMI_CHANNEL, False, id="university_missing"),
        pytest.param("unict", "dieei", UNIVERSITY_CHANNEL, True, id="whole_university"),
        pytest.param("polito", "dieei", UNIVERSITY_CHANNEL, False, id="whole_university_missing"),
    ],
)
def test_channel_is_read_only_when_its_place_is_in_the_index(
    university_data: dict[str, Any],
    university_id: str,
    department_id: str,
    channel: SpottedChannelEntry,
    kept: bool,
) -> None:
    # arrange
    universities = [university(university_data, university_id, department_id)]

    # act
    channels = channels_in_index([channel], universities)

    # assert
    assert channels == ([channel] if kept else [])
