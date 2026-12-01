#!/usr/bin/env python3
"""Take Sunny Acres' screenshots via headless Chrome over CDP (see cdp-shot.mjs):
navigate, wait for window.__shotReady, capture, and save as JPEGs
(<=256 KiB each, long side <=1280, short side >=480) into screenshots/.

Serves game/ on 127.0.0.1:8124 while it runs.
"""
import json
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image

ROOT = Path("/home/hatch/workspace/makefun/gardening-game-bot")
APP_URL = "http://127.0.0.1:8124"
NODE = "/home/hatch/workspace/tools/node22/bin/node"

SHOTS = json.loads((ROOT / "shots.json").read_text())

server = subprocess.Popen(
    [NODE, str(ROOT / "serve.ts"), "--port", "8124"],
    cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)
try:
    for _ in range(30):
        time.sleep(0.5)
        try:
            import urllib.request
            urllib.request.urlopen(APP_URL + "/", timeout=2)
            break
        except Exception:
            pass
    for shot in SHOTS:
        name = shot["name"]
        png = ROOT / ".shots-tmp" / (name + ".png")
        png.parent.mkdir(exist_ok=True)
        r = subprocess.run(
            [NODE, str(ROOT / "cdp-shot.mjs"), APP_URL + "/" + shot["query"], str(png)],
            capture_output=True, text=True, timeout=180,
        )
        if r.returncode != 0 or not png.exists() or "shotReady: true" not in r.stdout:
            print(f"FAILED {name}: {r.stdout[-800:]} {r.stderr[-800:]}")
            sys.exit(1)
        im = Image.open(png).convert("RGB")
        out = ROOT / "screenshots" / name
        quality = 88
        while quality >= 40:
            im.save(out, "JPEG", quality=quality, optimize=True)
            if out.stat().st_size <= 250 * 1024:
                break
            quality -= 8
        print(f"{name}: {im.size[0]}x{im.size[1]} {out.stat().st_size} bytes quality={quality}")
        png.unlink()
    print("done")
finally:
    server.terminate()
