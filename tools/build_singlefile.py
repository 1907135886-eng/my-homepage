#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Build the self-contained single-file index.html for 《碎梦 · 师徒纪》.

Reads:  index.source.html + assets/css/style.css + assets/fonts/fonts.css
        + assets/js/main.js + assets/img/* + assets/video/baishi.*
Writes: index.html  (all CSS / JS / fonts / images / video embedded as data URIs)

Requires Python 3 with Pillow (for converting the WebP images to JPEG data URIs).
Usage:  python tools/build_singlefile.py
"""
from pathlib import Path
from PIL import Image
import base64
import io
import re

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "index.source.html"
OUT = ROOT / "index.html"


def data_uri_bytes(raw: bytes, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(raw).decode("ascii")


def image_to_data_uri(path: Path) -> str:
    """Convert a WebP asset to a broadly compatible JPEG data URI."""
    is_small = path.name.endswith("-sm.webp")
    quality = 84 if is_small else 90
    im = Image.open(path).convert("RGB")
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=quality, subsampling=0, optimize=True, progressive=True)
    return data_uri_bytes(buf.getvalue(), "image/jpeg")


def main() -> None:
    html = SRC.read_text(encoding="utf-8")
    css_fonts = (ROOT / "assets/fonts/fonts.css").read_text(encoding="utf-8")
    css_style = (ROOT / "assets/css/style.css").read_text(encoding="utf-8")
    js = (ROOT / "assets/js/main.js").read_text(encoding="utf-8")

    # Remove preload hints (there are no external resources in the single file).
    html = re.sub(r'\s*<link[^>]+rel="preload"[^>]*>', "", html)
    # Remove responsive srcset/sizes attributes for the same reason.
    html = re.sub(r'\s+srcset="[^"]*"', "", html)
    html = re.sub(r'\s+imagesrcset="[^"]*"', "", html)
    html = re.sub(r'\s+imagesizes="[^"]*"', "", html)
    html = re.sub(r'\s+sizes="100vw"', "", html)

    # Inline the two stylesheets that the template links.
    html = html.replace(
        '<link rel="stylesheet" href="assets/fonts/fonts.css">',
        "<style>\n" + css_fonts + "\n</style>",
    )
    html = html.replace(
        '<link rel="stylesheet" href="assets/css/style.css">',
        "<style>\n" + css_style + "\n</style>",
    )

    # Collect and inline every asset referenced by the HTML or the JS.
    asset_re = re.compile(r"assets/(?:img|video)/[A-Za-z0-9._-]+")
    paths = sorted(set(asset_re.findall(html)) | set(asset_re.findall(js)))
    mapping = {}
    for rel in paths:
        p = ROOT / rel
        if not p.exists():
            raise SystemExit(f"Missing asset: {p}")
        if p.suffix.lower() == ".webp":
            mapping[rel] = image_to_data_uri(p)
        elif p.suffix.lower() == ".svg":
            mapping[rel] = data_uri_bytes(p.read_bytes(), "image/svg+xml")
        elif p.suffix.lower() in (".jpg", ".jpeg"):
            mapping[rel] = data_uri_bytes(p.read_bytes(), "image/jpeg")
        elif p.suffix.lower() == ".png":
            mapping[rel] = data_uri_bytes(p.read_bytes(), "image/png")
        elif p.suffix.lower() == ".mp4":
            mapping[rel] = data_uri_bytes(p.read_bytes(), "video/mp4")
        else:
            raise SystemExit(f"Unsupported asset type: {rel}")

    def replace_assets(text: str) -> str:
        return asset_re.sub(lambda m: mapping.get(m.group(0), m.group(0)), text)

    html = replace_assets(html)
    js = replace_assets(js)

    # Inline the script (it lived at the end of <body>; it stays there).
    html = html.replace(
        '<script src="assets/js/main.js" defer></script>',
        "<script>\n" + js + "\n</script>",
    )

    # Safety checks: nothing should remain pointing at assets/, and there should
    # be no un-replaced placeholder.
    leftovers = sorted(set(asset_re.findall(html)))
    if leftovers:
        raise SystemExit("Unresolved asset references remain: " + ", ".join(leftovers))
    if 'src="assets/' in html or 'href="assets/' in html or "url(../" in html:
        raise SystemExit("External asset reference still present.")

    OUT.write_text(html, encoding="utf-8")
    print(f"Built {OUT}")
    print(f"  size: {OUT.stat().st_size / 1048576:.2f} MB")
    print("  embedded:", ", ".join(paths))


if __name__ == "__main__":
    main()
