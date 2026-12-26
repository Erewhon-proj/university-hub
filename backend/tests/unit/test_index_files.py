"""Tests of the index loader: the rules that need real files."""

import json
from pathlib import Path
from typing import Any

import pytest

from hub_backend.repositories.index_files import IndexFileRepository, InvalidIndexError, load_index


def write_university(folder: Path, name: str, data: dict[str, Any]) -> None:
    """Write a university file inside an index folder."""
    universities = folder / "universities"
    universities.mkdir(exist_ok=True)
    (universities / f"{name}.json").write_text(json.dumps(data), encoding="utf-8")


def test_load_index_with_a_copied_file_under_a_new_id_returns_both_sorted(
    tmp_path: Path, university_data: dict[str, Any]
) -> None:
    # arrange
    write_university(tmp_path, "sample", university_data)
    write_university(tmp_path, "another", university_data | {"id": "another"})

    # act
    universities = load_index(tmp_path)

    # assert
    assert [university.id for university in universities] == ["another", "sample"]


def test_load_index_with_broken_json_names_the_file(tmp_path: Path) -> None:
    # arrange
    (tmp_path / "universities").mkdir()
    (tmp_path / "universities" / "broken.json").write_text('{"id": ', encoding="utf-8")

    # act
    with pytest.raises(InvalidIndexError) as caught:
        load_index(tmp_path)

    # assert
    [problem] = caught.value.problems
    assert problem.startswith("broken.json: Invalid JSON")


def test_load_index_with_a_repeated_key_names_the_file_and_the_key(
    tmp_path: Path, university_data: dict[str, Any]
) -> None:
    # arrange
    write_university(tmp_path, "sample", university_data)
    file = tmp_path / "universities" / "sample.json"
    text = file.read_text(encoding="utf-8")
    file.write_text(text.replace('"city":', '"city": "Copied", "city":'), encoding="utf-8")

    # act
    with pytest.raises(InvalidIndexError) as caught:
        load_index(tmp_path)

    # assert
    assert caught.value.problems == [
        "sample.json: Invalid JSON: 'city' is repeated in the same object"
    ]


def test_load_index_with_a_file_name_different_from_the_id_is_rejected(
    tmp_path: Path, university_data: dict[str, Any]
) -> None:
    # arrange
    write_university(tmp_path, "other", university_data)

    # act
    with pytest.raises(InvalidIndexError) as caught:
        load_index(tmp_path)

    # assert
    assert caught.value.problems == ["other.json: id: 'sample' must match the file name"]


def test_load_index_without_files_is_rejected(tmp_path: Path) -> None:
    # arrange
    empty_folder = tmp_path

    # act
    with pytest.raises(InvalidIndexError) as caught:
        load_index(empty_folder)

    # assert
    assert "no university file" in str(caught.value)


def test_load_index_reports_the_problems_of_every_file_together(
    tmp_path: Path, university_data: dict[str, Any]
) -> None:
    # arrange
    write_university(tmp_path, "first", university_data | {"id": "first", "city": ""})
    write_university(tmp_path, "second", university_data | {"id": "second", "language": "en"})
    write_university(tmp_path, "sample", university_data)

    # act
    with pytest.raises(InvalidIndexError) as caught:
        load_index(tmp_path)

    # assert
    assert caught.value.problems == [
        "first.json: city: String should have at least 1 character",
        "second.json: name has no text in the main language 'en'",
    ]


def test_index_file_repository_loads_the_universities_of_its_folder(index_folder: Path) -> None:
    # arrange
    repository = IndexFileRepository(index_folder)

    # act
    universities = repository.load_all()

    # assert
    assert [university.id for university in universities] == ["sample"]
