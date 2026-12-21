p = 'tools/build_scenery.py'
s = open(p, encoding='utf-8').read()

# turn the clutter layer into a body function so the props can be baked into
# the shop row (one layer that is guaranteed to draw in front of the shops)
s = s.replace('''def clutter():
    """Band 545..640: everything standing on the pavement, in front of the shops.
    Bigger than furniture in the shop row, so it reads as a second depth plane."""
    h = 95
    base = 57          # pavement contact line inside this layer
    g = [head(W, h)]
    random.seed(61)''',
'''def props(base):
    """Everything standing on the pavement, drawn at the given contact line."""
    g = []
    random.seed(61)''')

s = s.replace('''    g.append(A.cat(428, base, C["sand"]))
    g.append(A.cat(1016, base - 1, "#b8a58c"))

    g.append('</svg>')
    return "\\n".join(g)''',
'''    g.append(A.cat(428, base, C["sand"]))
    g.append(A.cat(1016, base - 1, "#b8a58c"))
    return "".join(g)


def clutter():
    """Band 545..640: the props on their own, for stages that want a separate
    parallax plane."""
    h = 95
    g = [head(W, h)]
    g.append(props(57))
    g.append('</svg>')
    return "\\n".join(g)''')

# bake the props into the shop row, in front of the shopfronts
s = s.replace('''    # street lamps on the pavement (they read as depth cues against the shops)''',
'''    # everything standing on the pavement, baked in front of the shops
    g.append(props(SHOP_B + 40))

    # street lamps on the pavement (they read as depth cues against the shops)''')

s = s.replace('''    ("street", street, 430),
    ("clutter", clutter, 545),''',
'''    ("street", street, 430),''')

open(p, 'w', encoding='utf-8').write(s)

g = open('src/scenes/game.js', encoding='utf-8').read()
g = g.replace("""    this.clutter = this.add.tileSprite(0, 545, GAME_W, 95, this.layerKey('clutter')).setOrigin(0).setDepth(4);
""", "")
g = g.replace("    [this.far, this.blocks, this.street, this.clutter, this.ground, this.fg, this.over].forEach(l => {",
              "    [this.far, this.blocks, this.street, this.ground, this.fg, this.over].forEach(l => {")
g = g.replace("    this.clutter.tilePositionX += (spd * 0.88) * dt;\n", "")
g = g.replace("['sky', 'far', 'blocks', 'street', 'clutter', 'ground', 'foreground', 'overhead'].forEach(k => {",
              "['sky', 'far', 'blocks', 'street', 'ground', 'foreground', 'overhead'].forEach(k => {")
g = g.replace("    this.far.setTint(0xd9d2c2);", "    this.far.setTint(0xe6dcc8);")
open('src/scenes/game.js', 'w', encoding='utf-8').write(g)

b = open('src/scenes/boot.js', encoding='utf-8').read()
b = b.replace("['sky', 'far', 'blocks', 'street', 'clutter', 'ground', 'foreground', 'overhead'].forEach(k =>",
              "['sky', 'far', 'blocks', 'street', 'ground', 'foreground', 'overhead'].forEach(k =>")
open('src/scenes/boot.js', 'w', encoding='utf-8').write(b)

h = open('src/scenes/hud.js', encoding='utf-8').read()
h = h.replace("this.scorePanel = UI.panel(this, sx, sy, sw, sh, { fillAlpha: 0.88, strokeAlpha: 0.5 });",
              "this.scorePanel = UI.panel(this, sx, sy, sw, sh, { fillAlpha: 0.95, strokeAlpha: 0.55 });")
h = h.replace("this.armorPanel = UI.panel(this, ax, ay, aw, sh, { fillAlpha: 0.88, strokeAlpha: 0.5 });",
              "this.armorPanel = UI.panel(this, ax, ay, aw, sh, { fillAlpha: 0.95, strokeAlpha: 0.55 });")
open('src/scenes/hud.js', 'w', encoding='utf-8').write(h)
print('ok')
