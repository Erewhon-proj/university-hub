"""Tests of the catalogue loader: the rules that need real files."""

import json
from pathlib import Path
from typing import Any

import pytest

from hub_backend.models.index import University
from hub_backend.repositories.catalogue_files import (
    CatalogueFileRepository,
    InvalidCatalogueError,
    load_catalogues,
)


@pytest.fixture
def universities(university_data: dict[str, Any]) -> list[University]:
    """The sample university, with its department `math`, and `other`, with `law`."""
    law = university_data["departments"][0] | {"id": "law", "shortName": "LAW"}
    other = university_data | {"id": "other", "departments": [law]}
    return [University.model_validate(university_data), University.model_validate(other)]


def write_catalogue(folder: Path, name: str, data: dict[str, Any]) -> None:
    """Write a catalogue file inside a catalogue folder."""
    (folder / f"{name}.json").write_text(json.dumps(data), encoding="utf-8")


def test_load_catalogues_reads_the_file_of_each_university_that_has_one(
    catalogue_folder: Path, universities: list[University], catalogue_data: dict[str, Any]
) -> None:
    # arrange
    write_catalogue(catalogue_folder, "sample", catalogue_data)

    # act
    catalogues = CatalogueFileRepository(catalogue_folder).load_for(universities)

    # assert
    assert list(catalogues) == ["sample"]
    assert [service.id for service in catalogues["sample"].services] == ["elections", "news"]


def test_load_catalogues_ignores_a_file_of_a_university_not_in_the_index(
    catalogue_folder: Path, universities: list[University]
) -> None:
    # arrange
    (catalogue_folder / "elsewhere.json").write_text('{"id": ', encoding="utf-8")

    # act
    catalogues = load_catalogues(catalogue_folder, universities)

    # assert
    assert catalogues == {}


def test_load_catalogues_without_the_folder_names_it(
    tmp_path: Path, universities: list[University]
) -> None:
    # arrange
    folder = tmp_path / "missing"

    # act
    with pytest.raises(InvalidCatalogueError) as caught:
        load_catalogues(folder, universities)

    # assert
    assert caught.value.problems == [f"no catalogue folder at {folder}"]


@pytest.mark.parametrize(
    ("content", "problem"),
    [
        pytest.param('{"services": ', "sample.json: Invalid JSON", id="broken_json"),
        pytest.param(
            '{"services": [], "services": []}',
            "sample.json: Invalid JSON: 'services' is repeated in the same object",
            id="repeated_key",
        ),
        pytest.param('{"services": {}}', "sample.json: services: Input should be", id="wrong_type"),
    ],
)
def test_load_catalogues_with_a_wrong_file_names_the_file(
    catalogue_folder: Path, universities: list[University], content: str, problem: str
) -> None:
    # arrange
    (catalogue_folder / "sample.json").write_text(content, encoding="utf-8")

    # act
    with pytest.raises(InvalidCatalogueError) as caught:
        load_catalogues(catalogue_folder, universities)

    # assert
    [found] = caught.value.problems
    assert found.startswith(problem)


@pytest.mark.parametrize("field", ["services", "channels"])
def test_load_catalogues_with_an_unknown_department_names_the_entry(
    catalogue_folder: Path,
    universities: list[University],
    catalogue_data: dict[str, Any],
    field: str,
) -> None:
    # arrange
    entry = catalogue_data[field][1]
    entry["department"] = "physics"
    write_catalogue(catalogue_folder, "sample", catalogue_data)

    # act
    with pytest.raises(InvalidCatalogueError) as caught:
        load_catalogues(catalogue_folder, universities)

    # assert
    assert caught.value.problems == [
        f"sample.json: {field}.{entry['id']}.department: 'physics' is not a department of 'sample'"
    ]


def test_load_catalogues_reports_the_problems_of_every_file_together(
    catalogue_folder: Path, universities: list[University]
) -> None:
    # arrange
    (catalogue_folder / "sample.json").write_text("[", encoding="utf-8")
    (catalogue_folder / "other.json").write_text('{"channels": 1}', encoding="utf-8")

    # act
    with pytest.raises(InvalidCatalogueError) as caught:
        load_catalogues(catalogue_folder, universities)

    # assert
    problems = caught.value.problems
    assert [problem.split(":")[0] for problem in problems] == ["sample.json", "other.json"]
    assert str(caught.value) == "\n".join(problems)


def test_load_catalogues_with_a_department_id_in_two_universities_names_it(
    catalogue_folder: Path, university_data: dict[str, Any]
) -> None:
    # arrange
    universities = [
        University.model_validate(university_data),
        University.model_validate(university_data | {"id": "other"}),
    ]

    # act
    with pytest.raises(InvalidCatalogueError) as caught:
        load_catalogues(catalogue_folder, universities)

    # assert
    assert caught.value.problems == [
        "department 'math' is in more than one university: sample, other"
    ]
