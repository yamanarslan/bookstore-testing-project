"""Screenshot dashboard/index.html (light and dark) and crop the report figure.
Needs: pip install playwright pillow && python -m playwright install chromium"""
import os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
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
