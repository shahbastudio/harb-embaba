p = 'tools/build_scenery.py'
s = open(p, encoding='utf-8').read()

# B. foreground: a near kerb with an edge highlight, not a black hill
old_fg = s[s.index("def foreground():"):s.index("# ------------------------------------------------------------------ overhead")]
new_fg = '''def foreground():
    """Band 656..720: the near kerb, in shadow, with a lit edge."""
    h, top = 64, 656
    g = [head(W, h)]
    random.seed(55)
    d = "M0 64 L0 30 "
    x = 0
    while x < W:
        nx = x + rnd(70, 120)
        ny = rnd(20, 34)
        d += f"Q{(x+nx)/2:.0f} {ny-8:.0f} {nx:.0f} {ny:.0f} "
        x = nx
    d += f"L{W} 64 Z"
    g.append(f'<path d="{d}" fill="{C["deep"]}"/>')
    g.append(f'<path d="{d}" fill="none" stroke="{C["kerb"]}" stroke-width="1.6" opacity="0.45"/>')
    for i in range(40):
        px, py = rnd(0, W), rnd(30, 62)
        g.append(f'<path d="M{px:.0f} {py:.0f} q{rnd(-5,5):.0f} -6 {rnd(-9,9):.0f} -11" '
                 f'stroke="{C["deep"]}" stroke-width="1.2" fill="none" opacity="0.85"/>')
    for cx in (180, 560, 980, 1240):
        g.append(f'<ellipse cx="{cx}" cy="40" rx="16" ry="12" fill="{C["deep"]}"/>')
        g.append(f'<ellipse cx="{cx+4}" cy="30" rx="9" ry="7" fill="#241a12" opacity="0.9"/>')
    g.append('</svg>')
    return "\\n".join(g)


'''
s = s.replace(old_fg, new_fg)

# C. pavement: damp patches, dropped paper
s = s.replace('''    g.append(f'<rect x="0" y="{h-5}" width="{W}" height="5" fill="{C["asphalt"]}"/>')''',
'''    for i in range(9):
        px = rnd(0, W)
        g.append(f'<ellipse cx="{px:.0f}" cy="{SHOP_B+rnd(10,32):.0f}" rx="{rnd(14,40):.0f}" ry="{rnd(2,5):.1f}" '
                 f'fill="{C["asphaltHi"]}" opacity="0.16"/>')
    for i in range(14):
        px, py = rnd(0, W), rnd(SHOP_B + 6, h - 8)
        g.append(f'<rect x="{px:.0f}" y="{py:.0f}" width="{rnd(3,7):.0f}" height="{rnd(2,4):.0f}" '
                 f'fill="{C["cream"]}" opacity="0.5" transform="rotate({rnd(-25,25):.0f} {px:.0f} {py:.0f})"/>')
    g.append(f'<rect x="0" y="{h-5}" width="{W}" height="5" fill="{C["asphalt"]}"/>')''')

# D. blocks: a warm sun wash from the left across the facades
s = s.replace('''    # wires strung between the blocks''',
'''    # the sun washing the left of the street
    g.append(f'<defs><linearGradient id="sunwash" x1="0" y1="0" x2="1" y2="0">'
             f'<stop offset="0" stop-color="#ffd79a" stop-opacity="0.26"/>'
             f'<stop offset="0.42" stop-color="#ffd79a" stop-opacity="0.06"/>'
             f'<stop offset="1" stop-color="#2a1a12" stop-opacity="0.14"/></linearGradient></defs>')
    g.append(f'<rect x="0" y="0" width="{W}" height="{h}" fill="url(#sunwash)"/>')
    # wires strung between the blocks''')

open(p, 'w', encoding='utf-8').write(s)

# ---------------------------------------------------------------- shops
q = 'tools/art_shops.py'
t = open(q, encoding='utf-8').read()
old = t[t.index("    # first-floor windows above the shop (the building keeps going up)"):t.index("    oy, ob = 44.0, SHOP_B - 6.0")]
new = '''    # first-floor windows above the shop (the building keeps going up)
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

'''
t = t.replace(old, new)
open(q, 'w', encoding='utf-8').write(t)
print("ok")
