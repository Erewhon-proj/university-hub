"""Tests of the university service, with a fake repository instead of the files."""

from typing import Any

import pytest

from hub_backend.models.index import University
from hub_backend.services.universities import UniversityService


class SpyRepository:
    """Returns the given universities and counts how many times they are read."""

    def __init__(self, universities: list[University]) -> None:
        self.universities = universities
        self.reads = 0

    def load_all(self) -> list[University]:
        self.reads += 1
        return self.universities


@pytest.fixture
def repository(university_data: dict[str, Any]) -> SpyRepository:
    """Repository with two universities, not in alphabetical order."""
    return SpyRepository(
        [
            University.model_validate(university_data | {"id": "south"}),
            University.model_validate(university_data | {"id": "north"}),
        ]
    )


def test_list_all_keeps_the_order_of_the_repository(repository: SpyRepository) -> None:
    # arrange
    service = UniversityService(repository)

    # act
    universities = service.list_all()

    # assert
    assert [university.id for university in universities] == ["south", "north"]


@pytest.mark.parametrize(
    "university_id",
    [
        pytest.param("south", id="first"),
        pytest.param("north", id="last"),
    ],
)
def test_find_with_a_known_id_returns_that_university(
    repository: SpyRepository, university_id: str
) -> None:
    # arrange
    service = UniversityService(repository)

    # act
    university = service.find(university_id)

    # assert
    assert university is not None
    assert university.id == university_id


@pytest.mark.parametrize(
    "university_id",
    [
        pytest.param("west", id="unknown"),
        pytest.param("South", id="different_case"),
        pytest.param("", id="empty"),
    ],
)
def test_find_with_an_unknown_id_returns_none(
    repository: SpyRepository, university_id: str
) -> None:
    # arrange
    service = UniversityService(repository)

    # act
    university = service.find(university_id)

    # assert
    assert university is None


def test_service_reads_the_repository_only_once(repository: SpyRepository) -> None:
    # arrange
    service = UniversityService(repository)

    # act
    service.list_all()
    service.list_all()
    service.find("south")

    # assert
    assert repository.reads == 1
