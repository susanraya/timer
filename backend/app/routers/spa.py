"""Serves the built React SPA so a visitor can use the workspace with no sign-in.

GET / is the only route here: the entire story is "open the app and it just works", so
there is nothing behind it to protect and no error it can return. It serves the compiled
frontend's index.html straight from disk when a build is present (FRONTEND_DIST_DIR, see
.env.example), and a minimal static shell otherwise -- a bare clone with no `npm run
build` yet, or these very unit tests -- so GET / always answers 200 with a page body and
never a login redirect.
"""

import os
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import FileResponse, HTMLResponse, Response

router = APIRouter(tags=["App"])

# frontend/dist is Vite's default build output, next to this repository's frontend/
# folder; a deployment that ships the build elsewhere points FRONTEND_DIST_DIR at it.
_DEFAULT_DIST = Path(__file__).resolve().parent.parent.parent.parent / "frontend" / "dist"

# A bare shell, used only when no build is present. It carries no form, no link, and no
# redirect to any sign-in, account, or billing page -- there is none in this app.
_FALLBACK_HTML = (
    "<!doctype html>"
    "<html><head><title>timer</title>"
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />'
    '<link rel="stylesheet" href="/static/fallback.css" />'
    "</head>"
    '<body><div id="root"></div>'
    '<script type="module" src="/static/fallback.js"></script>'
    "</body></html>"
)


def static_dir() -> Path:
    """Where the compiled frontend lives, read at call time so a test or a deployment can
    point it elsewhere (FRONTEND_DIST_DIR) without reloading this module."""
    return Path(os.getenv("FRONTEND_DIST_DIR", str(_DEFAULT_DIST)))


def _index_file() -> Path:
    return static_dir() / "index.html"


@router.get("/")
def serve_app() -> Response:
    """Serves the SPA shell. No authentication, session, or payment check anywhere here,
    and none upstream of it either: the route takes no dependency that could add one."""
    index_file = _index_file()
    if index_file.is_file():
        return FileResponse(index_file, media_type="text/html")
    return HTMLResponse(_FALLBACK_HTML)
