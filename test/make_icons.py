#!/usr/bin/env python3
import os, re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
os.environ["LD_LIBRARY_PATH"] = "/workspace/.chromedeps/usr/lib/x86_64-linux-gnu:" + os.environ.get("LD_LIBRARY_PATH", "")

svg = (ROOT / "icon.svg").read_text(encoding="utf-8")

def page_html(svg_text, bg="#00000000"):
    return f"""<!doctype html><html><head><style>
    html,body{{margin:0;padding:0;background:{bg};}}
    svg{{display:block;width:100vw;height:100vh}}
    </style></head><body>{svg_text}</body></html>"""

# maskable: full-bleed background + artwork scaled inside safe zone
inner = svg.split("</defs>", 1)
mask_svg = inner[0] + "</defs>" + '<rect width="512" height="512" fill="url(#bg)"/><rect width="512" height="512" fill="url(#dots)"/><g transform="translate(256 256) scale(0.8) translate(-256 -256)">' + inner[1].split("-->", 1)[1] if "-->" in inner[1] else inner[0] + "</defs>" + inner[1]
# simpler: original svg already includes background rect; wrap whole body after removing rounded corner rect
mask_svg = re.sub(r'<rect width="512" height="512" rx="110" fill="url\(#bg\)"/>', '<rect width="512" height="512" fill="url(#bg)"/>', svg)
mask_svg = re.sub(r'<rect width="512" height="512" rx="110" fill="url\(#dots\)"/>', '<rect width="512" height="512" fill="url(#dots)"/>', mask_svg)
head, body = mask_svg.split("</defs>", 1)
mask_svg = head + "</defs><g transform=\"translate(256 256) scale(0.82) translate(-256 -256)\">" + body + "</g>"

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
    pg = b.new_page(viewport={"width": 512, "height": 512})
    # 512 any (transparent corners)
    pg.set_content(page_html(svg, "transparent"))
    pg.screenshot(path=str(ROOT / "icon-512.png"), omit_background=True)
    # 192 any
    pg.set_viewport_size({"width": 192, "height": 192})
    pg.set_content(page_html(svg, "transparent"))
    pg.screenshot(path=str(ROOT / "icon-192.png"), omit_background=True)
    # apple touch 180 (opaque deep green bg)
    pg.set_viewport_size({"width": 180, "height": 180})
    pg.set_content(page_html(svg, "#1E3D2E"))
    pg.screenshot(path=str(ROOT / "apple-touch-icon.png"))
    # maskable 512
    pg.set_viewport_size({"width": 512, "height": 512})
    pg.set_content(page_html(mask_svg, "#1E3D2E"))
    pg.screenshot(path=str(ROOT / "icon-maskable-512.png"))
    b.close()
print("icons done")
