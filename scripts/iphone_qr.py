"""Generate a printable/screen QR poster for opening GenomeAtlas on a phone.

Usage:
    python scripts/iphone_qr.py --platform iphone --url http://172.20.10.6:3000/ --out "C:\\Users\\...\\Desktop\\GenomeAtlas on iPhone.png"
    python scripts/iphone_qr.py --platform android --url http://172.20.10.6:3000/android --out "C:\\Users\\...\\Desktop\\GenomeAtlas on Android.png"

The QR code is generated locally (no third-party QR service) with the `qrcode`
library (tooling-only dependency, see backend/requirements-tools.txt). The poster
is rendered to PNG with headless Chrome/Edge.
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import qrcode
import qrcode.image.svg

ROOT = Path(__file__).resolve().parent.parent
ICON_SVG = ROOT / "scripts" / "assets" / "genomeatlas-icon.svg"
CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

WIDTH, HEIGHT = 1080, 1160

COPY = {
    "iphone": {
        "chip": "iPhone setup &middot; Home Screen app",
        "title": "Open GenomeAtlas <em>on your iPhone</em>",
        "lede": "Scan this code with the iPhone Camera, then add GenomeAtlas to your Home Screen for a full-screen app with its own icon.",
        "scan_title": "Scan with the<br>iPhone Camera",
        "scan_text": "Tap the yellow link preview that appears, then open it in Safari. Both devices must be on the same Wi-Fi or iPhone hotspot.",
        "steps": [
            ("Scan &amp; open", "Point the iPhone Camera at the QR code and tap the link to open GenomeAtlas in Safari."),
            ("Tap Share", "Tap the Share button in Safari&rsquo;s toolbar (the square with an upward arrow)."),
            ("Add to Home Screen", "Scroll down, tap <b>Add to Home Screen</b>, then <b>Add</b>. The GenomeAtlas icon appears like an app."),
        ],
        "note": "Keep this PC switched on and connected to the same network while using the app on the iPhone &mdash; the GenomeAtlas server runs on the PC. If the link stops working later, the PC&rsquo;s IP address may have changed; run the <b>GenomeAtlas on iPhone</b> Desktop shortcut again.",
    },
    "android": {
        "chip": "Android setup &middot; Install the app",
        "title": "Open GenomeAtlas <em>on your Android</em>",
        "lede": "Scan this code with your Android phone to open the installer page, then install GenomeAtlas as a full-screen app with its own icon.",
        "scan_title": "Scan with your<br>Android phone",
        "scan_text": "Point the Camera or Chrome at the QR code, open the link and tap <b>Download GenomeAtlas.apk</b>. Both devices must be on the same Wi-Fi or iPhone hotspot.",
        "steps": [
            ("Scan &amp; open", "Point the phone&rsquo;s Camera or Chrome&rsquo;s QR scanner at the code and open the link."),
            ("Download the app", "Tap <b>Download GenomeAtlas.apk</b>, open the file and allow installs when Android asks."),
            ("Install &amp; open", "Tap <b>Install</b>. The GenomeAtlas icon appears in your apps like any other app."),
        ],
        "note": "Keep this PC switched on and connected to the same network while using the app on the phone &mdash; the GenomeAtlas server runs on the PC. If the link stops working later, the PC&rsquo;s IP address may have changed; run the <b>GenomeAtlas on Android</b> Desktop shortcut again.",
    },
}


def find_browser() -> str | None:
    for c in CHROME_CANDIDATES:
        if c and Path(c).exists():
            return c
    return None


def qr_svg(url: str) -> str:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=12,
        border=3,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
    return img.to_string(encoding="unicode")


def poster_html(url: str, qr: str, platform: str = "iphone") -> str:
    icon = ICON_SVG.read_text(encoding="utf-8")
    c = COPY[platform]
    steps_html = "".join(
        f'<div class="step"><div class="num">{i + 1}</div><h2>{title}</h2><p>{body}</p></div>'
        for i, (title, body) in enumerate(c["steps"])
    )
    # The inline icon already has its own viewBox; let CSS size it.
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: {WIDTH}px; height: {HEIGHT}px; overflow: hidden; }}
  body {{
    font-family: "Segoe UI", "Inter", Arial, sans-serif;
    color: #0f172a;
    background:
      radial-gradient(760px 420px at 8% -4%, rgba(20,184,166,.22), transparent 62%),
      radial-gradient(760px 480px at 96% 0%, rgba(99,102,241,.18), transparent 60%),
      radial-gradient(700px 420px at 50% 108%, rgba(236,72,153,.10), transparent 60%),
      linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
  }}
  .wrap {{ height: 100%; padding: 46px 60px 40px; display: flex; flex-direction: column; }}
  .top {{ display: flex; align-items: center; justify-content: space-between; }}
  .brand {{ display: flex; align-items: center; gap: 16px; }}
  .brand svg {{ width: 74px; height: 74px; display: block; filter: drop-shadow(0 10px 18px rgba(13,148,136,.25)); }}
  .brand-name {{ font-size: 33px; font-weight: 800; letter-spacing: -.02em; line-height: 1; }}
  .brand-name span {{ background: linear-gradient(90deg, #0d9488, #0284c7, #6366f1); -webkit-background-clip: text; color: transparent; }}
  .brand-sub {{ margin-top: 6px; font-size: 12px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; color: #64748b; }}
  .beta {{ display: inline-block; margin-left: 8px; vertical-align: 5px; background: linear-gradient(90deg,#14b8a6,#0ea5e9); color: #fff; font-size: 11px; font-weight: 800; letter-spacing: .14em; padding: 4px 9px; border-radius: 999px; }}
  .chip {{ font-size: 15px; font-weight: 700; color: #0f766e; background: rgba(20,184,166,.12); border: 1px solid rgba(13,148,136,.25); padding: 10px 16px; border-radius: 999px; }}
  h1 {{ margin-top: 34px; font-size: 54px; line-height: 1.06; letter-spacing: -.03em; font-weight: 800; }}
  h1 em {{ font-style: normal; background: linear-gradient(90deg,#0d9488,#0284c7,#6366f1); -webkit-background-clip: text; color: transparent; }}
  .lede {{ margin-top: 14px; font-size: 21px; line-height: 1.4; color: #475569; }}
  .qr-card {{ margin-top: 26px; background: #fff; border: 1px solid #e2e8f0; border-radius: 38px; box-shadow: 0 26px 60px -22px rgba(15,23,42,.28); padding: 26px 36px 24px; display: flex; align-items: center; gap: 34px; }}
  .qr-box {{ width: 398px; height: 398px; flex: 0 0 398px; border-radius: 26px; background: #fff; display: flex; align-items: center; justify-content: center; padding: 6px; }}
  .qr-box svg {{ width: 100%; height: 100%; display: block; }}
  .qr-box svg path {{ fill: #0f172a; }}
  .qr-info {{ flex: 1; min-width: 0; }}
  .kicker {{ font-size: 13px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; color: #0d9488; }}
  .scan-title {{ margin-top: 8px; font-size: 31px; font-weight: 800; letter-spacing: -.02em; line-height: 1.12; }}
  .scan-text {{ margin-top: 9px; font-size: 18px; line-height: 1.42; color: #475569; }}
  .scan-text b {{ color: #0f172a; font-weight: 700; }}
  .url {{ margin-top: 16px; display: inline-block; font-family: Consolas, "Cascadia Mono", Menlo, monospace; font-size: 21px; font-weight: 700; color: #0f172a; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 11px 15px; border-radius: 14px; word-break: break-all; }}
  .steps {{ margin-top: 24px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }}
  .step {{ background: rgba(255,255,255,.78); border: 1px solid rgba(226,232,240,.95); border-radius: 24px; padding: 18px 18px 17px; }}
  .num {{ width: 36px; height: 36px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 800; color: #fff; background: linear-gradient(135deg, #0d9488, #0284c7); box-shadow: 0 8px 16px -6px rgba(13,148,136,.5); }}
  .step h2 {{ margin-top: 12px; font-size: 20px; font-weight: 800; letter-spacing: -.01em; }}
  .step p {{ margin-top: 5px; font-size: 15.5px; line-height: 1.4; color: #475569; }}
  .step p b {{ color: #0f172a; font-weight: 700; }}
  .note {{ margin-top: auto; padding-top: 18px; display: flex; align-items: flex-start; gap: 10px; font-size: 15.5px; line-height: 1.45; color: #64748b; }}
  .note b {{ color: #334155; font-weight: 700; }}
  .dot {{ width: 9px; height: 9px; border-radius: 999px; background: #14b8a6; margin-top: 7px; flex: 0 0 9px; }}
</style></head><body>
  <div class="wrap">
    <div class="top">
      <div class="brand">
        {icon}
        <div>
          <div class="brand-name">Genome<span>Atlas</span><span class="beta">BETA</span></div>
          <div class="brand-sub">Genomic knowledge platform</div>
        </div>
      </div>
      <div class="chip">{c["chip"]}</div>
    </div>

    <h1>{c["title"]}</h1>
    <p class="lede">{c["lede"]}</p>

    <div class="qr-card">
      <div class="qr-box">{qr}</div>
      <div class="qr-info">
        <div class="kicker">Your private link</div>
        <div class="scan-title">{c["scan_title"]}</div>
        <p class="scan-text">{c["scan_text"]}</p>
        <div class="url">{url}</div>
      </div>
    </div>

    <div class="steps">{steps_html}</div>

    <div class="note"><span class="dot"></span><span>{c["note"]}</span></div>
  </div>
</body></html>"""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--platform", choices=sorted(COPY), default="iphone")
    ap.add_argument("--url", default="http://172.20.10.6:3000/")
    ap.add_argument("--out", default=str(Path.home() / "Desktop" / "GenomeAtlas on iPhone.png"))
    ap.add_argument("--html-only", action="store_true", help="Write the poster HTML instead of rendering a PNG")
    args = ap.parse_args()

    platform = args.platform
    url = args.url.strip()
    if platform == "iphone":
        url = url.rstrip("/") + "/"
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    html = poster_html(url, qr_svg(url), platform)

    tmp_dir = Path(tempfile.gettempdir()) / "opencode" / "iphone-qr"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    html_path = tmp_dir / "poster.html"
    html_path.write_text(html, encoding="utf-8")

    if args.html_only:
        out = out.with_suffix(".html")
        out.write_text(html, encoding="utf-8")
        print(out)
        return 0

    browser = find_browser()
    if not browser:
        # Without a Chromium browser, still leave the HTML poster next to the requested output.
        fallback = out.with_suffix(".html")
        fallback.write_text(html, encoding="utf-8")
        print(f"No Chrome/Edge found for PNG rendering. Wrote HTML poster instead: {fallback}")
        return 1

    profile = tmp_dir / "profile"
    cmd = [
        browser,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--force-device-scale-factor=1",
        f"--user-data-dir={profile}",
        f"--window-size={WIDTH},{HEIGHT}",
        "--virtual-time-budget=2500",
        f"--screenshot={out}",
        html_path.as_uri(),
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90, check=False)
    if not out.exists():
        print("Could not render the QR poster PNG.", file=sys.stderr)
        return 1
    print(out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
