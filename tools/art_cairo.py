#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حرب إمبابة — the Cairo pass.

Things this module draws, all in design units (1280 x 720, rendered at 3x):

  sky()        late sun, soft layered cloud, thin cirrus, birds
  far()        the Nile: depth, ripples, sun glitter, reflections; and
               كوبري إمبابة as a steel railway truss on stone piers
  building()   one shaabi block: brick coursing, plaster repairs, balconies
               with iron railings, shutters, grilles, mashrabiya bays, roof
               stair bulkheads, water tanks, pigeon lofts, satellite dishes
  brand_board() a shop board in the manner of a real Egyptian chain sign
  pavement()   a designed pavement strip: coursed tiles, border course,
               granite kerb, bollards, tree pits, drains
  pavement_props() what stands on it, in bays, not scattered

Grounding for the places: ar.wikipedia إمبابة / كوبري إمبابة, tadamun.co,
merip.org, dayeri.com (composition only). The shop names are real Egyptian
food brands, redrawn in this palette rather than pasted.
"""
import math
import random

import art_common as A
from art_common import C, W, SCALE, rnd, pick, head, _txt

# ------------------------------------------------------------------ helpers


def _fit(w, text, maxsize=22.0, per=0.60):
    """Letter size that keeps a name inside w. Lalezar runs wide."""
    n = max(1, len(text.replace(" ", "")))
    return max(5.0, min(maxsize, w / (n * per)))


def _g(extra=""):
    return f'<defs>{extra}</defs>'


# ------------------------------------------------------------------ sky
def sky():
    w, h = W, 720
    extra = f'''
      <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0"    stop-color="#2b6187"/>
        <stop offset="0.14" stop-color="#4c88a3"/>
        <stop offset="0.30" stop-color="#8fb4b6"/>
        <stop offset="0.42" stop-color="#d8c9a6"/>
        <stop offset="0.50" stop-color="#f5c184"/>
        <stop offset="0.58" stop-color="#ffab6a"/>
        <stop offset="0.80" stop-color="#ffc287"/>
        <stop offset="1"    stop-color="#ffd7a4"/>
      </linearGradient>
      <radialGradient id="sunG" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0"    stop-color="#fff8e2" stop-opacity="0.98"/>
        <stop offset="0.26" stop-color="#ffe7b6" stop-opacity="0.55"/>
        <stop offset="0.62" stop-color="#ffca8c" stop-opacity="0.18"/>
        <stop offset="1"    stop-color="#ffb877" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="clBody" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0"   stop-color="#fff6e2"/>
        <stop offset="0.55" stop-color="#ffe8c6"/>
        <stop offset="1"   stop-color="#f3c8a2"/>
      </linearGradient>
      <linearGradient id="clWarm" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e3ab8a" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#d09a86" stop-opacity="0.15"/>
      </linearGradient>
      <filter id="b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.1"/></filter>
      <filter id="b2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.1"/></filter>
      <filter id="b3" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4.2"/></filter>
      <filter id="b4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>'''
    g = [head(w, h, extra)]
    g.append(f'<rect width="{w}" height="{h}" fill="url(#sk)"/>')
    # a broad warm bloom where the sun is going down, before the disc itself
    g.append(f'<circle cx="300" cy="212" r="520" fill="url(#sunG)" opacity="0.9"/>')

    # high cirrus: long, thin, wind-stretched, nothing like a cartoon puff
    cirrus = [(120, 58, 300, 0.16), (420, 34, 260, 0.12), (760, 74, 330, 0.14),
              (1040, 46, 280, 0.10), (250, 132, 420, 0.09), (900, 150, 360, 0.08)]
    for cx, cy, ln, op in cirrus:
        g.append(f'<g filter="url(#b3)" opacity="{op}" fill="#fff1d2">'
                 f'<ellipse cx="{cx}" cy="{cy}" rx="{ln*0.5:.0f}" ry="{rnd(3,6):.1f}"/>'
                 f'<ellipse cx="{cx+ln*0.22:.0f}" cy="{cy-6}" rx="{ln*0.32:.0f}" ry="{rnd(2,4):.1f}"/>'
                 f'<ellipse cx="{cx-ln*0.18:.0f}" cy="{cy+5}" rx="{ln*0.26:.0f}" ry="{rnd(2,3.4):.1f}"/></g>')

    # a warm haze band lying on the horizon
    for i, (yy, rr, op) in enumerate(((392, 240, 0.16), (372, 190, 0.14), (352, 140, 0.10))):
        g.append(f'<ellipse cx="{300+i*180}" cy="{yy}" rx="{rr}" ry="{rnd(9,15):.1f}" '
                 f'fill="#ffd9a4" opacity="{op}" filter="url(#b4)"/>')

    # ---- cumulus: flattened, soft, warm underneath, lit on the sun side
    def cloud(cx, cy, s, seed, op=1.0):
        random.seed(seed)
        lobes = [(-1.00, 0.10, 0.34), (-0.62, -0.10, 0.46), (-0.20, -0.24, 0.58),
                 (0.26, -0.16, 0.50), (0.66, 0.02, 0.40), (0.96, 0.12, 0.28),
                 (0.02, 0.16, 0.66), (-0.44, 0.18, 0.50)]
        out = [f'<g opacity="{op}" transform="translate(0,{cy}) scale(1,0.62) translate(0,{-cy})">']

        def blob(dx, dy, fill, o, blur):
            o2 = [f'<g opacity="{o}" filter="url(#{blur})">']
            for lx, ly, r in lobes:
                o2.append(f'<circle cx="{cx+lx*s+dx:.1f}" cy="{cy+ly*s+dy:.1f}" r="{r*s:.1f}" fill="{fill}"/>')
            o2.append(f'<rect x="{cx-1.04*s+dx:.1f}" y="{cy+0.14*s+dy:.1f}" width="{2.16*s:.1f}" '
                      f'height="{0.42*s:.1f}" rx="{0.21*s:.1f}" fill="{fill}"/>')
            o2.append('</g>')
            return "".join(o2)

        out.append(blob(2.5, 7, "#c98f7c", 0.5, "b3"))       # warm shadow under
        out.append(blob(0, 0, "url(#clBody)", 0.98, "b2"))   # body
        out.append(blob(-3.5, -4.5, "#fffaf0", 0.6, "b1"))   # sunlit shoulder
        out.append(f'<g filter="url(#b2)" opacity="0.5">'
                   f'<ellipse cx="{cx:.1f}" cy="{cy+0.30*s:.1f}" rx="{1.0*s:.1f}" ry="{0.16*s:.1f}" '
                   f'fill="url(#clWarm)"/></g>')
        out.append('</g>')
        return "".join(out)

    for cx, cy, s, sd in ((150, 116, 70, 3), (566, 96, 86, 7), (884, 170, 62, 11),
                          (1096, 112, 68, 13), (470, 226, 38, 17), (742, 256, 32, 19),
                          (24, 74, 50, 23), (1236, 204, 44, 29)):
        g.append(cloud(cx, cy, s, sd, 0.92 if s < 50 else 1.0))

    # the light coming through: a warm veil over everything below the sun
    g.append(f'<ellipse cx="300" cy="230" rx="360" ry="120" fill="#ffcf94" opacity="0.16" filter="url(#b4)"/>')
    # the sun, low, with a tight hot core and a wide bloom
    g.append(f'<circle cx="300" cy="204" r="86" fill="#ffe7b4" opacity="0.20" filter="url(#b4)"/>')
    g.append(f'<circle cx="300" cy="204" r="34" fill="{C["sun"]}" opacity="0.55"/>')
    g.append(f'<circle cx="300" cy="204" r="19" fill="#fffdf4" opacity="0.95"/>')

    # birds, small and far
    for bx, by, s in ((880, 268, 1.0), (906, 256, 0.78), (932, 272, 0.66),
                      (528, 306, 0.9), (556, 292, 0.62), (1010, 300, 0.7)):
        g.append(f'<path d="M{bx} {by} q{5*s:.1f} -{4*s:.1f} {10*s:.1f} 0 q{5*s:.1f} -{4*s:.1f} {10*s:.1f} 0" '
                 f'stroke="{C["ink"]}" stroke-width="{1.2*s:.1f}" fill="none" opacity="0.3"/>')
    g.append('</svg>')
    return "\n".join(g)


# ------------------------------------------------------------------ far
def far():
    """Band 140..460 in world space: the Nile, كوبري إمبابة, the far bank."""
    w, h = W, 320
    hz = 92                      # waterline
    extra = f"""
      <linearGradient id="wtr" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0"    stop-color="#d8bf9c"/>
        <stop offset="0.05" stop-color="#a9c0a8"/>
        <stop offset="0.18" stop-color="#5f9a8e"/>
        <stop offset="0.48" stop-color="#327f77"/>
        <stop offset="0.78" stop-color="#256a66"/>
        <stop offset="1"    stop-color="#1d5a58"/>
      </linearGradient>
      <linearGradient id="warmWtr" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffc78f" stop-opacity="0.70"/>
        <stop offset="0.4" stop-color="#ffb87c" stop-opacity="0.14"/>
        <stop offset="1" stop-color="#ffb87c" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="bankShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0"    stop-color="#fff0cc" stop-opacity="0.20"/>
        <stop offset="0.30" stop-color="#3a2a18" stop-opacity="0.10"/>
        <stop offset="0.62" stop-color="#2a1d10" stop-opacity="0.24"/>
        <stop offset="1"    stop-color="#1d130a" stop-opacity="0.46"/>
      </linearGradient>
      <linearGradient id="stone" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#a89a7e"/>
        <stop offset="0.45" stop-color="#8e8069"/>
        <stop offset="1" stop-color="#6d6252"/>
      </linearGradient>
      <linearGradient id="wtrSide" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0"    stop-color="#ffcf9a" stop-opacity="0.26"/>
        <stop offset="0.32" stop-color="#ffcf9a" stop-opacity="0.05"/>
        <stop offset="0.70" stop-color="#123f44" stop-opacity="0.10"/>
        <stop offset="1"    stop-color="#123f44" stop-opacity="0.20"/>
      </linearGradient>
      <linearGradient id="bank" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#c2ae8a"/>
        <stop offset="0.5" stop-color="#ad9773"/>
        <stop offset="1" stop-color="#8f7a58"/>
      </linearGradient>"""
    g = [head(w, h, extra)]

    # ---------------- far bank: date palms, low roofs
    random.seed(11)
    x = -12
    while x < w:
        bw, bh = rnd(24, 54), rnd(18, 54)
        tone = pick(["#b9a887", "#c3b190", "#ab9c7d", "#cbb896"])
        g.append(f'<rect x="{x:.0f}" y="{hz-bh:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{tone}"/>')
        g.append(f'<rect x="{x:.0f}" y="{hz-bh:.0f}" width="{bw:.0f}" height="1.6" fill="#fff" opacity="0.18"/>')
        if random.random() < 0.5:
            for k in range(int(bh / 13)):
                g.append(f'<rect x="{x+bw*0.2:.0f}" y="{hz-bh+6+k*12:.0f}" width="{bw*0.16:.0f}" height="4" fill="#6b6152" opacity="0.5"/>')
        x += bw + rnd(1, 7)
    for px in (78, 132, 210, 268, 470, 520, 640, 700, 760, 980, 1030, 1120, 1180, 1240):
        ph = rnd(18, 30)
        g.append(f'<path d="M{px} {hz} q{rnd(-2,2):.0f} -{ph*0.6:.0f} {rnd(-2,2):.0f} -{ph:.0f}" '
                 f'stroke="#6f7355" stroke-width="1.6" fill="none"/>')
        for k in range(5):
            a = -1.9 + k * 0.62
            g.append(f'<path d="M{px} {hz-ph:.0f} q{math.cos(a)*7:.1f} {math.sin(a)*4-2:.1f} '
                     f'{math.cos(a)*13:.1f} {math.sin(a)*7+3:.1f}" stroke="#6d7a52" stroke-width="1.3" fill="none" opacity="0.9"/>')
    g.append(f'<rect x="0" y="{hz-3}" width="{w}" height="4" fill="#8d8266" opacity="0.75"/>')
    g.append(f'<rect x="0" y="{hz-70}" width="{w}" height="70" fill="{C["haze"]}" opacity="0.30"/>')

    # ---------------- the water
    g.append(f'<rect x="0" y="{hz}" width="{w}" height="{h-hz}" fill="url(#wtr)"/>')
    g.append(f'<rect x="0" y="{hz}" width="{w}" height="{h-hz}" fill="url(#wtrSide)"/>')
    g.append(f'<rect x="0" y="{hz}" width="{w}" height="40" fill="url(#warmWtr)"/>')
    random.seed(23)
    for i in range(60):
        sx = rnd(0, w)
        ln = rnd(8, 30)
        g.append(f'<rect x="{sx:.0f}" y="{hz+2:.0f}" width="{rnd(2,8):.1f}" height="{ln:.0f}" '
                 f'fill="{pick(["#b7a58a", "#c8b394", "#9d9078"])}" opacity="{rnd(0.10,0.26):.2f}"/>')
    for i in range(70):
        y = hz + 2 + 0.55 * i + 0.033 * i * i
        if y > h - 2:
            break
        n = 2 if i < 18 else 3
        for _ in range(n):
            ln = rnd(4, 12) + i * 1.0
            sx = rnd(-10, w)
            g.append(f'<rect x="{sx:.0f}" y="{y:.1f}" width="{ln:.0f}" height="{max(0.6, 0.5+i*0.022):.1f}" '
                     f'fill="{pick([C["waterHi"], "#8fc4b8", "#bfe0d2"])}" opacity="{rnd(0.12,0.40):.2f}"/>')
        if i % 3 == 0:
            g.append(f'<rect x="{rnd(0,w*0.7):.0f}" y="{y+1.2:.1f}" width="{rnd(20,90):.0f}" height="0.9" '
                     f'fill="{C["waterDk"]}" opacity="0.16"/>')
    random.seed(31)
    for i in range(34):
        y = hz + 3 + 0.95 * i + 0.095 * i * i
        if y > h - 4:
            break
        wd = rnd(6, 16) + i * 1.9
        cx = 566 + rnd(-4, 4) * (1 + i * 0.6)
        g.append(f'<rect x="{cx-wd/2:.0f}" y="{y:.1f}" width="{wd:.0f}" height="{max(0.8, 0.7+i*0.04):.1f}" '
                 f'fill="#ffe9c0" opacity="{max(0.06, 0.66 - i*0.016):.2f}"/>')

    # ---------------- كوبري إمبابة: a steel railway truss on stone piers
    deck = 46
    top = deck - 34
    spans = 6
    x0, x1 = -40, w + 40
    span = (x1 - x0) / spans
    random.seed(53)
    for i in range(spans + 1):
        px = x0 + i * span
        for k in range(7):
            g.append(f'<rect x="{px-4:.1f}" y="{hz+4+k*6:.1f}" width="{rnd(3,9):.1f}" height="3.4" '
                     f'fill="#20403e" opacity="{0.26-k*0.03:.2f}"/>')
    for k in range(9):
        g.append(f'<rect x="{rnd(0,w):.0f}" y="{hz+3+k*4:.1f}" width="{rnd(30,120):.0f}" height="1.4" '
                 f'fill="#1e3c3a" opacity="0.12"/>')
    for i in range(spans + 1):
        px = x0 + i * span
        g.append(f'<path d="M{px-7:.1f} {deck+4} L{px+7:.1f} {deck+4} L{px+5.5:.1f} {hz+24} L{px-5.5:.1f} {hz+24} Z" fill="url(#stone)"/>')
        g.append(f'<rect x="{px-8:.1f}" y="{deck+1}" width="16" height="4.4" fill="#b8a98d"/>')
        g.append(f'<rect x="{px-8:.1f}" y="{deck+1}" width="16" height="1.3" fill="#fff" opacity="0.32"/>')
        g.append(f'<path d="M{px-5.5:.1f} {hz+4} l5.5 -6 l5.5 6 Z" fill="#7d7260"/>')
        g.append(f'<rect x="{px-6.5:.1f}" y="{hz+4}" width="13" height="18" fill="#3f5a56" opacity="0.4"/>')
        g.append(f'<rect x="{px-2:.1f}" y="{deck+6}" width="1.6" height="{hz-deck-2:.0f}" fill="#000" opacity="0.10"/>')
    g.append(f'<rect x="{x0}" y="{deck}" width="{x1-x0}" height="5.6" fill="{C["iron"]}"/>')
    g.append(f'<rect x="{x0}" y="{top}" width="{x1-x0}" height="4.6" fill="{C["iron"]}"/>')
    g.append(f'<rect x="{x0}" y="{top}" width="{x1-x0}" height="1.3" fill="{C["ironHi"]}" opacity="0.85"/>')
    g.append(f'<rect x="{x0}" y="{deck}" width="{x1-x0}" height="1.3" fill="{C["ironHi"]}" opacity="0.55"/>')
    for i in range(spans):
        a, b = x0 + i * span, x0 + (i + 1) * span
        for k in range(5):
            vx = a + span * k / 4
            g.append(f'<rect x="{vx-1.2:.1f}" y="{top}" width="2.4" height="{deck-top}" fill="{C["iron"]}"/>')
            g.append(f'<rect x="{vx-1.2:.1f}" y="{top}" width="0.7" height="{deck-top}" fill="{C["ironHi"]}" opacity="0.4"/>')
            if k < 4:
                vx2 = a + span * (k + 1) / 4
                g.append(f'<path d="M{vx:.1f} {top+3} L{vx2:.1f} {deck} M{vx:.1f} {deck} L{vx2:.1f} {top+3}" '
                         f'stroke="{C["iron"]}" stroke-width="2" fill="none"/>')
                g.append(f'<path d="M{vx:.1f} {top+3} L{vx2:.1f} {deck}" stroke="{C["ironHi"]}" '
                         f'stroke-width="0.55" fill="none" opacity="0.35"/>')
                g.append(f'<circle cx="{(vx+vx2)/2:.1f}" cy="{(top+deck)/2:.1f}" r="1.8" fill="{C["iron"]}"/>')
        g.append(f'<rect x="{a-2.2:.1f}" y="{top-3.4}" width="4.4" height="{deck-top+4}" fill="{C["iron"]}"/>')
    g.append(f'<rect x="{x0}" y="{deck+5.6}" width="{x1-x0}" height="3.6" fill="#2b3230"/>')
    g.append(f'<rect x="{x0}" y="{deck+5.6}" width="{x1-x0}" height="0.9" fill="{C["ironHi"]}" opacity="0.45"/>')
    for i in range(spans * 8 + 1):
        lx = x0 + i * (x1 - x0) / (spans * 8)
        g.append(f'<rect x="{lx-0.6:.1f}" y="{deck+9}" width="1.2" height="7" fill="{C["iron"]}" opacity="0.85"/>')
    g.append(f'<rect x="{x0}" y="{deck+15}" width="{x1-x0}" height="0.9" fill="{C["iron"]}" opacity="0.7"/>')
    for i in range(spans * 2 + 1):
        lx = x0 + i * (x1 - x0) / (spans * 2)
        g.append(f'<rect x="{lx-0.7:.1f}" y="{deck-17}" width="1.4" height="17" fill="{C["iron"]}"/>')
        g.append(f'<circle cx="{lx:.1f}" cy="{deck-19}" r="2.1" fill="{C["goldHi"]}" opacity="0.95"/>')
        g.append(f'<circle cx="{lx:.1f}" cy="{deck-19}" r="7" fill="{C["goldHi"]}" opacity="0.16"/>')
    # its reflection: every upright smeared down into the water
    for i in range(spans * 4 + 1):
        vx = x0 + i * (x1 - x0) / (spans * 4)
        for k in range(4):
            g.append(f'<rect x="{vx-1.4:.1f}" y="{hz+3+k*5:.1f}" width="{rnd(1.6,4):.1f}" height="3.2" '
                     f'fill="#1b3a38" opacity="{0.22-k*0.04:.2f}"/>')
    tx = 596
    g.append(f'<g opacity="0.95"><rect x="{tx}" y="{deck-12}" width="200" height="12" rx="1.6" fill="#7c3f2a"/>'
             f'<rect x="{tx}" y="{deck-12}" width="200" height="1.6" fill="#fff" opacity="0.22"/>'
             f'<rect x="{tx+4}" y="{deck-15}" width="42" height="4" rx="1.4" fill="#8f4a31"/>')
    for k in range(6):
        g.append(f'<rect x="{tx+8+k*31}" y="{deck-9}" width="11" height="5" fill="{C["glassLit"]}" opacity="0.9"/>')
    g.append(f'<rect x="{tx}" y="{deck-1}" width="200" height="2" fill="{C["deep"]}" opacity="0.5"/></g>')

    for fx, fy, s in ((430, 214, 1.0), (1010, 200, 0.8), (726, 224, 0.66)):
        g.append(f'<g transform="translate({fx},{fy}) scale({s})">'
                 f'<path d="M-16 0 q16 5 32 0 l-4 5 q-12 3 -24 0 Z" fill="{C["woodDk"]}"/>'
                 f'<rect x="-1" y="-26" width="1.4" height="26" fill="{C["woodDk"]}"/>'
                 f'<path d="M0 -26 q13 8 13 20 l-13 0 Z" fill="{C["white"]}" opacity="0.95"/>'
                 f'<path d="M-1 -24 q-10 8 -9 18 l9 0 Z" fill="{C["cream"]}" opacity="0.85"/>'
                 f'<path d="M-20 8 q20 4 40 0" stroke="{C["waterHi"]}" stroke-width="1.6" fill="none" opacity="0.45"/>'
                 f'<rect x="-9" y="7" width="18" height="7" fill="#2f5f5c" opacity="0.30"/></g>')

    # ---------------- the near bank: embankment wall, steps, reeds, railing
    g.append(f'<rect x="0" y="240" width="{w}" height="80" fill="url(#bank)"/>')
    g.append(f'<rect x="0" y="240" width="{w}" height="80" fill="url(#bankShade)"/>')
    g.append(f'<rect x="0" y="238" width="{w}" height="3" fill="#1d3a38" opacity="0.45"/>')
    random.seed(41)
    for r in range(9):
        yy = 240 + r * 9
        for i in range(0, w, 34):
            off = 17 if r % 2 else 0
            g.append(f'<rect x="{i+off}" y="{yy}" width="32" height="8" fill="{pick(["#c2ae8a", "#b6a07c", "#cdb894"])}" opacity="{rnd(0.10,0.26):.2f}"/>')
            g.append(f'<rect x="{i+off}" y="{yy+8}" width="32" height="0.8" fill="#6d5f49" opacity="0.18"/>')
    g.append(f'<rect x="0" y="240" width="{w}" height="4" fill="#e8d4ae"/>')
    g.append(f'<rect x="0" y="244" width="{w}" height="3" fill="#000" opacity="0.18"/>')
    g.append(f'<rect x="0" y="300" width="{w}" height="20" fill="#4a3a26" opacity="0.18"/>')
    for sx in (206, 906):
        for k in range(5):
            g.append(f'<rect x="{sx+k*3}" y="{248+k*5}" width="{34-k*4}" height="4" fill="#cdb894"/>')
            g.append(f'<rect x="{sx+k*3}" y="{252+k*5}" width="{34-k*4}" height="1" fill="#000" opacity="0.14"/>')
    for rx in range(60, w, 140):
        for k in range(7):
            g.append(f'<path d="M{rx+k*3} {hz+2} q{rnd(-3,3):.0f} -8 {rnd(-5,5):.0f} -15" stroke="#6f7d4c" '
                     f'stroke-width="1.2" fill="none" opacity="0.75"/>')
    g.append(f'<path d="M330 {hz+7} q18 6 38 0 l-5 6 q-14 3 -28 0 Z" fill="{C["woodDk"]}" opacity="0.9"/>')
    g.append(f'<rect x="0" y="236" width="{w}" height="2.4" fill="{C["metal"]}" opacity="0.85"/>')
    for i in range(0, w, 12):
        g.append(f'<rect x="{i}" y="238" width="1.3" height="6" fill="{C["metal"]}" opacity="0.7"/>')
    for px in (36, 300, 470, 800, 1124):
        g.append(A.palm(px, 240, 1.35))
    for lx in (170, 640, 1010):
        g.append(A.lamp(lx, 242, 58))
    g.append(f'<g><rect x="890" y="216" width="44" height="26" fill="{C["teal"]}"/>'
             f'<rect x="890" y="216" width="44" height="3" fill="#ffffff" opacity="0.3"/>'
             f'<rect x="896" y="222" width="32" height="12" fill="{C["glassLit"]}" opacity="0.55"/>'
             f'<rect x="906" y="208" width="12" height="8" fill="{C["metal"]}"/></g>')

    def car(cx, cy, col):
        return (f'<g><path d="M{cx} {cy} l3 -7 q2 -4 8 -4 l14 0 q6 0 8 4 l3 7 Z" fill="{col}"/>'
                f'<rect x="{cx+5}" y="{cy-8}" width="10" height="4" fill="{C["waterHi"]}" opacity="0.5"/>'
                f'<circle cx="{cx+6}" cy="{cy}" r="3.4" fill="{C["ink"]}"/>'
                f'<circle cx="{cx+24}" cy="{cy}" r="3.4" fill="{C["ink"]}"/></g>')
    g.append(car(690, 240, C["blue"]))
    g.append(car(724, 240, C["cream"]))

    random.seed(19)
    bx = -10
    while bx < w:
        bw = rnd(30, 58)
        bh = rnd(40, 64)
        col = pick([C["plaster"], C["plaster3"], C["brick4"], C["concrete"], C["cream"]])
        base_y = 310
        g.append(f'<rect x="{bx:.0f}" y="{base_y-bh:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{col}"/>')
        g.append(f'<rect x="{bx:.0f}" y="{base_y-bh:.0f}" width="{bw:.0f}" height="2.4" fill="#ffffff" opacity="0.2"/>')
        g.append(f'<rect x="{bx+bw-3:.0f}" y="{base_y-bh:.0f}" width="3" height="{bh:.0f}" fill="{C["deep"]}" opacity="0.14"/>')
        for k in range(int(bh / 12)):
            g.append(f'<rect x="{bx+4:.0f}" y="{base_y-bh+6+k*11:.0f}" width="{bw*0.24:.0f}" height="6" fill="{C["glass"]}" opacity="0.9"/>')
            g.append(f'<rect x="{bx+bw*0.42:.0f}" y="{base_y-bh+6+k*11:.0f}" width="{bw*0.24:.0f}" height="6" fill="{C["glass"]}" opacity="0.9"/>')
        g.append(f'<rect x="{bx+2:.0f}" y="{base_y-14:.0f}" width="{bw-4:.0f}" height="10" fill="{pick(A.AWN)}" opacity="0.9"/>')
        g.append(f'<rect x="{bx+2:.0f}" y="{base_y-14:.0f}" width="{bw-4:.0f}" height="2" fill="#ffffff" opacity="0.22"/>')
        if random.random() < 0.4:
            g.append(A.palm(bx + bw * 0.5, base_y - 2, 1.1))
        bx += bw + rnd(2, 10)
    g.append(f'<rect x="0" y="290" width="{w}" height="20" fill="{C["deep"]}" opacity="0.18"/>')

    g.append(f'<rect x="0" y="0" width="{w}" height="{h}" fill="{C["haze"]}" opacity="0.06"/>')
    g.append(f'<rect x="0" y="0" width="{w}" height="{hz}" fill="{C["haze"]}" opacity="0.14"/>')
    g.append(f'<rect x="0" y="{hz}" width="{w}" height="16" fill="#ffd6a2" opacity="0.12"/>')
    g.append('</svg>')
    return "\n".join(g)


# ------------------------------------------------------------------ buildings
def _win(x, y, w, h, seed, lit=None, style=None):
    """A window with a reveal, a pane, a grille or shutters, and a stain."""
    random.seed(seed)
    out = []
    # reveal: a dark frame so the opening sits in the wall, not on it
    out.append(f'<rect x="{x-1.4:.1f}" y="{y-1.4:.1f}" width="{w+2.8:.1f}" height="{h+2.8:.1f}" fill="#000" opacity="0.20"/>')
    out.append(f'<rect x="{x-1.0:.1f}" y="{y-1.0:.1f}" width="{w+2.0:.1f}" height="{h+2.0:.1f}" fill="{C["plaster3"]}" opacity="0.55"/>')
    lit = (random.random() < 0.34) if lit is None else lit
    if lit:
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{C["glassLit"]}"/>')
        out.append(f'<rect x="{x:.1f}" y="{y+h*0.55:.1f}" width="{w:.1f}" height="{h*0.45:.1f}" fill="#ffb765" opacity="0.55"/>')
        out.append(f'<rect x="{x+w*0.44:.1f}" y="{y:.1f}" width="0.9" height="{h:.1f}" fill="#000" opacity="0.28"/>')
    else:
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{C["glass"]}"/>')
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h*0.34:.1f}" fill="{C["waterHi"]}" opacity="0.20"/>')
        out.append(f'<rect x="{x+w*0.44:.1f}" y="{y:.1f}" width="0.9" height="{h:.1f}" fill="#000" opacity="0.4"/>')
    style = style or pick(["plain", "plain", "shutter", "grille", "grille", "awning"])
    if style == "shutter":
        col = pick([C["greenDk"], C["teal"], C["blueDk"], C["wood"], C["purple"]])
        out.append(f'<rect x="{x-1.6:.1f}" y="{y-1.2:.1f}" width="{w+3.2:.1f}" height="{h*0.52:.1f}" fill="{col}"/>')
        out.append(f'<rect x="{x-1.6:.1f}" y="{y-1.2:.1f}" width="{w+3.2:.1f}" height="1.1" fill="#fff" opacity="0.22"/>')
        out.append(f'<rect x="{x+w*0.47:.1f}" y="{y-1.2:.1f}" width="0.8" height="{h*0.52:.1f}" fill="#000" opacity="0.3"/>')
        for k in range(3):
            out.append(f'<rect x="{x-1.2:.1f}" y="{y+2+k*h*0.15:.1f}" width="{w+2.4:.1f}" height="0.6" fill="#000" opacity="0.16"/>')
    elif style == "grille":
        out.append(f'<rect x="{x-1.2:.1f}" y="{y-1.2:.1f}" width="{w+2.4:.1f}" height="{h+2.4:.1f}" fill="none" '
                   f'stroke="{C["iron"]}" stroke-width="1.5"/>')
        n = max(2, int(w / 3.4))
        for k in range(n):
            out.append(f'<rect x="{x+0.6+k*w/n:.1f}" y="{y-0.6:.1f}" width="0.8" height="{h+1.2:.1f}" fill="{C["iron"]}" opacity="0.9"/>')
        if random.random() < 0.4:
            out.append(f'<path d="M{x-1.2:.1f} {y-3:.1f} q{w/2:.1f} 3 {w+2.4:.1f} 0" stroke="{C["iron"]}" stroke-width="1" fill="none" opacity="0.8"/>')
    elif style == "awning":
        out.append(f'<path d="M{x-2.4:.1f} {y-1:.1f} L{x+w+2.4:.1f} {y-1:.1f} L{x+w+1:.1f} {y-4.6:.1f} '
                   f'L{x-1:.1f} {y-4.6:.1f} Z" fill="{pick(A.AWN)}" opacity="0.9"/>')
        out.append(f'<rect x="{x-2.4:.1f}" y="{y-1:.1f}" width="{w+4.8:.1f}" height="0.9" fill="#000" opacity="0.2"/>')
    # the damp streak a Cairo wall carries under a window
    if random.random() < 0.45:
        out.append(f'<rect x="{x+w*0.15:.1f}" y="{y+h:.1f}" width="{w*0.3:.1f}" height="{rnd(4,12):.0f}" fill="#4a3524" opacity="0.10"/>')
    return "".join(out)


def _railing(x, y, w, col=None):
    """Wrought-iron balcony rail: a bottom rail, uprights, a scroll at each end."""
    col = col or C["iron"]
    out = [f'<rect x="{x:.1f}" y="{y-1.1:.1f}" width="{w:.1f}" height="1.4" fill="{col}"/>',
           f'<rect x="{x:.1f}" y="{y-8.4:.1f}" width="{w:.1f}" height="1.1" fill="{col}" opacity="0.9"/>']
    n = max(2, int(w / 3.2))
    for k in range(n):
        out.append(f'<rect x="{x+0.8+k*(w-1.6)/n:.1f}" y="{y-8.4:.1f}" width="0.7" height="7.6" fill="{col}" opacity="0.9"/>')
    out.append(f'<path d="M{x+1:.1f} {y-8.4:.1f} q2.4 -2.6 4.8 0" stroke="{col}" stroke-width="0.8" fill="none"/>')
    out.append(f'<path d="M{x+w-5.8:.1f} {y-8.4:.1f} q2.4 -2.6 4.8 0" stroke="{col}" stroke-width="0.8" fill="none"/>')
    return "".join(out)


def building(x, w, hgt, base, body, seed, back=False):
    """One shaabi block. Brick or plaster, a plinth, floor-by-floor openings,
    balconies with iron rails, a mashrabiya bay sometimes, and a roof full of
    the things a Cairo roof actually carries."""
    random.seed(seed)
    y = base - hgt
    out = ['<g>']
    out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{hgt:.1f}" fill="{body}"/>')
    is_brick = body in (C["brick"], C["brick2"], C["brick3"], C["brick4"], "#9c5f3e", "#b0703f", "#a8613f")
    # brick coursing, with the odd repair course a shade off
    if is_brick:
        rows = int(hgt / 4.6)
        for i in range(rows):
            out.append(f'<rect x="{x:.1f}" y="{y+i*4.6:.1f}" width="{w:.1f}" height="0.5" fill="#2a1608" opacity="0.09"/>')
            if random.random() < 0.16:
                out.append(f'<rect x="{x+rnd(0,max(1,w-18)):.1f}" y="{y+i*4.6:.1f}" width="{rnd(8,20):.0f}" height="4.1" '
                           f'fill="{pick(["#8d4a30", "#c9764f", "#a8543a"])}" opacity="0.30"/>')
    else:
        # plaster: a faint wash, and two or three patches where it was repaired
        for i in range(int(hgt / 22)):
            out.append(f'<rect x="{x:.1f}" y="{y+i*22:.1f}" width="{w:.1f}" height="11" fill="#ffffff" opacity="0.03"/>')
        for k in range(random.randint(1, 3)):
            pw, ph = rnd(w * 0.18, w * 0.5), rnd(9, 22)
            px, py = x + rnd(0, max(1, w - pw)), y + rnd(0, max(1, hgt - ph))
            out.append(f'<rect x="{px:.1f}" y="{py:.1f}" width="{pw:.1f}" height="{ph:.1f}" '
                       f'fill="{pick([C["plaster3"], C["plaster2"], C["concrete"]])}" opacity="0.45"/>')
    # light from the left, shade on the right, and a warm bounce low down
    out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(3, w*0.14):.1f}" height="{hgt:.1f}" fill="#ffffff" opacity="0.09"/>')
    out.append(f'<rect x="{x+w*0.76:.1f}" y="{y:.1f}" width="{w*0.24:.1f}" height="{hgt:.1f}" fill="{C["deep"]}" opacity="0.17"/>')
    out.append(f'<rect x="{x:.1f}" y="{base-hgt*0.22:.1f}" width="{w:.1f}" height="{hgt*0.22:.1f}" fill="#ffb877" opacity="0.05"/>')
    # a plinth at the bottom, the way a shabby block meets the street
    out.append(f'<rect x="{x:.1f}" y="{base-7:.1f}" width="{w:.1f}" height="7" fill="{C["deep"]}" opacity="0.20"/>')

    floors = max(2, int((hgt - 14) / 24))
    fh = (hgt - 16) / floors
    cols = max(2, int(w / 26))
    cw = w / cols
    bay = (not back) and random.random() < 0.26     # a wooden mashrabiya bay
    bay_f0 = random.randint(0, max(0, floors - 3)) if bay else -1
    for f in range(floors):
        fy = y + 8 + f * fh
        for c in range(cols):
            wx = x + cw * (c + 0.28)
            ww = cw * 0.44
            out.append(_win(wx, fy + fh * 0.22, ww, fh * 0.40, seed * 7 + f * 13 + c))
        # a string course under every other floor
        if f % 2 == 1:
            out.append(f'<rect x="{x-0.6:.1f}" y="{fy+fh-1.4:.1f}" width="{w+1.2:.1f}" height="1.6" fill="#ffffff" opacity="0.18"/>')
            out.append(f'<rect x="{x-0.6:.1f}" y="{fy+fh+0.2:.1f}" width="{w+1.2:.1f}" height="1" fill="#000" opacity="0.12"/>')
        # a projecting balcony
        if f > 0 and w > 30 and random.random() < 0.46:
            by = fy + fh * 0.80
            out.append(f'<rect x="{x+0.5:.1f}" y="{by:.1f}" width="{w-1:.1f}" height="2.6" fill="{C["plaster3"]}"/>')
            out.append(f'<rect x="{x+0.5:.1f}" y="{by+2.6:.1f}" width="{w-1:.1f}" height="1.4" fill="{C["deep"]}" opacity="0.42"/>')
            out.append(f'<rect x="{x+1.5:.1f}" y="{by+4:.1f}" width="{w-3:.1f}" height="5" fill="{C["deep"]}" opacity="0.13"/>')
            # corbels holding the slab
            for cb in (0.12, 0.5, 0.88):
                cx2 = x + w * cb
                out.append(f'<path d="M{cx2-1.6:.1f} {by+4:.1f} l1.6 -4 l1.6 4 Z" fill="{C["concrete"]}" opacity="0.9"/>')
            out.append(_railing(x + 2, by - 0.4, w - 4))
            if random.random() < 0.34:
                out.append(A.laundry(x + 3, by + 1.2, w - 6, max(2, int(w / 9))))
            if random.random() < 0.22:
                out.append(A.pot(x + rnd(3, max(4, w - 10)), by - 0.4, 7, 7))
        if random.random() < 0.20:
            out.append(A.ac_unit(x + cw * (random.randint(0, max(0, cols - 1)) + 0.22), fy + fh * 0.46, 11, 7))
    # the mashrabiya bay: turned wood, a lattice of small diamonds, a bracket
    if bay:
        by0 = y + 8 + bay_f0 * fh
        bw = min(w - 6, cw * 1.15 + 6)
        bx0 = x + (w - bw) * pick([0.12, 0.5, 0.72])
        bh = min(fh * 2.6, hgt - 12)
        out.append(f'<rect x="{bx0-1.6:.1f}" y="{by0-2:.1f}" width="{bw+3.2:.1f}" height="{bh+2:.1f}" fill="{C["woodDk"]}"/>')
        out.append(f'<rect x="{bx0:.1f}" y="{by0:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="{C["wood"]}"/>')
        step = 3.4
        nx = int(bw / step)
        ny = int(bh / step)
        for r in range(ny):
            for c in range(nx):
                cx2 = bx0 + 1.6 + c * step
                cy2 = by0 + 1.6 + r * step
                if (r + c) % 2 == 0:
                    out.append(f'<rect x="{cx2:.1f}" y="{cy2:.1f}" width="{step*0.62:.1f}" height="{step*0.62:.1f}" '
                               f'fill="{C["deep"]}" opacity="0.55" transform="rotate(45 {cx2+step*0.3:.1f} {cy2+step*0.3:.1f})"/>')
        out.append(f'<rect x="{bx0:.1f}" y="{by0:.1f}" width="{bw:.1f}" height="1.4" fill="#fff" opacity="0.2"/>')
        out.append(f'<rect x="{bx0:.1f}" y="{by0+bh-1.6:.1f}" width="{bw:.1f}" height="1.6" fill="#000" opacity="0.3"/>')
        for k in range(2):
            out.append(f'<path d="M{bx0+bw*(0.2+k*0.55):.1f} {by0+bh:.1f} l0 3 l4 3 l-4 0 Z" fill="{C["woodDk"]}" opacity="0.9"/>')
    # a big hand-painted advert on the upper facade, the way every Cairo block
    # carries one for a plumber, a fridge repair man or a mobile network
    if (not back) and random.random() < 0.16:
        aw2 = min(w - 10, rnd(38, 68))
        ax2 = x + rnd(4, max(5, w - aw2 - 4))
        ay2 = y + hgt * rnd(0.42, 0.62)
        ah2 = rnd(10, 15)
        acol = pick([C["teal"], C["blueDk"], C["red"], C["greenDk"]])
        gc = pick([C["cream"], C["goldHi"]])
        out.append(f'<rect x="{ax2:.1f}" y="{ay2:.1f}" width="{aw2:.1f}" height="{ah2:.1f}" fill="{acol}" opacity="0.88"/>')
        out.append(f'<rect x="{ax2:.1f}" y="{ay2:.1f}" width="{aw2:.1f}" height="1.6" fill="#ffffff" opacity="0.22"/>')
        out.append(f'<rect x="{ax2+3:.1f}" y="{ay2+3.4:.1f}" width="{aw2*0.6:.1f}" height="1.8" fill="{gc}" opacity="0.62"/>')
        out.append(f'<rect x="{ax2+5:.1f}" y="{ay2+7:.1f}" width="{aw2*0.44:.1f}" height="1.5" fill="{gc}" opacity="0.44"/>')
        out.append(f'<rect x="{ax2+3:.1f}" y="{ay2+ah2-2:.1f}" width="{aw2*0.3:.1f}" height="1.2" fill="{gc}" opacity="0.35"/>')
        out.append(f'<rect x="{ax2:.1f}" y="{ay2+ah2-0.8:.1f}" width="{aw2:.1f}" height="0.8" fill="#000" opacity="0.2"/>')
    # drainpipe
    if random.random() < 0.5:
        px = x + (w - 3 if random.random() < 0.5 else 1)
        out.append(f'<rect x="{px:.1f}" y="{y:.1f}" width="2" height="{hgt:.1f}" fill="{C["metal"]}" opacity="0.40"/>')
        out.append(f'<rect x="{px:.1f}" y="{y:.1f}" width="0.7" height="{hgt:.1f}" fill="#fff" opacity="0.16"/>')

    # ---- roof: coping, stair bulkhead, tanks, loft, dish, aerial, tarp
    out.append(f'<rect x="{x-1.8:.1f}" y="{y-3.8:.1f}" width="{w+3.6:.1f}" height="4" fill="{C["roof"]}"/>')
    out.append(f'<rect x="{x-1.8:.1f}" y="{y-3.8:.1f}" width="{w+3.6:.1f}" height="1.1" fill="#ffffff" opacity="0.26"/>')
    out.append(f'<rect x="{x-1.8:.1f}" y="{y+0.2:.1f}" width="{w+3.6:.1f}" height="1.6" fill="#000" opacity="0.2"/>')
    # the stair bulkhead every roof has, with its door
    sw = min(w * 0.34, 26)
    sx = x + rnd(2, max(3, w - sw - 2))
    sh = rnd(11, 15)
    out.append(f'<rect x="{sx:.1f}" y="{y-sh:.1f}" width="{sw:.1f}" height="{sh:.1f}" fill="{C["roofDk"]}"/>')
    out.append(f'<rect x="{sx:.1f}" y="{y-sh:.1f}" width="{sw:.1f}" height="1.4" fill="#fff" opacity="0.2"/>')
    out.append(f'<rect x="{sx+sw*0.2:.1f}" y="{y-sh*0.62:.1f}" width="{sw*0.34:.1f}" height="{sh*0.62:.1f}" fill="{C["deep"]}" opacity="0.7"/>')
    for i in range(random.randint(1, 2)):
        out.append(A.water_tank(x + rnd(5, max(6, w - 14)), y - 2, 9, 8))
    if random.random() < 0.7:
        out.append(A.sat_dish(x + rnd(8, max(9, w - 12)), y - 9, 6.4))
    if random.random() < 0.6:
        out.append(A.antenna(x + rnd(9, max(10, w - 9)), y - 2, 15))
    if random.random() < 0.35:
        cx = x + rnd(10, max(11, w - 22))
        out.append(f'<rect x="{cx:.1f}" y="{y-13:.1f}" width="18" height="12" fill="{C["wood"]}"/>')
        out.append(f'<rect x="{cx:.1f}" y="{y-13:.1f}" width="18" height="1.4" fill="#ffffff" opacity="0.22"/>')
        for k in range(3):
            out.append(f'<rect x="{cx+2+k*6:.1f}" y="{y-9:.1f}" width="3.4" height="3" fill="{C["ink"]}" opacity="0.6"/>')
    if random.random() < 0.3:
        # a tarp thrown over something up there
        tx = x + rnd(4, max(5, w - 24))
        out.append(f'<path d="M{tx:.1f} {y-1:.1f} q6 -9 12 -2 q5 -7 11 1 l0 2 Z" fill="{pick([C["blue"], C["greenDk"], C["red"]])}" opacity="0.75"/>')
    # a rooftop billboard, hand painted on plywood, properly on legs
    if not back and random.random() < 0.14:
        bw2 = min(w - 8, rnd(38, 70))
        bx2 = x + rnd(4, max(5, w - bw2 - 4))
        bh2 = rnd(16, 26)
        bc = pick([C["red"], C["teal"], C["blueDk"], C["woodDk"]])
        out.append(f'<rect x="{bx2+3:.1f}" y="{y-6:.1f}" width="1.8" height="6" fill="{C["iron"]}"/>')
        out.append(f'<rect x="{bx2+bw2-5:.1f}" y="{y-6:.1f}" width="1.8" height="6" fill="{C["iron"]}"/>')
        out.append(f'<rect x="{bx2:.1f}" y="{y-bh2-6:.1f}" width="{bw2:.1f}" height="{bh2:.1f}" fill="{bc}" opacity="0.82"/>')
        out.append(f'<rect x="{bx2:.1f}" y="{y-bh2-6:.1f}" width="{bw2:.1f}" height="2" fill="#ffffff" opacity="0.26"/>')
        out.append(f'<rect x="{bx2:.1f}" y="{y-8:.1f}" width="{bw2:.1f}" height="2" fill="#000" opacity="0.25"/>')
        out.append(f'<rect x="{bx2+4:.1f}" y="{y-bh2+1:.1f}" width="{bw2-8:.1f}" height="1.8" fill="{C["cream"]}" opacity="0.5"/>')
        out.append(f'<rect x="{bx2+8:.1f}" y="{y-bh2+7:.1f}" width="{bw2*0.46:.1f}" height="1.8" fill="{C["goldHi"]}" opacity="0.45"/>')
    out.append('</g>')
    return "".join(out)


# ------------------------------------------------------------------ brand signs
def _badge(cx, cy, r, kind, bg, fg, accent):
    """A roundel with the one glyph that says what the shop sells."""
    out = [f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{accent}"/>',
           f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="none" stroke="{fg}" stroke-width="0.9" opacity="0.75"/>',
           f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r*0.82:.1f}" fill="none" stroke="{bg}" stroke-width="0.6" opacity="0.45"/>']
    if kind == "bowl":
        out.append(f'<path d="M{cx-r*0.52:.1f} {cy-r*0.06:.1f} q{r*0.52:.1f} {r*0.72:.1f} {r*1.04:.1f} 0 Z" fill="{bg}"/>')
        out.append(f'<rect x="{cx-r*0.58:.1f}" y="{cy-r*0.20:.1f}" width="{r*1.16:.1f}" height="{r*0.18:.1f}" rx="{r*0.09:.1f}" fill="{bg}" opacity="0.85"/>')
        for k in range(2):
            out.append(f'<path d="M{cx-r*0.22+k*r*0.42:.1f} {cy-r*0.34:.1f} q{r*0.14:.1f} -{r*0.22:.1f} 0 -{r*0.4:.1f}" '
                       f'stroke="{bg}" stroke-width="{max(0.6,r*0.10):.1f}" fill="none" opacity="0.8"/>')
    elif kind == "crown":
        out.append(f'<path d="M{cx-r*0.56:.1f} {cy+r*0.30:.1f} l{r*0.10:.1f} -{r*0.62:.1f} l{r*0.34:.1f} {r*0.30:.1f} '
                   f'l{r*0.24:.1f} -{r*0.46:.1f} l{r*0.24:.1f} {r*0.46:.1f} l{r*0.34:.1f} -{r*0.30:.1f} '
                   f'l{r*0.10:.1f} {r*0.62:.1f} Z" fill="{bg}"/>')
        out.append(f'<rect x="{cx-r*0.54:.1f}" y="{cy+r*0.34:.1f}" width="{r*1.08:.1f}" height="{r*0.14:.1f}" fill="{bg}" opacity="0.85"/>')
    elif kind == "flame":
        out.append(f'<path d="M{cx:.1f} {cy-r*0.56:.1f} q{r*0.34:.1f} {r*0.34:.1f} {r*0.16:.1f} {r*0.56:.1f} '
                   f'q{r*0.30:.1f} {r*0.10:.1f} {r*0.10:.1f} {r*0.46:.1f} q-{r*0.42:.1f} {r*0.34:.1f} -{r*0.72:.1f} 0 '
                   f'q-{r*0.20:.1f} -{r*0.34:.1f} {r*0.06:.1f} -{r*0.52:.1f} q{r*0.18:.1f} -{r*0.22:.1f} {r*0.04:.1f} -{r*0.50:.1f} Z" fill="{bg}"/>')
    elif kind == "bean":
        for k in range(3):
            out.append(f'<ellipse cx="{cx-r*0.26+k*r*0.26:.1f}" cy="{cy+r*0.04:.1f}" rx="{r*0.16:.1f}" ry="{r*0.22:.1f}" '
                       f'fill="{bg}" transform="rotate({-20+k*20} {cx-r*0.26+k*r*0.26:.1f} {cy+r*0.04:.1f})"/>')
    elif kind == "cake":
        out.append(f'<rect x="{cx-r*0.48:.1f}" y="{cy-r*0.06:.1f}" width="{r*0.96:.1f}" height="{r*0.42:.1f}" fill="{bg}"/>')
        out.append(f'<path d="M{cx-r*0.48:.1f} {cy-r*0.06:.1f} q{r*0.24:.1f} -{r*0.26:.1f} {r*0.48:.1f} 0 '
                   f'q{r*0.24:.1f} -{r*0.26:.1f} {r*0.48:.1f} 0 l0 {r*0.10:.1f} Z" fill="{bg}" opacity="0.85"/>')
        out.append(f'<rect x="{cx-r*0.06:.1f}" y="{cy-r*0.44:.1f}" width="{r*0.12:.1f}" height="{r*0.18:.1f}" fill="{bg}"/>')
    elif kind == "pie":
        out.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r*0.5:.1f}" fill="{bg}" opacity="0.9"/>')
        for k in range(3):
            out.append(f'<rect x="{cx-r*0.48+k*r*0.30:.1f}" y="{cy-r*0.5:.1f}" width="{r*0.06:.1f}" height="{r*1.0:.1f}" '
                       f'fill="{accent}" opacity="0.7"/>')
    else:  # star
        pts = []
        for k in range(10):
            a = -math.pi / 2 + k * math.pi / 5
            rr = r * (0.52 if k % 2 == 0 else 0.22)
            pts.append(f'{cx+math.cos(a)*rr:.1f},{cy+math.sin(a)*rr:.1f}')
        out.append(f'<polygon points="{" ".join(pts)}" fill="{bg}"/>')
    return "".join(out)


def brand_board(x, y, w, h, name, latin="", sub="", bg="#8e1f1c", fg="#f7e3b4",
                accent="#e0a93f", badge="bowl"):
    """A shop board in the manner of a real Egyptian chain: a solid enamel face,
    a roundel with the house glyph, the name in a heavy Arabic face, a latin
    line beneath, a thin gold rule, and enough weather to sit on a shaabi
    street. Adapted to this palette, never pasted from the original."""
    r = max(4.0, min(h * 0.36, 9.0))
    out = ['<g>']
    # the board itself, with a shadow and a lip so it hangs off the wall
    out.append(f'<rect x="{x+0.8:.1f}" y="{y+1.2:.1f}" width="{w:.1f}" height="{h:.1f}" rx="1.6" fill="#2a1608" opacity="0.30"/>')
    out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="1.6" fill="{bg}"/>')
    out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h*0.42:.1f}" rx="1.6" fill="#ffffff" opacity="0.09"/>')
    out.append(f'<rect x="{x:.1f}" y="{y+h-2:.1f}" width="{w:.1f}" height="2" fill="#000000" opacity="0.26"/>')
    out.append(f'<rect x="{x+1.2:.1f}" y="{y+1.2:.1f}" width="{w-2.4:.1f}" height="{h-2.4:.1f}" rx="1.1" '
               f'fill="none" stroke="{accent}" stroke-width="0.8" opacity="0.55"/>')
    # roundel on the right, the way an Arabic board reads
    bx = x + w - r - 3.4
    out.append(_badge(bx, y + h / 2, r, badge, bg, fg, accent))
    # name and latin line, right-aligned toward the roundel
    text_w = w - (r * 2 + 9)
    size = _fit(text_w, name, min(h * 0.62, 20))
    ty = y + h * 0.50 + size * 0.34
    if latin:
        ty = y + h * 0.44 + size * 0.32
    out.append(_txt(x + text_w * 0.5 + 2.6, ty + 0.8, name, size, "#000000", opacity=0.34))
    out.append(_txt(x + text_w * 0.5 + 1.9, ty, name, size, fg))
    if latin:
        ls = max(3.4, min(h * 0.26, 5.4))
        out.append(_txt(x + text_w * 0.5 + 2, y + h * 0.80 + 1, latin, ls, accent, opacity=0.85,
                        extra=f'letter-spacing="{ls*0.16:.1f}"'))
    if sub and h > 20:
        ss = max(3.6, min(h * 0.24, 5.2))
        out.append(_txt(x + w / 2, y + h - 1.8, sub, ss, fg, opacity=0.62))
    # weather: a scuff, a chipped corner, a grubby bottom edge
    random.seed(int(x * 13 + y * 7) & 0xffff)
    for _ in range(3):
        sx, sy = x + rnd(2, max(3, w - 10)), y + rnd(1, max(2, h - 3))
        out.append(f'<rect x="{sx:.1f}" y="{sy:.1f}" width="{rnd(2, 8):.1f}" height="{rnd(0.5, 1.2):.1f}" '
                   f'fill="#000000" opacity="{rnd(0.10, 0.22):.2f}"/>')
    out.append(f'<path d="M{x+w-5:.1f} {y:.1f} l5 0 l0 5 Z" fill="#000000" opacity="0.26"/>')
    out.append(f'<rect x="{x:.1f}" y="{y+h-3.4:.1f}" width="{w:.1f}" height="1.4" fill="#3a2318" opacity="0.22"/>')
    out.append('</g>')
    return "".join(out)


# the real Egyptian brands this street borrows its shopfronts from
BRANDS = {
    "كشري أبو طارق": dict(latin="ABOU TAREK", sub="من ١٩٦٣ · ت: ١٦٠١١", bg="#8b1f1c",
                          fg="#f8e4b6", accent="#e2ab42", badge="bowl"),
    "فول وفلافل البرنس": dict(latin="EL PRINCE", sub="من ٩ ص لـ ٥ م", bg="#1d4a37",
                              fg="#f6e6c8", accent="#d8a63a", badge="crown"),
    "فول وفلافل جاد": dict(latin="GAD", sub="ت: ١٩٠٤٤", bg="#123f6b",
                           fg="#ffe9a8", accent="#e8b64a", badge="bean"),
    "فول الشبراوي": dict(latin="EL SHABRAWY", sub="طعمية على الأصول", bg="#7a1f1f",
                         fg="#f7e7c6", accent="#dfae4c", badge="bean"),
    "مشويات حضرموت": dict(latin="HADRAMOUT", sub="مشوي على الفحم", bg="#2b2f2a",
                          fg="#efd39a", accent="#c98b3a", badge="flame"),
    "حلواني العبد": dict(latin="EL ABD", sub="من ١٩٢٢", bg="#3a2350",
                         fg="#f3d9a0", accent="#d9b25a", badge="cake"),
    "فطير رشدي": dict(latin="ROSHDY", sub="فطير مشلتت", bg="#8a4a12",
                      fg="#ffe6b8", accent="#e0b25c", badge="pie"),
    "كشري عبد المعز": dict(latin="ABDEL MAEZ", sub="ت: ١٦٠٠٧", bg="#a5281f",
                           fg="#f9e3b4", accent="#e6b04a", badge="bowl"),
}


# ------------------------------------------------------------------ pavement
def pavement(y0, y1, kerb_y, h_layer):
    """A designed pavement strip: coursed tiles with a border course, a granite
    kerb with a lit top edge, bollards set on a rhythm, tree pits, drains.
    Nothing here is scattered; every item sits on the line it belongs to."""
    out = [f'<g>']
    out.append(f'<defs><linearGradient id="pav" x1="0" y1="0" x2="0" y2="1">'
               f'<stop offset="0" stop-color="#b6a07c"/>'
               f'<stop offset="0.5" stop-color="#ab9673"/>'
               f'<stop offset="1" stop-color="#9c8767"/></linearGradient></defs>')
    out.append(f'<rect x="0" y="{y0:.1f}" width="{W}" height="{y1-y0:.1f}" fill="url(#pav)"/>')
    # the shadow the shopfronts throw, and the warm light they bounce back
    out.append(f'<rect x="0" y="{y0:.1f}" width="{W}" height="7" fill="{C["deep"]}" opacity="0.24"/>')
    out.append(f'<rect x="0" y="{y0+7:.1f}" width="{W}" height="5" fill="{C["deep"]}" opacity="0.10"/>')
    out.append(f'<rect x="0" y="{y0+10:.1f}" width="{W}" height="10" fill="{C["goldHi"]}" opacity="0.05"/>')

    # tiles: running bond, 22 x 11, with grout and a little tone drift
    random.seed(97)
    t_top, t_bot = y0 + 3, kerb_y - 4
    th = 11.0
    rows = max(1, int((t_bot - t_top) / th))
    for r in range(rows):
        yy = t_top + r * th
        off = 11 if r % 2 else 0
        for i in range(-1, int(W / 22) + 1):
            tx = i * 22 + off
            tone = pick(["#c2ab86", "#b79e79", "#ad9370", "#cbb492", "#a68c69"])
            out.append(f'<rect x="{tx:.1f}" y="{yy:.1f}" width="21" height="{th-0.8:.1f}" fill="{tone}" opacity="{rnd(0.34,0.80):.2f}"/>')
            if random.random() < 0.10:
                out.append(f'<rect x="{tx+2:.1f}" y="{yy+1.6:.1f}" width="9" height="1" fill="#8d7a5e" opacity="0.18"/>')
        out.append(f'<rect x="0" y="{yy+th-0.8:.1f}" width="{W}" height="0.8" fill="#7d6a50" opacity="0.20"/>')
    for i in range(0, W + 22, 22):
        out.append(f'<rect x="{i}" y="{t_top:.1f}" width="0.7" height="{t_bot-t_top:.1f}" fill="#7d6a50" opacity="0.13"/>')
    # a border course along the kerb
    out.append(f'<rect x="0" y="{kerb_y-5:.1f}" width="{W}" height="5" fill="#a38c6a"/>')
    out.append(f'<rect x="0" y="{kerb_y-5:.1f}" width="{W}" height="1" fill="#ffffff" opacity="0.22"/>')
    for i in range(0, W, 44):
        out.append(f'<rect x="{i}" y="{kerb_y-5:.1f}" width="0.8" height="5" fill="#6d5b42" opacity="0.25"/>')
    # a crack or two
    for cx in (312, 742, 1094):
        out.append(f'<path d="M{cx} {t_top+2} l4 9 l-3 8 l5 7" stroke="#6d5b42" stroke-width="0.7" fill="none" opacity="0.28"/>')
    # drains set into the pavement
    for gx in (96, 1002):
        out.append(f'<rect x="{gx}" y="{kerb_y-11:.1f}" width="26" height="9" fill="#5c5a52"/>')
        out.append(f'<rect x="{gx}" y="{kerb_y-11:.1f}" width="26" height="1.2" fill="#8f8d84"/>')
        for k in range(5):
            out.append(f'<rect x="{gx+2+k*5:.1f}" y="{kerb_y-9.4:.1f}" width="2.6" height="6.4" fill="#2f2e29"/>')
    # bollards on a rhythm, sitting on the kerb line
    for bx in range(56, W, 128):
        out.append(f'<ellipse cx="{bx+2.2}" cy="{kerb_y-1:.1f}" rx="6" ry="1.8" fill="#000" opacity="0.20"/>')
        out.append(f'<rect x="{bx}" y="{kerb_y-15:.1f}" width="4.6" height="15" rx="1.6" fill="#4b504c"/>')
        out.append(f'<rect x="{bx}" y="{kerb_y-15:.1f}" width="1.4" height="15" fill="#ffffff" opacity="0.16"/>')
        out.append(f'<rect x="{bx}" y="{kerb_y-11.4:.1f}" width="4.6" height="2.2" fill="{C["goldHi"]}" opacity="0.55"/>')
        out.append(f'<circle cx="{bx+2.3}" cy="{kerb_y-15.6:.1f}" r="2.4" fill="#5d635e"/>')
    # tree pits: a recessed grate with a trunk coming out of it
    for tx in (236, 786, 1176):
        out.append(f'<rect x="{tx-13}" y="{kerb_y-14:.1f}" width="26" height="10" fill="#6b5a42"/>')
        out.append(f'<rect x="{tx-13}" y="{kerb_y-14:.1f}" width="26" height="1.2" fill="#8d7a5e"/>')
        for k in range(6):
            out.append(f'<rect x="{tx-11+k*4:.1f}" y="{kerb_y-12.4:.1f}" width="1.6" height="7" fill="#3f3628" opacity="0.8"/>')
    # grime: dust banked against the shopfronts, sand drift at the kerb, damp
    # patches and the odd oil stain - a Cairo pavement is never clean
    random.seed(113)
    out.append(f'<defs><linearGradient id="pavdirt" x1="0" y1="0" x2="0" y2="1">'
               f'<stop offset="0" stop-color="#3a2a1a" stop-opacity="0.34"/>'
               f'<stop offset="0.5" stop-color="#3a2a1a" stop-opacity="0.05"/>'
               f'<stop offset="1" stop-color="#e0c79b" stop-opacity="0.30"/></linearGradient></defs>')
    out.append(f'<rect x="0" y="{y0:.1f}" width="{W}" height="{kerb_y-y0:.1f}" fill="url(#pavdirt)"/>')
    for i in range(40):
        px, py = rnd(0, W), rnd(y0 + 4, kerb_y - 2)
        out.append(f'<ellipse cx="{px:.0f}" cy="{py:.0f}" rx="{rnd(4,20):.0f}" ry="{rnd(1,3):.1f}" '
                   f'fill="{pick(["#8d7a5e", "#6d5b42", "#c9b28f"])}" opacity="{rnd(0.06,0.20):.2f}"/>')
    for i in range(9):
        px = rnd(0, W)
        out.append(f'<ellipse cx="{px:.0f}" cy="{kerb_y-rnd(2,7):.0f}" rx="{rnd(12,44):.0f}" ry="{rnd(1.6,3.4):.1f}" '
                   f'fill="#e6cfa4" opacity="{rnd(0.10,0.26):.2f}"/>')
    for i in range(5):
        px, py = rnd(20, W - 20), rnd(y0 + 8, kerb_y - 8)
        out.append(f'<ellipse cx="{px:.0f}" cy="{py:.0f}" rx="{rnd(6,16):.0f}" ry="{rnd(2.4,5):.1f}" fill="#3a2a1a" opacity="0.16"/>')
    # the kerb: granite, a lit top, a face with joints, chipped and patched
    out.append(f'<rect x="0" y="{kerb_y:.1f}" width="{W}" height="3.2" fill="#e7d5b2"/>')
    out.append(f'<rect x="0" y="{kerb_y:.1f}" width="{W}" height="1.1" fill="#ffffff" opacity="0.45"/>')
    out.append(f'<rect x="0" y="{kerb_y+3.2:.1f}" width="{W}" height="{h_layer-kerb_y-3.2:.1f}" fill="#b6a17e"/>')
    out.append(f'<rect x="0" y="{kerb_y+3.2:.1f}" width="{W}" height="1" fill="#000" opacity="0.16"/>')
    for i in range(0, W, 84):
        out.append(f'<rect x="{i}" y="{kerb_y:.1f}" width="1.4" height="{h_layer-kerb_y:.1f}" fill="#6d5b42" opacity="0.30"/>')
        if random.random() < 0.34:
            out.append(f'<rect x="{i+18:.1f}" y="{kerb_y+4:.1f}" width="16" height="2.4" fill="#8d7a5e" opacity="0.5"/>')
    for px in (410, 940):
        out.append(f'<rect x="{px}" y="{kerb_y+4.6:.1f}" width="34" height="3" fill="#f0e3c8" opacity="0.45"/>')
    out.append('</g>')
    return "".join(out)


def _scooter(x, base, col):
    return (f'<g transform="translate({x:.1f},{base:.1f})">'
            f'<ellipse cx="16" cy="0.6" rx="17" ry="1.9" fill="#000" opacity="0.18"/>'
            f'<circle cx="4.6" cy="-4.6" r="5.6" fill="#211f1d"/><circle cx="4.6" cy="-4.6" r="2" fill="#8d8f88"/>'
            f'<circle cx="26.4" cy="-4.6" r="5.6" fill="#211f1d"/><circle cx="26.4" cy="-4.6" r="2" fill="#8d8f88"/>'
            f'<path d="M4.6 -8 l6 0 l2 -4 l10 0 l1.4 4 l2.4 0" stroke="{col}" stroke-width="3.4" fill="none"/>'
            f'<path d="M12 -8 l2 -6 l8.6 0" stroke="{col}" stroke-width="4" fill="none"/>'
            f'<rect x="9.4" y="-16.4" width="9" height="4" rx="1.6" fill="#2b2825"/>'
            f'<path d="M24 -14.6 l2.6 0" stroke="#4b504c" stroke-width="1.6"/>'
            f'<path d="M24.4 -14.6 l0 -5.4 l5 0" stroke="#4b504c" stroke-width="1.4" fill="none"/>'
            f'<rect x="28" y="-21.4" width="3.2" height="2" rx="0.8" fill="#6f7370"/>'
            f'<rect x="7" y="-10.6" width="14" height="1.6" rx="0.6" fill="{C["cream"]}" opacity="0.85"/>'
            f'<path d="M15 -4 l0 -3" stroke="#4b504c" stroke-width="1.2"/></g>')


def _handcart(x, base, load=None):
    load = load or []
    out = [f'<g transform="translate({x:.1f},{base:.1f})">'
           f'<ellipse cx="20" cy="0.6" rx="22" ry="2" fill="#000" opacity="0.18"/>',
           f'<circle cx="8" cy="-6.4" r="6.4" fill="#211f1d"/><circle cx="8" cy="-6.4" r="2.2" fill="#8d8f88"/>',
           f'<circle cx="32" cy="-6.4" r="6.4" fill="#211f1d"/><circle cx="32" cy="-6.4" r="2.2" fill="#8d8f88"/>',
           f'<rect x="0" y="-13.4" width="42" height="2.6" fill="{C["wood"]}"/>',
           f'<rect x="0" y="-13.4" width="42" height="0.9" fill="#ffffff" opacity="0.24"/>',
           f'<path d="M42 -12.4 l10 -8" stroke="{C["woodDk"]}" stroke-width="2.2"/>',
           f'<rect x="1" y="-18" width="40" height="4.6" fill="{C["woodDk"]}" opacity="0.55"/>']
    for i, (kind, col) in enumerate(load):
        lx = 3 + i * 12
        if kind == "crate":
            out.append(f'<rect x="{lx}" y="-26" width="11" height="8" fill="{C["wood"]}"/>')
            out.append(f'<rect x="{lx}" y="-26" width="11" height="1.4" fill="#ffffff" opacity="0.28"/>')
            out.append(f'<rect x="{lx+2}" y="-23.4" width="7" height="3" fill="{col}" opacity="0.85"/>')
        else:
            out.append(f'<ellipse cx="{lx+5}" cy="-24" rx="5.4" ry="4.4" fill="{col}"/>')
    out.append('</g>')
    return "".join(out)


def pavement_props(base):
    """What stands on the pavement, in bays, with a clear walking line in front
    of the shops and the kerb left clear except where things park."""
    g = []
    random.seed(61)

    def sh(cx, rx):
        return f'<ellipse cx="{cx:.1f}" cy="{base+0.8:.1f}" rx="{rx:.1f}" ry="{max(1.4, rx*0.15):.1f}" fill="#000" opacity="0.18"/>'

    # ---- kiosk bay: the fridge, gas, a crate of bottles
    g.append(sh(58, 15))
    g.append(A.fridge(46, base, 22, 42))
    g.append(A.gas_cylinder(80, base, 21))
    g.append(A.gas_cylinder(92, base, 21))
    g.append(A.gas_cylinder(86, base - 21, 19))
    g.append(A.crate(106, base, 17, 10, C["red"], C["gold"]))

    # ---- workshop bay: tyres stacked in fours, a jack, a toolbox
    g.append(sh(316, 22))
    for i in range(3):
        g.append(A.tyre(306 + i * 12, base, 10))
    g.append(A.tyre(312, base - 11, 9.4))
    g.append(A.tyre(324, base - 10, 9))
    g.append(f'<rect x="340" y="{base-9}" width="17" height="9" rx="1.4" fill="{C["red"]}"/>')
    g.append(f'<rect x="340" y="{base-9}" width="17" height="1.6" fill="#ffffff" opacity="0.3"/>')
    g.append(f'<rect x="342" y="{base-5.4}" width="13" height="1" fill="{C["cream"]}" opacity="0.5"/>')

    # ---- press bay: pots in a line, a broom against the wall, a stool
    g.append(A.pot(432, base, 13, 12))
    g.append(A.pot(450, base, 12, 11))
    g.append(A.pot(466, base, 10, 9))
    g.append(f'<rect x="486" y="{base-34}" width="1.8" height="34" fill="{C["woodDk"]}"/>'
             f'<path d="M486 {base-34} l-8 -7 l9 1 l6 6 Z" fill="{C["gold"]}"/>')
    g.append(f'<rect x="498" y="{base-12}" width="11" height="12" rx="1.6" fill="{C["wood"]}"/>')

    # ---- ahwa bay: two tables, stools, shisha, a board
    for tx in (556, 606):
        g.append(sh(tx, 17))
        g.append(A.table(tx, base, 28))
        g.append(A.shisha(tx + 21, base, 24))
        g.append(f'<rect x="{tx-14}" y="{base-10}" width="8" height="10" rx="1.2" fill="{C["wood"]}"/>')
    g.append(f'<rect x="632" y="{base-11}" width="12" height="11" rx="1.4" fill="{C["wood"]}"/>')
    g.append(f'<rect x="633" y="{base-10}" width="10" height="9" fill="{C["cream"]}" opacity="0.9"/>')
    g.append(f'<rect x="634" y="{base-7}" width="8" height="1" fill="{C["ink"]}" opacity="0.5"/>')

    # ---- chicken bay: cages stacked square, not thrown about
    g.append(sh(736, 22))
    g.append(A.chicken_cage(716, base, 25, 17))
    g.append(A.chicken_cage(744, base, 25, 17))
    g.append(A.chicken_cage(730, base - 17, 24, 15))

    # ---- fruit stall: canopy, a neat rank of crates, watermelons at the side
    sx = 900
    g.append(sh(sx + 36, 40))
    g.append(f'<rect x="{sx}" y="{base-28}" width="70" height="28" fill="{C["wood"]}"/>')
    g.append(f'<rect x="{sx}" y="{base-28}" width="70" height="2.4" fill="#ffffff" opacity="0.24"/>')
    g.append(A.awning(sx - 5, base - 44, 80, C["red"], C["cream"], 11))
    for i in range(3):
        g.append(A.crate(sx + 2 + i * 23, base - 27, 20, 11, C["wood"], pick([C["red"], C["gold"], C["green"]])))
        g.append(A.crate(sx + 2 + i * 23, base - 16, 20, 11, C["wood"], pick([C["purple"], C["gold"], C["green"]])))
    for i in range(4):
        g.append(f'<ellipse cx="{sx+76+i*8:.0f}" cy="{base-3}" rx="7" ry="5.4" fill="#3f6b34"/>')
        g.append(f'<path d="M{sx+76+i*8:.0f} {base-8} q3 4 0 9" stroke="#284a22" stroke-width="1.2" fill="none"/>')

    # ---- sugarcane cart with its press
    g.append(_handcart(1032, base, [("crate", C["green"]), ("crate", C["gold"]), ("round", "#6f9550")]))
    g.append(f'<g transform="translate(1064,{base-14})"><rect x="0" y="0" width="8" height="14" fill="{C["metal"]}"/>'
             f'<circle cx="4" cy="3" r="3" fill="{C["gold"]}"/></g>')

    # ---- the mobile shop's display stand
    g.append(f'<rect x="1110" y="{base-28}" width="20" height="28" fill="{C["blueDk"]}"/>')
    g.append(f'<rect x="1112" y="{base-26}" width="16" height="15" fill="{C["waterHi"]}" opacity="0.55"/>')
    for i in range(3):
        g.append(f'<rect x="1113" y="{base-9+i*3.4}" width="14" height="1.8" fill="{C["gold"]}" opacity="0.8"/>')

    # ---- a bin and its bags, one bag split open
    g.append(sh(680, 12))
    g.append(f'<path d="M668 {base} l2 -17 l15 0 l2 17 Z" fill="{C["metal"]}"/>')
    g.append(f'<rect x="667" y="{base-20}" width="19" height="3" rx="1.2" fill="{C["iron"]}"/>')
    g.append(f'<ellipse cx="690" cy="{base-3}" rx="7" ry="5.4" fill="{C["ink"]}" opacity="0.72"/>')
    g.append(f'<ellipse cx="688" cy="{base-7}" rx="3.6" ry="3" fill="#4a4238" opacity="0.85"/>')

    # ---- scooters parked in a rank at the kerb, angled the same way
    for i, col in enumerate((C["blue"], C["red"], C["teal"])):
        g.append(_scooter(186 + i * 38, base + 18, col))

    # ---- two cats
    g.append(A.cat(414, base, C["sand"]))
    g.append(A.cat(968, base - 1, "#b8a58c"))
    return "".join(g)


# ------------------------------------------------------------------ asphalt
def ground():
    """Band 604..724: the asphalt the tank drives on. Worn, patched, oiled and
    still catching the warm light out of the shop row."""
    h = 120
    extra = f'''
      <linearGradient id="asp" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0"    stop-color="#5a5040"/>
        <stop offset="0.18" stop-color="#4b4234"/>
        <stop offset="0.55" stop-color="#413a2e"/>
        <stop offset="1"    stop-color="#332d24"/>
      </linearGradient>
      <linearGradient id="aspLit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffcb86" stop-opacity="0.30"/>
        <stop offset="0.4" stop-color="#ffcb86" stop-opacity="0.06"/>
        <stop offset="1" stop-color="#ffcb86" stop-opacity="0"/></linearGradient>'''
    g = [head(W, h, extra)]
    g.append(f'<rect x="0" y="0" width="{W}" height="{h}" fill="url(#asp)"/>')
    # the kerb's shadow falling across the top of the road
    g.append(f'<rect x="0" y="0" width="{W}" height="7" fill="#241c14" opacity="0.45"/>')
    g.append(f'<rect x="0" y="7" width="{W}" height="9" fill="#241c14" opacity="0.16"/>')
    g.append(f'<rect x="0" y="0" width="{W}" height="46" fill="url(#aspLit)"/>')

    random.seed(44)
    # patch repairs: rectangles of newer, greyer tarmac with a tarred edge
    for px, py, pw, ph in ((60, 22, 190, 26), (410, 40, 240, 30), (760, 18, 210, 24),
                           (1040, 46, 180, 26), (250, 74, 260, 22)):
        g.append(f'<rect x="{px}" y="{py}" width="{pw}" height="{ph}" fill="{pick(["#565044", "#4e4739", "#5c5546"])}" opacity="0.5"/>')
        g.append(f'<rect x="{px}" y="{py}" width="{pw}" height="1.4" fill="#2a241c" opacity="0.6"/>')
        g.append(f'<rect x="{px}" y="{py+ph-1.4}" width="{pw}" height="1.4" fill="#2a241c" opacity="0.5"/>')
        g.append(f'<rect x="{px}" y="{py}" width="1.4" height="{ph}" fill="#2a241c" opacity="0.45"/>')
        g.append(f'<rect x="{px+pw-1.4}" y="{py}" width="1.4" height="{ph}" fill="#2a241c" opacity="0.45"/>')
    # grain: a scatter of aggregate, so the road is not a flat fill
    for i in range(220):
        x, y = rnd(0, W), rnd(6, h - 3)
        g.append(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{rnd(1,7):.1f}" ry="{rnd(0.4,1.6):.1f}" '
                 f'fill="{pick([C["asphaltHi"], C["asphaltDk"], "#6d6354", "#2c261e"])}" opacity="{rnd(0.10,0.34):.2f}"/>')
    # cracks running with the traffic
    for cx in (150, 520, 880, 1180):
        d = f"M{cx} 8"
        yy = 8
        while yy < h - 6:
            yy += rnd(9, 18)
            d += f" l{rnd(-9,9):.0f} {rnd(6,12):.0f}"
        g.append(f'<path d="{d}" stroke="#241e16" stroke-width="0.9" fill="none" opacity="0.42"/>')
    # a manhole, and its lid pattern
    g.append(f'<ellipse cx="892" cy="52" rx="19" ry="7.4" fill="#2b2721" opacity="0.55"/>')
    g.append(f'<ellipse cx="892" cy="51" rx="17" ry="6.4" fill="{C["iron"]}" opacity="0.9"/>')
    g.append(f'<ellipse cx="892" cy="51" rx="13" ry="4.4" fill="#3c3a33"/>')
    for k in range(4):
        g.append(f'<rect x="{880+k*6}" y="49.6" width="3" height="2.8" fill="#22201b" opacity="0.8"/>')
    # oil where the tuk-tuks and the carts stand
    for ox in (130, 470, 860, 1130):
        g.append(f'<ellipse cx="{ox}" cy="{rnd(16,30):.0f}" rx="{rnd(14,30):.0f}" ry="{rnd(3,6):.1f}" fill="#1d1812" opacity="0.28"/>')
    # worn lane paint, chipped along its length
    for i in range(8):
        x = i * 160 + 24
        g.append(f'<rect x="{x}" y="62" width="70" height="5" rx="1.6" fill="{C["gold"]}" opacity="0.26"/>')
        for k in range(5):
            g.append(f'<rect x="{x+rnd(0,64):.0f}" y="{62+rnd(0,4):.0f}" width="{rnd(2,7):.0f}" height="1.4" fill="#3a342a" opacity="0.5"/>')
    # tyre scuffs along the driving line
    for i in range(3):
        y = 30 + i * 11
        g.append(f'<path d="M0 {y} q320 {rnd(-5,5):.0f} 640 0 t640 0" stroke="#2c261e" stroke-width="2.4" fill="none" opacity="0.30"/>')
        g.append(f'<path d="M0 {y+5} q320 {rnd(-4,4):.0f} 640 0 t640 0" stroke="#6d6354" stroke-width="1" fill="none" opacity="0.14"/>')
    # sand and litter drifted against the kerb
    for i in range(34):
        g.append(f'<ellipse cx="{rnd(0,W):.0f}" cy="{rnd(4,16):.0f}" rx="{rnd(10,52):.0f}" ry="{rnd(1.2,3.4):.1f}" '
                 f'fill="{C["sand"]}" opacity="{rnd(0.10,0.30):.2f}"/>')
    for i in range(10):
        x, y = rnd(0, W), rnd(10, h - 10)
        g.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="{rnd(3,7):.0f}" height="{rnd(1.6,3):.1f}" '
                 f'fill="{C["cream"]}" opacity="0.4" transform="rotate({rnd(-30,30):.0f} {x:.0f} {y:.0f})"/>')
    # a darker vignette at the bottom so the near edge sits down
    g.append(f'<rect x="0" y="{h-16}" width="{W}" height="16" fill="#1c1710" opacity="0.22"/>')
    g.append('</svg>')
    return "\n".join(g)
