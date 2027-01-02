"""Posts of a public Telegram channel, from its web preview at `https://t.me/s/<channel>`.

The preview opens without a login and shows the 20 newest posts; each page links to the older one.
Of each post only its number, its time, its text and the kind of media it shows are kept: no
picture, video, view count, reaction or name.
"""

from dataclasses import dataclass
from datetime import datetime
from urllib.parse import parse_qs, urlparse

from bs4 import BeautifulSoup, Tag

from hub_backend.core.errors import SourceError
from hub_backend.core.polite_client import PoliteClient
from hub_backend.models.spotted import TELEGRAM_URL, ChannelRead, CollectedPost, SpottedMedia

# `t.me/robots.txt` asks for no delay: this one keeps the load light.
TELEGRAM_DELAY_SECONDS = 5
# At 20 posts a page, far more than the posts of a month of a Spotted channel.
MAX_PAGES_PER_CHANNEL = 10
# The media of a post that the web page does not show, or shows only as a box that sends to
# Telegram: a file, a poll, a voice message, a round video, a sticker, a place.
OTHER_MEDIA = ", ".join(
    (
        ".tgme_widget_message_document_wrap",
        ".tgme_widget_message_poll",
        ".tgme_widget_message_voice_player",
        ".tgme_widget_message_roundvideo_player",
        ".tgme_widget_message_sticker_wrap",
        ".tgme_widget_message_location_wrap",
        ".message_media_not_supported_wrap",
    )
)


@dataclass(frozen=True)
class ChannelPage:
    """The posts of one page, newest first, and the `before` number of the older page."""

    posts: list[CollectedPost]
    # Null on the page of the first posts of the channel.
    older_page: int | None


class TelegramChannelReader:
    """Reads the posts of a channel back to a moment, one page after the other."""

    def __init__(self, client: PoliteClient) -> None:
        self._client = client

    def read(self, username: str, since: datetime) -> ChannelRead:
        """Return the posts published from `since` on, reading at most `MAX_PAGES_PER_CHANNEL`.

        When the last page read still holds only newer posts, the read did not reach `since`:
        `covered_from` is then the oldest post read, so that nothing older is taken as removed.
        A page that cannot be read fails the whole read.
        """
        posts: list[CollectedPost] = []
        url = f"{TELEGRAM_URL}/s/{username}"
        for _ in range(MAX_PAGES_PER_CHANNEL):
            page = parse_channel_page(self._client.get_text(url))
            posts.extend(post for post in page.posts if post.published_at >= since)
            if page.older_page is None or page.posts[-1].published_at < since:
                return ChannelRead(posts=tuple(posts), covered_from=since)
            url = f"{TELEGRAM_URL}/s/{username}?before={page.older_page}"
        covered_from = min((post.published_at for post in posts), default=since)
        return ChannelRead(posts=tuple(posts), covered_from=covered_from)


def parse_channel_page(page: str) -> ChannelPage:
    """Return the posts of a page of the preview, newest first. A page with no post is an error."""
    document = BeautifulSoup(page, "html.parser")
    messages = document.select("div.tgme_widget_message[data-post]")
    if not messages:
        raise SourceError("the page of the channel shows no post")
    posts = [_post(message) for message in messages]
    posts.sort(key=lambda post: post.number, reverse=True)
    return ChannelPage(posts=posts, older_page=_older_page(document))


def _post(message: Tag) -> CollectedPost:
    number = str(message["data-post"]).rpartition("/")[2]
    time = message.select_one("a.tgme_widget_message_date time[datetime]")
    if not number.isdigit() or time is None:
        raise SourceError(f"a post has no number or no time: {message.get('data-post')}")
    text = _text(message)
    return CollectedPost(
        number=int(number),
        published_at=datetime.fromisoformat(str(time["datetime"])),
        text=text,
        media=_media(message, text),
    )


def _text(message: Tag) -> str:
    """The text of the post itself, not that of a post it answers, with its line breaks."""
    text = message.select_one("div.tgme_widget_message_bubble > div.tgme_widget_message_text")
    if text is None:
        return ""
    for line_break in text.find_all("br"):
        line_break.replace_with("\n")
    return text.get_text().strip()


def _media(message: Tag, text: str) -> SpottedMedia:
    """The kind of media of a post. A video comes first: its player holds a box that sends to
    Telegram too. A post with no text and no media the page shows has something only Telegram
    shows."""
    if message.select_one("a.tgme_widget_message_video_player") is not None:
        return SpottedMedia.VIDEO
    if message.select_one("a.tgme_widget_message_photo_wrap") is not None:
        return SpottedMedia.PHOTO
    if not text or message.select_one(OTHER_MEDIA) is not None:
        return SpottedMedia.OTHER
    return SpottedMedia.NONE


def _older_page(document: BeautifulSoup) -> int | None:
    """The `before` number of the link to the older page, if the page has one."""
    link = document.select_one("link[rel=prev][href]")
    if link is None:
        return None
    before = parse_qs(urlparse(str(link["href"])).query).get("before", [])
    if not before or not before[0].isdigit():
        raise SourceError(f"the link to the older page has no number: {link['href']}")
    return int(before[0])
