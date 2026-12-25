"""Reproduce the defect-detection results on the original starter code.

Run from the project root (needs only requirements.txt):
    python baseline/run_baseline.py

Copies tests/ and the original code (baseline/bookstore/) to a temporary
directory and runs
  1. the two starter tests,
  2. the 117-case expanded suite of Phase A,
  3. the isolation check: the expanded suite with one correction applied alone.
The failing tests of step 2 are compared with the recorded run in
evidence/02_defects/expanded_on_original_junit.xml. The project files are not
changed.
"""
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RECORDED = ROOT / "evidence/02_defects/expanded_on_original_junit.xml"
STARTER = ["tests/test_starter.py"]
EXPANDED = STARTER + [f"tests/{name}.py" for name in (
    "test_pricing_discount", "test_pricing_shipping", "test_pricing_total",
    "test_orders_place", "test_orders_lifecycle")]
CORRECTIONS = {
    "D1": ("pricing.py", "if premium and subtotal > 10000:", "if premium and subtotal >= 10000:"),
    "D2": ("orders.py", "if quantity >= self.stock[sku]:", "if quantity > self.stock[sku]:"),
    "D3": ("orders.py", "if order['status'] == 'CANCELLED':", "if order['status'] != 'PLACED':"),
}


def failures(junit):
    """Return (number of tests, set of failing test names) of a JUnit XML file."""
    cases = list(ET.parse(junit).getroot().iter("testcase"))
    failed = {f"{c.get('classname')}::{c.get('name')}" for c in cases
              if c.find("failure") is not None or c.find("error") is not None}
    return len(cases), failed


def run(suite, correction=None):
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        skip = shutil.ignore_patterns("__pycache__")
        shutil.copytree(ROOT / "tests", work / "tests", ignore=skip)
        shutil.copytree(ROOT / "baseline/bookstore", work / "bookstore", ignore=skip)
        shutil.copy(ROOT / "pyproject.toml", work)
        if correction:
            name, original, corrected = CORRECTIONS[correction]
            path = work / "bookstore" / name
            source = path.read_text(encoding="utf-8")
            if source.count(original) != 1:
                sys.exit(f"{correction}: expected exactly one occurrence of {original!r}")
            path.write_text(source.replace(original, corrected), encoding="utf-8")
        proc = subprocess.run(
            [sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider",
             "--junitxml=junit.xml", *suite], cwd=work, capture_output=True, text=True)
        if proc.returncode not in (0, 1):
            sys.exit(proc.stdout + proc.stderr)
        return failures(work / "junit.xml")


def main():
    total, failed = run(STARTER)
    print(f"Original code, starter suite:  {len(failed)} failed, {total - len(failed)} passed")
    total, original = run(EXPANDED)
    print(f"Original code, expanded suite: {len(original)} failed, {total - len(original)} passed")
    for name in sorted(original):
        print(f"  FAILED {name}")
    same = failures(RECORDED) == (total, original)
    print(f"Same failing tests as the recorded run: {'yes' if same else 'NO'}")
    print("\nIsolation check (expanded suite, one correction applied alone):")
    for defect in CORRECTIONS:
        _, remaining = run(EXPANDED, defect)
        print(f"  {defect} corrected: {len(remaining)} failures remain, {len(original - remaining)} removed")
    return 0 if same else 1


if __name__ == "__main__":
    sys.exit(main())
