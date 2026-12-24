"""Pattern for the tests of a collector: a recorded page served by a mocked site."""

from pathlib import Path

import httpx
import respx

PAGE_URL = "https://university.example/page"


@respx.mock
def test_mocked_site_serves_the_recorded_page(recorded_pages: Path) -> None:
    # arrange
    page = (recorded_pages / "sample_page.html").read_text(encoding="utf-8")
    route = respx.get(PAGE_URL).respond(text=page)

    # act
    response = httpx.get(PAGE_URL)

    # assert
    assert response.text == page
    assert route.call_count == 1
