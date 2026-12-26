"""Playing without a connection (a plane, a car, a cellar).

    offline.off()          True while the server can't be reached
    offline.set_off(b)     startup.py, after the first call failed
    offline.start()        once: keep a copy of the game on this device (QBP.offline in qb-more.js) and come back quietly
    offline.save_now()     the button in the grown-up corner; True when everything is on the device

What works offline: rolling, the Maker for guests, stories, words, blocks, the album copy, the paper cube, bedtime. The
World, the shop and accounts need the server: Pages/NoNet says so with a picture. The music is streamed and stays silent.
"""
import anvil.js
import anvil.server
from anvil.js import window

from . import qb, state

NET_ERRORS = ("AppOfflineError", "TimeoutError")
_o: dict = {"off": False, "on": False}


def off():
    return _o["off"] or window.navigator.onLine is False


def set_off(value):
    _o["off"] = bool(value)
    qb.QB.offline = bool(value)  # the streamed music stays silent
    body = window.document.body
    if body is not None:
        body.classList.toggle("qbn-off", bool(value))


def is_net(e):
    return type(e).__name__ in NET_ERRORS


def able():
    return bool(qb.QBP.offline.able())


def ready():
    return bool(qb.QBP.offline.ready())


def save_now():
    return bool(anvil.js.await_promise(qb.QBP.offline.save()))


def _quiet_save():
    """A few seconds after the start, once per version of the game. Not on a metered "save data" connection."""
    c = getattr(window.navigator, "connection", None)
    if off() or ready() or not able() or (c and getattr(c, "saveData", False)):
        return
    save_now()


def _back(event=None):
    """The connection is back: find out who is signed in, without disturbing the game on screen."""
    if not _o["off"]:
        return
    try:
        who = anvil.server.call_s("get_me")
    except Exception as e:
        if not is_net(e):
            raise
        return
    set_off(False)
    state.set_me(who)
    from . import router
    page = router.current()
    shell = getattr(page, "layout", None) if page is not None else None
    if shell is not None and hasattr(shell, "refresh"):
        shell.refresh(router.parse(window.location.hash)[0])
    qb.QB.music.sync()


def _gone(event=None):
    qb.QB.music.sync()


def start():
    if _o["on"]:
        return
    _o["on"] = True
    window.addEventListener("online", anvil.js.report_exceptions(_back))
    window.addEventListener("offline", anvil.js.report_exceptions(_gone))
    window.setTimeout(anvil.js.report_exceptions(_quiet_save), 6000)
