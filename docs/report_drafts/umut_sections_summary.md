# Report section summaries

## Mutation testing, round 1

The first mutation experiment compared the two starter tests with the 117-case expanded suite on the corrected implementation. The manual catalogue contained 12 changes to pricing and order logic. It covered relational boundaries, boolean choices, constants, and arithmetic. Each change was applied separately in a temporary copy. The original code passed both suites before any mutant was assessed. A mutant was counted as killed when a test failed, and the runner recorded the failing test identifiers from JUnit output.

The starter suite killed 2 of 12 mutants (16.7%). It caught a reversed shipping condition and a stock update that added quantity on placement. The expanded suite killed all 12 (100.0%). Boundary tests caught changes at zero subtotal, the discount and shipping thresholds, exact available stock, and zero unit price. Decision-table and formula tests exposed other changes to rates, shipping fees, discount arithmetic, and rounding. The automated mutmut run killed 99 of 122 mutants (81.1%). Its survivor inventory revealed that the expanded suite missed two argument-forwarding faults during order placement.

[Detailed appendix](../mutation_round1.md)

| Suite | Killed | Survived | Equivalent | Invalid | Timeout | Mutation score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Starter | 2 | 10 | 0 | 0 | 0 | 16.7% |
| Expanded | 12 | 0 | 0 | 0 | 0 | 100.0% |

## Mutation testing, round 2

The second round added six manual mutants to the original catalogue. The runner applied each change in isolation and compared the starter suite, the 117-case expanded suite from the first round, and the final 129-case suite. On the same 18 mutants, the suites killed 2 (11.1%), 16 (88.9%), and 18 (100.0%), respectively. The older expanded suite covered every statement and branch while leaving M13 and M14 alive. Those changes replaced the coupon or express argument with a false value during placement. Its combined-flags test used a premium customer, for whom the two flags did not affect the total.

Targeted tests used non-premium orders and checked both the returned and stored totals. The coupon-only case exposed the lost discount. The express-only case exposed the lost shipping surcharge, and a combined-flags case exposed either omission. The same assertions killed the corresponding mutmut variants, increasing kills from 99 to 101 out of 122. The remaining 21 variants changed exception messages. The requirements specify only exception types, so the report retains those mutants as survivors.

[Detailed appendix](../mutation_round2.md)

| Suite | Killed | Survived | Equivalent | Invalid | Timeout | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Starter | 2 | 16 | 0 | 0 | 0 | 11.1% |
| Expanded R1 | 16 | 2 | 0 | 0 | 0 | 88.9% |
| Expanded R2 | 18 | 0 | 0 | 0 | 0 | 100.0% |

## Property and load tests

The property tests use a reference model derived from the pricing and order requirements. The model computes expected fees and totals and keeps its own stock and orders. Hypothesis checks discount, shipping, integer rounding, total bounds, and rejection of negative subtotals. A state machine drives placement, shipping, and cancellation sequences. It compares outcomes and state with the model, checks stock conservation and stored totals, and verifies that rejected operations leave state intact. Each property uses deterministic generation with a limit of 200 examples. The state machine allows up to 50 steps per example.

The load test generated 10,000 operations with a fixed seed and compared the implementation with the model throughout the run. Periodic checks recomputed the stock conservation relationship and verified stored totals. All three recorded runs produced the same operation counts, including expected rejections, with 892 successful operations. The operation loop took 0.483 s, 0.483 s, and 0.474 s. These times describe the recorded workload. The requirements define no speed target, so the assertions check the correctness of outcomes and state.

[Detailed appendix](../property_and_load_tests.md)

| Operation | Success | ValueError | KeyError | Total |
| --- | ---: | ---: | ---: | ---: |
| Place | 446 | 4,514 | 0 | 4,960 |
| Ship | 243 | 843 | 1,416 | 2,502 |
| Cancel | 203 | 837 | 1,498 | 2,538 |
| Total | 892 | 6,194 | 2,914 | 10,000 |

## Flaky-test investigation

The investigation demonstrated two sources of intermittent failures in separate pytest runs. The first example shared a store across tests. If the writer ordered the last 10 units first, the reader saw depleted stock when it expected the original inventory. Running the tests separately concealed the interference. A function-scoped fixture gave each test a fresh store and removed the dependency on execution order. The recorded result changed from eight passes and two failures to ten passes and no failures.

The second example chose an order quantity from 1 to 12 without a fixed seed even though available stock was 10. A draw above stock caused the valid-order check to fail. The repair used a locally seeded generator within the valid range and added explicit tests for the minimum, exact stock and first invalid quantity. The recorded result changed from nine passes and one failure to ten passes and no failures. The demonstrations run outside the main test discovery path. Separately, ten random-order runs of the main suite each passed all 129 tests.

[Detailed appendix](../flaky_investigation.md)

| Cause | Before, pass/fail | After, pass/fail | Repair |
| --- | ---: | ---: | --- |
| Shared store between tests | 8/2 | 10/0 | Function-scoped fixture returns a fresh store. |
| Uncontrolled choice of quantity | 9/1 | 10/0 | Local seeded generator and explicit quantity boundary tests. |
