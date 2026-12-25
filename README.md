# Online Bookstore testing project

![Bookstore tests](https://github.com/yamanarslan/bookstore-testing-project/actions/workflows/tests.yml/badge.svg)

Software Testing Project – test engineering of the supplied Online Bookstore application
(Şekip Yaman Arslan, Umut Şahin). The requirements in the project brief (§4) are the test
oracle; the implementation is not the specification. The badge is visible only to people
with access to this private repository.

The original, unmodified starter code is preserved in the first commit (`eb887ca`) and on the
`baseline-original` branch.

## Setup

Python 3.12 (CI also runs 3.11 and 3.13). From this directory:

    python -m pip install -r requirements.txt

## Running the tests

    python -m pytest -v                         # full suite (129 tests)
    python -m pytest -v tests/test_starter.py   # original starter suite only
    python -m pytest -q -m "not load"           # without the 10,000-operation load test
    python -m pytest -m load -s -q              # load test only, prints operations per second

Coverage (statement and branch; one line):

    python -m pytest --cov=bookstore --cov-branch --cov-report=term-missing --cov-report=xml

Requirement traceability matrix (regenerates `docs/traceability.md`):

    python -m pytest --collect-only -q -p tools.traceability

## Experiments

| Experiment | Command | Results |
|---|---|---|
| Mutation, round 1 (M1–M12, 2 suites) | `python mutation/run_mutants.py --round 1` | `mutation/results_round1.*`, `docs/mutation_round1.md` |
| Mutation, round 2 (M1–M18, 3 suites) | `python mutation/run_mutants.py --round 2` | `mutation/results_round2.*`, `docs/mutation_round2.md` |
| mutmut cross-check | `pip install mutmut && mutmut run && mutmut results` (Linux/macOS/WSL) | `evidence/04_mutation/` |
| Results dashboard | `python tools/build_dashboard.py` (CI history: `python tools/export_ci_runs.py`, needs `gh`) | `dashboard/index.html` |
| Flaky-test demonstration | `pip install -r flaky_demo/requirements-demo.txt && python flaky_demo/run_flaky_demo.py` | `evidence/07_flaky/`, `docs/flaky_investigation.md` |

The flaky demo is deliberately outside `tests/`; `pytest` only collects `tests/` (`pyproject.toml`).

## Documentation

| File | Content |
|---|---|
| `docs/test_design.md` | Equivalence partitions, boundary values, decision tables, state-transition table |
| `docs/traceability.md` | Requirement → test matrix |
| `docs/defect_reports.md` | Defects D1–D3 (issues #1–#3, fixed in PRs #4–#6) |
| `docs/coverage_analysis.md` | Statement and branch coverage before and after |
| `docs/mutation_round1.md`, `docs/mutation_round2.md` | Mutation experiment |
| `docs/property_and_load_tests.md` | Hypothesis property/stateful tests and the load test |
| `docs/flaky_investigation.md` | Flaky-test causes and repairs |
| `docs/ci_analysis.md` | CI workflow inspection and the three recorded runs |
| `evidence/git_history.md` | Commit history, the fix commit of each defect, and the mapping of commit IDs cited in the documents |

## Continuous integration

`.github/workflows/tests.yml` runs on every push and pull request: Python 3.11, 3.12 and
3.13 on `ubuntu-latest`, full suite with coverage, a job summary (`tools/ci_summary.py`)
and the JUnit XML, `coverage.xml` and HTML coverage report uploaded as artifacts per version.
