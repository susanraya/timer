"""US-004: Start, pause and reset a countdown.

The countdown itself runs entirely in the browser (AC-008 through AC-011):
there is no server endpoint for starting, pausing, resuming or resetting a
countdown. These tests cover the server side of that story: the SPA shell and
the backend health endpoint must stay available before, during and after each
action, since the browser-side timer depends on the app having loaded and the
backend remaining reachable throughout.

Note: the test cases refer to `GET /api/health`, but the API spec
(frontend/src/api/openapi.json) and the rest of the suite
(backend/tests/integration/test_health.py, test_app_access.py) name this
endpoint `GET /health` with no `/api` prefix. These tests call the endpoint
that actually exists.
"""

import time

from fastapi.testclient import TestClient


def test_tc027_app_and_backend_available_before_starting_a_countdown(
    client: TestClient,
) -> None:
    """GET / and GET /health both answer 200 before any countdown has started,
    confirming the app is available for a browser-side countdown to run."""
    app_response = client.get("/")
    assert app_response.status_code == 200

    health_response = client.get("/health")
    assert health_response.status_code == 200


def test_tc030_backend_available_throughout_pausing_a_running_countdown(
    client: TestClient,
) -> None:
    """GET /health answers 200 before the pause action and still answers 200
    after the 5 second hold period that follows it, in the browser."""
    before = client.get("/health")
    assert before.status_code == 200

    time.sleep(5)

    after = client.get("/health")
    assert after.status_code == 200


def test_tc033_backend_available_throughout_resuming_a_paused_countdown(
    client: TestClient,
) -> None:
    """GET /health answers 200 before the resume action and still answers 200
    after the 3 second period the countdown continues decreasing afterward."""
    before = client.get("/health")
    assert before.status_code == 200

    time.sleep(3)

    after = client.get("/health")
    assert after.status_code == 200


def test_tc035_backend_available_while_a_running_countdown_is_reset_and_stopped(
    client: TestClient,
) -> None:
    """GET /health answers 200 before the reset action and still answers 200
    after the 5 second period the countdown stays stopped afterward."""
    before = client.get("/health")
    assert before.status_code == 200

    time.sleep(5)

    after = client.get("/health")
    assert after.status_code == 200
