"""Tests of the reader of the web preview of a Telegram channel, on recorded pages of invented
posts."""

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import httpx
import pytest
import respx

from hub_backend.collectors.telegram_channel import (
    MAX_PAGES_PER_CHANNEL,
    TelegramChannelReader,
    parse_channel_page,
)
from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.spotted import CollectedPost, SpottedMedia

CHANNEL_URL = "https://t.me/s/Spotted_DMI"
SINCE = datetime(2026, 12, 2, 12, 0, tzinfo=UTC)


def page(recorded_pages: Path, name: str) -> str:
    return (recorded_pages / "spotted" / f"{name}.html").read_text(encoding="utf-8")


@pytest.fixture
def reader() -> Iterator[TelegramChannelReader]:
    """A reader whose client never waits."""
    with httpx.Client() as http:
        yield TelegramChannelReader(
            PoliteClient(http, 0, monotonic=lambda: 0.0, sleep=lambda _: None)
        )


@pytest.mark.parametrize(
    "expected",
    [
        pytest.param(
            CollectedPost(
                number=108,
                published_at=datetime(2026, 12, 23, 12, 45, tzinfo=timezone(timedelta(hours=1))),
                text="",
                media=SpottedMedia.OTHER,
            ),
            id="nothing_the_page_shows",
        ),
        pytest.param(
            CollectedPost(
                number=109,
                published_at=datetime(2026, 12, 24, 8, 10, tzinfo=UTC),
                text="Invented post with a file.",
                media=SpottedMedia.OTHER,
            ),
            id="text_with_a_file",
        ),
        pytest.param(
            CollectedPost(
                number=107,
                published_at=datetime(2026, 12, 22, 11, 15, tzinfo=UTC),
                text="",
                media=SpottedMedia.VIDEO,
            ),
            id="video_only",
        ),
        pytest.param(
            CollectedPost(
                number=106,
                published_at=datetime(2026, 12, 21, 10, 0, tzinfo=UTC),
                text="",
                media=SpottedMedia.PHOTO,
            ),
            id="photo_only",
        ),
        pytest.param(
            CollectedPost(
                number=105,
                published_at=datetime(2026, 12, 20, 9, 30, tzinfo=UTC),
                text="Invented first line.\nInvented second line with a link 🙂",
                media=SpottedMedia.NONE,
            ),
            id="text_answering_another_post",
        ),
    ],
)
def test_page_gives_each_post_with_its_text_and_media(
    recorded_pages: Path, expected: CollectedPost
) -> None:
    # arrange
    newest = page(recorded_pages, "channel_newest")

    # act
    posts = parse_channel_page(newest).posts

    # assert
    assert expected in posts


def test_page_gives_its_posts_newest_first_and_the_older_page(recorded_pages: Path) -> None:
    # arrange
    newest = page(recorded_pages, "channel_newest")

    # act
    parsed = parse_channel_page(newest)

    # assert
    assert [post.number for post in parsed.posts] == [109, 108, 107, 106, 105]
    assert parsed.older_page == 105


def test_page_of_the_first_posts_has_no_older_page(recorded_pages: Path) -> None:
    # arrange
    older = page(recorded_pages, "channel_older")

    # act
    parsed = parse_channel_page(older)

    # assert
    assert parsed.older_page is None


@pytest.mark.parametrize(
    "broken",
    [
        pytest.param("no_posts", id="no_posts"),
        pytest.param("no_time", id="post_without_time"),
        pytest.param("no_number", id="post_without_number"),
        pytest.param("older_page_without_number", id="older_page_without_number"),
    ],
)
def test_unusable_page_is_an_error(recorded_pages: Path, broken: str) -> None:
    # arrange
    newest = page(recorded_pages, "channel_newest")
    pages = {
        "no_posts": page(recorded_pages, "channel_no_posts"),
        "no_time": newest.replace('<time datetime="2026-12-21T10:00:00+00:00"', "<time"),
        "no_number": newest.replace("Spotted_DMI/106", "Spotted_DMI/photo"),
        "older_page_without_number": newest.replace("?before=105", "?before=next"),
    }

    # act
    # assert
    with pytest.raises(SourceError):
        parse_channel_page(pages[broken])


@respx.mock
def test_read_goes_back_to_the_start_of_the_window(
    recorded_pages: Path, reader: TelegramChannelReader
) -> None:
    # arrange
    respx.get(CHANNEL_URL, params={"before": "105"}).respond(
        text=page(recorded_pages, "channel_older")
    )
    respx.get(CHANNEL_URL).respond(text=page(recorded_pages, "channel_newest"))

    # act
    read = reader.read("Spotted_DMI", SINCE)

    # assert
    assert [post.number for post in read.posts] == [109, 108, 107, 106, 105, 103]
    assert read.covered_from == SINCE


@respx.mock
def test_read_stops_at_the_first_posts_of_the_channel(
    recorded_pages: Path, reader: TelegramChannelReader
) -> None:
    # arrange
    respx.get(CHANNEL_URL).respond(text=page(recorded_pages, "channel_older"))

    # act
    read = reader.read("Spotted_DMI", datetime(2026, 1, 1, tzinfo=UTC))

    # assert
    assert [post.number for post in read.posts] == [103, 102]
    assert read.covered_from == datetime(2026, 1, 1, tzinfo=UTC)


@respx.mock
def test_read_of_too_many_pages_covers_only_what_it_read(
    recorded_pages: Path, reader: TelegramChannelReader
) -> None:
    # arrange
    # Every page points to an older one with posts newer than the start of the window.
    route = respx.get(url__startswith=CHANNEL_URL).respond(
        text=page(recorded_pages, "channel_newest")
    )

    # act
    read = reader.read("Spotted_DMI", datetime(2026, 1, 1, tzinfo=UTC))

    # assert
    assert route.call_count == MAX_PAGES_PER_CHANNEL
    assert read.covered_from == datetime(2026, 12, 20, 9, 30, tzinfo=UTC)


@respx.mock
def test_read_fails_when_an_older_page_fails(
    recorded_pages: Path, reader: TelegramChannelReader
) -> None:
    # arrange
    respx.get(CHANNEL_URL, params={"before": "105"}).respond(status_code=502)
    respx.get(CHANNEL_URL).respond(text=page(recorded_pages, "channel_newest"))

    # act
    # assert
    with pytest.raises(SourceError):
        reader.read("Spotted_DMI", SINCE)
