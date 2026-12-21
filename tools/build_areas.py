#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حرب إمبابة — the other four stages.

build_scenery.py builds ميدان إمبابة. This builds الوراق / بشتيل / العتبة /
المنيرة from the same kit (art_common props, art_shops shopfronts), so all five
places belong to one illustrated world. Each place gets its own sky, its own
far layer, its own shop names and its own colour mood.

Writes assets/scenery/<area>/{sky,far,blocks,street,ground,foreground,overhead}.svg
plus a layers.json, rendered at 3x by tools/render_svg.js.
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import art_common as A
from art_common import C, W, SCALE, AWN, rnd, pick, head
import build_scenery as bs

OUT = "assets/scenery"


# ------------------------------------------------------------------ far layers
def far_warraq():
    """الوراق: the Nile, feluccas, reed beds, low houses on the island."""
    w, h = W, 320
    g = [head(w, h)]
    random.seed(31)
    # far bank: palms and low houses
    x = -10
    while x < w:
        bw, bh = rnd(26, 54), rnd(20, 40)
        col = pick([C["plaster"], C["plaster3"], C["cream"], C["concrete"]])
        g.append(f'<rect x="{x:.0f}" y="{120-bh:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{col}" opacity="0.9"/>')
        g.append(f'<rect x="{x:.0f}" y="{120-bh:.0f}" width="{bw:.0f}" height="2" fill="#ffffff" opacity="0.22"/>')
        if random.random() < 0.5:
            g.append(A.palm(x + bw * 0.5, 120, rnd(0.8, 1.3)))
        x += bw + rnd(3, 14)
    # the river
    g.append(f'<rect x="0" y="104" width="{w}" height="150" fill="{C["water"]}"/>')
    for i in range(34):
        y = 106 + i * 4.2
        g.append(f'<rect x="{rnd(0,w*0.5):.0f}" y="{y:.0f}" width="{rnd(40,240):.0f}" height="1.5" '
                 f'fill="{C["waterHi"]}" opacity="{rnd(0.14,0.4):.2f}"/>')
    for i in range(14):
        g.append(f'<ellipse cx="{300+rnd(-30,30):.0f}" cy="{108+i*7:.0f}" rx="{rnd(10,30):.0f}" ry="1.6" '
                 f'fill="{C["sun"]}" opacity="{0.5 - i*0.03:.2f}"/>')
    # feluccas with tall lateen sails
    def felucca(fx, fy, s=1.0, sail=None):
        sail = sail or C["white"]
        return (f'<g transform="translate({fx},{fy}) scale({s})">'
                f'<path d="M-18 0 q18 6 36 0 l-5 6 q-13 4 -26 0 Z" fill="{C["woodDk"]}"/>'
                f'<rect x="-1" y="-30" width="1.6" height="30" fill="{C["woodDk"]}"/>'
                f'<path d="M0 -30 q15 9 15 22 l-15 0 Z" fill="{sail}" opacity="0.95"/>'
                f'<path d="M-1 -27 q-11 9 -10 20 l10 0 Z" fill="{C["cream"]}" opacity="0.85"/>'
                f'<ellipse cx="0" cy="8" rx="22" ry="1.8" fill="{C["waterHi"]}" opacity="0.4"/></g>')
    g.append(felucca(400, 196, 1.0))
    g.append(felucca(880, 178, 0.78, C["cream"]))
    g.append(felucca(640, 214, 0.62))
    # reed beds along the near bank
    for rx in (60, 220, 700, 1010, 1180):
        for k in range(9):
            g.append(f'<path d="M{rx+k*4} 254 q{rnd(-3,3):.0f} -{rnd(12,26):.0f} {rnd(-6,6):.0f} -{rnd(24,40):.0f}" '
                     f'stroke="{C["greenDk"]}" stroke-width="1.5" fill="none" opacity="0.85"/>')
    # the near bank
    g.append(f'<rect x="0" y="248" width="{w}" height="72" fill="{C["sand"]}"/>')
    g.append(f'<rect x="0" y="248" width="{w}" height="3" fill="#ffffff" opacity="0.22"/>')
    for px in (150, 520, 960, 1240):
        g.append(A.palm(px, 250, 1.4))
    # moored fishing boats pulled up on the bank
    for bx in (330, 760):
        g.append(f'<g transform="translate({bx},262)"><path d="M0 0 q26 9 52 0 l-7 9 q-19 5 -38 0 Z" fill="{C["teal"]}"/>'
                 f'<path d="M2 0 q24 7 48 0" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.35"/>'
                 f'<rect x="20" y="-6" width="10" height="6" fill="{C["wood"]}"/></g>')
    g.append(f'<rect x="0" y="0" width="{w}" height="110" fill="{C["haze"]}" opacity="0.16"/>')
    g.append('</svg>')
    return "\n".join(g)


def far_bashtil():
    """بشتيل: the canal, the railway embankment, farmland strips, palm line."""
    w, h = W, 320
    g = [head(w, h)]
    random.seed(41)
    # farmland strips behind
    for i in range(7):
        y = 96 + i * 13
        g.append(f'<rect x="0" y="{y}" width="{w}" height="12" fill="{pick([C["green"], C["greenLt"], C["greenDk"]])}" '
                 f'opacity="{0.5 + i*0.05:.2f}"/>')
    for i in range(26):
        g.append(f'<path d="M{rnd(0,w):.0f} 96 q{rnd(-20,20):.0f} 40 {rnd(-40,40):.0f} 100" stroke="{C["greenDk"]}" '
                 f'stroke-width="0.8" fill="none" opacity="0.25"/>')
    # a line of date palms
    for px in range(20, w, 92):
        g.append(A.palm(px + rnd(-10, 10), 150, rnd(0.9, 1.4)))
    # the railway embankment with a level crossing
    g.append(f'<rect x="0" y="150" width="{w}" height="26" fill="{C["sand"]}"/>')
    g.append(f'<rect x="0" y="150" width="{w}" height="3" fill="#ffffff" opacity="0.25"/>')
    g.append(f'<rect x="0" y="160" width="{w}" height="3" fill="{C["iron"]}" opacity="0.7"/>')
    for i in range(0, w, 14):
        g.append(f'<rect x="{i}" y="163" width="7" height="2.4" fill="{C["woodDk"]}" opacity="0.8"/>')
    for i in range(0, w, 120):
        g.append(f'<rect x="{i}" y="146" width="2.6" height="12" fill="{C["metal"]}" opacity="0.7"/>')
    # the canal
    g.append(f'<rect x="0" y="176" width="{w}" height="66" fill="{C["water"]}"/>')
    for i in range(20):
        g.append(f'<rect x="{rnd(0,w*0.6):.0f}" y="{178+i*3.2:.0f}" width="{rnd(30,180):.0f}" height="1.4" '
                 f'fill="{C["waterHi"]}" opacity="{rnd(0.12,0.32):.2f}"/>')
    # reeds on both banks
    for rx in range(0, w, 26):
        g.append(f'<path d="M{rx} 176 q2 -{rnd(8,16):.0f} 0 -{rnd(14,22):.0f}" stroke="{C["greenDk"]}" '
                 f'stroke-width="1.4" fill="none" opacity="0.8"/>')
        g.append(f'<path d="M{rx} 242 q2 -{rnd(8,16):.0f} 0 -{rnd(14,22):.0f}" stroke="{C["green"]}" '
                 f'stroke-width="1.4" fill="none" opacity="0.75"/>')
    # mud-brick wall and a donkey cart on the near bank
    g.append(f'<rect x="0" y="242" width="{w}" height="78" fill="{C["sand"]}"/>')
    g.append(f'<rect x="0" y="242" width="{w}" height="3" fill="#ffffff" opacity="0.22"/>')
    g.append(f'<rect x="0" y="252" width="{w}" height="22" fill="#c9a678"/>')
    for i in range(0, w, 30):
        g.append(f'<rect x="{i}" y="252" width="1" height="22" fill="#000" opacity="0.12"/>')
    g.append(f'<rect x="0" y="252" width="{w}" height="2.4" fill="#000" opacity="0.18"/>')
    g.append(f'<g transform="translate(620,262)"><rect x="0" y="0" width="40" height="4" fill="{C["wood"]}"/>'
             f'<circle cx="9" cy="14" r="8" fill="{C["ink"]}"/><circle cx="31" cy="14" r="8" fill="{C["ink"]}"/>'
             f'<path d="M40 0 l10 -12" stroke="{C["woodDk"]}" stroke-width="2.6"/>'
             f'<ellipse cx="6" cy="-8" rx="9" ry="6" fill="{C["plaster2"]}"/>'
             f'<rect x="6" y="-16" width="12" height="8" fill="{C["green"]}"/></g>')
    g.append(f'<rect x="0" y="0" width="{w}" height="110" fill="{C["haze"]}" opacity="0.18"/>')
    g.append('</svg>')
    return "\n".join(g)


def far_attaba():
    """العتبة: downtown rooftops, billboards, tram wires, domes and minarets."""
    w, h = W, 320
    g = [head(w, h)]
    random.seed(51)
    # a European-style facade row with cornices
    x = -10
    while x < w:
        bw = rnd(70, 130)
        bh = rnd(90, 190)
        col = pick([C["plaster"], C["plaster3"], C["concrete"], "#d9b9a0", "#c9cfc4"])
        g.append(f'<rect x="{x:.0f}" y="{250-bh:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{col}"/>')
        g.append(f'<rect x="{x:.0f}" y="{250-bh:.0f}" width="{bw:.0f}" height="3" fill="#ffffff" opacity="0.28"/>')
        g.append(f'<rect x="{x+bw-4:.0f}" y="{250-bh:.0f}" width="4" height="{bh:.0f}" fill="{C["deep"]}" opacity="0.14"/>')
        for f in range(int(bh / 26)):
            fy = 250 - bh + 12 + f * 26
            g.append(f'<rect x="{x:.0f}" y="{fy:.0f}" width="{bw:.0f}" height="2" fill="#ffffff" opacity="0.2"/>')
            for c in range(int(bw / 24)):
                g.append(f'<rect x="{x+8+c*24:.0f}" y="{fy+6:.0f}" width="11" height="14" fill="{C["glass"]}"/>')
                if random.random() < 0.3:
                    g.append(f'<rect x="{x+8+c*24:.0f}" y="{fy+6:.0f}" width="11" height="14" fill="{C["glassLit"]}" opacity="0.85"/>')
        if random.random() < 0.5:
            g.append(f'<rect x="{x+6:.0f}" y="{250-bh-14:.0f}" width="{bw-12:.0f}" height="14" fill="{pick([C["red"], C["teal"], C["blue"]])}" opacity="0.9"/>')
            g.append(f'<rect x="{x+10:.0f}" y="{250-bh-10:.0f}" width="{bw-24:.0f}" height="2.4" fill="{C["cream"]}" opacity="0.6"/>')
        x += bw + rnd(1, 5)
    # a dome and two minarets
    for mx, mh in ((240, 120), (900, 100)):
        g.append(f'<g fill="#a89a84" opacity="0.85"><rect x="{mx-4}" y="{250-mh}" width="8" height="{mh}" rx="3"/>'
                 f'<rect x="{mx-10}" y="{250-mh*0.7:.0f}" width="20" height="4"/>'
                 f'<ellipse cx="{mx}" cy="{250-mh-4}" rx="6" ry="7"/>'
                 f'<rect x="{mx-1}" y="{250-mh-18}" width="2" height="10"/></g>')
    g.append(f'<path d="M380 250 q0 -40 40 -40 q40 0 40 40 Z" fill="#9fb0a6"/>')
    g.append(f'<path d="M380 250 q0 -40 40 -40 q40 0 40 40 Z" fill="none" stroke="#7d8c84" stroke-width="2"/>')
    # tram wires and poles
    for i in range(4):
        y = 40 + i * 16
        g.append(f'<path d="M-20 {y} Q640 {y+10} 1300 {y}" stroke="{C["ink"]}" stroke-width="1.2" fill="none" opacity="0.5"/>')
    for px in (200, 640, 1080):
        g.append(f'<rect x="{px}" y="30" width="3" height="220" fill="{C["iron"]}" opacity="0.8"/>')
    g.append(f'<rect x="0" y="248" width="{w}" height="72" fill="{C["kerb"]}"/>')
    g.append(f'<rect x="0" y="248" width="{w}" height="3" fill="#ffffff" opacity="0.25"/>')
    g.append(f'<rect x="0" y="0" width="{w}" height="110" fill="{C["haze"]}" opacity="0.14"/>')
    g.append('</svg>')
    return "\n".join(g)


def far_munira():
    """المنيرة: dense shaabi blocks, minarets, water towers, laundry."""
    w, h = W, 320
    g = [head(w, h)]
    random.seed(61)
    x = -10
    while x < w:
        bw, bh = rnd(50, 96), rnd(120, 230)
        col = pick([C["brick"], C["brick2"], C["plaster"], C["plaster2"], C["concrete"], C["brick4"]])
        g.append(f'<rect x="{x:.0f}" y="{250-bh:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{col}"/>')
        g.append(f'<rect x="{x:.0f}" y="{250-bh:.0f}" width="{bw:.0f}" height="3" fill="#ffffff" opacity="0.22"/>')
        for f in range(int(bh / 22)):
            fy = 250 - bh + 10 + f * 22
            for c in range(int(bw / 26)):
                lit = random.random() < 0.35
                g.append(f'<rect x="{x+7+c*26:.0f}" y="{fy:.0f}" width="13" height="12" fill="{C["glassLit"] if lit else C["glass"]}"/>')
            if f % 2 == 1:
                g.append(f'<rect x="{x+2:.0f}" y="{fy+14:.0f}" width="{bw-4:.0f}" height="2.4" fill="{C["plaster2"]}"/>')
                if random.random() < 0.5:
                    g.append(A.laundry(x + 4, fy + 17, bw - 8, 4))
        g.append(A.water_tank(x + rnd(6, max(7, bw - 16)), 250 - bh, 9, 8))
        if random.random() < 0.5:
            g.append(A.sat_dish(x + rnd(8, max(9, bw - 12)), 250 - bh + 2, 6))
        x += bw + rnd(1, 6)
    for mx, mh in ((300, 150), (980, 130)):
        g.append(f'<g fill="#a2947c" opacity="0.9"><rect x="{mx-4}" y="{250-mh}" width="8" height="{mh}" rx="3"/>'
                 f'<rect x="{mx-10}" y="{250-mh*0.72:.0f}" width="20" height="4"/>'
                 f'<ellipse cx="{mx}" cy="{250-mh-4}" rx="6" ry="7"/></g>')
    g.append(f'<rect x="0" y="248" width="{w}" height="72" fill="{C["kerb"]}"/>')
    g.append(f'<rect x="0" y="248" width="{w}" height="3" fill="#ffffff" opacity="0.24"/>')
    g.append(f'<rect x="0" y="0" width="{w}" height="110" fill="{C["haze"]}" opacity="0.14"/>')
    g.append('</svg>')
    return "\n".join(g)


# ------------------------------------------------------------------ overheads
def overhead_for(area):
    """The Cairo overhead, with one local touch per place."""
    s = bs.overhead()
    extra = {
        "warraq": ("<g>" + "".join(
            f'<path d="M{120+i*90} 150 q40 26 80 0" stroke="{C["ink"]}" stroke-width="1.2" fill="none" opacity="0.4"/>'
            for i in range(12)) + "</g>"),
        "bashtil": ("<g>" + "".join(
            f'<path d="M{60+i*140} 130 q6 40 -2 70" stroke="{C["ink"]}" stroke-width="1" fill="none" opacity="0.35"/>'
            for i in range(9)) + "</g>"),
        "attaba": ("<g>" + "".join(
            f'<path d="M-20 {100+i*14} Q640 {108+i*14} 1300 {100+i*14}" stroke="{C["ink"]}" '
            f'stroke-width="1" fill="none" opacity="0.4"/>' for i in range(5)) + "</g>"),
        "munira": ("<g>" + "".join(
            f'<rect x="{i*70}" y="120" width="66" height="1.2" fill="{C["ink"]}" opacity="0.4"/>'
            f'<rect x="{i*70+8}" y="121" width="6" height="14" fill="{pick([C["red"], C["teal"], C["gold"]])}" opacity="0.7"/>'
            f'<rect x="{i*70+22}" y="121" width="5" height="11" fill="{pick([C["blue"], C["cream"], C["green"]])}" opacity="0.7"/>'
            for i in range(19)) + "</g>"),
    }[area]
    return s.replace("</svg>", extra + "</svg>")


AREAS = {
    "warraq": dict(
        far=far_warraq,
        palette={"skyTop": "#3a7fa4", "skyMid": "#8fb8bb", "skyLow": "#f4cf94",
                 "water": "#3fa0a4", "waterHi": "#a9dfd8", "waterDk": "#2b6f78"},
        shops=[("kiosk", "كشك عم رجب", 92), ("foul", "فول وطعمية النيل", 100),
               ("ahwa", "قهوة الصيادين", 118), ("grill", "سمك بلطي مشوي", 104),
               ("hardware", "أدوات الصيد", 96), ("grocery", "بقالة الوراق", 108),
               ("fruit", "خضار أم كلثوم", 100), ("cane", "عصير قصب", 78),
               ("pharmacy", "صيدلية الجزيرة", 96), ("press", "مكوجي الأسطى سيد", 100),
               ("chicken", "فراخ البلد", 88), ("attar", "عطارة أبو عوف", 92),
               ("bakery", "مخبز الصباح", 104), ("barber", "حلاق الوراق", 84),
               ("shoes", "جزمجي عم فتحي", 88), ("mobile", "موبايلات النيل", 90)],
    ),
    "bashtil": dict(
        far=far_bashtil,
        palette={"skyTop": "#5c93a0", "skyMid": "#a9c4a8", "skyLow": "#f2cf92",
                 "water": "#5f9a86", "waterHi": "#a8cdb4", "waterDk": "#3d6f62"},
        shops=[("grocery", "بقالة بشتيل", 104), ("foul", "فول وطعمية", 96),
               ("hardware", "حديد ومواسير", 104), ("grill", "مشويات البلد", 100),
               ("chicken", "فراخ وبيض", 92), ("bakery", "مخبز بشتيل", 108),
               ("attar", "عطارة البركة", 94), ("kiosk", "كشك عم سعيد", 88),
               ("workshop", "ورشة موتوسيكلات", 104), ("ahwa", "قهوة المزلقان", 116),
               ("press", "مكوجي بشتيل", 96), ("fruit", "خضار الحقول", 100),
               ("pharmacy", "صيدلية الترعة", 92), ("shoes", "جزمجي البلد", 84),
               ("super", "سوبر ماركت النور", 100)],
    ),
    "attaba": dict(
        far=far_attaba,
        palette={"skyTop": "#4f86a8", "skyMid": "#a8bfc0", "skyLow": "#f6d0a0",
                 "kerb": "#d3c2a4"},
        shops=[("books", "مكتبة الأزهر", 100), ("books", "دار المعارف", 96),
               ("mobile", "موبايلات العتبة", 92), ("grocery", "بقالة العتبة", 104),
               ("ahwa", "قهوة الأوبرا", 118), ("shoes", "جزمجي راديو", 92),
               ("hardware", "أدوات كهربائية", 104), ("press", "مكوجي العتبة", 96),
               ("koshary", "كشري العتبة", 102), ("fruit", "فاكهة الشام", 96),
               ("pharmacy", "صيدلية وسط البلد", 100), ("gold", "ذهب الصاغة", 88),
               ("attar", "عطارة العطارين", 94), ("bakery", "حلواني العتبة", 100),
               ("cane", "عصير قصب", 80), ("super", "سوبر ماركت المدينة", 104)],
    ),
    "munira": dict(
        far=far_munira,
        palette={"skyTop": "#6a8fa8", "skyMid": "#bcc6b4", "skyLow": "#f4cf9a",
                 "kerb": "#cbb391"},
        shops=[("grill", "مشويات المنيرة", 100), ("attar", "عطارة الشيخ سيد", 96),
               ("grocery", "بقالة المنيرة", 104), ("chicken", "فراخ المنيرة", 92),
               ("fruit", "خضار المنيرة", 104), ("foul", "فول المنيرة", 94),
               ("koshary", "كشري النور", 100), ("press", "شعبولا المكوجي", 100),
               ("barber", "حلاق المنيرة", 86), ("kiosk", "كشك عم شكشك", 92),
               ("ahwa", "قهوة المنيرة", 116), ("bakery", "مخبز المنيرة", 106),
               ("shoes", "جزمجي المنيرة", 88), ("mobile", "موبايلات المنيرة", 92),
               ("workshop", "ورشة نجارة", 100), ("pharmacy", "صيدلية المنيرة", 96)],
    ),
}

LAYER_TOPS = [("sky", 0), ("far", 140), ("blocks", 170), ("street", 430),
              ("ground", 604), ("foreground", 656), ("overhead", 0)]


def build(area):
    cfg = AREAS[area]
    out = os.path.join(OUT, area)
    os.makedirs(out, exist_ok=True)
    saved = dict(C)
    C.update(cfg["palette"])
    layers = {}
    try:
        for name, top in LAYER_TOPS:
            if name == "sky":
                svg = bs.sky()
            elif name == "far":
                svg = cfg["far"]()
            elif name == "blocks":
                svg = bs.blocks()
            elif name == "street":
                svg = bs.street(cfg["shops"])
            elif name == "ground":
                svg = bs.ground()
            elif name == "foreground":
                svg = bs.foreground()
            else:
                svg = overhead_for(area)
            with open(os.path.join(out, name + ".svg"), "w", encoding="utf-8") as f:
                f.write(svg)
            layers[name] = {"svg": f"{out}/{name}.svg", "top": top}
            print("wrote", area, name)
    finally:
        C.clear()
        C.update(saved)
    with open(os.path.join(out, "layers.json"), "w") as f:
        json.dump({"scale": SCALE, "design": [W, 720], "layers": layers}, f, indent=1)


if __name__ == "__main__":
    for a in AREAS:
        build(a)
