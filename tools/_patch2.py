import re
p = 'tools/build_scenery.py'
s = open(p, encoding='utf-8').read()

# ---------- A. fill the bottom of the far band with a low street of houses
anchor = "    # atmospheric haze over the whole band"
low_row = '''    # ---- a low street of houses along the foot of the embankment, so the vista
    # through the gap never opens onto a blank wall
    random.seed(19)
    bx = -10
    while bx < w:
        bw = rnd(30, 58)
        bh = rnd(26, 44)
        col = pick([C["plaster"], C["plaster3"], C["brick4"], C["concrete"], C["cream"]])
        base_y = 300
        g.append(f'<rect x="{bx:.0f}" y="{base_y-bh:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{col}"/>')
        g.append(f'<rect x="{bx:.0f}" y="{base_y-bh:.0f}" width="{bw:.0f}" height="2.4" fill="#ffffff" opacity="0.2"/>')
        g.append(f'<rect x="{bx+bw-3:.0f}" y="{base_y-bh:.0f}" width="3" height="{bh:.0f}" fill="{C["deep"]}" opacity="0.14"/>')
        for k in range(int(bh / 12)):
            g.append(f'<rect x="{bx+4:.0f}" y="{base_y-bh+6+k*11:.0f}" width="{bw*0.24:.0f}" height="6" fill="{C["glass"]}" opacity="0.9"/>')
            g.append(f'<rect x="{bx+bw*0.42:.0f}" y="{base_y-bh+6+k*11:.0f}" width="{bw*0.24:.0f}" height="6" fill="{C["glass"]}" opacity="0.9"/>')
        # a shop awning at street level
        g.append(f'<rect x="{bx+2:.0f}" y="{base_y-14:.0f}" width="{bw-4:.0f}" height="10" fill="{pick(AWN)}" opacity="0.9"/>')
        g.append(f'<rect x="{bx+2:.0f}" y="{base_y-14:.0f}" width="{bw-4:.0f}" height="2" fill="#ffffff" opacity="0.22"/>')
        if random.random() < 0.4:
            g.append(A.palm(bx + bw * 0.5, base_y - 2, 1.1))
        bx += bw + rnd(2, 10)
    g.append(f'<rect x="0" y="284" width="{w}" height="16" fill="{C["deep"]}" opacity="0.16"/>')

'''
s = s.replace(anchor, low_row + anchor, 1)

# ---------- B. overhead: a real palm crown, pennants, cables; drop the rest
start = s.index("def overhead():")
end = s.index("LAYERS = [")
new_overhead = '''def overhead():
    """Band 0..300: near-foreground occluders, read as silhouettes against the
    light. No lettering, so the layer can mirror when it tiles."""
    h = 300
    g = [head(W, h)]

    def leaf(x0, y0, dx, dy, ln, wd, col, op):
        """One palm frond: a tapered leaf with a serrated edge."""
        tipx, tipy = x0 + dx * ln, y0 + dy * ln
        cx1, cy1 = x0 + dx * ln * 0.45 - dy * wd, y0 + dy * ln * 0.45 + dx * wd
        cx2, cy2 = x0 + dx * ln * 0.45 + dy * wd, y0 + dy * ln * 0.45 - dx * wd
        return (f'<path d="M{x0:.0f} {y0:.0f} Q{cx1:.0f} {cy1:.0f} {tipx:.0f} {tipy:.0f} '
                f'Q{cx2:.0f} {cy2:.0f} {x0:.0f} {y0:.0f} Z" fill="{col}" opacity="{op}"/>'
                f'<path d="M{x0:.0f} {y0:.0f} L{tipx:.0f} {tipy:.0f}" stroke="#000000" stroke-width="1" '
                f'opacity="{op*0.25:.2f}"/>')

    # a near palm crowning in from the top-left corner
    for dx, dy, ln, wd, op in ((0.95, 0.42, 210, 15, 0.95), (0.6, 0.95, 175, 13, 0.92),
                               (0.28, 0.9, 150, 12, 0.9), (0.98, 0.9, 165, 12, 0.88),
                               (0.12, 0.55, 130, 10, 0.85)):
        g.append(leaf(-14, -18, dx, dy, ln, wd, C["greenDk"], op))
    # and one from the top-right
    for dx, dy, ln, wd, op in ((-0.95, 0.5, 190, 14, 0.92), (-0.62, 0.95, 160, 12, 0.9),
                               (-0.3, 0.85, 140, 11, 0.86)):
        g.append(leaf(1294, -20, dx, dy, ln, wd, C["greenDk"], op))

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

    # a bracket sign hanging into frame on the right, in silhouette
    g.append(f'<path d="M1240 120 l60 0" stroke="{C["ink"]}" stroke-width="4" opacity="0.8"/>')
    g.append(f'<path d="M1252 122 l36 0 l0 54 l-36 0 Z" fill="{C["ink"]}" opacity="0.55"/>')
    g.append(f'<path d="M1252 122 l36 0 l0 54 l-36 0 Z" fill="none" stroke="{C["ink"]}" stroke-width="2" opacity="0.7"/>')
    g.append('</svg>')
    return "\\n".join(g)


'''
s = s[:start] + new_overhead + s[end:]

# ---------- C. ground: warmer, with reflected shop light and a drain
s = s.replace('''    g.append(f'<rect x="0" y="0" width="{W}" height="{h}" fill="{C["asphalt"]}"/>')''',
'''    g.append(f'<rect x="0" y="0" width="{W}" height="{h}" fill="{C["asphalt"]}"/>')
    # warm light spilling out of the shop row, strongest right under it
    for i in range(14):
        g.append(f'<ellipse cx="{i*96+30}" cy="10" rx="86" ry="12" fill="{C["glassLit"]}" opacity="0.12"/>')
    g.append(f'<rect x="0" y="0" width="{W}" height="14" fill="{C["goldHi"]}" opacity="0.07"/>')''')

# ---------- D. street: fewer shutters, warmer interior, stronger pavement shadow
s2 = open('tools/art_shops.py', encoding='utf-8').read()
s2 = s2.replace("shut = random.random() < 0.16", "shut = random.random() < 0.09")
s2 = s2.replace('''def _interior(x, w, oy, ob, glow=0.42):
    """The dark inside of the shop with a warm light and a back shelf."""
    out = [f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{ob-oy:.1f}" fill="{C["deep"]}"/>',
           f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{ob-oy:.1f}" fill="{C["glassLit"]}" opacity="{glow*0.32:.2f}"/>',''',
'''def _interior(x, w, oy, ob, glow=0.42):
    """The inside of the shop: warm light, a lit back shelf, a dark floor."""
    out = [f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{ob-oy:.1f}" fill="{C["deep"]}"/>',
           f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{ob-oy:.1f}" fill="{C["glassLit"]}" opacity="{glow*0.55:.2f}"/>',
           f'<rect x="{x:.1f}" y="{oy:.1f}" width="{w:.1f}" height="{(ob-oy)*0.42:.1f}" fill="{C["glassLit2"]}" opacity="{glow*0.30:.2f}"/>',
           f'<rect x="{x:.1f}" y="{ob-(ob-oy)*0.26:.1f}" width="{w:.1f}" height="{(ob-oy)*0.26:.1f}" fill="#000000" opacity="0.22"/>',''')
open('tools/art_shops.py', 'w', encoding='utf-8').write(s2)

open(p, 'w', encoding='utf-8').write(s)
print("patched scenery", len(s))
