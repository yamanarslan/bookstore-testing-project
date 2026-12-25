# Phase B – Defect reports

The expanded suite (117 tests) was run against the **original, unmodified** implementation
(commit `9191340`, code identical to `baseline-original`) before any correction:

```
python -m pytest -v
=> 10 failed, 107 passed
```

Full output: `evidence/02_defects/expanded_on_original.txt` (JUnit XML alongside).
To repeat this run and the isolation check below, use `python baseline/run_baseline.py`; the
original code is included in `baseline/bookstore/`.
CI confirmation: GitHub Actions run #1 on `main` (commit `9191340`) failed; run #2 on
`baseline-original` (starter suite only) passed.

To confirm that each failure has exactly one cause, each correction was applied **alone**
to a scratch copy and the suite re-run (`evidence/02_defects/isolation_check.txt`):

| Correction applied alone | Failures remaining | Failures removed |
|---|---|---|
| none (original) | 10 | – |
| D1 only | 4 | 6 |
| D2 only | 7 | 3 |
| D3 only | 9 | 1 |

6 + 3 + 1 = 10, so every recorded failure is explained by exactly one of three defects.

---

## D1 – Premium 15 % discount not applied at exactly 10,000 cents

| Field | Value |
|---|---|
| Requirement | P2 – "Premium customers receive 15 % discount for subtotals of **at least** 10,000 cents, otherwise 10 %." |
| Location | `bookstore/pricing.py`, `discount_rate`, line 4: `if premium and subtotal > 10000:` |
| Reproducing tests | `test_discount_complete_decision_table[DR1]`, `[DR2]`, `test_premium_discount_threshold_boundaries[10000-15]`, `test_premium_and_coupon_do_not_stack[10000-15]`, `test_total_formula[10000-True-False-False-9000]`, `test_place_stores_total_calculated_with_flags` (6) |
| Input | `discount_rate(10000, premium=True, coupon=False)` |
| Expected | `15`; `order_total(10000, True, False, False) == 9000` |
| Actual | `10`; `order_total(...) == 9500` (customer overcharged 500 cents) |
| Technique that found it | Boundary value analysis on the 10,000 threshold (on-point value) |
| Proposed correction | Change the relational operator: `subtotal >= 10000` |

## D2 – Ordering exactly the available stock is rejected

| Field | Value |
|---|---|
| Requirement | O1 – "Ordering exactly the available stock is permitted." |
| Location | `bookstore/orders.py`, `place`, line 14: `if quantity >= self.stock[sku]:` |
| Reproducing tests | `test_place_quantity_within_stock[10-0]`, `test_place_exactly_last_unit`, `test_cancelled_stock_can_be_ordered_again` (3) |
| Input | `Bookstore({'A': 10}).place('O1', 'A', 10, 100)` |
| Expected | Order accepted, status `PLACED`, `stock['A'] == 0` |
| Actual | `ValueError('insufficient stock')`; stock and orders unchanged |
| Technique that found it | Boundary value analysis on quantity vs. stock (quantity == stock) |
| Proposed correction | `if quantity > self.stock[sku]:` |

## D3 – A SHIPPED order can be cancelled and its stock restored

| Field | Value |
|---|---|
| Requirement | O3/O4 – "Only PLACED orders can be shipped or cancelled … SHIPPED and CANCELLED are terminal states. Invalid transitions raise ValueError and must not change state or inventory." |
| Location | `bookstore/orders.py`, `cancel`, line 30 (original revision `9191340`): `if order['status'] == 'CANCELLED':` (only one terminal state is checked) |
| Reproducing test | `test_T4_shipped_cancel_rejected` (state-transition table row T4) (1) |
| Input | place `O1` (3 × A, stock 10 → 7), `ship('O1')`, then `cancel('O1')` |
| Expected | `ValueError`; status stays `SHIPPED`; `stock['A'] == 7` |
| Actual | No exception; status becomes `CANCELLED`; `stock['A'] == 10` (3 units restored that were already shipped) |
| Technique that found it | State-transition testing (invalid transition SHIPPED --cancel-->) |
| Proposed correction | Guard on the only valid source state: `if order['status'] != 'PLACED':` |

---

## Correction workflow

Each defect is tracked by a GitHub issue and corrected in its own branch, commit and pull
request (`Fixes #n`), merged in the order D1 → D2 → D3. The CI result of every pull request
is recorded in `evidence/02_defects/ci_per_fix.md`. No requirement, starter test or assertion
was changed to make a test pass.
