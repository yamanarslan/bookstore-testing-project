# Round 1 troubleshooting

The authenticated GitHub API returned HTTP 404 for the private repository. An authenticated Git remote read and a dry-run push of `mutation-experiment` returned HTTP 403 with “Write access to repository not granted.” The supplied RAR contained a Git checkout with `main` at `8785568`. Its working-tree differences disappeared when carriage returns were ignored, so the experiment cloned the committed revision locally. All local tests and report generation proceeded from that clone.

The branch bundle preserves the four local commits for transfer to an authorized checkout. GitHub publication, pull-request creation, and remote CI require repository access.

After mutmut ran, unqualified `python -m pytest -q` collected tests in both `tests/` and the generated `mutants/tests/`. Moving the generated `mutants/` directory out of the checkout resolved the duplicate module collection. The final unrestricted pytest run passed all 117 tests.
