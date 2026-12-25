# Git history of the submitted project

The repository is private and the submitted ZIP does not contain the `.git` directory, so the
commit history of `main` up to `619314b` is listed here (oldest first, times in UTC+03:00).

## Commit IDs

The history was rewritten once, on 20 December 2026. Commit IDs written down before that date
(in `docs/`, `evidence/` and the CI runs up to #41) are the ones in the column "ID before
rewrite". The rewrite replaced machine-specific paths in captured terminal and coverage outputs
and edited the draft report files under `report/`. Application code, tests, workflow, authors,
dates and commit order are the same in both versions.

| # | Current ID | ID before rewrite | Author | Date | Commit |
|---:|---|---|---|---|---|
| 1 | `eb887ca` | same | Şekip Yaman Arslan | 2026-12-07 17:36 | Initial commit: original starter code (baseline, unmodified) |
| 2 | `a33725b` | `a2382e6` | Şekip Yaman Arslan | 2026-12-07 17:36 | Record baseline results: starter suite on original code (2 passed, coverage) |
| 3 | `c099d80` | `11ca10c` | Şekip Yaman Arslan | 2026-12-07 17:36 | Phase A: test design - EP/BVA, discount/shipping decision tables, state-transition table |
| 4 | `36038fc` | `9191340` | Şekip Yaman Arslan | 2026-12-07 17:36 | Phase A: design-derived pytest suite with requirement markers and traceability matrix |
| 5 | `216b1f4` | `71568fa` | Şekip Yaman Arslan | 2026-12-10 13:52 | Phase B: record expanded-suite failures on original code and defect reports D1-D3 |
| 6 | `53620b7` | `025b192` | Şekip Yaman Arslan | 2026-12-10 13:53 | Fix D1: apply 15% premium discount at subtotal >= 10000 (Fixes #1) |
| 7 | `4ef4a6e` | `1c15b71` | Şekip Yaman Arslan | 2026-12-10 13:53 | Merge pull request #4: Fix D1 (premium threshold) |
| 8 | `57f5371` | `343052f` | Şekip Yaman Arslan | 2026-12-10 13:54 | Fix D2: allow ordering exactly the available stock (Fixes #2) |
| 9 | `1f9d5ad` | `1898a69` | Şekip Yaman Arslan | 2026-12-10 13:54 | Merge pull request #5: Fix D2 (exact stock) |
| 10 | `194800f` | `ec12864` | Şekip Yaman Arslan | 2026-12-10 13:54 | Fix D3: reject cancelling orders that are not PLACED (Fixes #3) |
| 11 | `60ba530` | `a9b5922` | Şekip Yaman Arslan | 2026-12-10 13:55 | Merge pull request #6: Fix D3 (shipped cancel) |
| 12 | `7747cdc` | `8785568` | Şekip Yaman Arslan | 2026-12-10 13:57 | Phase B: coverage before/after (C0, C1, C2) with statement and branch metrics |
| 13 | `0acc953` | `d062857` | Umut Şahin | 2026-12-10 18:20 | Phase B: add reproducible mutation runner and mutant catalogue (M1-M12) |
| 14 | `ad67eeb` | `93af751` | Umut Şahin | 2026-12-10 18:21 | Phase B: mutation round 1 results for starter and expanded suites |
| 15 | `6a343d0` | `e20baf5` | Umut Şahin | 2026-12-10 18:22 | Phase B: configure mutmut and record cross-check results |
| 16 | `bbaba20` | `310d0f6` | Umut Şahin | 2026-12-10 18:23 | Phase B: mutation round 1 analysis draft |
| 17 | `f7934af` | `bbaa679` | Şekip Yaman Arslan | 2026-12-10 19:20 | Merge pull request #7: Mutation experiment round 1 |
| 18 | `5373473` | `675cb0f` | Umut Şahin | 2026-12-15 15:25 | Week 3: restrict pytest collection to tests/ and register load marker |
| 19 | `e56fbf9` | `ada319c` | Umut Şahin | 2026-12-15 15:25 | Week 3: add targeted placement tests for coupon and express forwarding (mutmut gaps) |
| 20 | `f208a4b` | `a9d8366` | Umut Şahin | 2026-12-15 15:25 | Week 3: add hypothesis to requirements for property-based tests |
| 21 | `6328876` | `d6a8088` | Umut Şahin | 2026-12-15 15:26 | Week 3: add derandomized Hypothesis property and stateful tests (H1-H6) |
| 22 | `96a8fd0` | `4b8acd3` | Umut Şahin | 2026-12-15 15:27 | Week 3: add seeded 10,000-operation load and consistency test |
| 23 | `c7e0009` | `1a2eb45` | Umut Şahin | 2026-12-15 15:32 | Week 3: mutation round 2 (M1-M18, three suites) and mutmut re-run |
| 24 | `6bb42e6` | `db6adf4` | Umut Şahin | 2026-12-15 15:32 | Week 3: flaky-test demonstration (order dependence, uncontrolled randomness) with 10-run evidence |
| 25 | `c77ac69` | `69e0a70` | Umut Şahin | 2026-12-15 15:32 | Week 3: document round 2, property/load tests and flaky investigation; refresh traceability |
| 26 | `25bbce4` | `ee1108e` | Şekip Yaman Arslan | 2026-12-16 13:57 | Merge pull request #8: Week 3 tests, mutation round 2, flaky demo |
| 27 | `671eace` | `e65cdf0` | Şekip Yaman Arslan | 2026-12-16 14:04 | CI: test on Python 3.11-3.13, job summary, per-version artifacts |
| 28 | `f623136` | `bbb81ae` | Şekip Yaman Arslan | 2026-12-16 14:04 | README: setup, test and experiment commands, documentation index, CI badge |
| 29 | `ccf5a1f` | `0879a1b` | Şekip Yaman Arslan | 2026-12-16 14:06 | Phase C: CI analysis, three recorded runs (green, injected fault, restored) and matrix evidence |
| 30 | `10a9091` | `21090e3` | Şekip Yaman Arslan | 2026-12-16 14:07 | Merge pull request #9: CI matrix, job summary, artifacts, CI analysis |
| 31 | `36ecc22` | `d9e2a68` | Şekip Yaman Arslan | 2026-12-16 22:21 | Add results dashboard generated from evidence files and a fresh test run |
| 32 | `d993884` | `e188f3f` | Şekip Yaman Arslan | 2026-12-16 22:22 | Merge pull request #10: Results dashboard |
| 33 | `98c46f9` | `2d4e856` | Umut Şahin | 2026-12-17 22:55 | Report: cross-check figures in all documents against raw evidence |
| 34 | `1689083` | `98dd1e7` | Umut Şahin | 2026-12-17 22:55 | Report: conclusion draft answering the four questions from the brief |
| 35 | `9dfb4c1` | `9c756f5` | Umut Şahin | 2026-12-17 22:55 | Report: condensed summaries of mutation, property/load and flaky sections |
| 36 | `a9d7bc9` | `3ec8594` | Şekip Yaman Arslan | 2026-12-17 23:05 | Merge pull request #11: Report consistency check, conclusion draft, summaries |
| 37 | `033ec46` | `d87d5e7` | Şekip Yaman Arslan | 2026-12-17 23:05 | Docs: correct D3 line reference and CI run range found by the consistency check |
| 38 | `2c6071b` | `e9accb1` | Şekip Yaman Arslan | 2026-12-17 23:06 | Merge pull request #12: Fix two documentation references |
| 39 | `15cf057` | `a58dd4b` | Şekip Yaman Arslan | 2026-12-19 19:46 | Report: first complete draft of the English term-project report (DOCX and PDF) |
| 40 | `fec0ff0` | `38e6240` | Şekip Yaman Arslan | 2026-12-19 19:47 | Merge pull request #13: Report first draft |
| 41 | `4ee1aaa` | `90fcfee` | Şekip Yaman Arslan | 2026-12-19 23:31 | Report: add reproducible build (figures, two-pass TOC, decisions.json for team-only sections) |
| 42 | `a6d7669` | `29e452e` | Şekip Yaman Arslan | 2026-12-19 23:32 | Merge pull request #14: Report build tooling |
| 43 | `c2c5790` | – | Şekip Yaman Arslan | 2026-12-20 19:53 | Final: refresh CI history and dashboard, apply team decisions, rebuild report |
| 44 | `80b41ec` | – | Şekip Yaman Arslan | 2026-12-20 19:55 | Merge pull request #15 from yamanarslan/final-submission |
| 45 | `3163185` | – | Şekip Yaman Arslan | 2026-12-25 23:09 | Submission check: add commit history to the evidence, fix Figure 3 labels |
| 46 | `f4e2807` | – | Şekip Yaman Arslan | 2026-12-25 23:10 | Merge pull request #16: Submission check |
| 47 | `810d39a` | – | Şekip Yaman Arslan | 2026-12-26 00:03 | Include the original code and a script that reproduces the defects |
| 48 | `cd86f3a` | – | Şekip Yaman Arslan | 2026-12-26 00:04 | Merge pull request #17: Original code and defect reproduction |
| 49 | `cc0ab76` | – | Şekip Yaman Arslan | 2026-12-26 00:20 | Report: correct which tests killed M13 and M14 |
| 50 | `619314b` | – | Şekip Yaman Arslan | 2026-12-26 00:21 | Merge pull request #18: Correct M13/M14 statement |

Branch `ci-fault-demo` (kept unmerged; required CI runs #20 and #21):

| Current ID | ID before rewrite | Date | Commit |
|---|---|---|---|
| `db04b08` | `62e8391` | 2026-12-16 13:58 | TEMPORARY FAULT (CI demo): free-shipping threshold 15000 -> 16000 |
| `728f35d` | `d65d89c` | 2026-12-16 13:59 | Restore free-shipping threshold to 15000 (revert CI demo fault) |

## One commit per defect

### D1 (issue #1, PR #4) – commit `53620b7`

```diff
diff --git a/bookstore/pricing.py b/bookstore/pricing.py
index 350f3fe..4dc2037 100644
--- a/bookstore/pricing.py
+++ b/bookstore/pricing.py
@@ -4 +4 @@ def discount_rate(subtotal, premium, coupon):
-    if premium and subtotal > 10000:
+    if premium and subtotal >= 10000:
```

### D2 (issue #2, PR #5) – commit `57f5371`

```diff
diff --git a/bookstore/orders.py b/bookstore/orders.py
index e5048b5..81a58d6 100644
--- a/bookstore/orders.py
+++ b/bookstore/orders.py
@@ -14 +14 @@ class Bookstore:
-        if quantity >= self.stock[sku]:
+        if quantity > self.stock[sku]:
```

### D3 (issue #3, PR #6) – commit `194800f`

```diff
diff --git a/bookstore/orders.py b/bookstore/orders.py
index 81a58d6..1182a60 100644
--- a/bookstore/orders.py
+++ b/bookstore/orders.py
@@ -30 +30 @@ class Bookstore:
-        if order['status'] == 'CANCELLED':
+        if order['status'] != 'PLACED':
```
