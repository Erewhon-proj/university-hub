"""Tests of the two index commands: schema export and check."""

import json
from pathlib import Path

import pytest

from hub_backend.check_index import check_index
from hub_backend.export_index_schema import export_index_schema


def test_export_index_schema_writes_the_names_used_in_the_files(tmp_path: Path) -> None:
    # arrange
    output = tmp_path / "schema.json"

    # act
    export_index_schema(output)

    # assert
    schema = json.loads(output.read_text(encoding="utf-8"))
    assert {"$schema", "shortName", "departments"} <= schema["properties"].keys()
    assert schema["additionalProperties"] is False


def test_export_index_schema_rejects_wrong_languages_and_websites(tmp_path: Path) -> None:
    # arrange
    output = tmp_path / "schema.json"

    # act
    export_index_schema(output)

    # assert
    schema = json.loads(output.read_text(encoding="utf-8"))
    assert schema["properties"]["name"]["additionalProperties"] is False
    assert schema["$defs"]["InfoSheet"]["properties"]["website"]["pattern"] == "^https://"


def test_check_index_with_a_valid_index_returns_zero(
    index_folder: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    # arrange
    expected_output = "Valid universities: 1\n"

    # act
    exit_code = check_index(index_folder)

    # assert
    assert exit_code == 0
    assert capsys.readouterr().out == expected_output


def test_check_index_with_an_invalid_index_prints_the_problem_and_returns_one(
    index_folder: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    # arrange
    (index_folder / "universities" / "broken.json").write_text("{", encoding="utf-8")

    # act
    exit_code = check_index(index_folder)

    # assert
    assert exit_code == 1
    assert capsys.readouterr().err.startswith("broken.json: Invalid JSON")


def test_check_index_without_a_folder_checks_the_one_in_the_settings(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    # arrange
    empty_folder = tmp_path / "empty"
    monkeypatch.setenv("HUB_INDEX_FOLDER", str(empty_folder))

    # act
    exit_code = check_index()

    # assert
    assert exit_code == 1
    assert str(empty_folder) in capsys.readouterr().err
