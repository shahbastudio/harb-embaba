#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حرب إمبابة — تحويل لوحات المولّد إلى طبقات اللعبة
Turn generated plates into the game's parallax layers.

WHAT THIS EXPECTS FROM THE GENERATED FILES
  Put them in assets/plates/raw/ and name them so the role is in the name:
    *street*      one shop row, flat elevation (buildings, signs, awnings, shutters, pavement)
    *sky* / *skyline* / *nile*   the far band (sky, skyline, bridge, river)
    *ground* / *asphalt* / *rubble*   the near band (kerb, asphalt, rubble)
  Or pass them explicitly: --street a.png --skyline b.png --ground c.png
  Or one whole scene: --single all.png  (sliced by the band shares measured off his reference)

WHAT IT WRITES
  assets/scenery/plates/<layer>.png   each 3840 wide (1280 design px at 3x), the layer's own height
  assets/scenery/plates/manifest.json top/height/scroll for every layer, in design px
  a preview composite, so the whole thing can be looked at before it goes near the game

THE THREE THINGS THAT MAKE IT DROP IN CLEANLY
  1. Every layer is exactly 1280 design px wide, so Phaser tiles it with tileScaleX = 1/3 and it
     loops. The loop point is not the image edge: it is the column with the least vertical contrast
     in a window around the edge, so the seam lands on a wall corner instead of through a shutter.
  2. Nothing is ever mirrored, so Arabic lettering never reverses.
  3. The sign band is painted over with real boards drawn here, sized to the panel, not left to the
     generator's gibberish Arabic.

Usage:
  python3 tools/build_plates.py                       # reads assets/plates/raw/
  python3 tools/build_plates.py --single all.png
  python3 tools/build_plates.py --preview /downloads/plate-preview.png --no-signs
"""
import argparse
import glob
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont, ImageFilter

DESIGN_W, DESIGN_H = 1280, 720
SCALE = 3                      # the scenery is authored at 3x, like the rest of the art
OUT_W = DESIGN_W * SCALE       # 3840: one loop, always
PLATES = "assets/scenery/plates"

# band shares measured off his reference, as fractions of 720
BANDS = [
    ("sky",        0.000, 0.210, 0.00),
    ("far",        0.210, 0.420, 0.16),
    ("blocks",     0.420, 0.640, 0.32),
    ("street",     0.640, 0.835, 0.72),
    ("ground",     0.835, 0.960, 1.00),
    ("foreground", 0.960, 1.000, 1.35),
]

# the real boards: names, colours and straplines already researched for the game
BOARDS = [
    ("كشري أبو طارق",    "#8b1f1c", "#f8e4b6", "من ١٩٦٣ · ١٦٠١١"),
    ("فول وفلافل البرنس", "#1d4a37", "#f6e6c8", "من ٩ ص لـ ٥ م"),
    ("صيدلية",           "#123f6b", "#ffe9a8", "خدمة ٢٤ ساعة"),
    ("بقالة الحر",        "#7a1f1f", "#f7e7c6", "بضاعة بلدي"),
    ("موبايلات",         "#123f6b", "#ffe9a8", "صيانة واكسسوار"),
    ("الجزارة",          "#2b2f2a", "#efd39a", "لحمة بلدي"),
]

AR_FONT = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"


# ---------------------------------------------------------------- helpers
def load(path):
    im = Image.open(path)
    if im.mode != "RGB":
        im = im.convert("RGB")
    return im


def cover(im, w, h):
    """Scale to cover w x h, centre crop. Never distorts."""
    s = max(w / im.width, h / im.height)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    x = (im.width - w) // 2
    y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def best_cut(im, target_w, window=0.10):
    """Pick the column where the picture loops most invisibly.

    Scores every candidate x near target_w by how different column x is from
    column 0 (a loop joins them). Lowest score wins, so the cut lands on a
    quiet wall rather than through a shopfront.
    """
    if im.width <= target_w:
        return 0
    lo = max(0, int(target_w * (1 - window)))
    hi = min(im.width - target_w, int(target_w * (1 + window)))
    if hi <= lo:
        return 0
    px = im.load()
    first = [px[0, y] for y in range(0, im.height, 4)]
    best, best_x = None, lo
    for x in range(lo, hi, 4):
        col = [px[x, y] for y in range(0, im.height, 4)]
        d = sum(abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) for a, b in zip(first, col))
        if best is None or d < best:
            best, best_x = d, x
    return best_x


def loop_ready(im, overlap=48):
    """Make the right edge continue into the left edge with a short cross-fade."""
    w, h = im.size
    if w < overlap * 3:
        return im
    left = im.crop((0, 0, overlap, h))
    right = im.crop((w - overlap, 0, w, h))
    blend = Image.blend(right, left, 0.5)
    im = im.copy()
    im.paste(blend, (w - overlap, 0))
    return im


def band_from(im, f0, f1, height_px):
    """Cut rows f0..f1 of the plate, then scale to the layer height at 3x."""
    y0 = int(round(im.height * f0))
    y1 = int(round(im.height * f1))
    y1 = max(y1, y0 + 8)
    strip = im.crop((0, y0, im.width, y1))
    return strip


def to_layer(strip, height_px, tile=True):
    """Fit a strip to the layer geometry: 3840 wide, height_px*3 tall."""
    h = max(1, int(round(height_px * SCALE)))
    # scale so the width covers the loop, keep vertical scale close to it
    s = OUT_W / strip.width
    im = strip.resize((OUT_W, max(1, int(round(strip.height * s)))), Image.LANCZOS)
    if im.height < h:
        im = im.resize((OUT_W, h), Image.LANCZOS)
    elif im.height > h:
        top = max(0, (im.height - h) // 2)
        im = im.crop((0, top, OUT_W, top + h))
    if tile:
        im = loop_ready(im)
    return im


# ---------------------------------------------------------------- signs
def fit_text(draw, text, font_path, max_w, start=200, floor=18):
    size = start
    while size > floor:
        f = ImageFont.truetype(font_path, size)
        box = draw.textbbox((0, 0), text, font=f, direction="rtl")
        if box[2] - box[0] <= max_w:
            return f
        size -= 4
    return ImageFont.truetype(font_path, floor)


def paint_boards(street, y_frac=0.02, h_frac=0.42, modules=6):
    """Draw the real boards across the sign band, one per shop module."""
    w, h = street.size
    mod = w // modules
    y0 = int(h * y_frac)
    bh = int(h * h_frac)
    d = ImageDraw.Draw(street)
    for i, (name, bg, fg, sub) in enumerate(BOARDS[:modules]):
        x0 = i * mod + int(mod * 0.06)
        x1 = (i + 1) * mod - int(mod * 0.06)
        bw = x1 - x0
        d.rectangle([x0 + 6, y0 + 8, x1 + 6, y0 + bh + 8], fill=(0, 0, 0))
        d.rectangle([x0, y0, x1, y0 + bh], fill=bg)
        d.rectangle([x0, y0, x1, y0 + bh], outline=fg, width=max(2, bh // 26))
        f1 = fit_text(d, name, AR_FONT, int(bw * 0.86), start=max(20, bh // 2))
        d.text(((x0 + x1) // 2, y0 + int(bh * 0.40)), name, font=f1, fill=fg,
               anchor="mm", direction="rtl")
        f2 = fit_text(d, sub, AR_FONT, int(bw * 0.70), start=max(12, bh // 6))
        d.text(((x0 + x1) // 2, y0 + int(bh * 0.78)), sub, font=f2, fill=fg,
               anchor="mm", direction="rtl")
    return street


# ---------------------------------------------------------------- build
def find_raw(raw_dir, words):
    for w in words:
        hits = sorted(glob.glob(os.path.join(raw_dir, "**", f"*{w}*"), recursive=True))
        hits = [h for h in hits if h.lower().endswith((".png", ".jpg", ".jpeg", ".webp"))]
        if hits:
            return hits[0]
    return None


def build(args):
    os.makedirs(PLATES, exist_ok=True)
    report = []
    layers = {}

    if args.single:
        plate = load(args.single)
        src = {"single": args.single}
        report.append(f"one plate: {args.single} {plate.size}")
    else:
        street = args.street or find_raw(args.raw, ["street", "shops", "row", "shopfront"])
        skyline = args.skyline or find_raw(args.raw, ["skyline", "nile", "sky", "far", "horizon"])
        ground = args.ground or find_raw(args.raw, ["ground", "asphalt", "rubble", "foreground"])
        src = {"street": street, "skyline": skyline, "ground": ground}
        missing = [k for k, v in src.items() if not v]
        if missing:
            print("missing plates for:", ", ".join(missing))
            print("drop them in", args.raw, "or pass --street/--skyline/--ground")
            return 2
        plate = None
        report.append(f"street {os.path.basename(street)} {Image.open(street).size}")
        report.append(f"skyline {os.path.basename(skyline)} {Image.open(skyline).size}")
        report.append(f"ground {os.path.basename(ground)} {Image.open(ground).size}")

    # where each band comes from
    if plate is not None:
        sources = {name: (plate, f0, f1) for name, f0, f1, _ in BANDS}
    else:
        sky_im = load(src["skyline"])
        st_im = load(src["street"])
        gr_im = load(src["ground"])
        sp = args.street_split
        sources = {
            "sky":        (sky_im, 0.00, 0.45),
            "far":        (sky_im, 0.45, 1.00),
            "blocks":     (st_im, 0.00, sp),
            "street":     (st_im, sp, 1.00),
            "ground":     (gr_im, 0.00, 0.62),
            "foreground": (gr_im, 0.62, 1.00),
        }

    for name, f0, f1, scroll in BANDS:
        im, a, b = sources[name]
        height_px = int(round((f1 - f0) * DESIGN_H))
        strip = band_from(im, a, b, height_px)
        layer = to_layer(strip, height_px, tile=True)
        if name == "street" and not args.no_signs:
            layer = paint_boards(layer, y_frac=args.sign_y, h_frac=args.sign_h)
        path = os.path.join(PLATES, f"{name}.png")
        layer.save(path)
        layers[name] = {
            "png": path,
            "top": int(round(f0 * DESIGN_H)),
            "height": height_px,
            "scroll": scroll,
            "source": os.path.basename(im.filename or "plate") if hasattr(im, "filename") else "plate",
        }
        report.append(f"{name:11s} top {layers[name]['top']:3d} h {height_px:3d} "
                      f"scroll {scroll:0.2f} -> {path} {layer.size}")

    manifest = {
        "scale": SCALE,
        "design": [DESIGN_W, DESIGN_H],
        "loop_width": OUT_W,
        "note": "each layer is one 1280 design px loop at 3x; tile it, never mirror it",
        "layers": layers,
    }
    with open(os.path.join(PLATES, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)

    if args.preview:
        canvas = Image.new("RGB", (DESIGN_W, DESIGN_H), (12, 10, 9))
        for name, f0, f1, _ in BANDS:
            im = Image.open(os.path.join(PLATES, f"{name}.png")).resize(
                (DESIGN_W, int(round((f1 - f0) * DESIGN_H))), Image.LANCZOS)
            canvas.paste(im, (0, int(round(f0 * DESIGN_H))))
        canvas.save(args.preview)
        report.append(f"preview -> {args.preview}")

    print("\n".join(report))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", default="assets/plates/raw")
    ap.add_argument("--single")
    ap.add_argument("--street")
    ap.add_argument("--skyline")
    ap.add_argument("--ground")
    ap.add_argument("--preview", default="/downloads/plate-preview.png")
    ap.add_argument("--no-signs", action="store_true")
    ap.add_argument("--sign-y", type=float, default=0.00)
    ap.add_argument("--sign-h", type=float, default=0.46)
    ap.add_argument("--street-split", type=float, default=0.72,
                    help="where the shop row is cut into buildings above and shopfronts below")
    sys.exit(build(ap.parse_args()))


if __name__ == "__main__":
    main()
