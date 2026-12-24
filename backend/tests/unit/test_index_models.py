"""Tests of the index format: what a university file may and may not contain."""

from copy import deepcopy
from typing import Any

import pytest
from pydantic import ValidationError

from hub_backend.models.index import CourseLevel, University, UniversityFile

COURSE = {
    "id": "l-31",
    "name": {"it": "Informatica", "en": "Computer Science"},
    "level": "bachelor",
    "website": "https://www.example.org/l-31",
}


def set_field(data: dict[str, Any], path: str, value: object) -> None:
    """Set the field at a dotted path, for example `departments.0.name`."""
    *parents, last = path.split(".")
    target: Any = data
    for key in parents:
        target = target[int(key)] if key.isdigit() else target[key]
    target[last] = value


def test_university_without_optional_fields_is_valid(university_data: dict[str, Any]) -> None:
    # arrange
    minimal_data = university_data

    # act
    university = University.model_validate(minimal_data)

    # assert
    assert university.backend is None
    assert university.info.student_office is None
    assert university.departments[0].degree_courses == []


def test_university_with_every_field_is_valid(university_data: dict[str, Any]) -> None:
    # arrange
    office = {
        "phones": ["+39 095 000000"],
        "email": "office@example.org",
        "openingHours": {"it": "Lunedì 9-12", "en": "Monday 9-12"},
    }
    set_field(university_data, "$schema", "../schema.json")
    set_field(university_data, "backend", "http://localhost:8000")
    set_field(university_data, "info.studentOffice", office)
    set_field(university_data, "departments.0.info.studentOffice", office)
    set_field(university_data, "departments.0.degreeCourses", [COURSE])

    # act
    university = UniversityFile.model_validate(university_data)

    # assert
    course = university.departments[0].degree_courses[0]
    assert course.level is CourseLevel.BACHELOR
    assert course.name["en"] == "Computer Science"
    assert str(university.backend) == "http://localhost:8000/"
    assert "$schema" not in university.model_dump(by_alias=True)


@pytest.mark.parametrize("field", ["id", "name", "language", "info", "departments"])
def test_university_without_a_required_field_is_rejected(
    university_data: dict[str, Any], field: str
) -> None:
    # arrange
    del university_data[field]

    # act
    with pytest.raises(ValidationError) as caught:
        University.model_validate(university_data)

    # assert
    [error] = caught.value.errors()
    assert error["type"] == "missing"
    assert error["loc"] == (field,)


def test_university_with_a_field_in_snake_case_is_rejected(
    university_data: dict[str, Any],
) -> None:
    # arrange
    university_data["short_name"] = university_data.pop("shortName")

    # act
    with pytest.raises(ValidationError) as caught:
        University.model_validate(university_data)

    # assert
    errors = {error["loc"]: error["type"] for error in caught.value.errors()}
    assert errors == {("shortName",): "missing", ("short_name",): "extra_forbidden"}


@pytest.mark.parametrize(
    ("path", "value", "error_path"),
    [
        pytest.param("city", "  ", "city", id="empty_text"),
        pytest.param("citty", "Esempio", "citty", id="unknown_field"),
        pytest.param("id", "My University", "id", id="id_not_kebab_case"),
        pytest.param("departments", [], "departments", id="no_department"),
        pytest.param("info.website", "http://example.org", "info.website", id="website_not_https"),
        pytest.param("backend", "ftp://example.org", "backend", id="backend_not_http"),
        pytest.param("accent.light", "red", "accent.light", id="colour_not_hexadecimal"),
        pytest.param("language", "ita", "language", id="language_of_three_letters"),
        pytest.param("name", {}, "name", id="name_in_no_language"),
        pytest.param(
            "info.studentOffice", {}, "info.studentOffice", id="office_without_any_contact"
        ),
        pytest.param(
            "info.studentOffice",
            {"email": "office"},
            "info.studentOffice.email",
            id="email_not_valid",
        ),
        pytest.param(
            "info.studentOffice",
            {"email": "Mario Rossi <office@example.org>"},
            "info.studentOffice.email",
            id="email_with_the_name_of_a_person",
        ),
        pytest.param(
            "info.studentOffice",
            {"phones": ["095 000000"]},
            "info.studentOffice.phones.0",
            id="phone_without_international_prefix",
        ),
        pytest.param(
            "departments.0.degreeCourses",
            [COURSE | {"level": "phd"}],
            "departments.0.degreeCourses.0.level",
            id="unknown_course_level",
        ),
    ],
)
def test_university_with_a_wrong_value_names_the_field(
    university_data: dict[str, Any], path: str, value: object, error_path: str
) -> None:
    # arrange
    set_field(university_data, path, value)

    # act
    with pytest.raises(ValidationError) as caught:
        University.model_validate(university_data)

    # assert
    [error] = caught.value.errors()
    assert ".".join(str(part) for part in error["loc"]) == error_path


def test_university_with_repeated_department_id_is_rejected(
    university_data: dict[str, Any],
) -> None:
    # arrange
    university_data["departments"] *= 2

    # act
    with pytest.raises(ValidationError) as caught:
        University.model_validate(university_data)

    # assert
    [error] = caught.value.errors()
    assert error["msg"] == "Value error, departments has the id 'math' more than once"


def test_university_with_same_course_id_in_two_departments_is_rejected(
    university_data: dict[str, Any],
) -> None:
    # arrange
    first = university_data["departments"][0]
    first["degreeCourses"] = [COURSE]
    second = deepcopy(first)
    second["id"] = "physics"
    university_data["departments"].append(second)

    # act
    with pytest.raises(ValidationError) as caught:
        University.model_validate(university_data)

    # assert
    [error] = caught.value.errors()
    assert error["msg"] == "Value error, degreeCourses has the id 'l-31' more than once"


@pytest.mark.parametrize(
    ("path", "value", "error_path"),
    [
        pytest.param("name", {"en": "Sample"}, "name", id="university"),
        pytest.param("departments.0.name", {"en": "Maths"}, "departments.math.name", id="dept"),
        pytest.param(
            "departments.0.degreeCourses",
            [COURSE | {"name": {"en": "Computer Science"}}],
            "departments.math.degreeCourses.l-31.name",
            id="course",
        ),
        pytest.param(
            "info.studentOffice",
            {"openingHours": {"en": "Monday 9-12"}},
            "info.studentOffice.openingHours",
            id="opening_hours",
        ),
    ],
)
def test_university_with_text_not_in_the_main_language_is_rejected(
    university_data: dict[str, Any], path: str, value: object, error_path: str
) -> None:
    # arrange
    set_field(university_data, path, value)
    expected = f"{error_path} has no text in the main language 'it'"

    # act
    with pytest.raises(ValidationError) as caught:
        University.model_validate(university_data)

    # assert
    [error] = caught.value.errors()
    assert error["msg"] == f"Value error, {expected}"
