from anvil import *

from ._anvil_designer import BlockNeedTemplate
from ... import qb


class BlockNeed(BlockNeedTemplate):
    """One block shape to look for and how many: item = {kind, w, h, color, n} (bricks.needs)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        it = self.item
        qb.QBP.blockThumb(self.dom_nodes["cv"], it["w"], it["h"], it["color"])
        self.dom_nodes["n"].textContent = "× %d" % it["n"]
        self.dom_nodes["box"].setAttribute("aria-label", "%d %s block%s" % (it["n"], it["kind"], "" if it["n"] == 1 else "s"))
