"""Universities offered by the backend."""

from typing import Protocol

from hub_backend.models.index import University


class UniversityRepository(Protocol):
    """Where the universities come from."""

    def load_all(self) -> list[University]:
        """Return every university, in the order to show them."""
        ...


class UniversityService:
    """Answers questions about the universities, read once when the service is created."""

    def __init__(self, repository: UniversityRepository) -> None:
        self._universities = {university.id: university for university in repository.load_all()}

    def list_all(self) -> list[University]:
        """Return every university, in the order of the repository."""
        return list(self._universities.values())

    def find(self, university_id: str) -> University | None:
        """Return the university with this id, or None if there is none."""
        return self._universities.get(university_id)
