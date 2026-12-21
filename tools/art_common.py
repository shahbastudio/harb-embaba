#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حرب إمبابة — shared art kit.

Every stage is built from these pieces so the five places belong to one
illustrated world: a warmer, livelier Egyptian palette, a prop library for the
pavement, and a shopfront generator where every shop is drawn differently
(goods on display, a counter, a fridge, hanging stock, a blade sign, a painted
wall sign, a roll-up shutter ...).

Authored in design units (1280 x 720) and rendered at 3x by tools/render_svg.js.
"""
import math
import random

W = 1280
SCALE = 3

C = {
    # sky
    "skyTop":  "#4f89a8", "skyMid": "#93b3b4", "skyLow": "#f0c98a",
    "skyHor":  "#f7b878", "sun": "#fff6d8", "haze": "#f2d6a8",
    "cloudLit": "#ffd9a6", "cloudDk": "#c99a86",
    # water
    "water": "#4f9a9c", "waterHi": "#a6dcd2", "waterDk": "#2f6f74",
    "iron": "#39403f", "ironHi": "#8a938c",
    # masonry
    "brick": "#bb5a3b", "brick2": "#cd7148", "brick3": "#9c4630", "brick4": "#d98a55",
    "plaster": "#edd0a2", "plaster2": "#dcb887", "plaster3": "#f4dfba",
    "concrete": "#c3b6a0", "tile": "#8fb0a6",
    "roof": "#8d5334", "roofDk": "#633823",
    "shadow": "#7d4c35", "deep": "#3a2318",
    "glass": "#2d4140", "glassLit": "#ffcb70", "glassLit2": "#ffe4a4",
    "wood": "#9a6438", "woodDk": "#6d4326", "metal": "#68716c",
    "steel": "#9aa39c", "steelDk": "#6b736d", "cool": "#8fe6ff",
    "green": "#7f9553", "greenDk": "#54663a", "greenLt": "#a3b96e",
    "asphalt": "#4d4438", "asphaltHi": "#635847", "asphaltDk": "#332c24",
    "kerb": "#c9b391", "sand": "#e2bd88",
    "teal": "#3f9d92", "turq": "#6fc4b2",
    "gold": "#eab04c", "goldHi": "#ffd98a",
    "red": "#c4422f", "redHi": "#e8624a", "blue": "#3f79a8", "blueDk": "#2b567a",
    "purple": "#7c4a78", "white": "#fbf2e0", "cream": "#f6e6c8",
    "ink": "#2a1c12",
}

AWN = ["#c4422f", "#eab04c", "#3f9d92", "#3f79a8", "#7c4a78", "#7f9553", "#d97a3c"]

SIGN_STYLES = ["box", "blade", "painted", "banner", "neon", "plaque"]


def head(w, h, extra=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*SCALE}" height="{h*SCALE}" '
            f'viewBox="0 0 {w} {h}" shape-rendering="geometricPrecision">'
            f'<defs>{extra}</defs>')


def rnd(a, b):
    return a + random.random() * (b - a)


def pick(seq):
    return random.choice(seq)


def fit_widths(widths, total=W):
    """Scale a list of shop widths so it fills the strip exactly — the shop row
    then repeats with no seam and no mirrored lettering."""
    s = float(sum(widths))
    out = [int(round(w * total / s)) for w in widths]
    out[-1] += total - sum(out)
    return out


# ------------------------------------------------------------------ type
FONT_SIGN = "Lalezar, Cairo, sans-serif"


def _txt(x, y, s, size, fill, anchor="middle", weight=400, extra="", opacity=None):
    op = f' opacity="{opacity:.2f}"' if opacity is not None else ''
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{FONT_SIGN}" font-weight="{weight}" '
            f'font-size="{size:.1f}" fill="{fill}" text-anchor="{anchor}"{op} {extra}>{s}</text>')


def sign_box(x, y, w, h, text, bg, fg, size=11, sub=None):
    """A painted board on a shopfront. Two details do the street-level work: the
    lettering sits on a soft shadow so it reads against any ground, and the board
    carries a little weather - a scuffed face and a chipped corner."""
    out = [f'<g><rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="1.8" fill="{bg}"/>',
           f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h*0.34:.1f}" rx="1.8" fill="#ffffff" opacity="0.07"/>',
           f'<rect x="{x:.1f}" y="{y+h-1.6:.1f}" width="{w:.1f}" height="1.6" fill="#000000" opacity="0.18"/>',
           f'<rect x="{x+1.1:.1f}" y="{y+1.1:.1f}" width="{w-2.2:.1f}" height="{h-2.2:.1f}" rx="1.2" '
           f'fill="none" stroke="{fg}" stroke-width="0.8" opacity="0.6"/>']
    ty = (y + h / 2 + size * 0.36) if not sub else (y + h * 0.62)
    out.append(_txt(x + w / 2 + 0.7, ty + 0.9, text, size, "#000000", opacity=0.38))
    out.append(_txt(x + w / 2, ty, text, size, fg))
    if sub:
        ss = max(5.0, size * 0.50)
        out.append(_txt(x + w / 2, y + h - 2.2, sub, ss, fg, opacity=0.6))
    random.seed(int(x * 7 + y * 3) & 0xffff)
    for _ in range(2):
        sx, sy = x + rnd(2, max(3, w - 6)), y + rnd(1, max(2, h - 3))
        out.append(f'<rect x="{sx:.1f}" y="{sy:.1f}" width="{rnd(2, 7):.1f}" height="{rnd(0.6, 1.3):.1f}" '
                   f'fill="#000000" opacity="{rnd(0.10, 0.20):.2f}"/>')
    out.append(f'<path d="M{x+w-4:.1f} {y:.1f} l4 0 l0 4 Z" fill="#000000" opacity="0.22"/>')
    out.append('</g>')
    return "".join(out)


def blade_sign(x, y, w, text, bg, fg, size=8.5, drop=34):
    """A sign hanging perpendicular to the wall, reading down the shop side."""
    chars = list(text.replace(" ", ""))
    step = drop / max(1, len(chars))
    out = [f'<g><rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{drop:.1f}" rx="2" fill="{bg}"/>',
           f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="2.4" fill="#ffffff" opacity="0.22"/>',
           f'<rect x="{x:.1f}" y="{y+drop-2.4:.1f}" width="{w:.1f}" height="2.4" fill="#000" opacity="0.18"/>',
           f'<rect x="{x+w*0.34:.1f}" y="{y-drop*0.16:.1f}" width="1.4" height="{drop*0.18:.1f}" fill="{C["iron"]}"/>']
    for i, ch in enumerate(chars):
        out.append(_txt(x + w / 2, y + step * (i + 0.82), ch, size, fg))
    out.append('</g>')
    return "".join(out)


def painted_sign(x, y, w, h, text, fg, size=13, shadow=True):
    """Sign-painter lettering straight on the wall, with a hand-brushed rule."""
    out = ['<g>']
    if shadow:
        out.append(_txt(x + w / 2 + 0.9, y + h / 2 + size * 0.36 + 0.9, text, size, "#000000", extra='opacity="0.18"'))
    out.append(_txt(x + w / 2, y + h / 2 + size * 0.36, text, size, fg))
    out.append(f'<rect x="{x+w*0.12:.1f}" y="{y+h-1.4:.1f}" width="{w*0.76:.1f}" height="1.1" fill="{fg}" opacity="0.5"/>')
    out.append('</g>')
    return "".join(out)


def banner_sign(x, y, w, h, text, bg, fg, size=12):
    """A cloth banner strung across the front, with eyelets and a slight sag."""
    sag = 2.6
    out = [f'<g><path d="M{x:.1f} {y:.1f} Q{x+w/2:.1f} {y+sag:.1f} {x+w:.1f} {y:.1f} '
           f'L{x+w:.1f} {y+h:.1f} Q{x+w/2:.1f} {y+h+sag:.1f} {x:.1f} {y+h:.1f} Z" fill="{bg}"/>',
           f'<path d="M{x:.1f} {y:.1f} Q{x+w/2:.1f} {y+sag:.1f} {x+w:.1f} {y:.1f}" stroke="#000" '
           f'stroke-width="0.8" fill="none" opacity="0.25"/>']
    out.append(_txt(x + w / 2, y + h / 2 + size * 0.4, text, size, fg))
    out.append('</g>')
    return "".join(out)


def neon_sign(x, y, w, h, text, glow, size=11):
    out = [f'<g><rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="2" fill="{C["ink"]}" opacity="0.9"/>',
           f'<rect x="{x-1.6:.1f}" y="{y-1.6:.1f}" width="{w+3.2:.1f}" height="{h+3.2:.1f}" rx="3" fill="none" '
           f'stroke="{glow}" stroke-width="0.9" opacity="0.55"/>']
    out.append(_txt(x + w / 2, y + h / 2 + size * 0.36, text, size, glow))
    out.append('</g>')
    return "".join(out)


def awning(x, y, w, c1, c2, depth=10, scallop=True):
    out = [f'<g><path d="M{x:.1f} {y:.1f} L{x+w:.1f} {y:.1f} L{x+w+3.5:.1f} {y+depth:.1f} '
           f'L{x-3.5:.1f} {y+depth:.1f} Z" fill="{c1}"/>']
    n = max(3, int(w / 9))
    for k in range(n):
        if k % 2 == 0:
            out.append(f'<path d="M{x+k*w/n:.1f} {y:.1f} L{x+(k+1)*w/n:.1f} {y:.1f} '
                       f'L{x+(k+1)*w/n+1.7:.1f} {y+depth:.1f} L{x+k*w/n-1.7:.1f} {y+depth:.1f} Z" fill="{c2}"/>')
    if scallop:
        for k in range(n):
            cx = x - 3.5 + (k + 0.5) * (w + 7) / n
            out.append(f'<path d="M{cx-(w+7)/(2*n):.1f} {y+depth:.1f} q{(w+7)/(2*n):.1f} 3.4 '
                       f'{(w+7)/n:.1f} 0" fill="{c1 if k%2 else c2}" opacity="0.95"/>')
    out.append(f'<rect x="{x-3.5:.1f}" y="{y+depth:.1f}" width="{w+7:.1f}" height="1.5" fill="#000" opacity="0.2"/></g>')
    return "".join(out)


# ------------------------------------------------------------------ props
def crate(x, y, w=13, h=8, fill=None, produce=None):
    fill = fill or C["wood"]
    out = [f'<rect x="{x:.1f}" y="{y-h:.1f}" width="{w}" height="{h}" fill="{fill}"/>',
           f'<rect x="{x:.1f}" y="{y-h:.1f}" width="{w}" height="1.2" fill="#ffffff" opacity="0.2"/>',
           f'<rect x="{x:.1f}" y="{y-1.4:.1f}" width="{w}" height="1.4" fill="#000" opacity="0.25"/>']
    if produce:
        for i in range(int(w / 2.6)):
            out.append(f'<circle cx="{x+1.3+i*2.6:.1f}" cy="{y-h-1.1:.1f}" r="1.4" fill="{produce}"/>')
    return "".join(out)


def sack(x, y, w=11, h=14, fill=None):
    fill = fill or "#e6d6b4"
    return (f'<g><path d="M{x} {y} q-1.4 -{h*0.55:.0f} {w*0.22:.0f} -{h*0.8:.0f} '
            f'q{w*0.28:.0f} -3 {w*0.56:.0f} 0 q{w*0.22:.0f} {h*0.25:.0f} {w*0.22:.0f} {h*0.8:.0f} Z" fill="{fill}"/>'
            f'<path d="M{x+w*0.22:.1f} {y-h*0.82:.1f} l{w*0.56:.1f} 0" stroke="#000" stroke-width="1" opacity="0.2"/>'
            f'<ellipse cx="{x+w/2:.1f}" cy="{y-h*0.84:.1f}" rx="{w*0.2:.1f}" ry="1.6" fill="#ffffff" opacity="0.25"/></g>')


def gas_cylinder(x, y, h=17, fill=None):
    fill = fill or "#c76a3a"
    return (f'<g><rect x="{x}" y="{y-h}" width="8" height="{h}" rx="2.4" fill="{fill}"/>'
            f'<rect x="{x}" y="{y-h}" width="2.2" height="{h}" rx="1" fill="#ffffff" opacity="0.22"/>'
            f'<rect x="{x+2.6}" y="{y-h-3}" width="2.8" height="3.4" fill="{C["metal"]}"/>'
            f'<circle cx="{x+4}" cy="{y-h-3.6}" r="1.7" fill="{C["metal"]}"/></g>')


def tyre(x, y, r=6):
    return (f'<g><circle cx="{x}" cy="{y-r}" r="{r}" fill="{C["ink"]}"/>'
            f'<circle cx="{x}" cy="{y-r}" r="{r*0.45:.1f}" fill="{C["asphaltHi"]}"/></g>')


def pot(x, y, w=9, h=8, plant=True):
    out = [f'<path d="M{x} {y-h} L{x+w} {y-h} L{x+w*0.82:.1f} {y} L{x+w*0.18:.1f} {y} Z" fill="{C["brick3"]}"/>',
           f'<rect x="{x}" y="{y-h}" width="{w}" height="1.6" fill="#ffffff" opacity="0.2"/>']
    if plant:
        for k in range(4):
            out.append(f'<path d="M{x+w/2:.1f} {y-h:.1f} q{(k-1.5)*3:.0f} -{rnd(4,9):.0f} {(k-1.5)*5:.0f} -{rnd(7,13):.0f}" '
                       f'stroke="{pick([C["green"], C["greenDk"], C["greenLt"]])}" stroke-width="1.6" fill="none"/>')
    return "".join(out)


def bucket(x, y, w=8, h=8, fill=None):
    fill = fill or C["blue"]
    return (f'<path d="M{x} {y-h} L{x+w} {y-h} L{x+w*0.84:.1f} {y} L{x+w*0.16:.1f} {y} Z" fill="{fill}"/>'
            f'<rect x="{x}" y="{y-h}" width="{w}" height="1.2" fill="#ffffff" opacity="0.28"/>')


def bread_tray(x, y, w=16):
    out = [f'<rect x="{x}" y="{y-3}" width="{w}" height="3" rx="1" fill="{C["metal"]}"/>']
    for i in range(int(w / 3.4)):
        out.append(f'<ellipse cx="{x+2+i*3.4:.1f}" cy="{y-3.6:.1f}" rx="1.8" ry="1.4" fill="#e8b96a"/>')
    return "".join(out)


def chicken_cage(x, y, w=18, h=13):
    out = [f'<rect x="{x}" y="{y-h}" width="{w}" height="{h}" fill="{C["woodDk"]}" opacity="0.9"/>']
    for i in range(int(w / 3)):
        out.append(f'<rect x="{x+1.5+i*3:.1f}" y="{y-h+1}" width="0.9" height="{h-2}" fill="{C["metal"]}" opacity="0.7"/>')
    for i in range(2):
        out.append(f'<ellipse cx="{x+5+i*8:.1f}" cy="{y-h*0.6:.1f}" rx="2.6" ry="2" fill="{C["white"]}"/>')
        out.append(f'<circle cx="{x+6.4+i*8:.1f}" cy="{y-h*0.6-1.4:.1f}" r="1.2" fill="{C["red"]}"/>')
    return "".join(out)


def shisha(x, y, h=17):
    return (f'<g><ellipse cx="{x}" cy="{y}" rx="5" ry="1.6" fill="#000" opacity="0.18"/>'
            f'<ellipse cx="{x}" cy="{y-h*0.4:.1f}" rx="4.6" ry="4" fill="{C["gold"]}"/>'
            f'<ellipse cx="{x}" cy="{y-h*0.4:.1f}" rx="2.6" ry="2.2" fill="{C["goldHi"]}" opacity="0.7"/>'
            f'<rect x="{x-0.8:.1f}" y="{y-h:.1f}" width="1.6" height="{h*0.6:.1f}" fill="{C["metal"]}"/>'
            f'<circle cx="{x}" cy="{y-h-1:.1f}" r="2.6" fill="{C["metal"]}"/>'
            f'<path d="M{x+1.4:.1f} {y-h+2:.1f} q6 5 2 12" stroke="{C["ink"]}" stroke-width="1.3" fill="none" opacity="0.8"/></g>')


def table(x, y, w=20):
    return (f'<g><ellipse cx="{x}" cy="{y}" rx="{w/2:.1f}" ry="2" fill="#000" opacity="0.16"/>'
            f'<rect x="{x-w/2:.1f}" y="{y-12}" width="{w}" height="2.6" rx="1" fill="{C["wood"]}"/>'
            f'<rect x="{x-1}" y="{y-10}" width="2" height="10" fill="{C["woodDk"]}"/>'
            f'<rect x="{x-6}" y="{y-1}" width="12" height="1.8" fill="{C["woodDk"]}"/>'
            f'<rect x="{x-w/2-4:.1f}" y="{y-7}" width="3.4" height="8" fill="{C["metal"]}"/>'
            f'<rect x="{x+w/2+1:.1f}" y="{y-7}" width="3.4" height="8" fill="{C["metal"]}"/>'
            f'<rect x="{x-3}" y="{y-16}" width="3.4" height="4" fill="{C["glassLit"]}"/>'
            f'<rect x="{x+2}" y="{y-15}" width="2.4" height="3" fill="{C["white"]}" opacity="0.8"/></g>')


def fridge(x, y, w=17, h=34, fill=None):
    fill = fill or "#dfe6df"
    out = [f'<rect x="{x}" y="{y-h}" width="{w}" height="{h}" rx="1.6" fill="{fill}"/>',
           f'<rect x="{x}" y="{y-h}" width="{w}" height="{h*0.34:.0f}" fill="#ffffff" opacity="0.35"/>',
           f'<rect x="{x+w*0.16:.1f}" y="{y-h+3}" width="{w*0.68:.1f}" height="{h*0.52:.0f}" fill="{C["glassLit"]}" opacity="0.4"/>']
    for i in range(3):
        out.append(f'<rect x="{x+2+i*4.6:.1f}" y="{y-h*0.42:.1f}" width="2.6" height="3" fill="{pick([C["red"], C["blue"], C["gold"], C["green"]])}" opacity="0.85"/>')
    out.append(f'<rect x="{x+w-3}" y="{y-h*0.6:.0f}" width="1.2" height="6" fill="{C["metal"]}"/>')
    return "".join(out)


def hanging_items(x, y, w, n=4, kind="shirt"):
    out = ['<g>']
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="1" fill="{C["metal"]}" opacity="0.8"/>')
    for i in range(n):
        cx = x + (i + 0.5) * w / n
        col = pick([C["white"], C["red"], C["blue"], C["gold"], C["teal"], C["cream"]])
        if kind == "shirt":
            out.append(f'<path d="M{cx-3:.1f} {y+1} l3 -1.6 l3 1.6 l2.4 2.4 l-1.8 1.6 l-0.6 -0.8 l0 8 l-6 0 l0 -8 l-0.6 0.8 l-1.8 -1.6 Z" fill="{col}"/>')
        elif kind == "meat":
            out.append(f'<path d="M{cx:.1f} {y+1} q2.4 4 0 9 q-2.4 -1 -2.4 -4.6 q0 -3.4 2.4 -4.4 Z" fill="#b8452f"/>')
            out.append(f'<circle cx="{cx-0.4:.1f}" cy="{y+7.6:.1f}" r="1.6" fill="{C["cream"]}"/>')
        elif kind == "bottle":
            out.append(f'<rect x="{cx-1.4:.1f}" y="{y+2}" width="2.8" height="9" rx="1" fill="{col}"/>')
            out.append(f'<rect x="{cx-0.6:.1f}" y="{y}" width="1.2" height="2.6" fill="{col}"/>')
        else:
            out.append(f'<rect x="{cx-3:.1f}" y="{y+1}" width="6" height="8" rx="1" fill="{col}"/>')
    out.append('</g>')
    return "".join(out)


def ac_unit(x, y, w=15, h=10):
    return (f'<g><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.2" fill="{C["concrete"]}"/>'
            f'<rect x="{x}" y="{y}" width="{w}" height="1.4" fill="#ffffff" opacity="0.3"/>'
            f'<circle cx="{x+w*0.72:.1f}" cy="{y+h*0.58:.1f}" r="{h*0.3:.1f}" fill="{C["metal"]}" opacity="0.7"/>'
            f'<rect x="{x+w*0.12:.1f}" y="{y+h*0.3:.1f}" width="{w*0.4:.1f}" height="0.8" fill="#000" opacity="0.25"/>'
            f'<rect x="{x+w*0.12:.1f}" y="{y+h*0.55:.1f}" width="{w*0.4:.1f}" height="0.8" fill="#000" opacity="0.25"/></g>')


def sat_dish(x, y, r=7):
    return (f'<g><ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*0.72:.1f}" fill="{C["white"]}" opacity="0.92"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*0.72:.1f}" fill="none" stroke="{C["metal"]}" stroke-width="0.7"/>'
            f'<circle cx="{x}" cy="{y}" r="1.6" fill="{C["metal"]}"/>'
            f'<rect x="{x-0.7:.1f}" y="{y}" width="1.4" height="{r+2}" fill="{C["metal"]}"/></g>')


def antenna(x, y, h=16):
    out = [f'<rect x="{x}" y="{y-h}" width="0.9" height="{h}" fill="{C["metal"]}"/>']
    for k in range(3):
        out.append(f'<rect x="{x-3}" y="{y-h+k*4}" width="6" height="0.8" fill="{C["metal"]}"/>')
    return "".join(out)


def water_tank(x, y, w=10, h=9):
    return (f'<g><rect x="{x}" y="{y-h}" width="{w}" height="{h}" rx="1.6" fill="{C["metal"]}"/>'
            f'<rect x="{x}" y="{y-h}" width="{w}" height="2" fill="#ffffff" opacity="0.28"/>'
            f'<rect x="{x+w*0.3:.1f}" y="{y-h-2}" width="{w*0.4:.1f}" height="2.2" rx="1" fill="{C["metal"]}"/></g>')


def laundry(x, y, w, n=5):
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="0.7" fill="{C["ink"]}" opacity="0.5"/>']
    for i in range(n):
        cx = x + (i + 0.6) * w / n
        col = pick([C["white"], C["red"], C["teal"], C["gold"], C["blue"], C["cream"]])
        out.append(f'<rect x="{cx:.1f}" y="{y+0.6}" width="{rnd(3.6,6):.1f}" height="{rnd(4,9):.1f}" fill="{col}" opacity="0.9"/>')
    return "".join(out)


def wires(xs, y, sag=7):
    out = []
    for i in range(len(xs) - 1):
        a, b = xs[i], xs[i + 1]
        out.append(f'<path d="M{a} {y} Q{(a+b)/2:.0f} {y+sag} {b} {y}" stroke="{C["ink"]}" '
                   f'stroke-width="0.7" fill="none" opacity="0.55"/>')
        out.append(f'<path d="M{a} {y+1.4} Q{(a+b)/2:.0f} {y+sag+1.2} {b} {y+1.4}" stroke="{C["ink"]}" '
                   f'stroke-width="0.6" fill="none" opacity="0.4"/>')
    return "".join(out)


def palm(x, base, s=1.0, dark=None):
    dark = dark or C["greenDk"]
    out = [f'<g><rect x="{x}" y="{base-34*s:.0f}" width="{3.2*s:.1f}" height="{34*s:.0f}" fill="{C["deep"]}" opacity="0.9"/>']
    for k in range(7):
        a = -1.57 + (k - 3) * 0.44
        out.append(f'<path d="M{x+1.6*s:.0f} {base-34*s:.0f} q{math.cos(a)*11*s:.0f} {math.sin(a)*8*s-4:.0f} '
                   f'{math.cos(a)*23*s:.0f} {math.sin(a)*14*s+8:.0f}" stroke="{dark}" stroke-width="{2*s:.1f}" fill="none"/>')
    out.append(f'<circle cx="{x+1.6*s:.0f}" cy="{base-34*s:.0f}" r="{1.8*s:.1f}" fill="{C["green"]}"/></g>')
    return "".join(out)


def lamp(x, y, h=118, warm=True):
    glow = C["goldHi"] if warm else C["waterHi"]
    return (f'<g><rect x="{x}" y="{y-h}" width="2.6" height="{h}" fill="{C["iron"]}"/>'
            f'<rect x="{x}" y="{y-h}" width="0.9" height="{h}" fill="#ffffff" opacity="0.14"/>'
            f'<path d="M{x+1.3} {y-h+2} Q{x+14} {y-h-6} {x+21} {y-h}" stroke="{C["iron"]}" stroke-width="2.3" fill="none"/>'
            f'<ellipse cx="{x+21}" cy="{y-h+1}" rx="6.6" ry="3.4" fill="{C["iron"]}"/>'
            f'<circle cx="{x+21}" cy="{y-h+3}" r="2.8" fill="{glow}"/>'
            f'<circle cx="{x+21}" cy="{y-h+3}" r="11" fill="{glow}" opacity="0.16"/>'
            f'<circle cx="{x+21}" cy="{y-h+3}" r="22" fill="{glow}" opacity="0.06"/></g>')


def tuktuk(x, y, body=None, canopy=None):
    body = body or C["red"]
    canopy = canopy or C["gold"]
    return (f'<g transform="translate({x:.1f},{y:.1f})">'
            f'<ellipse cx="17" cy="25" rx="17" ry="2.4" fill="#000" opacity="0.2"/>'
            f'<path d="M3 24 L3 12 Q3 5 11 4 L23 4 Q31 5 31 12 L31 24 Z" fill="{body}"/>'
            f'<path d="M5 12 L29 12 L29 15 L5 15 Z" fill="{canopy}" opacity="0.92"/>'
            f'<rect x="7" y="6.5" width="18" height="5" fill="{C["glass"]}" opacity="0.9"/>'
            f'<rect x="7" y="6.5" width="18" height="1.5" fill="#ffffff" opacity="0.35"/>'
            f'<path d="M3 17 q14 3 28 0" stroke="{canopy}" stroke-width="1.1" fill="none" opacity="0.6"/>'
            f'<circle cx="9" cy="24" r="4.2" fill="#1d1b19"/><circle cx="9" cy="24" r="1.5" fill="{C["metal"]}"/>'
            f'<circle cx="25" cy="24" r="4.2" fill="#1d1b19"/><circle cx="25" cy="24" r="1.5" fill="{C["metal"]}"/>'
            f'<rect x="30" y="13" width="2.4" height="3" rx="1" fill="{C["goldHi"]}"/>'
            f'<circle cx="31.4" cy="14.6" r="5" fill="{C["goldHi"]}" opacity="0.2"/></g>')


def cat(x, y, col=None):
    col = col or C["sand"]
    return (f'<g><path d="M{x} {y} q0 -5 4 -5 q4 0 4 5 Z" fill="{col}"/>'
            f'<circle cx="{x+4}" cy="{y-6}" r="2.6" fill="{col}"/>'
            f'<path d="M{x+1.6} {y-8} l0.6 -2 l1.4 1.4 M{x+6.4} {y-8} l-0.6 -2 l-1.4 1.4" fill="{col}"/>'
            f'<path d="M{x+7} {y-1} q3 -1 3 -4" stroke="{col}" stroke-width="1.2" fill="none"/></g>')
