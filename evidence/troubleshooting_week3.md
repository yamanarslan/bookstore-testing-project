# Week 3 troubleshooting

- Ubuntu on WSL initially reported that `ensurepip` was unavailable for its
  system Python 3.14. An isolated Python 3.12 environment created with `uv`
  supplied the test and mutation tools without changing the system Python.
- The initial mutation scratch files in WSL's `/tmp` were unavailable between
  invocations. The experiments were rerun in a temporary folder under the WSL
  home directory, with the reports copied to this checkout after each run.
