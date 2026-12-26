import json

from anvil import *

from ._anvil_designer import LandingTemplate
from ... import offline, qb, router, shelf, state


class Landing(LandingTemplate):
    """#landing: the game itself. One cube on its hill (Components/Stage, QBP.hero with guest rolls), one big 🎲, the brush
    (Maker), the child's cubes, and three pictures: story, blocks, words. What a parent wants to read is folded below;
    everything a parent can change is in the grown-up corner."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        me = state.me()
        self.d = shelf.draft()
        if (me or offline.off()) and shelf.copied():  # a member's own cube plays along here (practice rolls)
            self.d = dict(self.d, **shelf.mine()[0])
        self.guest = not me and not shelf.copied()
        self.home_link.visible = bool(me)
        state.set_attr(self.dress_link, "href", "#make/draft" if self.guest else "#make")
        self.dress_link.visible = self.guest or bool(me)
        self.mine_thumb.cube = self.d
        self.name.text = self.d.get("name") or ""
        if self.guest:
            shelf.save_draft(self.d)
        cube = dict(self.d, id="draft", grown=True, orient=self.d.get("orient") or str(qb.QB.START))
        self.stage.mount("hero", cube, {"guest": True, "keys": True, "onResult": self._rolled})

    @handle("roll_button", "click")
    def roll_button_click(self, **event_args):
        if self.stage.live():
            self.stage.ctl.roll()

    def _rolled(self, res_json):
        res = json.loads(res_json)
        self.d["orient"] = res.get("orient") or self.d.get("orient")
        self.d["sparkles"] = int(self.d.get("sparkles") or 0) + int((res.get("reward") or {}).get("sparkles") or 0)
        self.d["fresh"] = False
        self.d["rolls"] = int(self.d.get("rolls") or 0) + 1
        if self.guest:
            shelf.save_draft(self.d)
        self.move_card.show_for(res)  # Play together: the Silly Move for whoever's turn it is
