import re

# ---------------------------------------------------------------- css fonts
css = open('css/style.css', encoding='utf-8').read()
if 'Almarai' not in css:
    faces = []
    for fam, slug, weights in (('Almarai', 'almarai', (400, 700, 800)), ('Lalezar', 'lalezar', (400,))):
        for w in weights:
            for sub in ('arabic', 'latin'):
                rng = ('U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,'
                       'U+FB50-FDFF,U+FE70-FEFC,U+20AA,U+2000-206F,U+00A0'
                       if sub == 'arabic' else
                       'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,'
                       'U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212')
                faces.append(
                    "@font-face{\n  font-family:'%s'; font-style:normal; font-weight:%d; font-display:block;\n"
                    "  src:url('../assets/fonts/%s-%d-%s.woff2') format('woff2');\n  unicode-range:%s;\n}\n"
                    % (fam, w, slug, w, sub, rng))
    css = css.replace("/* لعبة حرب امبابة — browser remake ------------------------------------- */\n",
                      "/* لعبة حرب امبابة — browser remake ------------------------------------- */\n\n"
                      "/* display: Lalezar (Cairo sign-painter). UI: Almarai (clean Arabic). */\n"
                      + "".join(faces))
    css = css.replace("font-family:'Cairo',system-ui,sans-serif;", "font-family:'Almarai','Cairo',system-ui,sans-serif;")
    css = css.replace(".splash-title{font-family:'Rakkas',serif;", ".splash-title{font-family:'Lalezar','Rakkas',serif;")
open('css/style.css', 'w', encoding='utf-8').write(css)

# ---------------------------------------------------------------- core.js
core = open('src/core.js', encoding='utf-8').read()
core = core.replace("const FONT_UI   = 'Cairo';\nconst FONT_DISP = 'Rakkas';",
                    "const FONT_UI   = 'Almarai';\nconst FONT_DISP = 'Lalezar';")
open('src/core.js', 'w', encoding='utf-8').write(core)

# ---------------------------------------------------------------- main.js
main = open('src/main.js', encoding='utf-8').read()
main = main.replace("""      document.fonts.load('900 40px Cairo', 'حرب امبابة ١٢٣٤٥٦٧٨٩٠'),
      document.fonts.load('700 24px Cairo', 'حرب امبابة'),
      document.fonts.load('400 20px Cairo', 'حرب امبابة'),
      document.fonts.load('400 40px Rakkas', 'حرب امبابة')""",
"""      document.fonts.load('800 40px Almarai', 'حرب امبابة ١٢٣٤٥٦٧٨٩٠'),
      document.fonts.load('700 24px Almarai', 'حرب امبابة'),
      document.fonts.load('400 20px Almarai', 'حرب امبابة'),
      document.fonts.load('400 40px Lalezar', 'حرب امبابة')""")
open('src/main.js', 'w', encoding='utf-8').write(main)

# ---------------------------------------------------------------- boot.js
boot = open('src/scenes/boot.js', encoding='utf-8').read()
boot = boot.replace("""    ['sky', 'far', 'blocks', 'street', 'ground', 'foreground'].forEach(k =>
      this.load.image('sc_' + k, 'assets/scenery/' + k + '.png'));
    // redrawn vehicles
    ['tank_hull', 'tank_turret', 'heli', 'rotor', 'jet'].forEach(k =>
      this.load.image('v_' + k, 'assets/vehicles/' + k + '.png'));""",
"""    ['sky', 'far', 'blocks', 'street', 'clutter', 'ground', 'foreground', 'overhead'].forEach(k =>
      this.load.image('sc_' + k, 'assets/scenery/' + k + '.png'));
    // redrawn vehicles
    ['tank_hull', 'tank_turret', 'heli', 'rotor', 'jet', 'bomber', 'bomb'].forEach(k =>
      this.load.image('v_' + k, 'assets/vehicles/' + k + '.png'));""")
boot = boot.replace("""    ['far', 'blocks', 'street', 'ground', 'foreground'].forEach(k =>
      mirrorTexture(this, 'm_' + k, 'sc_' + k, 0.5));""",
"""    // the organic layers tile by mirroring; the shop row and the pavement
    // clutter carry Arabic lettering, so they repeat unmirrored instead
    ['far', 'blocks', 'ground', 'foreground', 'overhead'].forEach(k =>
      mirrorTexture(this, 'm_' + k, 'sc_' + k, 0.5));""")
open('src/scenes/boot.js', 'w', encoding='utf-8').write(boot)

# ---------------------------------------------------------------- game.js
g = open('src/scenes/game.js', encoding='utf-8').read()
g = g.replace("  bomber: { sheet: 'bomber', scale: 1.9, hp: 3, score: 150, speed: 120, air: true },",
              "  bomber: { sheet: 'v_bomber', scale: 1.75, hp: 3, score: 150, speed: 120, air: true },")
g = g.replace("'ironbomb'", "'v_bomb'")

# preload / mirror sets for stages 2-5
g = g.replace("""    ['sky', 'far', 'blocks', 'street', 'ground', 'foreground'].forEach(k => {
      if (!this.textures.exists('sc_' + a + '_' + k))""",
"""    ['sky', 'far', 'blocks', 'street', 'clutter', 'ground', 'foreground', 'overhead'].forEach(k => {
      if (!this.textures.exists('sc_' + a + '_' + k))""")
g = g.replace("""      ['far', 'blocks', 'street', 'ground', 'foreground'].forEach(k =>
        mirrorTexture(this, 'm_' + a + '_' + k, 'sc_' + a + '_' + k, 0.5));""",
"""      ['far', 'blocks', 'ground', 'foreground', 'overhead'].forEach(k =>
        mirrorTexture(this, 'm_' + a + '_' + k, 'sc_' + a + '_' + k, 0.5));""")

# layerKey: street + clutter stay unmirrored
g = g.replace("""  layerKey(layer) {
    const a = LEVELS[this.levelIndex].id;
    return a === 'embaba' ? 'm_' + layer : 'm_' + a + '_' + layer;
  }""",
"""  layerKey(layer) {
    const a = LEVELS[this.levelIndex].id;
    const raw = (layer === 'street' || layer === 'clutter');
    if (a === 'embaba') return raw ? 'sc_' + layer : 'm_' + layer;
    return raw ? 'sc_' + a + '_' + layer : 'm_' + a + '_' + layer;
  }""")

old_world = g[g.index("  buildWorld() {"):g.index("  buildFx() {")]
new_world = '''  buildWorld() {
    const TS = 2 / 3;   // the scenery is authored at 3x and drawn at 2/3

    this.sky = this.add.image(0, 0, this.skyKey()).setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(0);

    // depth, back to front: river and bridge, the shaabi blocks, the shop row,
    // the pavement clutter, the asphalt, the near kerb, and the cables overhead
    this.far = this.add.tileSprite(0, 140, GAME_W, 320, this.layerKey('far')).setOrigin(0).setDepth(1);
    this.blocks = this.add.tileSprite(0, 170, GAME_W, 460, this.layerKey('blocks')).setOrigin(0).setDepth(2);
    this.street = this.add.tileSprite(0, 430, GAME_W, 180, this.layerKey('street')).setOrigin(0).setDepth(3);
    this.clutter = this.add.tileSprite(0, 545, GAME_W, 95, this.layerKey('clutter')).setOrigin(0).setDepth(4);
    this.ground = this.add.tileSprite(0, 604, GAME_W, 120, this.layerKey('ground')).setOrigin(0).setDepth(5);
    this.fg = this.add.tileSprite(0, 656, GAME_W, 64, this.layerKey('foreground')).setOrigin(0).setDepth(20);
    this.over = this.add.tileSprite(0, 0, GAME_W, 300, this.layerKey('overhead')).setOrigin(0).setDepth(22);

    [this.far, this.blocks, this.street, this.clutter, this.ground, this.fg, this.over].forEach(l => {
      l.tileScaleX = TS; l.tileScaleY = TS;
    });

    // atmospheric perspective: the further back, the more the haze eats it
    this.far.setTint(0xd9d2c2);
    this.blocks.setTint(0xefe6d4);
    this.over.setAlpha(0.96);

    // warm sunlight from the left, laid over everything behind the tank
    this.sunWash = this.add.image(0, 0, 'sunWash').setOrigin(0).setDisplaySize(GAME_W, GAME_H)
      .setDepth(12).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD);

    this.add.image(0, 0, 'vignette').setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(30).setAlpha(0.42);
    this.grain = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'grain').setOrigin(0).setDepth(31).setAlpha(0.16);

    this.scroll = 0;
    this.groundSpeed = 120;
  }

'''
g = g.replace(old_world, new_world)

g = g.replace("""    this.far.tilePositionX += (spd * 0.18) * dt;
    this.blocks.tilePositionX += (spd * 0.34) * dt;
    this.street.tilePositionX += (spd * 0.72) * dt;
    this.ground.tilePositionX += spd * dt;
    this.fg.tilePositionX += spd * 1.4 * dt;""",
"""    this.far.tilePositionX += (spd * 0.16) * dt;
    this.blocks.tilePositionX += (spd * 0.32) * dt;
    this.street.tilePositionX += (spd * 0.72) * dt;
    this.clutter.tilePositionX += (spd * 0.88) * dt;
    this.ground.tilePositionX += spd * dt;
    this.fg.tilePositionX += spd * 1.35 * dt;
    this.over.tilePositionX += spd * 1.9 * dt;""")

open('src/scenes/game.js', 'w', encoding='utf-8').write(g)
print('ok')
