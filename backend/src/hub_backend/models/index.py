"""Format of the index: one JSON file per university, with its departments and degree courses."""

from collections.abc import Iterable, Iterator
from enum import StrEnum
from typing import Annotated, Self

from pydantic import (
    AnyUrl,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    HttpUrl,
    StringConstraints,
    UrlConstraints,
    model_validator,
)

from hub_backend.models.base import ApiModel

Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Phone = Annotated[str, StringConstraints(pattern=r"^\+[0-9][0-9 ]{5,}$")]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]
HttpsUrl = Annotated[
    AnyUrl,
    UrlConstraints(allowed_schemes=["https"], host_required=True),
    # Pydantic does not write the scheme in the JSON Schema by itself.
    Field(json_schema_extra={"pattern": "^https://"}),
]


def _reject_display_name(value: object) -> object:
    """Refuse `Name <address>`, which EmailStr accepts: contacts never name a person."""
    if isinstance(value, str) and "<" in value:
        raise ValueError("write only the address, without a name")
    return value


OfficeEmail = Annotated[EmailStr, BeforeValidator(_reject_display_name)]

# Two lowercase letters, as in ISO 639-1: "it", "en", "de".
LanguageCode = Annotated[str, StringConstraints(pattern=r"^[a-z]{2}$")]
# The same text in one or more languages: {"it": "Informatica", "en": "Computer Science"}.
LocalizedText = Annotated[
    dict[LanguageCode, Text],
    Field(min_length=1, json_schema_extra={"additionalProperties": False}),
]


class IndexModel(ApiModel):
    """Accepts only the camelCase names of the format, so that a typing mistake is an error."""

    model_config = ConfigDict(extra="forbid", populate_by_name=False)


class CourseLevel(StrEnum):
    """Level of a degree course."""

    BACHELOR = "bachelor"
    MASTER = "master"


class DegreeCourse(IndexModel):
    """A degree course and its official page."""

    id: Slug
    name: LocalizedText
    level: CourseLevel
    website: HttpsUrl


class StudentOffice(IndexModel):
    """Public contacts of an office, never of a named person."""

    phones: list[Phone] = Field(default_factory=list)
    email: OfficeEmail | None = None
    opening_hours: LocalizedText | None = None

    @model_validator(mode="after")
    def check_not_empty(self) -> Self:
        """An office with no information must be left out of the file."""
        if not (self.phones or self.email or self.opening_hours):
            raise ValueError("give at least one of phones, email and openingHours")
        return self


class InfoSheet(IndexModel):
    """Where a university or a department is, and how to reach it."""

    address: Text
    website: HttpsUrl
    student_office: StudentOffice | None = None


class Department(IndexModel):
    """A department and its degree courses."""

    id: Slug
    name: LocalizedText
    short_name: Text
    info: InfoSheet
    degree_courses: list[DegreeCourse] = Field(default_factory=list)


class AccentColors(IndexModel):
    """Accent colour of a university in the two themes of the app."""

    light: HexColor
    dark: HexColor


class UniversitySummary(IndexModel):
    """The essential data of a university, enough to show it in a list."""

    id: Slug
    name: LocalizedText
    short_name: Text
    city: Text
    language: LanguageCode
    accent: AccentColors
    # Without a backend the app shows sample data. Plain http is allowed for local networks.
    backend: HttpUrl | None = Field(
        default=None,
        description="Address of the backend of the university. "
        "Without a path, the API returns it with a final slash: `http://localhost:8000/`.",
    )


class University(UniversitySummary):
    """A whole university: who it is and what it offers."""

    info: InfoSheet
    departments: Annotated[list[Department], Field(min_length=1)]

    @model_validator(mode="after")
    def check_unique_ids(self) -> Self:
        """Department ids and degree course ids are unique in the whole university."""
        courses = [course for dept in self.departments for course in dept.degree_courses]
        reject_duplicates("departments", (department.id for department in self.departments))
        reject_duplicates("degreeCourses", (course.id for course in courses))
        return self

    @model_validator(mode="after")
    def check_main_language(self) -> Self:
        """Every localised text exists at least in the main language."""
        for path, text in self._localized_texts():
            if self.language not in text:
                raise ValueError(f"{path} has no text in the main language '{self.language}'")
        return self

    def _localized_texts(self) -> Iterator[tuple[str, LocalizedText]]:
        """Yield every localised text with its position in the file."""
        yield "name", self.name
        yield from _opening_hours("info", self.info)
        for department in self.departments:
            department_path = f"departments.{department.id}"
            yield f"{department_path}.name", department.name
            yield from _opening_hours(f"{department_path}.info", department.info)
            for course in department.degree_courses:
                yield f"{department_path}.degreeCourses.{course.id}.name", course.name


class UniversityFile(University):
    """A university as written in its file, which may point to the JSON Schema."""

    schema_reference: str | None = Field(default=None, alias="$schema", exclude=True)


def _opening_hours(path: str, info: InfoSheet) -> Iterator[tuple[str, LocalizedText]]:
    office = info.student_office
    if office and office.opening_hours:
        yield f"{path}.studentOffice.openingHours", office.opening_hours


def reject_duplicates(field: str, ids: Iterable[str]) -> None:
    """Raise ValueError when an id appears twice in the list named `field`."""
    seen: set[str] = set()
    for item_id in ids:
        if item_id in seen:
            raise ValueError(f"{field} has the id '{item_id}' more than once")
        seen.add(item_id)
