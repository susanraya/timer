"""US-003: Set a countdown duration in hours, minutes and seconds.

The configured duration (AC-005), its normalisation of out-of-range values
(AC-006) and the block on starting a zero duration (AC-007) are all behaviour
of the client-side Timer Workspace: the only server surface this story touches
is the health check and the page that serves it. These tests confirm that
surface is up before each piece of client behaviour is exercised.

Note: the test cases name GET /api/health, but the API spec and the app only
expose GET /health; these tests call the endpoint that exists.
"""

from fastapi.testclient import TestClient


def test_tc018_server_healthy_and_serves_workspace_before_duration_entry(
    client: TestClient,
) -> None:
    """The service is running and the Timer Workspace page is served, so a user
    can enter hours, minutes and seconds."""
    health_response = client.get("/health")
    assert health_response.status_code == 200

    page_response = client.get("/")
    assert page_response.status_code == 200
    assert page_response.content


def test_tc020_server_still_healthy_before_out_of_range_duration_entry(
    client: TestClient,
) -> None:
    """Building on TC-018, the server remains healthy before an out-of-range
    seconds or minutes value (60 or more, or negative) is entered."""
    response = client.get("/health")

    assert response.status_code == 200


def test_tc025_server_still_healthy_before_zero_duration_start_attempt(
    client: TestClient,
) -> None:
    """Building on TC-018, the server remains healthy before a start attempt is
    made with hours, minutes and seconds all zero."""
    response = client.get("/health")

    assert response.status_code == 200
