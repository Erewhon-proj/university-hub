"""Tests of the real files in `index/`: an invalid file or an old schema fails here."""

from pathlib import Path

import pytest

from hub_backend.export_index_schema import export_index_schema
from hub_backend.models.index import University
from hub_backend.repositories.index_files import load_index

INDEX_FOLDER = Path(__file__).parents[3] / "index"


@pytest.fixture
def universities() -> dict[str, University]:
    """Universities of the real index, by id."""
    return {university.id: university for university in load_index(INDEX_FOLDER)}


@pytest.mark.parametrize(
    ("university_id", "has_backend"),
    [
        pytest.param("unict", True, id="catania_with_backend"),
        pytest.param("polito", False, id="torino_with_sample_data"),
    ],
)
def test_committed_university_declares_whether_it_has_a_backend(
    universities: dict[str, University], university_id: str, has_backend: bool
) -> None:
    # arrange
    university = universities[university_id]

    # act
    backend = university.backend

    # assert
    assert (backend is not None) == has_backend


def test_committed_dmi_lists_its_four_degree_courses(universities: dict[str, University]) -> None:
    # arrange
    departments = {department.id: department for department in universities["unict"].departments}

    # act
    course_ids = [course.id for course in departments["dmi"].degree_courses]

    # assert
    assert course_ids == ["l-31", "l-35", "lm-18", "lm-40"]


def test_committed_schema_matches_the_models(tmp_path: Path) -> None:
    # arrange
    output = tmp_path / "schema.json"

    # act
    export_index_schema(output)

    # assert
    committed = (INDEX_FOLDER / "schema.json").read_text(encoding="utf-8")
    assert output.read_text(encoding="utf-8") == committed
