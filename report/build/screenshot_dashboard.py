"""Screenshot dashboard/index.html (light and dark) and crop the report figure.
Needs: pip install playwright pillow && python -m playwright install chromium"""
import json
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
# The dashboard template only lists the original failures. Include later branch runs.
page = ROOT / "dashboard/index.html"
html = page.read_text(encoding="utf-8")
runs = json.loads((ROOT / "evidence/05_ci/ci_runs.json").read_text(encoding="utf-8"))
failed = [f"#{run['run_number']}" for run in runs if run["conclusion"] == "failure"]
old = "Red runs are the original code (#1, #3), the fixes in progress (#4–#9) and the deliberately injected fault (#20)."
if old in html:
    caption = "Failed runs include earlier versions of the application and the deliberate shipping fault. "
    page.write_text(html.replace(old, caption + "Failed runs: " + ", ".join(failed) + "."), encoding="utf-8")

with sync_playwright() as p:
    b = p.chromium.launch()
    for scheme in ("light", "dark"):
        pg = b.new_page(viewport={"width": 1180, "height": 900}, color_scheme=scheme)
        pg.goto((ROOT / "dashboard/index.html").as_uri())
        pg.screenshot(path=str(ROOT / f"dashboard/screenshot_{scheme}.png"), full_page=True)
    b.close()
im = Image.open(ROOT / "dashboard/screenshot_light.png")
im.crop((30, 0, im.width - 30, 675)).save(Path(__file__).parent / "fig/fig_dashboard.png")
print("dashboard screenshots and fig/fig_dashboard.png updated")
