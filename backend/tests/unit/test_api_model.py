"""Tests of the base model of the API."""

import pytest

from hub_backend.models.base import ApiModel


class SampleOffice(ApiModel):
    """Small model used only by these tests."""

    name: str
    office_hours: str


@pytest.mark.parametrize(
    "payload",
    [
        pytest.param({"name": "Help desk", "officeHours": "9-12"}, id="camel_case_from_json"),
        pytest.param({"name": "Help desk", "office_hours": "9-12"}, id="snake_case_from_python"),
    ],
)
def test_api_model_accepts_both_cases_and_dumps_camel_case(payload: dict[str, str]) -> None:
    # arrange
    expected = {"name": "Help desk", "officeHours": "9-12"}

    # act
    office = SampleOffice.model_validate(payload)

    # assert
    assert office.model_dump(by_alias=True) == expected
