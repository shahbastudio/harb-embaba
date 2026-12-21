# -*- coding: utf-8 -*-
import re

# ---------------------------------------------------------------- art_shops: bigger signs
p = 'tools/art_shops.py'
t = open(p, encoding='utf-8').read()
t = t.replace("    sh = rnd(11, 17)\n", "    sh = rnd(16, 23)\n")
t = t.replace('min(12, 6 + w / 20)', 'min(18, 9 + w / 9)')
t = t.replace('min(11, 5.5 + w / 22)', 'min(17, 8 + w / 10)')
t = t.replace('min(14, 7 + w / 18)', 'min(20, 11 + w / 8)')
t = t.replace("blade_sign(x + w - 9, oy - 10, 8, name[:5], bg, fg, 7.4, 30)",
              "blade_sign(x + w - 9, oy - 14, 10, name[:6], bg, fg, 9.5, 38)")
open(p, 'w', encoding='utf-8').write(t)

# ---------------------------------------------------------------- build_scenery
p = 'tools/build_scenery.py'
t = open(p, encoding='utf-8').read()

units = '''EMBABA_UNITS = [
    ("kiosk",   "كشك عم شكشك",        104),
    ("wall",    "",                    86),
    ("press",   "شعبولا المكوجي",     112),
    ("door",    "",                    54),
    ("ahwa",    "قهوة النجوم",        124),
    ("shutter", "",                    78),
    ("stairs",  "",                    64),
    ("grocery", "بقالة الحاج سيد",     110),
    ("alley",   "",                    56),
    ("koshary", "كشري أبو طارق",      108),
    ("wall",    "",                    80),
    ("pharmacy", "صيدلية الشفا",       104),
    ("door",    "",                    50),
    ("barber",  "حلاق كتكوت",          96),
    ("shutter", "",                    70),
    ("bakery",  "مخبز الحاجة زينب",   114),
    ("wall",    "",                    74),
    ("grill",   "مشويات البرنس",       102),
    ("stairs",  "",                    60),
    ("workshop", "ورشة توك توك عبده",  108),
]

GAPS = ["wall", "door", "shutter", "stairs", "alley"]


def spaced(items):
    """Take a list of shopfronts and space them out the way a real street is:
    a shop, then a wall or a doorway or a shuttered unit or a stairwell, not a
    continuous ribbon of shopfronts."""
    out = []
    for i, it in enumerate(items):
        out.append(it)
        gap = GAPS[i % len(GAPS)]
        w = {"wall": 84, "door": 52, "shutter": 74, "stairs": 62, "alley": 58}[gap]
        out.append((gap, "", w + (i * 7) % 22))
    return out
'''

t = t.replace("EMBABA_SHOPS = [", units + "\n\nEMBABA_SHOPS = [", 1)

old_street_head = '''def street(shops=None):
    """Band 430..610: the shop row plus its pavement."""
    h = 180
    g = [head(W, h)]
    row, total = shop_row(shops or EMBABA_SHOPS)
    g.append(row)'''
new_street_head = '''def street(shops=None, units=None):
    """Band 430..610: the shop row plus its pavement."""
    h = 180
    g = [head(W, h)]
    if units is None:
        units = spaced(shops or EMBABA_UNITS)
    row, total = A_S.row(units)
    g.append(row)'''
assert old_street_head in t
t = t.replace(old_street_head, new_street_head)

# kerb face at the front of the pavement, and a shadow onto the road
old_kerb = '''    g.append(f'<rect x="0" y="{h-5}" width="{W}" height="5" fill="{C["asphalt"]}"/>')
    g.append(f'<rect x="0" y="{h-5}" width="{W}" height="1.4" fill="#000" opacity="0.3"/>')'''
new_kerb = '''    # the kerb: a lit top edge, a vertical face, then the shadow it drops on
    # the asphalt. The tank drives on the asphalt below this line.
    g.append(f'<rect x="0" y="{h-9}" width="{W}" height="9" fill="{C["kerb"]}"/>')
    g.append(f'<rect x="0" y="{h-9}" width="{W}" height="2" fill="#ffffff" opacity="0.42"/>')
    g.append(f'<rect x="0" y="{h-4}" width="{W}" height="4" fill="#000" opacity="0.16"/>')
    for i in range(0, W, 84):
        g.append(f'<rect x="{i}" y="{h-9}" width="1.4" height="9" fill="#000" opacity="0.14"/>')
    g.append(f'<rect x="0" y="{h-1}" width="{W}" height="1" fill="#000" opacity="0.34"/>')'''
assert old_kerb in t
t = t.replace(old_kerb, new_kerb)

# lower skyline
t = t.replace("        hgt = rnd(120, 200)", "        hgt = rnd(84, 138)")
t = t.replace("""        hgt = (rnd(150, 240) if random.random() < 0.62
               else (rnd(250, 292) if random.random() < 0.6 else rnd(66, 104)))""",
              """        hgt = (rnd(112, 176) if random.random() < 0.6
               else (rnd(184, 208) if random.random() < 0.35 else rnd(58, 92)))""")
# a touch more sun and dust on the blocks
t = t.replace('stop-color="#ffd79a" stop-opacity="0.26"', 'stop-color="#ffd79a" stop-opacity="0.34"')
open(p, 'w', encoding='utf-8').write(t)
print("scenery patched")

# ---------------------------------------------------------------- core.js
p = 'src/core.js'
t = open(p, encoding='utf-8').read()
t = t.replace("const GROUND_Y = 604;          // top surface of the ground strip",
              "const GROUND_Y = 604;          // the kerb line: top of the asphalt strip\nconst DRIVE_Y = GROUND_Y + 46; // where the tank's tracks meet the asphalt")
open(p, 'w', encoding='utf-8').write(t)

# ---------------------------------------------------------------- game.js
p = 'src/scenes/game.js'
t = open(p, encoding='utf-8').read()
t = t.replace("GROUND_Y", "DRIVE_Y")
open(p, 'w', encoding='utf-8').write(t)
print("game patched")
