"""Tests of the real files in `index/`: an invalid file or an old schema fails here."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from hub_backend.collectors.dmi_site import DMI_COURSE_IDS
from hub_backend.core.settings import Settings
from hub_backend.export_index_schema import export_index_schema
from hub_backend.main import create_app
from hub_backend.models.index import University
from hub_backend.repositories.index_files import load_index

REPOSITORY = Path(__file__).parents[3]
INDEX_FOLDER = REPOSITORY / "index"
E2E_INDEX_FOLDER = REPOSITORY / "e2e" / "index"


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


def test_backend_serves_the_subjects_of_every_dmi_course(
    universities: dict[str, University],
) -> None:
    # arrange
    departments = {department.id: department for department in universities["unict"].departments}

    # act
    course_ids = [course.id for course in departments["dmi"].degree_courses]

    # assert
    assert sorted(DMI_COURSE_IDS) == sorted(course_ids)


def test_committed_schema_matches_the_models(tmp_path: Path) -> None:
    # arrange
    output = tmp_path / "schema.json"

    # act
    export_index_schema(output)

    # assert
    committed = (INDEX_FOLDER / "schema.json").read_text(encoding="utf-8")
    assert output.read_text(encoding="utf-8") == committed


def test_index_of_the_e2e_tests_is_valid() -> None:
    # arrange
    folder = E2E_INDEX_FOLDER

    # act
    universities = load_index(folder)

    # assert
    assert [university.id for university in universities] == ["poliprova", "uniprova"]


def test_committed_index_is_served_with_both_universities() -> None:
    # arrange
    app = create_app(Settings(index_folder=INDEX_FOLDER))

    # act
    with TestClient(app) as client:
        universities = client.get("/v1/universities").json()

    # assert
    backends = {university["id"]: university["backend"] for university in universities}
    assert backends == {"polito": None, "unict": "http://localhost:8000/"}
