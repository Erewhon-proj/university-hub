"""Downloads the pages of one external site without overloading it."""

import time
from collections.abc import Callable
from threading import Lock

import httpx

from hub_backend.core.errors import SourceError


class PoliteClient:
    """Makes one request at a time and leaves the delay asked by the site between two of them.

    Every collector of the same site shares one client, otherwise the delay is not respected.
    """

    def __init__(
        self,
        http: httpx.Client,
        delay_seconds: float,
        monotonic: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._http = http
        self._delay_seconds = delay_seconds
        self._monotonic = monotonic
        self._sleep = sleep
        self._lock = Lock()
        self._last_request_end: float | None = None

    def get_text(self, url: str) -> str:
        """Return the text of a page, waiting first if the previous request was too recent."""
        with self._lock:
            self._wait_for_turn()
            try:
                return self._http.get(url).raise_for_status().text
            except httpx.HTTPError as error:
                raise SourceError(f"cannot download {url}: {error}") from error
            finally:
                # A failed request counts too: the site may be failing because it is overloaded.
                self._last_request_end = self._monotonic()

    def _wait_for_turn(self) -> None:
        if self._last_request_end is None:
            return
        elapsed = self._monotonic() - self._last_request_end
        if elapsed < self._delay_seconds:
            self._sleep(self._delay_seconds - elapsed)
