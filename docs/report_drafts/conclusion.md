# Conclusion

## Which tests were most effective?

Boundary value analysis exposed the premium discount defect D1 at exactly 10,000 cents and the stock defect D2 when the requested quantity equalled the available stock. The first case showed that the premium discount was too low at the threshold. The second showed that a valid order could be rejected. State-transition row T4 exposed D3 by attempting to cancel a shipped order and checking that the operation was rejected without restoring stock. The original expanded run recorded 10 failures, split across the three defects as 6, 3, and 1. <!-- src: docs/defect_reports.md; evidence/02_defects/isolation_check.txt -->

Mutation testing showed which checks caught changes the starter suite missed. The starter tests killed M6 and M12. The final suite also killed M1–M5 and M7–M11 with zero-input, boundary, decision-table, total and rounding checks, and M15–M18 with cancellation, shipping-transition, discount-boundary and premium-shipping checks. For M13 and M14, `test_place_forwards_coupon` and `test_place_forwards_express` checked both the returned and stored total for non-premium orders. They also killed the corresponding mutmut forwarding mutants. The combined-flags test caught both omissions. <!-- src: mutation/results_round2.csv; evidence/04_mutation/mutmut_round2_forwarding.txt -->

Run #20 recorded 14 failures when the free-shipping threshold moved from 15,000 to 16,000 cents. Across four approaches, the failures included decision-table cases, boundary and equivalence-partition cases (including a targeted placement check), Hypothesis properties, and the seeded load test. These checks observed the same rule through shipping fees, order totals, placement and longer operation sequences. <!-- src: docs/ci_analysis.md; evidence/05_ci/ci_runs.json; evidence/05_ci/run2_fault_injected.log -->

## Did high coverage guarantee defect detection?

The starter suite executed the faulty conditions for D1 and D2 and still passed. It exercised those lines without testing the exact thresholds. The missing shipped-order guard behind D3 also illustrates a limit of structural measurement. Coverage reports execution of code that exists, so a requirement-derived transition test was needed to expose the absent check. <!-- src: docs/coverage_analysis.md; evidence/01_baseline/baseline_coverage.xml; docs/defect_reports.md -->

The first expanded suite reached 100% statement coverage (50/50) and 100% branch coverage (26/26), yet it killed only 16 of the 18 manual mutants in the second-round catalogue (88.9%). M13 and M14 survived because its combined-flags placement case used a premium order. The coupon and express settings had no effect on that order's expected total, even though the forwarding line ran. The targeted cases raised the score to 18/18 on the same catalogue. <!-- src: evidence/03_coverage/C2_expanded_corrected.xml; mutation/results_round2.csv; docs/mutation_round2.md -->

## How did CI support regression testing?

CI gave the team a repeatable check at each fix. The failure count fell from 10 to 4, then 1, then 0 across the original run and the fix sequence. The recorded later pull requests were green. The deliberately injected regression was detected in a single push on the demonstration branch, and the restored run passed. The final recorded version matrix passed all 129 tests on Python 3.11, 3.12 and 3.13. CI kept per-version test and coverage artifacts so the team could inspect failures and compare environments. <!-- src: evidence/02_defects/ci_per_fix.md; evidence/05_ci/ci_runs.json; docs/ci_analysis.md -->

## What limitations remain?

The manual catalogue used 12 initial and 6 additional hand-selected changes, and mutmut was the only automated mutation tool. Its remaining 21 survivors changed exception messages, which the requirements do not prescribe. Hypothesis used bounded input ranges and `max_examples=200`. The load timings describe the measured workload because the requirements specify no performance threshold. Input types outside the stated contract were excluded. The flaky demonstrations cover shared state and uncontrolled random input. Experiments used one local machine and GitHub runners. Links to the private repository and its CI artifacts require access. <!-- src: mutation/results_round1.csv; mutation/results_round2.csv; evidence/04_mutation/mutmut_round2_all_results.txt; tests/test_properties.py; docs/property_and_load_tests.md; docs/test_design.md; docs/flaky_investigation.md; evidence/01_baseline/environment.txt; docs/ci_analysis.md -->

The strongest evidence came from checks that paired a specific requirement with an observable result. Coverage located exercised code, mutation testing exposed weak assertions, and CI repeated the checks as the project changed.
