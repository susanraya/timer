"""US-008: Receive a browser notification on completion.

AC-019, AC-020 and AC-021 describe browser-side behaviour (requesting and
reacting to the Notifications API) that is not exercised by any backend
endpoint. TC-070 covers the shared precondition for all three criteria: that
the app server is healthy and serves the SPA that browser-side notification
features run in.
"""

from fastapi.testclient import TestClient


def test_tc070_app_server_is_reachable_for_notifications(client: TestClient) -> None:
    """The backend is healthy and the SPA is served, so the browser-side
    notification feature has a working app to load into."""
    health_response = client.get("/health")

    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}

    app_response = client.get("/")

    assert app_response.status_code == 200
    assert app_response.content
