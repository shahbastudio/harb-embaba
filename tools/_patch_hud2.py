h = open('src/scenes/hud.js', encoding='utf-8').read()

# the red khayamiya sawtooth at 11 px read as a hazard stripe: a thin gold rule instead
h = h.replace("    this.add.tileSprite(sx + sw / 2, sy + 7, sw - 2, 11, 'khaya').setAlpha(0.92).setDepth(3);",
              "    this.add.rectangle(sx + sw / 2, sy + 9, sw - 30, 2, 0xd6a45a, 0.55).setOrigin(0.5).setDepth(3);")
h = h.replace("    this.add.tileSprite(ax + aw / 2, ay + 7, aw - 2, 11, 'khaya').setAlpha(0.92).setDepth(3);",
              "    this.add.rectangle(ax + aw / 2, ay + 9, aw - 30, 2, 0xd6a45a, 0.55).setOrigin(0.5).setDepth(3);")

# layout inside the plates
h = h.replace("    const sw = 306, sh = 100, sx = GAME_W - S.xl - sw, sy = S.lg;",
              "    const sw = 306, sh = 104, sx = GAME_W - S.xl - sw, sy = S.lg;")
h = h.replace("UI.text(this, sx + sw - S.lg, sy + S.md + 6, 'النقاط', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });",
              "UI.text(this, sx + sw - S.lg, sy + 16, 'النقاط', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });")
h = h.replace("""    this.scoreT = UI.text(this, sx + sw - S.lg, sy + S.md + 22, '٠',
      { size: 44, color: T.goldHi, display: true, originX: 1, originY: 0, depth: 3 });""",
"""    this.scoreT = UI.text(this, sx + sw - S.lg, sy + 32, '٠',
      { size: 46, color: T.goldHi, display: true, originX: 1, originY: 0, depth: 3 });""")
h = h.replace("    this.mileTrack = this.add.rectangle(sx + sw - S.lg, sy + sh - 15, sw - 44, 3, 0x3a2b18, 0.9)",
              "    this.mileTrack = this.add.rectangle(sx + sw - S.lg, sy + sh - 16, sw - 46, 3, 0x3a2b18, 0.9)")
h = h.replace("    this.mileFill = this.add.rectangle(sx + sw - S.lg, sy + sh - 15, 0, 3, 0xd6a45a, 1)",
              "    this.mileFill = this.add.rectangle(sx + sw - S.lg, sy + sh - 16, 0, 3, 0xd6a45a, 1)")
h = h.replace("    this.comboChip = this.add.container(sx + S.lg + 26, sy + sh - 30).setDepth(4).setAlpha(0);",
              "    this.comboChip = this.add.container(sx + S.lg + 26, sy + 44).setDepth(4).setAlpha(0);")

h = h.replace("    const aw = 306, ax = S.xl, ay = S.lg;", "    const aw = 306, ax = S.xl, ay = S.lg;")
h = h.replace("UI.text(this, ax + aw - S.lg, ay + S.md + 6, 'الدرع', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });",
              "UI.text(this, ax + aw - S.lg, ay + 16, 'الدرع', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });")
h = h.replace("      const px = ax + aw - S.lg - 17 - i * 32;\n      const bar = this.add.rectangle(px, ay + 42, 26, 15, 0x2a1f12).setOrigin(0.5)",
              "      const px = ax + aw - S.lg - 17 - i * 33;\n      const bar = this.add.rectangle(px, ay + 44, 27, 16, 0x2a1f12).setOrigin(0.5)")
h = h.replace("      const glow = this.add.rectangle(px, ay + 42, 20, 4, 0xffffff, 0.12).setOrigin(0.5).setDepth(4);",
              "      const glow = this.add.rectangle(px, ay + 44, 21, 4, 0xffffff, 0.12).setOrigin(0.5).setDepth(4);")
h = h.replace("UI.text(this, ax + aw - S.lg, ay + 62, 'السلاح', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });",
              "UI.text(this, ax + aw - S.lg, ay + 64, 'السلاح', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });")
h = h.replace("    this.weapT = UI.text(this, ax + aw - S.lg - 44, ay + 78, 'مدفع عادي',",
              "    this.weapT = UI.text(this, ax + aw - S.lg - 46, ay + 82, 'مدفع عادي',")
h = h.replace("this.add.rectangle(ax + aw - S.lg - 22, ay + 84, 9, 9, 0xd6a45a).setOrigin(0.5).setAngle(45).setDepth(3);",
              "this.add.rectangle(ax + aw - S.lg - 24, ay + 88, 9, 9, 0xd6a45a).setOrigin(0.5).setAngle(45).setDepth(3);")
open('src/scenes/hud.js', 'w', encoding='utf-8').write(h)

g = open('src/scenes/game.js', encoding='utf-8').read()
g = g.replace("      .setDepth(12).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD);",
              "      .setDepth(12).setAlpha(0.26).setBlendMode(Phaser.BlendModes.ADD);")
open('src/scenes/game.js', 'w', encoding='utf-8').write(g)
print('ok')
