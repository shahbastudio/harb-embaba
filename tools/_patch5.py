q = 'tools/art_shops.py'
t = open(q, encoding='utf-8').read()

# painted shop walls, more saturated than plain plaster
t = t.replace('''    tone = tone or pick([C["plaster"], C["plaster2"], C["plaster3"], C["brick"], C["brick2"], C["tile"], C["concrete"]])''',
'''    tone = tone or pick([C["plaster"], C["plaster2"], C["plaster3"], C["brick"], C["brick2"],
                         C["tile"], C["concrete"], "#d8b45c", "#c87a5a", "#7fa89c", "#b9755a"])''')

# vary the opening: some shops are inset behind their own side walls
t = t.replace('''    if shut:''',
'''    inset = rnd(0, 9) if random.random() < 0.5 else 0
    if inset:
        out.append(f'<rect x="{x:.1f}" y="{oy:.1f}" width="{inset:.1f}" height="{ob-oy:.1f}" fill="{C["plaster2"]}"/>')
        out.append(f'<rect x="{x+w-inset:.1f}" y="{oy:.1f}" width="{inset:.1f}" height="{ob-oy:.1f}" fill="{C["plaster2"]}"/>')
        out.append(f'<rect x="{x:.1f}" y="{oy:.1f}" width="{inset:.1f}" height="{ob-oy:.1f}" fill="#000" opacity="0.12"/>')
    if shut:''')

# awnings of different widths, some covering only part of the shop
t = t.replace('''    if awn and not shut and random.random() < 0.82:
        out.append(awning(x + 1, oy + 1, w - 2, pick(AWN), pick(AWN), rnd(7, 12), random.random() < 0.6))''',
'''    if awn and not shut and random.random() < 0.84:
        aw_frac = pick([1.0, 1.0, 0.72, 0.6])
        aw_w = (w - 2) * aw_frac
        aw_x = x + 1 + (w - 2 - aw_w) * (0 if random.random() < 0.6 else 1)
        out.append(awning(aw_x, oy + 1, aw_w, pick(AWN), pick(AWN), rnd(7, 13), random.random() < 0.6))''')

open(q, 'w', encoding='utf-8').write(t)
print("ok")
