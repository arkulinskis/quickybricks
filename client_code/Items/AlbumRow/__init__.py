from anvil import *

from ._anvil_designer import AlbumRowTemplate


class AlbumRow(AlbumRowTemplate):
    """One generation of the family: item = {label, tiles (Items/BigTile)}. A picked tile is passed on to the page."""

    def __init__(self, **properties):
        super().__init__(**properties)
        self.tiles_panel.items = self.item["tiles"]
        self.tiles_panel.add_event_handler("x-pick", self._pick)

    def _pick(self, key, **event_args):
        if self.parent is not None:
            self.parent.raise_event("x-pick", key=key)
