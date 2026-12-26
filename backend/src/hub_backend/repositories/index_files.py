"""Read the index from its folder: one JSON file per university."""

import json
from pathlib import Path

from pydantic import ValidationError

from hub_backend.models.index import University, UniversityFile


class InvalidIndexError(Exception):
    """The index has at least one problem. Each one names the file and, if known, the field."""

    def __init__(self, problems: list[str]) -> None:
        super().__init__("\n".join(problems))
        self.problems = problems


class IndexFileRepository:
    """Gives the universities written in the files of the index."""

    def __init__(self, folder: Path) -> None:
        self._folder = folder

    def load_all(self) -> list[University]:
        """Read every file again at each call."""
        return load_index(self._folder)


def load_index(folder: Path) -> list[University]:
    """Read every university, sorted by file name.

    One wrong file does not hide the others: the problems of every file are reported together.
    Rules about a whole university are checked only once its single fields are valid.
    """
    files = sorted((folder / "universities").glob("*.json"))
    if not files:
        raise InvalidIndexError([f"no university file in {folder / 'universities'}"])

    universities: list[University] = []
    problems: list[str] = []
    for file in files:
        try:
            universities.append(_load_university(file))
        except InvalidIndexError as error:
            problems.extend(error.problems)
    if problems:
        raise InvalidIndexError(problems)
    return universities


def _load_university(file: Path) -> University:
    try:
        data = json.loads(file.read_text(encoding="utf-8"), object_pairs_hook=_unique_keys)
        university = UniversityFile.model_validate(data)
    except ValidationError as error:
        raise InvalidIndexError(_describe(file, error)) from error
    except ValueError as error:
        raise InvalidIndexError([f"{file.name}: Invalid JSON: {error}"]) from error
    # Equal names keep ids unique across files and make a university easy to find.
    if university.id != file.stem:
        raise InvalidIndexError([f"{file.name}: id: '{university.id}' must match the file name"])
    return university


def _unique_keys(pairs: list[tuple[str, object]]) -> dict[str, object]:
    """Build a JSON object, refusing a repeated key instead of keeping only its last value."""
    result: dict[str, object] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"'{key}' is repeated in the same object")
        result[key] = value
    return result


def _describe(file: Path, error: ValidationError) -> list[str]:
    """Turn each Pydantic error into `<file>: <field>: <message>`."""
    problems: list[str] = []
    for detail in error.errors():
        # Rules about the whole university have no field.
        field = ".".join(str(part) for part in detail["loc"])
        message = detail["msg"].removeprefix("Value error, ")
        problems.append(": ".join(part for part in (file.name, field, message) if part))
    return problems
