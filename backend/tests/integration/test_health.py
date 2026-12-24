"""Tests of the health check route."""

from fastapi import FastAPI, status
from fastapi.testclient import TestClient


def test_health_returns_ok(client: TestClient) -> None:
    # arrange
    path = "/health"

    # act
    response = client.get(path)

    # assert
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"status": "ok"}


def test_app_uses_the_given_settings(app: FastAPI) -> None:
    # arrange
    expected_title = "Test Hub"

    # act
    title = app.title

    # assert
    assert title == expected_title
