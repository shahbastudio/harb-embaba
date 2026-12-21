#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
The boss: the ORIGINAL 2005 art, colour-restyled.

The 2005 final boss is a big frontal gunship hull (Images/FinalBoss/body1.jpg
plus its "_" alpha mask). It is not redrawn here — only its colours move into
the remake's palette: the grey body becomes warm gunmetal olive, the orange
dome becomes gold, the red star stays red but deepens to the palette's red.

Writes assets/vehicles/boss_orig.png (native 360x234, alpha preserved).
"""
import colorsys
import os

from PIL import Image

SRC = "/tmp/emb2/7arp_Embaba/7arp_Embaba/Images/FinalBoss"
OUT = "assets/vehicles/boss_orig.png"


def restyle(px):
    r, g, b, a = px
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    if a == 0:
        return px
    # the red star: keep it red, deepen it to the palette red
    if (h < 0.03 or h > 0.95) and s > 0.45:
        h, s, v = 0.022, 0.78, min(1.0, v * 1.02)
    # the orange dome: gold
    elif 0.03 <= h < 0.13 and s > 0.45:
        h, s, v = 0.10, 0.72, min(1.0, v * 1.04)
    # the grey hull: warm gunmetal with an olive cast
    else:
        h, s, v = 0.095, min(0.34, 0.10 + s * 0.35), v * 0.99
    # a little extra contrast so it reads against the street
    v = min(1.0, max(0.0, (v - 0.5) * 1.08 + 0.5))
    rr, gg, bb = colorsys.hsv_to_rgb(h, s, v)
    return (int(rr * 255), int(gg * 255), int(bb * 255), a)


def main():
    colour = Image.open(os.path.join(SRC, "body1.jpg")).convert("RGB")
    mask = Image.open(os.path.join(SRC, "body1_.png")).convert("L")
    img = colour.copy()
    img.putalpha(mask)
    out = Image.new("RGBA", img.size)
    out.putdata([restyle(p) for p in img.getdata()])
    os.makedirs("assets/vehicles", exist_ok=True)
    out.save(OUT)
    print("wrote", OUT, out.size)


if __name__ == "__main__":
    main()
