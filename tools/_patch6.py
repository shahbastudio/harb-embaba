q = 'tools/art_shops.py'
t = open(q, encoding='utf-8').read()

t = t.replace('''def _shelf_goods(x, y, w, n=6, cols=None):
    cols = cols or [C["red"], C["blue"], C["gold"], C["green"], C["cream"], C["purple"]]
    out = []
    for i in range(n):
        cx = x + (i + 0.5) * w / n
        c = pick(cols)
        hh = rnd(2.6, 5)
        out.append(f'<rect x="{cx-1.5:.1f}" y="{y-hh:.1f}" width="3" height="{hh:.1f}" fill="{c}" opacity="0.9"/>')
    return "".join(out)''',
'''def _shelf_goods(x, y, w, n=6, cols=None):
    cols = cols or [C["red"], C["blue"], C["gold"], C["green"], C["cream"], C["purple"]]
    out = []
    for i in range(n):
        cx = x + (i + 0.5) * w / n
        c = pick(cols)
        bw = min(5.6, w / n - 1.2)
        hh = rnd(4.5, 8)
        out.append(f'<rect x="{cx-bw/2:.1f}" y="{y-hh:.1f}" width="{bw:.1f}" height="{hh:.1f}" fill="{c}"/>')
        out.append(f'<rect x="{cx-bw/2:.1f}" y="{y-hh:.1f}" width="{bw:.1f}" height="1.1" fill="#ffffff" opacity="0.35"/>')
    return "".join(out)''')

t = t.replace('''           f'<rect x="{x+w*0.1:.1f}" y="{oy+8:.1f}" width="{w*0.8:.1f}" height="1.4" fill="{C["woodDk"]}" opacity="0.8"/>',
           f'<rect x="{x+w*0.1:.1f}" y="{oy+(ob-oy)*0.62:.1f}" width="{w*0.8:.1f}" height="1.4" fill="{C["woodDk"]}" opacity="0.8"/>']''',
'''           f'<rect x="{x+w*0.1:.1f}" y="{oy+8:.1f}" width="{w*0.8:.1f}" height="1.8" fill="{C["woodDk"]}"/>',
           f'<rect x="{x+w*0.1:.1f}" y="{oy+(ob-oy)*0.62:.1f}" width="{w*0.8:.1f}" height="1.8" fill="{C["woodDk"]}"/>',
           f'<rect x="{x:.1f}" y="{ob-4:.1f}" width="{w:.1f}" height="4" fill="#000000" opacity="0.3"/>']''')

open(q, 'w', encoding='utf-8').write(t)

p = 'tools/build_scenery.py'
s = open(p, encoding='utf-8').read()
# paving stones on the pavement instead of a flat cream strip
s = s.replace('''    # shadow the shop row throws onto its own pavement''',
'''    # paving stones
    for row in range(3):
        yy = SHOP_B + 4 + row * 13
        for i in range(0, W, 22):
            off = 11 if row % 2 else 0
            g.append(f'<rect x="{i+off}" y="{yy}" width="20" height="11.4" fill="{pick([C["kerb"], C["plaster2"], C["sand"]])}" '
                     f'opacity="{rnd(0.16,0.34):.2f}"/>')
    # shadow the shop row throws onto its own pavement''')
open(p, 'w', encoding='utf-8').write(s)
print('ok')
