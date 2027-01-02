"""Tests of the catalogue format: what a service, a channel and a catalogue file may contain."""

from typing import Any

import pytest
from pydantic import ValidationError

from hub_backend.models.catalogue import AccessLevel, CatalogueFile, Channel, Service


def test_service_without_optional_fields_takes_the_defaults(
    catalogue_data: dict[str, Any],
) -> None:
    # arrange
    data = catalogue_data["services"][0]

    # act
    service = Service.model_validate(data)

    # assert
    assert service.department is None
    assert service.tags == []
    assert service.access is AccessLevel.GUEST
    assert service.code is None
    assert service.icon is None
    assert service.official is False
    assert service.app is None
    assert service.logo is None


def test_service_keeps_its_app_in_the_stores(catalogue_data: dict[str, Any]) -> None:
    # arrange
    app = {"android": "org.example.campus_app", "ios": "1234567890"}
    logo = "https://www.example.org/logo.png"
    data = catalogue_data["services"][0] | {"official": True, "app": app, "logo": logo}

    # act
    service = Service.model_validate(data)

    # assert
    assert service.official is True
    assert service.app is not None
    assert (service.app.android, service.app.ios) == ("org.example.campus_app", "1234567890")
    assert str(service.logo) == logo


def test_text_in_a_third_language_is_kept(catalogue_data: dict[str, Any]) -> None:
    # arrange
    name = {"it": "Elezioni", "en": "Elections", "de": "Wahlen"}
    data = catalogue_data["services"][0] | {"name": name}

    # act
    service = Service.model_validate(data)

    # assert
    assert service.name == name


@pytest.mark.parametrize(
    ("field", "value"),
    [
        pytest.param("name", {"it": "Elezioni"}, id="name_without_english"),
        pytest.param("description", {"en": "Text"}, id="description_without_italian"),
        pytest.param("tags", [{"it": "voti"}], id="tag_without_english"),
    ],
)
def test_service_text_without_both_languages_is_rejected(
    catalogue_data: dict[str, Any], field: str, value: object
) -> None:
    # arrange
    data = catalogue_data["services"][0] | {field: value}

    # act
    with pytest.raises(ValidationError) as caught:
        Service.model_validate(data)

    # assert
    assert "give the text in Italian ('it') and English ('en')" in str(caught.value)


@pytest.mark.parametrize(
    ("index", "changes", "message"),
    [
        pytest.param(
            1,
            {"url": "https://news.example.org"},
            "a native service gives module and no url",
            id="native_with_url",
        ),
        pytest.param(
            1, {"module": None}, "a native service gives module and no url", id="native_no_module"
        ),
        pytest.param(
            0,
            {"module": "news"},
            "a service that is not native gives url and no module",
            id="web_with_module",
        ),
        pytest.param(
            0,
            {"url": None},
            "a service that is not native gives url and no module",
            id="web_without_url",
        ),
    ],
)
def test_service_with_a_wrong_destination_is_rejected(
    catalogue_data: dict[str, Any], index: int, changes: dict[str, object], message: str
) -> None:
    # arrange
    data = catalogue_data["services"][index] | changes

    # act
    with pytest.raises(ValidationError) as caught:
        Service.model_validate(data)

    # assert
    assert message in str(caught.value)


@pytest.mark.parametrize(
    ("field", "value"),
    [
        pytest.param("category", "games", id="unknown_category"),
        pytest.param("url", "http://elections.example.org", id="plain_http_url"),
        pytest.param("author", " ", id="blank_author"),
        pytest.param("id", "Elections", id="id_not_a_slug"),
        pytest.param("tagz", [], id="unknown_key"),
        pytest.param("app", {"android": "app"}, id="android_package_without_a_dot"),
        pytest.param("app", {"ios": "id123"}, id="app_store_id_not_a_number"),
        pytest.param("app", {"windows": "123"}, id="unknown_store"),
    ],
)
def test_service_with_a_wrong_field_is_rejected(
    catalogue_data: dict[str, Any], field: str, value: object
) -> None:
    # arrange
    data = catalogue_data["services"][0] | {field: value}

    # act
    with pytest.raises(ValidationError) as caught:
        Service.model_validate(data)

    # assert
    assert caught.value.errors()[0]["loc"][0] == field


@pytest.mark.parametrize(
    ("field", "value"),
    [
        pytest.param("name", {"it": "Sito"}, id="name_without_english"),
        pytest.param("platform", "myspace", id="unknown_platform"),
        pytest.param("form", "forum", id="unknown_form"),
        pytest.param("category", "sport", id="unknown_category"),
        pytest.param("url", "ftp://www.example.org", id="not_https"),
        pytest.param("maintainer", " ", id="blank_maintainer"),
    ],
)
def test_channel_with_a_wrong_field_is_rejected(
    catalogue_data: dict[str, Any], field: str, value: object
) -> None:
    # arrange
    data = catalogue_data["channels"][0] | {field: value}

    # act
    with pytest.raises(ValidationError) as caught:
        Channel.model_validate(data)

    # assert
    assert caught.value.errors()[0]["loc"][0] == field


@pytest.mark.parametrize("field", ["maintainer", "platform", "url"])
def test_channel_without_a_required_field_is_rejected(
    catalogue_data: dict[str, Any], field: str
) -> None:
    # arrange
    data = {key: value for key, value in catalogue_data["channels"][0].items() if key != field}

    # act
    with pytest.raises(ValidationError) as caught:
        Channel.model_validate(data)

    # assert
    assert caught.value.errors()[0]["loc"] == (field,)
    assert caught.value.errors()[0]["type"] == "missing"


@pytest.mark.parametrize("field", ["services", "channels"])
def test_catalogue_with_a_repeated_id_is_rejected(
    catalogue_data: dict[str, Any], field: str
) -> None:
    # arrange
    first = catalogue_data[field][0]
    catalogue_data[field] = [first, first]

    # act
    with pytest.raises(ValidationError) as caught:
        CatalogueFile.model_validate(catalogue_data)

    # assert
    assert f"{field} has the id '{first['id']}' more than once" in str(caught.value)


def test_empty_catalogue_is_valid() -> None:
    # arrange
    data: dict[str, object] = {}

    # act
    catalogue = CatalogueFile.model_validate(data)

    # assert
    assert catalogue.services == []
    assert catalogue.channels == []


SPOTTED_CHANNEL: dict[str, Any] = {
    "id": "spotted",
    "department": "math",
    "name": {"it": "Spotted Matematica", "en": "Maths Spotted"},
    "platform": "telegram",
    "form": "channel",
    "category": "activities",
    "official": False,
    "maintainer": "Studenti di Matematica",
    "url": "https://t.me/Spotted_Math",
    "spottedBot": "https://t.me/Spotted_Math_bot",
}


def test_spotted_channel_keeps_its_bot_out_of_the_answer() -> None:
    # arrange
    # act
    channel = Channel.model_validate(SPOTTED_CHANNEL)

    # assert
    assert str(channel.spotted_bot) == "https://t.me/Spotted_Math_bot"
    assert "spottedBot" not in channel.model_dump(by_alias=True)


@pytest.mark.parametrize(
    "change",
    [
        pytest.param({"form": "bot"}, id="not_a_channel"),
        pytest.param({"platform": "instagram"}, id="not_on_telegram"),
        pytest.param({"url": "https://t.me/s/Spotted_Math"}, id="channel_without_username"),
        pytest.param({"spottedBot": "https://example.org/bot"}, id="bot_not_on_telegram"),
    ],
)
def test_wrong_spotted_channel_is_rejected(change: dict[str, Any]) -> None:
    # arrange
    data = SPOTTED_CHANNEL | change

    # act
    # assert
    with pytest.raises(ValidationError, match=r"spottedBot|t\.me"):
        Channel.model_validate(data)
