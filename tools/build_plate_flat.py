#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حرب إمبابة — كل مرحلة لوحة واحدة متصلة
One uninterrupted texture per stage: the owner's plate whole, from its own sky
down to its own pavement and its own road. Nothing is cut into bands and nothing
is substituted, so there is no tonal step where the shops meet the buildings.

The whole plate is scaled so its own asphalt line lands on the gameplay ground
line where the tank stands, then:
  - above the roofline nothing is needed (the plate starts at the frame top);
  - below its bottom edge its own asphalt is carried down, deeper into shadow;
  - the loop is one mirror build, seamless at the mirror and at the wrap.
Boards are painted into the plate's own blank sign panels before the mirror.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_plate_stage as B
import build_plate_stages as S

DESIGN_W, DESIGN_H = 1280, 720
GROUND_Y = 604
OUT = "assets/scenery/plates"


def tone_road(canvas, target=(93.0, 80.0, 81.0)):
    """Bring each plate's own asphalt to the same tone as stage 1's road, ramped
    in below the kerb, so the tank always drives on the same colour of road."""
    a = np.asarray(canvas.crop((0, GROUND_Y + 6, canvas.width, DESIGN_H)).convert("RGB")).astype(np.float32)
    m = a.reshape(-1, 3).mean(0)
    ratio = np.clip(np.array(target, np.float32) / np.maximum(m, 1.0), 0.7, 1.45)
    arr = np.asarray(canvas.convert("RGB")).astype(np.float32)
    h = arr.shape[0]
    ramp = np.clip((np.arange(h) - (GROUND_Y - 30)) / 46.0, 0, 1)[:, None, None]
    arr = arr * (1.0 + ramp * (ratio[None, None, :] - 1.0))
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))



def plain_edge(canvas, rects, k):
    """Where the loop should turn around: the flattest vertical stretch in the
    right-hand part of the plate, clear of every sign board, so the mirror join
    lands on plain wall or sky instead of cutting a shop in half."""
    a = np.asarray(canvas.convert("RGB")).astype(np.float32)
    d = np.abs(np.diff(a, axis=1)).mean(axis=(0, 2))
    ds = np.convolve(d, np.ones(41) / 41.0, mode="same")
    W = canvas.width
    forbid = np.zeros(W, bool)
    for (x0, y0, x1, y1) in rects:
        a0 = int(round(x0 * k)) - 90
        a1 = int(round(x1 * k)) + 90
        forbid[max(0, a0):min(W, a1)] = True
    lo = int(W * 0.55)
    hi = int(W * 0.99)
    best, bestv = None, 1e9
    for x in range(lo, hi):
        if forbid[x]:
            continue
        if ds[x] < bestv:
            bestv, best = ds[x], x
    if best is None:
        return W
    return best

def build(cfg):
    out_dir = os.path.join(OUT, cfg["key"])
    os.makedirs(out_dir, exist_ok=True)

    plate = S.crop_magenta(B.load(cfg["path"]), cfg["crop"])
    dy = cfg["crop"][0] if cfg["crop"] else 0
    asphalt = cfg["asphalt"] - dy
    rects = [(x0, y0 - dy, x1, y1 - dy) for (x0, y0, x1, y1) in cfg["rects"]]

    # one scale for the whole plate: its own road line onto the gameplay ground line
    k = GROUND_Y / float(asphalt)
    im = plate.resize((int(round(plate.width * k)), int(round(plate.height * k))), Image.LANCZOS)
    im = B.sharpen(im, 1.0, 55)

    canvas = Image.new("RGB", (im.width, DESIGN_H), im.getpixel((4, 4)))
    canvas.paste(im, (0, 0))

    # below the plate's bottom edge: carry its own asphalt down, in shadow
    if im.height < DESIGN_H:
        top = max(GROUND_Y + 10, im.height - 30)
        sample = canvas.crop((0, top, im.width, im.height))
        if sample.height < 6:
            sample = canvas.crop((0, max(GROUND_Y, im.height - 10), im.width, im.height))
        fill = sample.resize((im.width, DESIGN_H - im.height + 18), Image.LANCZOS)
        fill = fill.filter(ImageFilter.GaussianBlur(1.3))
        fa = np.asarray(fill).astype(np.float32)
        grad = np.linspace(1.0, 0.88, fa.shape[0])[:, None, None]
        fill = Image.fromarray(np.clip(fa * grad, 0, 255).astype(np.uint8))
        ramp = Image.new("L", fill.size, 255)
        rd = ImageDraw.Draw(ramp)
        for r in range(16):
            rd.line([(0, r), (fill.width, r)], fill=255 * r // 16)
        canvas.paste(fill, (0, im.height - 14), ramp)

    canvas = tone_road(canvas)

    # turn the loop around on a plain stretch, not through a shop front
    edge = plain_edge(canvas, rects, k)
    if edge < canvas.width - 40:
        canvas = canvas.crop((0, 0, edge, DESIGN_H))
    # boards, laid out on the finished loop. The mirrored half's boards go where
    # the mirror actually puts those panels (2W - x); the old x + W landed them
    # off their panels and on top of the left half's shops. Every board is kept
    # clear of its neighbour and of the loop wrap, so no name is covered or
    # doubled.
    W = canvas.width
    full = Image.new("RGB", (W * 2, DESIGN_H))
    full.paste(canvas, (0, 0))
    full.paste(canvas.transpose(Image.FLIP_LEFT_RIGHT), (W, 0))
    n = len(cfg["boards"])
    dr = [(int(round(x0 * k)) + 2, int(round(y0 * k)) + 1,
           int(round(x1 * k)) - 2, int(round(y1 * k)) - 1)
          for (x0, y0, x1, y1) in rects]
    dr = [r for r in dr if r[2] - r[0] >= 40 and r[3] - r[1] >= 16 and r[2] <= W]
    rot = cfg["boards"][1:] + cfg["boards"][:1]
    items = [((a, b, c, d), cfg["boards"][i % n]) for i, (a, b, c, d) in enumerate(dr)]
    items += [((2 * W - c, b, 2 * W - a, d), rot[i % n]) for i, (a, b, c, d) in enumerate(dr)]
    placed = B.lay_boards(items, gap=16, limit=2 * W)
    B.paint_design(full, [p[0] for p in placed], [p[1] for p in placed])
    print(f"{cfg['id']:8s} boards {len(dr)}/half, {len(placed)} placed of {len(items)}")

    sc = round(min(2.0, 8000.0 / full.width), 2)
    tex = full.resize((int(round(full.width * sc)), int(round(full.height * sc))), Image.LANCZOS)
    path = os.path.join(out_dir, "flat.png")
    tex.save(path, optimize=True)
    sky = canvas.getpixel((6, 6))
    print(f"{cfg['id']:8s} k {k:0.3f} plate {im.width}x{im.height} loop {full.width} "
          f"tex {tex.width}x{tex.height} scale {sc} {os.path.getsize(path)//1024}KB")
    return {"skyColor": "#%02x%02x%02x" % sky[:3], "scale": sc,
            "layers": {"flat": {"key": f"pl_{cfg['key']}_flat", "path": path,
                                "top": 0, "height": DESIGN_H, "scroll": 1.0}}}


def main():
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    stages = {}
    base = os.path.join(OUT, "..", "..")
    # stage 1 keeps the layered set it already has
    stages["embaba"] = {"skyColor": "#219ff8", "scale": 2, "layers": {
        n: {"key": "pl_embaba_" + n, "path": f"{OUT}/{n}.png", "top": t, "height": h, "scroll": s}
        for n, t, h, s in [("far", 0, 364, 0.16), ("blocks", 0, 398, 0.32),
                           ("street", 398, 164, 0.72), ("ground", 562, 42, 1.00),
                           ("foreground", 604, 116, 1.00)]}}
    for cfg in S.STAGES:
        if only and cfg["id"] not in only:
            # keep the set already on disk so plates.js stays complete
            path = os.path.join(OUT, cfg["key"], "flat.png")
            if os.path.exists(path):
                sc = round(min(2.0, 8000.0 / 2000.0), 2)
                stages[cfg["id"]] = {"skyColor": "#259afc", "scale": sc, "layers": {
                    "flat": {"key": f"pl_{cfg['key']}_flat", "path": path, "top": 0,
                             "height": DESIGN_H, "scroll": 1.0}}}
            continue
        stages[cfg["id"]] = build(cfg)
        sys.stdout.flush()

    js = "/* generated by tools/build_plate_flat.py - one whole plate per stage */\n"
    js += "window.PLATES = " + json.dumps(
        {"active": True, "scale": 2, "stages": stages}, ensure_ascii=False, indent=1) + ";\n"
    open("src/plates.js", "w", encoding="utf-8").write(js)
    print("wrote src/plates.js")


if __name__ == "__main__":
    main()
