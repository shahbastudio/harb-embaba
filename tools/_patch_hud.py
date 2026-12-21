h = open('src/scenes/hud.js', encoding='utf-8').read()

start = h.index("    /* ---------------- score (top right, RTL) ---------------- */")
end = h.index("    /* ---------------- pause / mute (top centre) ---------------- */")
new = '''    /* ---------------- score plate (top right, RTL) ---------------- */
    const sw = 306, sh = 100, sx = GAME_W - S.xl - sw, sy = S.lg;
    this.scorePanel = UI.panel(this, sx, sy, sw, sh, { fillAlpha: 0.88, strokeAlpha: 0.5 });
    this.scorePanel.container.setDepth(2);
    // khayamiya strip on the top edge, a gold spine on the leading edge
    this.add.tileSprite(sx + sw / 2, sy + 7, sw - 2, 11, 'khaya').setAlpha(0.92).setDepth(3);
    this.add.rectangle(sx + 6, sy + sh / 2 + 4, 5, sh - 30, 0xd6a45a, 0.9).setOrigin(0.5).setDepth(3);
    UI.text(this, sx + sw - S.lg, sy + S.md + 6, 'النقاط', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });
    this.scoreT = UI.text(this, sx + sw - S.lg, sy + S.md + 22, '٠',
      { size: 44, color: T.goldHi, display: true, originX: 1, originY: 0, depth: 3 });
    this.scoreT.setShadow(0, 3, 'rgba(0,0,0,.6)', 9, false, true);
    // hairline progress toward the next 5000
    this.mileTrack = this.add.rectangle(sx + sw - S.lg, sy + sh - 15, sw - 44, 3, 0x3a2b18, 0.9)
      .setOrigin(1, 0.5).setDepth(3);
    this.mileFill = this.add.rectangle(sx + sw - S.lg, sy + sh - 15, 0, 3, 0xd6a45a, 1)
      .setOrigin(1, 0.5).setDepth(4);
    // combo chip
    this.comboChip = this.add.container(sx + S.lg + 26, sy + sh - 30).setDepth(4).setAlpha(0);
    const chipBg = this.add.graphics();
    chipBg.fillStyle(0xd6a45a, 0.96); chipBg.fillRoundedRect(-27, -14, 54, 28, 14);
    chipBg.lineStyle(1.2, 0xf0c878, 0.9); chipBg.strokeRoundedRect(-27, -14, 54, 28, 14);
    this.comboT = this.add.text(0, 1, '×٢', { fontFamily: FONT_DISP, fontSize: '21px', color: '#20160c' })
      .setOrigin(0.5);
    this.comboChip.add([chipBg, this.comboT]);

    /* ---------------- armour + weapon plate (top left) ---------------- */
    const aw = 306, ax = S.xl, ay = S.lg;
    this.armorPanel = UI.panel(this, ax, ay, aw, sh, { fillAlpha: 0.88, strokeAlpha: 0.5 });
    this.armorPanel.container.setDepth(2);
    this.add.tileSprite(ax + aw / 2, ay + 7, aw - 2, 11, 'khaya').setAlpha(0.92).setDepth(3);
    UI.text(this, ax + aw - S.lg, ay + S.md + 6, 'الدرع', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });
    this.pips = [];
    for (let i = 0; i < 5; i++) {
      const px = ax + aw - S.lg - 17 - i * 32;
      const bar = this.add.rectangle(px, ay + 42, 26, 15, 0x2a1f12).setOrigin(0.5)
        .setStrokeStyle(1.2, 0xd6a45a, 0.45).setDepth(3);
      const glow = this.add.rectangle(px, ay + 42, 20, 4, 0xffffff, 0.12).setOrigin(0.5).setDepth(4);
      this.pips.push(bar); this.pipGlow = this.pipGlow || []; this.pipGlow.push(glow);
    }
    UI.text(this, ax + aw - S.lg, ay + 62, 'السلاح', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });
    this.weapT = UI.text(this, ax + aw - S.lg - 44, ay + 78, 'مدفع عادي',
      { size: F.label, color: T.textMute, originY: 0, depth: 3 });
    this.add.rectangle(ax + aw - S.lg - 22, ay + 84, 9, 9, 0xd6a45a).setOrigin(0.5).setAngle(45).setDepth(3);

'''
h = h[:start] + new + h[end:]

# ---- wave banner: sits higher when the boss announcement is coming
h = h.replace("    this.waveBox = this.add.container(GAME_W / 2, -110).setDepth(6).setAlpha(0);",
              "    this.waveBox = this.add.container(GAME_W / 2, -110).setDepth(8).setAlpha(0);")

# ---- boss bar: below the banner, and it waits for the banner to clear
h = h.replace("    this.bossBox = this.add.container(GAME_W / 2, 148).setAlpha(0).setDepth(6);",
              "    this.bossBox = this.add.container(GAME_W / 2, 196).setAlpha(0).setDepth(6);")

h = h.replace('''    this.g.events.on('hud:boss', (on, hp, max) => {
      if (on) {
        if (!this._bossShown) { this._bossShown = true; this.boss(true); }
        this.bossHP(hp, max);
      } else {
        this._bossShown = false;
        this.boss(false);
      }
    });''',
'''    this.g.events.on('hud:boss', (on, hp, max) => {
      if (on) {
        if (!this._bossShown) {
          this._bossShown = true;
          // let the "الزعيم جاي" banner clear before the bar arrives, so the
          // two never sit on top of each other
          this.time.delayedCall(1750, () => { if (this._bossShown) this.boss(true); });
        }
        this.bossHP(hp, max);
      } else {
        this._bossShown = false;
        this.boss(false);
      }
    });''')

h = h.replace('''  wave(name, big) {
    this.waveT.setText(name);
    this.waveBox.y = -110;
    this.tweens.killTweensOf(this.waveBox);
    this.tweens.add({
      targets: this.waveBox, y: 118, alpha: 1, duration: 380, ease: 'Back.easeOut',''',
'''  wave(name, big) {
    this.waveT.setText(name);
    this.waveBox.y = -110;
    this.tweens.killTweensOf(this.waveBox);
    const restY = big ? 86 : 118;      // the boss banner rides higher
    this.tweens.add({
      targets: this.waveBox, y: restY, alpha: 1, duration: 380, ease: 'Back.easeOut',''')

# ---- update(): combo chip + milestone bar
h = h.replace('''    const combo = g.combo > 1 ? '×' + g.combo : '';
    if (this.last.combo !== combo) {
      this.last.combo = combo;
      this.comboT.setText(combo);
      if (combo) {
        this.comboT.setAlpha(0);
        this.tweens.add({ targets: this.comboT, alpha: 1, duration: 140 });
      }
    }''',
'''    const combo = g.combo > 1 ? '×' + fmtScore(g.combo) : '';
    if (this.last.combo !== combo) {
      this.last.combo = combo;
      this.comboT.setText(combo || '×١');
      this.tweens.killTweensOf(this.comboChip);
      if (combo) {
        this.comboChip.setAlpha(1).setScale(0.7);
        this.tweens.add({ targets: this.comboChip, scaleX: 1, scaleY: 1, duration: 220, ease: 'Back.easeOut' });
      } else {
        this.tweens.add({ targets: this.comboChip, alpha: 0, duration: 180 });
      }
    }
    const mile = g.score % 5000;
    if (this.last.mile !== mile) {
      this.last.mile = mile;
      this.mileFill.width = Math.max(0, (this.mileTrack.width) * (mile / 5000));
    }''')

open('src/scenes/hud.js', 'w', encoding='utf-8').write(h)
print('ok')
