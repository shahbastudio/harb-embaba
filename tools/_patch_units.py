q = 'tools/art_shops.py'
t = open(q, encoding='utf-8').read()

extra = '''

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
'''

t = t.replace('''def shop_row(items, top=0.0):''', extra + '''

def shop_row(items, top=0.0):''')
open(q, 'w', encoding='utf-8').write(t)
print('ok')
