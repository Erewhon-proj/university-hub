"""Tests of the real files in `backend/catalogue/`: an invalid or misnamed file fails here."""

from pathlib import Path

from fastapi import status
from fastapi.testclient import TestClient

from hub_backend.core.settings import Settings
from hub_backend.main import create_app
from hub_backend.repositories.catalogue_files import load_catalogues
from hub_backend.repositories.index_files import load_index

REPOSITORY = Path(__file__).parents[3]
INDEX_FOLDER = REPOSITORY / "index"
CATALOGUE_FOLDER = REPOSITORY / "backend" / "catalogue"


def test_every_committed_catalogue_is_named_after_a_university_of_the_index() -> None:
    # arrange
    university_ids = {university.id for university in load_index(INDEX_FOLDER)}

    # act
    file_names = {file.stem for file in CATALOGUE_FOLDER.glob("*.json")}

    # assert
    assert file_names
    assert file_names <= university_ids


def test_committed_catalogues_are_valid() -> None:
    # arrange
    universities = load_index(INDEX_FOLDER)

    # act
    catalogues = load_catalogues(CATALOGUE_FOLDER, universities)

    # assert
    assert set(catalogues) == {file.stem for file in CATALOGUE_FOLDER.glob("*.json")}


def test_backend_serves_the_dmi_services_from_the_committed_catalogue() -> None:
    # arrange
    app = create_app(Settings(index_folder=INDEX_FOLDER, catalogue_folder=CATALOGUE_FOLDER))

    # act
    with TestClient(app) as client:
        response = client.get("/v1/departments/dmi/services")

    # assert
    assert response.status_code == status.HTTP_200_OK
    departments = {service["department"] for service in response.json()}
    assert departments == {None, "dmi"}
