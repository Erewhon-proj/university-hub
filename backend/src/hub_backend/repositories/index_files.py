"""Read the index from its folder: one JSON file per university."""

from pathlib import Path

from pydantic import ValidationError

from hub_backend.models.index import University, UniversityFile
from hub_backend.repositories.json_files import describe, read_json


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
        data = read_json(file)
        university = UniversityFile.model_validate(data)
    except ValidationError as error:
        raise InvalidIndexError(describe(file, error)) from error
    except ValueError as error:
        raise InvalidIndexError([f"{file.name}: Invalid JSON: {error}"]) from error
    # Equal names keep ids unique across files and make a university easy to find.
    if university.id != file.stem:
        raise InvalidIndexError([f"{file.name}: id: '{university.id}' must match the file name"])
    return university
