"""Format of the catalogue: the services and the channels of a university, one JSON file each."""

import re
from enum import StrEnum
from typing import Annotated, Self

from pydantic import AfterValidator, Field, model_validator

from hub_backend.models.index import (
    HttpsUrl,
    IndexModel,
    LocalizedText,
    Slug,
    Text,
    reject_duplicates,
)


def _require_italian_and_english(text: dict[str, str]) -> dict[str, str]:
    """The app speaks Italian and English, so every text of the catalogue exists in both."""
    if "it" not in text or "en" not in text:
        raise ValueError("give the text in Italian ('it') and English ('en')")
    return text


# A localised text that has at least Italian and English.
BilingualText = Annotated[LocalizedText, AfterValidator(_require_italian_and_english)]


class ServiceCategory(StrEnum):
    """What a service helps with."""

    STUDY = "study"
    INFORMATION = "information"
    CANTEEN = "canteen"
    COMMUNITY = "community"
    WORK = "work"
    SPORT = "sport"
    REPRESENTATION = "representation"
    TRANSPORT = "transport"


class ServiceKind(StrEnum):
    """How a service opens."""

    NATIVE = "native"
    WEB = "web"
    TELEGRAM = "telegram"
    EXTERNAL = "external"


class AccessLevel(StrEnum):
    """The mock access level of the app that a service needs."""

    GUEST = "guest"
    VERIFIED = "verified"
    OFFICIAL = "official"


class ChannelPlatform(StrEnum):
    """Where a channel or link is published."""

    WEBSITE = "website"
    TELEGRAM = "telegram"
    INSTAGRAM = "instagram"
    FACEBOOK = "facebook"
    YOUTUBE = "youtube"
    LINKEDIN = "linkedin"
    GITHUB = "github"
    TEAMS = "teams"
    OTHER = "other"


class ChannelForm(StrEnum):
    """What a channel or link is on its platform."""

    SITE = "site"
    PROFILE = "profile"
    CHANNEL = "channel"
    BOT = "bot"
    GROUP = "group"
    APP = "app"
    WEB = "web"


class ChannelCategory(StrEnum):
    """What a channel or link is about."""

    UNIVERSITY = "university"
    DEPARTMENT = "department"
    SUBJECTS = "subjects"
    ACTIVITIES = "activities"


# The id of an Android app on the Play Store, such as "com.example.app".
AndroidPackage = Annotated[str, Field(pattern=r"^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$")]
# The number of an app on the App Store, as in "apps.apple.com/app/id1234567890".
AppStoreId = Annotated[str, Field(pattern=r"^[0-9]+$")]


class StoreApp(IndexModel):
    """The app of a service in the stores, which the hub opens directly in place of its site."""

    android: AndroidPackage | None = None
    ios: AppStoreId | None = None


class Service(IndexModel):
    """A service built by the community: a module of the app, a web app, a bot or another app."""

    id: Slug
    # None: the service is for the whole university.
    department: Slug | None = None
    name: BilingualText
    description: BilingualText
    category: ServiceCategory
    tags: list[BilingualText] = Field(default_factory=list)
    kind: ServiceKind
    author: Text
    # The repository of the source code, where problems are reported.
    code: HttpsUrl | None = None
    icon: Slug | None = None
    access: AccessLevel = AccessLevel.GUEST
    # Where a service that is not native opens.
    url: HttpsUrl | None = None
    # The screen of the app that a native service opens. The app shows only the modules it has.
    module: Slug | None = None
    # Whether the body that runs the service publishes it, as the university or the bus company,
    # and not the community.
    official: bool = False
    # The app of a service that is also a site.
    app: StoreApp | None = None
    # The official logo of the service, a square picture. The app draws its own icon without it.
    logo: HttpsUrl | None = None

    @model_validator(mode="after")
    def check_destination(self) -> Self:
        """A native service opens a module of the app, every other one an address."""
        if self.kind is ServiceKind.NATIVE:
            if self.module is None or self.url is not None:
                raise ValueError("a native service gives module and no url")
        elif self.url is None or self.module is not None:
            raise ValueError("a service that is not native gives url and no module")
        return self


# The address of a public channel or bot on Telegram, with its username.
TELEGRAM_ADDRESS = re.compile(r"^https://t\.me/(?P<username>[A-Za-z][A-Za-z0-9_]{3,31})$")


def telegram_username(url: object) -> str | None:
    """The username in the address of a channel or bot on Telegram, or None for another address."""
    match = TELEGRAM_ADDRESS.match(str(url))
    return match["username"] if match else None


class Channel(IndexModel):
    """A public channel, profile, site or bot, official or kept by the community."""

    id: Slug
    # None: the channel is for the whole university.
    department: Slug | None = None
    name: BilingualText
    platform: ChannelPlatform
    form: ChannelForm
    category: ChannelCategory
    official: bool
    maintainer: Text
    url: HttpsUrl
    # Given only for a Spotted channel on Telegram: the bot that receives the posts to publish in
    # it. The backend reads the posts of such a channel and serves them on their own route; the
    # answer of the channels leaves the field out, and the app lists the channel like any other.
    spotted_bot: HttpsUrl | None = Field(default=None, exclude=True)

    @model_validator(mode="after")
    def check_spotted(self) -> Self:
        """The posts are read only from a Telegram channel, and published through a Telegram bot."""
        if self.spotted_bot is None:
            return self
        if self.platform is not ChannelPlatform.TELEGRAM or self.form is not ChannelForm.CHANNEL:
            raise ValueError("only a Telegram channel gives spottedBot")
        if telegram_username(self.url) is None or telegram_username(self.spotted_bot) is None:
            raise ValueError("a Spotted channel and its bot are addresses as https://t.me/<name>")
        return self


class CatalogueFile(IndexModel):
    """The catalogue of one university, as written in its file."""

    services: list[Service] = Field(default_factory=list)
    channels: list[Channel] = Field(default_factory=list)

    @model_validator(mode="after")
    def check_unique_ids(self) -> Self:
        """Service ids and channel ids are unique in the file."""
        reject_duplicates("services", (service.id for service in self.services))
        reject_duplicates("channels", (channel.id for channel in self.channels))
        return self
