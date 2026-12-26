from anvil import *

from ._anvil_designer import BigTileTemplate
from ... import qb, state


class BigTile(BigTileTemplate):
    """One big picture to tap (stories, builds, the album). item = {key, name} and one picture: emoji, cube (a cube dict)
    or build (the steps of bricks.py); optional sub (a small line), star (done before), parents ([cube, cube]).
    A click raises x-pick on the panel."""

    def __init__(self, **properties):
        super().__init__(**properties)
        it = self.item
        self.name.text = it.get("name") or ""
        n = self.dom_nodes
        self.thumb.visible = bool(it.get("cube"))
        if it.get("cube"):
            self.thumb.cube = it["cube"]
        n["em"].textContent = it.get("emoji") or ""
        n["em"].hidden = not it.get("emoji")
        n["cv"].hidden = not it.get("build")
        if it.get("build"):
            qb.QBP.buildThumb(n["cv"], qb.js_value(it["build"]), 104)
        n["star"].hidden = not it.get("star")
        self.sub.text = it.get("sub") or ""
        self.sub.visible = bool(it.get("sub"))
        p = it.get("parents") or []
        self.parents_row.visible = len(p) == 2
        if len(p) == 2:
            self.p1.cube, self.p2.cube = p[0], p[1]
        self.tile.classes["on"] = bool(it.get("on"))
        state.set_attr(self.tile, "data-key", it["key"])

    def tile_click(self, event):
        if self.parent is not None:
            self.parent.raise_event("x-pick", key=self.item["key"])
