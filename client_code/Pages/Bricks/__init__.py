from anvil import *

from ._anvil_designer import BricksTemplate
from ... import bricks, moves, qb, shelf, state


class Bricks(BricksTemplate):
    """#bricks: Real bricks. Ten builds for the blocks on the floor at home (client_code/bricks.py), shown one block at a
    time from the front (QBP.bricks). A see-through block shows where the next one goes; the child's cube watches. "We built
    it!" is taken at the child's word: no photo, no upload. Built ones get a star, kept in this browser ('built')."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.b = bricks.BUILDS[0]
        self.n = 0
        state.heading(self.head, 1)
        self.builds_panel.add_event_handler("x-pick", self._pick)
        self._list()

    def _done(self):
        d = qb.store_get("built", None)
        return d if isinstance(d, list) else []

    def _list(self):
        done = self._done()
        self.build_part.visible = False
        self.list_part.visible = True
        self.builds_panel.items = [{"key": b["key"], "name": b["name"], "build": b["steps"], "star": b["key"] in done}
                                   for b in bricks.BUILDS]
        moves.say_if(self.head.text)

    def _pick(self, key, **event_args):
        qb.sfx("pop")
        self.b = bricks.build(key)
        self.n = 0
        self.list_part.visible = False
        self.build_part.visible = True
        self.name.text = self.b["name"]
        self.say.text = self.b["say"]
        self.needs_panel.items = bricks.needs(self.b)
        self.stage.mount("bricks", dict(self.b, cube=shelf.mine()[0]), {"onTap": self._next})
        self._show()
        moves.say_if(self.b["name"] + ". " + self.b["say"])

    def _show(self, cheer=False):
        total = len(self.b["steps"])
        dots = self.dom_nodes["dots"]
        dots.innerHTML = "".join('<i class="on"></i>' if i < self.n else "<i></i>" for i in range(total))
        dots.setAttribute("aria-label", "Block %d of %d" % (self.n, total))
        full = self.n >= total
        self.prev_button.enabled = self.n > 0
        self.next_button.visible = not full
        self.built_button.visible = full and not cheer
        self.after_row.visible = cheer
        if self.stage.live():
            self.stage.ctl.step(self.n)

    def _next(self, *args):
        if self.n < len(self.b["steps"]):
            self.n += 1
            self._show()

    @handle("next_button", "click")
    def next_button_click(self, **event_args):
        self._next()

    @handle("prev_button", "click")
    def prev_button_click(self, **event_args):
        if self.n > 0:
            self.n -= 1
            self._show()

    @handle("turn_button", "click")
    def turn_button_click(self, **event_args):
        if self.stage.live():
            on = bool(self.stage.ctl.turn())
            state.set_control_attr(self.turn_button, "aria-pressed", "true" if on else "false")

    @handle("built_button", "click")
    def built_button_click(self, **event_args):
        done = self._done()
        if self.b["key"] not in done:
            qb.store_set("built", done + [self.b["key"]])
        self._show(cheer=True)
        self.say.text = "You built it! Show it to somebody."
        if self.stage.live():
            self.stage.ctl.finish()
        moves.say_if(self.say.text)

    @handle("more_button", "click")
    def more_button_click(self, **event_args):
        self.stage.destroy()
        self._list()

    @handle("close_button", "click")
    def close_button_click(self, **event_args):
        self.more_button_click()
