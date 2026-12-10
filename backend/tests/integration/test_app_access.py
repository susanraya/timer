"""US-001: Open and use the app without signing in.

Covers AC-001 (the app is usable with no sign-up, login, or payment step) and
AC-002 (no account, login, or billing feature is present) through the two
server endpoints the app exposes: GET / (the SPA shell) and GET /health (the
liveness probe).
"""

from fastapi.testclient import TestClient


def test_tc001_app_page_loads_without_authentication(client: TestClient) -> None:
    """GET / is served directly, with a 200 status and no redirect to sign-in,
    with no authentication header or cookie sent."""
    response = client.get("/", follow_redirects=False)

    assert response.status_code == 200
    assert response.content
    assert response.status_code not in (301, 302, 303, 307, 308)


def test_tc003_tested_server_endpoints_require_no_login(client: TestClient) -> None:
    """Both GET / and GET /health answer with no account, login, or billing
    credential sent or required."""
    app_response = client.get("/")
    assert app_response.status_code == 200

    health_response = client.get("/health")
    assert health_response.status_code == 200
