"""Read the catalogue from its folder: one JSON file per university, named after its id."""

from collections.abc import Sequence
from pathlib import Path

from pydantic import ValidationError

from hub_backend.models.catalogue import CatalogueFile
from hub_backend.models.index import University
from hub_backend.repositories.json_files import describe, read_json


class InvalidCatalogueError(Exception):
    """The catalogue has at least one problem. Each one names the file and, if known, the field."""

    def __init__(self, problems: list[str]) -> None:
        super().__init__("\n".join(problems))
        self.problems = problems


class CatalogueFileRepository:
    """Gives the catalogues written in the files of a folder."""

    def __init__(self, folder: Path) -> None:
        self._folder = folder

    def load_for(self, universities: Sequence[University]) -> dict[str, CatalogueFile]:
        """Read the catalogues of these universities again at each call."""
        return load_catalogues(self._folder, universities)


def load_catalogues(folder: Path, universities: Sequence[University]) -> dict[str, CatalogueFile]:
    """Read the catalogue of each university that has a file, by university id.

    A file named after no university of the index is not read: the backend may start on another
    index, such as the invented one of the end-to-end tests. The problems of every file are
    reported together. A department id found in two universities is a problem too, because the
    catalogue is served by department id alone.
    """
    if not folder.is_dir():
        raise InvalidCatalogueError([f"no catalogue folder at {folder}"])

    catalogues: dict[str, CatalogueFile] = {}
    problems = _shared_departments(universities)
    for university in universities:
        file = folder / f"{university.id}.json"
        if not file.is_file():
            continue
        try:
            catalogues[university.id] = _load_catalogue(file, university)
        except InvalidCatalogueError as error:
            problems.extend(error.problems)
    if problems:
        raise InvalidCatalogueError(problems)
    return catalogues


def _shared_departments(universities: Sequence[University]) -> list[str]:
    """Name every department id that more than one university of the index uses."""
    owners: dict[str, list[str]] = {}
    for university in universities:
        for department in university.departments:
            owners.setdefault(department.id, []).append(university.id)
    return [
        f"department '{department_id}' is in more than one university: {', '.join(ids)}"
        for department_id, ids in owners.items()
        if len(ids) > 1
    ]


def _load_catalogue(file: Path, university: University) -> CatalogueFile:
    try:
        catalogue = CatalogueFile.model_validate(read_json(file))
    except ValidationError as error:
        raise InvalidCatalogueError(describe(file, error)) from error
    except ValueError as error:
        raise InvalidCatalogueError([f"{file.name}: Invalid JSON: {error}"]) from error
    problems = _unknown_departments(file, catalogue, university)
    if problems:
        raise InvalidCatalogueError(problems)
    return catalogue


def _unknown_departments(file: Path, catalogue: CatalogueFile, university: University) -> list[str]:
    """Name every entry whose department is not one of the university."""
    known = {department.id for department in university.departments}
    entries = [("services", entry.id, entry.department) for entry in catalogue.services] + [
        ("channels", entry.id, entry.department) for entry in catalogue.channels
    ]
    return [
        f"{file.name}: {field}.{entry_id}.department: "
        f"'{department}' is not a department of '{university.id}'"
        for field, entry_id, department in entries
        if department is not None and department not in known
    ]
