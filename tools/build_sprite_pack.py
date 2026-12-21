#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حرب إمبابة — تقطيع ورقة السبرايتس
Cut the owner's magenta sprite sheet into game-ready pieces.

  * magenta key with a real despill: the JPEG fringe is un-composited, not just
    hidden, so no pink halo survives on a bright road
  * the tank is split at its deck line into hull + turret, because the game
    rotates the turret to aim; the ring pivot and the barrel length are measured
    so the muzzle still lands where the shots come from
  * the helicopter replaces the old one at the same footprint
  * the explosion still is expanded into the 20-frame sheet the game animates
"""
import json, os
import numpy as np
from scipy import ndimage
from PIL import Image

SRC = "/downloads/image-823bc320.jpg"
OUT_V = "assets/vehicles"
SHEETS = "assets/sheets"

HULL_W = 216.0                 # display px: matches the old tank's overall height
BARREL = None                  # measured from the art, reported to the game
HELI_W = 186.0                 # 360 * 1.55/3
ART = 1.7
K = ART / 3.0                  # texture px -> display px


def cut(path):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g                       # magenta-ness
    lo, hi = 30.0, 140.0
    alpha = np.clip(1.0 - (m - lo) / (hi - lo), 0.0, 1.0)
    alpha = ndimage.gaussian_filter(alpha, 0.6)
    # un-composite against the magenta background: F = (C - (1-a)*B) / a
    aa = np.clip(alpha, 1e-3, 1.0)[..., None]
    bg = np.array([255.0, 0.0, 255.0])
    f = np.clip((a - (1.0 - aa) * bg) / aa, 0, 255)
    out = np.dstack([f, (alpha * 255.0)]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def components(img, min_area=8000):
    al = np.asarray(img)[..., 3]
    lab, n = ndimage.label(al > 40)
    boxes = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < min_area:
            continue
        boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    boxes.sort(key=lambda t: t[0])
    return [img.crop(bx) for bx in boxes]


def fit_w(im, w):
    return im.resize((int(round(w)), max(1, int(round(im.height * w / im.width)))), Image.LANCZOS)


def split_tank(tank):
    """Deck line = the row where the silhouette jumps out to hull width."""
    al = np.asarray(tank)[..., 3] > 60
    # the hull's rear block starts where the silhouette reaches its full left edge
    lefts = []
    for y in range(al.shape[0]):
        xs = np.where(al[y])[0]
        lefts.append(999 if not len(xs) else xs.min())
    lefts = np.array(lefts)
    deck = int(np.argmax(lefts < lefts.min() + 12))
    pad = 3
    turret = tank.crop((0, 0, tank.width, min(tank.height, deck + pad)))
    hull = tank.crop((0, max(0, deck - pad), tank.width, tank.height))
    tb = turret.split()[3].getbbox()
    turret = turret.crop(tb)
    hb = hull.split()[3].getbbox()
    hull = hull.crop(hb)
    return hull, turret, deck


def main():
    sheet = cut(SRC)
    parts = components(sheet)
    print("components", len(parts), [p.size for p in parts])
    tank, heli, boom = parts[0], parts[1], parts[2]

    hull, turret, deck = split_tank(tank)
    hull_out = fit_w(hull, HULL_W / K)
    hull_out.save(os.path.join(OUT_V, "art_tank_hull.png"))

    t = np.asarray(turret)[..., 3] > 60
    tip_x = np.where(t.any(0))[0].max()
    # the ring is the centre of the turret body: median span centre above the deck
    cs = []
    for y in range(0, max(4, t.shape[0] - 24), 2):
        xs = np.where(t[y])[0]
        if len(xs):
            cs.append((xs.min() + xs.max()) / 2.0)
    ring_x = float(np.median(cs))
    s_tank = HULL_W / tank.width
    s = s_tank / K                                    # sprite px -> texture px
    tur_out = turret.resize((int(round(turret.width * s)), int(round(turret.height * s))), Image.LANCZOS)
    tur_out.save(os.path.join(OUT_V, "art_tank_turret.png"))
    ring_fx = ring_x / turret.width
    ring_fy = 1.0
    muzzle_px = (tip_x - ring_x) * s_tank
    print("turret", tur_out.size, "ring", round(ring_fx, 3), "muzzle", round(muzzle_px, 1))

    heli_out = fit_w(heli, HELI_W / K)
    heli_out.save(os.path.join(OUT_V, "art_heli.png"))

    fw = 160
    strip = Image.new("RGBA", (fw * 20, fw), (0, 0, 0, 0))
    for i in range(20):
        t01 = i / 19.0
        sc = 0.42 + 0.72 * (1 - (1 - min(1.0, t01 * 1.9)) ** 2)
        al = 1.0 if t01 < 0.62 else max(0.0, 1 - (t01 - 0.62) / 0.38)
        w = max(1, int(fw * sc))
        bb = boom.resize((w, max(1, int(round(boom.height * w / boom.width)))), Image.LANCZOS)
        a = np.asarray(bb).astype(np.float32)
        a[..., 3] *= al
        bb = Image.fromarray(a.astype(np.uint8), "RGBA")
        fr = Image.new("RGBA", (fw, fw), (0, 0, 0, 0))
        fr.paste(bb, ((fw - bb.width) // 2, (fw - bb.height) // 2), bb)
        strip.paste(fr, (i * fw, 0))
    strip.save(os.path.join(SHEETS, "explosion.png"))

    meta = {"ring_fx": round(float(ring_fx), 4), "ring_fy": ring_fy,
            "muzzle_px": round(float(muzzle_px), 1),
            "hull": hull_out.size, "turret": tur_out.size, "heli": heli_out.size,
            "deck": int(deck)}
    json.dump(meta, open(os.path.join(OUT_V, "pack.json"), "w"), indent=1)
    heli_scale = round((HELI_W / heli_out.width) * 3.0, 3)
    js = ("/* generated by tools/build_sprite_pack.py - the owner's sprite sheet */\n"
          "window.SPRITEPACK = " + json.dumps({
              "active": True,
              "hull": "art_tank_hull", "turret": "art_tank_turret", "heli": "art_heli",
              "ringFx": round(float(ring_fx), 4), "ringFy": 1.0,
              "muzzlePx": round(float(muzzle_px), 1),
              "heliScale": heli_scale,
          }) + ";\n")
    open("src/spritepack.js", "w", encoding="utf-8").write(js)
    print(js)
    print(json.dumps(meta))

    bg = Image.open("assets/scenery/plates/foreground.png").convert("RGBA").crop((0, 0, 1500, 480))
    for i, p in enumerate([hull_out, tur_out, heli_out, boom]):
        px = 20 + (i % 2) * 720
        py = 20 + (i // 2) * 230
        bg.paste(p, (px, py), p)
    bg.save("/downloads/sprite-cut-check.png")


if __name__ == "__main__":
    main()
