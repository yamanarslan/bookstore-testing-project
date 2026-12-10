# CI results along the correction sequence

Workflow: `.github/workflows/tests.yml` (unchanged starter workflow, Python 3.12, ubuntu-latest).
Each fix was made in its own branch and pull request; CI ran on the branch push and on the pull request.
The test summary line is copied from each job log.

| Step | Commit | CI run | Event | Result | Test summary |
|---|---|---|---|---|---|
| Original code + starter suite (`baseline-original`) | `eb887ca` | [#2](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/47937063261) | push | success | 2 passed |
| Original code + expanded suite | `9191340` | [#1](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/47937040439) | push | failure | 10 failed, 107 passed |
| Defect reports recorded | `71568fa` | [#3](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/48529579280) | push | failure | 10 failed, 107 passed |
| PR #4 – fix D1 (closes #1) | `025b192` | [#5](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/48529710997) | pull_request | failure | 4 failed, 113 passed |
| main after merging PR #4 | `1c15b71` | [#6](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/48529811209) | push | failure | 4 failed, 113 passed |
| PR #5 – fix D2 (closes #2) | `343052f` | [#8](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/48529845442) | pull_request | failure | 1 failed, 116 passed |
| main after merging PR #5 | `1898a69` | [#9](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/48529965845) | push | failure | 1 failed, 116 passed |
| PR #6 – fix D3 (closes #3) | `ec12864` | [#11](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/48529983619) | pull_request | success | 117 passed |
| main after merging PR #6 | `a9b5922` | [#12](https://github.com/yamanarslan/bookstore-testing-project/actions/runs/48530094972) | push | success | 117 passed |

The failure count falls 10 → 4 → 1 → 0, matching the 6/3/1 split found by the isolation
check (`isolation_check.txt`). Pull requests #4 and #5 were merged while CI was still red
because the remaining failures belonged to the other, not yet corrected defects; this was
checked against the expected counts before each merge.
