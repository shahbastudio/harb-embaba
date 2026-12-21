#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حرب إمبابة — scenery for stage one, ميدان إمبابة.

Eight layers, painted back to front, each exported at 3x:

  sky        0..720   the late sun, lit cloud, birds
  far      150..450   the Nile, كوبري إمبابة, silos, feluccas, haze
  blocks   240..640   two rows of shaabi blocks, rooftops, wall painting
  street   430..610   the shop row: every shop different (art_shops.py)
  clutter  548..638   pavement props in front of the shop row
  ground   604..724   asphalt, tyres, road paint
  foreground 656..720 the near kerb
  overhead   0..280   cables, palm fronds, a near awning: occlusion

The street, clutter and overhead strips fill 1280 exactly, so they tile
without mirroring and no lettering is ever reversed.

Researched from ar.wikipedia إمبابة / كوبري إمبابة, tadamun.co, merip.org.
"""
import json
import math
import os
import random

import art_common as A
from art_common import C, W, SCALE, AWN, rnd, pick, head
import art_shops as A_S
import art_cairo as AC
from art_shops import shop_row, SHOP_B

OUT = "assets/scenery"


# ------------------------------------------------------------------ sky
def sky():
    return AC.sky()


def far():
    return AC.far()


def window(x, y, w, h, lit=False, shutter=False, shade=None):
    out = [f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{shade or C["glass"]}"/>']
    if lit:
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{C["glassLit"]}" opacity="0.9"/>')
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h*0.4:.1f}" fill="{C["glassLit2"]}" opacity="0.5"/>')
    else:
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h*0.34:.1f}" fill="{C["waterHi"]}" opacity="0.16"/>')
    if shutter:
        out.append(f'<rect x="{x-1.2:.1f}" y="{y-0.6:.1f}" width="{w+2.4:.1f}" height="{h*0.42:.1f}" '
                   f'fill="{pick([C["greenDk"], C["teal"], C["blue"], C["wood"]])}" opacity="0.85"/>')
        out.append(f'<rect x="{x-1.2:.1f}" y="{y-0.6:.1f}" width="{w+2.4:.1f}" height="0.8" fill="#000" opacity="0.2"/>')
    return "".join(out)


def building(x, w, hgt, base, body, seed, back=False):
    return AC.building(x, w, hgt, base, body, seed, back)


def blocks():
    """Band 240..640: a hazy back row, then the near row the street sits under."""
    h, base = 460, 260
    g = [head(W, h)]
    # back row, lighter and lower
    random.seed(21)
    bodies = [C["plaster2"], C["concrete"], C["plaster"], C["brick4"], "#c8b294", "#bfa47f"]
    x = -10
    i = 0
    while x < W:
        w = rnd(48, 92)
        if x < 660 and x + w > 300:      # keep the vista to the bridge open
            x = 660
            continue
        hgt = rnd(84, 138)
        g.append(building(x, w, hgt, base - 24, pick(bodies), 400 + i, back=True))
        x += w + rnd(1, 6)
        i += 1
    g.append(f'<rect x="0" y="0" width="{W}" height="{h}" fill="{C["haze"]}" opacity="0.07"/>')
    # the buildings throw a shadow down onto the shop row below them
    g.append(f'<defs><linearGradient id="blockshadow" x1="0" y1="0" x2="0" y2="1">'
             f'<stop offset="0.72" stop-color="#2a1608" stop-opacity="0"/>'
             f'<stop offset="1" stop-color="#2a1608" stop-opacity="0.30"/></linearGradient></defs>')
    g.append(f'<rect x="0" y="{h*0.72:.0f}" width="{W}" height="{h*0.28:.0f}" fill="url(#blockshadow)"/>')
    # near row
    random.seed(22)
    bodies = [C["brick"], C["brick2"], C["brick3"], C["plaster"], C["plaster2"], C["plaster3"],
              C["concrete"], "#9c5f3e", "#b0703f", "#c9a271", "#b98a5e", "#a8613f", "#d6c09a",
              "#5f8a80", "#4a6f8d", "#b08a84", "#8a7f5c", "#c39a6a"]
    x = -12
    i = 0
    while x < W:
        w = rnd(52, 104)
        if x < 650 and x + w > 320:
            x = 650
            continue
        rr = random.random()
        hgt = (rnd(132, 176) if rr < 0.40 else
               (rnd(176, 198) if rr < 0.62 else
                (rnd(96, 132) if rr < 0.88 else rnd(64, 96))))
        g.append(building(x, w, hgt, base, pick(bodies), 100 + i))
        x += w + rnd(1, 4)
        i += 1
    # the open vista towards the bridge: a low corniche wall with gateways and
    # a couple of small houses, so the gap is a view and not an empty slab
    random.seed(77)
    wallc = "#b49b76"
    g.append(f'<rect x="300" y="{base-40}" width="372" height="40" fill="{wallc}"/>')
    # coursed stone and a grubby base: a wall, not a slab
    for r in range(7):
        yy = base - 40 + r * 6
        for i in range(0, 372, 40):
            off = 20 if r % 2 else 0
            g.append(f'<rect x="{300+i+off}" y="{yy}" width="38" height="5.4" fill="{pick(["#d3bb96", "#bda57f", "#c6ae88"])}" opacity="0.5"/>')
            g.append(f'<rect x="{300+i+off}" y="{yy+5.4}" width="38" height="0.7" fill="#5b4a34" opacity="0.18"/>')
    g.append(f'<rect x="300" y="{base-40}" width="372" height="3" fill="#ffffff" opacity="0.34"/>')
    g.append(f'<rect x="300" y="{base-40}" width="372" height="1" fill="#fff" opacity="0.5"/>')
    g.append(f'<rect x="300" y="{base-14}" width="372" height="14" fill="#3a2a18" opacity="0.30"/>')
    g.append(f'<rect x="300" y="{base-26}" width="372" height="14" fill="#3a2a18" opacity="0.14"/>')
    # a railing along the top of it, so it reads as the corniche
    g.append(f'<rect x="300" y="{base-42}" width="372" height="1.6" fill="{C["metal"]}" opacity="0.8"/>')
    for i in range(0, 372, 11):
        g.append(f'<rect x="{300+i}" y="{base-41}" width="1" height="6" fill="{C["metal"]}" opacity="0.6"/>')
    for i in range(5):
        ax = 318 + i * 74
        g.append(f'<path d="M{ax} {base-6} v-16 a10 10 0 0 1 20 0 v16 Z" fill="#4a3220" opacity="0.85"/>')
        g.append(f'<path d="M{ax} {base-22} a10 10 0 0 1 20 0" fill="none" stroke="{C["plaster3"]}" stroke-width="1.6" opacity="0.55"/>')
        g.append(f'<rect x="{ax}" y="{base-24}" width="20" height="3" fill="#000" opacity="0.18"/>')
    g.append(f'<rect x="300" y="{base-58}" width="372" height="7" fill="{C["concrete"]}"/>')
    g.append(f'<rect x="300" y="{base-58}" width="372" height="1.6" fill="#ffffff" opacity="0.28"/>')
    for hx in (352, 512, 604):
        hh = rnd(26, 40)
        g.append(f'<rect x="{hx}" y="{base-58-hh}" width="{rnd(44,62):.0f}" height="{hh+8}" fill="{pick([C["plaster"], C["plaster2"], C["concrete"]])}"/>')
    # a stair down the embankment and a kiosk at the foot of it
    for k in range(6):
        g.append(f'<rect x="{600+k*4}" y="{base-44+k*4}" width="{30-k*4}" height="4" fill="#d3bd98"/>')
        g.append(f'<rect x="{600+k*4}" y="{base-40+k*4}" width="{30-k*4}" height="1" fill="#000" opacity="0.16"/>')
    g.append(f'<rect x="352" y="{base-30}" width="34" height="30" fill="{C["teal"]}"/>')
    g.append(f'<rect x="352" y="{base-30}" width="34" height="2.6" fill="#ffffff" opacity="0.28"/>')
    g.append(f'<rect x="356" y="{base-24}" width="26" height="10" fill="{C["glassLit"]}" opacity="0.6"/>')
    g.append(f'<path d="M348 {base-30} l42 0 l-4 -6 l-34 0 Z" fill="{C["red"]}" opacity="0.9"/>')
    # palms standing in the gap
    g.append(A.palm(430, base - 30, 1.7))
    g.append(A.palm(628, base - 26, 1.4))

    # the sun washing the left of the street
    g.append(f'<defs><linearGradient id="sunwash" x1="0" y1="0" x2="1" y2="0">'
             f'<stop offset="0" stop-color="#ffd79a" stop-opacity="0.34"/>'
             f'<stop offset="0.42" stop-color="#ffd79a" stop-opacity="0.06"/>'
             f'<stop offset="1" stop-color="#2a1a12" stop-opacity="0.14"/></linearGradient></defs>')
    g.append(f'<rect x="0" y="0" width="{W}" height="{h}" fill="url(#sunwash)"/>')
    # wires strung between the blocks
    g.append(A.wires([0, 180, 360, 620, 900, 1120, 1280], 96, 9))
    g.append('</svg>')
    return "\n".join(g)


# ------------------------------------------------------------------ street
EMBABA_UNITS = [
    ("koshary",  "كشري أبو طارق",       126),
    ("wall",     "",                     74),
    ("foul",     "فول وفلافل البرنس",   136),
    ("door",     "",                     50),
    ("kiosk",    "كشك عم شكشك",         108),
    ("grill",    "مشويات حضرموت",       128),
    ("shutter",  "",                     70),
    ("press",    "شعبولا المكوجي",      112),
    ("stairs",   "",                     58),
    ("bakery",   "حلواني العبد",        124),
    ("alley",    "",                     54),
    ("pharmacy", "صيدلية الشفا",        108),
    ("door",     "",                     50),
    ("ahwa",     "قهوة النجوم",         118),
    ("grocery",  "بقالة الحاج سيد",     114),
]
GAPS = ["wall", "door", "shutter", "stairs", "alley"]


def spaced(items):
    """Take a list of shopfronts and space them out the way a real street is:
    a shop, then a wall or a doorway or a shuttered unit or a stairwell, not a
    continuous ribbon of shopfronts."""
    out = []
    for i, it in enumerate(items):
        out.append(it)
        gap = GAPS[i % len(GAPS)]
        w = {"wall": 84, "door": 52, "shutter": 74, "stairs": 62, "alley": 58}[gap]
        out.append((gap, "", w + (i * 7) % 22))
    return out


EMBABA_SHOPS = [
    ("kiosk",   "كشك عم شكشك",        96),
    ("press",   "شعبولا المكوجي",     104),
    ("grocery", "بقالة الحاج سيد",     116),
    ("koshary", "كشري أبو طارق",      104),
    ("pharmacy", "صيدلية الشفا",       96),
    ("ahwa",    "قهوة النجوم",        126),
    ("hardware", "حديد أبو المعاطي",  108),
    ("barber",  "حلاق كتكوت",          86),
    ("bakery",  "مخبز الحاجة زينب",   110),
    ("grill",   "مشويات البرنس",       98),
    ("mobile",  "موبايلات إبراهيم",    92),
    ("attar",   "عطارة الشيخ حسن",     96),
    ("fruit",   "خضار الأسطى محمود",  104),
    ("chicken", "فراخ عم صابر",        88),
    ("shoes",   "جزمجي أولاد الجمل",   92),
    ("cane",    "عصير قصب",            76),
    ("foul",    "فول وطعمية",          94),
    ("books",   "مكتبة الأمل",         88),
    ("gold",    "ذهب الصاغة",          84),
    ("workshop", "ورشة توك توك عبده",  96),
]


def street(shops=None, units=None):
    """Band 430..610: the shop row plus its pavement."""
    h = 180
    g = [head(W, h)]
    if units is None:
        # stage one's own list already alternates shops and gaps; the other
        # stages pass a plain shop list and get spaced out here
        units = spaced(shops) if shops else EMBABA_UNITS
    row, total = A_S.row(units)
    g.append(row)
    # the pavement is a designed strip: coursed tiles, a border course,
    # a granite kerb, bollards on a rhythm, tree pits, drains
    g.append(AC.pavement(SHOP_B, h, h - 9, h))

    # what stands on it, in bays, set back off the kerb
    g.append(AC.pavement_props(SHOP_B + 18))

    # street lamps on the pavement (they read as depth cues against the shops)
    for lx in (168, 566, 962):
        g.append(A.lamp(lx, SHOP_B + 2, 118))
    g.append('</svg>')
    return "\n".join(g)


# ------------------------------------------------------------------ clutter
def props(base):
    """Everything standing on the pavement, drawn at the given contact line."""
    return AC.pavement_props(base)


def clutter():
    """Band 545..640: the props on their own, for stages that want a separate
    parallax plane."""
    h = 95
    g = [head(W, h)]
    g.append(props(57))
    g.append('</svg>')
    return "\n".join(g)


# ------------------------------------------------------------------ ground
def ground():
    return AC.ground()

def foreground():
    """Band 686..720: the near kerb, in shadow, with a lit edge."""
    h, top = 34, 686
    g = [head(W, h)]
    random.seed(55)
    d = "M0 34 L0 12 "
    x = 0
    while x < W:
        nx = x + rnd(70, 120)
        ny = rnd(6, 16)
        d += f"Q{(x+nx)/2:.0f} {max(0,ny-6):.0f} {nx:.0f} {ny:.0f} "
        x = nx
    d += f"L{W} 34 Z"
    g.append(f'<path d="{d}" fill="{C["deep"]}"/>')
    g.append(f'<path d="{d}" fill="none" stroke="{C["kerb"]}" stroke-width="1.6" opacity="0.45"/>')
    for i in range(40):
        px, py = rnd(0, W), rnd(12, 32)
        g.append(f'<path d="M{px:.0f} {py:.0f} q{rnd(-5,5):.0f} -6 {rnd(-9,9):.0f} -11" '
                 f'stroke="{C["deep"]}" stroke-width="1.2" fill="none" opacity="0.85"/>')
    for cx in (180, 560, 980, 1240):
        g.append(f'<ellipse cx="{cx}" cy="22" rx="16" ry="10" fill="{C["deep"]}"/>')
        g.append(f'<ellipse cx="{cx+4}" cy="14" rx="9" ry="6" fill="#241a12" opacity="0.9"/>')
    g.append('</svg>')
    return "\n".join(g)


# ------------------------------------------------------------------ overhead
def overhead():
    """Band 0..300: near-foreground occluders, read as silhouettes against the
    light. No lettering, so the layer can mirror when it tiles."""
    h = 300
    g = [head(W, h)]

    def leaf(x0, y0, dx, dy, ln, wd, col, op):
        """One palm frond: a tapered leaf, leaflets cut along the midrib, and a
        warm rim on the sun side so it reads as a leaf and not a dark blob."""
        tipx, tipy = x0 + dx * ln, y0 + dy * ln
        cx1, cy1 = x0 + dx * ln * 0.45 - dy * wd, y0 + dy * ln * 0.45 + dx * wd
        cx2, cy2 = x0 + dx * ln * 0.45 + dy * wd, y0 + dy * ln * 0.45 - dx * wd
        out = [f'<path d="M{x0:.0f} {y0:.0f} Q{cx1:.0f} {cy1:.0f} {tipx:.0f} {tipy:.0f} '
               f'Q{cx2:.0f} {cy2:.0f} {x0:.0f} {y0:.0f} Z" fill="{col}" opacity="{op}"/>']
        n = max(6, int(ln / 16))
        nx, ny = -dy, dx
        for k in range(1, n):
            t = k / float(n)
            mx = x0 + dx * ln * t
            my = y0 + dy * ln * t
            spread = wd * 1.9 * (1 - abs(t - 0.45) * 1.5)
            if spread <= 0.6:
                continue
            out.append(f'<path d="M{mx:.0f} {my:.0f} l{nx*spread:.1f} {ny*spread:.1f}" stroke="{col}" '
                       f'stroke-width="{max(0.7, 1.6-t):.1f}" opacity="{op*0.9:.2f}"/>')
            out.append(f'<path d="M{mx:.0f} {my:.0f} l{-nx*spread*0.8:.1f} {-ny*spread*0.8:.1f}" stroke="{col}" '
                       f'stroke-width="{max(0.6, 1.3-t):.1f}" opacity="{op*0.75:.2f}"/>')
        out.append(f'<path d="M{x0:.0f} {y0:.0f} L{tipx:.0f} {tipy:.0f}" stroke="#2f3f26" stroke-width="1.4" opacity="{op*0.8:.2f}"/>')
        out.append(f'<path d="M{x0:.0f} {y0:.0f} Q{cx1:.0f} {cy1:.0f} {tipx:.0f} {tipy:.0f}" stroke="#8fa864" '
                   f'stroke-width="1" fill="none" opacity="{op*0.45:.2f}"/>')
        return "".join(out)

    # a near palm crowning in from the top-left corner
    for dx, dy, ln, wd, op in ((0.98, 0.30, 150, 11, 0.9), (0.74, 0.66, 128, 10, 0.86),
                               (0.52, 0.86, 112, 9, 0.82)):
        g.append(leaf(-18, -34, dx, dy, ln, wd, "#4f6b3f", op))
    # and one from the top-right
    for dx, dy, ln, wd, op in ((-0.98, 0.32, 144, 11, 0.88), (-0.70, 0.74, 118, 9, 0.84)):
        g.append(leaf(1298, -36, dx, dy, ln, wd, "#4f6b3f", op))

    # sagging cables across the street
    for i, y in enumerate((10, 26, 44, 66)):
        sag = 30 + i * 9
        g.append(f'<path d="M-20 {y} Q640 {y+sag} 1300 {y}" stroke="{C["ink"]}" stroke-width="2.4" '
                 f'fill="none" opacity="0.62"/>')
        g.append(f'<path d="M-20 {y+3.4} Q640 {y+sag+4} 1300 {y+3.4}" stroke="{C["ink"]}" stroke-width="1.3" '
                 f'fill="none" opacity="0.4"/>')
    for dx0 in (250, 980):
        g.append(f'<path d="M{dx0} 40 q6 40 -4 90" stroke="{C["ink"]}" stroke-width="1.6" fill="none" opacity="0.45"/>')

    # hanging lamps
    for lx in (330, 860):
        g.append(f'<rect x="{lx}" y="46" width="1.4" height="30" fill="{C["iron"]}" opacity="0.8"/>')
        g.append(f'<path d="M{lx-11} 86 q11 -14 22 0 Z" fill="{C["iron"]}" opacity="0.92"/>')
        g.append(f'<circle cx="{lx}" cy="92" r="3.4" fill="{C["goldHi"]}" opacity="0.95"/>')
        g.append(f'<circle cx="{lx}" cy="92" r="15" fill="{C["goldHi"]}" opacity="0.13"/>')
        g.append(f'<circle cx="{lx}" cy="92" r="30" fill="{C["goldHi"]}" opacity="0.06"/>')

    # a string of pennants, the way every shaabi wedding street is dressed
    xs = [200, 1300]
    g.append(f'<path d="M{xs[0]} 74 Q760 108 {xs[1]} 74" stroke="{C["ink"]}" stroke-width="1.4" fill="none" opacity="0.6"/>')
    for k in range(16):
        t = k / 16.0
        px = xs[0] + (xs[1] - xs[0]) * t
        py = 74 + 34 * 4 * t * (1 - t) * 0.25
        col = [C["red"], C["gold"], C["teal"], C["blue"], C["cream"]][k % 5]
        g.append(f'<path d="M{px:.0f} {py:.0f} l16 0 l-8 20 Z" fill="{col}" opacity="0.9"/>')

    # no board hangs off the cables: at this scale a dark panel at the top of
    # the frame reads as a floating rectangle, not as a sign
    g.append('</svg>')
    return "\n".join(g)


LAYERS = [
    ("sky", sky, 0),
    ("far", far, 140),
    ("blocks", blocks, 170),
    ("street", street, 430),
    ("ground", ground, 604),
    ("foreground", foreground, 686),
    ("overhead", overhead, 0),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    layers = {}
    for name, fn, top in LAYERS:
        svg = fn()
        with open(f"{OUT}/{name}.svg", "w", encoding="utf-8") as f:
            f.write(svg)
        layers[name] = {"svg": f"{OUT}/{name}.svg", "top": top}
        print("wrote", name)
    with open(f"{OUT}/layers.json", "w") as f:
        json.dump({"scale": SCALE, "design": [W, 720], "layers": layers}, f, indent=1)


if __name__ == "__main__":
    main()
