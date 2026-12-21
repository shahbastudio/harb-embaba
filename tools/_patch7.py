q = 'tools/art_shops.py'
t = open(q, encoding='utf-8').read()

# generic stocking + a shopkeeper, so no shop is an empty brown box
t = t.replace('''KINDS = {''',
'''def _stock(x, w, oy, ob, seed=0):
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


KINDS = {''')

t = t.replace('''    else:
        out.append(KINDS[kind](x, w, oy, ob))''',
'''    else:
        out.append(KINDS[kind](x, w, oy, ob))
        if kind not in ("ahwa", "workshop", "koshary", "bakery", "grill", "foul"):
            out.append(_stock(x, w, oy, ob, seed + 5))
        if random.random() < 0.4:
            out.append(_person(x + w * rnd(0.25, 0.7), ob - 2, C["ink"], rnd(20, 27)))''')

open(q, 'w', encoding='utf-8').write(t)
print('ok')
