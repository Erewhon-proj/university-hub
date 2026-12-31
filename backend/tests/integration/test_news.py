"""Tests of the news route, from the database, and from mocked sites through the collection."""

import json
import time
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from functools import partial
from pathlib import Path
from typing import Any

import pytest
import respx
from fastapi import status
from fastapi.testclient import TestClient

from hub_backend.core.polite_client import PoliteClient
from hub_backend.core.settings import Settings
from hub_backend.main import create_app
from hub_backend.repositories.database import create_database_engine, upgrade_database
from hub_backend.repositories.news_database import SqlNewsRepository
from hub_backend.services.news import TEXT_ON_THE_OFFICIAL_PAGE, StoredNews

ROUTE = "/v1/departments/{}/news"
NOW = datetime(2026, 12, 29, 12, 0, tzinfo=UTC)
COLLECTION_DEADLINE_SECONDS = 10


@pytest.fixture(autouse=True)
def no_waits(monkeypatch: pytest.MonkeyPatch) -> None:
    """The clients make no waits, and the clock is on a fixed day."""
    client_without_waiting = partial(PoliteClient, monotonic=lambda: 0.0, sleep=lambda _: None)
    monkeypatch.setattr("hub_backend.main.PoliteClient", client_without_waiting)
    monkeypatch.setattr("hub_backend.main.utc_now", lambda: NOW)


@pytest.fixture
def university_data(university_data: dict[str, Any]) -> dict[str, Any]:
    """The university of Catania with the DMI, which has the course L-31, and the DIEEI."""
    dmi = university_data["departments"][0]
    dmi["id"] = "dmi"
    dmi["degreeCourses"] = [
        {
            "id": "l-31",
            "name": {"it": "Informatica"},
            "level": "bachelor",
            "website": "https://web.dmi.unict.it/corsi/l-31",
        }
    ]
    dieei = {**dmi, "id": "dieei", "degreeCourses": []}
    return {**university_data, "id": "unict", "departments": [dmi, dieei]}


@pytest.fixture
def index_folder(tmp_path: Path, university_data: dict[str, Any]) -> Path:
    """Index folder with that university, in the file named after its id."""
    folder = tmp_path / "index"
    (folder / "universities").mkdir(parents=True)
    file = folder / "universities" / "unict.json"
    file.write_text(json.dumps(university_data), encoding="utf-8")
    return folder


def store(database: Path, *items: StoredNews) -> None:
    """Put news in the database file, as a past collection would have."""
    engine = create_database_engine(database)
    upgrade_database(engine)
    repository = SqlNewsRepository(engine)
    repository.save(items)
    repository.finish_collection(NOW)
    engine.dispose()


def test_department_gets_its_news_and_the_university_ones_in_camel_case(
    settings: Settings, sample_news: StoredNews
) -> None:
    # arrange
    store(
        settings.database_path,
        replace(sample_news, author="Teacher 1", courses=("l-31",)),
        replace(
            sample_news,
            url="https://www.unict.it/it/ateneo/news/chiusura",
            source_key="unict/it/ateneo/news",
            department=None,
            published_at=NOW,
        ),
        replace(sample_news, url="https://www.dieei.unict.it/x", department="dieei"),
    )

    # act
    with TestClient(create_app(settings)) as client:
        response = client.get(ROUTE.format("dmi"))

    # assert
    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert [item["url"] for item in body["news"]] == [
        "https://www.unict.it/it/ateneo/news/chiusura",
        sample_news.url,
    ]
    assert body["news"][1] == {
        "url": sample_news.url,
        "title": "Avviso",
        "publishedAt": "2026-12-21T08:00:00Z",
        "department": "dmi",
        "courses": ["l-31"],
        "type": "other",
        "author": "Teacher 1",
        "paragraphs": ["Testo dell'avviso."],
        "links": [{"text": "Bando", "url": "https://web.dmi.unict.it/bando.pdf"}],
        "language": "it",
    }
    assert datetime.fromisoformat(body["collectedAt"]) == NOW


def test_department_without_its_own_news_gets_those_of_the_university(
    settings: Settings, sample_news: StoredNews
) -> None:
    # arrange
    store(
        settings.database_path,
        sample_news,
        replace(sample_news, url="https://www.unict.it/u", department=None),
    )

    # act
    with TestClient(create_app(settings)) as client:
        response = client.get(ROUTE.format("dieei"))

    # assert
    assert [item["url"] for item in response.json()["news"]] == ["https://www.unict.it/u"]


def test_unknown_department_is_not_found(client: TestClient) -> None:
    # arrange
    # act
    response = client.get(ROUTE.format("dbt"))

    # assert
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.json() == {"detail": "Department 'dbt' not found"}


def test_before_the_first_collection_the_news_are_empty(client: TestClient) -> None:
    # arrange
    # act
    response = client.get(ROUTE.format("dmi"))

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"news": [], "collectedAt": None}


def mock_every_source(recorded_pages: Path) -> None:
    """Make every site answer with the recorded pages, every university item with the same one."""
    news = recorded_pages / "news"
    pages = {
        "https://www.unict.it/it/ateneo/news": "unict_list.html",
        "https://web.dmi.unict.it/it/notizie.xml": "dmi_feed.xml",
        "https://web.dmi.unict.it/tuttiglieventi": "dmi_events.html",
        "https://web.dmi.unict.it/it/news_international": "dmi_international.html",
        "https://web.dmi.unict.it/corsi/l-31/avvisi": "dmi_course_l-31.html",
        "https://web.dmi.unict.it/corsi/l-31/avvisi-docente": "dmi_teacher_l-31.html",
        "https://web.dmi.unict.it/corsi/l-31/avvisi-tirocini": "dmi_internships_l-31.html",
        "https://www.dieei.unict.it/it/notizie.xml": "dieei_feed.xml",
    }
    for url, name in pages.items():
        respx.get(url).respond(text=(news / name).read_text(encoding="utf-8"))
    item = (news / "unict_item.html").read_text(encoding="utf-8")
    respx.get(url__startswith="https://www.unict.it/it/ateneo/news/").respond(text=item)


def wait_for_a_collection(client: TestClient, department_id: str) -> dict[str, Any]:
    """Ask for the news until a collection has finished, within a deadline."""
    deadline = time.monotonic() + COLLECTION_DEADLINE_SECONDS
    while time.monotonic() < deadline:
        body: dict[str, Any] = client.get(ROUTE.format(department_id)).json()
        if body["collectedAt"] is not None:
            return body
        time.sleep(0.05)
    raise AssertionError("no collection finished in time")


@respx.mock
def test_collection_at_start_fills_the_database_and_a_restart_answers_without_sites(
    settings: Settings, recorded_pages: Path
) -> None:
    # arrange
    mock_every_source(recorded_pages)
    collecting = settings.model_copy(update={"collect_news": True})

    # act
    with TestClient(create_app(collecting)) as client:
        collected = wait_for_a_collection(client, "dmi")
    requests_of_the_collection = len(respx.calls)
    with TestClient(create_app(settings)) as client:
        after_restart = client.get(ROUTE.format("dmi")).json()

    # assert
    assert len(respx.calls) == requests_of_the_collection
    assert after_restart == collected
    news = collected["news"]
    assert {item["department"] for item in news} == {None, "dmi"}
    assert any(item["author"] == "Teacher 1" for item in news)
    assert all(
        datetime.fromisoformat(item["publishedAt"]) >= NOW - timedelta(days=180) for item in news
    )
    results = [item for item in news if item["title"].startswith("Risultati")]
    assert results
    assert all(item["paragraphs"] == [TEXT_ON_THE_OFFICIAL_PAGE] for item in results)
