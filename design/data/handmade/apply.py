"""Writes the hand-made sample dashboards and statistics into dash.json and insights.json.

Run from anywhere:  python3 design/data/handmade/apply.py
Entries here replace whatever is in the JSON for the same trade.
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from h import D, I  # noqa: E402
import health, home, motor, leisure, services  # noqa: E402,F401

DATA = HERE.parent
dash = json.loads((DATA / "dash.json").read_text())
ins = json.loads((DATA / "insights.json").read_text())
trades = {json.loads(p.read_text())["id"]: json.loads(p.read_text()) for p in (DATA / "trades").glob("*.json")}
words = {}
for line in (DATA / "new-trades.txt").read_text().splitlines():
    if line.startswith("@"):
        cur = line[1:].split("|")[0].strip()
    elif line.startswith("w:"):
        words[cur] = line[2:].split("|")[0].strip()

assert set(D) == set(I), set(D) ^ set(I)
missing = [t for t in words if t not in D]
assert not missing, missing
for tid in D:
    assert tid in trades, tid
    dash[tid] = D[tid]
    I[tid]["win"] = words[tid]
    ins[tid] = I[tid]
(DATA / "dash.json").write_text(json.dumps(dash, ensure_ascii=False))
(DATA / "insights.json").write_text(json.dumps(ins, ensure_ascii=False))
print(len(D), "trades written")
