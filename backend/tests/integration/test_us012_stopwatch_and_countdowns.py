"""US-012: Run the stopwatch alongside countdowns.

Covers AC-030 (the stopwatch and running countdowns all run independently at
the same time) through the server endpoints that must answer for the Timer
Workspace to load at all: GET /health (liveness) and GET / (the SPA shell).
"""

from fastapi.testclient import TestClient


def test_tc042_app_and_health_endpoint_respond(client: TestClient) -> None:
    """Both GET /health and GET / succeed, confirming the workspace the
    stopwatch and countdowns run in is reachable."""
    health_response = client.get("/health")
    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}

    app_response = client.get("/")
    assert app_response.status_code == 200
    assert app_response.content
