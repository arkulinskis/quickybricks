"""Real bricks: ten builds from big wooden blocks, shown one block at a time from the front (QBP.bricks draws them).

    BUILDS     [{key, name, say, steps: [[x, y, z, w, h, d, colour], ...]}]   units = one square block; y = its underside
    needs(b)   the blocks to look for: [{w, h, color, n}]

Only three shapes, the ones in most block boxes: a square block (1 x 1), a long block (2 squares) and a plank (4 squares
long, half as thick). No small parts, no brand names. tools/testing/test_client_data.py checks that every block of every
build rests on something and can't tip, so what the screen shows also stands on a real floor.
"""


def _s(x, y, c, z=0):
    return [x, y, z, 1, 1, 1, c]          # square


def _l(x, y, c, z=0):
    return [x, y, z, 2, 1, 1, c]          # long, lying


def _t(x, y, c, z=0):
    return [x, y, z, 1, 2, 1, c]          # long, standing


def _p(x, y, c, z=0):
    return [x, y, z, 4, 0.5, 1, c]        # plank


BUILDS = [
    {"key": "tower", "name": "Tower", "say": "One on top of the other.",
     "steps": [_l(0, 0, "blue"), _s(0, 1, "red"), _s(0, 2, "yellow"), _s(0, 3, "green"), _s(0, 4, "red")]},
    {"key": "bridge", "name": "Bridge", "say": "Can a toy car drive under it?",
     "steps": [_t(-1.5, 0, "red"), _t(1.5, 0, "red"), _p(0, 2, "wood")]},
    {"key": "chair", "name": "Chair", "say": "Who wants to sit down?",
     "steps": [_l(0, 0, "blue"), _s(-0.5, 1, "yellow"), _s(-0.5, 2, "yellow")]},
    {"key": "stairs", "name": "Stairs", "say": "Walk up with two fingers.",
     "steps": [_l(-0.5, 0, "green"), _s(1, 0, "green"), _l(0.5, 1, "yellow"), _s(1, 2, "red")]},
    {"key": "house", "name": "House", "say": "Leave the door open for a friend.",
     "steps": [_t(-1.5, 0, "yellow"), _t(1.5, 0, "yellow"), _p(0, 2, "wood"), _l(0, 2.5, "red"), _s(0, 3.5, "red")]},
    {"key": "train", "name": "Train", "say": "Choo choo! Where is it going?",
     "steps": [_p(0, 0, "wood"), _l(-0.5, 0.5, "red"), _s(1.5, 0.5, "blue"), _s(1.5, 1.5, "blue"), _s(-1, 1.5, "yellow")]},
    {"key": "bed", "name": "Bed for a teddy", "say": "Put a small blanket on top.",
     "steps": [_p(0, 0, "wood"), _p(0, 0.5, "wood"), _t(-2.5, 0, "blue"), _s(2.5, 0, "blue"), _s(-1.5, 1, "yellow")]},
    {"key": "boat", "name": "Boat", "say": "The floor is the sea.",
     "steps": [_l(0, 0, "blue"), _p(0, 1, "wood"), _s(0, 1.5, "yellow"), _s(0, 2.5, "red")]},
    {"key": "castle", "name": "Castle", "say": "Who lives in the castle?",
     "steps": [_t(-1.5, 0, "green"), _t(1.5, 0, "green"), _p(0, 2, "wood"), _s(-1.5, 2.5, "yellow"), _s(1.5, 2.5, "yellow"),
               _s(0, 2.5, "red")]},
    {"key": "robot", "name": "Robot", "say": "Beep beep! Give it a name.",
     "steps": [_s(-0.5, 0, "blue"), _s(0.5, 0, "blue"), _l(0, 1, "red"), _p(0, 2, "wood"), _s(0, 2.5, "yellow")]},
]


def build(key):
    for b in BUILDS:
        if b["key"] == key:
            return b
    return BUILDS[0]


def needs(b):
    """The blocks to find first, biggest first. Colours don't matter for building, so they are not counted apart."""
    out = {}
    for s in b["steps"]:
        kind = "plank" if s[3] == 4 else "long" if s[3] == 2 or s[4] == 2 else "square"
        out[kind] = out.get(kind, 0) + 1
    shapes = {"plank": (4, 0.5, "wood"), "long": (2, 1, "blue"), "square": (1, 1, "yellow")}
    return [{"kind": k, "w": shapes[k][0], "h": shapes[k][1], "color": shapes[k][2], "n": out[k]}
            for k in ("plank", "long", "square") if k in out]
