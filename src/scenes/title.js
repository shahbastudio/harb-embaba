/* ==========================================================================
   title screen — the original 2005 poster, on a live Imbaba dusk
   ========================================================================== */
'use strict';

class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    setBleed('assets/scenery/title/pan.webp');   // the page either side of the canvas carries the street
    applyRS(this);
    // the same instance comes back every time the player returns to the menu:
    // a latch left set here made الحرب dead until a page refresh
    this._starting = false;
    this._pendingStart = false;
    veilIn(this, 420);
    this.buildBackdrop();

    const best = +(localStorage.getItem('embaba.best') || 0);

    // ---- the original poster, feathered into the scene ------------------
    const glow = this.add.circle(240, 366, 224, 0xd6a45a, 0.10)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(2);
    this.tweens.add({ targets: glow, alpha: 0.18, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const poster = this.add.image(240, 366, 'poster').setDepth(3);
    poster.setScale(402 / (poster.width - 60));
    poster.setAngle(-5);
    this.tweens.add({ targets: poster, y: 358, duration: 5200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.rectangle(240, 366, poster.displayWidth - 26, poster.displayHeight - 26)
      .setStrokeStyle(1, 0xd6a45a, 0.35).setDepth(3).setAngle(-5);

    // ---- the UI column (RTL: starts on the right, runs left) -----------
    const rx = 1246;
    this.rx = rx;
    const kicker = UI.text(this, rx, 30, '٢٠٠٥  ←  ٢٠٢٦',
      { size: 16, color: T.gold, display: true, originX: 1, alpha: 0 });
    this.tweens.add({ targets: kicker, alpha: 1, x: 1254, duration: 600, delay: 120, ease: T.m.out });

    const title = this.add.text(rx, 56, 'لعبة حرب امبابة', {
      fontFamily: FONT_DISP, fontSize: '86px', color: T.goldHi, align: 'right', rtl: true,
      stroke: '#2a1706', strokeThickness: 10
    }).setOrigin(1, 0).setDepth(4).setShadow(0, 8, '#1a0e02', 22, true, true);
    title.setAlpha(0);
    this.tweens.add({ targets: title, alpha: 1, y: 46, duration: 700, delay: 60, ease: T.m.out });

    // depth 9: nothing on this screen is allowed to sit on the tagline
    UI.text(this, rx, 166, 'الشارع اللي كبرت فيه',
      { size: T.f.body, color: '#f2e2c4', originX: 1, stroke: '#2a1d10', strokeThickness: 4 }).setDepth(9);

    // ---- menu ----------------------------------------------------------
    const items = [
      { label: 'الحرب', sub: 'Enter', act: () => this.startGame() },
      { label: 'المهمات', sub: 'خريطة مصر', act: () => this.openMissions() },
      { label: 'الدبابة', act: () => this.openTank() },
      { label: 'لعب مع صاحبك', sub: 'اتنين', act: () => this.openCoop() },
      { label: 'التحكم', act: () => this.showControls() },
      { label: 'عن اللعبة', act: () => this.showAbout() }
    ];
    /* The column, as tags rather than bars: every entry is a cut steel plate in
       the game's own stencil language. الحرب is the sand tag with the hazard band,
       the room is the teal tag beside it, and the four utility entries sit under
       them in the same shape at a quieter size, each with its own colour. */
    const colW = 348, cx = rx - colW / 2;
    // "Enter" under الحرب is a keyboard promise: a phone gets the tag without it
    const kbOnly = !(typeof isPhoneLike === 'function' && isPhoneLike());
    const lead = SC.plateBtn(this, {
      x: cx, y: 300, w: colW, h: 92, label: 'الحرب', sub: kbOnly ? 'Enter' : '',
      fill: 0xc9a86a, fillHot: 0xdcbb7c, accent: 0x6b4a16, hazard: true, rivets: true,
      textColor: '#1e1708', subColor: '#5a4520', size: 42, subSize: 14,
      onClick: () => this.startGame()
    }).setDepth(6);
    const coop = SC.plateBtn(this, {
      x: cx, y: 390, w: colW, h: 68, label: 'لعب مع صاحبك', sub: 'غرفة · اتنين',
      fill: 0x1f4a4e, fillHot: 0x26605f, accent: 0x7fc3bd,
      textColor: '#f4e6cf', subColor: '#a8d6d0', size: 32, subSize: 13,
      onClick: () => this.openCoop()
    }).setDepth(6);
    const quiet = [
      { label: 'المهمات', fill: 0x5e3226, fillHot: 0x71402f, accent: 0xc9772f, act: () => this.openMissions() },
      { label: 'الدبابة', fill: 0x39442a, fillHot: 0x475433, accent: 0x9aa392, act: () => this.openTank() },
      { label: 'التحكم', fill: 0x2b3540, fillHot: 0x374655, accent: 0x7f9bb0, act: () => this.showControls() },
      { label: 'عن اللعبة', fill: 0x453724, fillHot: 0x554430, accent: 0xc9a86a, act: () => this.showAbout() }
    ];
    const qw = (colW - 12) / 2, qh = 50;
    const qs = quiet.map((it, i) => {
      const col = i % 2, row = (i / 2) | 0;
      return SC.plateBtn(this, {
        x: rx - qw / 2 - col * (qw + 12), y: 466 + row * (qh + 12),
        w: qw, h: qh, label: it.label, size: 23, chamfer: 12,
        fill: it.fill, fillHot: it.fillHot, accent: it.accent,
        onClick: it.act
      }).setDepth(6);
    });
    this.buttons = [lead, coop].concat(qs);
    if (UI.focusGroup && this.buttons[0] && this.buttons[0].focus) UI.focusGroup(this, this.buttons);

    // best score: a sand tag in the empty top-left corner. It used to sit at y 522
    // in the menu column, which is exactly where the fifth menu row now is, so the
    // row drew on top of it and the number disappeared.
    const bx = 22, by = 34, bw = 214, bh = 40;
    const cg = this.add.graphics().setDepth(11);
    cg.fillStyle(0x000000, 0.45).fillRect(bx + 4, by + 5, bw, bh);
    cg.fillStyle(0x4a5433, 0.95).fillRect(bx, by, bw, bh);
    cg.lineStyle(1.6, 0x8d7444, 0.85).strokeRect(bx, by, bw, bh);
    cg.fillStyle(0xf3d18a, 1).fillRect(bx, by, 5, bh);
    const chipLabel = UI.text(this, bx + bw - 16, by + bh / 2, 'أعلى نتيجة',
      { size: T.f.label, color: '#cdbb9b', originX: 1, depth: 12 });
    // no run yet reads as a dash, not a lone ٠ that looks like a stray dot
    UI.text(this, bx + bw - 12 - chipLabel.width - 8, by + bh / 2, best ? fmtScore(best) : '—',
      { size: 16, color: '#f4e2bd', originX: 1, depth: 12 });

    this.buildStagePicker();
    // rooms are reachable from the menu, not only from inside a street
    if (typeof CoopUI !== 'undefined') CoopUI.presence();

    // keys sit at the bottom edge, below the menu and the street picker
    // fullscreen is a real control now, bottom-right, next to the key hint; the
    // hint only lists the keys that have no button
    // on a phone the fixed DOM control is the fullscreen button; drawing a second
    // one in the canvas put it under the browser chrome
    if (!(typeof isPhoneLike === 'function' && isPhoneLike())) SC.fullscreenBtn(this, 1222, 640);
    // a touch device has no Enter, M or P: printing them tells a phone this was
    // built for a laptop
    if (!(typeof isPhoneLike === 'function' && isPhoneLike())) {
      UI.text(this, 1246, 686, 'Enter للبدء  ·  M للصوت  ·  P للإيقاف',
        { size: 15, color: '#ecdfc4', originX: 1 }).setDepth(9)
        .setShadow(0, 2, 'rgba(0,0,0,.95)', 6, false, true)
        .setShadow(0, 2, 'rgba(0,0,0,.9)', 5, false, true);
    }

    // ---- credits -------------------------------------------------------
    // inspired-by line, the maker's name as a real link, and one honest line
    // about the sound. No archive links, no notes about the art.
    // credits sit under the best-score tag, top-left, so nothing crosses the
    // street strip along the bottom edge
    const creditX = 34, creditY = 570;
    // a thin bed under the credit block so it reads on the asphalt
    const bed = this.add.graphics().setDepth(5);
    bed.fillStyle(0x0a0806, 0.20).fillRect(creditX - 12, creditY - 14, 380, 100);
    bed.lineStyle(1, 0xd6a45a, 0.18).strokeRect(creditX - 12, creditY - 14, 380, 100);
    txt(this, creditX, creditY, 'مستوحاة من لعبة حرب امبابة الأصلية',
      14, '#b3a795', { originX: 0 }).setDepth(6);
    const madeBy = txt(this, creditX, creditY + 24, 'أعاد بناءها',
      15, '#b3a795', { originX: 0 }).setDepth(6);
    // the name is credit, not a link: he asked for the twitter link to go
    const who = txt(this, creditX + madeBy.width + 6, creditY + 24, 'Abdelrhman Ali',
      15, '#f0d79a', { originX: 0 }).setDepth(7);
    const dot = txt(this, who.x + who.width + 3, creditY + 24, '·', 15, '#8d8477', { originX: 0 }).setDepth(6);
    const ig = txt(this, dot.x + 9, creditY + 24, '@abdelrhman_ali_official', 14, '#f0d79a', { originX: 0 }).setDepth(7);
    ig.setInteractive({ useHandCursor: true });
    ig.on('pointerover', () => ig.setColor('#fff0cf'));
    ig.on('pointerout', () => ig.setColor('#e8c98a'));
    ig.on('pointerup', () => window.open('https://www.instagram.com/abdelrhman_ali_official/', '_blank', 'noopener'));
    txt(this, creditX, creditY + 50, 'الأصوات والموسيقى: أحمد علي — حرب امبابة ٢٠٠٥',
      13, '#a2968a', { originX: 0 }).setDepth(6);
    // the run's own bed is somebody's recording, credited where it is heard
    txt(this, creditX, creditY + 72, 'موسيقى الشارع: Arab Instruments · CC BY 3.0',
      13, '#d9c49a', { originX: 0 }).setDepth(6);

    this.khaya(0, GAME_H - 26, GAME_W, 26);
    this.khaya(0, 0, GAME_W, 26);

    // ---- sand in the air ----------------------------------------------
    this.sand = this.add.particles(0, 0, 'spark', {
      x: { min: -40, max: GAME_W + 40 }, y: { min: 0, max: GAME_H },
      lifespan: { min: 2600, max: 5200 },
      speedX: { min: -70, max: -18 }, speedY: { min: -8, max: 12 },
      scale: { start: 0.42, end: 0.1 }, alpha: { start: 0.32, end: 0 },
      quantity: 1, frequency: 90, blendMode: 'ADD'
    }).setDepth(7);

    // the lead tag and the key line both promise Enter; nothing was listening for
    // it, so Enter did nothing on this screen
    this.input.keyboard.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard.on('keydown-ESC', () => { if (this._panel) { this._panel.destroy(); this._panel = null; } });
    this.input.once('pointerdown', () => this.music());
    this.music();
    this.loadGameAssets();
    // a capture-only way in: ?m=alex:3 drops straight into that mission once the
    // street is loaded. Without the parameter nothing here runs, a bad value is
    // ignored, and a normal player never sees a difference.
    const cap = (() => {
      try {
        const qs = new URLSearchParams(window.location.search);
        // a room link wins: a co-op invite must never be hijacked by a capture link
        if (qs.get('room')) return null;
        const v = qs.get('m');
        if (!v) return null;
        const parts = v.split(':');
        const list = (typeof MISSION_CITIES !== 'undefined' && MISSION_CITIES) || [];
        const c = list.find((x) => x.id === parts[0]);
        const i = parseInt(parts[1], 10);
        if (!c || !c.missions || !c.missions[i]) return null;
        // &bosshp=N drops the boss's health for that fight and nothing else: a
        // recorder's session dies after two minutes and a 45 hit boss cannot be
        // killed in one take on a box running four frames a second. A bad value
        // is ignored, and without the parameter the fight is exactly as shipped.
        const bh = parseInt(qs.get('bosshp'), 10);
        return { city: c, def: c.missions[i], index: i, flat: list.indexOf(c) * 4 + i,
          skipToBoss: qs.get('boss') === '1',
          bossHp: (bh > 0 && bh <= 999) ? bh : 0 };
      } catch (e) { return null; }
    })();
    if (cap) {
      const go = () => {
        if (!this.ready) { this.time.delayedCall(150, go); return; }
        veilOut(this, 160);
        this.time.delayedCall(200, () => this.scene.start('Game', { mission: cap }));
      };
      this.time.delayedCall(300, go);
    }

    // A shared link is a seat, not a homepage: the friend who taps it should land
    // in the room already trying to connect, instead of on a menu he has to read
    // and a button he has to find. The room reads the code back off the URL.
    // a shared link is a seat: land the friend in the room, connecting, not on a menu
    const invite = (typeof coopRoomFromUrl === 'function') ? coopRoomFromUrl() : '';
    if (invite) {
      veilOut(this, 240);
      this.time.delayedCall(300, () => this.scene.start('Lobby', { code: invite, host: false }));
    }
  }

  /* ---- where the run starts: every street reached stays open ---- */
  buildStagePicker() {
    // every street is open from the first launch: no chip is locked any more
    this.startStage = 0;
    const y = 664, w = 104, h = 40, gap = 10, right = 920;
    const chips = [];
    // The caption used to sit bare at y 562: the kerb stripes in the art ran
    // straight through the letters and the chip row's border clipped its bottom.
    // It now has its own plate, in the gap between the last menu row and the row.
    const capY = 590, capH = 22;
    const capT = UI.text(this, 0, 0, 'ابدأ من', { size: T.f.caption, color: '#e9d7b6' });
    const capW = Math.round(capT.width) + 16;
    const capG = this.add.graphics().setDepth(5);
    capG.fillStyle(0x000000, 0.45).fillRect(right - capW + 3, capY - capH / 2 + 3, capW, capH);
    capG.fillStyle(0x4a5433, 0.97).fillRect(right - capW, capY - capH / 2, capW, capH);
    capG.lineStyle(1.4, 0x8d7444, 0.8).strokeRect(right - capW, capY - capH / 2, capW, capH);
    capT.setPosition(right - 8, capY).setDepth(6);
    // sequential unlocking, as he wants it: a street on the start screen stays
    // locked until the one before it has been cleared. embaba.unlocked is the
    // highest street index the player has reached, written by game.js on a clear.
    let reached = 0;
    try { reached = +(localStorage.getItem('embaba.unlocked') || 0) || 0; } catch (e) {}
    LEVELS.forEach((L, i) => {
      const x = right - w / 2 - i * (w + gap);
      const open = i <= reached;
      const c = this.add.container(x, y).setDepth(6);
      const g = this.add.graphics();
      const t = this.add.text(0, 0, L.name, {
        fontFamily: FONT_UI, fontSize: '14px', color: '#f4e2bd', rtl: true
      }).setOrigin(0.5);
      c.add([g, t]);
      const draw = (sel) => {
        g.clear();
        g.fillStyle(0x000000, 0.42).fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
        g.fillStyle(sel ? 0x6a5223 : 0x4a5433, open ? 0.96 : 0.5).fillRect(-w / 2, -h / 2, w, h);
        g.lineStyle(sel ? 2.4 : 1.6, sel ? 0xf3d18a : 0x8d7444, open ? 0.95 : 0.35)
          .strokeRect(-w / 2, -h / 2, w, h);
        if (sel) g.fillStyle(0xf3d18a, 1).fillRect(-w / 2, -h / 2, w, 3);
        if (!open) {
          // a lock drawn as a shape: the UI font has no padlock glyph
          g.fillStyle(0x9aa392, 0.8).fillRoundedRect(-w / 2 + 9, -4, 9, 8, 1.5);
          g.lineStyle(1.5, 0x9aa392, 0.8);
          g.beginPath(); g.arc(-w / 2 + 13.5, -5, 3.2, Math.PI, 0); g.strokePath();
        }
        t.setColor(open ? (sel ? '#fff3d6' : '#e6d3b3') : '#7d7468');
      };
      if (open) {
        // the art stays 40 tall; the thumb gets 52. A 22px-tall label on a phone
        // is hittable but not comfortable, and these are the chips he presses
        c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -(h + 12) / 2, w, h + 12),
          Phaser.Geom.Rectangle.Contains);
        c.on('pointerup', () => {
          this.startStage = i;
          chips.forEach((ch, j) => ch.draw(j === i));
          this.sound.play('sfx_buttondown', { volume: 0.3 });
        });
      }
      chips.push({ draw });
      draw(i === this.startStage);
    });
  }

  khaya(x, y, w, h) {
    this.add.tileSprite(x, y, w, h, 'khaya').setOrigin(0).setDepth(8).setAlpha(0.9);
  }

  buildBackdrop() {
    // the new streets, not the 2005 backdrop: one of his own plates, panning slowly
    const pan = this.add.image(0, 0, 'title_pan').setOrigin(0).setDepth(1);
    pan.setScale(GAME_H / pan.height);
    const room = Math.max(0, pan.displayWidth - GAME_W);
    pan.x = -room * 0.5;
    this.tweens.add({ targets: pan, x: -room, duration: 46000, yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut' });
    this.pan = pan;

    // the plates carry their own light: no full-frame bed, the street stays bright

    // readability scrim: the art is busy, so the UI column gets a soft dark bed
    // the menu column needs a solid bed now that a real street sits behind it
    // a smooth canvas gradient, not stacked strips (strips band the sky)
    // the bed belongs behind the column, which now sits on the right: it used to
    // be anchored left and was burying the street art the screen is built around
    sideScrimTexture(this, 'scrimTitle', 760, GAME_H, 0.55);
    this.add.image(GAME_W, 0, 'scrimTitle').setOrigin(1, 0).setFlipX(true).setDepth(4);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0a0806, 0.03).setOrigin(0).setDepth(4);

    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(9).setDisplaySize(GAME_W, GAME_H).setAlpha(0.5);
    if (!this.textures.exists('grainFull')) {
      Art.canvas(this, 'grainFull', GAME_W, GAME_H, (ctx, W, H) => {
        const src = this.textures.get('grain').getSourceImage();
        ctx.fillStyle = ctx.createPattern(src, 'repeat');
        ctx.fillRect(0, 0, W, H);
      });
    }
    this.add.image(0, 0, 'grainFull').setOrigin(0).setDepth(10).setAlpha(0.09);
  }

  update() {}

  music() {
    if (this._mus) return;
    // the loader may already have started the loop on its tap; never double it
    const live = this.game.registry.get('music');
    if (live) { this.tweens.add({ targets: live, volume: 0.16, duration: 900 }); return; }
    // on a slow line the theme can still be on the wire when the menu appears.
    // Asking for a sound that is not decoded yet throws, and an exception thrown
    // from scene create takes the whole render loop down with it, so wait for it.
    if (!this.cache.audio.exists('mus_street-loop')) {
      if (this._musWait) return;
      this._musWait = true;
      let tries = 0;
      const t = this.time.addEvent(500, () => {
        if (this.cache.audio.exists('mus_street-loop')) { t.remove(false); this._musWait = false; this.music(); }
        else if (++tries > 40) { t.remove(false); this._musWait = false; }
      }, null, -1);
      return;
    }
    this._mus = true;
    try {
      if (this.sound.context && this.sound.context.state === 'suspended') this.sound.context.resume();
      const snd = this.sound.add('mus_street-loop', { loop: true, volume: 0 });
      if (!snd || !snd.play) return;
      snd.play();
      if (localStorage.getItem('embaba.music') !== '0')
        this.tweens.add({ targets: snd, volume: 0.16, duration: 2200 });
      this.game.registry.set('music', snd);
      if (this.game.registry.get('muted')) snd.setVolume(0);
    } catch (e) { this._mus = false; }
  }

  /* --- reusable button ------------------------------------------------ */
  button(x, y, w, h, label, onClick, primary) {
    const c = this.add.container(x, y).setDepth(6);
    const g = this.add.graphics();
    const draw = (hover) => {
      g.clear();
      g.fillStyle(primary ? 0x2a1a0c : 0x14171d, hover ? 0.96 : 0.86);
      g.fillRoundedRect(-w, -h / 2, w, h, 8);
      g.lineStyle(hover ? 2 : 1.4, primary ? 0xf0c878 : 0xd6a45a, hover ? 0.95 : 0.45);
      g.strokeRoundedRect(-w, -h / 2, w, h, 8);
      if (hover) {
        g.fillStyle(0xd6a45a, 0.10);
        g.fillRoundedRect(-w, -h / 2, w, h, 8);
      }
      // small arrow on the right edge
      g.fillStyle(primary ? 0xf0c878 : 0xd6a45a, hover ? 0.95 : 0.4);
      g.fillTriangle(-14, -7, -14, 7, -4, 0);
    };
    draw(false);
    const t = this.add.text(-24, 0, label, {
      fontFamily: FONT_UI, fontSize: '25px', color: primary ? '#f7e7c6' : '#d8cbb6',
      fontStyle: 'bold', rtl: true
    }).setOrigin(1, 0.5);
    c.add([g, t]);
    const zone = this.add.zone(-w / 2, 0, w, h).setInteractive({ useHandCursor: true });
    c.add(zone);
    zone.on('pointerover', () => { draw(true); this.sound.play('sfx_buttonup', { volume: 0.25 }); });
    zone.on('pointerout', () => draw(false));
    zone.on('pointerdown', () => {
      this.sound.play('sfx_buttondown', { volume: 0.4 });
      this.tweens.add({ targets: c, scaleX: 0.97, scaleY: 0.97, duration: 70, yoyo: true });
      onClick();
    });
    return c;
  }

  panel(title, lines, wide) {
    if (this._panel) this._panel.destroy();
    const W = wide || 760, H = 90 + lines.length * 34;
    const c = this.add.container(GAME_W / 2, GAME_H / 2).setDepth(30);
    const bg = this.add.rectangle(0, 0, W, H, 0x0d1015, 0.97).setStrokeStyle(1.5, 0xd6a45a, 0.5);
    c.add(bg);
    c.add(this.add.tileSprite(0, -H / 2 + 13, W, 26, 'khaya').setOrigin(0.5).setAlpha(0.85));
    c.add(this.add.text(0, -H / 2 + 52, title, {
      fontFamily: FONT_DISP, fontSize: '38px', color: '#f0c878', rtl: true
    }).setOrigin(0.5));
    lines.forEach((ln, i) => {
      c.add(this.add.text(W / 2 - 40, -H / 2 + 96 + i * 34, ln, {
        fontFamily: FONT_UI, fontSize: '19px', color: '#cfc2ad', fontStyle: 'bold', rtl: true, align: 'right'
      }).setOrigin(1, 0));
    });
    const close = this.add.text(-W / 2 + 40, -H / 2 + 52, '×', {
      fontFamily: FONT_UI, fontSize: '34px', color: '#d6a45a'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => { this.sound.play('sfx_buttondown'); c.destroy(); this._panel = null; });
    c.add(close);
    c.setScale(0.92).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    this._panel = c;
    return c;
  }

  showControls() {
    this.panel('التحكم', [
      'الكيبورد:  A / D  أو  ← / →  لتحريك المدرعة،  مسافة للضرب',
      'الماوس:  حرّكه عشان تصوّب المدفع، واضغط بالكليك تضرب',
      'الموبايل:  إيد شمال تحرّك، وإيد يمين تصوّب وتضرب تلقائي',
      'P للإيقاف المؤقت · M للصوت · R لإعادة المحاولة'
    ], 860);
  }

  showAbout() {
    // The panel has to say what the game is now, not only credit the original:
    // six cities and 24 missions, the five-street campaign, the room, and the
    // controls. Lines are short so the whole thing fits a phone without scrolling
    // or shrinking the type below the rest of the menu.
    const lines = [
      'ست مدن و٢٤ مهمة على خريطة مصر',
      'ومسار حرب من خمس شوارع وزعيم في آخرها',
      'العب مع صاحبك في نفس الشارع بكود أو لينك',
      'A و D للحركة، الماوس للتصويب، مسافة للضرب',
      'وعلى الموبايل: إيد تحرّك وإيد تضرب',
      'الأصل ٢٠٠٥ لأحمد علي ستوديو، والصور منه',
      'الشوارع والقهاوي والتكاتك مرسومة من الأول',
      ''
    ];
    const c = this.panel('عن اللعبة', lines, 760);
    const H = 90 + lines.length * 34;
    const a = this.add.text(0, -H / 2 + 96 + (lines.length - 1) * 34, 'التفاصيل الكاملة عن اللعبة ←', {
      fontFamily: FONT_UI, fontSize: '20px', color: '#9fd3b8', fontStyle: 'bold', rtl: true
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    a.on('pointerover', () => a.setColor('#d6f5c8'));
    a.on('pointerout', () => a.setColor('#9fd3b8'));
    a.on('pointerup', () => { try { this.sound.play('sfx_buttondown'); } catch (e) {} window.open('./about', '_blank', 'noopener'); });
    c.add(a);
  }

  /* the street loads behind the menu, so tapping ابدأ الحرب drops straight
     into a ready level instead of staring at a bar */
  loadGameAssets() {
    this.ready = false;
    // the load line used to sit at y 486, which is inside the utility tile row:
    // «الشارع جاهز» drew straight over المهمات. It now shares the picker line,
    // to the left of the «ابدأ من» tag.
    this.loadProgress = UI.text(this, 920, 612, 'بحمّل الشارع… ٠٪',
      { size: T.f.caption, color: '#b7a68c', originX: 1, depth: 6 });
    queueGameAssets(this);
    if (!this.load.list.size) {
      this.ready = true;
      this.loadProgress.destroy();
      return;
    }
    this.load.on('progress', (p) => {
      if (this.loadProgress) this.loadProgress.setText('بحمّل الشارع… ' + Math.round(p * 100) + '٪');
    });
    this.load.once('complete', () => {
      this.ready = true;
      if (this.loadProgress) {
        this.loadProgress.setText('الشارع جاهز');
        this.tweens.add({ targets: this.loadProgress, alpha: 0, delay: 700, duration: 600 });
      }
      if (this._pendingStart) this.startGame();
    });
    this.load.start();
    // and the menu never waits on it: after twelve seconds the game starts on
    // whatever arrived, and the rest keeps filling in behind the level
    this.time.delayedCall(12000, () => {
      if (!this.ready) {
        this.ready = true;
        if (this.loadProgress) this.loadProgress.setText('الشارع جاهز');
        if (this._pendingStart) this.startGame();
      }
    });
  }

  openMissions() {
    this.sound.play('sfx_buttondown');
    veilOut(this, 260);
    this.time.delayedCall(280, () => this.scene.start('Map'));
  }

  openCoop() {
    this.sound.play('sfx_buttondown');
    veilOut(this, 260);
    this.time.delayedCall(280, () => this.scene.start('Lobby', { host: true }));
  }


  openTank() {
    this.sound.play('sfx_buttondown');
    veilOut(this, 260);
    this.time.delayedCall(280, () => this.scene.start('Select', { level: 0, fromMenu: true }));
  }

  startGame() {
    if (this._starting) return;
    if (!this.ready) {
      // the tap still counts: it starts the music and queues the drop-in
      this._pendingStart = true;
      this.music();
      if (this.loadProgress) this.loadProgress.setText('استنى ثانية… الشارع بيخلص');
      return;
    }
    this._starting = true;
    this.sound.play('sfx_buttondown');
    const mus = this.game.registry.get('music');
    if (mus) this.tweens.add({ targets: mus, volume: 0.07, duration: 700 });
    veilOut(this, 300);
    // a player who has already picked a tank goes straight to the street: the
    // picker is his screen and it stays, but it is not a gate. A first-timer
    // still meets it once, and can change the tank from الدبابة afterwards.
    let picked = null;
    try { picked = localStorage.getItem('embaba.skin'); } catch (e) {}
    const level = this.startStage || 0;
    if (picked) {
      this.registry.set('skin', picked);
      this.time.delayedCall(340, () => this.scene.start('Game', { level }));
    } else {
      this.time.delayedCall(340, () => this.scene.start('Select', { level }));
    }
  }
}
