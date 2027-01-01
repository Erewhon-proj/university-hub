"""The services and the channels that a department shows: its own and those of its university."""

from collections.abc import Callable, Sequence
from typing import Protocol

from hub_backend.models.catalogue import (
    CatalogueFile,
    Channel,
    ChannelCategory,
    Service,
    ServiceCategory,
)
from hub_backend.models.index import University


class CatalogueRepository(Protocol):
    """Where the catalogues come from."""

    def load_for(self, universities: Sequence[University]) -> dict[str, CatalogueFile]:
        """Return the catalogue of each of these universities that has one, by university id.

        Raises when a department id belongs to more than one of the universities, because the
        catalogue is served by department id alone.
        """
        ...


class CatalogueService:
    """Answers with the catalogue of a department, read once when the service is created."""

    def __init__(self, repository: CatalogueRepository, universities: Sequence[University]) -> None:
        self._catalogues = repository.load_for(universities)
        # The repository promises that each department id belongs to one university.
        self._university_of = {
            department.id: university.id
            for university in universities
            for department in university.departments
        }

    def services(
        self, department_id: str, category: ServiceCategory | None
    ) -> list[Service] | None:
        """Return the services of the department and of its university, or None if it is unknown."""
        catalogue = self._catalogue_of(department_id)
        if catalogue is None:
            return None
        return _entries_for(catalogue.services, department_id, category, lambda s: s.category)

    def channels(
        self, department_id: str, category: ChannelCategory | None
    ) -> list[Channel] | None:
        """Return the channels of the department and of its university, or None if it is unknown."""
        catalogue = self._catalogue_of(department_id)
        if catalogue is None:
            return None
        return _entries_for(catalogue.channels, department_id, category, lambda c: c.category)

    def every_channel(self) -> list[tuple[str, Channel]]:
        """Return every channel of every catalogue, with the id of its university, in file order."""
        return [
            (university_id, channel)
            for university_id, catalogue in self._catalogues.items()
            for channel in catalogue.channels
        ]

    def _catalogue_of(self, department_id: str) -> CatalogueFile | None:
        """The catalogue of the department's university: empty when it has none."""
        university_id = self._university_of.get(department_id)
        if university_id is None:
            return None
        return self._catalogues.get(university_id, CatalogueFile())


def _entries_for[Entry: Service | Channel, Category](
    entries: Sequence[Entry],
    department_id: str,
    category: Category | None,
    category_of: Callable[[Entry], Category],
) -> list[Entry]:
    """Keep, in file order, the entries of the whole university or of the department."""
    return [
        entry
        for entry in entries
        if entry.department in (None, department_id)
        and (category is None or category_of(entry) == category)
    ]
