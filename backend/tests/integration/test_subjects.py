"""Tests of the subject route, from a mocked site of the DMI to the HTTP answer."""

from datetime import UTC, datetime
from pathlib import Path

import httpx
import pytest
import respx
from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from hub_backend.core.settings import Settings

ROUTE = "/v1/degree-courses/l-31/subjects"
SITE_PAGE = "https://web.dmi.unict.it/corsi/l-31/programmi"
OTHER_SITE_PAGE = "https://web.dmi.unict.it/corsi/lm-18/programmi"
NOW = datetime(2026, 12, 28, 12, 0, tzinfo=UTC)


@pytest.fixture(autouse=True)
def without_waits(monkeypatch: pytest.MonkeyPatch) -> None:
    """The client of the site does not wait, and the clock is on a fixed day."""
    monkeypatch.setattr("hub_backend.main.DMI_CRAWL_DELAY_SECONDS", 0)
    monkeypatch.setattr("hub_backend.main.utc_now", lambda: NOW)


@pytest.fixture
def settings(settings: Settings, dmi_index_folder: Path) -> Settings:
    """Settings with two courses of the DMI in the index."""
    return settings.model_copy(update={"index_folder": dmi_index_folder})


@respx.mock
def test_collected_subjects_are_served_in_camel_case_with_their_moment(
    app: FastAPI, client: TestClient, recorded_pages: Path
) -> None:
    # arrange
    page = (recorded_pages / "dmi" / "subjects_l-31.html").read_text(encoding="utf-8")
    respx.get(SITE_PAGE).respond(text=page)
    respx.get(OTHER_SITE_PAGE).respond(status_code=500)
    app.state.subject_service.refresh()

    # act
    response = client.get(ROUTE)

    # assert
    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["academicYear"] == "2026/2027"
    assert datetime.fromisoformat(body["collectedAt"]) == NOW
    assert len(body["subjects"]) == 50
    assert body["subjects"][0] == {
        "code": "9795526",
        "name": "ALGEBRA LINEARE E GEOMETRIA",
        "credits": 6,
        "years": [1],
        "semester": "first",
    }


@respx.mock
@pytest.mark.parametrize(
    ("course_id", "expected_status", "detail"),
    [
        pytest.param(
            "l-31",
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "The data of this degree course is not available yet, try again later",
            id="not_collected_yet",
        ),
        pytest.param(
            "unknown",
            status.HTTP_404_NOT_FOUND,
            "Degree course 'unknown' not found",
            id="unknown",
        ),
        pytest.param(
            "lm-40",
            status.HTTP_404_NOT_FOUND,
            "Degree course 'lm-40' not found",
            id="on_the_site_but_not_in_the_index",
        ),
    ],
)
def test_course_without_data_returns_a_readable_error_without_contacting_the_site(
    client: TestClient, course_id: str, expected_status: int, detail: str
) -> None:
    # arrange
    path = f"/v1/degree-courses/{course_id}/subjects"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == expected_status
    assert response.json() == {"detail": detail}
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
def test_failure_of_the_site_leaves_the_course_without_data(
    app: FastAPI, client: TestClient, answer: httpx.Response | httpx.HTTPError
) -> None:
    # arrange
    respx.get(SITE_PAGE).mock(side_effect=[answer])
    respx.get(OTHER_SITE_PAGE).respond(status_code=500)
    app.state.subject_service.refresh()

    # act
    response = client.get(ROUTE)

    # assert
    assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
