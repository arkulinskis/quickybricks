from anvil import *

from ._anvil_designer import PlayTilesTemplate


class PlayTiles(PlayTilesTemplate):
    """The three other games, as big pictures (front page and Cubby): a story, real blocks, new words."""

    def __init__(self, **properties):
        super().__init__(**properties)
