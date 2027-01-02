"""Tests of the exam route, from a mocked site of the DMI to the HTTP answer."""

import threading
import time
from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from functools import partial
from pathlib import Path

import pytest
import respx
from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from hub_backend.core.background import RepeatingJob
from hub_backend.core.polite_client import PoliteClient
from hub_backend.core.settings import Settings
from hub_backend.main import create_app

ROUTE = "/v1/degree-courses/lm-18/exams"
SITE_PAGE = "https://web.dmi.unict.it/corsi/lm-18/esami"
NOW = datetime(2026, 12, 28, 12, 0, tzinfo=UTC)
DELAY_IN_ROBOTS_TXT = 10
SUBJECTS_ROUTE = "/v1/degree-courses/lm-18/subjects"
COLLECTION_DEADLINE_SECONDS = 10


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


@pytest.fixture
def settings(settings: Settings, dmi_index_folder: Path) -> Settings:
    """Settings with two courses of the DMI in the index."""
    return settings.model_copy(update={"index_folder": dmi_index_folder})


@pytest.fixture
def site(recorded_pages: Path) -> Iterator[respx.MockRouter]:
    """The site of the DMI with the recorded pages of LM-18, in the academic year 2026/2027.

    Every other page, such as those of L-31, is an error.
    """
    with respx.mock(assert_all_called=False) as router:
        for number in ("1", "2", "3", "4"):
            page = (recorded_pages / "dmi" / f"exams_lm-18_{number}.html").read_text("utf-8")
            router.get(SITE_PAGE, params={"aa": "127", "sessione": number}).respond(text=page)
        subjects = (recorded_pages / "dmi" / "subjects_lm-18.html").read_text("utf-8")
        router.get("https://web.dmi.unict.it/corsi/lm-18/programmi").respond(text=subjects)
        router.route().respond(status_code=500)
        yield router


def test_collected_exams_are_served_in_camel_case_with_every_date_under_its_subject(
    app: FastAPI, client: TestClient, site: respx.MockRouter
) -> None:
    # arrange
    app.state.exam_service.refresh()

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


def test_subjects_and_exams_share_the_delay_asked_by_the_site(
    app: FastAPI, client: TestClient, site: respx.MockRouter, waits: list[float]
) -> None:
    # arrange
    app.state.subject_service.refresh()

    # act
    app.state.exam_service.refresh()

    # assert: a wait before every page, except the first
    assert waits == [DELAY_IN_ROBOTS_TXT] * (site.calls.call_count - 1)
    assert client.get(SUBJECTS_ROUTE).status_code == status.HTTP_200_OK
    assert client.get(ROUTE).status_code == status.HTTP_200_OK


def test_restarted_backend_answers_from_the_database_without_contacting_the_site(
    settings: Settings, site: respx.MockRouter
) -> None:
    # arrange
    first = create_app(settings)
    with TestClient(first) as client:
        first.state.subject_service.refresh()
        first.state.exam_service.refresh()
        before = [client.get(path).json() for path in (SUBJECTS_ROUTE, ROUTE)]
    pages_read = site.calls.call_count

    # act
    with TestClient(create_app(settings)) as client:
        after = [client.get(path) for path in (SUBJECTS_ROUTE, ROUTE)]

    # assert
    assert [answer.status_code for answer in after] == [status.HTTP_200_OK] * 2
    assert [answer.json() for answer in after] == before
    assert site.calls.call_count == pages_read


@pytest.mark.parametrize(
    ("interval", "expected_moment"),
    [
        pytest.param(timedelta(days=1), NOW + timedelta(days=1), id="due"),
        pytest.param(timedelta(days=2), NOW, id="not_due"),
    ],
)
def test_exams_of_the_day_before_are_read_again_when_the_configured_interval_has_passed(
    settings: Settings,
    site: respx.MockRouter,
    monkeypatch: pytest.MonkeyPatch,
    interval: timedelta,
    expected_moment: datetime,
) -> None:
    # arrange
    app = create_app(settings.model_copy(update={"courses_refresh_interval": interval}))
    with TestClient(app):
        app.state.exam_service.refresh()
        monkeypatch.setattr("hub_backend.main.utc_now", lambda: NOW + timedelta(days=1))

    # act
    with TestClient(app) as client:
        app.state.exam_service.refresh()
        response = client.get(ROUTE)

    # assert
    assert datetime.fromisoformat(response.json()["collectedAt"]) == expected_moment


def test_exams_not_collected_yet_return_503_without_contacting_the_site(
    client: TestClient, site: respx.MockRouter
) -> None:
    # arrange
    # act
    response = client.get(ROUTE)

    # assert
    assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    assert site.calls.call_count == 0


def wait_for_the_exams(client: TestClient) -> None:
    """Ask for the exams until they are collected, within a deadline."""
    deadline = time.monotonic() + COLLECTION_DEADLINE_SECONDS
    while time.monotonic() < deadline:
        if client.get(ROUTE).status_code == status.HTTP_200_OK:
            return
        time.sleep(0.05)
    raise AssertionError("the exams were not collected in time")


def test_collection_at_start_reads_the_subjects_of_every_course_and_then_the_exams(
    settings: Settings, site: respx.MockRouter
) -> None:
    # arrange
    collecting = settings.model_copy(update={"collect_courses": True})

    # act
    with TestClient(create_app(collecting)) as client:
        wait_for_the_exams(client)

    # assert: the exams of L-31 stop at their first page, which is an error
    assert [call.request.url.path for call in site.calls] == [
        "/corsi/l-31/programmi",
        "/corsi/lm-18/programmi",
        "/corsi/l-31/esami",
        *["/corsi/lm-18/esami"] * 4,
    ]


def test_collection_of_the_courses_stops_with_the_backend(
    settings: Settings, site: respx.MockRouter
) -> None:
    # arrange
    collecting = settings.model_copy(update={"collect_courses": True})

    # act
    with TestClient(create_app(collecting)) as client:
        wait_for_the_exams(client)
        threads_while_running = [thread.name for thread in threading.enumerate()]
    threads_after = [thread.name for thread in threading.enumerate()]

    # assert
    assert "courses" in threads_while_running
    assert "courses" not in threads_after


@pytest.mark.parametrize(
    ("refresh_interval", "expected_check"),
    [
        pytest.param(timedelta(days=1), timedelta(hours=1), id="every_hour"),
        pytest.param(timedelta(minutes=15), timedelta(minutes=15), id="shorter_than_an_hour"),
    ],
)
def test_courses_to_read_again_are_looked_for_at_least_every_hour(
    settings: Settings,
    monkeypatch: pytest.MonkeyPatch,
    refresh_interval: timedelta,
    expected_check: timedelta,
) -> None:
    # arrange
    intervals: dict[str, timedelta] = {}

    def recorded_job(
        action: Callable[[], None],
        interval: timedelta,
        name: str,
        first_delay: timedelta = timedelta(0),
    ) -> RepeatingJob:
        intervals[name] = interval
        return RepeatingJob(action, interval, name, first_delay)

    monkeypatch.setattr("hub_backend.main.RepeatingJob", recorded_job)
    app = create_app(settings.model_copy(update={"courses_refresh_interval": refresh_interval}))

    # act
    with TestClient(app):
        pass

    # assert
    assert intervals["courses"] == expected_check
