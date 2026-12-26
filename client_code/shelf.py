"""The cubes a child can play with right now, whoever is signed in and with or without a connection.

    draft() / save_draft(d)     the guest's cube on the front page ('draft'); the Cubby adopts it after sign-up
    shelf()                     a guest's other saved cubes on this device ('shelf', at most SHELF_MAX)
    save_guest(cube, sid)       a guest finished a cube in the Maker: it joins the shelf and stands on the front page
    choose(sid) / remove(sid)   put a shelf cube on the front page / take it off the shelf
    remember(cubes)             a member's cubes copied to this device, so stories and play work offline ('cubes')
    forget()                    drop that copy (sign out)
    mine()                      the child's cubes, newest first: from the copy (member) or the shelf (guest)
    FRIENDS                     three cubes that live in the game, so a story always has company

Nothing here talks to the server. Names stay in this browser until a grown-up makes an account.
"""
from anvil.js import window

from . import qb, state

SHELF_MAX = 6
KEEP = ("id", "name", "color", "eyes", "mouth", "drawing", "hat", "gen", "grown")
START_COLORS = ["#ff5fa2", "#34d6c4", "#ffd23f", "#a07bff", "#6cc6ff", "#ff8a3d"]
FRIENDS = [
    {"id": "f1", "name": "Pipkins", "color": "#ffd23f", "eyes": 0, "mouth": 0, "hat": "flower", "drawing": ""},
    {"id": "f2", "name": "Boomo", "color": "#34d6c4", "eyes": 1, "mouth": 1, "hat": "propeller", "drawing": ""},
    {"id": "f3", "name": "Snuble", "color": "#a07bff", "eyes": 3, "mouth": 4, "hat": "", "drawing": ""},
]


# ---------------------------------------------------------------- a guest's cubes
def draft():
    d = qb.store_get("draft", None)
    if not isinstance(d, dict) or not d.get("color"):
        d = {"name": qb.random_name(), "color": qb.pick(START_COLORS), "eyes": 1, "mouth": 0, "drawing": "",
             "orient": str(qb.QB.START), "sparkles": 0, "rolls": 0, "fresh": True}
    return d


def save_draft(d):
    """"fresh" = made by the game and never played with: the Cubby of somebody who has cubes doesn't adopt that one."""
    qb.store_set("draft", {k: d.get(k) for k in ("name", "color", "eyes", "mouth", "drawing", "orient", "sparkles", "rolls", "sid", "fresh")})


def shelf():
    s = qb.store_get("shelf", None)
    return [c for c in s if isinstance(c, dict) and c.get("color")] if isinstance(s, list) else []


def _look(c):
    return {k: c.get(k) for k in ("name", "color", "eyes", "mouth", "drawing")}


def full():
    return len(shelf()) >= SHELF_MAX


def save_guest(cube, sid=None):
    """sid = the shelf cube being changed, "draft" = the one on the front page, None = a new one."""
    cubes, d = shelf(), draft()
    if sid == "draft":
        sid = d.get("sid")
    if not sid and qb.store_get("draft", None) and not d.get("sid") and len(cubes) < SHELF_MAX - 1:
        cubes.append(dict(_look(d), sid="g%d" % int(window.Date.now())))  # the cube that stood there first is kept too
    item = dict(_look(cube), sid=sid or "g%d" % (int(window.Date.now()) + 1))
    if any(c["sid"] == item["sid"] for c in cubes):
        cubes = [item if c["sid"] == item["sid"] else c for c in cubes]
    else:
        cubes = (cubes + [item])[-SHELF_MAX:]
    qb.store_set("shelf", cubes)
    save_draft(dict(d, fresh=False, **item))
    return item


def choose(sid):
    for c in shelf():
        if c["sid"] == sid:
            save_draft(dict(draft(), orient=str(qb.QB.START), fresh=False, **c))
            return c
    return None


def remove(sid):
    qb.store_set("shelf", [c for c in shelf() if c["sid"] != sid])
    if draft().get("sid") == sid:
        d = draft()
        d.pop("sid", None)
        save_draft(d)


# ---------------------------------------------------------------- a member's cubes, copied for offline play
def remember(cubes):
    qb.store_set("cubes", [{k: c.get(k) for k in KEEP} for c in (cubes or [])[-40:]])


def forget():
    qb.store_set("cubes", None)


def copied():
    c = qb.store_get("cubes", None)
    return c if isinstance(c, list) else []


def mine():
    """[{id, name, color, eyes, mouth, drawing, hat}], the current one first."""
    if state.me() or copied():
        sel = qb.store_get("sel", None)
        cubes = list(reversed(copied()))
        cubes.sort(key=lambda c: 0 if c.get("id") == sel else 1)
        return cubes
    d = draft()
    first = dict(_look(d), id=d.get("sid") or "draft", hat="")
    return [first] + [dict(_look(c), id=c["sid"], hat="") for c in reversed(shelf()) if c["sid"] != d.get("sid")]


def friend(not_id):
    """Company for a story: another of the child's own cubes when there is one, else a cube that lives here."""
    cubes = mine()
    own = [c for c in cubes if c["id"] != not_id][:5]
    if own and window.Math.random() < 0.6:
        return qb.pick(own)
    near = qb.QB.colorName(next((c["color"] for c in cubes + FRIENDS if c["id"] == not_id), ""))
    left = [f for f in FRIENDS if f["id"] != not_id]
    return qb.pick([f for f in left if qb.QB.colorName(f["color"]) != near] or left)  # two cubes that look different
