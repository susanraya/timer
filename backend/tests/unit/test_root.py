"""Unit tests for US-001.1: GET / serves the SPA with no authentication gate."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def root_client() -> TestClient:
    """The app with no dependency override: GET / touches no database and no auth."""
    return TestClient(app)


def test_ac001_serves_a_page_with_no_credential_sent(root_client: TestClient) -> None:
    """A request with no header at all still gets the app, not a login redirect."""
    response = root_client.get("/")
    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert response.history == []


def test_ac002_ignores_an_authorization_header_entirely(root_client: TestClient) -> None:
    """Nothing in the request path checks any credential: a bogus one changes nothing."""
    plain = root_client.get("/")
    with_header = root_client.get("/", headers={"Authorization": "Bearer not-a-real-token"})
    assert with_header.status_code == plain.status_code == 200
    assert with_header.text == plain.text


def test_ac001_falls_back_to_a_shell_when_no_build_is_present(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A checkout with no `npm run build` yet still answers 200 with a page body."""
    monkeypatch.setenv("FRONTEND_DIST_DIR", str(tmp_path / "does-not-exist"))
    client = TestClient(app)
    response = client.get("/")
    assert response.status_code == 200
    assert '<div id="root">' in response.text


def test_ac001_serves_the_built_index_when_present(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """When a build ships, its exact index.html is served, not the fallback shell."""
    dist = tmp_path / "dist"
    dist.mkdir()
    marker = "<title>built-shell-marker</title>"
    (dist / "index.html").write_text(
        f"<!doctype html><html><head>{marker}</head><body></body></html>", encoding="utf-8"
    )
    monkeypatch.setenv("FRONTEND_DIST_DIR", str(dist))
    client = TestClient(app)
    response = client.get("/")
    assert response.status_code == 200
    assert marker in response.text
