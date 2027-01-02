"""Tests of what the collectors of the DMI site share."""

from typing import Any

import pytest

from hub_backend.collectors.dmi_site import dmi_courses_in_index
from hub_backend.models.index import University


def university(data: dict[str, Any], department_id: str, *course_ids: str) -> University:
    """The sample university, with one department that has these courses."""
    courses = [
        {
            "id": course_id,
            "name": {"it": "Corso"},
            "level": "bachelor",
            "website": "https://math.example.org",
        }
        for course_id in course_ids
    ]
    department = {**data["departments"][0], "id": department_id, "degreeCourses": courses}
    return University.model_validate({**data, "departments": [department]})


@pytest.mark.parametrize(
    ("department_id", "course_ids", "expected"),
    [
        pytest.param(
            "dmi",
            ("l-31", "l-35", "lm-18", "lm-40"),
            ("l-31", "lm-18", "l-35", "lm-40"),
            id="every_course_in_reading_order",
        ),
        pytest.param("dmi", ("l-35", "l-99"), ("l-35",), id="only_the_courses_of_the_site"),
        pytest.param("physics", ("l-31",), (), id="same_course_in_another_department"),
    ],
)
def test_dmi_courses_in_index_keeps_the_courses_of_the_department(
    university_data: dict[str, Any],
    department_id: str,
    course_ids: tuple[str, ...],
    expected: tuple[str, ...],
) -> None:
    # arrange
    catania = university(university_data, department_id, *course_ids)

    # act
    found = dmi_courses_in_index(catania)

    # assert
    assert found == expected


def test_dmi_courses_in_index_without_the_university_are_none() -> None:
    # arrange
    # act
    found = dmi_courses_in_index(None)

    # assert
    assert found == ()
