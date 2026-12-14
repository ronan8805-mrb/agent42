"""Turns design/data/new-trades.txt into trade files, sample dashboards and insights.

Run from the repo root:  python3 design/data/make-trades.py
Writes design/data/trades/<id>.json and adds entries to dash.json and insights.json
(existing entries are left alone). Prints the ids in file order.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
NAMES = ["Siobhán Kelly", "Declan Murphy", "Aoife Byrne", "Ciarán Walsh", "Niamh O'Brien", "Seán Doyle", "Gráinne Ryan", "Pádraig Lynch"]


def parse(text):
    trades, cur = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("##"):
            continue
        if line.startswith("@"):
            tid, g, label = [x.strip() for x in line[1:].split("|")]
            cur = {"id": tid, "g": g, "l": label, "n": "", "d": [], "c": [], "q": [], "r": [], "w": None}
            trades.append(cur)
            continue
        key, _, rest = line.partition(":")
        rest = rest.strip()
        if key == "n":
            cur["n"] = rest
        elif key in ("d", "q"):
            a, _, b = rest.partition("|")
            cur[key].append([a.strip(), b.strip()])
        elif key == "c":
            title, _, items = rest.partition(":")
            cur["c"].append([title.strip(), [i.strip() for i in items.split(",") if i.strip()]])
        elif key == "r":
            label, default, opts = [x.strip() for x in rest.split("|")]
            cur["r"].append([label, default, [o.strip() for o in opts.split(",")]])
        elif key == "w":
            cur["w"] = [x.strip() for x in rest.split("|")]
        else:
            raise SystemExit(f"Unknown line in {cur and cur['id']}: {raw}")
    return trades


def check(t):
    ok_actions = {"book", "msg", "put", "quote", "block", "emerg", "order"}
    assert t["d"] and t["c"] and t["q"] and t["r"] and t["w"], t["id"]
    for label, default, opts in t["r"]:
        assert default in opts and set(opts) <= ok_actions, (t["id"], label)


# Hand-written dashboards and statistics live in handmade/ and replace these (python3 design/data/handmade/apply.py).
def dash_for(t):
    win, diary, noun = t["w"]
    items = [i for _, its in t["c"] for i in its]
    rows = []
    for i, time in enumerate(["09:00", "11:30", "14:00", "16:30"]):
        rows.append([time, "@" + NAMES[i], items[i % len(items)], ["New customer", "Rang after hours", "Booked by ANSR", "Regular"][i]])
    q = [x[0] for x in t["q"]]
    puts = [r[0] for r in t["r"] if r[1] in ("put", "emerg")]
    calls = [
        [NAMES[0], q[0], "booked", [["Asked", q[0]], ["Booked", items[0]]]],
        [NAMES[1], q[1 % len(q)], "quote", [["Asked", q[1 % len(q)]], ["Call back", "Today"]]],
        [NAMES[2], q[2 % len(q)], "message", [["Asked", q[2 % len(q)]], ["Call back", "Tomorrow morning"]]],
        ["Sales call", "Selling advertising", "declined", [["Why declined", "Sales call"]]],
    ]
    return {
        "k": [[win, "18", "this week"], ["Calls answered", "42", "this week"], ["Quotes & messages", "9", "this week"], ["After-hours calls", "11", "this week"]],
        "t": [f"Today's {diary.lower()}", ["Time", "Customer", "Service", "Notes"], rows],
        "c": calls,
        "u": [[puts[0], f"{NAMES[4]} rang: {puts[0][0].lower() + puts[0][1:]}. Ring them back.", "20 min ago"]] if puts else [],
    }


def insights_for(t):
    win, diary, noun = t["w"]
    items = [i for _, its in t["c"] for i in its]
    counts = [18, 13, 9, 6, 4]
    return {
        "after": "12", "conv": "52%", "convSub": f"of callers ended with a {noun}", "value": "€2,140",
        "miss": "4", "missSub": "rang while you were closed", "peak": "emerg" if any(r[1] == "emerg" for r in t["r"]) else "day",
        "top": [[items[i], counts[i]] for i in range(min(5, len(items)))],
        "tips": [
            [f"{items[0]} is what callers ask about most", "Keep its price and availability up to date in ANSR."],
            ["11 callers rang after hours this week", f"ANSR answered them all: each {noun} would have gone to voicemail."],
            [f"Callers ask \"{t['q'][0][0]}\" more than anything", "Make sure your answer covers it fully."],
        ],
        "win": win,
        "x": {"title": "Enquiries by service", "sub": "What callers ask about", "rows": [[c[0], max(30 - 6 * i, 4)] for i, c in enumerate(t["c"][:5])]},
        "newPct": 45,
        "why": [["Price", 4], ["Wanted a time you're closed", 3], ["Just comparing", 2]],
    }


def main():
    trades = parse((ROOT / "new-trades.txt").read_text())
    dash = json.loads((ROOT / "dash.json").read_text())
    ins = json.loads((ROOT / "insights.json").read_text())
    for t in trades:
        check(t)
        out = {k: t[k] for k in ("id", "g", "l", "n", "d", "c", "q", "r")}
        (ROOT / "trades" / f"{t['id']}.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
        dash.setdefault(t["id"], dash_for(t))
        ins.setdefault(t["id"], insights_for(t))
    (ROOT / "dash.json").write_text(json.dumps(dash, ensure_ascii=False))
    (ROOT / "insights.json").write_text(json.dumps(ins, ensure_ascii=False))
    print(len(trades), "trades:", " ".join(t["id"] for t in trades))
    print(json.dumps({t["id"]: [t["l"], t["g"], t["w"][1]] for t in trades}, ensure_ascii=False))


if __name__ == "__main__":
    main()
