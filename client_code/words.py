"""New words: colours, sizes and feelings in English, French and Latvian (#words).

    GROUPS       [{key, name, emoji, kind, words: [{key, hex?, en, fr, lv}]}]

The word is always said about ONE cube, so the forms agree with it: French "le cube" and Latvian "klucis" are both
masculine. Every form was looked up in a dictionary (Wiktionary, Tezaurs; see
new-dawn/notes/quickybricks.md); a native speaker of Latvian should still read the list once. "rozā" never changes.
"""


def _w(key, en, fr, lv, hex_="", pic=""):
    return {"key": key, "en": en, "fr": fr, "lv": lv, "hex": hex_, "pic": pic}


LANGS = [("en", "English"), ("fr", "Français"), ("lv", "Latviešu")]
GROUPS: list = [
    {"key": "colors", "name": "Colours", "emoji": "🎨", "kind": "color", "words": [
        _w("red", "red", "rouge", "sarkans", "#e8362f"),
        _w("orange", "orange", "orange", "oranžs", "#ff8a1f"),
        _w("yellow", "yellow", "jaune", "dzeltens", "#ffd21f"),
        _w("green", "green", "vert", "zaļš", "#35b24a"),
        _w("blue", "blue", "bleu", "zils", "#2f7bea"),
        _w("purple", "purple", "violet", "violets", "#8a45d6"),
        _w("pink", "pink", "rose", "rozā", "#ff8fc4"),
        _w("brown", "brown", "marron", "brūns", "#8a5430"),
        _w("black", "black", "noir", "melns", "#26232b"),
        _w("white", "white", "blanc", "balts", "#ffffff"),
        _w("grey", "grey", "gris", "pelēks", "#9a9aa3"),
    ]},
    {"key": "sizes", "name": "Sizes", "emoji": "🐘", "kind": "size", "words": [
        _w("big", "big", "grand", "liels"),
        _w("small", "small", "petit", "mazs"),
        _w("huge", "huge", "énorme", "milzīgs"),
        _w("tiny", "tiny", "minuscule", "sīks"),
        _w("tall", "tall", "haut", "augsts"),
        _w("flat", "flat", "plat", "plakans"),
        _w("wide", "wide", "large", "plats"),
        _w("narrow", "narrow", "étroit", "šaurs"),
    ]},
    {"key": "feelings", "name": "Feelings", "emoji": "😊", "kind": "mood", "words": [
        _w("happy", "happy", "content", "priecīgs", pic="😊"),
        _w("sad", "sad", "triste", "bēdīgs", pic="😢"),
        _w("tired", "tired", "fatigué", "noguris", pic="🥱"),
        _w("surprised", "surprised", "surpris", "pārsteigts", pic="😮"),
        _w("cross", "cross", "fâché", "dusmīgs", pic="😠"),
        _w("shy", "shy", "timide", "kautrīgs", pic="😳"),
        _w("proud", "proud", "fier", "lepns", pic="🏅"),
        _w("calm", "calm", "calme", "mierīgs", pic="😌"),
        _w("silly", "silly", "rigolo", "jocīgs", pic="🤪"),
        _w("curious", "curious", "curieux", "ziņkārīgs", pic="🔎"),
        _w("hungry", "hungry", "affamé", "izsalcis", pic="🧁"),
    ]},
]
# The little picture of each size in "Find it": width and height (1 = an ordinary cube).
SHAPES = {"big": (1.5, 1.5), "small": (0.7, 0.7), "huge": (2, 2), "tiny": (0.4, 0.4), "tall": (0.8, 1.9), "flat": (1.4, 0.4),
          "wide": (2, 0.9), "narrow": (0.45, 1.2)}
# Pairs that look too much alike on a cube to be asked side by side in "Find it".
TOO_CLOSE = [("big", "huge"), ("small", "tiny"), ("small", "narrow"), ("tiny", "narrow"), ("big", "wide"), ("tall", "narrow"), ("huge", "wide"),
             ("red", "orange"), ("orange", "yellow"), ("red", "pink"), ("purple", "blue"), ("purple", "pink"), ("brown", "red"),
             ("white", "grey"), ("black", "brown"), ("grey", "black"), ("brown", "black"), ("happy", "proud"), ("tired", "calm"),
             ("happy", "silly"), ("tired", "shy"), ("shy", "calm"), ("silly", "hungry"), ("curious", "surprised"), ("happy", "hungry")]


def group(key):
    for g in GROUPS:
        if g["key"] == key:
            return g
    return GROUPS[0]


def fits(a, b):
    return a != b and (a, b) not in TOO_CLOSE and (b, a) not in TOO_CLOSE


def trio(g, word_key, pick):
    """Three words for "Find it": the asked one and two that look clearly different from it and from each other."""
    out = [w for w in g["words"] if w["key"] == word_key]
    rest = [w for w in g["words"] if w["key"] != word_key]
    while rest and len(out) < 3:
        w = pick(rest)
        rest.remove(w)
        if all(fits(w["key"], o["key"]) for o in out):
            out.append(w)
    return out
