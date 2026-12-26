"""The grown-up gate: a small child can't leave the game, sign up, sign out or open a link by accident.

    gate.start()            once: one click listener for the whole page
    gate.ask(then, label)   run then() after a grown-up has held the button for 3 seconds
    gate.is_open()          True for ten minutes after that (kept in memory only: a new visit starts closed)

Behind the gate: every link to another site, mail, the About page, feedback, signing in or up, the account menu, profile
and admin. Never behind it: playing, and Privacy & Terms (people must always be able to read those).
"""
import anvil.js
from anvil import alert
from anvil.js import window

from . import state

OPEN_MS = 10 * 60 * 1000
LOCKED = ("auth", "profile", "admin", "grownups")
_g: dict = {"until": 0, "on": False, "asking": False}


def is_open():
    return float(window.Date.now()) < _g["until"]


def open_up():
    _g["until"] = float(window.Date.now()) + OPEN_MS


def close():
    _g["until"] = 0


def ask(then, label=""):
    if is_open():
        then()
        return
    if _g["asking"]:
        return
    _g["asking"] = True
    try:
        from .Dialogs.GrownupGate import GrownupGate
        good = alert(GrownupGate(label=label), buttons=[], role="app-dialog", dismissible=True)
    finally:
        _g["asking"] = False
    if good:
        open_up()
        then()


def _outside(link):
    """What a link leads to, when it leads out of the play area."""
    raw = str(link.getAttribute("href") or "")
    if raw.startswith("#"):
        return raw if raw[1:].split("/")[0] in LOCKED else ""
    if not raw or raw.startswith("javascript") or link.hasAttribute("download"):  # a poster or photo saved to the device
        return ""
    return raw if str(link.origin) != str(window.location.origin) or str(link.pathname) != str(window.location.pathname) else ""


def _click(event):
    if is_open() or event.button:
        return
    t = event.target
    if not t or not getattr(t, "closest", None) or t.closest(".anvil-modal, .lk-root, [data-lk-open]"):
        return
    fb, menu, link = t.closest("[data-prepsto-open]"), t.closest(".anvil-role-avatar"), t.closest("a[href]")
    where = _outside(link) if link else ""
    if not (fb or menu or where):
        return
    event.preventDefault()
    event.stopImmediatePropagation()

    def go():
        if where.startswith("#"):
            window.location.hash = where
        elif fb:
            state.feedback()
        else:
            state.toast("Unlocked for ten minutes. Tap it again.", "ok")  # a new window needs a fresh tap
    ask(go)


def start():
    if _g["on"]:
        return
    _g["on"] = True
    window.document.addEventListener("click", anvil.js.report_exceptions(_click), True)
