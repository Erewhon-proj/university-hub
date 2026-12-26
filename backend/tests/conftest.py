"""Fixtures shared by every test."""

import json
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from hub_backend.core.settings import Settings
from hub_backend.main import create_app


@pytest.fixture
def settings(index_folder: Path) -> Settings:
    """Settings for tests. Override this fixture in a test module to change them."""
    return Settings(app_name="Test Hub", index_folder=index_folder)


@pytest.fixture
def app(settings: Settings) -> FastAPI:
    """Application built with the test settings."""
    return create_app(settings)


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    """HTTP client that calls the application without a network."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def recorded_pages() -> Path:
    """Folder of the recorded pages of external sites."""
    return Path(__file__).parent / "fixtures"


@pytest.fixture
def university_data() -> dict[str, Any]:
    """Smallest valid university, as read from its JSON file. Each test gets a new copy."""
    return {
        "id": "sample",
        "name": {"it": "Università di Esempio"},
        "shortName": "UNIES",
        "city": "Esempio",
        "language": "it",
        "accent": {"light": "#112233", "dark": "#aabbcc"},
        "info": {"address": "Via Roma 1", "website": "https://www.example.org"},
        "departments": [
            {
                "id": "math",
                "name": {"it": "Matematica"},
                "shortName": "MAT",
                "info": {"address": "Via Roma 2", "website": "https://math.example.org"},
            }
        ],
    }


@pytest.fixture
def index_folder(tmp_path: Path, university_data: dict[str, Any]) -> Path:
    """Index folder with one valid university."""
    (tmp_path / "universities").mkdir()
    file = tmp_path / "universities" / "sample.json"
    file.write_text(json.dumps(university_data), encoding="utf-8")
    return tmp_path
