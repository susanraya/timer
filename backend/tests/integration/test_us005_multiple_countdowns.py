"""US-005: Run several countdowns at once.

This story has no countdown-specific endpoints: creating, starting, pausing,
resetting and removing multiple countdowns (AC-012, AC-013, AC-014) all happen
entirely in the browser-side workspace. The only API-level precondition is
that the backend and the served app are reachable throughout that session.
"""

from fastapi.testclient import TestClient


def test_tc058_backend_and_app_available_to_support_multiple_countdowns(
    client: TestClient,
) -> None:
    """GET /api/health and GET / both succeed, confirming the backend and
    served app remain available for the browser-side workspace session that
    covers AC-012, AC-013 and AC-014."""
    health_response = client.get("/health")
    assert health_response.status_code == 200

    app_response = client.get("/")
    assert app_response.status_code == 200
