"""US-009: Stop or silence the completion alert.

Covers AC-022 (dismissing or acknowledging a completion alert stops the sound
while the countdown remains shown as completed). The dismissal itself is a
client-side, in-browser behaviour with no dedicated endpoint, so this story's
only integration test case confirms the backend and served app are reachable
to support exercising that flow end to end.
"""

from fastapi.testclient import TestClient


def test_tc039_backend_and_spa_are_reachable_for_alert_dismissal(
    client: TestClient,
) -> None:
    """GET /health reports the backend healthy and GET / serves the app page,
    confirming the environment is ready for the alert dismissal flow."""
    health_response = client.get("/health")
    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}

    app_response = client.get("/")
    assert app_response.status_code == 200
    assert app_response.content
