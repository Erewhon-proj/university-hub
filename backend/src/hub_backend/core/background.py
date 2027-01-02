"""Work that repeats in the background while the server runs, such as the collection of news."""

import logging
import time
from collections.abc import Callable, Sequence
from datetime import datetime, timedelta
from threading import Event, Thread

# How long stopping waits for the runs in progress, all jobs together. A download may still be
# running after that: the thread is a daemon, so it does not keep the process alive.
STOP_TIMEOUT_SECONDS = 5

logger = logging.getLogger(__name__)


class RepeatingJob:
    """Runs an action after a first delay, at once by default, then again after every interval.

    It runs in its own thread.
    """

    def __init__(
        self,
        action: Callable[[], None],
        interval: timedelta,
        name: str,
        first_delay: timedelta = timedelta(0),
    ) -> None:
        self._action = action
        self._interval = interval
        self._first_delay = first_delay
        self._stopped = Event()
        self._thread = Thread(target=self._run, name=name, daemon=True)

    def start(self) -> None:
        self._thread.start()

    def ask_to_stop(self) -> None:
        """Make the run in progress the last one, without waiting for its end."""
        self._stopped.set()

    def wait_for_the_end(self, timeout_seconds: float) -> None:
        """Wait for a started job that was asked to stop, no longer than the timeout."""
        self._thread.join(timeout=timeout_seconds)

    def is_running(self) -> bool:
        return self._thread.is_alive()

    def _run(self) -> None:
        if self._stopped.wait(self._first_delay.total_seconds()):
            return
        while not self._stopped.is_set():
            try:
                self._action()
            except Exception:
                # A failed run must not end the job: the next one may work.
                logger.exception("The background job '%s' failed", self._thread.name)
            self._stopped.wait(self._interval.total_seconds())


def stop_jobs(jobs: Sequence[RepeatingJob]) -> None:
    """Stop the jobs together, and wait a little for their runs in progress.

    The limit is one for all the jobs, so closing the server takes as long with many as with one.
    """
    for job in jobs:
        job.ask_to_stop()
    deadline = time.monotonic() + STOP_TIMEOUT_SECONDS
    for job in jobs:
        if job.is_running():
            job.wait_for_the_end(max(0, deadline - time.monotonic()))


def time_until_due(last: datetime | None, interval: timedelta, now: datetime) -> timedelta:
    """How long until a collection is due, when they run every `interval`.

    `last` is when the last collection that read at least one source finished, or None before the
    first one: a collection where every source failed does not count. A server that restarts, for
    example at every change in development, does not read the sources again before the interval
    has passed since then. The wait is never longer than one interval, even when the last
    collection seems to lie in the future because the clock was moved back.
    """
    if last is None:
        return timedelta(0)
    return min(interval, max(timedelta(0), last + interval - now))
