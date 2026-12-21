# -*- coding: utf-8 -*-
# ---- round 4: colour discipline, wall texture, wider shops, lower near kerb

p = 'tools/art_shops.py'
t = open(p, encoding='utf-8').read()

# 1. the walls stop being a patchwork: warm plasters, sand, concrete, muted brick
t = t.replace('''    tone = tone or pick([C["plaster"], C["plaster2"], C["plaster3"], C["brick"], C["brick2"],
                         C["tile"], C["concrete"], "#d8b45c", "#c87a5a", "#7fa89c", "#b9755a"])''',
              '''    tone = tone or pick([C["plaster"], C["plaster2"], C["plaster3"], C["plaster2"],
                         C["sand"], C["concrete"], C["brick"], C["brick2"], C["plaster3"],
                         "#cfae7c", "#d9c3a0"])''')

# 2. a wall reads as a wall: string course, plinth, damp stains, sun on the left
t = t.replace('''    # grime at the base
    out.append(f'<rect x="{x:.1f}" y="{SHOP_B-9}" width="{w:.1f}" height="9" fill="{C["deep"]}" opacity="0.13"/>')
    return "".join(out), tone''',
              '''    # a string course, a plinth, damp stains and sun from the left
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
    return "".join(out), tone''')
open(p, 'w', encoding='utf-8').write(t)

p = 'tools/build_scenery.py'
t = open(p, encoding='utf-8').read()

# 3. fewer shops on stage one, so each one can breathe
start = t.index('EMBABA_UNITS = [')
end = t.index(']', t.index('("workshop"')) + 2
t = t[:start] + '''EMBABA_UNITS = [
    ("kiosk",   "كشك عم شكشك",        116),
    ("wall",    "",                   94),
    ("press",   "شعبولا المكوجي",     124),
    ("door",    "",                   56),
    ("ahwa",    "قهوة النجوم",        138),
    ("shutter", "",                   84),
    ("stairs",  "",                   68),
    ("grocery", "بقالة الحاج سيد",     124),
    ("alley",   "",                   60),
    ("koshary", "كشري أبو طارق",      120),
    ("wall",    "",                   86),
    ("pharmacy", "صيدلية الشفا",       116),
    ("door",    "",                   54),
    ("barber",  "حلاق كتكوت",         106),
    ("shutter", "",                   76),
    ("bakery",  "مخبز الحاجة زينب",   128),
]''' + t[end:]

# 4. the near kerb is a thin shadow band, so the asphalt reads as the road
t = t.replace('''    """Band 656..720: the near kerb, in shadow, with a lit edge."""
    h, top = 64, 656''', '''    """Band 686..720: the near kerb, in shadow, with a lit edge."""
    h, top = 34, 686''')
t = t.replace('''    d = "M0 64 L0 30 "''', '''    d = "M0 34 L0 12 "''')
t = t.replace('''        ny = rnd(20, 34)''', '''        ny = rnd(6, 16)''')
t = t.replace('''        d += f"Q{(x+nx)/2:.0f} {ny-8:.0f} {nx:.0f} {ny:.0f} "''',
              '''        d += f"Q{(x+nx)/2:.0f} {max(0,ny-6):.0f} {nx:.0f} {ny:.0f} "''')
t = t.replace('''    d += f"L{W} 64 Z"''', '''    d += f"L{W} 34 Z"''')
t = t.replace('''        px, py = rnd(0, W), rnd(30, 62)''', '''        px, py = rnd(0, W), rnd(12, 32)''')
t = t.replace('''        g.append(f'<ellipse cx="{cx}" cy="40" rx="16" ry="12" fill="{C["deep"]}"/>')
        g.append(f'<ellipse cx="{cx+4}" cy="30" rx="9" ry="7" fill="#241a12" opacity="0.9"/>')''',
              '''        g.append(f'<ellipse cx="{cx}" cy="22" rx="16" ry="10" fill="{C["deep"]}"/>')
        g.append(f'<ellipse cx="{cx+4}" cy="14" rx="9" ry="6" fill="#241a12" opacity="0.9"/>')''')
t = t.replace('("foreground", foreground, 656)', '("foreground", foreground, 686)')

# 5. a warm dust wash over the whole street row, so the shops sit in the same air
t = t.replace('''    # everything standing on the pavement, baked in front of the shops
    g.append(props(SHOP_B + 40))''',
              '''    # warm dust and the shadow of the buildings behind, over the whole row
    g.append(f'<defs><linearGradient id="streetdust" x1="0" y1="0" x2="0" y2="1">'
             f'<stop offset="0" stop-color="#2a1a10" stop-opacity="0.16"/>'
             f'<stop offset="0.30" stop-color="#2a1a10" stop-opacity="0"/>'
             f'<stop offset="1" stop-color="#ffcf8f" stop-opacity="0.07"/></linearGradient></defs>')
    g.append(f'<rect x="0" y="0" width="{W}" height="{SHOP_B}" fill="url(#streetdust)"/>')
    g.append(f'<rect x="0" y="0" width="{W}" height="{SHOP_B}" fill="{C["sand"]}" opacity="0.05"/>')

    # everything standing on the pavement, baked in front of the shops
    g.append(props(SHOP_B + 40))''')
open(p, 'w', encoding='utf-8').write(t)
print("round 4 patched")
