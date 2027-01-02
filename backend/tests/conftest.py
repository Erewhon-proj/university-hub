"""Fixtures shared by every test."""

import json
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from hub_backend.core.settings import Settings
from hub_backend.main import create_app
from hub_backend.models.news import NewsLink, NewsType, PageKind
from hub_backend.services.news import StoredNews


@pytest.fixture(autouse=True)
def isolated_environment(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    """Every test, even one that starts the backend on the real index, stays off the sites and
    off Telegram.

    The settings read these variables for every field that a test does not pass itself.
    """
    monkeypatch.setenv("HUB_COLLECT_NEWS", "false")
    monkeypatch.setenv("HUB_COLLECT_SPOTTED", "false")
    monkeypatch.setenv("HUB_COLLECT_COURSES", "false")
    monkeypatch.setenv("HUB_DATABASE_PATH", str(tmp_path / "test.sqlite3"))


@pytest.fixture
def settings(index_folder: Path, catalogue_folder: Path) -> Settings:
    """Settings for tests. Override this fixture in a test module to change them."""
    return Settings(
        app_name="Test Hub", index_folder=index_folder, catalogue_folder=catalogue_folder
    )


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


@pytest.fixture
def dmi_index_folder(tmp_path: Path, university_data: dict[str, Any]) -> Path:
    """Index folder with the University of Catania and two courses of its DMI, L-31 and LM-18."""
    courses = [
        {
            "id": course_id,
            "name": {"it": "Informatica"},
            "level": level,
            "website": f"https://web.dmi.unict.it/corsi/{course_id}",
        }
        for course_id, level in (("l-31", "bachelor"), ("lm-18", "master"))
    ]
    dmi = {**university_data["departments"][0], "id": "dmi", "degreeCourses": courses}
    catania = {**university_data, "id": "unict", "departments": [dmi]}
    folder = tmp_path / "dmi-index"
    (folder / "universities").mkdir(parents=True)
    file = folder / "universities" / "unict.json"
    file.write_text(json.dumps(catania), encoding="utf-8")
    return folder


@pytest.fixture
def sample_news() -> StoredNews:
    """A stored news item of the DMI feed. Change its fields with `dataclasses.replace`."""
    return StoredNews(
        url="https://web.dmi.unict.it/it/notizie/avviso",
        source_key="dmi/it/notizie.xml",
        kind=PageKind.FEED,
        rank=1,
        department="dmi",
        courses=(),
        title="Avviso",
        published_at=datetime(2026, 12, 21, 8, 0, tzinfo=UTC),
        type=NewsType.OTHER,
        author=None,
        paragraphs=("Testo dell'avviso.",),
        links=(NewsLink(text="Bando", url="https://web.dmi.unict.it/bando.pdf"),),
        language="it",
        duplicate_of=None,
        first_seen_at=datetime(2026, 12, 21, 9, 0, tzinfo=UTC),
    )


@pytest.fixture
def catalogue_folder(tmp_path: Path) -> Path:
    """Empty catalogue folder: a test that needs a catalogue writes its file here."""
    folder = tmp_path / "catalogue"
    folder.mkdir()
    return folder


@pytest.fixture
def catalogue_data() -> dict[str, Any]:
    """Smallest catalogue of the sample university with one entry of each place and kind.

    Each test gets a new copy.
    """
    text = {"it": "Testo", "en": "Text"}
    return {
        "services": [
            {
                "id": "elections",
                "name": {"it": "Elezioni", "en": "Elections"},
                "description": text,
                "category": "representation",
                "kind": "web",
                "author": "Community",
                "url": "https://elections.example.org",
            },
            {
                "id": "news",
                "department": "math",
                "name": {"it": "Notizie", "en": "News"},
                "description": text,
                "category": "information",
                "kind": "native",
                "author": "Community",
                "module": "news",
            },
        ],
        "channels": [
            {
                "id": "site",
                "name": {"it": "Sito dell'ateneo", "en": "University site"},
                "platform": "website",
                "form": "site",
                "category": "university",
                "official": True,
                "maintainer": "Università di Esempio",
                "url": "https://www.example.org",
            },
            {
                "id": "math-bot",
                "department": "math",
                "name": {"it": "Bot di Matematica", "en": "Maths bot"},
                "platform": "telegram",
                "form": "bot",
                "category": "department",
                "official": False,
                "maintainer": "Community",
                "url": "https://t.me/example_bot",
            },
        ],
    }
