"""App mode: the installed app's web manifest, served at /_/api/manifest.json.

Anvil serves its own /_/manifest.json with Anvil's colours. head_html points the page's <link rel="manifest"> here.
"id" stays "/" (the same identity as Anvil's start_url), so phones that already installed the game keep it.
"""
import json

import anvil.server

COLOR = "#fff4e0"  # --c-bg in app.css: the launch screen and the status bar


def _icon(name, size, purpose="any"):
    return {"src": "/_/theme/" + name, "sizes": "%dx%d" % (size, size), "type": "image/png", "purpose": purpose}


def manifest_data():
    return {
        "id": "/", "start_url": "/", "scope": "/", "name": "QuickyBricks", "short_name": "QuickyBricks",
        "description": "Squishy 3D cubes to roll, dress up and tell stories with.", "lang": "en", "dir": "ltr",
        "categories": ["games", "kids"], "display": "standalone", "orientation": "any",
        "background_color": COLOR, "theme_color": COLOR,
        "icons": [_icon("icon-192.png", 192), _icon("icon-512.png", 512)],
    }


@anvil.server.http_endpoint("/manifest.json")
def manifest(**kw):
    return anvil.server.HttpResponse(200, json.dumps(manifest_data()),
                                     headers={"Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600"})
