"""Work that repeats in the background while the server runs, such as the collection of news."""

import logging
from collections.abc import Callable
from datetime import datetime, timedelta
from threading import Event, Thread

# How long stopping waits for a run in progress. A download may still be running after that: the
# thread is a daemon, so it does not keep the process alive.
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

    def stop(self) -> None:
        """Ask the job to stop, and wait a little for a run in progress."""
        self._stopped.set()
        self._thread.join(timeout=STOP_TIMEOUT_SECONDS)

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
