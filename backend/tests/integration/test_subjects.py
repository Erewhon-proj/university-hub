"""Tests of the subject route, from a mocked site of the DMI to the HTTP answer."""

from datetime import UTC, datetime
from functools import partial
from pathlib import Path

import httpx
import pytest
import respx
from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from hub_backend.core.polite_client import PoliteClient

ROUTE = "/v1/degree-courses/l-31/subjects"
SITE_PAGE = "https://web.dmi.unict.it/corsi/l-31/programmi"


@pytest.fixture
def page(recorded_pages: Path) -> str:
    """Recorded page of the bachelor in computer science."""
    return (recorded_pages / "dmi" / "subjects_l-31.html").read_text(encoding="utf-8")


@respx.mock
def test_subjects_are_served_in_camel_case_with_their_moment(client: TestClient, page: str) -> None:
    # arrange
    respx.get(SITE_PAGE).respond(text=page)
    before = datetime.now(UTC)

    # act
    response = client.get(ROUTE)

    # assert
    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["academicYear"] == "2026/2027"
    assert before <= datetime.fromisoformat(body["collectedAt"]) <= datetime.now(UTC)
    assert len(body["subjects"]) == 50
    assert body["subjects"][0] == {
        "code": "9795526",
        "name": "ALGEBRA LINEARE E GEOMETRIA",
        "credits": 6,
        "years": [1],
        "semester": "first",
    }


@respx.mock
def test_second_request_does_not_contact_the_site_again(client: TestClient, page: str) -> None:
    # arrange
    site = respx.get(SITE_PAGE).respond(text=page)
    first = client.get(ROUTE)

    # act
    second = client.get(ROUTE)

    # assert
    assert second.json() == first.json()
    assert site.call_count == 1


@respx.mock
def test_unknown_course_returns_404_without_contacting_the_site(client: TestClient) -> None:
    # arrange
    path = "/v1/degree-courses/unknown/subjects"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.json() == {"detail": "Degree course 'unknown' not found"}
    assert respx.calls.call_count == 0


@respx.mock
@pytest.mark.parametrize(
    "answer",
    [
        pytest.param(httpx.ConnectError("no network"), id="site_unreachable"),
        pytest.param(httpx.Response(500), id="site_error"),
        pytest.param(httpx.Response(200, text="<p>Under maintenance</p>"), id="unreadable_page"),
    ],
)
def test_failure_of_the_site_returns_502_with_a_readable_message(
    client: TestClient, answer: httpx.Response | httpx.HTTPError
) -> None:
    # arrange
    respx.get(SITE_PAGE).mock(side_effect=[answer])

    # act
    response = client.get(ROUTE)

    # assert
    assert response.status_code == status.HTTP_502_BAD_GATEWAY
    assert response.json() == {
        "detail": "The site of the university is not available, try again later"
    }


@respx.mock
def test_two_courses_are_downloaded_with_the_delay_asked_by_the_site(
    app: FastAPI, page: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    # arrange
    delay_in_robots_txt = 10
    waits: list[float] = []
    # The real client, on a clock that stands still and records the waits instead of waiting.
    client_without_waiting = partial(PoliteClient, monotonic=lambda: 0.0, sleep=waits.append)
    monkeypatch.setattr("hub_backend.main.PoliteClient", client_without_waiting)
    respx.get(url__startswith="https://web.dmi.unict.it/corsi/").respond(text=page)

    # act
    with TestClient(app) as client:
        client.get("/v1/degree-courses/l-31/subjects")
        client.get("/v1/degree-courses/l-35/subjects")

    # assert
    assert waits == [delay_in_robots_txt]
