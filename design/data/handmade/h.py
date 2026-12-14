"""Short helpers for writing sample dashboards and statistics by hand.

Rows are "a|b|c|d|e|f" strings. Call details are "Label: value; Label: value".
Counted lists are "Name:12; Name:9".
"""

D, I = {}, {}


def _pairs(s):
    out = []
    for part in s.split(";"):
        part = part.strip()
        if part:
            a, _, b = part.partition(":")
            out.append([a.strip(), b.strip()])
    return out


def _counted(s):
    return [[a, int(b)] for a, b in _pairs(s)]


def dash(tid, k, title, head, rows, calls, urgent=()):
    head = head.split("|")
    rows = [r.split("|") for r in rows]
    assert len(head) == 6 and all(len(r) == 6 for r in rows), tid
    assert len(k) == 4 and len(rows) == 4 and len(calls) == 5, tid
    D[tid] = {
        "k": [list(x) for x in k],
        "t": [title, head, rows],
        "c": [[n, s, st, _pairs(det)] for n, s, st, det in calls],
        "u": [list(u) for u in urgent],
    }
    for c in D[tid]["c"]:
        assert c[2] in ("booked", "order", "urgent", "message", "quote", "answered", "declined"), (tid, c)


def ins(tid, after, conv, conv_sub, value, miss, miss_sub, peak, top, tips, x, new_pct, why):
    assert peak in ("day", "morning", "eve", "emerg"), tid
    assert len(tips) == 3, tid
    I[tid] = {
        "after": str(after), "conv": conv, "convSub": conv_sub, "value": value,
        "miss": str(miss), "missSub": miss_sub, "peak": peak,
        "top": _counted(top),
        "tips": [list(t) for t in tips],
        "x": {"title": x[0], "sub": x[1], "rows": _counted(x[2])},
        "newPct": new_pct,
        "why": _counted(why),
    }
    assert len(I[tid]["top"]) == 5, tid
