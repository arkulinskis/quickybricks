from anvil import *
from anvil.js import window

from ._anvil_designer import GrownupsTemplate
from ... import auth, bedtime, gate, moves, offline, qb, router, shelf, state

# The app's videos on the Addanapp YouTube channel (APP_MAKER/youtube/manifest.json, watch_both.py)
VIDEOS = {"promo": ("7AX1pujnTy0", "QuickyBricks video"), "howto": ("_Ft-DY9tHAc", "QuickyBricks how-to video")}


class Grownups(GrownupsTemplate):
    """#grownups: the grown-up corner, behind a three-second hold. Everything a parent looks for in one calm page: stopping
    without a fight, sound and voice, playing together, playing without a connection, what is stored, the account, the
    videos and feedback. The only place with the link to Little Hero."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.nodes: dict = getattr(self, "dom_nodes")  # by computed name
        state.heading(self.title, 1)
        self._open(gate.is_open())
        for key in VIDEOS:
            self.nodes["yt_" + key].addEventListener("click", self._player(key))

    def _open(self, on):
        self.lock_part.visible = not on
        self.open_part.visible = on
        if on:
            self._draw()

    @handle("hold", "held")
    def hold_held(self, **event_args):
        gate.open_up()
        self._open(True)
        window.scrollTo(0, 0)

    def _draw(self):
        me = state.me()
        self.member_part.visible = bool(me)
        self.guest_part.visible = not me
        if me:
            self.who_label.text = "Signed in as %s (%s)." % (me.get("name") or "", me.get("email") or "")
        left = bedtime.left_ms()
        on = left is not None and left > 0
        self.timer_state.text = ("The cubes go to bed at %s." % qb.QBP.clock(float(bedtime.timer().get("ends") or 0))) if on else \
            "No bedtime set."
        self.now_button.visible = on
        self.stop_button.visible = on
        self.sound_button.text = "🔇 Sound is off" if qb.QB.muted() else "🔊 Sound is on"
        state.set_control_attr(self.sound_button, "aria-pressed", "false" if qb.QB.muted() else "true")
        self._offline()
        self.erase_note.text = ""

    # ---- bedtime
    def _minutes(self, n):
        bedtime.set_minutes(n)
        self._draw()

    @handle("m10", "click")
    def m10_click(self, **event_args):
        self._minutes(10)

    @handle("m15", "click")
    def m15_click(self, **event_args):
        self._minutes(15)

    @handle("m20", "click")
    def m20_click(self, **event_args):
        self._minutes(20)

    @handle("m30", "click")
    def m30_click(self, **event_args):
        self._minutes(30)

    @handle("now_button", "click")
    def now_button_click(self, **event_args):
        bedtime.bedtime_now()

    @handle("stop_button", "click")
    def stop_button_click(self, **event_args):
        bedtime.stop()
        self._draw()

    # ---- sound
    @handle("sound_button", "click")
    def sound_button_click(self, **event_args):
        qb.QB.setMuted(not qb.QB.muted())
        self._draw()
        router.refresh_shell()

    # ---- offline
    def _offline(self):
        if not offline.able():
            text, can = "This browser can't keep a copy of the game.", False
        elif offline.ready():
            text, can = "✅ The game is on this device. It opens without a connection, also after a restart. Music and the World need the internet.", False
        else:
            text, can = "With a copy on this device the cubes also play on a plane or in the car (about 6 MB).", not offline.off()
        self.off_label.text = text
        self.off_button.visible = can

    @handle("off_button", "click")
    def off_button_click(self, **event_args):
        self.off_button.enabled = False
        self.off_label.text = "Copying the game to this device..."
        try:
            good = offline.save_now()
        finally:
            self.off_button.enabled = True
        self._offline()
        if not good:
            self.off_label.text = "That didn't work. Please try again when the connection is steady."

    # ---- what is on this device
    @handle("erase_button", "click")
    def erase_button_click(self, **event_args):
        if not confirm("Erase the cubes, names, stories and settings on this device? This can't be undone. Cubes in an account stay in the account.",
                       role="app-dialog"):
            return
        store = window.localStorage
        prefix = str(qb.UI.config.key) + "."
        keys = [str(store.key(i)) for i in range(int(store.length))]
        for k in keys:
            if k.startswith(prefix):
                store.removeItem(k)
        moves.hush()
        self._draw()
        self.erase_note.text = "Done. This device has forgotten the cubes, names, stories and settings."

    @handle("paper_button", "click")
    def paper_button_click(self, **event_args):
        qb.paper_cube(shelf.mine()[0], moves.sheet())

    @handle("feedback_button", "click")
    def feedback_button_click(self, **event_args):
        state.feedback()

    @handle("out_button", "click")
    def out_button_click(self, **event_args):
        auth.sign_out()
        state.toast("Signed out. See you soon!")
        router.go("landing")

    def _player(self, key):
        def play(event):
            """Nothing loads from YouTube before this click (privacy-enhanced player)."""
            vid, title = VIDEOS[key]
            self.dom_nodes["yt_%s_frame" % key].innerHTML = (
                '<iframe src="https://www.youtube-nocookie.com/embed/' + vid + '?autoplay=1&rel=0&playsinline=1" title="' + title +
                '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen '
                'referrerpolicy="strict-origin-when-cross-origin"></iframe>')
        return play
