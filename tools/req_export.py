"""Pytest plugin: write {test node id: [requirement ids]} as JSON.

Used by tools/build_dashboard.py:
    REQ_EXPORT=<path> python -m pytest -p tools.req_export ...
"""
import json
import os
from pathlib import Path


def pytest_collection_finish(session):
    path = os.environ.get("REQ_EXPORT")
    if not path:
        return
    data = {}
    for item in session.items:
        ids = []
        for mark in item.iter_markers(name="req"):
            ids.extend(mark.args)
        data[item.nodeid] = sorted(set(ids))
    Path(path).write_text(json.dumps(data, indent=1), encoding="utf-8")
