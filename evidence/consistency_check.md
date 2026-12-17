# Report-week consistency check

## Method

Historical and current test collections were checked using an archived checkout at each revision. The current traceability matrix was regenerated in the temporary checkout and compared with the tracked matrix. Coverage counts came from XML and the current coverage rerun. The mutation scores were calculated from CSV outcomes, and the mutmut and flaky counts were tallied from their raw inventories. CI and load claims were checked against the stored job and operation records. The original mutation and flaky experiments were not rerun for this check.

| Document | Claim | Source file | Value in source | Status |
| --- | --- | --- | --- | --- |
| `docs/defect_reports.md`, `docs/coverage_analysis.md`, `docs/mutation_round1.md` | Original expanded suite has 117 tests | `evidence/02_defects/expanded_on_original_junit.xml`; collection at `8785568` | 10 failed and 107 passed on the original code; 117 collected at the corrected revision | OK |
| `docs/mutation_round2.md`, `docs/flaky_investigation.md`, `docs/ci_analysis.md` | Final suite has 129 tests | `evidence/03_coverage/C3_week3.txt`; `evidence/05_ci/ci_runs.json`; fresh collection | 129 collected and 129 passed | OK |
| `docs/traceability.md` | P1 has 29 cases | Collection via `tools/traceability.py` | 29 | OK |
| `docs/traceability.md` | P2 has 29 cases | Collection via `tools/traceability.py` | 29 | OK |
| `docs/traceability.md` | P3 has 23 cases | Collection via `tools/traceability.py` | 23 | OK |
| `docs/traceability.md` | P4 has 27 cases | Collection via `tools/traceability.py` | 27 | OK |
| `docs/traceability.md` | O1 has 24 cases | Collection via `tools/traceability.py` | 24 | OK |
| `docs/traceability.md` | O2 has 17 cases | Collection via `tools/traceability.py` | 17 | OK |
| `docs/traceability.md` | O3 has 12 cases | Collection via `tools/traceability.py` | 12 | OK |
| `docs/traceability.md` | O4 has 14 cases | Collection via `tools/traceability.py` | 14 | OK |
| `docs/traceability.md` | 2 unmarked starter cases | Collection via `tools/traceability.py` | 2; marked case counts overlap across requirements | OK |
| `docs/test_design.md` | Premium discount starts at 10,000 cents; free shipping starts at 15,000 cents | `tests/test_pricing_discount.py`, `tests/test_pricing_shipping.py` | Boundary cases cover 9,999/10,000/10,001 and 14,999/15,000/15,001 | OK |
| `docs/test_design.md` | 8 complete and 4 reduced rules per pricing table | `tests/test_pricing_discount.py`, `tests/test_pricing_shipping.py`; collection | DR1–DR8 and SR1–SR8; expected rates and fees match the complete tables and their reduced groups | OK |
| `docs/test_design.md`, `docs/defect_reports.md` | Exact stock is valid; T4 rejects cancellation of a shipped order and preserves inventory | `tests/test_orders_place.py`, `tests/test_orders_lifecycle.py`, `evidence/02_defects/isolation_check.txt` | The exact-stock cases pass after D2 and T4 passes after D3 | OK |
| `docs/coverage_analysis.md` | C0 statements 30/50 (60.0%); branches 11/26 (42.3%) | `evidence/01_baseline/baseline_coverage.xml` | 30/50 and 11/26; combined 41/76 | OK |
| `docs/coverage_analysis.md`, `docs/mutation_round1.md` | C1 statements 30/50 (60.0%); branches 11/26 (42.3%) | `evidence/03_coverage/C1_starter_corrected.xml` | 30/50 and 11/26; combined 41/76 | OK |
| `docs/coverage_analysis.md`, `docs/mutation_round1.md`, `docs/mutation_round2.md` | C2 statements 50/50; branches 26/26 | `evidence/03_coverage/C2_expanded_corrected.xml` | 100% for each measure; combined 76/76 | OK |
| `docs/coverage_analysis.md` | Pricing and order coverage by file | Baseline, C1 and C2 coverage XML | C0/C1 pricing 15/23 statements and 8/16 branches, orders 15/27 and 3/10; C2 pricing 23/23 and 16/16, orders 27/27 and 10/10 | OK |
| `docs/mutation_round2.md`, `docs/ci_analysis.md` | Final statement and branch coverage remain 100% | `evidence/03_coverage/C3_week3.txt`; fresh coverage XML | 50/50 statements and 26/26 branches | OK |
| `docs/coverage_analysis.md` | C0 executed the D1 and D2 conditions | `evidence/01_baseline/baseline_coverage.xml` | `pricing.py:4` and `orders.py:14` have hits | OK |
| `docs/defect_reports.md` | Original expanded suite yields 10 failed and 107 passed | `evidence/02_defects/expanded_on_original.txt`, `expanded_on_original_junit.xml` | 10 failed, 107 passed | OK |
| `docs/defect_reports.md`, `evidence/02_defects/ci_per_fix.md` | Isolated fixes remove 6, 3 and 1 failures | `evidence/02_defects/isolation_check.txt` | From 10 to 4 with D1 alone, 7 with D2 alone and 9 with D3 alone; removed test sets are disjoint | OK |
| `docs/defect_reports.md` | The D3 guard in the original code is on line 31 | `bookstore/orders.py` at `9191340` | The original guard is on line 30 | MISMATCH – corrected in `docs/defect_reports.md` (PR #12) |
| `docs/ci_analysis.md`, `evidence/02_defects/ci_per_fix.md` | The fix sequence is 10 → 4 → 1 → 0 failures | `evidence/05_ci/ci_runs.json` | Original runs #1/#3: 10; D1 PR #5: 4; D2 PR #8: 1; D3 PR #11: 0 | OK |
| `docs/ci_analysis.md` | The table assigns the full 10 → 4 → 1 → 0 sequence to runs #5–#12 | `evidence/05_ci/ci_runs.json` | Runs #5–#12 start at 4 failures. The 10-failure baseline comes from #1/#3 | MISMATCH – corrected in `docs/ci_analysis.md` (PR #12) |
| `docs/ci_analysis.md` | The fault demonstration is green, red, then green in runs #19–#21 | `evidence/05_ci/ci_runs.json`, `evidence/05_ci/run2_fault_injected.log` | 129 passed → 14 failed and 115 passed → 129 passed | OK |
| `docs/ci_analysis.md` | The exact failing tests in run #20 total 14 | `evidence/05_ci/run2_fault_injected.log` | 4 decision-table, 3 boundary, 3 total, 1 placement, 2 property and 1 load case | OK |
| `docs/ci_analysis.md` | Both matrix runs pass 129 tests on Python 3.11, 3.12 and 3.13 | `evidence/05_ci/ci_runs.json` | Runs #22 and #23 each have three green jobs with 129 passed each | OK |
| `docs/mutation_round1.md` | The manual round has 24 runs, starter 2/12 (16.7%), expanded 12/12 (100.0%) | `mutation/results_round1.csv`, `evidence/04_mutation/round1_console.txt` | 24 data rows; 2 and 12 killed; no invalid, equivalent or timed-out entries | OK |
| `docs/mutation_round1.md` | Starter survivors are M1–M5 and M7–M11; expanded suite kills all | `mutation/results_round1.csv` | The 10 starter survivors match; no expanded survivors | OK |
| `docs/mutation_round2.md` | Second catalogue scores 11.1%, 88.9% and 100.0% | `mutation/results_round2.csv` | 2/18, 16/18 and 18/18; no invalid, equivalent or timed-out entries | OK |
| `docs/mutation_round2.md` | M13 and M14 survive the first expanded suite and the targeted tests kill them in the final suite | `mutation/results_round2.csv` | Both targeted pairs match; the load test kills both and the state machine also kills M13 | OK |
| `docs/mutation_round1.md`, `docs/mutation_round2.md`, `evidence/04_mutation/mutmut_round2.md` | mutmut goes from 99/122 to 101/122, with 23 to 21 survivors | `evidence/04_mutation/mutmut_all_results.txt`, `mutmut_round2_all_results.txt` | 99 killed and 23 survived → 101 killed and 21 survived | OK |
| `docs/mutation_round2.md`, `evidence/04_mutation/mutmut_round2.md` | The two forwarding mutants are the only status changes | `evidence/04_mutation/mutmut_round2_all_results.txt`, `mutmut_all_results.txt`, `mutmut_round2_forwarding.txt` | Only `place__mutmut_25` and `place__mutmut_26` change from survived to killed | OK |
| `docs/property_and_load_tests.md` | Six properties use up to 200 examples; the state machine allows 50 steps per example | `tests/test_properties.py` | Five function properties plus one state machine; matching settings | OK |
| `docs/property_and_load_tests.md` | Load uses seed 2026, 10,000 operations, initial A=500/B=200/C=0 and a full check every 1,000 operations | `tests/test_load.py` | The seed, initial inventory, loop count and check interval match | OK |
| `docs/property_and_load_tests.md` | Each load run has the stated operation mix | `evidence/06_load/load_run.txt` | Place 4,960; ship 2,502; cancel 2,538; 892 successes, 6,194 ValueErrors and 2,914 KeyErrors in each run | OK |
| `docs/property_and_load_tests.md` | Loop times are 0.483 s, 0.483 s and 0.474 s | `evidence/06_load/load_run.txt` | All three loop times match; pytest wall times are separate | OK |
| `docs/flaky_investigation.md`, `evidence/07_flaky/runs.md` | Shared-state demo goes from 8/2 to 10/0 pass/fail | `evidence/07_flaky/runs.csv` | 8 pass / 2 fail → 10 pass / 0 fail | OK |
| `docs/flaky_investigation.md`, `evidence/07_flaky/runs.md` | Random-input demo goes from 9/1 to 10/0 pass/fail | `evidence/07_flaky/runs.csv` | 9 pass / 1 fail → 10 pass / 0 fail | OK |
| `docs/flaky_investigation.md` | Main suite passes 129 tests across 10 random orders | `evidence/07_flaky/main_suite_random_order.md` | 129 passed for each seed from 1 through 10 | OK |

## Mismatches for Şekip

- In `docs/defect_reports.md`, cite line 30 for the D3 guard in the original implementation. The report can avoid ambiguity by citing `Bookstore.cancel` and the original revision `9191340`.
- In `docs/ci_analysis.md`, include original run #1 or #3 when citing the full 10 → 4 → 1 → 0 sequence. If citing only the fix PRs, cite #5, #8 and #11 for 4 → 1 → 0.
