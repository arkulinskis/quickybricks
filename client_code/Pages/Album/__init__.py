import anvil.server
from anvil import *

from ._anvil_designer import AlbumTemplate
from ... import gate, offline, qb, router, shelf, state


class Album(AlbumTemplate):
    """#album: every cube of the family on one page, the oldest first. Members: get_album, by generation, with each cube's
    parents (another player's cube appears under a made-up name, never the one its owner typed). Guests: the cubes saved on
    this device: tap one to play with it, the brush changes it. Offline members see the copy kept for stories."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        state.heading(self.title, 1)
        self.rows = []
        self.member = bool(state.me()) or bool(shelf.copied())
        self.cubes_panel.add_event_handler("x-pick", self._pick)
        self.rows_panel.add_event_handler("x-pick", self._pick)
        self.guest_part.visible = not self.member
        self.tree_part.visible = self.member
        if self.member:
            self._member()
        else:
            self._guest()

    # ---- a guest's shelf
    def _guest(self):
        cubes = shelf.mine()
        cur = cubes[0]["id"]
        self.cubes_panel.items = [{"key": c["id"], "name": c["name"], "cube": c, "on": c["id"] == cur} for c in cubes]
        self.title.text = "My cubes"
        self.rows = [{"label": "", "cubes": cubes}]
        self.new_link.visible = not shelf.full()
        self.room_button.visible = shelf.full()
        self.dom_nodes["count"].innerHTML = "".join('<i class="on"></i>' if i < len(cubes) else "<i></i>" for i in range(shelf.SHELF_MAX))

    # ---- a member's family
    def _member(self):
        if state.me() and not offline.off():
            data = anvil.server.call("get_album")
            cubes, others = data["cubes"], data["others"]
        else:
            cubes, others = shelf.copied(), {}
        known = dict(others)
        known.update({c["id"]: c for c in cubes})
        gens = {}
        for c in cubes:
            gens.setdefault(int(c.get("gen") or 1), []).append(c)
        self.rows = [{"label": "Made by hand" if g == 1 else "Babies" if g == 2 else "Grandbabies" if g == 3 else "Generation %d" % g,
                      "cubes": gens[g]} for g in sorted(gens)]
        self.title.text = "Our cube family"
        self.rows_panel.items = [{"label": r["label"], "tiles": [
            {"key": c["id"], "name": c["name"], "cube": c, "parents": [known[p] for p in c.get("parents") or [] if p in known]}
            for c in r["cubes"]]} for r in self.rows]
        self.none_part.visible = not cubes
        self.poster_button.visible = bool(cubes)

    def _pick(self, key, **event_args):
        qb.sfx("pop")
        if self.member:
            router.go("cube", key)
        else:
            shelf.choose(key)
            router.go("landing")

    @handle("change_button", "click")
    def change_button_click(self, **event_args):
        router.go("make", "draft")

    @handle("room_button", "click")
    def room_button_click(self, **event_args):
        """The shelf is full: a grown-up can take the oldest cube off, so a small finger never loses one."""
        gate.ask(self._make_room, "Six cubes live here. A grown-up can say goodbye to the oldest one to make room.")

    def _make_room(self):
        cur = shelf.draft().get("sid")
        old = next((c for c in shelf.shelf() if c["sid"] != cur), None)
        if old and confirm("Take %s off this device?" % old["name"], role="app-dialog"):
            shelf.remove(old["sid"])
            self._guest()

    @handle("poster_button", "click")
    def poster_button_click(self, **event_args):
        keys = ("name", "color", "eyes", "mouth", "drawing", "hat")
        shown: list = self.rows
        rows = [{"label": r["label"], "cubes": [{k: c.get(k) for k in keys} for c in r["cubes"]]} for r in shown]
        qb.QBP.album(qb.js_value({"title": self.title.text, "rows": rows}))
