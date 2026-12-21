/* ==========================================================================
   HUD — Arabic RTL, own scene so camera shake never moves it.
   Built from the same tokens/components as every other screen.
   ========================================================================== */
'use strict';

class HudScene extends Phaser.Scene {
  constructor() { super('Hud'); }

  create() {
    applyRS(this);
    this.g = this.scene.get('Game');
    this.muted = !!this.game.registry.get('muted');
    this.last = {};

    const S = T.s, F = T.f;

    /* ---------------- score plate (top right, RTL) ---------------- */
    const sw = 306, sh = 104, sx = GAME_W - S.xl - sw, sy = S.lg;
    this.scorePanel = UI.panel(this, sx, sy, sw, sh, { fillAlpha: 0.97, strokeAlpha: 0.6 });
    this.scorePanel.container.setDepth(2);
    // khayamiya strip on the top edge, a gold spine on the leading edge
    this.add.rectangle(sx + sw / 2, sy + 9, sw - 30, 2, 0xd6a45a, 0.55).setOrigin(0.5).setDepth(3);
    this.add.rectangle(sx + 6, sy + sh / 2 + 4, 5, sh - 30, 0xd6a45a, 0.9).setOrigin(0.5).setDepth(3);
    UI.text(this, sx + sw - S.lg, sy + 16, 'النقاط', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });
    this.scoreT = UI.text(this, sx + sw - S.lg, sy + 32, '٠',
      { size: 46, color: T.goldHi, display: true, originX: 1, originY: 0, depth: 3 });
    this.scoreT.setShadow(0, 3, 'rgba(0,0,0,.6)', 9, false, true);
    // hairline progress toward the next 5000
    // the best line lives in its own column on the panel's leading edge, and the
    // milestone bar is short enough never to run under it
    this.mileTrack = this.add.rectangle(sx + sw - S.lg, sy + sh - 22, 132, 3, 0x3a2b18, 0.9)
      .setOrigin(1, 0.5).setDepth(3);
    this.mileFill = this.add.rectangle(sx + sw - S.lg, sy + sh - 22, 0, 3, 0xd6a45a, 1)
      .setOrigin(1, 0.5).setDepth(4);
    const bestW = 96;
    UI.text(this, sx + bestW, sy + sh - 52, 'أفضل', { size: F.caption, color: T.textMute, originX: 0.5, originY: 0, depth: 3 });
    this.bestT = UI.text(this, sx + bestW, sy + sh - 36, fmtScore(+(localStorage.getItem('embaba.best') || 0)),
      { size: F.label, color: T.gold, originX: 0.5, originY: 0, depth: 3 });
    this.add.rectangle(sx + bestW + 34, sy + sh - 44, 1, 34, 0xd6a45a, 0.28).setOrigin(0.5).setDepth(3);

    // combo chip
    this.comboChip = this.add.container(sx + S.lg + 26, sy + 44).setDepth(4).setAlpha(0);
    const chipBg = this.add.graphics();
    chipBg.fillStyle(0xd6a45a, 0.96); chipBg.fillRoundedRect(-27, -14, 54, 28, 14);
    chipBg.lineStyle(1.2, 0xf0c878, 0.9); chipBg.strokeRoundedRect(-27, -14, 54, 28, 14);
    this.comboT = this.add.text(0, 1, '×٢', { fontFamily: FONT_DISP, fontSize: '21px', color: '#20160c' })
      .setOrigin(0.5);
    this.comboChip.add([chipBg, this.comboT]);

    /* ---------------- armour + weapon plate (top left) ---------------- */
    const aw = 306, ax = S.xl, ay = S.lg;
    this.armorPanel = UI.panel(this, ax, ay, aw, sh, { fillAlpha: 0.97, strokeAlpha: 0.6 });
    this.armorPanel.container.setDepth(2);
    this.add.rectangle(ax + aw / 2, ay + 9, aw - 30, 2, 0xd6a45a, 0.55).setOrigin(0.5).setDepth(3);
    UI.text(this, ax + aw - S.lg, ay + 16, 'الدرع', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });
    this.pips = [];
    for (let i = 0; i < 5; i++) {
      const px = ax + aw - S.lg - 17 - i * 33;
      const bar = this.add.rectangle(px, ay + 44, 27, 16, 0x3a2b18).setOrigin(0.5)
        .setStrokeStyle(1.2, 0xd6a45a, 0.5).setDepth(3);
      const glow = this.add.rectangle(px, ay + 44, 21, 4, 0xffffff, 0.12).setOrigin(0.5).setDepth(4);
      this.pips.push(bar); this.pipGlow = this.pipGlow || []; this.pipGlow.push(glow);
    }
    UI.text(this, ax + aw - S.lg, ay + 64, 'السلاح', { size: F.caption, color: T.textMute, originY: 0, depth: 3 });
    this.weapT = UI.text(this, ax + aw - S.lg - 46, ay + 82, 'مدفع عادي',
      { size: F.label, color: T.textMute, originY: 0, depth: 3 });
    this.add.rectangle(ax + aw - S.lg - 24, ay + 88, 9, 9, 0xd6a45a).setOrigin(0.5).setAngle(45).setDepth(3);

    /* ---------------- pause / mute (top centre) ---------------- */
    // on a phone the canvas is only ~390 css px tall, so the thumb targets grow
    const small = (window.innerHeight || 900) < 560;
    this.icoR = small ? 27 : 20;
    this.icoGap = small ? 88 : 96;
    const icoY = small ? 34 : 26;
    // four controls, each with its own name under it so the two audio switches
    // can never be mistaken for duplicates: one is effects, one is music
    const slots = [-1.5, -0.5, 0.5, 1.5];
    const ix = (i) => GAME_W / 2 + slots[i] * this.icoGap;
    this.iconBtn(ix(0), icoY, '❙❙', () => this.g.togglePause(), 'إيقاف');
    this.muteBtn = this.iconBtn(ix(1), icoY, this.muted ? '🔇' : '🔊',
      () => this.g.toggleMute(), 'مؤثرات');
    this.musicOn = this.g.musicOn ? this.g.musicOn() : true;
    this.musicBtn = this.iconBtn(ix(2), icoY, this.musicOn ? '♫' : '♪',
      () => this.g.toggleMusic(), 'موسيقى');
    this.fsBtn = this.iconBtn(ix(3), icoY, '', () => this.g.toggleFullscreen(), 'شاشة كاملة',
      (gfx, cx, cy, R, hot) => {
        const a = R * 0.42, o = R * 0.10;
        gfx.lineStyle(R > 22 ? 2.4 : 1.8, hot ? 0xffffff : 0xc9b48e, hot ? 1 : 0.9);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
          gfx.beginPath();
          gfx.moveTo(cx + sx * a, cy + sy * (a - o));
          gfx.lineTo(cx + sx * a, cy + sy * a);
          gfx.lineTo(cx + sx * (a - o), cy + sy * a);
          gfx.strokePath();
        });
      });
    this.g.events.on('hud:music', (on) => {
      this.musicOn = on;
      if (this.musicBtn && this.musicBtn.setText) this.musicBtn.setText(on ? '♫' : '♪');
      if (this.musicBtn && this.musicBtn.setAlpha) this.musicBtn.setAlpha(on ? 1 : 0.45);
    });
    if (!this.musicOn && this.musicBtn && this.musicBtn.setAlpha) this.musicBtn.setAlpha(0.45);

    /* ---------------- wave banner ---------------- */
    this.waveBox = this.add.container(GAME_W / 2, -110).setDepth(8).setAlpha(0).setAngle(-1.1);
    const wbg = this.add.graphics();
    // a stencilled board that drops off a truck, not another navy panel
    const WW = 580, WH = 74;
    wbg.fillStyle(0x000000, 0.42).fillRect(-WW / 2 + 6, -WH / 2 + 7, WW, WH);
    wbg.fillStyle(SC.sand, 1).fillRect(-WW / 2, -WH / 2, WW, WH);
    wbg.fillStyle(0xffffff, 0.26).fillRect(-WW / 2 + 2, -WH / 2 + 2, WW - 4, 3);
    wbg.lineStyle(3, 0x6b5527, 0.95).strokeRect(-WW / 2, -WH / 2, WW, WH);
    SC.hazard(wbg, -WW / 2 + 3, -WH / 2 + 3, 30, WH - 6, 12, SC.ink, SC.hazard);
    SC.hazard(wbg, WW / 2 - 33, -WH / 2 + 3, 30, WH - 6, 12, SC.ink, SC.hazard);
    this.waveBox.add(wbg);
    this.waveT = UI.text(this, 0, 2, '', { size: F.h1 - 2, color: '#20220f', display: true, originX: 0.5, originY: 0.5 });
    this.waveBox.add(this.waveT);

    /* ---------------- boss bar ---------------- */
    this.bossBox = this.add.container(GAME_W / 2, 200).setAlpha(0).setDepth(9);
    // the name sits in its own band above the bar: the two must never overlap
    this.bossLabel = UI.text(this, 0, -40, 'الزعيم', { size: F.h2, color: '#ffd9b4', display: true, originX: 0.5, originY: 0.5 });
    const bFrame = this.add.graphics();
    UI.surface(bFrame, -320, -10, 640, 26, { fill: 0x241d12, fillAlpha: 0.92, radius: 3, stroke: SC.sand, strokeAlpha: 0.8 });
    this.bossFill = this.add.rectangle(316, 3, 628, 16, 0xc8392b).setOrigin(1, 0.5);
    this.bossFill2 = this.add.rectangle(316, 3, 628, 5, 0xff8a5c).setOrigin(1, 0.5).setAlpha(0.75);
    const bPlate = this.add.graphics();
    UI.surface(bPlate, -340, -60, 680, 96, { fill: SC.oliveDk, fillAlpha: 0.55, radius: 4, stroke: SC.sandDk, strokeAlpha: 0.5 });
    this.bossBox.add([bPlate, bFrame, this.bossFill, this.bossFill2, this.bossLabel]);
    this.bossLabel.setShadow(0, 2, 'rgba(0,0,0,.75)', 6, false, true);

    /* ---------------- touch controls ---------------- */
    if (this.g.isTouch) {
      this.stickBase = this.add.circle(132, 660, 58, 0xffffff, 0.05)
        .setStrokeStyle(2, 0xffffff, 0.14).setDepth(2);
      this.stickRing = this.add.circle(132, 660, 28, 0xffffff, 0.03)
        .setStrokeStyle(1, 0xffffff, 0.10).setDepth(2);
      this.stickDot = this.add.circle(132, 660, 24, 0xd6a45a, 0.30).setDepth(3);
      UI.text(this, 132, 600, "تحريك", { size: F.caption, color: T.textMute, originX: 0.5, originY: 0.5, depth: 3 });
      this.aimHint = UI.text(this, GAME_W - 132, 660, 'صوّب\nواضرب',
        { size: F.label, color: T.textMute, originX: 0.5, originY: 0.5, align: 'center', depth: 3 });
      this.aimRing = this.add.circle(GAME_W - 132, 660, 58, 0xffffff, 0.03)
        .setStrokeStyle(1.6, 0xffffff, 0.10).setDepth(2);
      this.tweens.add({ targets: [this.aimRing, this.aimHint], alpha: 0.35, duration: 1400, yoyo: true, repeat: -1 });
    }

    /* ---------------- pause: a stencilled order slip ---------------- */
    this._pauseUI = SC.pause(this, {
      onResume: () => this.g.togglePause(),
      onHome: () => { this.g.scene.stop('Hud'); this.g.scene.start('Title'); },
      musicOn: () => this.g.musicOn(),
      onMusic: () => { this.g.toggleMusic(); return this.g.musicOn(); }
    });
    this.pauseBox = this._pauseUI.container;

    /* ---------------- stage clear: a riveted steel plate ---------------- */
    this._clearUI = SC.stageClear(this, { onNext: () => this.g.advanceStage() });
    this.clearBox = this._clearUI.container;

    /* ---------------- mission tracker ---------------- */
    // its own component with one anchor, so the HUD rebuild moves it, not us
    this._missionUI = SC.missionTracker(this);

    /* ---------------- wiring ---------------- */
    this.g.events.on('hud:mission', (d) => {
      this._missionUI.show(d);
      SC.missionCard(this, d);
    });
    this.g.events.on('hud:mission:progress', (p) => this._missionUI.progress(p));
    this.g.events.on('hud:mission:done', (d) => this._missionUI.done(d));
    this.g.events.on('hud:stageclear', (d) => this._clearUI.show(d));
    this.g.events.on('hud:pause', (p) => {
      this._pauseUI.show(p);
      // the pause slip carries its own music switch, so the HUD one stands down
      // while it is open: one control per setting on screen at a time
      this.showMusicIcon(!p);
    });
    this.g.events.on('hud:bossbanner', () => SC.bossBanner(this, 'الزعيم جااااااااي'));
    this.g.events.on('hud:mute', (m) => {
      this.muted = m;
      if (this.muteBtn && this.muteBtn.setText) this.muteBtn.setText(m ? '🔇' : '🔊');
    });
    this.g.events.on('hud:wave', (name, big) => this.wave(name, big));
    this.g.events.on('hud:boss', (on, hp, max) => {
      if (on) {
        if (!this._bossShown) {
          this._bossShown = true;
          // let the "الزعيم جاي" banner clear before the bar arrives, so the
          // two never sit on top of each other
          this.time.delayedCall(2400, () => { if (this._bossShown) this.boss(true); });
        }
        this.bossHP(hp, max);
      } else {
        this._bossShown = false;
        this.boss(false);
      }
    });
    this.g.events.emit('hud:ready');
  }

  showMusicIcon(on) {
    const b = this.musicBtn;
    if (!b || !b.parts) return;
    b.parts.forEach((o) => { if (o && o.setVisible) o.setVisible(on); });
    if (b.zone) { if (on) b.zone.setInteractive({ useHandCursor: true }); else b.zone.disableInteractive(); }
  }

  iconBtn(x, y, glyph, cb, label, drawGlyph) {
    const R = this.icoR || 20;
    const g = this.add.graphics().setDepth(2);
    const g2 = drawGlyph ? this.add.graphics().setDepth(3) : null;
    const draw = (hot) => {
      g.clear();
      g.fillStyle(T.bg1, hot ? 0.95 : 0.72);
      g.fillCircle(x, y, R);
      g.lineStyle(R > 22 ? 2 : 1.1, T.accent, hot ? 0.85 : 0.4);
      g.strokeCircle(x, y, R);
      if (g2) { g2.clear(); drawGlyph(g2, x, y, R, hot); }
      if (cap) cap.setAlpha(hot ? 1 : 0.72).setScale(hot ? 1.06 : 1);
    };
    const t = this.add.text(x, y + 1, glyph, {
      fontFamily: FONT_UI, fontSize: (R > 22 ? 23 : 17) + 'px', color: '#c9b48e'
    }).setOrigin(0.5).setDepth(3);
    // the name of the control, always readable, brighter under the finger
    const cap = label ? this.add.text(x, y + R + (R > 22 ? 15 : 12), label, {
      fontFamily: FONT_UI, fontSize: (R > 22 ? 13 : 12) + 'px', color: '#e6d6b4'
    }).setOrigin(0.5, 0).setDepth(3).setAlpha(0.8) : null;
    if (cap) cap.setShadow(0, 1, 'rgba(0,0,0,.9)', 4, false, true);
    draw(false);
    const hitSize = R * 2.4;
    const z = this.add.zone(x, y, hitSize, hitSize).setInteractive({ useHandCursor: true }).setDepth(4);
    z.on('pointerover', () => draw(true));
    z.on('pointerout', () => draw(false));
    z.on('pointerdown', () => { draw(true); this.g.sound.play('sfx_buttondown', { volume: 0.3 }); cb(); });
    z.on('pointerup', () => draw(false));
    t.caption = cap;
    t.parts = g2 ? [g, g2, t, z].concat(cap ? [cap] : []) : [g, t, z].concat(cap ? [cap] : []);
    t.zone = z;
    return t;
  }

  update() {
    const g = this.g;
    if (!g || !g.scene.isActive()) return;

    if (this.last.score !== g.score) {
      this.last.score = g.score;
      this.scoreT.setText(fmtScore(g.score));
      this.tweens.add({ targets: this.scoreT, scaleX: 1.06, scaleY: 1.06, duration: 70, yoyo: true });
    }
    const combo = g.combo > 1 ? '×' + fmtScore(g.combo) : '';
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
    }
    if (this.last.armor !== g.armor) {
      this.last.armor = g.armor;
      this.pips.forEach((p, i) => {
        const on = i < g.armor;
        p.setFillStyle(on ? 0xe0a44a : 0x3a2b18, on ? 1 : 0.95);
        if (on) {
          p.setScale(1.22, 1.22);
          this.tweens.add({ targets: p, scaleX: 1, scaleY: 1, duration: 180, ease: T.m.ease });
        }
      });
    }
    let wlabel = 'مدفع عادي';
    if (g.weaponTier === 1) wlabel = 'ضرب سريع';
    else if (g.weaponTier === 2) wlabel = 'ليزر';
    if (g.weaponTier > 0) wlabel += ' · ' + Math.max(0, g.weaponUntil - g.time0).toFixed(1) + 'ث';
    if (this.last.weap !== wlabel) {
      this.last.weap = wlabel;
      this.weapT.setText(wlabel);
      this.weapT.setColor(g.weaponTier === 2 ? T.cool : g.weaponTier === 1 ? T.goldHi : T.textMute);
    }
    const m = g.mission;
    if (m && m.state === 'active' && this._missionUI) {
      if (m.def.type === 'kills' && m.t0) {
        const left = m.def.time - (g.time0 - m.t0);
        const k = Math.ceil(left);
        if (this.last.mt !== k) {
          this.last.mt = k;
          this._missionUI.progress({ got: m.got, target: m.def.target,
                                     timeLeft: left, total: m.def.time });
        }
      }
    }
    if (this.stickDot && g.stick) {
      this.stickDot.x = 168 + clamp((g.stick.active ? g.stick.x - g.stick.x0 : 0) * 0.8, -52, 52);
    }
  }

  wave(name, big) {
    this.waveT.setText(name);
    this.waveBox.y = -110;
    this.tweens.killTweensOf(this.waveBox);
    const restY = big ? 92 : 162;      // clear of the top panels
    this.tweens.add({
      targets: this.waveBox, y: restY, alpha: 1, duration: 380, ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.waveBox, alpha: 0, y: 96, delay: big ? 1500 : 1200, duration: 420,
          onComplete: () => { this.waveBox.y = -110; }
        });
      }
    });
  }

  boss(on) {
    // never let a banner sit under the bar: clear it as the bar arrives
    this.tweens.killTweensOf(this.waveBox);
    this.waveBox.setAlpha(0).setY(-110);
    if (on) {
      this.bossBox.setAlpha(0).setScale(0.94);
      this.tweens.add({ targets: this.bossBox, alpha: 1, scale: 1, duration: 380, ease: 'Back.easeOut' });
    } else {
      this.tweens.add({ targets: this.bossBox, alpha: 0, duration: 480 });
    }
  }

  bossHP(hp, max) {
    const w = 628 * clamp(hp / max, 0, 1);
    this.bossFill.width = w;
    this.bossFill2.width = w;
    this.tweens.add({ targets: [this.bossFill, this.bossFill2], scaleY: 1.3, duration: 70, yoyo: true });
  }
}
