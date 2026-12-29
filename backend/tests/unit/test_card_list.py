"""Tests of the lists of notices shown as cards, on pages recorded from the DMI."""

from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from hub_backend.collectors.department_news import parse_cards
from hub_backend.core.errors import SourceError

SITE_URL = "https://web.dmi.unict.it"
ROME = ZoneInfo("Europe/Rome")


@pytest.mark.parametrize(
    ("file", "n_news", "first_title"),
    [
        pytest.param(
            "dmi_course_l-31.html", 8, "Recupero Debiti OFA-MAT e/o OFA-INF", id="course_notices"
        ),
        pytest.param("dmi_internships_l-31.html", 0, None, id="empty_list"),
    ],
)
def test_reads_the_cards_of_a_page(
    file: str, n_news: int, first_title: str | None, recorded_pages: Path
) -> None:
    # arrange
    page = (recorded_pages / "news" / file).read_text(encoding="utf-8")
    expected_titles = [first_title] if first_title else []

    # act
    notices = parse_cards(page, SITE_URL, signed=False)

    # assert
    assert len(notices) == n_news
    assert [notice.title for notice in notices][:1] == expected_titles


def test_reads_the_day_of_a_card(recorded_pages: Path) -> None:
    # arrange
    page = (recorded_pages / "news" / "dmi_course_l-31.html").read_text(encoding="utf-8")

    # act
    notices = parse_cards(page, SITE_URL, signed=False)

    # assert
    assert notices[0].published_at == datetime(2026, 12, 9, tzinfo=ROME)


@pytest.mark.parametrize(
    ("page"),
    [
        pytest.param(
            '<div class="card-body"><a href="/avviso"><h5>Avviso</h5></a></div>', id="no_date"
        ),
        pytest.param(
            '<div class="card-body"><div><span class="data">presto</span></div>'
            '<a href="/avviso"><h5>Avviso</h5></a></div>',
            id="unreadable_date",
        ),
    ],
)
def test_rejects_a_card_that_cannot_be_read(page: str) -> None:
    # arrange
    # act
    # assert
    with pytest.raises(SourceError):
        parse_cards(page, SITE_URL, signed=False)
