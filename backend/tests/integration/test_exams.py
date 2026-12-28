"""Tests of the exam route, from a mocked site of the DMI to the HTTP answer."""

from datetime import UTC, datetime
from functools import partial
from pathlib import Path

import httpx
import pytest
import respx
from fastapi import status
from fastapi.testclient import TestClient

from hub_backend.core.polite_client import PoliteClient

ROUTE = "/v1/degree-courses/lm-18/exams"
SITE_PAGE = "https://web.dmi.unict.it/corsi/lm-18/esami"
NOW = datetime(2026, 12, 28, 12, 0, tzinfo=UTC)
DELAY_IN_ROBOTS_TXT = 10


@pytest.fixture(autouse=True)
def waits(monkeypatch: pytest.MonkeyPatch) -> list[float]:
    """Waits of the client, recorded and not made, on a day of the academic year 2026/2027.

    It is used by every test, so it is ready before the application starts.
    """
    recorded: list[float] = []
    client_without_waiting = partial(PoliteClient, monotonic=lambda: 0.0, sleep=recorded.append)
    monkeypatch.setattr("hub_backend.main.PoliteClient", client_without_waiting)
    monkeypatch.setattr("hub_backend.main.utc_now", lambda: NOW)
    return recorded


def mock_the_four_sessions(recorded_pages: Path) -> None:
    """Make the site answer with the recorded pages of the academic year 2026/2027."""
    for number in ("1", "2", "3", "4"):
        page = (recorded_pages / "dmi" / f"exams_lm-18_{number}.html").read_text(encoding="utf-8")
        respx.get(SITE_PAGE, params={"aa": "127", "sessione": number}).respond(text=page)


@respx.mock
def test_exams_are_served_in_camel_case_with_every_date_under_its_subject(
    client: TestClient, recorded_pages: Path
) -> None:
    # arrange
    mock_the_four_sessions(recorded_pages)

    # act
    response = client.get(ROUTE)

    # assert
    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["academicYear"] == "2026/2027"
    assert datetime.fromisoformat(body["collectedAt"]) == NOW
    assert body["subjects"][0] == {
        "code": "9799580",
        "name": "Advanced Computer Graphics",
        "years": [1],
        "dates": [
            {
                "day": "2026-12-21",
                "startTime": "14:30:00",
                "place": None,
                "session": "special",
                "teacher": "Teacher 1",
            },
            {
                "day": "2027-01-29",
                "startTime": "14:30:00",
                "place": None,
                "session": "first",
                "teacher": "Teacher 1",
            },
            {
                "day": "2027-02-23",
                "startTime": "14:30:00",
                "place": None,
                "session": "first",
                "teacher": "Teacher 1",
            },
        ],
    }


@respx.mock
def test_second_request_does_not_contact_the_site_again(
    client: TestClient, recorded_pages: Path
) -> None:
    # arrange
    pages_of_a_course = 4
    mock_the_four_sessions(recorded_pages)
    first = client.get(ROUTE)

    # act
    second = client.get(ROUTE)

    # assert
    assert second.json() == first.json()
    assert respx.calls.call_count == pages_of_a_course


@respx.mock
def test_subjects_and_exams_share_the_delay_asked_by_the_site(
    client: TestClient, recorded_pages: Path, waits: list[float]
) -> None:
    # arrange
    subjects = (recorded_pages / "dmi" / "subjects_lm-18.html").read_text(encoding="utf-8")
    respx.get("https://web.dmi.unict.it/corsi/lm-18/programmi").respond(text=subjects)
    mock_the_four_sessions(recorded_pages)

    # act
    client.get("/v1/degree-courses/lm-18/subjects")
    client.get(ROUTE)

    # assert: one page of subjects and four of exams have four waits between them
    assert waits == [DELAY_IN_ROBOTS_TXT] * 4


@respx.mock
def test_unknown_course_returns_404_without_contacting_the_site(client: TestClient) -> None:
    # arrange
    path = "/v1/degree-courses/unknown/exams"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.json() == {"detail": "Degree course 'unknown' not found"}
    assert respx.calls.call_count == 0


@respx.mock
def test_failure_of_the_site_returns_502_with_a_readable_message(client: TestClient) -> None:
    # arrange
    respx.get(SITE_PAGE).mock(side_effect=httpx.ConnectError("no network"))

    # act
    response = client.get(ROUTE)

    # assert
    assert response.status_code == status.HTTP_502_BAD_GATEWAY
    assert response.json() == {
        "detail": "The site of the university is not available, try again later"
    }
