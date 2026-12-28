/* ==========================================================================
   HUD — the original's steel status bar, rebuilt: one full-width strip across
   the top of the play area with black slots sunk into chrome, riveted
   separators, green LED digits, lives as tank silhouettes, the stage-progress
   mountain ridge, the mega-weapon level, armour pips, a MENU pill and the
   nuke trefoils at the bottom-left. Nothing else floats over the play area.
   ========================================================================== */
'use strict';

class HudScene extends Phaser.Scene {
  constructor() { super('Hud'); }

  create() {
    applyRS(this);
    this.g = this.scene.get('Game');
    this.last = {};
    this._bossShown = false;   // the HUD instance is reused by every stage

    const W = GAME_W, H = GAME_H;

    /* the first three runs say what the two thumbs do, then never again: a
       stranger should not have to discover that the left half steers and the
       right half fires by accident */
    let runs = 0;
    try { runs = +(localStorage.getItem('embaba.runs') || 0) || 0; } catch (e) { runs = 0; }
    try { localStorage.setItem('embaba.runs', String(runs + 1)); } catch (e) {}
    if (runs < 3 && this.g && this.g.isTouch) {
      const chip = (cx, cy, label, glyph) => {
        const c = this.add.container(cx, cy).setDepth(95);
        const g2 = this.add.graphics();
        const t = this.add.text(0, 0, label, {
          fontFamily: FONT_UI, fontSize: '20px', color: '#ffe6a8', rtl: true
        }).setOrigin(0.5);
        const w = t.width + 44;
        g2.fillStyle(0x0a0b08, 0.72).fillRoundedRect(-w / 2, -22, w, 44, 22);
        g2.lineStyle(1.6, 0xd6a45a, 0.6).strokeRoundedRect(-w / 2, -22, w, 44, 22);
        c.add(g2); c.add(t);
        if (glyph) {
          const gg = this.add.text(w / 2 - 16, 0, glyph, {
            fontFamily: FONT_UI, fontSize: '18px', color: '#9dffb0'
          }).setOrigin(0.5);
          c.add(gg);
        }
        return c;
      };
      const left = chip(168, GAME_H - 196, 'اسحب هنا تحرّك', '←');
      const right = chip(GAME_W - 200, GAME_H - 196, 'دوس هنا تولّع', '◎');
      [left, right].forEach((c, i) => {
        this.tweens.add({ targets: c, alpha: { from: 0.55, to: 1 }, duration: 700, yoyo: true, repeat: -1, delay: i * 180 });
      });
      this.time.delayedCall(5600, () => {
        this.tweens.add({ targets: [left, right], alpha: 0, duration: 600,
          onComplete: () => { left.destroy(); right.destroy(); } });
      });
    }

    // a small chip in the corner: frames per second and the frame time behind it
    let perfOn = true;
    try { perfOn = localStorage.getItem('embaba.perf') !== '0'; } catch (e) {}
    if (perfOn) {
      this.perf = this.add.text(10, H - 26, '— fps', {
        fontFamily: FONT_UI, fontSize: '14px', color: '#8fe08a'
      }).setOrigin(0, 0.5).setDepth(90).setAlpha(0.72);
      this.perf.setShadow(0, 1, '#000', 4, false, true);
      this.perf.setInteractive({ useHandCursor: false });
      this.perf.on('pointerdown', () => {
        try { localStorage.setItem('embaba.perf', '0'); } catch (e) {}
        this.perf.destroy(); this.perf = null;
      });
    }

    /* ---------------- the plate ---------------- */
    chromeBar(this, W, HUD_H);
    const g = this.add.graphics().setDepth(21);

    const SY = 8, SH = 40;
    const L = {
      score: { x: 14, w: 150 },
      lives: { x: 192, w: 120 },
      prog: { x: 340, w: 420 },
      mega: { x: 788, w: 104 },
      armour: { x: 920, w: 160 },
      menu: { x: 1108, w: 158 }
    };
    Object.keys(L).forEach((k) => hudSlot(g, L[k].x, SY, L[k].w, SH));
    [178, 326, 774, 906, 1094].forEach((x) => rivet(g, x, SY + SH / 2));

    /* ---------------- 1. score ---------------- */
    // readout cells stay Latin: the seven-segment face has no Arabic-Indic
    // glyphs, and an arcade counter is the one place Latin digits belong
    this.ledScore = ledString(this, L.score.x + 14, SY + 7, { digitW: 16, digitH: 26, gap: 4 });
    this.ledScore.set('000000');

    /* ---------------- 2. lives ---------------- */
    this.livesG = this.add.graphics().setDepth(23);
    this.drawLives(3);

    /* ---------------- 3. progress ridge ---------------- */
    // the ridge had no name on it, which made it a mystery bar. It is the street's
    // progress, so it says so, and it gives up the width the word needs.
    UI.text(this, L.prog.x + 12, SY + SH / 2 + 1, 'الشارع',
      { size: 12, color: '#5cff77', originX: 0, originY: 0.5, depth: 23, alpha: 0.8 });
    const px = L.prog.x + 62, pw = L.prog.w - 70;
    const pTop = SY + 6, pBase = SY + SH - 5;
    this.progG = this.add.graphics().setDepth(22);
    this.prog = { x: px, w: pw, top: pTop, base: pBase, n: Math.floor(pw / 4) };
    this.prog.profile = ridgeProfile(this.prog.n, 41);
    this.drawProgress(0);

    /* ---------------- 4. mega weapon ---------------- */
    // not a letter and a digit: a bolt for the weapon and a bar that drains
    // while it is armed, so the slot says what it is without a legend
    this.megaG = this.add.graphics().setDepth(23);
    // an empty slot has to say "nothing yet" out loud. The bolt alone, dark green
    // on a black cell, read as a dead cell next to the bright score and lives.
    // an empty cell used to read '0', which looked like a meter stuck at zero. It
    // says what the cell is instead, and counts the seconds down when it is armed.
    this.megaZero = this.add.text(788 + 74, SY + SH / 2 + 1, 'السلاح', {
      fontFamily: FONT_UI, fontStyle: 'bold', fontSize: '13px', color: '#4e8f5c', rtl: true
    }).setOrigin(0.5).setDepth(23);
    this.drawMega(0, 0);

    /* ---------------- 5. armour pips ---------------- */
    this.pipsG = this.add.graphics().setDepth(23);
    this.drawArmour(5, 5);

    /* ---------------- 6. MENU pill ---------------- */
    const mp = { x: L.menu.x + 8, y: SY + 4, w: L.menu.w - 16, h: SH - 8 };
    const pill = this.add.graphics().setDepth(22);
    const drawPill = (hot) => {
      pill.clear();
      pill.fillStyle(0x000000, 0.5).fillRoundedRect(mp.x + 1, mp.y + 2, mp.w, mp.h, mp.h / 2);
      pill.fillStyle(hot ? 0x2b3324 : 0x161a12, 1).fillRoundedRect(mp.x, mp.y, mp.w, mp.h, mp.h / 2);
      pill.lineStyle(2, hot ? 0x9de8a4 : 0x6d7164, 1).strokeRoundedRect(mp.x, mp.y, mp.w, mp.h, mp.h / 2);
      pill.fillStyle(0xffffff, hot ? 0.16 : 0.09)
        .fillRoundedRect(mp.x + 6, mp.y + 2.5, mp.w - 12, mp.h * 0.34, mp.h * 0.17);
    };
    drawPill(false);
    const menuT = this.add.text(mp.x + mp.w / 2, mp.y + mp.h / 2 + 1, 'MENU', {
      fontFamily: 'monospace', fontStyle: 'bold', fontSize: '22px', color: '#5cff77'
    }).setOrigin(0.5).setDepth(23);
    menuT.setShadow(0, 0, '#1f7a34', 10, false, true);
    // the pill is 32 tall inside a 40 tall bar; the thumb gets 44, centred on the
    // pill so it grows a little above and below and the art does not move
    const menuZone = this.add.zone(mp.x + mp.w / 2, mp.y + mp.h / 2,
      Math.max(mp.w, 96), Math.max(mp.h, 44))
      .setInteractive({ useHandCursor: true }).setDepth(24);
    menuZone.on('pointerover', () => drawPill(true));
    menuZone.on('pointerout', () => drawPill(false));
    menuZone.on('pointerdown', () => {
      drawPill(true);
      this.g.sound.play('sfx_buttondown', { volume: 0.3 });
      this.g.togglePause();
    });

    /* ---------------- nuke charges, bottom-left ---------------- */
    this.nukeG = this.add.graphics().setDepth(23);
    this.nukeHot = this.add.graphics().setDepth(23);
    this.drawNukes(0);
    const nukeZone = this.add.zone(46, H - 48, 92, 108).setInteractive({ useHandCursor: true }).setDepth(24);
    nukeZone.on('pointerdown', () => { if (this.g.fireNuke) this.g.fireNuke(); });

    /* ---------------- score pops ---------------- */
    this.pops = [];

    /* ---------------- wave banner ---------------- */
    this.waveBox = this.add.container(W / 2, -110).setDepth(26).setAlpha(0).setAngle(-1.1);
    this.waveG = this.add.graphics();
    this.waveBox.add(this.waveG);
    this.drawWavePlate(580);
    this.waveT = UI.text(this, 0, 2, '', { size: T.f.h1 - 2, color: '#20220f', display: true, originX: 0.5, originY: 0.5 });
    this.waveBox.add(this.waveT);

    /* fullscreen: a tap target, top right, out of the thumb lanes */
    this.fsBtn = (typeof isPhoneLike === 'function' && isPhoneLike()) ? null : SC.fullscreenBtn(this, W - 40, 40);

    /* ---------------- boss bar ---------------- */
    // no full-width band: the bar is a sunk track with a fill inside it, so full
    // and empty read apart, and the word sits under it on the sky with a heavy
    // outline. Bar on top, name below, the whole stack up in the empty sky so
    // neither piece lands on the fight.
    this.bossBox = this.add.container(W / 2, 200).setAlpha(0).setDepth(27);
    const bFrame = this.add.graphics();
    bFrame.fillStyle(0x0d0b08, 0.72).fillRect(-328, -96, 656, 34);
    bFrame.lineStyle(2, 0x8a7442, 0.85).strokeRect(-328, -96, 656, 34);
    bFrame.fillStyle(0x000000, 0.62).fillRect(-318, -88, 636, 18);
    bFrame.lineStyle(1, 0x000000, 0.5).strokeRect(-318, -88, 636, 18);
    this.bossFill = this.add.rectangle(312, -79, 624, 12, 0xc8392b).setOrigin(1, 0.5);
    this.bossFill2 = this.add.rectangle(312, -82, 624, 4, 0xff8a5c).setOrigin(1, 0.5).setAlpha(0.8);
    this.bossLabel = UI.text(this, 0, -40, 'الزعيم', { size: 32, color: '#ffe6c0', display: true, originX: 0.5, originY: 0.5 });
    this.bossLabel.setStroke('#170b05', 7);
    this.bossLabel.setShadow(0, 3, 'rgba(0,0,0,.8)', 12, false, true);
    this.bossBox.add([bFrame, this.bossFill, this.bossFill2, this.bossLabel]);

    /* ---------------- touch controls ---------------- */
    if (this.g.isTouch) {
      // the stick is drawn by the game scene, where the pointer coordinates live
    }

    /* ---------------- pause: a stencilled order slip ---------------- */
    this._pauseUI = SC.pause(this, {
      onResume: () => this.g.togglePause(),
      onHome: () => { this.g.scene.stop('Hud'); this.g.scene.start('Title'); },
      musicOn: () => this.g.musicOn(),
      onMusic: () => { this.g.toggleMusic(); return this.g.musicOn(); },
      hapticsOn: () => this.g.hapticsOn(),
      onHaptics: () => this.g.toggleHaptics()
    });
    this.pauseBox = this._pauseUI.container;

    /* ---------------- stage clear: a riveted steel plate ---------------- */
    this._clearUI = SC.stageClear(this, { onNext: () => this.g.advanceStage() });
    this.clearBox = this._clearUI.container;

    /* ---------------- mission tracker ---------------- */
    this._missionUI = SC.missionTracker(this);

    /* ---------------- wiring ---------------- */
    // the Hud scene is rebuilt on every mission and the Game scene keeps its
    // emitter between runs, so handlers stacked: ten restarts left ten of each.
    // Nothing else listens on these keys, so clearing them here is safe.
    ['hud:mission:title', 'hud:mission', 'hud:mission:progress', 'hud:mission:done',
      'hud:stageclear', 'hud:pause', 'hud:bossbanner', 'hud:pop', 'hud:nukes',
      'hud:lives', 'hud:wave', 'hud:boss'].forEach((k) => this.g.events.removeAllListeners(k));
    this.g.events.on('hud:mission:title', (d) => SC.missionTitle(this, d));
    this.g.events.on('hud:mission', (d) => { this._missionUI.show(d); });
    this.g.events.on('hud:mission:progress', (p) => this._missionUI.progress(p));
    this.g.events.on('hud:mission:done', (d) => this._missionUI.done(d));
    this.g.events.on('hud:stageclear', (d) => this._clearUI.show(d));
    this.g.events.on('hud:pause', (p) => this._pauseUI.show(p));
    this.g.events.on('hud:bossbanner', () => SC.bossBanner(this, 'الزعيم جااااااااي'));
    this.g.events.on('hud:pop', (x, y, amount) => this.pop(x, y, amount));
    this.g.events.on('hud:nukes', (n) => this.drawNukes(n));
    this.g.events.on('hud:lives', (n) => this.drawLives(n));
    this.g.events.on('hud:wave', (name, big) => this.wave(name, big));
    this.g.events.on('hud:boss', (on, hp, max) => {
      if (on) {
        if (!this._bossShown) {
          this._bossShown = true;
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

  /* ------------------------------------------------------------ the slots */
  drawLives(n) {
    const L = { x: 192, w: 120 };
    const g = this.livesG;
    if (!g) return;
    g.clear();
    for (let i = 0; i < 3; i++) {
      const x = L.x + 12 + i * 34, y = 16;
      if (i < n) tankGlyph(g, x, y, 30, 24, 0x4dff6a);
      else {
        g.fillStyle(0x0f2a17, 0.85);
        g.fillRect(x + 3, y + 9, 24, 7);
        g.fillRect(x + 10, y + 3, 9, 6);
        g.fillRect(x + 1, y + 17, 26, 5);
      }
    }
  }

  drawProgress(p) {
    const g = this.progG, P = this.prog;
    if (!g) return;
    const frac = clamp(p, 0, 1);
    g.clear();
    // the ridge itself: dim ahead, lit behind the tank
    const cw = 4;
    for (let i = 0; i < P.n; i++) {
      const hgt = P.profile[i] * (P.base - P.top);
      const x = P.x + i * cw;
      const lit = (i + 0.5) / P.n <= frac;
      // unlit has to read as empty: at 0x1b5c2c the ridge looked two thirds full
      // on a street that had just started, which is a lie about progress
      g.fillStyle(lit ? 0x3ee85f : 0x0d2415, 1);
      g.fillRect(x, P.base - hgt, cw - 1, hgt);
      if (lit) {
        g.fillStyle(0x9dff9d, 0.45);
        g.fillRect(x, P.base - hgt, cw - 1, 2);
      }
    }
    // ground line under the range
    g.fillStyle(0x1f6b30, 1).fillRect(P.x, P.base, P.w, 2);
    // the flag pinned at the left edge
    g.fillStyle(0xffe14a, 1);
    g.fillTriangle(P.x + 3, P.top - 1, P.x + 21, P.top + 6, P.x + 3, P.top + 13);
    g.fillRect(P.x + 1, P.top - 1, 2, P.base - P.top + 3);
    // the needle at the current position
    const nx = Math.round(P.x + frac * P.w);
    g.fillStyle(0x1a1400, 0.8).fillRect(nx - 2, P.top - 2, 5, P.base - P.top + 5);
    g.fillStyle(0xffe14a, 1).fillRect(nx - 1, P.top - 2, 2, P.base - P.top + 5);
    this.last.prog = frac;
  }

  drawArmour(n, max) {
    const g = this.pipsG;
    if (!g) return;
    const m = max || 5;
    g.clear();
    // the pips are armour, and nothing on the bar said so: a small shield to
    // their right, in the same colour, answers it without a word of text
    const sx = 936 + m * 28 - 12, sy = 19;
    g.fillStyle(0x000000, 0.45).fillTriangle(sx + 2, sy + 20, sx - 6, sy + 2, sx + 10, sy + 2);
    g.fillStyle(0x4dff6a, 0.85).fillTriangle(sx, sy + 17, sx - 7, sy + 1, sx + 7, sy + 1);
    g.fillStyle(0x102518, 1).fillTriangle(sx, sy + 12, sx - 3, sy + 4, sx + 3, sy + 4);
    for (let i = 0; i < m; i++) {
      const x = 936 + i * 28, y = 19;
      const on = i < n;
      g.fillStyle(0x000000, 0.5).fillRect(x + 1, y + 2, 18, 18);
      g.fillStyle(on ? 0x4dff6a : 0x102518, 1).fillRect(x, y, 18, 18);
      g.lineStyle(1.2, on ? 0x9dff9d : 0x2a3b2c, 0.9).strokeRect(x, y, 18, 18);
      if (on) { g.fillStyle(0xffffff, 0.25).fillRect(x + 2, y + 2, 14, 4); }
    }
  }

  drawNukes(n) {
    const g = this.nukeG;
    if (!g) return;
    g.clear();
    const H = GAME_H;
    for (let i = 0; i < 2; i++) {
      const y = H - 48 - i * 56;
      if (i < n) {
        g.fillStyle(0x000000, 0.5).fillCircle(48, y + 3, 26);
        trefoil(g, 46, y, 21, 0xe23a2a);
      } else {
        g.fillStyle(0x000000, 0.22).fillCircle(46, y, 21);
      }
    }
  }

  pop(x, y, amount) {
    const t = this.add.text(x, y, '+' + Math.round(amount || 0), {
      fontFamily: 'monospace', fontStyle: 'bold', fontSize: '20px', color: '#f2f2ea'
    }).setOrigin(0.5).setDepth(30);
    t.setShadow(0, 2, 'rgba(0,0,0,.9)', 5, false, true);
    this.tweens.add({
      targets: t, y: y - 46, alpha: 0, duration: 760, ease: 'Quad.easeOut',
      onComplete: () => t.destroy()
    });
  }

  /* ------------------------------------------------------------ per frame */
  update() {
    const g = this.g;
    if (!g || !g.scene.isActive()) return;

    // the frame readout: the one number he can screenshot from his own phone
    // when he says the game feels heavy. Tap it to hide it; the choice is kept.
    if (this.perf) {
      this.perfT = (this.perfT || 0) + 1;
      if (this.perfT % 20 === 0) {
        const loop = g.game && g.game.loop;
        const fps = loop ? Math.round(loop.actualFps) : 0;
        const ms = loop ? (loop.delta || 0) : 0;
        this.perf.setText(fps + ' fps  ' + ms.toFixed(1) + ' ms');
        this.perf.setColor(fps >= 50 ? '#8fe08a' : (fps >= 35 ? '#ffd34a' : '#ff7a5c'));
      }
    }

    if (this.last.score !== g.score) {
      this.last.score = g.score;
      this.ledScore.set(String(Math.max(0, Math.round(g.score))).padStart(6, '0'));
    }
    if (this.last.lives !== g.lives) {
      this.last.lives = g.lives;
      this.drawLives(g.lives || 0);
    }
    if (this.last.armor !== g.armor) {
      this.last.armor = g.armor;
      this.drawArmour(g.armor, g.maxArmor || 5);
    }
    if (this.last.nukes !== g.nukes) {
      this.last.nukes = g.nukes;
      this.drawNukes(g.nukes || 0);
    }
    const mleft = (g.weaponTier > 0) ? Math.max(0, (g.weaponUntil || 0) - g.time0) : 0;
    const mfrac = (g.weaponTier > 0 && g.weaponDur)
      ? clamp(mleft / g.weaponDur, 0, 1) : 0;
    const mkey = g.weaponTier + ':' + Math.round(mfrac * 24) + ':' + Math.ceil(mleft / 1000);
    if (this.last.mega !== mkey) {
      this.last.mega = mkey;
      this.drawMega(g.weaponTier || 0, mfrac, mleft / 1000);
    }
    const pr = g.stageProgress ? g.stageProgress() : 0;
    if (this.last.prog === undefined || Math.abs(pr - this.last.prog) > 0.004) this.drawProgress(pr);

    const m = g.mission;
    if (m && m.state === 'active' && this._missionUI && m.def.kind === 'kills' && m.t0) {
      const left = m.def.time - (g.time0 - m.t0);
      const kk = Math.ceil(left);
      if (this.last.mt !== kk) {
        this.last.mt = kk;
        this._missionUI.progress({ got: m.got, target: m.def.target, timeLeft: left, total: m.def.time });
      }
    }
  }

  /* A striped end cap. The slanted bars are clipped to the cap rect: SC.hazard
     lets them spill a full plate-height sideways, which is what used to run the
     last word of a long street name under the stripes. */
  stripeCap(g, x, y, w, h, stripe, colA, colB) {
    g.fillStyle(colA, 1).fillRect(x, y, w, h);
    g.fillStyle(colB, 1);
    const half = [[1, 0, -x], [-1, 0, x + w], [0, 1, -y], [0, -1, y + h]];
    const clip = (poly, [a, b, c]) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const P = poly[i], Q = poly[(i + 1) % poly.length];
        const dp = a * P[0] + b * P[1] + c, dq = a * Q[0] + b * Q[1] + c;
        if (dp >= 0) out.push(P);
        if ((dp >= 0) !== (dq >= 0)) {
          const t = dp / (dp - dq);
          out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]);
        }
      }
      return out;
    };
    for (let i = -h; i < w + h; i += stripe * 2) {
      let poly = [[x + i, y + h], [x + i + stripe, y + h], [x + i + stripe + h, y], [x + i + h, y]];
      for (const e of half) { poly = clip(poly, e); if (!poly.length) break; }
      if (poly.length > 2) g.fillPoints(poly.map(pt => ({ x: pt[0], y: pt[1] })), true);
    }
  }

  /* the wave plate, drawn to whatever width the title needs */
  drawWavePlate(P) {
    const WH = 74, g = this.waveG, CAP = 104;
    this.waveW = P;
    this.waveCap = CAP;
    g.clear();
    g.fillStyle(0x000000, 0.42).fillRect(-P / 2 + 6, -WH / 2 + 7, P, WH);
    g.fillStyle(SC.sand, 1).fillRect(-P / 2, -WH / 2, P, WH);
    g.fillStyle(0xffffff, 0.26).fillRect(-P / 2 + 2, -WH / 2 + 2, P - 4, 3);
    g.lineStyle(3, 0x6b5527, 0.95).strokeRect(-P / 2, -WH / 2, P, WH);
    this.stripeCap(g, -P / 2 + 3, -WH / 2 + 3, CAP, WH - 6, 12, SC.sand, SC.ink);
    this.stripeCap(g, P / 2 - 3 - CAP, -WH / 2 + 3, CAP, WH - 6, 12, SC.sand, SC.ink);
  }

  wave(name, big) {
    this.waveT.setText(name).setScale(1);
    // The hazard bands spill past their 30px rect (the slanted bars reach a full
    // plate-height to the side), so the readable inner width is the plate minus
    // 3 + 30 + (WH-6) + 12 of stripe on each end, plus a little air. Long street
    // names widen the plate up to 920 and only then shrink the type.
    const INSET = 3 + 104 + 24;            // striped cap + air, per side
    const natural = this.waveT.width;
    const P = Math.max(560, Math.min(940, natural + 2 * INSET));
    if (natural > P - 2 * INSET) this.waveT.setScale((P - 2 * INSET) / natural);
    this.drawWavePlate(P);
    this.waveBox.y = -110;
    this.tweens.killTweensOf(this.waveBox);
    const restY = big ? 100 : 168;
    this.tweens.add({
      targets: this.waveBox, y: restY, alpha: 1, duration: 380, ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.waveBox, alpha: 0, y: 100, delay: big ? 1500 : 1200, duration: 420,
          onComplete: () => { this.waveBox.y = -110; }
        });
      }
    });
  }

  boss(on) {
    this.tweens.killTweensOf(this.waveBox);
    this.waveBox.setAlpha(0).setY(-110);
    if (on) {
      this.bossBox.setAlpha(0).setScale(0.94);
      this.tweens.add({ targets: this.bossBox, alpha: 1, scale: 1, duration: 380, ease: 'Back.easeOut' });
    } else {
      this.tweens.add({ targets: this.bossBox, alpha: 0, duration: 480 });
    }
  }

  /* the mega weapon slot: a bolt, and a bar that drains while it is armed */
  drawMega(tier, frac, secs) {
    const g = this.megaG;
    if (!g) return;
    const SY = 8, SH = 40, L = { x: 788, w: 104 };
    const on = tier > 0;
    const col = on ? LED_GREEN : 0x6d7c6d;
    const cx = L.x + 26, cy = SY + SH / 2 - 1;
    // empty: the word says what the cell is. armed: the word gives way to the bar,
    // which drains for as long as the weapon lasts.
    if (this.megaZero) this.megaZero.setVisible(!on);
    g.clear();
    g.fillStyle(col, 1);
    g.beginPath();
    g.moveTo(cx + 4, cy - 15);
    g.lineTo(cx - 8, cy + 1);
    g.lineTo(cx - 1, cy + 1);
    g.lineTo(cx - 5, cy + 15);
    g.lineTo(cx + 9, cy - 2);
    g.lineTo(cx + 2, cy - 2);
    g.closePath();
    g.fillPath();
    const bx = L.x + 46, bw = 46, by = SY + SH / 2 - 3;
    if (!on) return;   // the label owns the cell when there is no weapon
    g.fillStyle(0x000000, 0.6).fillRect(bx, by - 4, bw, 8);
    g.lineStyle(1, 0x000000, 0.45).strokeRect(bx, by - 4, bw, 8);
    if (frac > 0) g.fillStyle(col, 1).fillRect(bx + bw * (1 - frac), by - 3, bw * frac, 6);
  }

  bossHP(hp, max) {
    const w = 624 * clamp(hp / max, 0, 1);
    this.bossFill.width = w;
    this.bossFill2.width = w;
    this.tweens.add({ targets: [this.bossFill, this.bossFill2], scaleY: 1.3, duration: 70, yoyo: true });
  }
}

