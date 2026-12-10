"""US-010: Start, pause and reset the stopwatch.

The stopwatch runs entirely in the browser with no dedicated backend
endpoints. The one integration case backing all of this story's criteria
(AC-023 through AC-026) is a smoke check that the backend is up and serves
the Timer Workspace the stopwatch lives in.
"""

from fastapi.testclient import TestClient


def test_tc012_backend_serves_the_workspace_needed_to_use_the_stopwatch(
    client: TestClient,
) -> None:
    """GET /health reports the service is healthy and GET / returns the
    built app (index page) hosting the Timer Workspace, so the stopwatch's
    start, pause, resume and reset behaviour can be exercised in the
    browser."""
    health_response = client.get("/health")

    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}

    app_response = client.get("/")

    assert app_response.status_code == 200
    assert app_response.content
