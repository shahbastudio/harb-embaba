import re
p = 'tools/build_scenery.py'
s = open(p, encoding='utf-8').read()

# ---------- 1. clouds: one flat silhouette per cloud instead of bubbles
start = s.index("    # lit cumulus: clusters with a bright top and a warm shaded base")
end = s.index("    # birds")
new_clouds = '''    # cumulus drawn as one silhouette (flat fill, warm underside) so it reads
    # as a cloud and not as a pile of bubbles
    def cloud(cx, cy, s):
        body = "#ffeccb"
        o = ['<g>']
        for dx, dy, r in ((-0.92, 0.0, 0.44), (-0.36, -0.24, 0.62), (0.28, -0.32, 0.56),
                          (0.86, -0.02, 0.42), (0.10, 0.04, 0.70)):
            o.append(f'<circle cx="{cx+dx*s:.0f}" cy="{cy+dy*s:.0f}" r="{r*s:.0f}" fill="{body}" opacity="0.94"/>')
        o.append(f'<rect x="{cx-0.95*s:.0f}" y="{cy-0.06*s:.0f}" width="{1.9*s:.0f}" height="{0.46*s:.0f}" '
                 f'rx="{0.23*s:.0f}" fill="{body}" opacity="0.94"/>')
        o.append(f'<ellipse cx="{cx+0.05*s:.0f}" cy="{cy+0.38*s:.0f}" rx="{0.92*s:.0f}" ry="{0.14*s:.0f}" '
                 f'fill="#dcae8b" opacity="0.6"/>')
        o.append(f'<ellipse cx="{cx-0.3*s:.0f}" cy="{cy-0.5*s:.0f}" rx="{0.4*s:.0f}" ry="{0.2*s:.0f}" '
                 f'fill="#fffaf0" opacity="0.75"/>')
        o.append('</g>')
        return "".join(o)

    clouds = [(170, 92, 62), (500, 58, 74), (820, 112, 56), (1090, 66, 68),
              (620, 158, 40), (250, 168, 44), (980, 170, 36), (40, 40, 46), (1230, 148, 40)]
    for cx, cy, s2 in clouds:
        g.append(cloud(cx, cy, s2))
'''
s = s[:start] + new_clouds + s[end:]

# ---------- 2. far: real embankment instead of a flat tan band
old_emb = s[s.index("    # ---- the corniche wall + palms that close the vista"):s.index("    # atmospheric haze over the whole band")]
new_emb = '''    # ---- the corniche: railing, palms, a kiosk and cars on the promenade, then
    # the shaded face of the embankment wall falling toward the street
    g.append(f'<rect x="0" y="200" width="{w}" height="26" fill="{C["kerb"]}"/>')
    g.append(f'<rect x="0" y="200" width="{w}" height="3" fill="#ffffff" opacity="0.3"/>')
    for i in range(0, w, 12):
        g.append(f'<rect x="{i}" y="186" width="1.4" height="15" fill="{C["metal"]}" opacity="0.75"/>')
    g.append(f'<rect x="0" y="184" width="{w}" height="2.4" fill="{C["metal"]}" opacity="0.85"/>')
    g.append(f'<rect x="0" y="224" width="{w}" height="96" fill="{C["plaster2"]}"/>')
    g.append(f'<rect x="0" y="224" width="{w}" height="4" fill="#000" opacity="0.22"/>')
    for i in range(0, w, 46):
        g.append(f'<rect x="{i}" y="224" width="1" height="96" fill="#000" opacity="0.07"/>')
    for i in range(6):
        y = 238 + i * 14
        g.append(f'<rect x="0" y="{y}" width="{w}" height="0.8" fill="#000" opacity="0.05"/>')
    for px in (36, 300, 470, 800, 1124):
        g.append(A.palm(px, 200, 1.35))
    for lx in (170, 640, 1010):
        g.append(A.lamp(lx, 202, 58))
    g.append(f'<g><rect x="890" y="176" width="44" height="26" fill="{C["teal"]}"/>'
             f'<rect x="890" y="176" width="44" height="3" fill="#ffffff" opacity="0.3"/>'
             f'<rect x="896" y="182" width="32" height="12" fill="{C["glassLit"]}" opacity="0.55"/>'
             f'<rect x="906" y="168" width="12" height="8" fill="{C["metal"]}"/></g>')

    def car(cx, cy, col):
        return (f'<g><path d="M{cx} {cy} l3 -7 q2 -4 8 -4 l14 0 q6 0 8 4 l3 7 Z" fill="{col}"/>'
                f'<rect x="{cx+5}" y="{cy-8}" width="10" height="4" fill="{C["waterHi"]}" opacity="0.5"/>'
                f'<circle cx="{cx+6}" cy="{cy}" r="3.4" fill="{C["ink"]}"/>'
                f'<circle cx="{cx+24}" cy="{cy}" r="3.4" fill="{C["ink"]}"/></g>')
    g.append(car(690, 200, C["blue"]))
    g.append(car(724, 200, C["cream"]))
    g.append(f'<rect x="180" y="240" width="6" height="80" fill="{C["metal"]}" opacity="0.7"/>')
    g.append(f'<rect x="150" y="246" width="90" height="1.4" fill="{C["metal"]}" opacity="0.5"/>')
    for gx in (420, 760, 1080):
        g.append(f'<path d="M{gx} 268 q10 -12 20 0 q10 12 20 0" stroke="{C["red"]}" stroke-width="2" '
                 f'fill="none" opacity="0.35"/>')
'''
s = s.replace(old_emb, new_emb)

# ---------- 3. blocks: low buildings between the tall ones
s = s.replace("        hgt = rnd(160, 250) if random.random() < 0.78 else rnd(250, 290)",
              "        hgt = (rnd(150, 240) if random.random() < 0.62\n"
              "               else (rnd(250, 292) if random.random() < 0.6 else rnd(66, 104)))")

open(p, 'w', encoding='utf-8').write(s)
print("patched", len(s))
