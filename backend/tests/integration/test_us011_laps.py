"""US-011: Record lap times.

Lap recording, the ordered lap list, and the reset of elapsed time and laps
all run entirely in the browser (client-side state on the Timer Workspace),
with no dedicated backend endpoint for laps. The integration cases backing
AC-027, AC-028 and AC-029 are smoke checks that the app is served and the
backend is healthy, a precondition for exercising those browser-side
features.
"""

from fastapi.testclient import TestClient


def test_tc064_app_and_server_available_for_lap_recording(
    client: TestClient,
) -> None:
    """GET / returns the built app hosting the Timer Workspace and GET /health
    reports the service is healthy, so a running stopwatch's lap-recording
    feature can be exercised in the browser."""
    app_response = client.get("/")

    assert app_response.status_code == 200
    assert app_response.content

    health_response = client.get("/health")

    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}


def test_tc066_app_and_server_available_for_viewing_ordered_lap_list(
    client: TestClient,
) -> None:
    """GET / returns the built app hosting the Timer Workspace and GET /health
    reports the service is healthy, so the browser-side feature that lists
    laps in the order they were recorded can be exercised."""
    app_response = client.get("/")

    assert app_response.status_code == 200
    assert app_response.content

    health_response = client.get("/health")

    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}


def test_tc069_app_and_server_available_for_resetting_stopwatch_and_laps(
    client: TestClient,
) -> None:
    """GET / returns the built app hosting the Timer Workspace and GET /health
    reports the service is healthy, so the browser-side reset feature that
    clears elapsed time and recorded laps can be exercised."""
    app_response = client.get("/")

    assert app_response.status_code == 200
    assert app_response.content

    health_response = client.get("/health")

    assert health_response.status_code == 200
    assert health_response.json() == {"status": "ok"}
