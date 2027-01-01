"""Tests of the job that repeats in the background. They wait on events, never a fixed time."""

import logging
from datetime import UTC, datetime, timedelta
from threading import Event

import pytest

from hub_backend.core.background import RepeatingJob, time_until_due

WAIT_SECONDS = 5


class CountingAction:
    """Counts its runs, and sets an event when it reaches a number of them."""

    def __init__(self, runs_wanted: int, fail_first: bool = False) -> None:
        self.runs = 0
        self.reached = Event()
        self._runs_wanted = runs_wanted
        self._fail_first = fail_first

    def __call__(self) -> None:
        self.runs += 1
        if self.runs >= self._runs_wanted:
            self.reached.set()
        if self._fail_first and self.runs == 1:
            raise RuntimeError("the site is down")


def test_job_runs_at_once_even_with_a_long_interval() -> None:
    # arrange
    action = CountingAction(runs_wanted=1)
    job = RepeatingJob(action, timedelta(days=1), name="test")

    # act
    job.start()
    reached = action.reached.wait(WAIT_SECONDS)
    job.stop()

    # assert
    assert reached
    assert action.runs == 1


def test_job_waits_for_its_first_delay() -> None:
    # arrange
    action = CountingAction(runs_wanted=1)
    job = RepeatingJob(action, timedelta(days=1), name="test", first_delay=timedelta(days=1))

    # act
    job.start()
    ran_early = action.reached.wait(0.05)
    still_waiting = job.is_running()
    job.stop()

    # assert
    assert not ran_early
    assert still_waiting
    assert not job.is_running()


def test_job_runs_again_after_the_interval() -> None:
    # arrange
    action = CountingAction(runs_wanted=3)
    job = RepeatingJob(action, timedelta(milliseconds=10), name="test")

    # act
    job.start()
    reached = action.reached.wait(WAIT_SECONDS)
    job.stop()

    # assert
    assert reached


def test_stopped_job_runs_no_more() -> None:
    # arrange
    action = CountingAction(runs_wanted=1)
    job = RepeatingJob(action, timedelta(milliseconds=10), name="test")
    job.start()
    action.reached.wait(WAIT_SECONDS)

    # act
    job.stop()
    runs_when_stopped = action.runs

    # assert
    assert not job.is_running()
    assert action.runs == runs_when_stopped


def test_failed_run_is_logged_and_the_next_one_still_happens(
    caplog: pytest.LogCaptureFixture,
) -> None:
    # arrange
    action = CountingAction(runs_wanted=2, fail_first=True)
    job = RepeatingJob(action, timedelta(milliseconds=10), name="news")

    # act
    with caplog.at_level(logging.ERROR):
        job.start()
        reached = action.reached.wait(WAIT_SECONDS)
        job.stop()

    # assert
    assert reached
    assert "The background job 'news' failed" in caplog.text


NOW = datetime(2027, 1, 1, 12, 0, tzinfo=UTC)
INTERVAL = timedelta(minutes=15)


@pytest.mark.parametrize(
    ("last", "due_in"),
    [
        pytest.param(None, timedelta(0), id="never_collected"),
        pytest.param(NOW, INTERVAL, id="just_collected"),
        pytest.param(NOW - timedelta(minutes=10), timedelta(minutes=5), id="partly_waited"),
        pytest.param(NOW - timedelta(hours=1), timedelta(0), id="overdue"),
        pytest.param(NOW + timedelta(hours=1), INTERVAL, id="clock_moved_back"),
    ],
)
def test_time_until_due(last: datetime | None, due_in: timedelta) -> None:
    # arrange
    # act
    found = time_until_due(last, INTERVAL, NOW)

    # assert
    assert found == due_in
