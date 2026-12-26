from anvil import *
from anvil.js import window

from ._anvil_designer import WordsTemplate
from ... import moves, qb, shelf, state, words

ROUNDS = 5


class Words(WordsTemplate):
    """#words: New words. The child's cube wears a colour, a size or a feeling, and the word stands below in English,
    French and Latvian (client_code/words.py). A row speaks when this device has its own voice for that language; otherwise
    it shows a mouth: the grown-up says it. "Find it" asks for one of three cubes, with the picture of what to look for, so
    it also works without reading or sound. A wrong tap only gets a friendly wave. Five finds, then it ends by itself."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.nodes: dict = getattr(self, "dom_nodes")  # by computed name
        self.g = words.GROUPS[0]
        self.i = 0
        self.find = False
        self.trio: list = []
        self.round = 0
        self.misses = 0
        self._t = None
        state.heading(self.head, 1)
        for lang, _ in words.LANGS:
            self.nodes["row_" + lang].addEventListener("click", self._speaker(lang))
        for g in words.GROUPS:
            self.nodes["g_" + g["key"]].addEventListener("click", self._grouper(g["key"]))
        self._icons()
        window.setTimeout(self._icons, 1500)  # browsers load their list of voices a moment late
        cube = dict(shelf.mine()[0])
        self.stage.mount("words", cube, {"onChoose": self._choose, "onTap": self._tap})
        self._show()

    def _icons(self):
        for lang, _ in words.LANGS:
            self.nodes["ico_" + lang].textContent = "🔊" if self._voice(lang) else "👄"

    def _voice(self, lang):
        return bool(qb.QBP.hasVoice(lang))

    def _speaker(self, lang):
        def click(event):
            self._say(lang)
        return click

    def _grouper(self, key):
        def click(event):
            qb.sfx("pop")
            self.g, self.i = words.group(key), 0
            if self.find:
                self.round = 0
                self._question()
            else:
                self._show()
        return click

    def _word(self):
        return self.g["words"][self.i]

    def _it(self, w):
        return {"kind": self.g["kind"], "key": w["key"], "hex": w["hex"]}

    def _say(self, lang):
        w = self._word()
        if not qb.QBP.sayLang(w[lang], lang, True):
            row = self.nodes["row_" + lang]
            row.classList.remove("qbn-look")
            getattr(row, "offsetWidth")
            row.classList.add("qbn-look")  # no voice on this device: the word makes itself big for the grown-up

    def _paint(self):
        w = self._word()
        for lang, _ in words.LANGS:
            self.nodes["w_" + lang].textContent = w[lang]
        for g in words.GROUPS:
            b = self.nodes["g_" + g["key"]]
            b.classList.toggle("on", g["key"] == self.g["key"])
            b.setAttribute("aria-pressed", "true" if g["key"] == self.g["key"] else "false")
        pic = self.dom_nodes["pic"]
        pic.className = "qbn-pic qbn-pic-" + self.g["kind"]
        pic.textContent = w.get("pic") or ""
        pic.style.background = w["hex"] if self.g["kind"] == "color" else ""
        for name, v in zip(("--pw", "--ph"), words.SHAPES.get(w["key"], (1, 1))):
            pic.style.setProperty(name, str(v))
        self.find_box.visible = self.find
        self.walk_row.visible = not self.find
        self.find_button.text = "◀ Back to the words" if self.find else "🔎 Find it!"
        if moves.readaloud():
            self._say("en")

    def _show(self):
        self.find = False
        self._paint()
        if self.stage.live():
            self.stage.ctl.show(qb.js_value(self._it(self._word())))
        else:
            window.setTimeout(self._first, 60)

    def _first(self):
        if self.stage.live() and not self.find:
            self.stage.ctl.show(qb.js_value(self._it(self._word())))

    def _step(self, by):
        self.i = (self.i + by) % len(self.g["words"])
        self._show()

    def _tap(self, *args):
        if not self.find:
            self._step(1)

    # ---- find it
    def _question(self):
        self.find = True
        self.misses = 0
        old = self.i
        while self.i == old:
            self.i = int(window.Math.floor(window.Math.random() * len(self.g["words"])))
        three = words.trio(self.g, self._word()["key"], qb.pick)
        three.sort(key=lambda w: float(window.Math.random()))
        self.trio = three
        self._paint()
        self.find_label.text = "Where is it?"
        self.dom_nodes["score"].innerHTML = "".join('<i class="on"></i>' if n < self.round else "<i></i>" for n in range(ROUNDS))
        if self.stage.live():
            self.stage.ctl.ask(qb.js_value([self._it(w) for w in three]))

    def _choose(self, i, *args):
        i = int(i)
        if not self.find or i < 0 or not self.stage.live():
            return
        w, want = self.trio[i], self._word()
        if w["key"] == want["key"]:
            self.stage.ctl.right(i)
            self.round += 1
            self.find_label.text = "Yes! %s, %s, %s." % (want["en"], want["fr"], want["lv"])
            self.dom_nodes["score"].innerHTML = "".join('<i class="on"></i>' if n < self.round else "<i></i>" for n in range(ROUNDS))
            self._t = window.setTimeout(self._on, 2600)
            return
        self.misses += 1
        self.stage.ctl.nearly(i)
        self.find_label.text = "Hello! I am %s." % w["en"]
        if self.misses > 1:
            self.stage.ctl.hint([x["key"] for x in self.trio].index(want["key"]))

    def _on(self):
        self._t = None
        if not self.find:
            return
        if self.round >= ROUNDS:  # five are plenty: a natural end
            qb.confetti(40)
            self.round = 0
            self._show()
            return
        self._question()

    @handle("find_button", "click")
    def find_button_click(self, **event_args):
        if self.find:
            self._show()
        else:
            self.round = 0
            self._question()

    @handle("prev_button", "click")
    def prev_button_click(self, **event_args):
        self._step(-1)

    @handle("next_button", "click")
    def next_button_click(self, **event_args):
        self._step(1)

    def leave(self):
        self.find = False
        if self._t is not None:
            window.clearTimeout(self._t)
