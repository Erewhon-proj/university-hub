"""Tests of the contract export."""

import json
from pathlib import Path

import pytest

from hub_backend.export_openapi import export_openapi

COMMITTED_CONTRACT = Path(__file__).parents[2] / "openapi.json"


def test_export_openapi_matches_the_committed_contract(tmp_path: Path) -> None:
    # arrange
    output = tmp_path / "openapi.json"

    # act
    export_openapi(output)

    # assert
    exported = json.loads(output.read_text(encoding="utf-8"))
    assert exported == json.loads(COMMITTED_CONTRACT.read_text(encoding="utf-8"))


def test_export_openapi_ignores_the_environment(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # arrange
    output = tmp_path / "openapi.json"
    monkeypatch.setenv("HUB_APP_NAME", "Another name")

    # act
    export_openapi(output)

    # assert
    exported = json.loads(output.read_text(encoding="utf-8"))
    assert exported["info"]["title"] == "University Hub"


def test_export_openapi_does_not_need_the_index(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # arrange
    output = tmp_path / "openapi.json"
    monkeypatch.chdir(tmp_path)

    # act
    export_openapi(output)

    # assert
    exported = json.loads(output.read_text(encoding="utf-8"))
    assert "/v1/universities" in exported["paths"]


def test_export_openapi_requires_the_fields_that_are_always_in_the_answer(tmp_path: Path) -> None:
    # arrange
    output = tmp_path / "openapi.json"

    # act
    export_openapi(output)

    # assert
    schemas = json.loads(output.read_text(encoding="utf-8"))["components"]["schemas"]
    assert "backend" in schemas["UniversitySummary"]["required"]
    assert "degreeCourses" in schemas["Department"]["required"]
