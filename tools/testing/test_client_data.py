"""The hand-written content of the client: stories, builds, words. python -I tools/testing/test_client_data.py"""
import importlib.util
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
bad = []


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "client_code" / (name + ".py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def need(good, what):
    if not good:
        bad.append(what)


js = (ROOT / "theme" / "assets" / "qb-more.js").read_text(encoding="utf-8")
acts = set(re.findall(r"^    ([a-z]+): function \(st, a", js, re.M))
props = set(re.findall(r"([a-z]+): function \(\) \{", js[js.index("var PROP = {"):js.index("function later")]))

st = load("stories")
texts = []
for p in st.PLACES:
    for e in st.EVENTS:
        s = st.told(p["key"], e["key"], "Pip", "Boomo")
        need((p["key"], e["key"]) in st._S, "no story for %s + %s" % (p["key"], e["key"]))
        need(len(s["beats"]) == 4, "%s: 4 parts" % s["title"])
        texts.append(s["title"])
        for b in s["beats"]:
            need("{" not in b["text"], s["title"] + ": name left open")
            need(len(b["text"]) <= 130, "%s: %d letters is a lot to listen to: %s" % (s["title"], len(b["text"]), b["text"]))
            need(not re.search(r"\b(he|she|his|her|him|hers)\b", b["text"], re.I), s["title"] + ": he/she")
            for tok in b["acts"].replace(">", " ").split():
                who, act = tok.split(".")
                need(who in "ABP" and act in (props if who == "P" else acts), "%s: unknown act %s" % (s["title"], tok))
need(len(set(texts)) == 36, "every story has its own title")

# ---- blocks: nothing floats, nothing overlaps, everything above a block's supports has its weight over them
br = load("bricks")


def box(s):
    x, y, z, w, h, d = s[:6]
    return x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2


for b in br.BUILDS:
    done = []
    for i, s in enumerate(b["steps"]):
        x0, x1, y0, y1, z0, z1 = box(s)
        need((s[3], s[4]) in ((1, 1), (2, 1), (1, 2), (4, .5)), "%s: only square, long and plank" % b["name"])
        for t in done:
            u = box(t)
            need(not (x0 < u[1] - 1e-6 and u[0] < x1 - 1e-6 and y0 < u[3] - 1e-6 and u[2] < y1 - 1e-6 and z0 < u[5] - 1e-6 and u[4] < z1 - 1e-6),
                 "%s: block %d sits inside another" % (b["name"], i + 1))
        done.append(s)
        # a stack is steady when, for every block, the weight of it and all it carries falls between its supports
        for k, t in enumerate(done):
            tx0, tx1, ty0 = box(t)[:3]
            if ty0 == 0:
                continue
            sup = [box(u) for u in done if abs(box(u)[3] - ty0) < 1e-6 and min(tx1, box(u)[1]) - max(tx0, box(u)[0]) > .2]
            need(bool(sup), "%s: block %d floats" % (b["name"], k + 1))
            if not sup:
                continue
            lo, hi = min(max(tx0, u[0]) for u in sup), max(min(tx1, u[1]) for u in sup)
            load_, todo = [t], [t]
            while todo:
                c = box(todo.pop())
                for u in done:
                    v = box(u)
                    if u not in load_ and abs(v[2] - c[3]) < 1e-6 and min(v[1], c[1]) - max(v[0], c[0]) > .2:
                        load_.append(u)
                        todo.append(u)
            mass = sum(u[3] * u[4] for u in load_)
            mid = sum(u[0] * u[3] * u[4] for u in load_) / mass
            need(lo + .2 <= mid <= hi - .2, "%s: after block %d, block %d could tip" % (b["name"], i + 1, k + 1))
need(len(br.BUILDS) >= 8 and all(br.needs(b) for b in br.BUILDS), "builds")

w = load("words")
import random  # noqa: E402
for g in w.GROUPS:
    for x in g["words"]:
        need(all(x[k] and x[k] == x[k].strip() for k in ("en", "fr", "lv")), "word %s" % x["key"])
        for _ in range(60):
            need(len(w.trio(g, x["key"], random.choice)) == 3, "Find it: no three for " + x["key"])
    if g["kind"] != "color":
        table = "SIZE" if g["kind"] == "size" else "MOOD"
        body = js[js.index("var %s = {" % table):js.index("};", js.index("var %s = {" % table))]
        for x in g["words"]:
            need(re.search(r"\b%s: \[" % x["key"], body), "%s has no %s" % (x["key"], table))

print("\n".join("  - " + b for b in dict.fromkeys(bad)) or "ALL OK (36 stories, %d builds, %d words)" % (len(br.BUILDS), sum(len(g["words"]) for g in w.GROUPS)))
sys.exit(1 if bad else 0)
