"""Tests of the polite client, with a mocked site and a clock that never really waits."""

from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, BrokenBarrierError

import httpx
import pytest
import respx

from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient

PAGE_URL = "https://university.example/page"
DELAY_SECONDS = 10


class FakeClock:
    """Time that moves only when the test or the code under test asks for it."""

    def __init__(self) -> None:
        self.now = 1000.0
        self.waits: list[float] = []

    def monotonic(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        self.waits.append(seconds)
        self.now += seconds


@pytest.fixture
def clock() -> FakeClock:
    """Clock shared by the test and the client."""
    return FakeClock()


@pytest.fixture
def client(clock: FakeClock) -> Iterator[PoliteClient]:
    """Client that waits on the fake clock."""
    with httpx.Client() as http:
        yield PoliteClient(http, DELAY_SECONDS, monotonic=clock.monotonic, sleep=clock.sleep)


@respx.mock
def test_get_text_returns_the_page_without_waiting_the_first_time(
    client: PoliteClient, clock: FakeClock
) -> None:
    # arrange
    respx.get(PAGE_URL).respond(text="Università")

    # act
    text = client.get_text(PAGE_URL)

    # assert
    assert text == "Università"
    assert clock.waits == []


@respx.mock
@pytest.mark.parametrize(
    ("seconds_between", "expected_waits"),
    [
        pytest.param(0, [10], id="immediately_after"),
        pytest.param(4, [6], id="after_part_of_the_delay"),
        pytest.param(10, [], id="exactly_after_the_delay"),
        pytest.param(60, [], id="long_after_the_delay"),
    ],
)
def test_second_request_waits_for_the_rest_of_the_delay(
    client: PoliteClient, clock: FakeClock, seconds_between: float, expected_waits: list[float]
) -> None:
    # arrange
    route = respx.get(PAGE_URL).respond(text="page")
    client.get_text(PAGE_URL)
    clock.now += seconds_between

    # act
    client.get_text(PAGE_URL)

    # assert
    assert clock.waits == expected_waits
    assert route.call_count == 2


@respx.mock
def test_delay_starts_when_the_previous_download_ends(
    client: PoliteClient, clock: FakeClock
) -> None:
    # arrange
    def answer_slowly(request: httpx.Request) -> httpx.Response:
        clock.now += 8
        return httpx.Response(200, text="page")

    respx.get(PAGE_URL).mock(side_effect=answer_slowly)
    client.get_text(PAGE_URL)

    # act
    client.get_text(PAGE_URL)

    # assert
    assert clock.waits == [DELAY_SECONDS]


@respx.mock
@pytest.mark.parametrize(
    "failure",
    [
        pytest.param(httpx.ConnectTimeout("timed out"), id="timeout"),
        pytest.param(httpx.ConnectError("no network"), id="unreachable"),
        pytest.param(httpx.Response(404), id="page_not_found"),
        pytest.param(httpx.Response(500), id="site_error"),
    ],
)
def test_failed_request_raises_source_error_and_still_counts_for_the_delay(
    client: PoliteClient, clock: FakeClock, failure: httpx.Response | httpx.HTTPError
) -> None:
    # arrange
    respx.get(PAGE_URL).mock(side_effect=[failure, httpx.Response(200, text="page")])

    # act
    with pytest.raises(SourceError, match=PAGE_URL):
        client.get_text(PAGE_URL)
    text = client.get_text(PAGE_URL)

    # assert
    assert text == "page"
    assert clock.waits == [DELAY_SECONDS]


@respx.mock
def test_simultaneous_requests_reach_the_site_one_at_a_time(
    client: PoliteClient, clock: FakeClock
) -> None:
    # arrange
    both_on_the_site = Barrier(2)
    overlaps: list[str] = []

    def answer(request: httpx.Request) -> httpx.Response:
        # The barrier opens only if the other request arrives before this one has its answer.
        try:
            both_on_the_site.wait(timeout=0.1)
            overlaps.append(str(request.url))
        except BrokenBarrierError:
            pass
        return httpx.Response(200, text="page")

    respx.get(PAGE_URL).mock(side_effect=answer)

    # act
    with ThreadPoolExecutor(max_workers=2) as threads:
        texts = list(threads.map(client.get_text, [PAGE_URL, PAGE_URL]))

    # assert
    assert texts == ["page", "page"]
    assert overlaps == []
    assert clock.waits == [DELAY_SECONDS]
