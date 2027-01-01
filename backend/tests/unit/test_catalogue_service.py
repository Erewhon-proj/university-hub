"""Tests of the catalogue service: which entries a department shows."""

from collections.abc import Sequence
from typing import Any

import pytest

from hub_backend.models.catalogue import (
    CatalogueFile,
    ChannelCategory,
    ServiceCategory,
)
from hub_backend.models.index import University
from hub_backend.services.catalogue import CatalogueService


class FakeCatalogueRepository:
    """Gives the catalogues it was built with, whatever the universities."""

    def __init__(self, catalogues: dict[str, CatalogueFile]) -> None:
        self._catalogues = catalogues

    def load_for(self, universities: Sequence[University]) -> dict[str, CatalogueFile]:
        """Return the catalogues given to the constructor."""
        return self._catalogues


def department(department_id: str) -> dict[str, Any]:
    """A department of the sample index with this id."""
    return {
        "id": department_id,
        "name": {"it": department_id},
        "shortName": department_id.upper(),
        "info": {"address": "Via Roma 2", "website": "https://dept.example.org"},
    }


@pytest.fixture
def universities(university_data: dict[str, Any]) -> list[University]:
    """`sample` with the departments `math` and `physics`, and `other` with `law`."""
    sample = university_data | {"departments": [department("math"), department("physics")]}
    other = university_data | {"id": "other", "departments": [department("law")]}
    return [University.model_validate(sample), University.model_validate(other)]


def service_for(
    catalogue_data: dict[str, Any], universities: list[University], university_id: str = "sample"
) -> CatalogueService:
    """A service with the sample catalogue as the catalogue of `university_id`."""
    catalogues = {university_id: CatalogueFile.model_validate(catalogue_data)}
    return CatalogueService(FakeCatalogueRepository(catalogues), universities)


@pytest.mark.parametrize(
    ("department_id", "service_ids", "channel_ids"),
    [
        pytest.param("math", ["elections", "news"], ["site", "math-bot"], id="own_department"),
        pytest.param("physics", ["elections"], ["site"], id="other_department"),
    ],
)
def test_department_gets_the_university_entries_and_its_own(
    catalogue_data: dict[str, Any],
    universities: list[University],
    department_id: str,
    service_ids: list[str],
    channel_ids: list[str],
) -> None:
    # arrange
    service = service_for(catalogue_data, universities)

    # act
    services = service.services(department_id, None)
    channels = service.channels(department_id, None)

    # assert
    assert services is not None and channels is not None
    assert [entry.id for entry in services] == service_ids
    assert [entry.id for entry in channels] == channel_ids


def test_category_keeps_only_its_entries(
    catalogue_data: dict[str, Any], universities: list[University]
) -> None:
    # arrange
    service = service_for(catalogue_data, universities)

    # act
    services = service.services("math", ServiceCategory.INFORMATION)
    channels = service.channels("math", ChannelCategory.UNIVERSITY)

    # assert
    assert services is not None and channels is not None
    assert [entry.id for entry in services] == ["news"]
    assert [entry.id for entry in channels] == ["site"]


def test_unknown_department_gives_none(
    catalogue_data: dict[str, Any], universities: list[University]
) -> None:
    # arrange
    service = service_for(catalogue_data, universities)

    # act
    services = service.services("chemistry", None)
    channels = service.channels("chemistry", None)

    # assert
    assert services is None
    assert channels is None


def test_university_without_a_catalogue_gives_empty_lists(
    catalogue_data: dict[str, Any], universities: list[University]
) -> None:
    # arrange
    service = CatalogueService(FakeCatalogueRepository({}), universities)

    # act
    services = service.services("math", None)
    channels = service.channels("math", None)

    # assert
    assert services == []
    assert channels == []


def test_every_channel_comes_with_its_university_in_file_order(
    catalogue_data: dict[str, Any], universities: list[University]
) -> None:
    # arrange
    service = service_for(catalogue_data, universities)

    # act
    channels = service.every_channel()

    # assert
    assert [(university_id, channel.id) for university_id, channel in channels] == [
        ("sample", "site"),
        ("sample", "math-bot"),
    ]
