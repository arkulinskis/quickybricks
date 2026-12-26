"""Tuck-in Time: a natural end to playing (every page, guests too). Set in the grown-up corner.

    bedtime.start()          once, from Layouts/Shell's show: the clock (+ a tick when the tab comes back)
    bedtime.attach(shell)    Shell.refresh: the header's little sun and the sleep screen live in the Shell
    bedtime.set_minutes(n) / stop() / bedtime_now()    Pages/Grownups
    bedtime.wake()           the sleep screen's "Wake up" hold (or 30 minutes passing)
    bedtime.asleep()         True while the sleep screen is up (Pages/World pauses its polling)

The timer lives in this browser only: storage key "timer" = {ends, min, asleep_until} (ms since 1970).
No warning and no countdown: a "two more minutes" makes stopping harder for small children, an ending the game brings
itself makes it easier (sources in new-dawn/notes/quickybricks.md). In the last DROWSY_MS the cubes themselves grow
slower, yawn and sink (QB.drowsy 0..1, read by every 3D stage), the light and the music go down. At the end a story that
has begun may finish; then all cubes fall asleep where they stand, and after a moment Dialogs/TuckIn lets the child tuck
them in (members: Cubes.tuck_in starts tomorrow's Dream gift). The sleep screen covers the game (body.qb-asleep, 3D and
music paused) for 30 minutes or until a grown-up holds Wake up. The only reward in the game is for stopping.
"""
import anvil.js
from anvil import alert
from anvil.js import window

from . import moves, qb, state

TICK_MS = 15000
DROWSY_MS = 3 * 60 * 1000
WAIT_MS = 90 * 1000       # a story may finish, at most this long
SETTLE_MS = 9000          # the cubes sleep on the stage for a moment before the tuck-in
SLEEP_MS = 30 * 60 * 1000
CHOICES = (10, 15, 20, 30)
GUEST_NOTE = "Sweet dreams! With an account, your cubes bring you a 💭 Dream gift the next morning."
NOTES = {"new": "💭 Your cubes will dream tonight. Find a Dream gift in your Cubby tomorrow morning!",
         "today": "💭 Your cubes are already dreaming. Their Dream gift comes tomorrow morning!",
         "waiting": "💭 A Dream gift is still waiting in your Cubby from last time!"}
_b: dict = {"shell": None, "started": False, "ritual": False, "sleeping": False, "waited": 0, "settling": False}


def _now():
    return float(window.Date.now())


def timer():
    t = qb.store_get("timer", None)
    return t if isinstance(t, dict) else {}


def _save(t):
    qb.store_set("timer", t or None)


def asleep():
    t = timer()
    return bool(t.get("asleep_until")) and _now() < float(t["asleep_until"])


def left_ms():
    ends = timer().get("ends")
    return None if not ends else float(ends) - _now()


# ---------------------------------------------------------------- the header button and the page tint
def _paint(left):
    """A little sun in the header that sinks: no minutes, so nobody counts down. Hidden when no bedtime is set."""
    shell = _b["shell"]
    if shell is None:
        return
    btn, txt = shell.dom_nodes["timer_btn"], shell.dom_nodes["timer_txt"]
    btn.hidden = left is None
    if left is None:
        return
    txt.textContent = "🌙" if left <= DROWSY_MS else "🌇" if left <= 2 * DROWSY_MS else "🌞"
    btn.setAttribute("aria-label", "Bedtime is set (grown-ups can change it)")


def _sleepy(on):
    body = window.document.body
    if body is not None:
        body.classList.toggle("qb-sleepy", bool(on))


def _drowsy(z):
    """How sleepy the cubes are, 0 to 1: the 3D stages, the light and the music all follow it."""
    z = max(0.0, min(1.0, z))
    if abs(float(qb.QB.drowsy or 0) - z) < 0.004:
        return
    qb.QB.drowsy = z
    if getattr(window, "ArkMusic", None):
        window.ArkMusic.duck(1 - 0.75 * z, 2)


def _sleep_screen(on, left=0):
    shell = _b["shell"]
    body = window.document.body
    if body is not None:
        body.classList.toggle("qb-asleep", bool(on))
    for sel in (".ui-header-in", ".ui-main", ".ui-footer", ".ui-tabbar"):
        el = window.document.querySelector(sel)
        if el:
            if on:
                el.setAttribute("inert", "")
            else:
                el.removeAttribute("inert")
    qb.QB.paused = bool(on)
    if shell is not None:
        shell.sleep_screen.visible = bool(on)
        if on:
            shell.sleep_text.text = "They wake up by themselves after a good nap. Sweet dreams!"
    if on and not _b["sleeping"]:
        _b["sleeping"] = True
        qb.QB.music.sync()
        if shell is not None:
            window.setTimeout(shell.wake_hold.focus, 300)
    elif not on and _b["sleeping"]:
        _b["sleeping"] = False
        qb.QB.music.sync()


# ---------------------------------------------------------------- the clock
def tick():
    t = timer()
    now = _now()
    if t.get("asleep_until"):
        if now < float(t["asleep_until"]):
            _sleepy(False)
            _paint(None)
            _sleep_screen(True, float(t["asleep_until"]) - now)
            return
        wake()
        return
    if _b["sleeping"]:
        _sleep_screen(False)
    ends = t.get("ends")
    if not ends:
        _drowsy(0)
        _paint(None)
        _sleepy(False)
        return
    left = float(ends) - now
    if left <= 0:
        if left < -SLEEP_MS:  # it ran out long ago (the tab was closed): the cubes have slept already
            _save(None)
            _drowsy(0)
            _paint(None)
            _sleepy(False)
            return
        _settle()
        return
    _paint(left)
    _drowsy((DROWSY_MS - left) / DROWSY_MS * 0.92)
    _sleepy(left <= DROWSY_MS / 3)
    if left < DROWSY_MS and not _b["ritual"]:
        _soon(min(3000, int(left) + 80))


_tick_js = anvil.js.report_exceptions(tick)


def _soon(ms):
    """One extra tick at a time (tick() is also called by the 15 s clock, so timers must not pile up)."""
    if _b.get("t") is not None:
        window.clearTimeout(_b["t"])
    _b["t"] = window.setTimeout(_tick_js, ms)


def _busy():
    """Is a story being told? The child hears the end of it first."""
    from . import router
    page = router.current()
    return page is not None and hasattr(page, "playing") and page.playing()


def _settle():
    """Time is up: wait for the story, then every cube falls asleep where it stands, then the tuck-in."""
    if _b["ritual"] or _b["settling"]:
        return
    if _busy() and _b["waited"] < WAIT_MS:
        _b["waited"] += 1000
        _drowsy(0.92)
        _soon(1000)
        return
    _b["waited"] = 0
    _b["settling"] = True
    _drowsy(1)
    _sleepy(True)
    qb.sfx("night")
    window.setTimeout(anvil.js.report_exceptions(_ritual), SETTLE_MS)


def _on_visible(event=None):
    if not window.document.hidden:
        tick()


def start():
    if _b["started"]:
        return
    _b["started"] = True
    window.setInterval(_tick_js, TICK_MS)
    window.document.addEventListener("visibilitychange", anvil.js.report_exceptions(_on_visible))
    window.setTimeout(_tick_js, 400)


def attach(shell):
    """Shell.refresh: repaint the button now; the ritual (a dialog) starts from the clock, never inside a page change."""
    _b["shell"] = shell
    t = timer()
    if t.get("asleep_until") or (t.get("ends") and float(t["ends"]) <= _now()):
        window.setTimeout(_tick_js, 60)
    else:
        left = left_ms()
        _paint(left if left is not None and left > 0 else None)


# ---------------------------------------------------------------- setting it (Pages/Grownups)
def set_minutes(n):
    n = int(n) if int(n) in CHOICES else 15
    _save({"ends": _now() + n * 60000, "min": n})
    _b["waited"] = 0
    _sleepy(False)
    tick()
    state.toast("🌙 Bedtime is set. The cubes will get sleepy by themselves.", "ok")


def stop():
    _save(None)
    tick()


def bedtime_now():
    t = timer()
    t["ends"] = _now() - 1
    _save(t)
    window.setTimeout(_tick_js, 120)


# ---------------------------------------------------------------- bedtime
def _cubes_for_bed():
    if state.me():
        try:
            r = state.call_quiet("tuck_in", qb.today())
        except Exception:
            r = None
        if isinstance(r, dict) and r.get("ok") and r.get("cubes"):
            return r["cubes"], NOTES.get(r.get("dream") or "", NOTES["new"])
    d = qb.store_get("draft", None)
    if isinstance(d, dict) and d.get("color"):
        return [{"name": d.get("name") or "Your cube", "color": d["color"], "eyes": d.get("eyes") or 0,
                 "mouth": d.get("mouth") or 0, "drawing": d.get("drawing") or ""}], GUEST_NOTE
    return [{"name": "Snoozle", "color": "#a07bff", "eyes": 3, "mouth": 3, "drawing": ""}], GUEST_NOTE


def _ritual():
    _b["settling"] = False
    if _b["ritual"] or not timer().get("ends"):  # a grown-up switched it off meanwhile
        return
    _b["ritual"] = True
    try:
        _sleepy(True)
        _paint(0)
        moves.hush()
        if getattr(window, "ArkMusic", None):
            window.ArkMusic.duck(0.35, 1.5)
        cubes, note = _cubes_for_bed()
        from .Dialogs.TuckIn import TuckIn
        alert(TuckIn(cubes=cubes, note=note), buttons=[], role="app-dialog", dismissible=False)
        t = timer()
        t.pop("ends", None)
        t["asleep_until"] = _now() + SLEEP_MS
        _save(t)
    finally:
        _b["ritual"] = False
    tick()


def lights_out():
    """All cubes are tucked in: the 3D stages stop drawing and the music fades out slowly."""
    qb.QB.paused = True
    qb.QB.music.sync()


def wake():
    was = _b["sleeping"] or bool(timer().get("asleep_until"))
    _save(None)
    _sleep_screen(False)
    qb.QB.paused = False
    _drowsy(0)
    if getattr(window, "ArkMusic", None):
        window.ArkMusic.duck(1, 0.5)
    qb.QB.music.sync()
    _sleepy(False)
    _paint(None)
    if was:
        qb.sfx("sunny")
        state.toast("☀️ Good morning, cubes! Time to play.", "ok")
