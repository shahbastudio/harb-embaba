#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حرب إمبابة — المرحلة الأولى من لوحات المستخدم نفسه
Stage 1 from the owner's own generated plates: two street panoramas + the Nile band.

Both street plates are brought to the same design scale by matching the distance
between the shop-sign band and the asphalt line, so the kerb and road run
straight through the join. The second plate is upscaled from its 1280 copy and
graded toward the first, so the seam is neither a resolution step nor a colour
jump. Each plate gets its own boards, with the names staggered.

The street plate's own sky is keyed out along its real roofline, so the
buildings stand in front of the Nile skyline. Layers with no lettering are
doubled with a mirror when the loop is one panorama wide.
"""
import json, os
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFont, ImageFilter

DESIGN_W, DESIGN_H = 1280, 720
GROUND_Y = 604
SCALE = 2
BLEND = 190                     # design px of cross-fade at the plate join
PLATES = "assets/scenery/plates"
AR_FONT = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"
NILE = "assets/plates/raw/nile_far.jpg"

# plate 1: the 2172x724 PNG. plate 2: the 1280x426 JPEG.
P1 = dict(path="assets/plates/raw/street_hero.png", panel=(449, 500), asphalt=655)
P2 = dict(path="assets/plates/raw/street_hero2.png", panel=(422, 466), asphalt=645)

BOARDS = [
    ("كشري أبو طارق",     "#8b1f1c", "#f8e4b6", "من ١٩٦٣ · ١٦٠١١"),
    ("فول وفلافل البرنس",  "#1d4a37", "#f6e6c8", "من ٩ ص لـ ٥ م"),
    ("صيدلية",            "#123f6b", "#ffe9a8", "خدمة ٢٤ ساعة"),
    ("حلواني العبد",       "#6b4a12", "#ffeeb8", "حلويات شرقية"),
    ("بقالة الحر",         "#7a1f1f", "#f7e7c6", "بضاعة بلدي"),
    ("موبايلات",          "#123f6b", "#ffe9a8", "صيانة واكسسوار"),
    ("الجزارة",           "#2b2f2a", "#efd39a", "لحمة بلدي"),
    ("أبو عوف",           "#3a2a5a", "#f2e2ff", "عطارة وتوابل"),
    ("صيدليات العزبي",     "#14532d", "#e8ffe8", "فرع إمبابة"),
]


def load(p):
    im = Image.open(p)
    return im.convert("RGB") if im.mode != "RGB" else im


def sharpen(im, r=1.2, pct=80):
    return im.filter(ImageFilter.UnsharpMask(radius=r, percent=pct, threshold=2))


def grade_to(im, ref, strength=0.65):
    """Pull a plate's colour and contrast toward the reference, partially."""
    a = np.asarray(im).astype(np.float32)
    r = np.asarray(ref).astype(np.float32)
    out = a.copy()
    for c in range(3):
        am, asd = a[..., c].mean(), a[..., c].std() + 1e-3
        rm, rsd = r[..., c].mean(), r[..., c].std() + 1e-3
        adj = (a[..., c] - am) * (rsd / asd) + rm
        out[..., c] = a[..., c] * (1 - strength) + adj * strength
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")


def key_sky(im):
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    luma = (r * 299 + g * 587 + b * 114) // 1000
    sat = (a.max(2) - a.min(2)) / np.maximum(a.max(2), 1)
    sky = (((b - r) > 12) & (luma > 105)) | ((luma > 190) & (sat < 0.22))
    lab, _ = ndimage.label(sky)
    keep = set(np.unique(lab[0, :])) - {0}
    mask = np.isin(lab, list(keep))
    mask = ndimage.binary_dilation(ndimage.binary_erosion(mask, iterations=2), iterations=1)
    lab2, _ = ndimage.label(~mask)
    keep2 = set(np.unique(lab2[-1, :])) - {0}
    mask = ~np.isin(lab2, list(keep2))
    alpha = np.where(mask, 0, 255).astype(np.uint8)
    alpha = np.asarray(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.7)))
    out = im.convert("RGBA")
    out.putalpha(Image.fromarray(alpha))
    return out


def fit(draw, text, max_w, start, floor=10):
    size = start
    while size > floor:
        f = ImageFont.truetype(AR_FONT, size)
        if draw.textbbox((0, 0), text, font=f, direction="rtl")[2] <= max_w:
            return f
        size -= 2
    return ImageFont.truetype(AR_FONT, floor)


def find_panels(im, band, slots):
    """Even shop slots: both plates put one blank panel per shopfront, so a slot
    grid is steadier than edge detection, which a tree or a lamp post can eat."""
    W = im.width
    slot = W / float(slots)
    return [(int(round(i * slot + slot * 0.10)), int(round((i + 1) * slot - slot * 0.10)))
            for i in range(slots)]


def prep(cfg, ref=None):
    """Bring a plate to design space: panel band on PANEL_TOP, asphalt on GROUND_Y."""
    plate = load(cfg["path"])
    p0, p1 = cfg["panel"]
    k = (P1["asphalt"] - P1["panel"][0]) / float(cfg["asphalt"] - p0)
    im = plate.resize((int(round(plate.width * k)), int(round(plate.height * k))), Image.LANCZOS)
    im = sharpen(im, 1.5 if k > 1.2 else 1.0, 105 if k > 1.2 else 55)
    if ref is not None:
        im = grade_to(im, ref, 0.65)
    off = P1["panel"][0] * 1.0 - p0 * k          # native row -> design row: r*k + off
    off = (P1["panel"][0] - 51) - p0 * k         # design row of plate 1's panel band
    full = Image.new("RGB", (im.width, DESIGN_H), (130, 190, 235))
    full.paste(im, (0, int(round(off))))
    # carry the asphalt to the bottom of the frame
    asph_row = int(round(cfg["asphalt"] * k + off))
    strip = full.crop((0, asph_row, im.width, min(DESIGN_H, int(round(im.height + off)))))
    y = asph_row + strip.height
    flip = True
    while y < DESIGN_H:
        piece = strip if not flip else strip.transpose(Image.FLIP_TOP_BOTTOM)
        full.paste(piece.crop((0, 0, piece.width, min(piece.height, DESIGN_H - y))), (0, y))
        y += piece.height
        flip = not flip
    return full, k, off


def paint(full, panels_native, k, off, order, cfg):
    """Paint boards into the plate's blank panels, at 1x design scale."""
    d = ImageDraw.Draw(full)
    y0 = int(round(cfg["panel"][0] * k + off)) + 2
    y1 = int(round(cfg["panel"][1] * k + off)) - 2
    bh = y1 - y0
    for i, (a, b) in enumerate(panels_native):
        name, bg, fg, sub = BOARDS[order[i % len(order)]]
        x0, x1 = int(a * k) + 2, int(b * k) - 2
        d.rectangle([x0 + 3, y0 + 4, x1 + 3, y1 + 4], fill=(0, 0, 0))
        d.rectangle([x0, y0, x1, y1], fill=bg)
        d.rectangle([x0, y0, x1, y1], outline=fg, width=max(1, bh // 22))
        bw = x1 - x0
        f1 = fit(d, name, int(bw * 0.88), start=int(bh * 0.48))
        d.text(((x0 + x1) // 2, y0 + int(bh * 0.40)), name, font=f1, fill=fg,
               anchor="mm", direction="rtl")
        f2 = fit(d, sub, int(bw * 0.66), start=int(bh * 0.20))
        d.text(((x0 + x1) // 2, y0 + int(bh * 0.78)), sub, font=f2, fill=fg,
               anchor="mm", direction="rtl")
    return full


def paint_design(full, drects, boards, shadow=True):
    """Paint one board per design-space rect. Same look as paint(), but the rects
    are already in design coordinates, so a caller can lay boards out across a
    joined or mirrored plate without re-applying a scale."""
    d = ImageDraw.Draw(full)
    for i, (dx0, dy0, dx1, dy1) in enumerate(drects):
        name, bg, fg, sub = boards[i % len(boards)]
        bw, bh = dx1 - dx0, dy1 - dy0
        if bw < 40 or bh < 16:
            continue
        if shadow:
            d.rectangle([dx0 + 3, dy0 + 4, dx1 + 3, dy1 + 4], fill=(0, 0, 0))
        d.rectangle([dx0, dy0, dx1, dy1], fill=bg)
        d.rectangle([dx0, dy0, dx1, dy1], outline=fg, width=max(1, bh // 22))
        f1 = fit(d, name, int(bw * 0.88), start=int(bh * (0.52 if sub else 0.62)))
        d.text(((dx0 + dx1) // 2, dy0 + int(bh * (0.40 if sub else 0.52))),
               name, font=f1, fill=fg, anchor="mm", direction="rtl")
        if sub and bh >= 34:
            f2 = fit(d, sub, int(bw * 0.70), start=int(bh * 0.22))
            d.text(((dx0 + dx1) // 2, dy0 + int(bh * 0.78)), sub, font=f2, fill=fg,
                   anchor="mm", direction="rtl")
    return full


def lay_boards(items, gap=16, limit=None):
    """Place boards left to right without ever letting two share wall space.
    items: [(rect, board)] in any order. A board that would touch one already
    placed is dropped rather than stacked on top of it; when the row loops, the
    last board is also kept clear of the first across the wrap."""
    out = []
    for rect, b in sorted(items, key=lambda it: it[0][0]):
        x0, y0, x1, y1 = rect
        if limit is not None and (x0 < 0 or x1 > limit):
            continue
        if any(not (x1 + gap <= a0 or x0 - gap >= a1) for (a0, _, a1, _), _ in out):
            continue
        out.append((rect, b))
    if limit is not None:
        while len(out) > 1 and (out[0][0][0] + limit - out[-1][0][2]) < gap:
            # the wrap pair is too tight: drop whichever sits closer to an edge
            if out[0][0][0] <= limit - out[-1][0][2]:
                out.pop(0)
            else:
                out.pop()
    return out


def match_road(dst, ref):
    """Give dst the same asphalt tone as ref, ramped in below the kerb, so the
    join between the two plates is not a visible brightness step on flat road."""
    a = np.asarray(dst.crop((0, GROUND_Y, dst.width, DESIGN_H)).convert("RGB")).astype(np.float32)
    b = np.asarray(ref.crop((0, GROUND_Y, ref.width, DESIGN_H)).convert("RGB")).astype(np.float32)
    ra, rb = a.reshape(-1, 3).mean(0), b.reshape(-1, 3).mean(0)
    ratio = np.clip(ra / np.maximum(rb, 1.0), 0.6, 1.6)
    arr = np.asarray(dst.convert("RGB")).astype(np.float32)
    h = arr.shape[0]
    ramp = np.clip((np.arange(h) - (GROUND_Y - 24)) / 34.0, 0, 1)[:, None, None]
    arr = arr * (1.0 + ramp * (ratio[None, None, :] - 1.0))
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def hcat_blend(a, b, blend):
    """Concatenate two bands, cross-fading the overlap so the join has no edge."""
    A = np.asarray(a).astype(np.float32)
    B = np.asarray(b).astype(np.float32)
    n = int(min(blend, A.shape[1], B.shape[1]))
    if n <= 0:
        return Image.fromarray(np.concatenate([A, B], axis=1).astype(np.uint8))
    w = A.shape[1] + B.shape[1] - n
    out = np.zeros((A.shape[0], w, A.shape[2]), np.float32)
    out[:, :A.shape[1] - n] = A[:, :A.shape[1] - n]
    t = np.linspace(0.0, 1.0, n, endpoint=False)[None, :, None]
    out[:, A.shape[1] - n:A.shape[1]] = A[:, A.shape[1] - n:] * (1.0 - t) + B[:, :n] * t
    out[:, A.shape[1]:] = B[:, n:]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def wrap_blend(im, n):
    """Fade the texture's head into its tail so the tileSprite loop has no seam.
    Only for the continuous bands (pavement, kerb, asphalt); the building bands
    carry lettering that must not be doubled."""
    A = np.asarray(im).astype(np.float32)
    n = int(min(n, A.shape[1] // 3))
    if n <= 0:
        return im
    t = np.linspace(0.0, 1.0, n, endpoint=False)[None, :, None]
    A = A.copy()
    A[:, :n] = A[:, -n:] * (1.0 - t) + A[:, :n] * t
    return Image.fromarray(np.clip(A, 0, 255).astype(np.uint8))


def band_from(parts, y0, y1, top, scroll, mirror, name, key=False, note=""):
    h = y1 - y0
    im = parts[0].crop((0, y0, parts[0].width, y1))
    for p in parts[1:]:
        im = hcat_blend(im, p.crop((0, y0, p.width, y1)), int(round(BLEND * SCALE / 2)))
    if key:
        im = key_sky(im)
    else:
        im = sharpen(im, 1.0, 60)
    out_w = im.width * SCALE
    im = im.resize((out_w, h * SCALE), Image.LANCZOS)
    if name == "far":
        haze = Image.new("RGB", im.size, (198, 224, 244))
        im = Image.blend(im.convert("RGB"), haze, 0.34)
    loop_px = {"foreground": 380, "ground": 130}.get(name, 0)
    if loop_px and not mirror:
        im = wrap_blend(im, loop_px)
    if mirror:
        flip = im.transpose(Image.FLIP_LEFT_RIGHT)
        o = Image.new(im.mode, (out_w * 2, im.height))
        o.paste(im, (0, 0))
        o.paste(flip, (out_w, 0))
        im = o
    path = os.path.join(PLATES, f"{name}.png")
    im.save(path, optimize=True)
    return {"path": path, "top": top, "height": h, "scroll": scroll,
            "mirror": bool(mirror), "w": im.width, "h": im.height, "note": note}


def main():
    os.makedirs(PLATES, exist_ok=True)
    p_top = P1["panel"][0] - 51
    p_bot = P1["panel"][1] - 51

    full1, k1, off1 = prep(P1)
    full2, k2, off2 = prep(P2, ref=full1)
    full2 = match_road(full2, full1)

    pan1 = find_panels(load(P1["path"]), P1["panel"], 9)
    pan2 = find_panels(load(P2["path"]), P2["panel"], 7)

    # the two panoramas are cross-faded where they meet, so a board painted
    # before the join is half-dissolved into the other street. Paint them on the
    # joined plate instead, at design coordinates, and keep every board clear of
    # the one beside it: two names never overlap and none is ever ghosted.
    n_blend = int(round(BLEND * SCALE / 2))
    w1 = full1.width
    joined = hcat_blend(full1, full2, n_blend)
    y1a = int(round(P1["panel"][0] * k1 + off1)) + 2
    y1b = int(round(P1["panel"][1] * k1 + off1)) - 2
    y2a = int(round(P2["panel"][0] * k2 + off2)) + 2
    y2b = int(round(P2["panel"][1] * k2 + off2)) - 2
    items = [((int(round(a * k1)) + 2, y1a, int(round(b * k1)) - 2, y1b), BOARDS[i])
             for i, (a, b) in enumerate(pan1)]
    items += [((int(round(a * k2)) + 2 + w1 - n_blend, y2a,
                int(round(b * k2)) - 2 + w1 - n_blend, y2b), BOARDS[o])
              for (a, b), o in zip(pan2, [4, 5, 6, 7, 8, 0, 1])]
    placed = lay_boards(items, gap=14, limit=joined.width)
    paint_design(joined, [p[0] for p in placed], [p[1] for p in placed])

    parts = [joined]
    layers = {}
    layers["far"] = band_from([load(NILE)], 0, int(load(NILE).height * 0.80), 0, 0.16, True,
                              "far", note="Nile sky + Cairo Tower + 6th October bridge")
    layers["blocks"] = band_from(parts, 0, p_top, 0, 0.32, False, "blocks", key=True,
                                 note="street rooflines + facades, sky keyed, two plates")
    layers["street"] = band_from(parts, p_top, GROUND_Y - 42, p_top, 0.72, False, "street",
                                 note="sign band + awnings + shopfronts, two plates")
    layers["ground"] = band_from(parts, GROUND_Y - 42, GROUND_Y, GROUND_Y - 42, 1.00, False,
                                 "ground", note="pavement + striped kerb")
    layers["foreground"] = band_from(parts, GROUND_Y, DESIGN_H, GROUND_Y, 1.00, False,
                                     "foreground", note="asphalt")

    sky_px = load(P1["path"]).getpixel((30, 6))
    manifest = {"scale": SCALE, "design": [DESIGN_W, DESIGN_H], "loop": joined.width,
                "sky": "#%02x%02x%02x" % sky_px, "layers": layers,
                "sources": [os.path.basename(P1["path"]), os.path.basename(P2["path"]), os.path.basename(NILE)]}
    with open(os.path.join(PLATES, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)

    js = "/* generated by tools/build_plate_stage.py - the owner's plates as stage 1 */\n"
    js += "window.PLATES = " + json.dumps({
        "active": True, "scale": SCALE, "skyColor": manifest["sky"],
        "layers": {n: {"key": "pl_" + n, "path": v["path"], "top": v["top"],
                       "height": v["height"], "scroll": v["scroll"]}
                   for n, v in layers.items()}
    }, ensure_ascii=False, indent=1) + ";\n"
    open("src/plates.js", "w", encoding="utf-8").write(js)

    # preview: first screen, then the join, side by side
    for tag, x0 in (("a", 0), ("b", max(0, joined.width - 640))):
        canvas = Image.new("RGB", (DESIGN_W, DESIGN_H), sky_px)
        for name in ["far", "blocks", "street", "ground", "foreground"]:
            L = layers[name]
            im = Image.open(L["path"]).convert("RGBA").crop(
                (x0 * SCALE, 0, (x0 + DESIGN_W) * SCALE, L["height"] * SCALE)).resize(
                (DESIGN_W, L["height"]), Image.LANCZOS)
            canvas.paste(im, (0, L["top"]), im)
        canvas.save(f"/downloads/plate-stage1-{tag}.png")
    for n, v in layers.items():
        print(f"{n:11s} top {v['top']:3d} h {v['height']:3d} scroll {v['scroll']:0.2f} "
              f"mirror {int(v['mirror'])} {v['w']}x{v['h']}")
    print("plate1 panels", pan1)
    print("plate2 panels", pan2, "k2", round(k2, 3))


if __name__ == "__main__":
    main()
