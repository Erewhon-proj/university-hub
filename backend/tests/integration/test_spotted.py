"""Tests of the Spotted route, from the database, and from mocked Telegram through a collection."""

import json
import time
from datetime import UTC, datetime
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
from hub_backend.models.spotted import SpottedMedia
from hub_backend.repositories.database import create_database_engine, upgrade_database
from hub_backend.repositories.spotted_database import SqlSpottedRepository
from hub_backend.services.spotted import StoredPost

ROUTE = "/v1/departments/{}/spotted"
NOW = datetime(2026, 12, 29, 12, 0, tzinfo=UTC)
CHANNEL_URL = "https://t.me/s/Spotted_DMI"
COLLECTION_DEADLINE_SECONDS = 10


@pytest.fixture(autouse=True)
def no_waits(monkeypatch: pytest.MonkeyPatch) -> None:
    """The clients make no waits, and the clock is on a fixed day."""
    client_without_waiting = partial(PoliteClient, monotonic=lambda: 0.0, sleep=lambda _: None)
    monkeypatch.setattr("hub_backend.main.PoliteClient", client_without_waiting)
    monkeypatch.setattr("hub_backend.main.utc_now", lambda: NOW)


@pytest.fixture
def university_data(university_data: dict[str, Any]) -> dict[str, Any]:
    """The university of Catania with the DMI and the DIEEI."""
    dmi = {**university_data["departments"][0], "id": "dmi"}
    dieei = {**dmi, "id": "dieei"}
    return {**university_data, "id": "unict", "departments": [dmi, dieei]}


@pytest.fixture
def index_folder(tmp_path: Path, university_data: dict[str, Any]) -> Path:
    """Index folder with that university, in the file named after its id."""
    folder = tmp_path / "index"
    (folder / "universities").mkdir(parents=True)
    file = folder / "universities" / "unict.json"
    file.write_text(json.dumps(university_data), encoding="utf-8")
    return folder


@pytest.fixture
def catalogue_folder(catalogue_folder: Path) -> Path:
    """The catalogue of that university, with the Spotted channel of the DMI and another channel."""
    channel = {
        "department": "dmi",
        "platform": "telegram",
        "form": "channel",
        "category": "activities",
        "official": False,
        "maintainer": "UNICT Devs",
    }
    catalogue = {
        "channels": [
            {
                **channel,
                "id": "spotted-dmi",
                "name": {"it": "Spotted DMI", "en": "Spotted DMI"},
                "url": "https://t.me/Spotted_DMI",
                "spottedBot": "https://t.me/Spotted_DMI_bot",
            },
            {
                **channel,
                "id": "ask-dmi",
                "name": {"it": "Ask DMI", "en": "Ask DMI"},
                "url": "https://t.me/Ask_DMI",
            },
        ]
    }
    (catalogue_folder / "unict.json").write_text(json.dumps(catalogue), encoding="utf-8")
    return catalogue_folder


def store(database: Path, *posts: StoredPost) -> None:
    """Put posts in the database file, as a past collection would have."""
    engine = create_database_engine(database)
    upgrade_database(engine)
    repository = SqlSpottedRepository(engine)
    repository.replace_window("Spotted_DMI", posts, NOW)
    repository.finish_collection(NOW)
    engine.dispose()


def post(number: int, day: int, media: SpottedMedia = SpottedMedia.NONE) -> StoredPost:
    return StoredPost(
        channel="Spotted_DMI",
        number=number,
        published_at=datetime(2026, 12, day, 9, 0, tzinfo=UTC),
        text="" if media is SpottedMedia.PHOTO else "Invented post",
        media=media,
    )


def old_post(number: int) -> StoredPost:
    """A post published more than 30 days before the fixed day of the tests."""
    return StoredPost(
        channel="Spotted_DMI",
        number=number,
        published_at=datetime(2026, 11, 1, 9, 0, tzinfo=UTC),
        text="Invented old post",
        media=SpottedMedia.NONE,
    )


def test_department_gets_its_channel_and_posts_newest_first_in_camel_case(
    settings: Settings,
) -> None:
    # arrange
    store(settings.database_path, post(1, 20), post(2, 22, SpottedMedia.PHOTO))

    # act
    with TestClient(create_app(settings)) as client:
        response = client.get(ROUTE.format("dmi"))

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {
        "channels": [
            {
                "username": "Spotted_DMI",
                "name": {"it": "Spotted DMI", "en": "Spotted DMI"},
                "department": "dmi",
                "url": "https://t.me/Spotted_DMI",
                "botUrl": "https://t.me/Spotted_DMI_bot",
            }
        ],
        "posts": [
            {
                "channel": "Spotted_DMI",
                "number": 2,
                "publishedAt": "2026-12-22T09:00:00Z",
                "url": "https://t.me/Spotted_DMI/2",
                "text": "",
                "media": "photo",
            },
            {
                "channel": "Spotted_DMI",
                "number": 1,
                "publishedAt": "2026-12-20T09:00:00Z",
                "url": "https://t.me/Spotted_DMI/1",
                "text": "Invented post",
                "media": "none",
            },
        ],
        "collectedAt": "2026-12-29T12:00:00Z",
    }


def test_department_without_spotted_gets_empty_lists(client: TestClient) -> None:
    # arrange
    # act
    response = client.get(ROUTE.format("dieei"))

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"channels": [], "posts": [], "collectedAt": None}


def test_unknown_department_is_not_found(client: TestClient) -> None:
    # arrange
    # act
    response = client.get(ROUTE.format("unknown"))

    # assert
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.json() == {"detail": "Department 'unknown' not found"}


def test_start_deletes_the_old_posts_even_with_the_collection_off(settings: Settings) -> None:
    # arrange
    store(settings.database_path, post(1, 20), old_post(2))

    # act
    with TestClient(create_app(settings)):
        pass

    # assert
    engine = create_database_engine(settings.database_path)
    kept = SqlSpottedRepository(engine).posts_of({"Spotted_DMI"}, datetime.min.replace(tzinfo=UTC))
    engine.dispose()
    assert [item.number for item in kept] == [1]


def test_before_the_first_collection_the_posts_are_empty(client: TestClient) -> None:
    # arrange
    # act
    response = client.get(ROUTE.format("dmi"))

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["posts"] == []
    assert response.json()["collectedAt"] is None


def wait_for_a_collection(client: TestClient) -> dict[str, Any]:
    """Ask for the posts until a collection has finished, within a deadline."""
    deadline = time.monotonic() + COLLECTION_DEADLINE_SECONDS
    while time.monotonic() < deadline:
        body: dict[str, Any] = client.get(ROUTE.format("dmi")).json()
        if body["collectedAt"] is not None:
            return body
        time.sleep(0.05)
    raise AssertionError("no collection finished in time")


@respx.mock
def test_collection_at_start_reads_the_channel_back_to_the_start_of_the_window(
    settings: Settings, recorded_pages: Path
) -> None:
    # arrange
    spotted = recorded_pages / "spotted"
    respx.get(CHANNEL_URL, params={"before": "105"}).respond(
        text=(spotted / "channel_older.html").read_text(encoding="utf-8")
    )
    respx.get(CHANNEL_URL).respond(
        text=(spotted / "channel_newest.html").read_text(encoding="utf-8")
    )
    collecting = settings.model_copy(update={"collect_spotted": True})

    # act
    with TestClient(create_app(collecting)) as client:
        collected = wait_for_a_collection(client)

    # assert
    assert [item["number"] for item in collected["posts"]] == [109, 108, 107, 106, 105, 103]
    assert [item["media"] for item in collected["posts"][:5]] == [
        "other",
        "other",
        "video",
        "photo",
        "none",
    ]
