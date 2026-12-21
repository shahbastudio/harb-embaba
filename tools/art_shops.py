#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حرب إمبابة — the shop row.

One function per kind of shopfront. Each shop is drawn differently: its own
frame, its own goods on display, its own sign shape and lettering. Names are in
the register of real Cairo shaabi signs (كشك عم شكشك, شعبولا المكوجي ...).

The row fills the strip exactly (fit_widths) so the layer repeats with no seam
and nothing is ever mirrored.
"""
import random

import art_cairo as AC
from art_common import (C, AWN, SIGN_STYLES, W, rnd, pick, fit_widths, sign_box, blade_sign,
                        painted_sign, banner_sign, neon_sign, awning, crate, sack,
                        gas_cylinder, tyre, pot, bucket, bread_tray, chicken_cage,
                        shisha, table, fridge, hanging_items, ac_unit, sat_dish,
                        antenna, water_tank, laundry, cat)

SHOP_TOP = 0.0          # wall face at the top of the street layer
SHOP_B = 132.0          # pavement line


def fit_sign(w, text, maxsize=22.0):
    """A board's lettering size: as big as the board allows, never bigger than
    the storey can carry. Arabic display faces run wide, so measure generously."""
    n = max(4, len(text))
    # Lalezar runs wide: budget 0.62em a glyph, and never let the floor win
    return max(7.0, min(maxsize, (w - 8) / (n * 0.62)))


def _wall(x, w, seed, tone=None):
    random.seed(seed)
    tone = tone or pick([C["plaster"], C["plaster2"], C["plaster3"], C["plaster2"],
                         C["sand"], C["concrete"], C["brick"], C["brick2"], C["plaster3"],
                         "#cfae7c", "#d9c3a0"])
    out = [f'<rect x="{x:.1f}" y="0" width="{w:.1f}" height="{SHOP_B}" fill="{tone}"/>']
    # sun from the left: lit edge, shaded right edge
    out.append(f'<rect x="{x:.1f}" y="0" width="2.6" height="{SHOP_B}" fill="#ffffff" opacity="0.14"/>')
    out.append(f'<rect x="{x+w-3:.1f}" y="0" width="3" height="{SHOP_B}" fill="{C["deep"]}" opacity="0.16"/>')
    if tone in (C["brick"], C["brick2"]):
        for i in range(int(SHOP_B / 4)):
            out.append(f'<rect x="{x:.1f}" y="{i*4:.1f}" width="{w:.1f}" height="0.45" fill="#000" opacity="0.07"/>')
    # a string course, a plinth, damp stains and sun from the left
    out.append(f'<rect x="{x:.1f}" y="36" width="{w:.1f}" height="2.2" fill="#ffffff" opacity="0.16"/>')
    out.append(f'<rect x="{x:.1f}" y="38.2" width="{w:.1f}" height="1.6" fill="{C["deep"]}" opacity="0.12"/>')
    out.append(f'<rect x="{x:.1f}" y="{SHOP_B-7}" width="{w:.1f}" height="7" fill="{C["deep"]}" opacity="0.20"/>')
    out.append(f'<rect x="{x:.1f}" y="{SHOP_B-7}" width="{w:.1f}" height="1.4" fill="#ffffff" opacity="0.10"/>')
    for i in range(max(2, int(w / 22))):
        sx = x + rnd(2, max(3, w - 10))
        sw = rnd(4, 14)
        out.append(f'<path d="M{sx:.1f} 2 q{rnd(-2,2):.0f} {SHOP_B*0.4:.0f} {rnd(-2,2):.0f} {SHOP_B*0.8:.0f} '
                   f'l{sw:.1f} 0 q{rnd(-3,3):.0f} -{SHOP_B*0.4:.0f} {rnd(-3,3):.0f} -{SHOP_B*0.8:.0f} Z" '
                   f'fill="{C["deep"]}" opacity="{rnd(0.04,0.09):.2f}"/>')
    out.append(f'<rect x="{x:.1f}" y="0" width="{w:.1f}" height="3" fill="#000" opacity="0.10"/>')
    return "".join(out), tone


def _interior(x, w, oy, ob, glow=0.42):
    """The inside of the shop: warm light, a lit back shelf, a dark floor."""
    out = [f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{ob-oy:.1f}" fill="{C["deep"]}"/>',
           f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{ob-oy:.1f}" fill="{C["glassLit"]}" opacity="{glow*0.55:.2f}"/>',
           f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{(ob-oy)*0.42:.1f}" fill="{C["glassLit2"]}" opacity="{glow*0.30:.2f}"/>',
           f'<rect x="{x:.1f}" y="{ob-(ob-oy)*0.26:.1f}" width="{w:.1f}" height="{(ob-oy)*0.26:.1f}" fill="#000000" opacity="0.22"/>',
           f'<rect x="{x+w*0.1:.1f}" y="{oy+8:.1f}" width="{w*0.8:.1f}" height="1.8" fill="{C["woodDk"]}"/>',
           f'<rect x="{x+w*0.1:.1f}" y="{oy+(ob-oy)*0.62:.1f}" width="{w*0.8:.1f}" height="1.8" fill="{C["woodDk"]}"/>',
           f'<rect x="{x:.1f}" y="{ob-4:.1f}" width="{w:.1f}" height="4" fill="#000000" opacity="0.3"/>']
    return "".join(out)


def _shelf_goods(x, y, w, n=6, cols=None):
    cols = cols or [C["red"], C["blue"], C["gold"], C["green"], C["cream"], C["purple"]]
    out = []
    for i in range(n):
        cx = x + (i + 0.5) * w / n
        c = pick(cols)
        bw = min(5.6, w / n - 1.2)
        hh = rnd(4.5, 8)
        out.append(f'<rect x="{cx-bw/2:.1f}" y="{y-hh:.1f}" width="{bw:.1f}" height="{hh:.1f}" fill="{c}"/>')
        out.append(f'<rect x="{cx-bw/2:.1f}" y="{y-hh:.1f}" width="{bw:.1f}" height="1.1" fill="#ffffff" opacity="0.35"/>')
    return "".join(out)


def _frame(x, w, oy, ob, col=None):
    col = col or C["woodDk"]
    return (f'<rect x="{x:.1f}" y="{oy-2.2:.1f}" width="{w:.1f}" height="2.2" fill="{col}"/>'
            f'<rect x="{x:.1f}" y="{oy:.1f}" width="2.2" height="{ob-oy:.1f}" fill="{col}"/>'
            f'<rect x="{x+w-2.2:.1f}" y="{oy:.1f}" width="2.2" height="{ob-oy:.1f}" fill="{col}"/>'
            f'<rect x="{x:.1f}" y="{ob-1.6:.1f}" width="{w:.1f}" height="1.6" fill="{col}" opacity="0.9"/>')


# ------------------------------------------------------------------ kinds
def k_grocery(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.5), _frame(x, w, oy, ob)]
    out.append(_shelf_goods(x + 3, oy + 12, w - 6, 7))
    out.append(_shelf_goods(x + 3, oy + (ob - oy) * 0.6, w - 6, 8,
                            [C["cream"], C["gold"], C["red"], C["green"], C["white"]]))
    # counter + sacks of rice in front
    out.append(f'<rect x="{x+2:.1f}" y="{ob-16:.1f}" width="{w*0.42:.1f}" height="16" fill="{C["wood"]}"/>')
    out.append(f'<rect x="{x+2:.1f}" y="{ob-16:.1f}" width="{w*0.42:.1f}" height="1.6" fill="#ffffff" opacity="0.22"/>')
    out.append(f'<ellipse cx="{x+w*0.2:.1f}" cy="{ob-17:.1f}" rx="5" ry="2.4" fill="{C["metal"]}"/>')
    out.append(sack(x + w * 0.58, SHOP_B - 1, 12, 15))
    out.append(sack(x + w * 0.58 + 12, SHOP_B - 1, 11, 13, "#d9c49a"))
    out.append(crate(x + w * 0.14, SHOP_B - 1, 14, 9, C["wood"], C["red"]))
    return "".join(out)


def k_kiosk(x, w, oy, ob):
    """كشك — a tiny box with crisps, cigarettes and a lit fridge."""
    out = [_interior(x, w, oy, ob, 0.62)]
    out.append(f'<rect x="{x+1:.1f}" y="{oy-1:.1f}" width="{w-2:.1f}" height="{ob-oy+2:.1f}" fill="{C["teal"]}" opacity="0.9"/>')
    out.append(f'<rect x="{x+3:.1f}" y="{oy+3:.1f}" width="{w-6:.1f}" height="{ob-oy-8:.1f}" fill="{C["glassLit"]}" opacity="0.45"/>')
    # hanging strips of crisps and cigarettes
    for i in range(int((w - 8) / 5)):
        cx = x + 5 + i * 5
        out.append(f'<rect x="{cx:.1f}" y="{oy+4}" width="3.4" height="{rnd(4,7):.1f}" fill="{pick([C["red"], C["gold"], C["blue"], C["green"], C["white"]])}" opacity="0.95"/>')
    for i in range(int((w - 8) / 5)):
        cx = x + 5 + i * 5
        out.append(f'<rect x="{cx:.1f}" y="{oy+(ob-oy)*0.52:.1f}" width="3" height="4.6" fill="{C["cream"]}"/>')
    out.append(f'<rect x="{x+2:.1f}" y="{ob-14:.1f}" width="{w-4:.1f}" height="14" fill="{C["teal"]}"/>')
    out.append(f'<rect x="{x+2:.1f}" y="{ob-14:.1f}" width="{w-4:.1f}" height="1.4" fill="#ffffff" opacity="0.25"/>')
    # a red plastic crate of sunflower seeds on the ledge
    out.append(crate(x + w * 0.3, ob - 14, 12, 6, C["red"], C["gold"]))
    return "".join(out)


def k_press(x, w, oy, ob):
    """مكوجي — irons, a board, shirts hanging, steam."""
    out = [_interior(x, w, oy, ob, 0.36), _frame(x, w, oy, ob)]
    out.append(hanging_items(x + 4, oy + 6, w - 8, 5, "shirt"))
    # ironing board + iron
    out.append(f'<path d="M{x+w*0.16:.1f} {ob-18} l{w*0.5:.1f} -6 l0 3 l-{w*0.5:.1f} 6 Z" fill="{C["cream"]}"/>')
    out.append(f'<rect x="{x+w*0.2:.1f}" y="{ob-16}" width="3" height="16" fill="{C["metal"]}"/>')
    out.append(f'<rect x="{x+w*0.58:.1f}" y="{ob-24}" width="6" height="4" rx="1.4" fill="{C["blue"]}"/>')
    out.append(f'<path d="M{x+w*0.62:.1f} {ob-30} q2 -5 -1 -8" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.35"/>')
    return "".join(out)


def k_koshary(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.55), _frame(x, w, oy, ob, C["metal"])]
    # big pots on a counter
    for i in range(3):
        cx = x + w * (0.22 + i * 0.24)
        out.append(f'<ellipse cx="{cx:.1f}" cy="{ob-17}" rx="8" ry="3" fill="{C["metal"]}"/>')
        out.append(f'<path d="M{cx-8:.1f} {ob-17} q0 -9 8 -9 q8 0 8 9 Z" fill="{C["steel"] if "steel" in C else C["metal"]}"/>')
        out.append(f'<ellipse cx="{cx:.1f}" cy="{ob-26}" rx="8" ry="2.4" fill="{C["metal"]}"/>')
        out.append(f'<ellipse cx="{cx:.1f}" cy="{ob-26}" rx="6" ry="1.6" fill="{C["gold"]}" opacity="0.8"/>')
        out.append(f'<path d="M{cx-2:.1f} {ob-34} q2 -6 0 -10" stroke="#ffffff" stroke-width="1.6" fill="none" opacity="0.3"/>')
    out.append(f'<rect x="{x+2:.1f}" y="{ob-9:.1f}" width="{w-4:.1f}" height="9" fill="{C["brick3"]}"/>')
    out.append(f'<rect x="{x+2:.1f}" y="{ob-9:.1f}" width="{w-4:.1f}" height="1.4" fill="#ffffff" opacity="0.2"/>')
    return "".join(out)


def k_pharmacy(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.7), _frame(x, w, oy, ob, "#f0f4ef")]
    # green cross + shelves of boxes
    cx, cy = x + w * 0.5, oy + 10
    out.append(f'<rect x="{cx-2:.1f}" y="{cy-6}" width="4" height="12" fill="{C["green"]}" opacity="0.95"/>')
    out.append(f'<rect x="{cx-6:.1f}" y="{cy-2}" width="12" height="4" fill="{C["green"]}" opacity="0.95"/>')
    for row in range(2):
        out.append(_shelf_goods(x + 4, oy + 20 + row * 14, w - 8, 8, [C["white"], C["cream"], C["blue"], C["teal"]]))
    out.append(f'<rect x="{x+2:.1f}" y="{ob-12:.1f}" width="{w-4:.1f}" height="12" fill="{C["white"]}" opacity="0.9"/>')
    return "".join(out)


def k_ahwa(x, w, oy, ob):
    """قهوة — open front, tables out on the pavement, a TV, a shisha."""
    out = [_interior(x, w, oy, ob, 0.3)]
    out.append(f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{ob-oy:.1f}" fill="{C["deep"]}" opacity="0.55"/>')
    # back wall: framed pictures + a TV
    out.append(f'<rect x="{x+w*0.14:.1f}" y="{oy+8}" width="{w*0.24:.1f}" height="13" rx="1" fill="{C["ink"]}"/>')
    out.append(f'<rect x="{x+w*0.16:.1f}" y="{oy+10}" width="{w*0.2:.1f}" height="9" fill="{C["waterHi"]}" opacity="0.5"/>')
    for i in range(3):
        out.append(f'<rect x="{x+w*0.52+i*(w*0.13):.1f}" y="{oy+7}" width="{w*0.1:.1f}" height="10" fill="none" stroke="{C["gold"]}" stroke-width="1" opacity="0.7"/>')
    # counter + tea glasses
    out.append(f'<rect x="{x+2:.1f}" y="{ob-14:.1f}" width="{w*0.5:.1f}" height="14" fill="{C["wood"]}"/>')
    for i in range(4):
        out.append(f'<rect x="{x+6+i*7:.1f}" y="{ob-19}" width="3" height="5" rx="1" fill="{C["glassLit"]}" opacity="0.85"/>')
    return "".join(out)


def k_hardware(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.3), _frame(x, w, oy, ob)]
    # pipes, buckets, tools on a pegboard
    for i in range(int((w - 10) / 6)):
        cx = x + 5 + i * 6
        out.append(f'<rect x="{cx:.1f}" y="{oy+5}" width="2.4" height="{rnd(7,15):.1f}" fill="{C["metal"]}" opacity="0.9"/>')
    for i in range(3):
        out.append(f'<rect x="{x+w*0.14+i*(w*0.24):.1f}" y="{oy+26}" width="2.2" height="12" fill="{C["steelDk"] if "steelDk" in C else C["metal"]}"/>')
    out.append(bucket(x + w * 0.16, SHOP_B - 1, 9, 9, C["blue"]))
    out.append(bucket(x + w * 0.16 + 10, SHOP_B - 1, 9, 9, C["red"]))
    out.append(tyre(x + w * 0.62, SHOP_B - 1, 7))
    out.append(gas_cylinder(x + w * 0.8, SHOP_B - 1, 16))
    return "".join(out)


def k_barber(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.55), _frame(x, w, oy, ob, "#f2f5f2")]
    # mirror + chair + pole
    out.append(f'<rect x="{x+w*0.22:.1f}" y="{oy+8}" width="{w*0.56:.1f}" height="20" rx="1.4" fill="{C["waterHi"]}" opacity="0.6"/>')
    out.append(f'<rect x="{x+w*0.22:.1f}" y="{oy+8}" width="{w*0.56:.1f}" height="20" rx="1.4" fill="none" stroke="{C["gold"]}" stroke-width="1.2"/>')
    out.append(f'<rect x="{x+w*0.42:.1f}" y="{ob-24}" width="12" height="6" rx="2" fill="{C["ink"]}"/>')
    out.append(f'<rect x="{x+w*0.47:.1f}" y="{ob-18}" width="2.4" height="12" fill="{C["metal"]}"/>')
    out.append(f'<ellipse cx="{x+w*0.48:.1f}" cy="{ob-6}" rx="7" ry="2" fill="{C["metal"]}"/>')
    for i, col in enumerate([C["red"], C["white"], C["blue"]]):
        out.append(f'<rect x="{x+w-8:.1f}" y="{oy+8+i*6}" width="4" height="4" fill="{col}" opacity="0.9"/>')
    return "".join(out)


def k_bakery(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.75), _frame(x, w, oy, ob)]
    # oven mouth glowing, trays of bread
    out.append(f'<ellipse cx="{x+w*0.3:.1f}" cy="{ob-16}" rx="11" ry="9" fill="{C["ink"]}"/>')
    out.append(f'<ellipse cx="{x+w*0.3:.1f}" cy="{ob-16}" rx="9" ry="7" fill="{C["redHi"]}" opacity="0.55"/>')
    out.append(f'<ellipse cx="{x+w*0.3:.1f}" cy="{ob-15}" rx="6" ry="4.4" fill="{C["goldHi"]}" opacity="0.8"/>')
    for i in range(3):
        out.append(bread_tray(x + w * 0.56, ob - 6 - i * 6, w * 0.36))
    out.append(f'<rect x="{x+2:.1f}" y="{ob-12:.1f}" width="{w*0.24:.1f}" height="12" fill="{C["wood"]}"/>')
    return "".join(out)


def k_grill(x, w, oy, ob):
    """مشويات — a rotisserie, hanging chickens, smoke."""
    out = [_interior(x, w, oy, ob, 0.5), _frame(x, w, oy, ob)]
    out.append(hanging_items(x + 5, oy + 6, w - 10, 5, "meat"))
    out.append(f'<rect x="{x+w*0.1:.1f}" y="{ob-22}" width="{w*0.8:.1f}" height="5" fill="{C["metal"]}"/>')
    for i in range(4):
        out.append(f'<ellipse cx="{x+w*0.18+i*w*0.2:.1f}" cy="{ob-19}" rx="4" ry="3.2" fill="#c9743a"/>')
    out.append(f'<rect x="{x+w*0.1:.1f}" y="{ob-12}" width="{w*0.8:.1f}" height="12" fill="{C["brick3"]}"/>')
    for i in range(5):
        out.append(f'<rect x="{x+w*0.14+i*w*0.16:.1f}" y="{ob-9}" width="3" height="6" fill="{C["goldHi"]}" opacity="0.7"/>')
    out.append(f'<path d="M{x+w*0.4:.1f} {oy+6} q6 -8 0 -14" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.16"/>')
    return "".join(out)


def k_mobile(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.7), _frame(x, w, oy, ob, C["blue"])]
    for i in range(3):
        out.append(f'<rect x="{x+3:.1f}" y="{oy+6+i*9}" width="{w-6:.1f}" height="1.2" fill="{C["metal"]}"/>')
        for j in range(int((w - 8) / 5)):
            out.append(f'<rect x="{x+5+j*5:.1f}" y="{oy+3+i*9}" width="3" height="4" rx="0.6" fill="{C["ink"]}"/>')
    out.append(f'<rect x="{x+w*0.3:.1f}" y="{ob-16}" width="{w*0.4:.1f}" height="16" fill="{C["blueDk"]}"/>')
    out.append(f'<rect x="{x+w*0.32:.1f}" y="{ob-15}" width="{w*0.36:.1f}" height="6" fill="{C["waterHi"]}" opacity="0.5"/>')
    return "".join(out)


def k_attar(x, w, oy, ob):
    """عطارة — sacks of herbs, jars, bunches hanging."""
    out = [_interior(x, w, oy, ob, 0.35), _frame(x, w, oy, ob)]
    out.append(hanging_items(x + 4, oy + 6, w - 8, 6, "bunch"))
    for i in range(int((w - 10) / 7)):
        out.append(f'<rect x="{x+5+i*7:.1f}" y="{ob-20}" width="5.4" height="7" rx="1" fill="{pick(["#b8862f", "#8a6b2a", "#6f8a3a", "#a8433a"])}" opacity="0.9"/>')
    for i in range(3):
        out.append(sack(x + 4 + i * 13, SHOP_B - 1, 12, 13, pick(["#e6d6b4", "#d9c49a", "#cbb98f"])))
    return "".join(out)


def k_fruit(x, w, oy, ob):
    """خضار وفاكهة — crates stacked outside, a scale, an awning."""
    out = [_interior(x, w, oy, ob, 0.28)]
    for row in range(3):
        for i in range(int((w - 6) / 14)):
            cols = pick([C["red"], C["gold"], C["green"], C["purple"], "#d97a3c"])
            out.append(crate(x + 4 + i * 14, SHOP_B - 1 - row * 9, 12, 8, C["wood"], cols))
    out.append(f'<rect x="{x+w*0.3:.1f}" y="{ob-14}" width="9" height="14" fill="{C["metal"]}"/>')
    out.append(f'<ellipse cx="{x+w*0.3+4:.1f}" cy="{ob-15}" rx="7" ry="2.4" fill="{C["metal"]}"/>')
    out.append(f'<ellipse cx="{x+w*0.3+4:.1f}" cy="{ob-17}" rx="5" ry="1.6" fill="{C["red"]}" opacity="0.9"/>')
    return "".join(out)


def k_chicken(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.4), _frame(x, w, oy, ob)]
    out.append(chicken_cage(x + 4, SHOP_B - 2, w - 8, 14))
    out.append(f'<rect x="{x+w*0.2:.1f}" y="{ob-22}" width="{w*0.6:.1f}" height="3" fill="{C["metal"]}"/>')
    for i in range(3):
        out.append(f'<path d="M{x+w*0.26+i*w*0.2:.1f} {ob-19} q1 6 -1 9" stroke="{C["cream"]}" stroke-width="2.4" fill="none" opacity="0.8"/>')
    return "".join(out)


def k_shoes(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.5), _frame(x, w, oy, ob)]
    for row in range(3):
        out.append(f'<rect x="{x+3:.1f}" y="{oy+8+row*10}" width="{w-6:.1f}" height="1.2" fill="{C["woodDk"]}"/>')
        for j in range(int((w - 8) / 6)):
            out.append(f'<path d="M{x+5+j*6:.1f} {oy+7+row*10} q2 -3 4 0 l1 1 l-5 0 Z" fill="{pick([C["ink"], C["wood"], C["red"], C["cream"]])}"/>')
    out.append(f'<rect x="{x+w*0.34:.1f}" y="{ob-12}" width="{w*0.3:.1f}" height="12" fill="{C["wood"]}"/>')
    return "".join(out)


def k_cane(x, w, oy, ob):
    """عصير قصب — a press, stalks, a counter of glasses."""
    out = [_interior(x, w, oy, ob, 0.45), _frame(x, w, oy, ob, C["greenDk"])]
    for i in range(6):
        out.append(f'<rect x="{x+w*0.12+i*3:.1f}" y="{oy+4}" width="2.2" height="{rnd(16,30):.0f}" fill="{C["green"]}" opacity="0.9"/>')
    out.append(f'<rect x="{x+w*0.42:.1f}" y="{ob-26}" width="14" height="18" rx="2" fill="{C["metal"]}"/>')
    out.append(f'<circle cx="{x+w*0.42+7:.1f}" cy="{ob-17}" r="5" fill="{C["steelDk"] if "steelDk" in C else C["metal"]}"/>')
    out.append(f'<rect x="{x+w*0.62:.1f}" y="{ob-12}" width="{w*0.3:.1f}" height="12" fill="{C["wood"]}"/>')
    for i in range(3):
        out.append(f'<rect x="{x+w*0.66+i*7:.1f}" y="{ob-18}" width="4" height="7" rx="1" fill="{C["greenLt"]}" opacity="0.9"/>')
    return "".join(out)


def k_foul(x, w, oy, ob):
    """فول وطعمية — a street cart front with a big pot and trays."""
    out = [_interior(x, w, oy, ob, 0.6), _frame(x, w, oy, ob, C["metal"])]
    out.append(f'<rect x="{x+2:.1f}" y="{ob-20}" width="{w-4:.1f}" height="20" fill="{C["metal"]}"/>')
    out.append(f'<rect x="{x+2:.1f}" y="{ob-20}" width="{w-4:.1f}" height="2" fill="#ffffff" opacity="0.3"/>')
    for i in range(2):
        cx = x + w * (0.32 + i * 0.36)
        out.append(f'<ellipse cx="{cx:.1f}" cy="{ob-21}" rx="8" ry="3" fill="{C["steelDk"] if "steelDk" in C else C["metal"]}"/>')
        out.append(f'<path d="M{cx-8:.1f} {ob-21} q0 -8 8 -8 q8 0 8 8 Z" fill="{C["gold"]}" opacity="0.85"/>')
        out.append(f'<path d="M{cx-2:.1f} {ob-30} q3 -6 0 -10" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.35"/>')
    out.append(f'<rect x="{x+w*0.1:.1f}" y="{ob-32}" width="{w*0.8:.1f}" height="1.4" fill="{C["metal"]}"/>')
    return "".join(out)


def k_books(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.45), _frame(x, w, oy, ob)]
    for row in range(3):
        out.append(f'<rect x="{x+3:.1f}" y="{oy+9+row*11}" width="{w-6:.1f}" height="1.2" fill="{C["woodDk"]}"/>')
        for j in range(int((w - 8) / 3.6)):
            out.append(f'<rect x="{x+4+j*3.6:.1f}" y="{oy+3+row*11}" width="2.8" height="6" fill="{pick([C["red"], C["blue"], C["green"], C["gold"], C["cream"], C["purple"]])}" opacity="0.95"/>')
    out.append(f'<rect x="{x+3:.1f}" y="{ob-9:.1f}" width="{w*0.7:.1f}" height="9" fill="{C["wood"]}"/>')
    for i in range(4):
        out.append(f'<rect x="{x+5+i*7:.1f}" y="{ob-14}" width="6" height="5" fill="{pick([C["red"], C["blue"], C["gold"]])}"/>')
    return "".join(out)


def k_gold(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.85), _frame(x, w, oy, ob, C["gold"])]
    out.append(f'<rect x="{x+3:.1f}" y="{oy+6}" width="{w-6:.1f}" height="{ob-oy-12:.1f}" fill="{C["glassLit"]}" opacity="0.35"/>')
    for i in range(3):
        out.append(f'<rect x="{x+5:.1f}" y="{oy+12+i*10}" width="{w-10:.1f}" height="1.4" fill="{C["gold"]}"/>')
        for j in range(int((w - 10) / 5)):
            out.append(f'<circle cx="{x+7+j*5:.1f}" cy="{oy+10+i*10}" r="1.4" fill="{C["goldHi"]}"/>')
    return "".join(out)


def k_workshop(x, w, oy, ob):
    """ورشة — a shutter half up, a scooter being fixed, tools."""
    out = [_interior(x, w, oy, ob, 0.22)]
    # half-closed roll shutter
    out.append(f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{(ob-oy)*0.38:.1f}" fill="{C["metal"]}"/>')
    for i in range(int((ob - oy) * 0.38 / 3)):
        out.append(f'<rect x="{x:.1f}" y="{oy+i*3:.1f}" width="{w:.1f}" height="1.2" fill="#000" opacity="0.16"/>')
    out.append(tyre(x + w * 0.22, SHOP_B - 1, 8))
    out.append(f'<path d="M{x+w*0.3:.1f} {SHOP_B-14} l{w*0.3:.1f} 0" stroke="{C["ink"]}" stroke-width="3" opacity="0.8"/>')
    out.append(f'<rect x="{x+w*0.66:.1f}" y="{ob-20}" width="10" height="20" fill="{C["red"]}"/>')
    return "".join(out)


def k_super(x, w, oy, ob):
    out = [_interior(x, w, oy, ob, 0.7), _frame(x, w, oy, ob, C["metal"])]
    for row in range(3):
        out.append(f'<rect x="{x+3:.1f}" y="{oy+8+row*10}" width="{w-6:.1f}" height="1.2" fill="{C["metal"]}"/>')
        out.append(_shelf_goods(x + 4, oy + 8 + row * 10, w - 8, max(4, int(w / 8))))
    out.append(f'<rect x="{x+w*0.36:.1f}" y="{ob-13}" width="{w*0.28:.1f}" height="13" fill="{C["cream"]}"/>')
    out.append(f'<rect x="{x+w*0.36:.1f}" y="{ob-13}" width="{w*0.28:.1f}" height="1.4" fill="#ffffff" opacity="0.3"/>')
    return "".join(out)


def _stock(x, w, oy, ob, seed=0):
    """Fill the opening: shelves of goods, stacked crates, a sack or two."""
    random.seed(seed)
    out = []
    rows = 3
    for r in range(rows):
        yy = oy + 14 + r * (ob - oy - 22) / rows
        out.append(f'<rect x="{x+w*0.1:.1f}" y="{yy:.1f}" width="{w*0.8:.1f}" height="1.4" fill="{C["woodDk"]}" opacity="0.9"/>')
        out.append(_shelf_goods(x + w * 0.12, yy, w * 0.76, max(4, int(w / 9))))
    # crates on the floor
    for i in range(max(2, int(w / 22))):
        cx = x + 4 + i * (w - 8) / max(2, int(w / 22))
        out.append(crate(cx, ob - 1, min(16, w / 5), rnd(7, 11), C["wood"],
                         pick([C["red"], C["gold"], C["green"], C["purple"]])))
    return "".join(out)


def _person(x, y, col=None, h=26):
    col = col or C["ink"]
    return (f'<g opacity="0.9"><ellipse cx="{x}" cy="{y-h*0.62:.1f}" rx="{h*0.12:.1f}" ry="{h*0.13:.1f}" fill="{col}"/>'
            f'<path d="M{x-h*0.16:.1f} {y} q{h*0.02:.1f} -{h*0.42:.1f} {h*0.16:.1f} -{h*0.44:.1f} '
            f'q{h*0.14:.1f} 0 {h*0.16:.1f} {h*0.44:.1f} Z" fill="{col}"/></g>')


KINDS = {
    "grocery": k_grocery, "kiosk": k_kiosk, "press": k_press, "koshary": k_koshary,
    "pharmacy": k_pharmacy, "ahwa": k_ahwa, "hardware": k_hardware, "barber": k_barber,
    "bakery": k_bakery, "grill": k_grill, "mobile": k_mobile, "attar": k_attar,
    "fruit": k_fruit, "chicken": k_chicken, "shoes": k_shoes, "cane": k_cane,
    "foul": k_foul, "books": k_books, "gold": k_gold, "workshop": k_workshop,
    "super": k_super,
}


def shop(x, w, kind, name, seed, sign_style=None, awn=True, upper=True):
    """Draw one shopfront between x and x+w, wall from y=0 to the pavement."""
    random.seed(seed)
    out = []
    wall, tone = _wall(x, w, seed)
    out.append(wall)

    # first-floor windows above the shop (the building keeps going up)
    if upper:
        out.append(f'<rect x="{x:.1f}" y="0" width="{w:.1f}" height="2.6" fill="#000" opacity="0.18"/>')
        n = max(1, int(w / 32))
        for i in range(n):
            wx = x + 7 + i * (w - 12) / n
            ww = min(20, (w - 12) / n - 8)
            lit = random.random() < 0.38
            out.append(f'<rect x="{wx:.1f}" y="9" width="{ww:.1f}" height="17" fill="{C["glassLit"] if lit else C["glass"]}"/>')
            out.append(f'<rect x="{wx:.1f}" y="9" width="{ww:.1f}" height="2.2" fill="#ffffff" opacity="0.22"/>')
            out.append(f'<rect x="{wx-1.4:.1f}" y="7.4" width="{ww+2.8:.1f}" height="1.8" fill="{C["plaster3"]}"/>')
            if random.random() < 0.55:
                out.append(f'<rect x="{wx-2:.1f}" y="26" width="{ww+4:.1f}" height="2.4" fill="{C["plaster2"]}"/>')
                for r in range(int((ww + 4) / 3)):
                    out.append(f'<rect x="{wx-1+r*3:.1f}" y="21" width="0.8" height="5" fill="{C["iron"]}" opacity="0.85"/>')
                if random.random() < 0.45:
                    out.append(laundry(wx - 1, 28.6, ww + 2, 3))
            if random.random() < 0.3:
                out.append(ac_unit(wx + 2, 31, 13, 8))
        if random.random() < 0.4:
            out.append(f'<rect x="{x:.1f}" y="36" width="{w:.1f}" height="1.6" fill="#ffffff" opacity="0.2"/>')

    oy, ob = 44.0, SHOP_B - 6.0
    oy = rnd(38, 52)
    ob = SHOP_B - rnd(3, 9)
    shut = random.random() < 0.09

    inset = rnd(0, 9) if random.random() < 0.5 else 0
    if inset:
        out.append(f'<rect x="{x:.1f}" y="{oy:.1f}" width="{inset:.1f}" height="{ob-oy:.1f}" fill="{C["plaster2"]}"/>')
        out.append(f'<rect x="{x+w-inset:.1f}" y="{oy:.1f}" width="{inset:.1f}" height="{ob-oy:.1f}" fill="{C["plaster2"]}"/>')
        out.append(f'<rect x="{x:.1f}" y="{oy:.1f}" width="{inset:.1f}" height="{ob-oy:.1f}" fill="#000" opacity="0.12"/>')
    if shut:
        # a roll-up shutter pulled down, with a small door and some graffiti
        out.append(f'<rect x="{x+1:.1f}" y="{oy:.1f}" width="{w-2:.1f}" height="{ob-oy:.1f}" fill="{C["metal"]}"/>')
        for i in range(int((ob - oy) / 3.2)):
            out.append(f'<rect x="{x+1:.1f}" y="{oy+i*3.2:.1f}" width="{w-2:.1f}" height="1.3" fill="#000" opacity="0.14"/>')
            out.append(f'<rect x="{x+1:.1f}" y="{oy+i*3.2+1.3:.1f}" width="{w-2:.1f}" height="0.7" fill="#ffffff" opacity="0.1"/>')
        out.append(f'<rect x="{x+1:.1f}" y="{ob-2.4:.1f}" width="{w-2:.1f}" height="2.4" fill="{C["iron"]}"/>')
        for k in range(3):
            out.append(f'<path d="M{x+w*0.2+k*4:.1f} {ob-10} q4 -6 8 0" stroke="{C["red"]}" stroke-width="1.4" fill="none" opacity="0.5"/>')
    else:
        out.append(KINDS[kind](x, w, oy, ob))
        if kind not in ("ahwa", "workshop", "koshary", "bakery", "grill", "foul"):
            out.append(_stock(x, w, oy, ob, seed + 5))
        if random.random() < 0.4:
            out.append(_person(x + w * rnd(0.25, 0.7), ob - 2, C["ink"], rnd(20, 27)))

    # sign: sized to the name, so the lettering always fits its board and is
    # big enough to read from the driver's seat
    style = sign_style or pick(SIGN_STYLES)
    fg = pick([C["goldHi"], C["cream"], C["white"], C["gold"]])
    bg = pick([C["teal"], C["red"], C["blue"], C["ink"], C["greenDk"], C["purple"]])
    size = fit_sign(w - 14, name, 22)
    sh = size * 1.34 + 3
    sub = None
    if random.random() < 0.45:
        sub = pick(['ت: ٠١٠ ٢٣٤ ٥٦٧٨', 'مفتوح حتى ٢ ص', 'جملة وقطاعي', 'ت: ٠١٢ ٧٧٨ ٩٩٠'])
        sh += size * 0.55
    oy = max(oy, sh + 7)                     # keep the board inside the storey
    brand = AC.BRANDS.get(name)
    if brand:
        bsh = max(21.0, min(31.0, w * 0.235))
        boy = max(oy, bsh + 6)
        out.append(AC.brand_board(x + 2.5, boy - bsh - 1, w - 5, bsh, name, **brand))
    elif style == "box":
        out.append(sign_box(x + 3, oy - sh - 1, w - 6, sh, name, bg, fg, size, sub))
    elif style == "blade":
        out.append(sign_box(x + 3, oy - sh - 1, w - 16, sh - 1, name, bg, fg, fit_sign(w - 26, name, 20), sub))
        out.append(blade_sign(x + w - 10, oy - sh * 0.7, 11, name[:6], bg, fg, fit_sign(34, name[:6], 10), sh + 16))
    elif style == "painted":
        out.append(painted_sign(x + 2, oy - sh - 6, w - 4, sh + 5, name, fg, size))
    elif style == "banner":
        out.append(banner_sign(x + 2, oy - sh - 2, w - 4, sh, name, bg, fg, size))
    elif style == "neon":
        out.append(neon_sign(x + 6, oy - sh - 2, w - 12, sh - 1, name,
                             pick([C["redHi"], C["cool"], C["goldHi"]]), fit_sign(w - 26, name, 20)))
    else:
        out.append(sign_box(x + 6, oy - sh - 1, w - 12, sh - 2, name, C["cream"], C["ink"], fit_sign(w - 26, name, 20), sub))

    if awn and not shut and random.random() < 0.84:
        aw_frac = pick([1.0, 1.0, 0.72, 0.6])
        aw_w = (w - 2) * aw_frac
        aw_x = x + 1 + (w - 2 - aw_w) * (0 if random.random() < 0.6 else 1)
        out.append(awning(aw_x, oy + 1, aw_w, pick(AWN), pick(AWN), rnd(7, 13), random.random() < 0.6))
    elif random.random() < 0.4:
        # a narrow fabric banner under the sign instead
        out.append(banner_sign(x + w * 0.2, oy + 1, w * 0.6, 8, name.split()[0], pick(AWN), C["cream"], 7))

    # a doorway step + a bit of pavement litter
    out.append(f'<rect x="{x:.1f}" y="{SHOP_B-2}" width="{w:.1f}" height="2" fill="{C["kerb"]}"/>')
    return "".join(out)




# ------------------------------------------------------------------ not-shops
def wall_unit(x, w, seed, tone=None):
    """A blank stretch of building: plaster or brick, a window, pipes, a painted ad."""
    random.seed(seed)
    out = [_wall(x, w, seed, tone)[0]]
    # a window or two, high up
    for i in range(max(1, int(w / 40))):
        wx = x + 10 + i * 40
        if wx + 18 > x + w - 8:
            break
        out.append(f'<rect x="{wx:.1f}" y="14" width="18" height="18" fill="{C["glass"]}"/>')
        out.append(f'<rect x="{wx:.1f}" y="14" width="18" height="2.4" fill="#ffffff" opacity="0.2"/>')
        out.append(f'<rect x="{wx-1.6:.1f}" y="12" width="21" height="2" fill="{C["plaster3"]}"/>')
        if random.random() < 0.5:
            out.append(f'<rect x="{wx-2:.1f}" y="32" width="22" height="2.4" fill="{C["plaster2"]}"/>')
            for r in range(6):
                out.append(f'<rect x="{wx-1+r*3.6:.1f}" y="27" width="0.8" height="5" fill="{C["iron"]}" opacity="0.8"/>')
    # drainpipe, meter box, cables
    out.append(f'<rect x="{x+w-6:.1f}" y="0" width="2.6" height="{SHOP_B}" fill="{C["metal"]}" opacity="0.55"/>')
    if random.random() < 0.6:
        out.append(f'<rect x="{x+8:.1f}" y="52" width="14" height="11" rx="1" fill="{C["metal"]}" opacity="0.8"/>')
        out.append(f'<rect x="{x+8:.1f}" y="52" width="14" height="2" fill="#ffffff" opacity="0.25"/>')
    # a hand-painted advert on the wall, the way every Cairo wall carries one
    if random.random() < 0.55:
        bw = w - 16
        out.append(f'<rect x="{x+8:.1f}" y="{SHOP_B-56}" width="{bw:.1f}" height="30" fill="{pick([C["teal"], C["blue"], C["red"]])}" opacity="0.9"/>')
        out.append(f'<rect x="{x+8:.1f}" y="{SHOP_B-56}" width="{bw:.1f}" height="2.4" fill="#ffffff" opacity="0.25"/>')
        out.append(f'<rect x="{x+14:.1f}" y="{SHOP_B-48}" width="{bw-12:.1f}" height="3" fill="{C["cream"]}" opacity="0.7"/>')
        out.append(f'<rect x="{x+20:.1f}" y="{SHOP_B-40}" width="{bw*0.55:.1f}" height="2.4" fill="{C["goldHi"]}" opacity="0.6"/>')
    # peeling paint
    for i in range(5):
        px, py = x + rnd(2, max(3, w - 6)), rnd(60, SHOP_B - 6)
        out.append(f'<path d="M{px:.0f} {py:.0f} q{rnd(2,5):.0f} {rnd(-3,3):.0f} {rnd(4,7):.0f} 0 q-2 {rnd(3,6):.0f} -{rnd(4,7):.0f} 0 Z" '
                   f'fill="{C["plaster3"]}" opacity="0.5"/>')
    return "".join(out)


def door_unit(x, w, seed):
    """A building entrance: a tall wooden door, two steps, a small plaque."""
    random.seed(seed)
    out = [_wall(x, w, seed)[0]]
    dw = min(26, w - 12)
    dx = x + (w - dw) / 2
    out.append(f'<rect x="{dx-2:.1f}" y="{SHOP_B-52}" width="{dw+4:.1f}" height="52" fill="{C["plaster3"]}"/>')
    out.append(f'<rect x="{dx:.1f}" y="{SHOP_B-50}" width="{dw:.1f}" height="50" fill="{C["woodDk"]}"/>')
    out.append(f'<rect x="{dx:.1f}" y="{SHOP_B-50}" width="{dw*0.45:.1f}" height="50" fill="{C["wood"]}"/>')
    for k in range(4):
        out.append(f'<rect x="{dx+2:.1f}" y="{SHOP_B-46+k*11}" width="{dw-4:.1f}" height="1.2" fill="#000" opacity="0.2"/>')
    out.append(f'<circle cx="{dx+dw*0.7:.1f}" cy="{SHOP_B-26}" r="1.6" fill="{C["gold"]}"/>')
    out.append(f'<rect x="{dx-4:.1f}" y="{SHOP_B-2}" width="{dw+8:.1f}" height="4" fill="{C["kerb"]}"/>')
    out.append(f'<rect x="{dx-4:.1f}" y="{SHOP_B-2}" width="{dw+8:.1f}" height="1.2" fill="#ffffff" opacity="0.3"/>')
    out.append(f'<rect x="{dx-1:.1f}" y="{SHOP_B-58}" width="{dw+2:.1f}" height="8" fill="{C["ink"]}" opacity="0.85"/>')
    return "".join(out)


def shutter_unit(x, w, seed):
    """A closed shop: a ribbed metal shutter, a faded sign above, a step."""
    random.seed(seed)
    out = [_wall(x, w, seed)[0]]
    top = 44
    out.append(f'<rect x="{x+4:.1f}" y="{top}" width="{w-8:.1f}" height="{SHOP_B-top-4:.1f}" fill="{C["metal"]}"/>')
    for i in range(int((SHOP_B - top) / 3.4)):
        out.append(f'<rect x="{x+4:.1f}" y="{top+i*3.4:.1f}" width="{w-8:.1f}" height="1.4" fill="#000" opacity="0.16"/>')
        out.append(f'<rect x="{x+4:.1f}" y="{top+i*3.4+1.4:.1f}" width="{w-8:.1f}" height="0.8" fill="#ffffff" opacity="0.12"/>')
    out.append(f'<rect x="{x+4:.1f}" y="{SHOP_B-6:.1f}" width="{w-8:.1f}" height="2.4" fill="{C["iron"]}"/>')
    # faded sign and a hand-written "للايجار"
    out.append(sign_box(x + 5, top - 15, w - 10, 13, "للايجار", "#e8dcc0", "#8a6a44", min(10, 5 + w / 22)))
    for k in range(2):
        out.append(f'<path d="M{x+w*0.2+k*8:.1f} {SHOP_B-18} q5 -8 10 0" stroke="{C["red"]}" stroke-width="1.6" fill="none" opacity="0.45"/>')
    return "".join(out)


def stairs_unit(x, w, seed):
    """The stairwell entrance that every Cairo block has, with an iron rail."""
    random.seed(seed)
    out = [_wall(x, w, seed)[0]]
    out.append(f'<rect x="{x+6:.1f}" y="{SHOP_B-46}" width="{w-12:.1f}" height="46" fill="{C["deep"]}"/>')
    for i in range(5):
        out.append(f'<rect x="{x+6:.1f}" y="{SHOP_B-46+i*9:.1f}" width="{w-12:.1f}" height="9" '
                   f'fill="{C["plaster2"] if i % 2 else C["plaster"]}" opacity="0.9"/>')
    out.append(f'<rect x="{x+6:.1f}" y="{SHOP_B-46}" width="{w-12:.1f}" height="3" fill="#000" opacity="0.3"/>')
    for r in range(int((w - 12) / 4)):
        out.append(f'<rect x="{x+8+r*4:.1f}" y="{SHOP_B-40}" width="0.9" height="10" fill="{C["iron"]}" opacity="0.8"/>')
    out.append(f'<rect x="{x+6:.1f}" y="{SHOP_B-41}" width="{w-12:.1f}" height="1.6" fill="{C["iron"]}"/>')
    # a lamp over the entrance
    out.append(f'<rect x="{x+w/2-0.7:.1f}" y="{SHOP_B-58}" width="1.4" height="8" fill="{C["iron"]}"/>')
    out.append(f'<circle cx="{x+w/2:.1f}" cy="{SHOP_B-50}" r="2.4" fill="{C["goldHi"]}"/>')
    out.append(f'<circle cx="{x+w/2:.1f}" cy="{SHOP_B-50}" r="8" fill="{C["goldHi"]}" opacity="0.14"/>')
    return "".join(out)


def alley_unit(x, w, seed):
    """A dark gap between two buildings, with a glimpse of the back street."""
    random.seed(seed)
    out = [f'<rect x="{x:.1f}" y="0" width="{w:.1f}" height="{SHOP_B}" fill="{C["deep"]}"/>']
    out.append(f'<rect x="{x:.1f}" y="0" width="{w:.1f}" height="{SHOP_B}" fill="#1b120c" opacity="0.6"/>')
    # a sliver of the next street: a lit wall and a doorway far back
    out.append(f'<rect x="{x+w*0.2:.1f}" y="{SHOP_B-70}" width="{w*0.6:.1f}" height="70" fill="{C["plaster2"]}" opacity="0.35"/>')
    out.append(f'<rect x="{x+w*0.42:.1f}" y="{SHOP_B-46}" width="{w*0.2:.1f}" height="46" fill="{C["glassLit"]}" opacity="0.22"/>')
    # pipes and a bin in the alley mouth
    out.append(f'<rect x="{x+2:.1f}" y="0" width="2.2" height="{SHOP_B}" fill="{C["metal"]}" opacity="0.5"/>')
    out.append(f'<path d="M{x+w*0.5:.1f} 0 L{x+w*0.5:.1f} {SHOP_B-60}" stroke="{C["metal"]}" stroke-width="1.4" opacity="0.4"/>')
    out.append(f'<ellipse cx="{x+w*0.5:.1f}" cy="{SHOP_B-4}" rx="{w*0.18:.1f}" ry="4" fill="#000" opacity="0.4"/>')
    return "".join(out)


UNIT_DRAW = {
    "wall": lambda x, w, seed, *a: wall_unit(x, w, seed),
    "door": lambda x, w, seed, *a: door_unit(x, w, seed),
    "shutter": lambda x, w, seed, *a: shutter_unit(x, w, seed),
    "stairs": lambda x, w, seed, *a: stairs_unit(x, w, seed),
    "alley": lambda x, w, seed, *a: alley_unit(x, w, seed),
}


def row(units, seed0=700):
    """units: list of (kind, name, weight) where kind is a shop kind or a unit
    kind. Returns (svg, total_width). The row fills the strip exactly."""
    widths = fit_widths([u[2] for u in units])
    out = []
    x = 0
    for i, (u, w) in enumerate(zip(units, widths)):
        kind, name = u[0], u[1]
        if kind in UNIT_DRAW:
            out.append(UNIT_DRAW[kind](x, w, seed0 + i * 17, name))
        else:
            out.append(shop(x, w, kind, name, seed=seed0 + i * 13))
        x += w
    return "".join(out), x


def shop_row(items, top=0.0):
    """items: list of (kind, name, weight). Returns (svg, total_width)."""
    widths = fit_widths([w for (_, _, w) in items])
    out = []
    x = 0
    for i, ((kind, name, _), w) in enumerate(zip(items, widths)):
        out.append(shop(x, w, kind, name, seed=700 + i * 13))
        x += w
    return "".join(out), x
