#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حرب إمبابة — لوحة لكل مرحلة من لوحات المستخدم نفسه
One backdrop per stage from the owner's own generated plates.

Stage 1 keeps the two-plate set built by tools/build_plate_stage.py. Stages 2-5
each take one of his new panoramas. Every plate is brought to the same design
scale by putting its shop-sign band on design row 398 and its asphalt on 604, so
the kerb and road run at the same height in every stage and the tank stands on
the same line.

Each plate is mirrored into a two-panorama loop: the mirror seam and the tile
wrap are both continuous by construction, and the Arabic boards are painted
AFTER the mirror, so no lettering is ever reversed.

Boards go on the plate's own blank sign panels (rects measured per plate), in a
different order for every stage, with the shop names that belong to that street.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_plate_stage as B

DESIGN_W, DESIGN_H = 1280, 720
GROUND_Y = 604
SCALE = 2
OUT = "assets/scenery/plates"
AR_FONT = B.AR_FONT

# ---------------------------------------------------------------- stage 2-5
# panel/asphalt are native rows; rects are native (x0, y0, x1, y1) blank panels.
STAGES = [
    dict(id="warraq", key="s2",
         path="assets/plates/raw/stage2_nile_bridge.png", crop=None,
         panel=(456, 500), asphalt=671,
         rects=[(1066, 452, 1165, 478),
                (1453, 474, 1602, 506),
                (1800, 371, 1882, 411)],
         boards=[("كافيتريا الوراق", "#123f6b", "#ffe9a8", "مشروبات وشيشة"),
                 ("أسماك بحري", "#1d4a37", "#f6e6c8", "طازة كل يوم"),
                 ("مرسى المراكب", "#6b4a12", "#ffeeb8", "رحلات النيل")]),
    dict(id="bashtil", key="s3",
         path="assets/plates/raw/stage3_watertower.png", crop=None,
         panel=(385, 425), asphalt=641,
         rects=[(883, 381, 1096, 421),
                (1250, 381, 1431, 422),
                (1520, 392, 1618, 431),
                (1687, 364, 1896, 404)],
         boards=[("حلواني بشتيل", "#6b4a12", "#ffeeb8", "حلويات شرقية"),
                 ("بقالة بشتيل", "#7a1f1f", "#f7e7c6", "بضاعة بلدي"),
                 ("فول وفلافل", "#1d4a37", "#f6e6c8", "من ٩ ص لـ ٥ م"),
                 ("صيدلية", "#123f6b", "#ffe9a8", "خدمة ٢٤ ساعة")]),
    dict(id="attaba", key="s4",
         path="assets/plates/raw/stage4_cairo_tower.png", crop=None,
         panel=(409, 442), asphalt=677,
         rects=[(1410, 405, 1626, 443),
                (1691, 415, 1884, 446),
                (1180, 400, 1395, 440)],
         boards=[("قهوة العتبة", "#1d4a37", "#f6e6c8", "شاي وقهوة"),
                 ("مكتبة العتبة", "#123f6b", "#ffe9a8", "كتب وأدوات"),
                 ("أحذية العتبة", "#2b2f2a", "#efd39a", "جزم رجالي")]),
    dict(id="munira", key="s5",
         path="assets/plates/raw/stage5_dense_street.png", crop=(38, 11),
         panel=(400, 470), asphalt=670,
         rects=[(229, 406, 482, 474),
                (711, 394, 962, 467),
                (1068, 407, 1323, 473),
                (1457, 400, 1585, 468),
                (1734, 414, 1973, 477)],
         boards=[("سوق المنيرة", "#123f6b", "#ffe9a8", "خضار وفاكهة"),
                 ("جزارة المنيرة", "#7a1f1f", "#f7e7c6", "لحمة بلدي"),
                 ("عطارة المنيرة", "#3a2a5a", "#f2e2ff", "توابل وأعشاب"),
                 ("كشري المنيرة", "#8b1f1c", "#f8e4b6", "من ١٩٦٣"),
                 ("موبايلات", "#123f6b", "#ffe9a8", "صيانة واكسسوار")]),
]


def prep2(cfg):
    """Bring a plate to design space: sign band on 398, asphalt on 604.
    Above the plate its own top row is stretched to the frame top, below it the
    last rows of asphalt are stretched down, so no fill colour ever shows."""
    plate = B.load(cfg["path"])
    p0 = cfg["panel"][0]
    k = (B.P1["asphalt"] - B.P1["panel"][0]) / float(cfg["asphalt"] - p0)
    im = plate.resize((int(round(plate.width * k)), int(round(plate.height * k))), Image.LANCZOS)
    im = B.sharpen(im, 1.5 if k > 1.2 else 1.0, 105 if k > 1.2 else 55)
    off = (B.P1["panel"][0] - 51) - p0 * k
    o = int(round(off))
    canvas = Image.new("RGB", (im.width, DESIGN_H), (130, 190, 235))
    if o > 0:
        # stretch the plate's own sky upward, sampled a few rows in so a
        # magenta strip or its soft edge can never be smeared up the frame
        sc = im.getpixel((6, min(8, im.height - 1)))
        canvas.paste(Image.new("RGB", (im.width, o + 2), sc), (0, 0))
        canvas.paste(im, (0, o))
        # feather the flat sky into the plate's own sky so the join is not a line
        if o > 16:
            a = np.asarray(canvas.crop((0, o - 14, im.width, o + 14))).astype(np.float32)
            t = np.linspace(0.0, 1.0, 28)[:, None, None]
            base = np.asarray(Image.new("RGB", (im.width, 28), sc)).astype(np.float32)
            canvas.paste(Image.fromarray(np.clip(base * (1 - t) + a * t, 0, 255).astype(np.uint8)), (0, o - 14))
    elif o < 0:
        canvas.paste(im.crop((0, -o, im.width, im.height)), (0, 0))
    else:
        canvas.paste(im, (0, 0))
    y_end = o + im.height
    if 0 < y_end < DESIGN_H:
        # the near road below the plate: carry each column's own asphalt tone
        # downward, deeper into shadow, with a breath of grain. A mirrored strip
        # here would repeat the kerb stripes back at the player.
        # tone for the near road comes from the plate's own last rows, which are
        # its asphalt, so the fill can never inherit the empty canvas colour
        tail = im.crop((0, max(0, im.height - 10), im.width, im.height))
        col = np.asarray(tail).astype(np.float32).mean(0)      # (w, 3), per column
        h = DESIGN_H - y_end + 14
        g = np.linspace(1.0, 0.84, h)[:, None, None]
        fill = np.repeat(col[None, :, :], h, axis=0) * g
        rng = np.random.default_rng(7)
        fill += rng.normal(0, 2.0, fill.shape)
        fill = Image.fromarray(np.clip(fill, 0, 255).astype(np.uint8))
        ramp = Image.new("L", fill.size, 255)
        rd = ImageDraw.Draw(ramp)
        for r in range(14):
            rd.line([(0, r), (fill.width, r)], fill=255 * r // 14)
        canvas.paste(fill, (0, y_end - 12), ramp)
    # the near road sits a little deeper in shadow than the far road
    a = np.asarray(canvas).astype(np.float32)
    grad = np.linspace(1.0, 0.90, DESIGN_H - GROUND_Y)[:, None, None]
    a[GROUND_Y:] = a[GROUND_Y:] * grad
    canvas = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return canvas, k, off


def crop_magenta(im, crop):
    if not crop:
        return im
    t, b = crop
    return im.crop((0, t, im.width, im.height - b))


def paint_rects(full, rects, k, off, boards, shadow=True):
    """Paint one board into each native rect, at design scale. Thin wrapper over
    B.paint_design so the panel maths lives in one place."""
    drects = [(int(round(x0 * k)) + 2, int(round(y0 * k + off)) + 1,
               int(round(x1 * k)) - 2, int(round(y1 * k + off)) - 1)
              for (x0, y0, x1, y1) in rects]
    return B.paint_design(full, drects, boards, shadow=shadow)


def tone_road(full, target=(93.0, 80.0, 81.0)):
    """Give every stage the same asphalt tone as stage 1's matched road, ramped in
    below the kerb so the road reads the same under the tank everywhere."""
    a = np.asarray(full.crop((0, GROUND_Y, full.width, DESIGN_H)).convert("RGB")).astype(np.float32)
    m = a.reshape(-1, 3).mean(0)
    ratio = np.clip(np.array(target, np.float32) / np.maximum(m, 1.0), 0.6, 1.6)
    arr = np.asarray(full.convert("RGB")).astype(np.float32)
    h = arr.shape[0]
    ramp = np.clip((np.arange(h) - (GROUND_Y - 24)) / 34.0, 0, 1)[:, None, None]
    arr = arr * (1.0 + ramp * (ratio[None, None, :] - 1.0))
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def mirror_loop(im):
    """plate + its mirror: seamless at the mirror seam and at the tile wrap."""
    o = Image.new(im.mode, (im.width * 2, im.height))
    o.paste(im, (0, 0))
    o.paste(im.transpose(Image.FLIP_LEFT_RIGHT), (im.width, 0))
    return o


def band(full, y0, y1, top, scroll, name, out_dir, key=False, mirror=True,
         blur=0.0, haze=0.0, sc=None):
    sc = sc or SCALE
    h = y1 - y0
    im = full.crop((0, y0, full.width, y1))
    if key:
        im = B.key_sky(im)
    else:
        im = B.sharpen(im, 1.0, 60)
    im = im.resize((int(round(im.width * sc)), int(round(h * sc))), Image.LANCZOS)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur * sc))
    if haze:
        solid = Image.new("RGB", im.size, (198, 224, 244))
        im = Image.blend(im.convert("RGB"), solid, haze)
    loop_px = {"foreground": 380, "ground": 130}.get(name, 0)
    if loop_px and not mirror:
        im = B.wrap_blend(im, loop_px)
    if mirror:
        im = mirror_loop(im)
    path = os.path.join(out_dir, f"{name}.png")
    if im.mode == "RGB":
        im.quantize(colors=256, method=Image.MEDIANCUT, dither=Image.NONE).save(path, optimize=True)
    else:
        try:
            im.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.NONE).save(path, optimize=True)
        except Exception:
            im.save(path, optimize=True)
    return {"path": path, "top": top, "height": h, "scroll": scroll}


def build_stage(cfg):
    out_dir = os.path.join(OUT, cfg["key"])
    os.makedirs(out_dir, exist_ok=True)
    plate = crop_magenta(B.load(cfg["path"]), cfg["crop"])
    trim = cfg.get("trim_bottom", 45)
    if trim:
        plate = plate.crop((0, 0, plate.width, plate.height - trim))
    src = os.path.join("assets/plates/raw", os.path.basename(cfg["path"])[:-4] + "_work.png")
    plate.save(src)

    dy = cfg["crop"][0] if cfg["crop"] else 0
    c = dict(path=src, panel=(cfg["panel"][0] - dy, cfg["panel"][1] - dy),
             asphalt=cfg["asphalt"] - dy)
    rects = [(x0, y0 - dy, x1, y1 - dy) for (x0, y0, x1, y1) in cfg["rects"]]
    full, k, off = prep2(c)                        # sign band -> 398, asphalt -> 604
    full = tone_road(full)
    full = mirror_loop(full)
    sc = round(min(SCALE, 8000.0 / full.width), 2)
    W = full.width // 2
    half = len(cfg["rects"])
    order = cfg["boards"]
    # left half: the plate's own order; right half: the same boards, rotated, so
    # the mirrored half is not a carbon copy of the first
    paint_rects(full, rects, k, off, order)
    rot = order[1:] + order[:1]
    paint_rects(full, [(x0 + W, y0, x1 + W, y1) for (x0, y0, x1, y1) in rects],
                k, off, rot)

    p_top = B.P1["panel"][0] - 51
    layers = {}
    # the sky above the plate is a stretched copy of its top rows; keep that for
    # the backdrop but flatten it in the far layer, where a bright column would
    # smear into a plume and then be mirrored into two
    layers["far"] = band(full, 0, p_top, 0, 0.16, "far", out_dir, blur=3.2, haze=0.42, mirror=False, sc=sc)
    layers["blocks"] = band(full, 0, p_top, 0, 0.32, "blocks", out_dir, key=True, mirror=False, sc=sc)
    layers["street"] = band(full, p_top, GROUND_Y - 42, p_top, 0.72, "street", out_dir, mirror=False, sc=sc)
    # one road for the whole game: stage 1's own kerb and asphalt, already
    # tone-matched and loop-faded, so every stage drives on the same surface
    for n, top, h in (("ground", GROUND_Y - 42, 42), ("foreground", GROUND_Y, DESIGN_H - GROUND_Y)):
        src = os.path.join(OUT, f"{n}.png")
        dst = os.path.join(out_dir, f"{n}.png")
        base = Image.open(src)
        if abs(sc - SCALE) > 1e-6:
            base = base.resize((int(round(base.width * sc / SCALE)),
                                int(round(base.height * sc / SCALE))), Image.LANCZOS)
        base.save(dst, optimize=True)
        layers[n] = {"path": dst, "top": top, "height": h, "scroll": 1.00}

    sky = plate.getpixel((4, 4)) if cfg["crop"] is None else plate.getpixel((4, 4))
    out = {"skyColor": "#%02x%02x%02x" % sky[:3], "scale": sc, "layers": {}}
    for n, v in layers.items():
        out["layers"][n] = {"key": f"pl_{cfg['key']}_{n}", "path": v["path"],
                            "top": v["top"], "height": v["height"], "scroll": v["scroll"]}
    print(f"{cfg['id']:8s} k {k:0.3f} off {off:6.1f} scale {sc} loop {full.width} design px, "
          f"{half} boards/half, sky {out['skyColor']}")
    return out


def preview(stage_layers, tag):
    sky = stage_layers["skyColor"]
    canvas = Image.new("RGB", (DESIGN_W, DESIGN_H), sky)
    for name in ["far", "blocks", "street", "ground", "foreground"]:
        L = stage_layers["layers"][name]
        sc = stage_layers.get("scale", SCALE)
        src = Image.open(L["path"])
        im = src.convert("RGBA").crop(
            (0, 0, min(src.width, int(DESIGN_W * sc)), int(L["height"] * sc))).resize(
            (DESIGN_W, L["height"]), Image.LANCZOS)
        canvas.paste(im, (0, L["top"]), im)
    canvas.save(f"/downloads/stage-{tag}.png")


def main():
    stages = {}
    # stage 1 keeps the two-plate set already built
    stages["embaba"] = {"skyColor": "#219ff8", "scale": SCALE, "layers": {
        n: {"key": "pl_" + n, "path": f"{OUT}/{n}.png", "top": t, "height": h, "scroll": s}
        for n, t, h, s in [("far", 0, 364, 0.16), ("blocks", 0, 398, 0.32),
                           ("street", 398, 164, 0.72), ("ground", 562, 42, 1.00),
                           ("foreground", 604, 116, 1.00)]}}
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    for cfg in STAGES:
        if only and cfg["id"] not in only:
            continue
        try:
            stages[cfg["id"]] = build_stage(cfg)
        except Exception:
            import traceback; traceback.print_exc(); print("FAILED", cfg["id"]); continue
        preview(stages[cfg["id"]], cfg["id"])
        sys.stdout.flush()

    if only:
        print("preview only, plates.js not rewritten")
        return
    js = "/* generated by tools/build_plate_stages.py - the owner's plates, one set per stage */\n"
    js += "window.PLATES = " + json.dumps(
        {"active": True, "scale": SCALE, "stages": stages}, ensure_ascii=False, indent=1) + ";\n"
    open("src/plates.js", "w", encoding="utf-8").write(js)
    print("wrote src/plates.js")


if __name__ == "__main__":
    main()
