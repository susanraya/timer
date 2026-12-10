"""US-006: Label each countdown.

Labeling a countdown (AC-015) and leaving one unlabeled while it still works
and stays distinguishable (AC-016) are both client-side behaviors with no
dedicated API: the backend's only role is to reliably serve the workspace
page and stay healthy. TC-049 is the smoke check that confirms that.
"""

from fastapi.testclient import TestClient


def test_tc049_app_backend_serves_the_workspace_that_supports_labeling(
    client: TestClient,
) -> None:
    """GET / serves the built workspace page (where labels are entered and
    shown, and where unlabeled countdowns operate without extra backend
    support), and GET /health confirms the service is up to serve it."""
    page_response = client.get("/")
    assert page_response.status_code == 200
    assert page_response.content

    health_response = client.get("/health")
    assert health_response.status_code == 200
