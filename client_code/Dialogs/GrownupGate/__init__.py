from anvil import *

from ._anvil_designer import GrownupGateTemplate


class GrownupGate(GrownupGateTemplate):
    """Holding the button for 3 seconds opens the way out of the play area (client_code/gate.py). Closes with True."""

    def __init__(self, label="", **properties):
        super().__init__(**properties)
        self.lead.text = label or "This leads out of the game. Is a grown-up here?"

    @handle("hold", "held")
    def hold_held(self, **event_args):
        self.raise_event("x-close-alert", value=True)

    @handle("back_button", "click")
    def back_button_click(self, **event_args):
        self.raise_event("x-close-alert", value=None)
