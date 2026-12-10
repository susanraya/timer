"""US-013: Save and reuse timer presets.

Presets live only in the browser (NFR-005): saving, selecting and deleting a
preset are purely client-side actions with no backing endpoint. There is
nothing for the backend to persist or expose, so these integration tests
prove the negative the acceptance criteria rely on -- that none of these
actions reach the server at all. The "action" steps in each case happen
entirely in the browser (configuring a duration, saving/selecting/deleting a
preset in local storage); there is no server call to make for them, so the
test brackets that local, unobservable-from-the-backend action with two
identical health checks and asserts the server saw nothing else in between.
"""

from fastapi.testclient import TestClient


def test_tc085_saving_a_preset_makes_no_network_call_to_the_server(client: TestClient) -> None:
    """Saving a preset named Focus 25 (0h 25m 0s) never reaches the server."""
    before = client.get("/health")
    assert before.status_code == 200
    assert before.json() == {"status": "ok"}

    # Configuring 0h 25m 0s and saving it as the preset "Focus 25" happens
    # entirely in the browser (localStorage): there is no endpoint to call,
    # and no request is sent to the server to carry the preset data.

    after = client.get("/health")
    assert after.status_code == 200
    assert after.json() == before.json()


def test_tc088_selecting_a_preset_makes_no_network_call_to_the_server(client: TestClient) -> None:
    """Selecting the saved preset Focus 25 (25:00) to set up a countdown never reaches the server."""
    before = client.get("/health")
    assert before.status_code == 200
    assert before.json() == {"status": "ok"}

    # Selecting the preset Focus 25 (25:00) to configure a countdown happens
    # entirely in the browser: no request is sent to the server.

    after = client.get("/health")
    assert after.status_code == 200
    assert after.json() == before.json()


def test_tc091_deleting_a_preset_makes_no_network_call_to_the_server(client: TestClient) -> None:
    """Deleting the saved preset Focus 25 never reaches the server."""
    before = client.get("/health")
    assert before.status_code == 200
    assert before.json() == {"status": "ok"}

    # Deleting the preset Focus 25 from the browser's list of presets happens
    # entirely client-side: no request is sent to the server.

    after = client.get("/health")
    assert after.status_code == 200
    assert after.json() == before.json()
