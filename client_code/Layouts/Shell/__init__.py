import datetime

from anvil import *
import anvil.js
from anvil.js import window

from ._anvil_designer import ShellTemplate
from ... import auth, bedtime, qb, router, state

THEMES = ["auto", "light", "dark"]


class Shell(ShellTemplate):
    """The frame around every page: header (menu for members, sound, the way to the grown-up corner), the account menu,
    the footer and the phone tab bar. Pages use it with <anvil-form layout="QuickyBricks.Layouts.Shell">.

    Anvil keeps ONE Shell while pages come and go (open_form only swaps the "content" slot when the layout matches),
    so everything that depends on who is signed in or which page is open is drawn in refresh(), which router.show()
    calls after every page change. Never only in __init__."""

    def __init__(self, **properties):
        super().__init__(**properties)
        self.copyright_label.text = "© %d QuickyBricks" % datetime.date.today().year
        self._outside = anvil.js.report_exceptions(self._close_menu_outside)
        self._keys = anvil.js.report_exceptions(self._key)
        self.sleep_screen.visible = False
        self.dom_nodes["sound_btn"].addEventListener("click", anvil.js.report_exceptions(self._sound_click))
        self.refresh("")

    def refresh(self, page):
        me = state.me()
        self.classes.update({"signed-in": bool(me), "signed-out": not me})
        self.member_actions.visible = bool(me)
        self.tabbar.visible = bool(me)
        self.menu.visible = False
        state.set_attr(self.brand, "href", "#cubby" if me else "#landing")
        links = [{"page": p, "label": label, "icon": icon, "on": p == page} for p, label, icon in router.NAV] if me else []
        self.nav_panel.items = links
        self.tab_panel.items = links
        self.tab_profile.classes["on"] = page == "profile"
        if me:
            self.avatar_button.text = state.initials(me.get("name"))
            self.menu_name.text = me.get("name") or ""
            self.menu_email.text = me.get("email") or ""
            self.admin_link.visible = bool(me.get("is_admin"))
        self._show_theme()
        self._show_sound()
        bedtime.attach(self)  # the little sun in the header and the sleep screen (Tuck-in Time)

    # ---- Tuck-in Time (client_code/bedtime.py)
    def _sound_click(self, event):
        qb.QB.setMuted(not qb.QB.muted())
        self._show_sound()
        qb.sfx("pop")

    def _show_sound(self):
        off = bool(qb.QB.muted())
        b = self.dom_nodes["sound_btn"]
        b.textContent = "🔇" if off else "🔊"
        b.setAttribute("aria-pressed", "false" if off else "true")

    @handle("wake_hold", "held")
    def wake_hold_held(self, **event_args):
        bedtime.wake()

    # ---- account menu
    @handle("avatar_button", "click")
    def avatar_button_click(self, **event_args):
        self.menu.visible = not self.menu.visible

    def _close_menu_outside(self, event):
        if self.menu.visible and not event.target.closest(".anvil-role-avatar, .ui-menu .ui-seg"):
            self.menu.visible = False

    def _key(self, event):
        if getattr(event, "key", None) == "Escape":
            self.menu.visible = False

    @handle("", "show")
    def form_show(self, **event_args):
        window.document.addEventListener("click", self._outside, True)
        window.document.addEventListener("keydown", self._keys)
        bedtime.start()

    @handle("", "hide")
    def form_hide(self, **event_args):
        window.document.removeEventListener("click", self._outside, True)
        window.document.removeEventListener("keydown", self._keys)

    def theme_click(self, event):
        state.set_theme(event.currentTarget.getAttribute("data-theme-set"))
        self._show_theme()

    def _show_theme(self):
        t = state.theme()
        for name, el in zip(THEMES, [self.theme_auto, self.theme_light, self.theme_dark]):
            el.classes["on"] = name == t

    def feedback_click(self, event):
        self.menu.visible = False
        state.feedback()

    def sign_out_click(self, event):
        auth.sign_out()
        state.toast("Signed out. See you soon!")
        router.go("landing")
