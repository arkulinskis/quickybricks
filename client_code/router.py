"""Page addresses: #name/arg1/arg2 -> a page Form (open_form), with sign-in rules. Same addresses as the JavaScript
version (#cubby, #make/<id>, #cube/<id>, #world, #admin/reports ...), so shared links keep working.

Links in templates are plain <a href="#cubby">; code calls router.go("cube", cube_id).

    PAGES[name] = (who may open it, browser-tab title)   who: None = anyone, "guest" = signed out only, "user", "admin"
    NAV = the main menu (header + phone tab bar, signed-in people): (page, label, icon). At most 4.
New page: add it to PAGES, to _form() and (if it belongs in the menu) to NAV.
"""
import anvil
import anvil.js
from anvil.js import window

from . import offline, state

PAGES = {
    "landing": (None, "Roll a cube, hatch a family"),
    "auth": ("guest", "Sign in"),
    "cubby": ("user", "My Cubby"),
    "make": (None, "Cube Maker"),
    "album": (None, "Cube album"),
    "story": (None, "Cube story time"),
    "bricks": (None, "Real bricks"),
    "words": (None, "New words"),
    "grownups": (None, "The grown-up corner"),
    "cube": ("user", "Cube card"),
    "world": ("user", "The World"),
    "shop": ("user", "Sparkle Shop"),
    "champs": ("user", "Cube Champs"),
    "profile": ("user", "Your profile"),
    "admin": ("admin", "Admin"),
}
NAV = [("cubby", "Cubby", "home"), ("world", "World", "globe"), ("shop", "Shop", "bag"), ("champs", "Champs", "trophy")]
APP_NAME = "QuickyBricks"
HOME = "cubby"
NEEDS_NET = ("world", "shop", "champs", "profile", "admin", "auth", "cube")  # Pages/NoNet when there is no connection
_r: dict = {"after": "", "listening": False, "page": None}


def _form(name):
    """The page's Form class (imported when first needed, so start-up stays quick)."""
    if name == "landing":
        from .Pages.Landing import Landing
        return Landing
    if name == "auth":
        from .Pages.Auth import Auth
        return Auth
    if name == "cubby":
        from .Pages.Cubby import Cubby
        return Cubby
    if name == "make":
        from .Pages.Make import Make
        return Make
    if name == "album":
        from .Pages.Album import Album
        return Album
    if name == "story":
        from .Pages.Story import Story
        return Story
    if name == "bricks":
        from .Pages.Bricks import Bricks
        return Bricks
    if name == "words":
        from .Pages.Words import Words
        return Words
    if name == "grownups":
        from .Pages.Grownups import Grownups
        return Grownups
    if name == "cube":
        from .Pages.Cube import Cube
        return Cube
    if name == "world":
        from .Pages.World import World
        return World
    if name == "shop":
        from .Pages.Shop import Shop
        return Shop
    if name == "champs":
        from .Pages.Champs import Champs
        return Champs
    if name == "profile":
        from .Pages.Profile import Profile
        return Profile
    from .Pages.Admin import Admin
    return Admin


def parse(hash_text):
    h = (hash_text or "").lstrip("#").lstrip("!").lstrip("/").split("?")[0]
    parts = [window.decodeURIComponent(p) for p in h.split("/") if p]
    return (parts[0] if parts else ""), parts[1:]


def href(name, *args):
    """'#name/arg1/arg2' with every part URL-encoded (row ids contain brackets and commas)."""
    return "#" + "/".join([name] + [window.encodeURIComponent(str(a)) for a in args if a not in (None, "")])


def home_page():
    return HOME if state.me() else "landing"


def current():
    """The page Form on screen (or None)."""
    return _r["page"]


def show():
    """Open the page for the current address."""
    try:
        window.QBP.hush()  # Read to me: stop talking about the page we're leaving
    except Exception:
        pass
    asked = parse(window.location.hash)[0]
    name, args = parse(window.location.hash)
    if name not in PAGES:
        name, args = home_page(), []
    who = PAGES[name][0]
    if offline.off() and name == "cubby":
        name, args = "landing", []  # the cubes copied to this device play on the front page
        who = None
    if offline.off() and name in NEEDS_NET:
        pass  # Pages/NoNet below
    elif who == "guest" and state.me():
        name, args = HOME, []
    elif who in ("user", "admin") and not state.me():
        _r["after"] = window.location.hash
        name, args = "auth", []
    elif who == "admin" and not state.is_admin():
        state.toast("That page is for admins only.", "error")
        name, args = HOME, []
    if asked and asked != name:
        window.history.replaceState(None, "", href(name, *args))  # page and address agree after a redirect
    window.document.title = PAGES[name][1] + " · " + APP_NAME
    window.UI_READY = False
    old = _r["page"]
    if old is not None and hasattr(old, "leave"):
        old.leave()  # stop the page's polling and timers
    page = _build(name, args)
    _r["page"] = page
    anvil.open_form(page)
    shell = getattr(page, "layout", None)
    if shell is not None and hasattr(shell, "refresh"):
        shell.refresh(name)  # Anvil reuses the layout between pages: tell it who is signed in and which page is open
    window.scrollTo(0, 0)
    window.UI_READY = True  # tests and screenshots wait for this


def _build(name, args):
    """The page Form, or the "no connection" picture when it needs the server and there is none."""
    from .Pages.NoNet import NoNet
    if offline.off() and name in NEEDS_NET:
        return NoNet(name=name)
    try:
        return _form(name)(args=args)
    except Exception as e:
        if not offline.is_net(e):
            raise
        offline.set_off(True)
        return NoNet(name=name)


def refresh_shell():
    """Something the frame shows (sound, who is signed in) changed while the page stayed open."""
    shell = getattr(_r["page"], "layout", None) if _r["page"] is not None else None
    if shell is not None and hasattr(shell, "refresh"):
        shell.refresh(parse(window.location.hash)[0])


def go(name, *args):
    """Go to a page. Same address again = reload the page."""
    target = href(name, *args)
    if window.location.hash == target:
        show()
    else:
        window.location.hash = target


def replace(name, *args):
    """Change the address without opening anything (a page that switches its own view)."""
    window.history.replaceState(None, "", href(name, *args))


def after_sign_in():
    """Where to go once someone signs in: the page they were heading for, or the Cubby."""
    target = _r["after"]
    _r["after"] = ""
    if target and target != window.location.hash:
        window.location.hash = target
    else:
        go(HOME)


def remember_after(target):
    _r["after"] = target


def _on_hash(event):
    show()


def _on_click(event):
    """In-app links (<a href="#world">) only change the hash. Anvil puts a <base href> in the page, so the browser
    would resolve "#world" against the bare app address and reload the whole app whenever the visitor arrived with a
    query string (?utm_source=...)."""
    if event.defaultPrevented or event.button or event.ctrlKey or event.metaKey or event.shiftKey or event.altKey:
        return
    target = event.target
    link = target.closest("a[href^='#']") if target and getattr(target, "closest", None) else None
    if not link or link.getAttribute("target"):
        return
    event.preventDefault()
    window.location.hash = link.getAttribute("href")


def start():
    if not _r["listening"]:
        window.addEventListener("hashchange", anvil.js.report_exceptions(_on_hash))
        window.document.addEventListener("click", anvil.js.report_exceptions(_on_click))
        _r["listening"] = True
    show()
