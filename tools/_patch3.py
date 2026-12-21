p = 'tools/build_scenery.py'
s = open(p, encoding='utf-8').read()

# A. clouds: solid body so the union reads as one shape
s = s.replace('r="{r*s:.0f}" fill="{body}" opacity="0.94"', 'r="{r*s:.0f}" fill="{body}"')
s = s.replace('fill="{body}" opacity="0.94"/>\'', 'fill="{body}"/>\'')

# B. shorter wall, taller low houses standing in front of it
s = s.replace('''    g.append(f'<rect x="0" y="224" width="{w}" height="96" fill="{C["plaster2"]}"/>')
    g.append(f'<rect x="0" y="224" width="{w}" height="4" fill="#000" opacity="0.22"/>')
    for i in range(0, w, 46):
        g.append(f'<rect x="{i}" y="224" width="1" height="96" fill="#000" opacity="0.07"/>')
    for i in range(6):
        y = 238 + i * 14
        g.append(f'<rect x="0" y="{y}" width="{w}" height="0.8" fill="#000" opacity="0.05"/>')''',
'''    g.append(f'<rect x="0" y="224" width="{w}" height="34" fill="{C["plaster2"]}"/>')
    g.append(f'<rect x="0" y="224" width="{w}" height="4" fill="#000" opacity="0.22"/>')
    for i in range(0, w, 46):
        g.append(f'<rect x="{i}" y="224" width="1" height="34" fill="#000" opacity="0.07"/>')''')

s = s.replace("        bh = rnd(26, 44)", "        bh = rnd(48, 74)")
s = s.replace("        base_y = 300", "        base_y = 302")

# C. buildings: cornices, varied windows, rooftop billboards, drainpipes
s = s.replace('''    # wall painting on the ground floor (a hand-painted advert, very Cairo)''',
'''    # a cornice band under the parapet and between some floors
    for f in range(1, floors):
        if random.random() < 0.4:
            fy = y + 6 + f * fh
            out.append(f'<rect x="{x-1:.1f}" y="{fy:.1f}" width="{w+2:.1f}" height="1.6" fill="#ffffff" opacity="0.22"/>')
            out.append(f'<rect x="{x-1:.1f}" y="{fy+1.6:.1f}" width="{w+2:.1f}" height="1" fill="#000" opacity="0.12"/>')
    # drainpipe down one side
    if random.random() < 0.5:
        px = x + (w - 3 if random.random() < 0.5 else 1)
        out.append(f'<rect x="{px:.1f}" y="{y:.1f}" width="2" height="{hgt:.1f}" fill="{C["metal"]}" opacity="0.45"/>')
    # wall painting on the ground floor (a hand-painted advert, very Cairo)''')

s = s.replace('''    # roof clutter''',
'''    # a rooftop billboard, hand painted on plywood
    if not back and random.random() < 0.35:
        bw2 = min(w - 8, rnd(40, 78))
        bx2 = x + rnd(4, max(5, w - bw2 - 4))
        bh2 = rnd(18, 30)
        bc = pick([C["red"], C["teal"], C["blue"], C["gold"], C["purple"]])
        out.append(f'<rect x="{bx2:.1f}" y="{y-bh2-6:.1f}" width="{bw2:.1f}" height="{bh2:.1f}" fill="{bc}"/>')
        out.append(f'<rect x="{bx2:.1f}" y="{y-bh2-6:.1f}" width="{bw2:.1f}" height="2.2" fill="#ffffff" opacity="0.28"/>')
        out.append(f'<rect x="{bx2+4:.1f}" y="{y-bh2+2:.1f}" width="{bw2-8:.1f}" height="2" fill="{C["cream"]}" opacity="0.55"/>')
        out.append(f'<rect x="{bx2+8:.1f}" y="{y-bh2+8:.1f}" width="{bw2*0.5:.1f}" height="2" fill="{C["goldHi"]}" opacity="0.5"/>')
        out.append(f'<rect x="{bx2+2:.1f}" y="{y-6:.1f}" width="1.6" height="6" fill="{C["iron"]}"/>')
        out.append(f'<rect x="{bx2+bw2-4:.1f}" y="{y-6:.1f}" width="1.6" height="6" fill="{C["iron"]}"/>')
    # roof clutter''')

# D. pavement: shadow under the shops + a damp patch
s = s.replace('''    random.seed(91)
    for i in range(70):''',
'''    # shadow the shop row throws onto its own pavement
    g.append(f'<rect x="0" y="{SHOP_B}" width="{W}" height="9" fill="{C["deep"]}" opacity="0.22"/>')
    g.append(f'<rect x="0" y="{SHOP_B+9}" width="{W}" height="7" fill="{C["deep"]}" opacity="0.09"/>')
    random.seed(91)
    for i in range(70):''')

open(p, 'w', encoding='utf-8').write(s)
print("ok", len(s))
