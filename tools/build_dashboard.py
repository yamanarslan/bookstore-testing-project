"""Build dashboard/index.html – a one-page summary of all test results.

Run from the project root:
    python tools/build_dashboard.py

The result figures on the page are read from files in this repository or from a
fresh run of the test suite; only titles, explanatory text and issue/PR numbers
are written here:

* fresh pytest run (JUnit XML, coverage XML, requirement markers via tools/req_export.py)
* evidence/01_baseline, evidence/03_coverage  – coverage C0, C1, C2
* evidence/02_defects/isolation_check.txt     – failures per defect
* evidence/05_ci/ci_runs.json                  – CI history (tools/export_ci_runs.py)
* mutation/results_round1.csv, results_round2.csv
* evidence/04_mutation/mutmut_all_results.txt, mutmut_round2_all_results.txt
* evidence/06_load/load_run.txt, evidence/07_flaky/runs.csv

The page is self-contained (no network access needed) and follows the
viewer's light/dark setting.
"""
import csv
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from collections import Counter, OrderedDict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO_URL = "https://github.com/yamanarslan/bookstore-testing-project"
REQ_LABELS = OrderedDict([
    ("P1", "Negative subtotal invalid"),
    ("P2", "Discount rate"),
    ("P3", "Shipping fee"),
    ("P4", "Order total"),
    ("O1", "Order validation"),
    ("O2", "Successful order"),
    ("O3", "Ship / cancel"),
    ("O4", "Terminal states"),
])
DEFECTS = [  # descriptive labels only; every count comes from evidence files
    ("D1", "Premium 15 % discount missing at exactly 10,000", "P2", 1, 4, "D1 only"),
    ("D2", "Ordering exactly the available stock rejected", "O1", 2, 5, "D2 only"),
    ("D3", "SHIPPED order could be cancelled, stock restored", "O3/O4", 3, 6, "D3 only"),
]
esc = html.escape


# --------------------------------------------------------------------------- data
def run_suite():
    tmp = Path(tempfile.mkdtemp())
    env = dict(os.environ, REQ_EXPORT=str(tmp / "req.json"))
    cmd = [sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "-p", "no:randomly",
           "-p", "tools.req_export", f"--junitxml={tmp / 'junit.xml'}", "--cov=bookstore",
           "--cov-branch", f"--cov-report=xml:{tmp / 'coverage.xml'}"]
    proc = subprocess.run(cmd, cwd=ROOT, env=env, capture_output=True, text=True)
    suite = ET.parse(tmp / "junit.xml").getroot()
    suite = suite if suite.tag == "testsuite" else suite.find("testsuite")
    per_file = Counter()
    for case in suite.iter("testcase"):
        per_file[case.get("classname").split(".")[-1] + ".py"] += 1
    tests = int(suite.get("tests"))
    bad = sum(int(suite.get(k, 0)) for k in ("failures", "errors"))
    reqs = json.loads((tmp / "req.json").read_text())
    if (ROOT / ".coverage").exists():
        (ROOT / ".coverage").unlink()
    return {"tests": tests, "failed": bad, "skipped": int(suite.get("skipped", 0)),
            "time": float(suite.get("time", 0)), "per_file": per_file, "reqs": reqs,
            "coverage": coverage(tmp / "coverage.xml"), "exit": proc.returncode}


def coverage(path):
    r = ET.parse(path).getroot()
    lv, lc, bv, bc = (int(r.get(k)) for k in ("lines-valid", "lines-covered", "branches-valid", "branches-covered"))
    return {"lc": lc, "lv": lv, "bc": bc, "bv": bv}


def isolation_counts():
    text = (ROOT / "evidence/02_defects/isolation_check.txt").read_text()
    counts = {}
    for block in text.split("=== Variant: ")[1:]:
        name = block.split(" ", 1)[0]
        m = re.search(r"(\d+) failed", block)
        counts[name] = int(m.group(1)) if m else 0
    return counts


def mutation(path, suites):
    rows = list(csv.DictReader(open(ROOT / path, newline="")))
    result = OrderedDict()
    for s in suites:
        sub = [r for r in rows if r["suite"] == s]
        c = Counter(r["outcome"] for r in sub)
        denom = c["killed"] + c["survived"]
        result[s] = {"killed": c["killed"], "survived": c["survived"], "total": len(sub),
                     "other": len(sub) - denom, "score": 100 * c["killed"] / denom if denom else 0}
    ids = list(OrderedDict.fromkeys(r["id"] for r in rows))
    grid = {(r["id"], r["suite"]): r for r in rows}
    return result, ids, grid


def mutmut(path):
    c = Counter(line.rsplit(":", 1)[1].strip() for line in (ROOT / path).read_text().splitlines() if ":" in line)
    return {"killed": c["killed"], "survived": c["survived"], "total": sum(c.values())}


def load_runs():
    text = (ROOT / "evidence/06_load/load_run.txt").read_text()
    runs, mix = [], OrderedDict()
    for block in text.split("=== Run ")[1:]:
        m = re.search(r"(\d+) operations in ([0-9.]+) s \(([0-9,.]+) operations/s\)", block)
        runs.append({"ops": int(m.group(1)), "seconds": float(m.group(2)), "rate": float(m.group(3).replace(",", ""))})
        if not mix:
            for line in block.splitlines():
                mm = re.match(r"^(\S+) (\S+): (\d+)$", line.strip())
                if mm:
                    mix[f"{mm.group(1)} → {mm.group(2)}"] = int(mm.group(3))
    return runs, mix


def flaky():
    out = OrderedDict()
    for r in csv.DictReader(open(ROOT / "evidence/07_flaky/runs.csv", newline="")):
        d = out.setdefault(r["file"], Counter())
        d[r["outcome"]] += 1
    return out


# --------------------------------------------------------------------------- drawing
def pct(a, b):
    return 100 * a / b if b else 0


def hbars(rows, series, unit="%", vmax=100, ticks=(0, 25, 50, 75, 100), label_w=250, plot_w=380, end_w=120):
    """rows: [(label, [value per series], [hover text per series], [end label per series])]."""
    bar, gap, pad = 14, 2, 14
    group_h = len(series) * bar + (len(series) - 1) * gap
    h = 28 + len(rows) * (group_h + pad)
    x0 = label_w
    X = lambda v: x0 + plot_w * v / vmax
    parts = [f'<svg viewBox="0 0 {x0 + plot_w + end_w} {h}" role="img" class="chart">']
    for t in ticks:
        parts.append(f'<line x1="{X(t):.1f}" x2="{X(t):.1f}" y1="18" y2="{h - 4}" class="grid"/>'
                     f'<text x="{X(t):.1f}" y="12" class="tick" text-anchor="middle">{t}{unit if t == ticks[-1] else ""}</text>')
    y = 28
    for label, values, hovers, ends in rows:
        parts.append(f'<text x="{x0 - 10}" y="{y + group_h / 2 + 4:.1f}" class="lab" text-anchor="end">{esc(label)}</text>')
        for i, (v, hv, end) in enumerate(zip(values, hovers, ends)):
            by = y + i * (bar + gap)
            w = max(X(v) - x0, 0)
            r = min(4, w / 2)
            path = (f"M{x0},{by} H{x0 + w - r} Q{x0 + w},{by} {x0 + w},{by + r} V{by + bar - r} "
                    f"Q{x0 + w},{by + bar} {x0 + w - r},{by + bar} H{x0} Z") if w > 0 else ""
            parts.append(f'<g class="hit"><title>{esc(hv)}</title>'
                         f'<rect x="{x0}" y="{by - 1}" width="{plot_w + end_w - 10}" height="{bar + 2}" fill="transparent"/>'
                         + (f'<path d="{path}" fill="var(--s{i + 1})"/>' if path else "")
                         + f'<text x="{x0 + w + 6:.1f}" y="{by + bar - 3}" class="val">{esc(end)}</text></g>')
        y += group_h + pad
    parts.append(f'<line x1="{x0}" x2="{x0}" y1="18" y2="{h - 4}" class="axis"/></svg>')
    legend = "" if len(series) < 2 else '<div class="legend">' + "".join(
        f'<span><i style="background:var(--s{i + 1})"></i>{esc(s)}</span>' for i, s in enumerate(series)) + "</div>"
    return legend + "".join(parts)


def table(headers, rows, cls=""):
    th = "".join(f"<th>{esc(h)}</th>" for h in headers)
    trs = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f'<table class="{cls}"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table>'


def data_view(headers, rows):
    return f"<details><summary>Show data</summary>{table(headers, [[esc(str(c)) for c in r] for r in rows])}</details>"


def tile(label, value, note, status=None):
    badge = ""
    if status == "good":
        badge = '<span class="badge good">✓ pass</span>'
    elif status == "bad":
        badge = '<span class="badge bad">✗ fail</span>'
    return f'<div class="tile"><div class="tl">{esc(label)}</div><div class="tv">{esc(value)}</div><div class="tn">{esc(note)} {badge}</div></div>'


def status_cell(outcome, tests=""):
    if outcome == "killed":
        return f'<span class="st good" title="{esc(tests)}">✓ killed</span>'
    if outcome == "survived":
        return '<span class="st bad">✗ survived</span>'
    return f'<span class="st">{esc(outcome)}</span>'


# --------------------------------------------------------------------------- page
def build():
    now = run_suite()
    cov_rows = [
        ("C0 · original code, starter suite", coverage(ROOT / "evidence/01_baseline/baseline_coverage.xml")),
        ("C1 · corrected code, starter suite", coverage(ROOT / "evidence/03_coverage/C1_starter_corrected.xml")),
        ("C2 · corrected code, expanded suite", coverage(ROOT / "evidence/03_coverage/C2_expanded_corrected.xml")),
        (f"Now · final suite ({now['tests']} tests)", now["coverage"]),
    ]
    iso = isolation_counts()
    r1, ids1, grid1 = mutation("mutation/results_round1.csv", ["starter", "expanded"])
    r2, ids2, grid2 = mutation("mutation/results_round2.csv", ["starter", "expanded_r1", "expanded_r2"])
    mm1 = mutmut("evidence/04_mutation/mutmut_all_results.txt")
    mm2 = mutmut("evidence/04_mutation/mutmut_round2_all_results.txt")
    runs = json.loads((ROOT / "evidence/05_ci/ci_runs.json").read_text())
    loads, mix = load_runs()
    fl = flaky()

    c = now["coverage"]
    green = sum(r["conclusion"] == "success" for r in runs)
    final = r2["expanded_r2"]
    tiles = "".join([
        tile("Tests passing", f"{now['tests'] - now['failed']} / {now['tests']}", f"{now['time']:.1f} s full run",
             "good" if now["failed"] == 0 and now["exit"] == 0 else "bad"),
        tile("Statement coverage", f"{pct(c['lc'], c['lv']):.0f} %", f"{c['lc']} / {c['lv']} statements"),
        tile("Branch coverage", f"{pct(c['bc'], c['bv']):.0f} %", f"{c['bc']} / {c['bv']} branch outcomes"),
        tile("Hand-made mutants", f"{final['score']:.0f} %", f"{final['killed']} / {final['total']} killed"),
        tile("mutmut mutants", f"{pct(mm2['killed'], mm2['total']):.1f} %", f"{mm2['killed']} / {mm2['total']} killed"),
        tile("Defects fixed", f"{len(DEFECTS)} / {len(DEFECTS)}", f"{iso.get('none', 0)} failing tests on original code"),
        tile("CI runs", f"{len(runs)}", f"{green} green · {len(runs) - green} red"),
    ])

    # coverage chart
    cov_chart = hbars([(lab, [pct(v["lc"], v["lv"]), pct(v["bc"], v["bv"])],
                        [f"{lab}: statements {v['lc']}/{v['lv']}", f"{lab}: branches {v['bc']}/{v['bv']}"],
                        [f"{pct(v['lc'], v['lv']):.1f} %", f"{pct(v['bc'], v['bv']):.1f} %"]) for lab, v in cov_rows],
                      ["Statement coverage", "Branch coverage"])
    cov_data = data_view(["Measurement", "Statements", "Statement %", "Branch outcomes", "Branch %"],
                         [[lab, f"{v['lc']}/{v['lv']}", f"{pct(v['lc'], v['lv']):.1f}", f"{v['bc']}/{v['bv']}",
                           f"{pct(v['bc'], v['bv']):.1f}"] for lab, v in cov_rows])

    # mutation chart
    names = {"starter": "starter suite", "expanded": "expanded suite", "expanded_r1": "round-1 expanded suite",
             "expanded_r2": "final suite"}
    mrows = [(f"Round 1 · {names[s]}", d) for s, d in r1.items()] + [(f"Round 2 · {names[s]}", d) for s, d in r2.items()]
    mrows += [("mutmut · round 1", {"killed": mm1["killed"], "total": mm1["total"], "score": pct(mm1["killed"], mm1["total"])}),
              ("mutmut · round 2", {"killed": mm2["killed"], "total": mm2["total"], "score": pct(mm2["killed"], mm2["total"])})]
    mut_chart = hbars([(lab, [d["score"]], [f"{lab}: {d['killed']} of {d['total']} mutants killed"],
                        [f"{d['score']:.1f} %  ({d['killed']}/{d['total']})"]) for lab, d in mrows], ["Mutation score"])
    mut_data = data_view(["Experiment", "Killed", "Mutants", "Score %"],
                         [[lab, d["killed"], d["total"], f"{d['score']:.1f}"] for lab, d in mrows])
    grid_rows = []
    for mid in ids2:
        any_row = grid2[(mid, "starter")]
        change = f"<code>{esc(any_row['original'])}</code> → <code>{esc(any_row['mutant'])}</code>"
        cells = [status_cell(grid2[(mid, s)]["outcome"], grid2[(mid, s)]["killing_tests"].replace(";", "\n"))
                 for s in ("starter", "expanded_r1", "expanded_r2")]
        grid_rows.append([f"<b>{mid}</b>", f"{esc(any_row['file'].split('/')[-1])}:{any_row['line']}", change,
                          esc(any_row["operator"])] + cells)
    mut_grid = table(["Mutant", "Location", "Change", "Operator", "Starter", "Round-1 suite", "Final suite"], grid_rows, "grid")

    # defects and CI progression
    d_rows = []
    for did, title, req, issue, pr, variant_key in DEFECTS:
        removed = iso["none"] - iso[did]
        d_rows.append([f"<b>{did}</b>", esc(title), req, f"{removed}",
                       f'<a href="{REPO_URL}/issues/{issue}">#{issue}</a>', f'<a href="{REPO_URL}/pull/{pr}">#{pr}</a>',
                       '<span class="st good">✓ fixed</span>'])
    defect_table = table(["ID", "Defect", "Req.", "Tests that failed only because of it", "Issue", "PR", "Status"], d_rows)
    main_steps = OrderedDict()
    for r in runs:
        if r["branch"] == "main" and r["event"] == "push":
            m = re.match(r"(\d+) failed", r["jobs"][0]["summary"] or "")
            main_steps[f"#{r['run_number']}"] = (int(m.group(1)) if m else 0, r)
    prog = [(k, v) for k, v in main_steps.items()][:5]
    prog_chart = hbars([(f"Run {k} on main · {r['sha']}", [n], [f"Run {k}: {r['jobs'][0]['summary']}"],
                         [f"{n} failing"]) for k, (n, r) in prog], ["Failing tests"], unit="", vmax=10,
                       ticks=(0, 5, 10))

    # CI strip
    cells = []
    for i, r in enumerate(runs):
        ok = r["conclusion"] == "success"
        x = 4 + i * 26
        summ = "; ".join(f"{j['name']}: {j['summary']}" for j in r["jobs"])
        cells.append(f'<a href="{esc(r["url"])}"><g class="hit"><title>Run #{r["run_number"]} · {esc(r["branch"])} · '
                     f'{esc(r["event"])} · {esc(r["conclusion"])}\n{esc(summ)}\n{esc(r["title"])}</title>'
                     f'<rect x="{x}" y="4" width="22" height="22" rx="4" fill="var(--{"good" if ok else "bad"})"/>'
                     f'<text x="{x + 11}" y="20" text-anchor="middle" class="ico">{"✓" if ok else "✗"}</text>'
                     f'<text x="{x + 11}" y="42" text-anchor="middle" class="tick">{r["run_number"]}</text></g></a>')
    strip = f'<svg viewBox="0 0 {8 + len(runs) * 26} 50" class="chart strip" role="img">{"".join(cells)}</svg>'
    ci_data = data_view(["Run", "Branch", "Event", "Commit", "Result", "Jobs"],
                        [[r["run_number"], r["branch"], r["event"], r["sha"], r["conclusion"],
                          "; ".join(f"{j['name']}: {j['summary']}" for j in r["jobs"])] for r in runs])

    # requirements
    per_req = Counter(rid for ids in now["reqs"].values() for rid in ids)
    untraced = sum(1 for ids in now["reqs"].values() if not ids)
    vmax = max(per_req.values()) if per_req else 1
    step = 20 if vmax <= 100 else 50
    top = ((vmax // step) + 1) * step
    req_chart = hbars([(f"{rid} · {lab}", [per_req[rid]], [f"{rid}: {per_req[rid]} test cases"], [str(per_req[rid])])
                       for rid, lab in REQ_LABELS.items()], ["Test cases"], unit="", vmax=top,
                      ticks=tuple(range(0, top + 1, step)), label_w=170, plot_w=250, end_w=40)
    file_table = table(["Test file", "Test cases"], [[f"<code>{esc(f)}</code>", n] for f, n in sorted(now["per_file"].items())])

    # load and flaky
    load_table = table(["Run", "Operations", "Seconds", "Operations / s"],
                       [[i + 1, f"{l['ops']:,}", f"{l['seconds']:.3f}", f"{l['rate']:,.0f}"] for i, l in enumerate(loads)])
    mix_table = table(["Operation → outcome", "Count"], [[esc(k), f"{v:,}"] for k, v in mix.items()])
    fl_rows = []
    for f, cnt in fl.items():
        runs_n = sum(cnt.values())
        stable = cnt.get("fail", 0) == 0
        fl_rows.append([f"<code>{esc(f)}</code>", runs_n, cnt.get("pass", 0), cnt.get("fail", 0),
                        '<span class="st good">✓ stable</span>' if stable else '<span class="st bad">✗ flaky</span>'])
    flaky_table = table(["Demo file", "Runs", "Passed", "Failed", "Verdict"], fl_rows)

    built = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    sha = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    page = TEMPLATE.format(
        built=built, sha=esc(sha or "unknown"), repo=REPO_URL, tiles=tiles, cov_chart=cov_chart, cov_data=cov_data,
        mut_chart=mut_chart, mut_data=mut_data, mut_grid=mut_grid, defect_table=defect_table, prog_chart=prog_chart,
        strip=strip, ci_data=ci_data, req_chart=req_chart, untraced=untraced, file_table=file_table,
        load_table=load_table, mix_table=mix_table, flaky_table=flaky_table, tests=now["tests"],
        green=green, red=len(runs) - green, nruns=len(runs))
    out = ROOT / "dashboard" / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}: {now['tests']} tests, {now['failed']} failed, "
          f"statements {c['lc']}/{c['lv']}, branches {c['bc']}/{c['bv']}, {len(runs)} CI runs")


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bookstore testing project – results dashboard</title>
<style>
.viz-root {{
  color-scheme: light;
  --surface: #ffffff; --page: #f9f9f9; --ink: #191919; --ink2: #666666;
  --grid: #e7e7e7; --axis: #c2c2c2; --ring: rgba(11,11,11,0.10);
  --s1: #257de0; --s2: #f47230; --good: #0aac23; --bad: #dc3c3d; --goodtext: #006c10; --badtext: #b42324;
}}
@media (prefers-color-scheme: dark) {{
  :root:where(:not([data-theme="light"])) .viz-root {{
    color-scheme: dark;
    --surface: #191919; --page: #0b0b0b; --ink: #efefef; --ink2: #9c9c9c;
    --grid: #303030; --axis: #474747; --ring: rgba(255,255,255,0.10);
    --s1: #338ced; --s2: #e76624; --good: #0aac23; --bad: #dc3c3d; --goodtext: #53c556; --badtext: #f07b7c;
  }}
}}
:root[data-theme="dark"] .viz-root {{
  color-scheme: dark;
  --surface: #191919; --page: #0b0b0b; --ink: #efefef; --ink2: #9c9c9c;
  --grid: #303030; --axis: #474747; --ring: rgba(255,255,255,0.10);
  --s1: #338ced; --s2: #e76624; --good: #0aac23; --bad: #dc3c3d; --goodtext: #53c556; --badtext: #f07b7c;
}}
* {{ box-sizing: border-box; }}
body {{ margin: 0; }}
.viz-root {{ background: var(--page); color: var(--ink); font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; min-height: 100vh; padding: 28px 20px 48px; }}
main {{ max-width: 1080px; margin: 0 auto; }}
header h1 {{ font-size: 22px; margin: 0 0 4px; font-weight: 600; }}
header p {{ margin: 0; color: var(--ink2); }}
a {{ color: var(--s1); }}
.tiles {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin: 22px 0 8px; }}
.tile {{ background: var(--surface); border: 1px solid var(--ring); border-radius: 10px; padding: 12px 14px; }}
.tl {{ color: var(--ink2); font-size: 12.5px; }}
.tv {{ font-size: 24px; font-weight: 600; margin: 2px 0; }}
.tn {{ color: var(--ink2); font-size: 12px; }}
.badge {{ font-weight: 600; white-space: nowrap; }}
.badge.good, .st.good {{ color: var(--goodtext); }}
.badge.bad, .st.bad {{ color: var(--badtext); }}
.st {{ font-weight: 600; white-space: nowrap; }}
section {{ background: var(--surface); border: 1px solid var(--ring); border-radius: 12px; padding: 18px 20px; margin-top: 16px; }}
section h2 {{ font-size: 16px; margin: 0 0 2px; font-weight: 600; }}
section .sub {{ color: var(--ink2); margin: 0 0 12px; font-size: 13px; }}
.two {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
@media (max-width: 820px) {{ .two {{ grid-template-columns: 1fr; }} }}
.two > section {{ margin-top: 16px; }}
svg.chart {{ width: 100%; height: auto; display: block; overflow: visible; }}
svg.strip {{ max-width: 720px; }}
.grid {{ stroke: var(--grid); stroke-width: 1; }}
.axis {{ stroke: var(--axis); stroke-width: 1; }}
.tick {{ fill: var(--ink2); font-size: 11px; font-variant-numeric: tabular-nums; }}
.lab {{ fill: var(--ink); font-size: 12.5px; }}
.val {{ fill: var(--ink2); font-size: 12px; font-variant-numeric: tabular-nums; }}
.ico {{ fill: #ffffff; font-size: 13px; font-weight: 700; pointer-events: none; }}
g.hit:hover .val {{ fill: var(--ink); font-weight: 600; }}
g.hit:hover rect[rx] {{ opacity: .85; }}
.legend {{ display: flex; gap: 16px; color: var(--ink2); font-size: 12.5px; margin-bottom: 6px; }}
.legend i {{ display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }}
table {{ border-collapse: collapse; width: 100%; font-size: 13px; }}
th {{ text-align: left; color: var(--ink2); font-weight: 600; border-bottom: 1px solid var(--axis); padding: 6px 8px; }}
td {{ border-bottom: 1px solid var(--grid); padding: 6px 8px; vertical-align: top; font-variant-numeric: tabular-nums; }}
table.grid td {{ white-space: nowrap; }}
.scroll {{ overflow-x: auto; }}
code {{ font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; }}
details {{ margin-top: 10px; color: var(--ink2); font-size: 13px; }}
details summary {{ cursor: pointer; }}
details table {{ margin-top: 8px; color: var(--ink); }}
footer {{ color: var(--ink2); font-size: 12px; margin-top: 22px; }}
</style>
</head>
<body>
<div class="viz-root">
<main>
<header>
  <h1>Online Bookstore – test results dashboard</h1>
  <p>Software Testing Project · Şekip Yaman Arslan, Umut Şahin · built {built} from commit <code>{sha}</code> · <a href="{repo}">repository</a> (private)</p>
</header>

<div class="tiles">{tiles}</div>

<section>
  <h2>Coverage reached 100 % only with the expanded suite</h2>
  <p class="sub">Statement and branch coverage are computed separately from each coverage.xml. The fixes did not change the counts (C0 = C1).</p>
  {cov_chart}
  {cov_data}
</section>

<section>
  <h2>Mutation score shows what 100 % coverage does not</h2>
  <p class="sub">Score = killed / (killed + non-equivalent survived). The round-1 suite already had 100 % coverage but missed the two argument-forwarding mutants (M13, M14); targeted tests closed the gap.</p>
  {mut_chart}
  {mut_data}
  <div class="scroll" style="margin-top:14px">{mut_grid}</div>
  <p class="sub" style="margin-top:8px">Hover a “killed” cell to see the tests that killed the mutant.</p>
</section>

<section>
  <h2>Three defects found, each fixed in its own pull request</h2>
  <p class="sub">Failures per defect come from applying each fix alone to the original code (isolation check). CI on <code>main</code> confirms the drop.</p>
  {defect_table}
  <div style="margin-top:16px">{prog_chart}</div>
</section>

<section>
  <h2>CI history: {nruns} runs, {green} green, {red} red</h2>
  <p class="sub">Every push and pull request. Red runs are the original code (#1, #3), the fixes in progress (#4–#9) and the deliberately injected fault (#20). Hover for details; click to open the run.</p>
  {strip}
  {ci_data}
</section>

<div class="two">
<section>
  <h2>{tests} test cases traced to 8 requirements</h2>
  <p class="sub">Count of test cases carrying each requirement marker (a test can verify several). Untraced: {untraced} (the two original starter tests).</p>
  {req_chart}
  <details><summary>Test cases per file</summary>{file_table}</details>
</section>
<section>
  <h2>Load test: 10,000 operations stay consistent</h2>
  <p class="sub">Seeded operation sequence; invariants checked after every step. Timing is measured, not asserted.</p>
  {load_table}
  <details><summary>Operation mix</summary>{mix_table}</details>
</section>
</div>

<section>
  <h2>Flaky-test demonstration</h2>
  <p class="sub">Run outside the main suite. “Before” files fail in some runs; the repaired “after” files pass every run.</p>
  {flaky_table}
</section>

<footer>Generated by <code>python tools/build_dashboard.py</code>. Result figures are read from the repository's evidence files and a fresh test run.</footer>
</main>
</div>
</body>
</html>
"""

if __name__ == "__main__":
    build()
