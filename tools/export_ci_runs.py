"""Export the GitHub Actions run history to evidence/05_ci/ci_runs.json.

Needs the GitHub CLI (`gh`) authenticated for this repository:
    python tools/export_ci_runs.py
The JSON is committed so the dashboard can be rebuilt offline.
"""
import json
import re
import subprocess
from pathlib import Path

REPO = "repos/yamanarslan/bookstore-testing-project"
SUMMARY = re.compile(r"=+ (.*(?:passed|failed).*?) =+\s*$")


def gh(path, raw=False):
    out = subprocess.run(["gh", "api", path], capture_output=True, text=True, check=True).stdout
    return out if raw else json.loads(out)


def job_summary(job_id):
    try:
        log = gh(f"{REPO}/actions/jobs/{job_id}/logs", raw=True)
    except subprocess.CalledProcessError:
        return None
    hits = [SUMMARY.search(line) for line in log.splitlines()]
    hits = [h.group(1) for h in hits if h]
    return re.sub(r" in [0-9.]+s.*$", "", hits[-1]) if hits else None


def main():
    runs = gh(f"{REPO}/actions/runs?per_page=100")["workflow_runs"]
    result = []
    for r in sorted(runs, key=lambda r: r["run_number"]):
        jobs = gh(f"{REPO}/actions/runs/{r['id']}/jobs")["jobs"]
        result.append({
            "run_number": r["run_number"],
            "branch": r["head_branch"],
            "event": r["event"],
            "sha": r["head_sha"][:7],
            "title": r["display_title"],
            "conclusion": r["conclusion"],
            "created_at": r["created_at"],
            "url": r["html_url"],
            "jobs": [{"name": j["name"], "conclusion": j["conclusion"], "summary": job_summary(j["id"])}
                     for j in sorted(jobs, key=lambda j: j["name"])],
        })
    out = Path("evidence/05_ci/ci_runs.json")
    out.write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(result)} runs written to {out}")


if __name__ == "__main__":
    main()
