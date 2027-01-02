"""Tests of the job that repeats in the background. They wait on events, never a fixed time."""

import logging
from datetime import UTC, datetime, timedelta
from threading import Event

import pytest

from hub_backend.core.background import (
    STOP_TIMEOUT_SECONDS,
    RepeatingJob,
    stop_jobs,
    time_until_due,
)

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
    stop_jobs([job])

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
    stop_jobs([job])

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
    stop_jobs([job])

    # assert
    assert reached


def test_stopped_job_runs_no_more() -> None:
    # arrange
    action = CountingAction(runs_wanted=1)
    job = RepeatingJob(action, timedelta(milliseconds=10), name="test")
    job.start()
    action.reached.wait(WAIT_SECONDS)

    # act
    stop_jobs([job])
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
        stop_jobs([job])

    # assert
    assert reached
    assert "The background job 'news' failed" in caplog.text


class FakeMonotonicClock:
    """Stands for the module `time`: its moment changes only when a job is waited for."""

    def __init__(self) -> None:
        self.now = 100.0

    def monotonic(self) -> float:
        return self.now


class StuckJob(RepeatingJob):
    """A job in a run that never ends: it records what it is asked, and waiting moves the clock."""

    def __init__(self, record: list[str | float], clock: FakeMonotonicClock) -> None:
        super().__init__(lambda: None, timedelta(days=1), name="stuck")
        self._record = record
        self._clock = clock

    def is_running(self) -> bool:
        return True

    def ask_to_stop(self) -> None:
        self._record.append("asked")

    def wait_for_the_end(self, timeout_seconds: float) -> None:
        self._record.append(timeout_seconds)
        self._clock.now += timeout_seconds


def test_stop_jobs_asks_every_job_first_and_then_waits_within_one_limit(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # arrange
    clock = FakeMonotonicClock()
    monkeypatch.setattr("hub_backend.core.background.time", clock)
    record: list[str | float] = []
    jobs = [StuckJob(record, clock) for _ in range(3)]

    # act
    stop_jobs(jobs)

    # assert: the first job uses the whole limit, and nothing is left for the others
    assert record == ["asked", "asked", "asked", STOP_TIMEOUT_SECONDS, 0, 0]


def test_stop_jobs_skips_a_job_never_started() -> None:
    # arrange
    job = RepeatingJob(CountingAction(runs_wanted=1), timedelta(days=1), name="test")

    # act
    stop_jobs([job])

    # assert
    assert not job.is_running()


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
