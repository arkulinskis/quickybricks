from anvil import *
from anvil.js import window

from ._anvil_designer import StoryTemplate
from ... import moves, qb, shelf, state, stories

BOOKS_MAX = 6
QUESTIONS = {"who": ("🧊", "Who is in the story?"), "where": ("🗺️", "Where are they?"), "what": ("✨", "What happens?")}


class Story(StoryTemplate):
    """#story: Cube story time. Three taps (who, where, what happens) and the child's own cube plays a tiny story from
    client_code/stories.py in 3D (QBP.story). The acting shows what the words say, so it works with the sound off; the
    device reads it aloud when it has a voice of its own. The child (or nobody) turns the page: the next part only comes
    by itself after the voice has finished. The last six stories stay in this browser as little books ('books')."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.nodes: dict = getattr(self, "dom_nodes")  # by computed name
        self.pick = {}
        self.told: dict = {}
        self.part = -1
        self.acting = False
        self.spoken = True
        self._t = None
        self.choice_panel.add_event_handler("x-pick", self._picked)
        self.books_panel.add_event_handler("x-pick", self._book)
        self.cubes = (shelf.mine()[:9] + shelf.FRIENDS)[:12]
        state.heading(self.question, 1)
        state.set_control_attr(self.say_button, "aria-label", "Read it aloud")
        self.can_say = moves.can_say()
        self._ask("who")

    # ---- three taps
    def _ask(self, step):
        self.step = step
        self.play_part.visible = False
        self.choose_part.visible = True
        em, text = QUESTIONS[step]
        self.dom_nodes["q_em"].textContent = em
        self.question.text = text
        if step == "who":
            items = [{"key": c["id"], "name": c["name"], "cube": c} for c in self.cubes]
        else:
            items = stories.PLACES if step == "where" else stories.EVENTS
        self.choice_panel.items = items
        books = self._books() if step == "who" else []
        self.books_part.visible = bool(books)
        self.books_panel.items = [self._cover(i, b) for i, b in enumerate(books)]
        self.back_button.visible = step != "who"
        for i, name in enumerate(QUESTIONS):
            self.nodes["d%d" % i].classList.toggle("on", name == step)
        moves.say_if(text)

    def _picked(self, key, **event_args):
        qb.sfx("pop")
        self.pick[self.step] = key
        if self.step == "who":
            self._ask("where")
        elif self.step == "where":
            self._ask("what")
        else:
            a = next((c for c in self.cubes if c["id"] == self.pick["who"]), self.cubes[0])
            self._tell(a, shelf.friend(a["id"]), self.pick["where"], self.pick["what"], keep=True)

    @handle("back_button", "click")
    def back_button_click(self, **event_args):
        self._ask("who" if self.step == "where" else "where")

    # ---- the little books
    def _books(self):
        b = qb.store_get("books", None)
        return [x for x in b if isinstance(x, dict) and x.get("a") and x.get("b")] if isinstance(b, list) else []

    def _cover(self, i, b):
        ems = {x["key"]: x["emoji"] for x in stories.PLACES + stories.EVENTS}
        return {"key": str(i), "cube": b["a"], "name": stories.story(b["place"], b["event"])["title"],
                "sub": ems.get(b["place"], "") + ems.get(b["event"], "")}

    def _book(self, key, **event_args):
        books = self._books()
        if int(key) < len(books):
            b = books[int(key)]
            self._tell(b["a"], b["b"], b["place"], b["event"])

    # ---- telling
    def _tell(self, a, b, place, event, keep=False):
        keys = ("id", "name", "color", "eyes", "mouth", "drawing", "hat")
        a, b = {k: a.get(k) for k in keys}, {k: b.get(k) for k in keys}
        if keep:
            me = {"a": a, "b": b, "place": place, "event": event}
            rest = [x for x in self._books() if (x["a"].get("name"), x["place"], x["event"]) != (a["name"], place, event)]
            qb.store_set("books", ([me] + rest)[:BOOKS_MAX])
        self.told = dict(stories.told(place, event, a["name"], b["name"]), a=a, b=b)
        self.choose_part.visible = False
        self.play_part.visible = True
        self.title.text = self.told["title"]
        self.part = -1
        self.stage.mount("story", self.told, {"onDone": self._acted, "onReady": self._ready})
        self.text.text = ""
        self.next_button.enabled = False
        window.scrollTo(0, 0)

    def _ready(self, *args):
        if self.part < 0:
            self._part(0)

    def _part(self, i):
        beats = self.told["beats"]
        self.part = i
        self.acting, self.spoken = True, True
        self.text.text = beats[i]["text"]
        last = i == len(beats) - 1
        self.next_button.visible = not last
        self.next_button.enabled = True
        self.end_row.visible = False
        self.end_badge.visible = False
        for n in range(4):
            self.nodes["p%d" % n].classList.toggle("on", n <= i)
        self.say_button.visible = moves.can_say()
        if self.stage.live():
            self.stage.ctl.beat(i)
        if moves.readaloud():
            self._say()

    def _say(self):
        self.spoken = not qb.QBP.sayLang(self.told["beats"][self.part]["text"], "en", False, self._said)

    def _said(self, *args):
        self.spoken = True
        if moves.readaloud() and not self.acting and self.part < 3:
            self._later(900, self._turn_page)  # only after a voice: silence never hurries anybody

    def _later(self, ms, fn):
        if self._t is not None:
            window.clearTimeout(self._t)
        self._t = window.setTimeout(fn, ms)

    def _turn_page(self):
        if self.part < 3 and self.play_part.visible and not self.acting:
            self._part(self.part + 1)

    def _acted(self, i, *args):
        if int(i) != self.part:
            return
        self.acting = False
        if self.part == 3:
            self.end_row.visible = True
            self.end_badge.visible = True
        elif moves.readaloud() and self.spoken and self.can_say:
            self._later(900, self._turn_page)

    def playing(self):
        """Tuck-in Time waits for the end of a story (client_code/bedtime.py)."""
        return bool(self.play_part.visible) and (self.part < 3 or self.acting)

    def leave(self):
        if self._t is not None:
            window.clearTimeout(self._t)

    @handle("next_button", "click")
    def next_button_click(self, **event_args):
        if self._t is not None:
            window.clearTimeout(self._t)
        if 0 <= self.part < 3:
            self._part(self.part + 1)

    @handle("say_button", "click")
    def say_button_click(self, **event_args):
        if self.part >= 0:
            self._say()

    @handle("again_button", "click")
    def again_button_click(self, **event_args):
        t = self.told
        self._tell(t["a"], t["b"], t["place"], t["event"])

    @handle("new_button", "click")
    def new_button_click(self, **event_args):
        qb.QBP.hush()
        self.stage.destroy()
        self._ask("who")

    @handle("close_button", "click")
    def close_button_click(self, **event_args):
        self.new_button_click()
