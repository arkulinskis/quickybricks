from anvil import *

from ._anvil_designer import NoNetTemplate
from ... import router


class NoNet(NoNetTemplate):
    """Shown instead of a page that needs the server while there is no connection (router.show). A picture first: the
    World's island on the other side of the sea. "Look again" tries the same address once more."""

    def __init__(self, args=(), name="world", **properties):
        super().__init__(**properties)
        self.lead.text = "Everything else is here on your device." if name == "world" else \
            "This page lives on the internet. Your cubes are here on your device."
        self.title.text = "The World is far away" if name == "world" else "No connection right now"

    @handle("again_button", "click")
    def again_button_click(self, **event_args):
        router.show()
