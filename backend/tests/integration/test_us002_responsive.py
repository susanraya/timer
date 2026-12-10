"""US-002: Use the app on desktop and mobile browsers.

Covers AC-003 (the layout is legible and usable on a narrow mobile-width
browser window) and AC-004 (the layout uses the available space on a wide
desktop browser window) through the single server endpoint the app exposes
for its page: GET / (the SPA shell).
"""

import re

from fastapi.testclient import TestClient


def test_tc006_app_page_includes_mobile_viewport_configuration(client: TestClient) -> None:
    """GET / returns 200 and the HTML includes a viewport meta tag that scales
    the page to the device width, so it is not forced into a fixed
    desktop-sized layout on narrow mobile screens."""
    response = client.get("/")

    assert response.status_code == 200
    html = response.text
    match = re.search(
        r'<meta[^>]+name=["\']viewport["\'][^>]+content=["\']([^"\']+)["\']',
        html,
        re.IGNORECASE,
    )
    assert match is not None, "no viewport meta tag found in the served page"
    content = match.group(1)
    assert "width=device-width" in content


def test_tc009_app_page_loads_with_its_responsive_layout_assets(client: TestClient) -> None:
    """GET / returns 200 with the built HTML page, referencing the static
    assets (stylesheet and script files) that implement the responsive
    desktop layout."""
    response = client.get("/")

    assert response.status_code == 200
    html = response.text
    assert response.content
    assert re.search(
        r'<link[^>]+rel=["\']stylesheet["\'][^>]+href=["\'][^"\']+\.css[^"\']*["\']',
        html,
        re.IGNORECASE,
    )
    assert re.search(r'<script[^>]+src=["\'][^"\']+\.js[^"\']*["\']', html, re.IGNORECASE)
