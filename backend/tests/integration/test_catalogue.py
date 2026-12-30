"""Tests of the catalogue routes, from the catalogue file to the HTTP answer."""

import json
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from hub_backend.repositories.catalogue_files import InvalidCatalogueError


@pytest.fixture
def catalogue_folder(catalogue_folder: Path, catalogue_data: dict[str, Any]) -> Path:
    """The catalogue folder with the sample catalogue."""
    file = catalogue_folder / "sample.json"
    file.write_text(json.dumps(catalogue_data), encoding="utf-8")
    return catalogue_folder


def test_services_of_a_department_come_in_catalogue_order_with_camel_case_names(
    client: TestClient,
) -> None:
    # arrange
    path = "/v1/departments/math/services"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert [service["id"] for service in response.json()] == ["elections", "news"]
    assert response.json()[1] == {
        "id": "news",
        "department": "math",
        "name": {"it": "Notizie", "en": "News"},
        "description": {"it": "Testo", "en": "Text"},
        "category": "information",
        "tags": [],
        "kind": "native",
        "author": "Community",
        "code": None,
        "icon": None,
        "access": "guest",
        "url": None,
        "module": "news",
        "official": False,
        "app": None,
        "logo": None,
    }


@pytest.mark.parametrize(
    ("path", "ids"),
    [
        pytest.param("/v1/departments/math/channels", ["site", "math-bot"], id="channels"),
        pytest.param(
            "/v1/departments/math/services?category=representation",
            ["elections"],
            id="services_of_a_category",
        ),
        pytest.param(
            "/v1/departments/math/channels?category=department",
            ["math-bot"],
            id="channels_of_a_category",
        ),
        pytest.param("/v1/departments/math/services?category=sport", [], id="empty_category"),
    ],
)
def test_catalogue_route_answers_the_entries(client: TestClient, path: str, ids: list[str]) -> None:
    # arrange
    expected_ids = ids

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert [entry["id"] for entry in response.json()] == expected_ids


@pytest.mark.parametrize("entries", ["services", "channels"])
def test_unknown_department_answers_not_found(client: TestClient, entries: str) -> None:
    # arrange
    path = f"/v1/departments/chemistry/{entries}"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.json() == {"detail": "Department 'chemistry' not found"}


@pytest.mark.parametrize("entries", ["services", "channels"])
def test_unknown_category_answers_unprocessable(client: TestClient, entries: str) -> None:
    # arrange
    path = f"/v1/departments/math/{entries}?category=games"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


def test_invalid_catalogue_stops_the_backend(
    app: FastAPI, catalogue_folder: Path, catalogue_data: dict[str, Any]
) -> None:
    # arrange
    catalogue_data["services"][0]["name"] = {"it": "Elezioni"}
    file = catalogue_folder / "sample.json"
    file.write_text(json.dumps(catalogue_data), encoding="utf-8")

    # act
    with pytest.raises(InvalidCatalogueError) as caught, TestClient(app):
        pass

    # assert
    assert caught.value.problems == [
        "sample.json: services.0.name: give the text in Italian ('it') and English ('en')"
    ]
