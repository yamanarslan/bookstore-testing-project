import csv, json, re, sys
import xml.etree.ElementTree as ET
from collections import Counter
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import os
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")) + "/"
plt.rcParams.update({"font.family": "serif", "font.serif": ["Times New Roman", "Liberation Serif", "DejaVu Serif"], "font.size": 10,
                     "axes.spines.top": False, "axes.spines.right": False, "savefig.dpi": 220})
DARK, LIGHT = "#3a3a3a", "#a8a8a8"

def cov(p):
    r = ET.parse(R + p).getroot()
    g = lambda k: int(r.get(k))
    return 100 * g("lines-covered") / g("lines-valid"), 100 * g("branches-covered") / g("branches-valid")

# Figure: coverage
rows = [("C0\noriginal code\nstarter suite", "evidence/01_baseline/baseline_coverage.xml"),
        ("C1\ncorrected code\nstarter suite", "evidence/03_coverage/C1_starter_corrected.xml"),
        ("C2\ncorrected code\nexpanded suite (117)", "evidence/03_coverage/C2_expanded_corrected.xml")]
vals = [cov(p) for _, p in rows]
txt = open(R + "evidence/03_coverage/C3_week3.txt").read()
m = re.search(r"TOTAL\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)", txt)
st, miss, br, bpart = map(int, m.groups())
rows.append(("C3\nfinal code\nfinal suite (129)", None)); vals.append((100 * (st - miss) / st, 100.0 if bpart == 0 else None))
fig, ax = plt.subplots(figsize=(6.4, 3.0))
x = range(len(rows)); w = 0.36
b1 = ax.bar([i - w / 2 for i in x], [v[0] for v in vals], w, color=DARK, label="Statement coverage")
b2 = ax.bar([i + w / 2 for i in x], [v[1] for v in vals], w, color=LIGHT, hatch="///", edgecolor="white", label="Branch coverage")
for bars in (b1, b2):
    for b in bars:
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 1.5, f"{b.get_height():.1f}", ha="center", fontsize=8.5)
ax.set_xticks(list(x)); ax.set_xticklabels([r[0] for r in rows], fontsize=8.5)
ax.set_ylim(0, 112); ax.set_ylabel("Coverage (%)"); ax.legend(frameon=False, fontsize=8.5, loc="upper left")
ax.yaxis.grid(True, color="#e5e5e5"); ax.set_axisbelow(True)
fig.tight_layout(); fig.savefig("fig/fig_coverage.png")

# Figure: mutation scores
def score(path, suite):
    c = Counter(r["outcome"] for r in csv.DictReader(open(R + path)) if r["suite"] == suite)
    return 100 * c["killed"] / (c["killed"] + c["survived"]), c["killed"], c["killed"] + c["survived"]
def mm(path):
    c = Counter(l.rsplit(":", 1)[1].strip() for l in open(R + path) if ":" in l)
    return 100 * c["killed"] / sum(c.values()), c["killed"], sum(c.values())
items = [("Round 1, starter suite", score("mutation/results_round1.csv", "starter")),
         ("Round 1, expanded suite", score("mutation/results_round1.csv", "expanded")),
         ("Round 2, starter suite", score("mutation/results_round2.csv", "starter")),
         ("Round 2, round-1 expanded suite", score("mutation/results_round2.csv", "expanded_r1")),
         ("Round 2, final suite", score("mutation/results_round2.csv", "expanded_r2")),
         ("mutmut, round 1", mm("evidence/04_mutation/mutmut_all_results.txt")),
         ("mutmut, round 2", mm("evidence/04_mutation/mutmut_round2_all_results.txt"))]
fig, ax = plt.subplots(figsize=(6.4, 2.9))
ys = list(range(len(items)))[::-1]
cols = [LIGHT, DARK, LIGHT, "#6e6e6e", DARK, "#8a8a8a", "#8a8a8a"]
ax.barh(ys, [s[0] for _, s in items], color=cols, height=0.6)
for y, (_, s) in zip(ys, items):
    ax.text(s[0] + 1, y, f"{s[0]:.1f} % ({s[1]}/{s[2]})", va="center", fontsize=8.5)
ax.set_yticks(ys); ax.set_yticklabels([n for n, _ in items], fontsize=9)
ax.set_xlim(0, 135); ax.set_xticks([0, 25, 50, 75, 100]); ax.set_xlabel("Mutation score (%)")
ax.xaxis.grid(True, color="#e5e5e5"); ax.set_axisbelow(True)
fig.tight_layout(); fig.savefig("fig/fig_mutation.png")

# Figure: CI failing tests along the project
runs = {r["run_number"]: r for r in json.load(open(R + "evidence/05_ci/ci_runs.json"))}
def failing(n):
    s = runs[n]["jobs"][0]["summary"]
    if not s:
        raise ValueError(f"Missing test summary for CI run #{n}. Check the exported job logs.")
    m = re.match(r"(\d+) failed", s); return int(m.group(1)) if m else 0
sel = [(1, "original code,\nexpanded suite"), (5, "PR #4\nfix D1"), (8, "PR #5\nfix D2"), (11, "PR #6\nfix D3"),
       (19, "main,\n129 tests"), (20, "injected\nfault"), (21, "fault\nreverted"), (22, "Python\n3.11–3.13")]
fig, ax = plt.subplots(figsize=(6.4, 2.7))
vals = [failing(n) for n, _ in sel]
bars = ax.bar(range(len(sel)), vals, color=[DARK if v else LIGHT for v in vals], width=0.6)
for i, v in enumerate(vals):
    ax.text(i, v + 0.3, str(v), ha="center", fontsize=9)
ax.set_xticks(range(len(sel))); ax.set_xticklabels([f"#{n}\n{l}" for n, l in sel], fontsize=7.8)
ax.set_ylabel("Failing tests in CI"); ax.set_ylim(0, 16); ax.set_yticks([0, 2, 4, 6, 8, 10, 12, 14, 16])
ax.yaxis.grid(True, color="#e5e5e5"); ax.set_axisbelow(True)
fig.tight_layout(); fig.savefig("fig/fig_ci.png")
print("figures written to fig/")
