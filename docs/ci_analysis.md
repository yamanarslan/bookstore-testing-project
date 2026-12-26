# Phase C – Continuous integration

## 1. Inspection of the supplied workflow

`.github/workflows/tests.yml` as supplied with the starter (unchanged until PR #9):

```yaml
name: Bookstore tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: python -m pip install -r requirements.txt
      - run: python -m pytest -v --cov=bookstore --cov-branch --cov-report=term-missing --cov-report=xml
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: coverage
          path: coverage.xml
```

| Aspect | Supplied workflow | Observed in the run logs |
|---|---|---|
| Trigger | every `push` (any branch) and every `pull_request` | each fix branch produced two runs: `push` and `pull_request` (`evidence/02_defects/ci_per_fix.md`) |
| Runner | `ubuntu-latest`, one job `test` | resolved to image `ubuntu-26.04`, version 20261129.15.1 |
| Python | `actions/setup-python@v5`, 3.12 | CPython 3.12.16 |
| Installation | `pip install -r requirements.txt` | pytest 8.4.2, pytest-cov 7.1.0, coverage 7.18.0, hypothesis 6.177.0 |
| Tests | `pytest -v` over the default collection (`testpaths = ["tests"]` since PR #8) | 129 tests |
| Coverage | `--cov=bookstore --cov-branch`, terminal report with missing lines + `coverage.xml` | 100 % statements, 100 % branches on the corrected code |
| Artifact | `coverage.xml` uploaded as `coverage`; `if: always()` so it is uploaded even when tests fail | uploaded in run #20 (failed) as well as in green runs |
| Failure signal | pytest exit code 1 fails the step and the job | run #20: "Process completed with exit code 1" |

Limitations noticed: a single Python version; only `coverage.xml` is kept (no JUnit report,
no HTML report); results are visible only in the raw log; and GitHub flagged the three
actions as Node.js 20 actions that are being forced onto Node.js 24. These are addressed in
PR #9 (section 4), **after** the three required runs below.

## 2. Three recorded runs (supplied workflow, unchanged)

| # | Purpose | Branch / commit | CI run | Result | Test summary | Evidence |
|---|---|---|---|---|---|---|
| 1 | Corrected application and full suite | `main` / `ee1108e` | [#19](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/49780465283) | success | 129 passed | `evidence/05_ci/run1_green_main.log` |
| 2 | Temporary fault injected | `ci-fault-demo` / `62e8391` | [#20](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/49780617275) | **failure** | 14 failed, 115 passed | `evidence/05_ci/run2_fault_injected.log`, `screenshot_run20_fault_failure.jpg` |
| 3 | Fault reverted | `ci-fault-demo` / `d65d89c` | [#21](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/49780825142) | success | 129 passed | `evidence/05_ci/run3_restored.log` |

Screenshot of all three in the run list: `evidence/05_ci/screenshot_runs_19_20_21.jpg`.

### The injected fault

A boundary fault on requirement P3 ("shipping is free for subtotals of **at least** 15,000"),
committed on a separate branch so `main` stayed green:

```diff
-    if subtotal >= 15000:
+    if subtotal >= 16000:
```

`d65d89c` is a `git revert` of the fault; its tree is identical to `main` (`ee1108e`).
The branch is kept, unmerged, as evidence.

### Tests that detected it (run #20)

| Detecting test(s) | Count | Design origin |
|---|---|---|
| `test_shipping_complete_decision_table[SR1–SR4]` | 4 | shipping decision table, rules with C1 = T |
| `test_free_shipping_threshold_boundaries[15000-0]`, `[15001-0]` | 2 | boundary value analysis (on point, above) |
| `test_premium_express_uses_premium_rate_or_free[15000]` | 1 | boundary value |
| `test_total_formula[15000-…]` (2), `test_shipping_based_on_original_subtotal[15000-…]` (1) | 3 | order-total partitions at the threshold |
| `test_place_uses_original_subtotal_for_free_shipping` | 1 | round-2 targeted placement test |
| `test_shipping_fee_matches_requirements`, `test_order_total_matches_integer_formula` | 2 | Hypothesis properties H2, H3 |
| `test_seeded_10000_operation_consistency` | 1 | load and consistency test |
| **Total** | **14** | |

Tests at 14,999 and below and above 16,000 still passed, as expected: only subtotals in
[15,000, 15,999] change behaviour, so only tests with a value in that range could catch it.
The fault was caught by decision-table, boundary value, order-total, property-based and load
tests; the starter suite alone (one shipping
test at 5,000) would not have detected it.

## 3. How CI supported regression testing

| Moment | Run(s) | What CI showed |
|---|---|---|
| Original code, starter suite | #2 | green: the starter tests did not reveal any defect |
| Original code, expanded suite | #1, #3 | 10 failed: the defects were visible on every push |
| Fix PRs D1 → D2 → D3 | #1, #3 (original), then #5–#12 | failures fell 10 → 4 → 1 → 0: 10 on the original code (#1, #3), 4 after D1 (#5), 1 after D2 (#8), 0 after D3 (#11); each PR checked before merge |
| Coverage, mutation and week-3 PRs | #13–#19 | 117 → 129 tests stayed green: new tests and tooling did not break anything |
| Injected regression | #20 | caught within one push (21 s run) and pointed at the failing requirement |
| Python matrix | #22, #23 | the same suite passes on 3.11, 3.12 and 3.13 |

## 4. Improvements after the required runs (PR #9)

| Change | Reason |
|---|---|
| Matrix `python-version: ['3.11', '3.12', '3.13']`, `fail-fast: false` | show the suite is not tied to one interpreter; every version reports even if one fails |
| `actions/checkout@v5`, `actions/setup-python@v6` (with pip cache), `actions/upload-artifact@v6` | run #19–#21 logs carried GitHub's Node.js 20 deprecation warning; these releases run on Node.js 24 and the warning is gone in run #22 |
| `--junitxml=junit.xml --cov-report=html` and both uploaded with `coverage.xml` | keep machine-readable test results and a browsable coverage report per run |
| Artifact name `test-results-python-<version>` | parallel matrix jobs cannot upload artifacts with the same name in `upload-artifact` v4 and later |
| `tools/ci_summary.py` → `$GITHUB_STEP_SUMMARY` | test counts, failing tests and statement/branch coverage (separately) on the run page |

Result: run [#22](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/49781726657)
(push) and [#23](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/49781737201)
(pull request): `test (3.11)`, `test (3.12)`, `test (3.13)` all green, 129 passed each, three
artifacts. Screenshot: `evidence/05_ci/screenshot_run22_python_matrix.jpg`.

## 5. Limitations

* GitHub keeps run logs and artifacts only for a limited time. The logs of the three required
  runs and the run history are therefore stored in `evidence/05_ci/`.
* CI checks the same deterministic suite on every push; it does not run the mutation
  experiment or mutmut (too slow per push and not required to pass).
* No branch protection rule was configured, so a red run did not block merging; PRs #4 and #5
  were merged red on purpose (remaining failures belonged to the other defects) after checking
  the expected failure counts, and every other PR was merged only after a green run.
* Runs #48 and #49 are red because the intermediate branches `fix/d2-exact-stock` and
  `fix/d1-premium-threshold` were pushed again on 20 December after the history rewrite
  (`evidence/git_history.md`). They repeat the expected 1 and 4 failures.
