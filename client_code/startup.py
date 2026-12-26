"""The app starts here (anvil.yaml: startup module). One server call to learn who is signed in (Anvil's loading
spinner shows meanwhile), the Privacy & Terms kit, then the page for the address in the browser bar.

Without a connection that call fails: the game opens anyway, from the copy on this device (client_code/offline.py)."""
import anvil.server

from . import gate, legal, offline, qb, router, shelf, state
from . import session_guard

session_guard.start()  # an expired server session reloads quietly instead of "Session expired, refresh now"

LEGAL_THEME = {"accent": "#f0428c"}  # colours for the Privacy & Terms page (match --c-brand in app.css)

legal.setup(LEGAL_THEME)
qb.setup()  # the 3D engine's server bridge and toasts
try:
    state.set_me(anvil.server.call("get_me"))
    if not state.me():
        shelf.forget()  # signed out elsewhere: no copy of an account's cubes stays behind
except Exception as e:
    if not offline.is_net(e):
        raise
    offline.set_off(True)
if state.me():
    legal.refresh_soon()
gate.start()
offline.start()
router.start()
