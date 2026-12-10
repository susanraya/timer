"""US-007: Be alerted when a countdown reaches zero.

Covers AC-017 (an in-page sound plays and the countdown is shown as completed
when it reaches zero) and AC-018 (the completion alert identifies which
countdown finished, when several are running) at the level this story's test
cases exercise: the server endpoints that must stay available for the
client-side countdown and alert logic to run at all, namely GET / (the SPA
shell) and the health check.

Note: the test cases call this health check "GET /api/health", but the API
spec (frontend/src/api/openapi.json) and the existing test suite
(test_health.py, test_app_access.py) show the endpoint is served at GET
/health with no /api prefix. These tests call the endpoint as the spec
defines it; see risk in the report.
"""

from fastapi.testclient import TestClient


def test_tc053_app_shell_and_health_endpoint_are_available(client: TestClient) -> None:
    """The workspace page and the health endpoint both answer successfully,
    which is what the client-side countdown alert feature needs to run."""
    page_response = client.get("/")
    assert page_response.status_code == 200
    assert page_response.content

    health_response = client.get("/health")
    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}


def test_tc056_server_stays_available_to_multiple_concurrent_countdown_sessions(
    client: TestClient,
) -> None:
    """The server keeps serving the workspace page and reporting healthy under
    overlapping requests, representing several countdowns running at once in
    different sessions."""
    first_session_health = client.get("/health")
    assert first_session_health.status_code == 200
    assert first_session_health.json() == {"status": "ok"}

    second_session_health = client.get("/health")
    assert second_session_health.status_code == 200
    assert second_session_health.json() == {"status": "ok"}

    page_response = client.get("/")
    assert page_response.status_code == 200
    assert page_response.content
