p = 'tools/build_vehicles.py'
s = open(p, encoding='utf-8').read()

# a wider palette for the aircraft: bare metal, red markings
s = s.replace('''    "white": "#efe6d2",
}''',
'''    "white": "#efe6d2",
    # bare metal, for the MiG and the bomber
    "m1": "#e7ebec", "m2": "#c3ccd0", "m3": "#98a4aa", "m4": "#6d7a80",
    "redMark": "#c0392b", "redMarkDk": "#8e2a20",
    "glass2": "#7fa8b8", "glass2Dk": "#3f6474",
}''')

start = s.index("def heli():")
end = s.index("def rotor():")
new_heli = '''def heli():
    """Attack helicopter, three-quarter side view facing right, 120 x 50.

    Keeps the 2005 copter's identity: stubby gunship, stub wings with a fat
    rocket pod on each side, chin cannon, skids, red star. Redrawn with clean
    line work and two-tone shading so it still reads at 45 px on a phone.
    """
    w, h = 120, 50
    g = [head(w, h)]
    # ---- rotor disc (motion blur) + mast
    g.append(f'<ellipse cx="66" cy="6" rx="56" ry="4.2" fill="{C["dark"]}" opacity="0.22"/>')
    g.append(f'<ellipse cx="66" cy="6" rx="56" ry="1.6" fill="{C["steel"]}" opacity="0.35"/>')
    g.append(f'<rect x="64" y="6" width="3.4" height="11" fill="{C["steelDk"]}"/>')
    g.append(f'<circle cx="65.7" cy="6" r="3.6" fill="{C["steel"]}"/>')
    g.append(f'<circle cx="65.7" cy="6" r="1.5" fill="{C["dark"]}"/>')

    # ---- tail boom + fin + tail rotor
    g.append(f'<path d="M22 27 L58 21 L58 30 L24 33 Z" fill="{C["greenDk"]}"/>')
    g.append(f'<path d="M22 27 L58 21 L58 24 L22 30 Z" fill="{C["greenLt"]}" opacity="0.55"/>')
    g.append(f'<path d="M12 30 L17 11 L23 12 L22 31 Z" fill="{C["green"]}"/>')
    g.append(f'<path d="M12 30 L17 11 L19 11.4 L14 30 Z" fill="{C["greenLt"]}" opacity="0.6"/>')
    g.append(f'<circle cx="17" cy="19" r="8" fill="none" stroke="{C["steelDk"]}" stroke-width="1.6" opacity="0.75"/>')
    g.append(f'<rect x="16.2" y="12" width="1.6" height="14" fill="{C["steel"]}" opacity="0.6"/>')
    # red star on the boom
    g.append(f'<path d="M38 24.5 l1.6 3 l3.4 0.4 l-2.5 2.3 l0.7 3.3 l-3.2 -1.7 l-3.2 1.7 l0.7 -3.3 l-2.5 -2.3 l3.4 -0.4 Z" '
             f'fill="{C["redMark"]}"/>')

    # ---- fuselage
    body = ("M56 18 Q70 12 88 14 L104 20 Q112 23 109 29 L96 37 L66 37 Q56 37 54 30 Z")
    g.append(f'<path d="{body}" fill="{C["green"]}"/>')
    # shading: lit top, shaded belly
    g.append(f'<path d="M56 18 Q70 12 88 14 L104 20 L96 21 L84 20 Q68 20 58 24 Z" fill="{C["greenLt"]}" opacity="0.75"/>')
    g.append(f'<path d="M58 33 L96 33 L96 37 L66 37 Q58 37 58 33 Z" fill="{C["greenDk"]}"/>')
    g.append(f'<path d="{body}" fill="none" stroke="{C["dark"]}" stroke-width="1.4"/>')
    # camo
    g.append(f'<path d="M64 22 q10 -4 16 1 q2 4 -8 5 l-10 -1 Z" fill="{C["ochre"]}" opacity="0.85"/>')
    g.append(f'<path d="M86 27 q9 -2 12 3 q-2 4 -12 2 Z" fill="{C["clay"]}" opacity="0.7"/>')

    # ---- canopy + nose
    g.append(f'<path d="M88 15 Q102 17 108 22 L96 26 L86 25 Z" fill="{C["glass"]}"/>')
    g.append(f'<path d="M89 17 Q100 19 105 22" fill="none" stroke="{C["glassLt"]}" stroke-width="1.6" opacity="0.9"/>')
    g.append(f'<path d="M96 26 L108 22 L109 27 L98 30 Z" fill="{C["dark"]}" opacity="0.35"/>')

    # ---- stub wing + rocket pod + missile rail
    g.append(f'<rect x="66" y="31" width="30" height="4" rx="1.4" fill="{C["greenDk"]}"/>')
    g.append(f'<rect x="72" y="34" width="20" height="9" rx="3.4" fill="{C["dark"]}"/>')
    g.append(f'<rect x="72" y="34" width="20" height="2.2" rx="1" fill="{C["steel"]}" opacity="0.5"/>')
    for k in range(4):
        g.append(f'<circle cx="{75+k*4.6:.1f}" cy="39" r="1.5" fill="{C["redMark"]}" opacity="0.95"/>')
        g.append(f'<circle cx="{75+k*4.6:.1f}" cy="39" r="0.6" fill="{C["darker"]}"/>')
    g.append(f'<rect x="62" y="34" width="8" height="2.6" rx="1.2" fill="{C["steelDk"]}"/>')
    g.append(f'<path d="M62 35.3 l-4 0 l1.6 -1.6 l1.6 0 Z" fill="{C["redMark"]}"/>')

    # ---- chin cannon
    g.append(f'<rect x="94" y="35" width="14" height="4.6" rx="2" fill="{C["steelDk"]}"/>')
    g.append(f'<rect x="106" y="36.2" width="8" height="2" rx="1" fill="{C["darker"]}"/>')

    # ---- skids
    g.append(f'<path d="M64 37 L68 45 M94 37 L90 45 M58 45 L98 45" stroke="{C["steelDk"]}" '
             f'stroke-width="2.6" fill="none" stroke-linecap="round"/>')
    g.append(f'<path d="M64 37 L68 45 M94 37 L90 45" stroke="{C["dark"]}" stroke-width="0.9" fill="none"/>')

    # ---- engine glow + nav light
    g.append(f'<ellipse cx="56" cy="24" rx="5" ry="4" fill="{C["gold"]}" opacity="0.22"/>')
    g.append(f'<circle cx="110" cy="25" r="1.8" fill="{C["redMark"]}" opacity="0.95"/>')
    g.append('</svg>')
    return "\\n".join(g)


'''
s = s[:start] + new_heli + s[end:]

start = s.index("def jet():")
end = s.index("def boss():")
new_jet = '''def jet():
    """Swept-wing jet, side view facing right, 104 x 36.

    The 2005 jet was bare metal with a red nose and a red star; that identity
    stays, drawn with cleaner shapes and a lit top edge.
    """
    w, h = 104, 36
    g = [head(w, h)]
    # ---- far wing (behind the body)
    g.append(f'<path d="M44 18 L20 32 L40 32 L56 21 Z" fill="{C["m3"]}"/>')
    g.append(f'<path d="M44 18 L20 32 L40 32 L56 21 Z" fill="none" stroke="{C["m4"]}" stroke-width="1"/>')

    # ---- fuselage
    body = "M6 18 Q22 11 52 10 L86 13 Q96 15 99 19 L99 22 Q90 26 62 26 L26 25 Q10 24 6 18 Z"
    g.append(f'<path d="{body}" fill="{C["m2"]}"/>')
    g.append(f'<path d="M6 18 Q22 11 52 10 L86 13 Q90 14 93 16 L60 16 Q30 16 12 19 Z" fill="{C["m1"]}"/>')
    g.append(f'<path d="M14 23 L96 22 L94 24 Q80 26 58 26 L26 25 Z" fill="{C["m3"]}"/>')
    g.append(f'<path d="{body}" fill="none" stroke="{C["m4"]}" stroke-width="1.3"/>')

    # ---- intake + panel lines
    g.append(f'<path d="M40 14 L58 13 L58 17 L40 17 Z" fill="{C["m4"]}" opacity="0.75"/>')
    g.append(f'<path d="M62 12 L62 24 M76 12 L76 23" stroke="{C["m4"]}" stroke-width="0.7" opacity="0.5"/>')

    # ---- canopy
    g.append(f'<path d="M72 11 Q84 11 89 15 L80 16 L71 15 Z" fill="{C["glass2"]}"/>')
    g.append(f'<path d="M73 12 Q82 12 86 15" fill="none" stroke="{C["m1"]}" stroke-width="1.2" opacity="0.8"/>')

    # ---- red nose cone
    g.append(f'<path d="M92 14 Q100 16 101 19 Q100 23 92 24 Z" fill="{C["redMark"]}"/>')
    g.append(f'<path d="M93 15 Q98 17 99 19" fill="none" stroke="#e8705a" stroke-width="1" opacity="0.8"/>')

    # ---- near wing
    g.append(f'<path d="M50 17 L30 33 L50 33 L66 20 Z" fill="{C["m3"]}"/>')
    g.append(f'<path d="M50 17 L30 33 L50 33 L66 20 Z" fill="none" stroke="{C["m4"]}" stroke-width="1.1"/>')
    g.append(f'<path d="M52 19 L38 31 L44 31 L58 20 Z" fill="{C["m2"]}" opacity="0.7"/>')

    # ---- tail fin + stabiliser
    g.append(f'<path d="M10 18 L6 4 L14 4 L22 16 Z" fill="{C["m2"]}"/>')
    g.append(f'<path d="M10 18 L6 4 L14 4 L22 16 Z" fill="none" stroke="{C["m4"]}" stroke-width="1.1"/>')
    g.append(f'<path d="M6 20 L-2 16 L0 21 L6 22 Z" fill="{C["m3"]}"/>')

    # ---- exhaust
    g.append(f'<ellipse cx="6" cy="20" rx="5" ry="4" fill="{C["dark"]}"/>')
    g.append(f'<ellipse cx="5" cy="20" rx="3.4" ry="2.6" fill="{C["gold"]}" opacity="0.6"/>')
    g.append(f'<ellipse cx="-1" cy="20" rx="5" ry="2.4" fill="{C["gold"]}" opacity="0.22"/>')

    # ---- red star on the fuselage
    g.append(f'<path d="M56 18.6 l1.3 2.6 l2.9 0.4 l-2.1 2 l0.6 2.8 l-2.7 -1.4 l-2.7 1.4 l0.6 -2.8 l-2.1 -2 l2.9 -0.4 Z" '
             f'fill="{C["redMark"]}"/>')
    g.append('</svg>')
    return "\\n".join(g)


def bomber():
    """Four-engine bomber, side view facing right, 136 x 46.

    The 2005 bomber was a bare-metal airliner shape with a green nose and tail
    and red stars; that reads as the same aircraft, drawn cleaner.
    """
    w, h = 136, 46
    g = [head(w, h)]
    # ---- far wing
    g.append(f'<path d="M58 24 L34 40 L62 40 L78 26 Z" fill="{C["m3"]}"/>')
    # ---- fuselage
    body = "M8 26 Q24 18 58 17 L104 19 Q122 21 128 26 L128 30 Q118 35 92 36 L40 36 Q14 35 8 30 Z"
    g.append(f'<path d="{body}" fill="{C["m2"]}"/>')
    g.append(f'<path d="M8 26 Q24 18 58 17 L104 19 Q120 21 126 25 L96 23 Q50 23 14 27 Z" fill="{C["m1"]}"/>')
    g.append(f'<path d="M16 33 L126 31 L124 33 Q108 36 84 36 L40 36 Z" fill="{C["m3"]}"/>')
    g.append(f'<path d="{body}" fill="none" stroke="{C["m4"]}" stroke-width="1.4"/>')
    # ---- green nose + tail cap, the 2005 markings
    g.append(f'<path d="M112 20 Q124 22 129 26 Q128 30 116 33 L110 33 Z" fill="{C["green"]}"/>')
    g.append(f'<path d="M112 20 Q124 22 129 26 L120 26 L111 25 Z" fill="{C["greenLt"]}" opacity="0.6"/>')
    g.append(f'<path d="M8 26 Q16 22 24 21 L26 32 L14 33 Q8 30 8 26 Z" fill="{C["greenDk"]}"/>')
    # ---- cockpit + window row
    g.append(f'<path d="M104 20 Q114 20 118 24 L108 25 L102 24 Z" fill="{C["glass2"]}"/>')
    for k in range(9):
        g.append(f'<rect x="{36+k*7}" y="24" width="4" height="2.6" rx="1" fill="{C["glass2Dk"]}" opacity="0.9"/>')
    # ---- tail fin + stabiliser
    g.append(f'<path d="M14 26 L10 6 L22 6 L30 24 Z" fill="{C["m2"]}"/>')
    g.append(f'<path d="M14 26 L10 6 L22 6 L30 24 Z" fill="none" stroke="{C["m4"]}" stroke-width="1.2"/>')
    g.append(f'<path d="M12 8 L30 8 L30 12 L14 12 Z" fill="{C["greenDk"]}"/>')
    g.append(f'<path d="M8 28 L-2 23 L0 29 L10 30 Z" fill="{C["m3"]}"/>')
    # ---- near wing + two engines
    g.append(f'<path d="M64 23 L42 41 L72 41 L88 25 Z" fill="{C["m3"]}"/>')
    g.append(f'<path d="M64 23 L42 41 L72 41 L88 25 Z" fill="none" stroke="{C["m4"]}" stroke-width="1.2"/>')
    for ex in (58, 78):
        g.append(f'<rect x="{ex}" y="28" width="16" height="7" rx="3" fill="{C["m2"]}"/>')
        g.append(f'<rect x="{ex}" y="28" width="16" height="2" rx="1" fill="{C["m1"]}"/>')
        g.append(f'<ellipse cx="{ex}" cy="31.5" rx="2.6" ry="3" fill="{C["m4"]}"/>')
        g.append(f'<ellipse cx="{ex-1}" cy="31.5" rx="1.4" ry="1.8" fill="{C["gold"]}" opacity="0.5"/>')
    # ---- red stars
    for sx in (46, 96):
        g.append(f'<path d="M{sx} 28.6 l1.3 2.6 l2.9 0.4 l-2.1 2 l0.6 2.8 l-2.7 -1.4 l-2.7 1.4 l0.6 -2.8 l-2.1 -2 l2.9 -0.4 Z" '
                 f'fill="{C["redMark"]}"/>')
    g.append('</svg>')
    return "\\n".join(g)


def bomb():
    """The iron bomb that comes down from the bombers, 30 x 14."""
    w, h = 30, 14
    g = [head(w, h)]
    g.append(f'<path d="M4 7 Q10 1 20 2 Q28 4 28 7 Q28 10 20 12 Q10 13 4 7 Z" fill="{C["m2"]}"/>')
    g.append(f'<path d="M4 7 Q10 1 20 2 Q24 3 26 5 Q18 4 10 6 Q6 7 4 7 Z" fill="{C["m1"]}"/>')
    g.append(f'<path d="M4 7 Q10 1 20 2 Q28 4 28 7 Q28 10 20 12 Q10 13 4 7 Z" fill="none" stroke="{C["m4"]}" stroke-width="1.2"/>')
    g.append(f'<path d="M20 2 Q27 4 28 7 Q27 10 20 12 Z" fill="{C["redMark"]}"/>')
    g.append(f'<path d="M4 7 L0 2 L3 7 L0 12 Z" fill="{C["m3"]}"/>')
    g.append(f'<path d="M4 7 L0 2 L3 7 L0 12 Z" fill="none" stroke="{C["m4"]}" stroke-width="0.9"/>')
    g.append('</svg>')
    return "\\n".join(g)


'''
s = s[:start] + new_jet + s[end:]

s = s.replace('''    items = {"tank_hull": tank_hull(), "tank_turret": tank_turret(),
             "heli": heli(), "rotor": rotor(), "jet": jet(), "boss": boss()}''',
'''    items = {"tank_hull": tank_hull(), "tank_turret": tank_turret(),
             "heli": heli(), "rotor": rotor(), "jet": jet(), "boss": boss(),
             "bomber": bomber(), "bomb": bomb()}''')

open(p, 'w', encoding='utf-8').write(s)
print('ok')
