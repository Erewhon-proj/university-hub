"""Tests of the university routes, from the files of the index to the HTTP answer."""

import json
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from hub_backend.core.settings import Settings
from hub_backend.main import create_app
from hub_backend.repositories.index_files import InvalidIndexError


def test_list_returns_only_the_essential_data(client: TestClient) -> None:
    # arrange
    path = "/v1/universities"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == [
        {
            "id": "sample",
            "name": {"it": "Università di Esempio"},
            "shortName": "UNIES",
            "city": "Esempio",
            "language": "it",
            "accent": {"light": "#112233", "dark": "#aabbcc"},
            "backend": None,
        }
    ]


def test_detail_returns_departments_courses_and_contacts(
    app: FastAPI, index_folder: Path, university_data: dict[str, Any]
) -> None:
    # arrange
    course = {
        "id": "l-35",
        "name": {"it": "Matematica", "en": "Mathematics"},
        "level": "bachelor",
        "website": "https://math.example.org/l-35",
    }
    office = {
        "phones": ["+39 095 000000"],
        "email": "office@example.org",
        "openingHours": {"it": "Lun 9-12"},
    }
    [department] = university_data["departments"]
    department["degreeCourses"] = [course]
    department["info"]["studentOffice"] = office
    file = index_folder / "universities" / "sample.json"
    file.write_text(json.dumps(university_data), encoding="utf-8")

    # act
    with TestClient(app) as client:
        response = client.get("/v1/universities/sample")

    # assert
    assert response.status_code == status.HTTP_200_OK
    [served] = response.json()["departments"]
    assert served["shortName"] == "MAT"
    assert served["degreeCourses"] == [course]
    assert served["info"]["studentOffice"] == office


@pytest.mark.parametrize(
    "university_id",
    [
        pytest.param("unknown", id="unknown"),
        pytest.param("Not a slug", id="wrong_form"),
    ],
)
def test_detail_of_an_unknown_university_returns_404(
    client: TestClient, university_id: str
) -> None:
    # arrange
    path = f"/v1/universities/{university_id}"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.json() == {"detail": f"University '{university_id}' not found"}


@pytest.mark.parametrize(
    "path",
    [
        pytest.param("/v1/universities", id="list"),
        pytest.param("/v1/universities/sample", id="detail"),
    ],
)
def test_a_web_page_of_another_origin_can_read_the_data(client: TestClient, path: str) -> None:
    # arrange
    headers = {"Origin": "https://another-site.example"}

    # act
    response = client.get(path, headers=headers)

    # assert
    assert response.headers["access-control-allow-origin"] == "*"
    assert "access-control-allow-credentials" not in response.headers


@pytest.mark.parametrize(
    ("method", "expected_status"),
    [
        pytest.param("GET", status.HTTP_200_OK, id="reading_allowed"),
        pytest.param("POST", status.HTTP_400_BAD_REQUEST, id="writing_refused"),
    ],
)
def test_a_web_page_of_another_origin_can_only_ask_to_read(
    client: TestClient, method: str, expected_status: int
) -> None:
    # arrange
    # Browsers send this request first, to ask whether the page may use the method.
    headers = {
        "Origin": "https://another-site.example",
        "Access-Control-Request-Method": method,
    }

    # act
    response = client.options("/v1/universities", headers=headers)

    # assert
    assert response.status_code == expected_status


def test_startup_with_invalid_files_stops_and_names_every_problem(
    app: FastAPI, index_folder: Path, university_data: dict[str, Any]
) -> None:
    # arrange
    universities = index_folder / "universities"
    wrong_city = json.dumps(university_data | {"id": "first", "city": ""})
    (universities / "first.json").write_text(wrong_city, encoding="utf-8")
    (universities / "second.json").write_text("{", encoding="utf-8")

    # act
    with pytest.raises(InvalidIndexError) as caught, TestClient(app):
        pass

    # assert
    message = str(caught.value)
    assert "first.json: city" in message
    assert "second.json: Invalid JSON" in message


def test_startup_without_universities_stops_and_names_the_folder(tmp_path: Path) -> None:
    # arrange
    missing_folder = tmp_path / "missing"
    app = create_app(Settings(index_folder=missing_folder))

    # act
    with pytest.raises(InvalidIndexError) as caught, TestClient(app):
        pass

    # assert
    assert str(missing_folder) in str(caught.value)
