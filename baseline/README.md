# Original starter code

`bookstore/` is the application as supplied by the instructor, before any correction. It is
identical to the first commit (`eb887ca`) and to the branch `baseline-original`, and it is
included here so that the defects can be reproduced without access to the private repository.
It still contains the three defects. The corrected application is `../bookstore/`.

From the project root:

    python baseline/run_baseline.py

Expected result (recorded in `evidence/02_defects/`):

| Code | Suite | Failed | Passed |
|---|---|---:|---:|
| original | starter (2) | 0 | 2 |
| original | expanded (117) | 10 | 107 |
| original + D1 corrected | expanded (117) | 4 | 113 |
| original + D2 corrected | expanded (117) | 7 | 110 |
| original + D3 corrected | expanded (117) | 9 | 108 |

`python -m pytest` in the project root does not use this folder.
