"""US-014: Remember last-used settings in this browser.

Presets and last-used settings are restored entirely from the browser's own
local storage (AC-034), never sync across browsers or devices because the
server holds no such data (AC-035), and are gone once local storage is
cleared because the server keeps no backup to restore them from (AC-036).
These three cases exercise the server's two endpoints (GET / and the health
check) to confirm it never carries, distinguishes, or restores any
visitor-specific preset data -- the whole feature lives in the browser.
"""

from fastapi.testclient import TestClient


def test_tc076_app_shell_serves_consistently_across_repeated_visits(
    client: TestClient,
) -> None:
    """Repeated calls to GET / and GET /health show the server has no
    per-visitor state to restore presets from: it is a browser-only concern."""
    first_page = client.get("/")
    assert first_page.status_code == 200
    assert first_page.content

    health = client.get("/health")
    assert health.status_code == 200

    second_page = client.get("/")
    assert second_page.status_code == 200
    assert second_page.content == first_page.content


def test_tc079_server_returns_no_visitor_specific_preset_data_to_a_new_client(
    client: TestClient,
) -> None:
    """Two separate clients, sharing no cookies or headers, receive the exact
    same application shell: the server holds no presets to sync between them."""
    client_a = TestClient(client.app)
    client_b = TestClient(client.app)

    response_a = client_a.get("/")
    assert response_a.status_code == 200

    response_b = client_b.get("/")
    assert response_b.status_code == 200

    assert response_b.content == response_a.content


def test_tc081_server_exposes_no_cookie_or_session_mechanism_that_could_restore_cleared_presets(
    client: TestClient,
) -> None:
    """GET / carries no cookie or session identifier that could be used to
    restore presets after a browser storage clear, and the server stays
    healthy and stateless."""
    response = client.get("/")
    assert response.status_code == 200
    assert not response.cookies
    assert "set-cookie" not in {k.lower() for k in response.headers.keys()}

    health = client.get("/health")
    assert health.status_code == 200
