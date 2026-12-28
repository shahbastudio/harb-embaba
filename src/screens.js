/* ==========================================================================
   حرب إمبابة — الشاشات: كل شاشة ليها مادتها وحركتها
   Four screens, four materials, no shared template:
     pause   — a stencilled order slip, olive field, rubber stamp
     clear   — a riveted steel plate, stage name as the headline
     win     — a victory poster, record stamp that slams down
     lose    — a cracked charcoal plate, red only, wreck silhouette
   Plus the boss arrival banner: «الزعيم جااااااااي».
   ========================================================================== */
'use strict';

const SC = {
  // the game's own palette, taken from the poster and the street
  olive: 0x3f4a2a, oliveDk: 0x2a3120, oliveLt: 0x5a6640,
  sand: 0xc9a86a, sandDk: 0x8d7444, cream: '#f4e6cf',
  hazard: 0xe8b62a, ink: 0x14140e,
  red: 0xb3352a, redHi: '#e8624a', redLt: 0xd9482f,
  steel: 0x6b6f63, steelDk: 0x33362f,
  gold: '#f0c878', goldHex: 0xd6a45a
};

/* diagonal hazard stripes into a Graphics */
SC.hazard = function (g, x, y, w, h, stripe, colA, colB) {
  stripe = stripe || 18;
  g.fillStyle(colA === undefined ? SC.hazard : colA, 1).fillRect(x, y, w, h);
  g.fillStyle(colB === undefined ? SC.ink : colB, 1);
  for (let i = -h; i < w + h; i += stripe * 2) {
    g.beginPath();
    g.moveTo(x + i, y + h); g.lineTo(x + i + stripe, y + h);
    g.lineTo(x + i + stripe + h, y); g.lineTo(x + i + h, y);
    g.closePath(); g.fillPath();
  }
};

/* four rivets, so a plate reads as a plate */
SC.rivets = function (g, x, y, w, h, col) {
  const c = col === undefined ? 0x2a3120 : col;
  [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]
    .forEach(([rx, ry]) => {
      g.fillStyle(0x000000, 0.35).fillCircle(rx + 1.5, ry + 2, 6);
      g.fillStyle(c, 1).fillCircle(rx, ry, 6);
      g.fillStyle(0xffffff, 0.22).fillCircle(rx - 1.6, ry - 1.8, 2.2);
    });
};

/* a torn / cut paper edge */
SC.tornEdge = function (g, x, y, w, teeth, col) {
  g.fillStyle(col, 1);
  const step = w / teeth;
  for (let i = 0; i < teeth; i++) {
    const x0 = x + i * step;
    g.beginPath();
    g.moveTo(x0, y); g.lineTo(x0 + step * 0.5, y - 9); g.lineTo(x0 + step, y);
    g.closePath(); g.fillPath();
  }
};

/* a stencilled plate button: sand or olive, never the shared navy pill */
SC.btn = function (scene, o) {
  const w = o.w || 240, h = o.h || 56;
  const c = scene.add.container(o.x || 0, o.y || 0);
  const g = scene.add.graphics();
  const draw = (hover) => {
    g.clear();
    g.fillStyle(0x000000, 0.38).fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
    if (o.primary) {
      g.fillStyle(hover ? 0xd9b878 : SC.sand, 1).fillRect(-w / 2, -h / 2, w, h);
      g.lineStyle(2, 0x6b5527, 0.9).strokeRect(-w / 2, -h / 2, w, h);
      g.fillStyle(0xffffff, 0.28).fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, 3);
    } else {
      const base = o.fill === undefined ? SC.olive : o.fill;
      g.fillStyle(hover ? base + 0x0a0a0a : base, 0.96).fillRect(-w / 2, -h / 2, w, h);
      g.lineStyle(2, o.line === undefined ? SC.sand : o.line, 0.7).strokeRect(-w / 2, -h / 2, w, h);
    }
  };
  draw(false);
  c.add(g);
  const t = scene.add.text(0, 1, o.label, {
    fontFamily: FONT_DISP, fontSize: (o.size || 28) + 'px', rtl: true,
    color: o.primary ? '#20220f' : SC.cream
  }).setOrigin(0.5);
  c.add(t);
  if (o.sub) {
    t.setY(-h / 8);
    c.add(scene.add.text(0, h / 5, o.sub, {
      fontFamily: FONT_UI, fontSize: (o.subSize || 14) + 'px', rtl: true,
      color: o.primary ? '#4a3a12' : '#cfc2a4'
    }).setOrigin(0.5));
  }
  const hit = scene.add.rectangle(0, 0, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => draw(true));
  hit.on('pointerout', () => draw(false));
  hit.on('pointerdown', () => { c.y += 2; });
  hit.on('pointerup', () => { c.y -= 2; if (o.onClick) o.onClick(); });
  c.add(hit);
  c.btn = { setEnabled: () => {} };
  c.label = t;
  return c;
};

/* ---------------------------------------------------------- stencil plate entry
   The title column's entry: a cut steel tag, not a rectangle. Two corners are
   chamfered, the leading (right) edge carries the entry's own accent bar, an
   inset keyline reads as stamped metal, and an arrow at the tail points into the
   screen. The lead entry gets a hazard band. Labels are set in the display face.
   Same call shape as SC.btn, returns the container. */
SC.plateBtn = function (scene, o) {
  const w = o.w || 348, h = o.h || 56;
  const ch = o.chamfer === undefined ? Math.round(Math.min(18, h * 0.28)) : o.chamfer;
  const c = scene.add.container(o.x || 0, o.y || 0);
  const g = scene.add.graphics();
  let state = 'idle';
  const poly = (inset) => {
    const i = inset || 0, W = w - i * 2, H = h - i * 2, x0 = -w / 2 + i, y0 = -h / 2 + i;
    const k = Math.max(2, ch - i);
    return [
      new Phaser.Geom.Point(x0 + k, y0),
      new Phaser.Geom.Point(x0 + W, y0),
      new Phaser.Geom.Point(x0 + W, y0 + H - k),
      new Phaser.Geom.Point(x0 + W - k, y0 + H),
      new Phaser.Geom.Point(x0, y0 + H),
      new Phaser.Geom.Point(x0, y0 + k)
    ];
  };
  const draw = () => {
    const hot = state === 'hover' || state === 'focus';
    const down = state === 'press';
    g.clear();
    // the tag's shadow, off the same outline so the cut corners read
    g.fillStyle(0x000000, 0.45); g.fillPoints(poly(0).map(p => new Phaser.Geom.Point(p.x + 5, p.y + 6)), true);
    // the tag itself
    g.fillStyle(hot ? (o.fillHot === undefined ? o.fill : o.fillHot) : o.fill, o.alpha === undefined ? 0.97 : o.alpha);
    g.fillPoints(poly(0), true);
    // brushed top half
    g.fillStyle(0xffffff, down ? 0.03 : 0.07);
    g.fillRect(-w / 2 + ch + 2, -h / 2 + 2, w - ch - 12, Math.round(h * 0.36));
    // accent bar down the leading edge
    g.fillStyle(o.accent, hot ? 1 : 0.9);
    g.fillRect(w / 2 - 8, -h / 2 + 3, 6, h - ch - 6);
    // hazard band across the top of the lead entry
    if (o.hazard) SC.hazard(g, -w / 2 + ch + 2, -h / 2 + 2, w - ch - 16, 11, 13, 0xe8b62a, 0x2a1d08);
    // the active entry is marked by a glow ring and a lit arrow, not by a
    // different fill: the plate lifts off the street when the pointer is on it
    if (hot) {
      g.lineStyle(5, o.accent, 0.22);
      g.strokePoints(poly(-4), true, true);
      g.fillStyle(o.accent, 0.16);
      g.fillPoints(poly(-4), true);
    }
    // outline + stamped keyline
    g.lineStyle(hot ? 2.8 : 2, o.accent, hot ? 1 : 0.72);
    g.strokePoints(poly(0), true, true);
    g.lineStyle(1, o.accent, hot ? 0.4 : 0.22);
    g.strokePoints(poly(6), true, true);
    // arrow at the tail, pointing the way the entry goes
    g.fillStyle(o.accent, hot ? 1 : 0.75);
    const ax = -w / 2 + 30;
    g.fillTriangle(ax + 11, -10, ax + 11, 10, ax - 3, 0);
    if (o.rivets) {
      [[-w / 2 + 22, -h / 2 + 18], [-w / 2 + 22, h / 2 - 18]].forEach(([rx, ry]) => {
        g.fillStyle(0x000000, 0.4).fillCircle(rx + 1, ry + 1.5, 4.5);
        g.fillStyle(o.accent, 0.85).fillCircle(rx, ry, 4.5);
        g.fillStyle(0xffffff, 0.25).fillCircle(rx - 1.2, ry - 1.4, 1.6);
      });
    }
  };
  draw();
  c.add(g);
  const tx = w / 2 - 24;
  const t = scene.add.text(tx, o.sub ? -h * 0.14 : 1, o.label, {
    fontFamily: FONT_DISP, fontSize: (o.size || 26) + 'px', rtl: true,
    color: o.textColor || SC.cream
  }).setOrigin(1, 0.5);
  if (o.textShadow) t.setShadow(0, 2, o.textShadow, 4, false, true);
  c.add(t);
  if (o.sub) {
    c.add(scene.add.text(tx, h * 0.26, o.sub, {
      fontFamily: FONT_UI, fontSize: (o.subSize || 13) + 'px', rtl: true,
      color: o.subColor || '#bdb096'
    }).setOrigin(1, 0.5));
  }
  const hit = scene.add.rectangle(0, 0, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
  const set = (st) => {
    if (st === state) return;
    state = st; draw();
    scene.tweens.add({ targets: c, x: (o.x || 0) + (st === 'press' ? 2 : st === 'hover' || st === 'focus' ? -6 : 0),
      duration: 90, ease: 'Quad.easeOut' });
    if (st === 'hover' || st === 'focus') { try { scene.sound.play('sfx_buttonup', { volume: 0.14 }); } catch (e) {} }
  };
  hit.on('pointerover', () => set('hover'));
  hit.on('pointerout', () => set('idle'));
  hit.on('pointerdown', () => set('press'));
  hit.on('pointerup', () => { set('hover'); if (o.onClick) o.onClick(); });
  c.add(hit);
  c.label = t;
  return c;
};

/* Fullscreen, as a real control: a tap target in the top corner, the same in the
   street, the room and the menu. It was only ever an F key, which a phone has no
   way to press. */
SC.fullscreenBtn = function (scene, x, y) {
  const c = scene.add.container(x, y).setDepth(60);
  const g = scene.add.graphics();
  const label = scene.add.text(0, 34, 'ملء الشاشة', {
    fontFamily: FONT_UI, fontSize: '11px', rtl: true, color: '#e8dcc2'
  }).setOrigin(0.5).setAlpha(0).setDepth(61);
  c.add(label);
  let hot = false, refused = false;
  // the control has to say what state the screen is in, so the plate fills with
  // gold when the browser really is in fullscreen and the icon inverts with it
  const draw = () => {
    const on = fsIsOn();
    g.clear();
    g.fillStyle(0x000000, 0.42).fillRect(-23, -23, 46, 46);
    g.fillStyle(on ? 0xe8c9a0 : 0x1a2119, on ? 1 : (hot ? 0.95 : 0.82));
    g.fillRect(-21, -21, 42, 42);
    g.lineStyle(1.8, refused ? 0xd9482f : (on ? 0x6b5527 : (hot ? 0xf0c878 : 0x8d7444)), 0.95);
    g.strokeRect(-21, -21, 42, 42);
    if (on) g.lineStyle(1, 0x6b5527, 0.45).strokeRect(-17, -17, 34, 34);
    const col = on ? 0x2a1d08 : (hot ? 0xf0c878 : 0xe8dcc2), L = 9, o = 11;
    g.lineStyle(2.4, col, 1);
    [[-o, -o, 1, 1], [o, -o, -1, 1], [-o, o, 1, -1], [o, o, -1, -1]].forEach(([px, py, ax, ay]) => {
      g.lineBetween(px, py, px + L * ax, py);
      g.lineBetween(px, py, px, py + L * ay);
    });
  };
  draw();
  c.add(g);
  const flash = (msg) => {
    refused = true; draw();
    label.setText(msg).setAlpha(1);
    scene.time.delayedCall(1800, () => { refused = false; draw(); label.setAlpha(0); });
  };
  const hit = scene.add.rectangle(0, 0, 46, 46, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
  hit.on('pointerover', () => { hot = true; draw(); });
  hit.on('pointerout', () => { hot = false; draw(); });
  hit.on('pointerup', () => {
    try { if (scene.sound) scene.sound.play('sfx_buttondown'); } catch (e) {}
    try {
      // the document goes fullscreen, not the canvas: the chat lives in HTML
      // outside the canvas and vanishes when only the canvas is fullscreen
      if (fsIsOn()) { fsExit(); return; }
      const r = fsRequest();
      if (typeof fsLockLandscape === 'function') fsLockLandscape();
      if (r && typeof r.catch === 'function') r.catch(() => flash('المتصفح رفض ملء الشاشة'));
      if (document.fullscreenEnabled === false) flash('المتصفح رفض ملء الشاشة');
    } catch (e) { flash('المتصفح رفض ملء الشاشة'); }
  });
  c.add(hit);
  const sync = () => draw();
  scene.scale.on('enterfullscreen', sync);
  scene.scale.on('leavefullscreen', sync);
  // the document is what goes fullscreen now, so its event is the one that tells
  // the button what to draw
  document.addEventListener('fullscreenchange', sync);
  scene.events.once('shutdown', () => {
    scene.scale.off('enterfullscreen', sync);
    scene.scale.off('leavefullscreen', sync);
    document.removeEventListener('fullscreenchange', sync);
  });
  return c;
};

/* stencilled menu plate — right-anchored, same API as UI.button */
SC.menuBtn = function (scene, o) {
  const w = o.w || 348, h = o.h || 58;
  const c = scene.add.container(o.x, o.y);
  const g = scene.add.graphics();
  let state = 'idle';
  const draw = () => {
    const hot = state === 'hover' || state === 'focus';
    const down = state === 'press';
    g.clear();
    g.fillStyle(0x000000, 0.42).fillRect(-w + 5, -h / 2 + 6, w, h);
    if (o.primary) {
      g.fillStyle(hot ? 0xdcbb7c : SC.sand, 1).fillRect(-w, -h / 2, w, h);
      g.fillStyle(0xffffff, 0.3).fillRect(-w + 2, -h / 2 + 2, w - 4, 3);
      g.lineStyle(2, 0x6b5527, 0.95).strokeRect(-w, -h / 2, w, h);
      g.fillStyle(0x6b5527, 1).fillRect(-w, -h / 2, 9, h);
    } else {
      g.fillStyle(hot ? SC.oliveLt : SC.olive, 0.95).fillRect(-w, -h / 2, w, h);
      g.lineStyle(2, hot ? SC.sand : SC.sandDk, hot ? 0.95 : 0.55).strokeRect(-w, -h / 2, w, h);
      g.fillStyle(hot ? SC.sand : SC.sandDk, 1).fillRect(-w, -h / 2, 6, h);
    }
    // chevron at the right end, pointing into the plate
    g.fillStyle(o.primary ? 0x20220f : (hot ? 0xf4e6cf : 0x8d7444), down ? 0.6 : 1);
    g.fillTriangle(-26, -9, -26, 9, -12, 0);
  };
  draw();
  c.add(g);
  const t = scene.add.text(-w + 30, o.sub ? -4 : 1, o.label, {
    fontFamily: FONT_DISP, fontSize: (o.labelSize || 28) + 'px', rtl: true,
    color: o.primary ? '#20220f' : SC.cream
  }).setOrigin(0, 0.5);
  c.add(t);
  if (o.sub) {
    c.add(scene.add.text(-w + 30, 18, o.sub, {
      fontFamily: FONT_DISP, fontSize: '14px', color: o.primary ? '#5a4a22' : '#9a917e'
    }).setOrigin(0, 0.5));
  }
  const zone = scene.add.zone(-w / 2, 0, w, h).setInteractive({ useHandCursor: true });
  c.add(zone);
  const set = (st) => {
    if (st === state) return;
    state = st; draw();
    scene.tweens.add({ targets: c, x: o.x + (st === 'press' ? -3 : st === 'hover' || st === 'focus' ? -6 : 0),
      duration: 90, ease: 'Quad.easeOut' });
  };
  zone.on('pointerover', () => { set('hover'); scene.sound.play('sfx_buttonup', { volume: 0.16 }); });
  zone.on('pointerout', () => set('idle'));
  zone.on('pointerdown', () => { set('press'); scene.sound.play('sfx_buttondown', { volume: 0.32 }); });
  zone.on('pointerup', () => { set('hover'); if (o.onClick) o.onClick(); });
  return {
    container: c, set, zone,
    focus: () => set('focus'), blur: () => set('idle'),
    press: () => { set('press'); scene.time.delayedCall(90, () => set('idle')); if (o.onClick) o.onClick(); }
  };
};

/* ------------------------------------------------------------------ pause */
SC.pause = function (scene, opts) {
  const W = GAME_W, H = GAME_H;
  const box = scene.add.container(0, 0).setDepth(40).setAlpha(0).setVisible(false);
  box.add(scene.add.rectangle(0, 0, W, H, 0x0a0b08, 0.42).setOrigin(0));

  const cw = 620, ch = 430, cx = W / 2, cy = H / 2 - 10;
  const slip = scene.add.container(cx, cy).setAngle(-1.2);

  const g = scene.add.graphics();
  // olive field with a sand border and a torn top edge
  g.fillStyle(SC.oliveDk, 0.98).fillRect(-cw / 2 + 8, -ch / 2 + 8, cw, ch);
  g.fillStyle(0x5b6a3e, 1).fillRect(-cw / 2, -ch / 2, cw, ch);
  g.lineStyle(2, SC.sandDk, 0.9).strokeRect(-cw / 2, -ch / 2, cw, ch);
  SC.tornEdge(g, -cw / 2, -ch / 2, cw, 26, SC.olive);
  SC.hazard(g, -cw / 2, ch / 2 - 26, cw, 26, 20);
  SC.rivets(g, -cw / 2 + 6, -ch / 2 + 6, cw - 12, ch - 12, SC.sandDk);
  slip.add(g);

  slip.add(scene.add.text(-cw / 2 + 34, -ch / 2 + 40, 'أمر وقف النار', {
    fontFamily: FONT_UI, fontSize: '17px', color: '#d8c9a4', rtl: true, fontStyle: 'bold'
  }).setOrigin(0, 0).setAlpha(0.85));
  slip.add(scene.add.text(cw / 2 - 34, -ch / 2 + 40, 'ميدان إمبابة · ٢٠٠٥', {
    fontFamily: FONT_UI, fontSize: '15px', color: '#b8ab8c', rtl: true
  }).setOrigin(1, 0));

  const head = scene.add.text(0, -ch / 2 + 96, 'توقّف', {
    fontFamily: FONT_DISP, fontSize: '104px', color: SC.cream, rtl: true,
    stroke: '#1b1d13', strokeThickness: 10
  }).setOrigin(0.5);
  head.setShadow(0, 8, '#000', 18, true, true);
  slip.add(head);

  slip.add(scene.add.text(0, -ch / 2 + 176, 'اللعبة مستنية إشارة منك', {
    fontFamily: FONT_UI, fontSize: '19px', color: '#cbbd9c', rtl: true
  }).setOrigin(0.5));

  // the rubber stamp, landed across the slip
  const stamp = scene.add.container(-150, 44).setAngle(-13);
  const sg = scene.add.graphics();
  sg.lineStyle(4, 0xd9482f, 0.92).strokeRoundedRect(-96, -30, 192, 60, 6);
  sg.lineStyle(1.5, 0xd9482f, 0.6).strokeRoundedRect(-90, -24, 180, 48, 4);
  stamp.add(sg);
  stamp.add(scene.add.text(0, 0, 'إيقاف مؤقت', {
    fontFamily: FONT_DISP, fontSize: '34px', color: SC.redHi, rtl: true
  }).setOrigin(0.5));
  slip.add(stamp);

  const resume = SC.btn(scene, { x: cw / 2 - 34 - 130, y: ch / 2 - 70, w: 250, h: 60,
    label: 'كمّل اللعب', primary: true, onClick: () => opts.onResume() });
  const home = SC.btn(scene, { x: -cw / 2 + 34 + 105, y: ch / 2 - 70, w: 200, h: 54,
    label: 'الرئيسية', fill: 0x39442a, line: 0xd9bb85, onClick: () => opts.onHome() });
  // music has its own switch, right here too, and it remembers the answer
  const musBtn = SC.btn(scene, {
    x: cw / 2 - 34 - 100, y: ch / 2 - 172, w: 200, h: 42,
    label: (opts.musicOn && opts.musicOn()) ? 'الموسيقى: شغالة ♫' : 'الموسيقى: مقفولة',
    fill: 0x36402a, line: 0xc9a86a,
    onClick: () => {
      const on = opts.onMusic ? opts.onMusic() : false;
      musBtn.label.setText(on ? 'الموسيقى: شغالة ♪' : 'الموسيقى: مقفولة');
    }
  });
  // the buzz switch, under الرئيسية where the slip had room: the same shape as
  // the music switch, and it remembers the answer too
  const hapBtn = SC.btn(scene, {
    x: cw / 2 - 34 - 100, y: ch / 2 - 126, w: 200, h: 42,
    label: (opts.hapticsOn && opts.hapticsOn()) ? 'الاهتزاز: شغال' : 'الاهتزاز: مقفول',
    fill: 0x36402a, line: 0xc9a86a,
    onClick: () => {
      const on = opts.onHaptics ? opts.onHaptics() : false;
      hapBtn.label.setText(on ? 'الاهتزاز: شغال' : 'الاهتزاز: مقفول');
      hapBtn.setAlpha(on ? 1 : 0.72);
    }
  });
  slip.add([resume, home, musBtn, hapBtn]);
  box.add(slip);

  scene.tweens.add({ targets: stamp, scale: { from: 1.7, to: 1 }, alpha: { from: 0, to: 1 },
    angle: { from: -26, to: -13 }, duration: 260, delay: 210, ease: 'Back.easeOut' });

  // the switch must show the truth every time the slip opens
  box.onShow = () => {
    const on = opts.musicOn ? opts.musicOn() : true;
    musBtn.label.setText(on ? 'الموسيقى: شغالة ♫' : 'الموسيقى: مقفولة');
    musBtn.setAlpha(on ? 1 : 0.72);
    const hp = opts.hapticsOn ? opts.hapticsOn() : true;
    hapBtn.label.setText(hp ? 'الاهتزاز: شغال' : 'الاهتزاز: مقفول');
    hapBtn.setAlpha(hp ? 1 : 0.72);
  };

  return {
    container: box,
    show(on) {
      box.setVisible(on);
      if (on) {
        if (box.onShow) box.onShow();
        slip.y = cy - 60; slip.setAlpha(0);
        scene.tweens.add({ targets: slip, y: cy, alpha: 1, duration: 300, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: box, alpha: 1, duration: 160 });
      } else {
        scene.tweens.add({ targets: box, alpha: 0, duration: 160,
          onComplete: () => box.setVisible(false) });
      }
    }
  };
};

/* ------------------------------------------------------- stage clear plate */
SC.stageClear = function (scene, opts) {
  const W = GAME_W, H = GAME_H;
  const box = scene.add.container(0, 0).setDepth(42).setAlpha(0).setVisible(false);
  box.add(scene.add.rectangle(0, 0, W, H, 0x0a0b08, 0.66).setOrigin(0));

  const cw = 760, ch = 420, cx = W / 2, cy = H / 2 - 16;
  const plate = scene.add.container(cx, cy);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.4).fillRect(-cw / 2 + 10, -ch / 2 + 12, cw, ch);
  g.fillStyle(SC.sandDk, 1).fillRect(-cw / 2, -ch / 2, cw, ch);
  g.fillStyle(0x9d8047, 1).fillRect(-cw / 2 + 6, -ch / 2 + 6, cw - 12, ch - 12);
  SC.hazard(g, -cw / 2 + 6, -ch / 2 + 6, cw - 12, 30, 22);
  SC.hazard(g, -cw / 2 + 6, ch / 2 - 36, cw - 12, 30, 22);
  SC.rivets(g, -cw / 2 + 6, -ch / 2 + 6, cw - 12, ch - 12, SC.oliveDk);
  // two weld seams across the plate: it is a steel sheet, not a card
  [0.33, 0.62].forEach(f => {
    const sy = -ch / 2 + ch * f;
    g.fillStyle(0x6b5527, 0.35).fillRect(-cw / 2 + 18, sy, cw - 36, 2);
    g.fillStyle(0xf2e2bd, 0.22).fillRect(-cw / 2 + 18, sy + 2, cw - 36, 1);
  });
  plate.add(g);

  const kicker = scene.add.text(0, -ch / 2 + 52, '', {
    fontFamily: FONT_UI, fontSize: '19px', color: '#3a3524', rtl: true, fontStyle: 'bold'
  }).setOrigin(0.5);
  plate.add(kicker);

  const name = scene.add.text(0, -ch / 2 + 116, '', {
    fontFamily: FONT_DISP, fontSize: '82px', color: '#2a2415', rtl: true
  }).setOrigin(0.5);
  name.setShadow(0, 3, 'rgba(255,255,255,.28)', 0, false, true);
  plate.add(name);

  const subT = scene.add.text(0, -ch / 2 + 176, '', {
    fontFamily: FONT_UI, fontSize: '21px', color: '#3a3524', rtl: true
  }).setOrigin(0.5);
  plate.add(subT);

  // the run's score, counting up as the card comes in
  const scoreT = scene.add.text(0, -ch / 2 + 246, '٠', {
    fontFamily: FONT_DISP, fontSize: '48px', color: '#20220f', rtl: true
  }).setOrigin(0.5);
  plate.add(scoreT);

  const scoreLbl = scene.add.text(0, -ch / 2 + 292, 'مجموع النقاط', {
    fontFamily: FONT_UI, fontSize: '16px', color: '#3a3524', rtl: true
  }).setOrigin(0.5);
  plate.add(scoreLbl);

  const nextT = scene.add.text(0, ch / 2 - 78, '', {
    fontFamily: FONT_UI, fontSize: '20px', color: '#20220f', rtl: true, fontStyle: 'bold'
  }).setOrigin(0.5);
  plate.add(nextT);
  box.add(plate);

  // the «تمّ» stamp
  const done = scene.add.container(-cw / 2 + 128, ch / 2 - 112).setAngle(-15).setAlpha(0);
  const dg = scene.add.graphics();
  dg.fillStyle(0x2f6b3a, 0.10).fillCircle(0, 0, 66);
  dg.lineStyle(7, 0x24502c, 0.92).strokeCircle(0, 0, 62);
  dg.lineStyle(2.5, 0x24502c, 0.7).strokeCircle(0, 0, 50);
  done.add(dg);
  done.add(scene.add.text(0, 2, 'تمّ', { fontFamily: FONT_DISP, fontSize: '52px', color: '#1d4224', rtl: true }).setOrigin(0.5));
  plate.add(done);

  return {
    container: box,
    show(d) {
      box.setVisible(true).setAlpha(1);
      kicker.setText(d.name ? 'خلصت ' + d.name : '');
      name.setText(d.next || d.name || '');
      subT.setText(d.nextSub || '');
      nextT.setText(d.next
        ? (d.stage && d.of ? 'المرحلة ' + d.stage + ' من ' + d.of : '')
        : '');
      const from = 0, to = d.score || 0;
      const o = { v: from };
      scene.tweens.add({ targets: o, v: to, duration: 900, ease: 'Cubic.easeOut',
        onUpdate: () => scoreT.setText(fmtScore(Math.round(o.v))) });
      plate.setScale(1.14).setAlpha(0);
      scene.tweens.add({ targets: plate, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut' });
      scene.cameras.main.shake(140, 0.004);
      done.setAlpha(0).setScale(1.8).setAngle(-30);
      scene.tweens.add({ targets: done, alpha: 1, scale: 1, angle: -15, duration: 240,
        delay: 520, ease: 'Back.easeOut',
        onStart: () => scene.sound.play('sfx_upgrade', { volume: 0.3 }) });
    }
  };
};

/* ------------------------------------------------------------ street clear */
SC.win = function (scene, d) {
  const W = GAME_W, H = GAME_H;
  const box = scene.add.container(0, 0).setDepth(42);
  box.add(scene.add.rectangle(0, 0, W, H, 0x0d0c08, 0.62).setOrigin(0));

  // rays behind the poster
  const rays = scene.add.graphics();
  for (let i = 0; i < 18; i++) {
    rays.fillStyle(0xf2d79a, i % 2 ? 0.05 : 0.09);
    const a0 = (i / 18) * Math.PI * 2, a1 = ((i + 1) / 18) * Math.PI * 2;
    rays.beginPath(); rays.moveTo(W / 2, H / 2 - 30);
    rays.lineTo(W / 2 + Math.cos(a0) * 1100, H / 2 - 30 + Math.sin(a0) * 1100);
    rays.lineTo(W / 2 + Math.cos(a1) * 1100, H / 2 - 30 + Math.sin(a1) * 1100);
    rays.closePath(); rays.fillPath();
  }
  box.add(rays);
  scene.tweens.add({ targets: rays, angle: 12, duration: 9000, repeat: -1, yoyo: true });

  // the card is sized to its contents - no dead cream band between the subtitle
  // and the stats - and the frame closes on all four sides
  const cw = 860, ch = 272, cx = W / 2, cy = H / 2 - 20;
  const MAST = 68, BAND = 16, FOOT = 22, RAIL = 18;
  const card = scene.add.container(cx, cy);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.45).fillRect(-cw / 2 + 12, -ch / 2 + 14, cw, ch);
  g.fillStyle(0xefe2c4, 1).fillRect(-cw / 2, -ch / 2, cw, ch);            // cream poster stock
  g.fillStyle(0x1d2116, 1).fillRect(-cw / 2, -ch / 2, cw, MAST);          // olive masthead
  SC.hazard(g, -cw / 2, -ch / 2 + MAST, cw, BAND, 20);
  SC.hazard(g, -cw / 2, ch / 2 - FOOT, cw, FOOT, 20);
  // the sides close the frame with the masthead's own olive, not a second pattern
  g.fillStyle(0x1d2116, 1).fillRect(-cw / 2, -ch / 2 + MAST, RAIL, ch - MAST - FOOT);
  g.fillRect(cw / 2 - RAIL, -ch / 2 + MAST, RAIL, ch - MAST - FOOT);
  g.fillStyle(0x8d7444, 0.5);
  g.fillRect(-cw / 2 + RAIL, -ch / 2 + MAST + BAND, 1.4, ch - MAST - FOOT - BAND);
  g.fillRect(cw / 2 - RAIL - 1.4, -ch / 2 + MAST + BAND, 1.4, ch - MAST - FOOT - BAND);
  card.add(g);

  const head = scene.add.text(0, -ch / 2 + 34, 'خلصت الشارع', {
    fontFamily: FONT_DISP, fontSize: '52px', color: '#f6e9c8', rtl: true
  }).setOrigin(0.5);
  card.add(head);
  card.add(scene.add.text(-46, -ch / 2 + 102, 'الزعيم وقع، وإمبابة سلمت', {
    fontFamily: FONT_UI, fontSize: '20px', color: '#4a4128', rtl: true
  }).setOrigin(0.5));

  // three stamped blocks, sat left of centre so the record stamp has its corner
  // a single Arabic zero renders as a dot, which reads as an empty box: a dash
  // says "nothing yet" on purpose
  const nz = (v) => (v === '٠' || v === '0' || v === '' || v === null || v === undefined) ? '—' : v;
  const stats = [['النقاط', nz(fmtScore(d.score || 0))], ['القتلات', nz(arNum(String(d.kills || 0)))], ['أعلى نتيجة', nz(fmtScore(d.best || 0))]];
  const bw = 210, gap = 16;
  stats.forEach((s, i) => {
    const bx = -46 + (i - 1) * (bw + gap);
    const bg = scene.add.graphics();
    bg.fillStyle(0x20220f, 0.06).fillRect(bx - bw / 2, -6, bw, 96);
    bg.lineStyle(1.6, 0x8d7444, 0.7).strokeRect(bx - bw / 2, -6, bw, 96);
    card.add(bg);
    card.add(scene.add.text(bx, 16, s[0], { fontFamily: FONT_UI, fontSize: '15px', color: '#6b5c38', rtl: true }).setOrigin(0.5));
    const fs = s[1].length >= 7 ? 26 : s[1].length === 6 ? 32 : 38;
    card.add(scene.add.text(bx, 56, s[1], { fontFamily: FONT_DISP, fontSize: fs + 'px', color: '#1d2116', rtl: true }).setOrigin(0.5));
  });

  // the record stamp: inside the poster, in the space kept for it
  if (d.isBest) {
    const stamp = scene.add.container(cw / 2 - 84, 40).setAngle(-12).setAlpha(0);
    const sg = scene.add.graphics();
    sg.fillStyle(0xc8392b, 0.10).fillCircle(0, 0, 44);
    sg.lineStyle(5, 0xc8392b, 0.9).strokeCircle(0, 0, 41);
    sg.lineStyle(1.8, 0xc8392b, 0.55).strokeCircle(0, 0, 33);
    stamp.add(sg);
    stamp.add(scene.add.text(0, -11, 'رقم', { fontFamily: FONT_DISP, fontSize: '20px', color: '#b22c1f', rtl: true }).setOrigin(0.5));
    stamp.add(scene.add.text(0, 12, 'قياسي', { fontFamily: FONT_DISP, fontSize: '20px', color: '#b22c1f', rtl: true }).setOrigin(0.5));
    card.add(stamp);
    scene.tweens.add({ targets: stamp, alpha: 1, scale: { from: 2.1, to: 1 }, angle: { from: -30, to: -12 },
      duration: 260, delay: 620, ease: 'Back.easeOut',
      onStart: () => { scene.sound.play('sfx_upgrade', { volume: 0.4 }); scene.cameras.main.shake(180, 0.006); } });
  }
  box.add(card);

  const retry = () => scene.scene.start('Game');
  box.add(SC.btn(scene, { x: cx + 150, y: cy + ch / 2 + 58, w: 260, h: 58, label: 'تاني',
    primary: true, onClick: retry }));
  box.add(SC.btn(scene, { x: cx - 170, y: cy + ch / 2 + 58, w: 230, h: 54, label: 'الرئيسية',
    onClick: () => scene.scene.start('Title') }));

  card.setScale(0.9).setAlpha(0);
  scene.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 340, ease: 'Back.easeOut' });
  scene.cameras.main.shake(200, 0.005);
  scene.input.keyboard.on('keydown-R', retry);
  return box;
};

/* ---------------------------------------------------------- tank destroyed */
SC.lose = function (scene, d) {
  const W = GAME_W, H = GAME_H;
  const box = scene.add.container(0, 0).setDepth(42);
  box.add(scene.add.rectangle(0, 0, W, H, 0x140806, 0.16).setOrigin(0));

  const cw = 800, ch = 420, cx = W / 2, cy = H / 2 - 14;
  const card = scene.add.container(cx, cy);

  // a plate that took the hit: torn outline, soot, no gold anywhere
  const g = scene.add.graphics();
  const jag = (x0, y0, x1, y1, amp, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const jx = (i === 0 || i === n) ? 0 : (Math.sin(i * 7.3) * amp);
      const jy = (i === 0 || i === n) ? 0 : (Math.cos(i * 5.1) * amp);
      pts.push([x0 + (x1 - x0) * t + jx, y0 + (y1 - y0) * t + jy]);
    }
    return pts;
  };
  const outline = [
    ...jag(-cw / 2, -ch / 2, cw / 2, -ch / 2, 7, 14),
    ...jag(cw / 2, -ch / 2, cw / 2, ch / 2, 7, 8),
    ...jag(cw / 2, ch / 2, -cw / 2, ch / 2, 7, 14),
    ...jag(-cw / 2, ch / 2, -cw / 2, -ch / 2, 7, 8)
  ];
  g.fillStyle(0x000000, 0.55).fillPoints(outline.map(p => new Phaser.Geom.Point(p[0] + 8, p[1] + 10)), true);
  g.fillStyle(0x4e3a30, 1).fillPoints(outline.map(p => new Phaser.Geom.Point(p[0], p[1])), true);
  g.lineStyle(2.5, 0x8a6a58, 1).strokePoints(outline.map(p => new Phaser.Geom.Point(p[0], p[1])), true);
  // soot blotches
  for (let i = 0; i < 7; i++) {
    const bx = -cw / 2 + 70 + (i * 131) % (cw - 140);
    const by = -ch / 2 + 60 + (i * 173) % (ch - 150);
    g.fillStyle(0x000000, 0.06 + (i % 3) * 0.025).fillCircle(bx, by, 34 + (i % 4) * 16);
  }
  card.add(g);

  // cracks: a dark stroke with a pale lip, tapering, branching
  const crack = (x, y, segs, seed) => {
    const cg = scene.add.graphics();
    let px = x, py = y, a = seed;
    const pts = [[px, py]];
    for (let i = 0; i < segs; i++) {
      a += Math.sin(i * 2.1 + seed) * 0.75;
      const len = 26 + ((i * 13) % 22);
      px += Math.cos(a) * len; py += Math.sin(a) * len * 0.7;
      pts.push([px, py]);
    }
    cg.lineStyle(5, 0x000000, 0.55);
    cg.beginPath(); cg.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(p => cg.lineTo(p[0], p[1]));
    cg.strokePath();
    cg.lineStyle(1.6, 0x6b5548, 0.5);
    cg.beginPath(); cg.moveTo(pts[0][0], pts[0][1] + 2);
    pts.slice(1).forEach(p => cg.lineTo(p[0], p[1] + 2));
    cg.strokePath();
    card.add(cg);
  };
  crack(-cw / 2 + 40, -ch / 2 + 30, 7, 0.6);
  crack(cw / 2 - 60, -ch / 2 + 50, 6, 2.4);
  crack(cw / 2 - 90, ch / 2 - 40, 7, 4.1);
  crack(-120, -ch / 2 + 6, 5, 1.2);

  // the wreck: the hull burnt out, nose down, still smoking
  const SP = window.SPRITEPACK || {};
  const hullKey = SP.active ? SP.hull : 'v_tank_hull';
  const turretKey = SP.active ? SP.turret : 'v_tank_turret';
  const wreck = scene.add.image(-250, -16, Art.silhouette(scene, 'sil_wreck', hullKey, 0x0d0b09))
    .setScale(0.62).setAngle(8).setAlpha(0.96);
  card.add(wreck);
  const barrel = scene.add.image(-226, -38, Art.silhouette(scene, 'sil_barrel', turretKey, 0x100d0b))
    .setScale(0.6).setAngle(-18).setAlpha(0.95);
  card.add(barrel);
  const smoke = scene.add.particles(-250, -60, 'smoke', {
    lifespan: 1900, speed: { min: 8, max: 34 }, scale: { start: 0.45, end: 1.7 },
    alpha: { start: 0.20, end: 0 }, gravityY: -34, frequency: 240
  });
  card.add(smoke);

  const head = scene.add.text(110, -ch / 2 + 92, 'المدرعة اتضربت', {
    fontFamily: FONT_DISP, fontSize: '66px', color: '#ff6a4a', rtl: true,
    stroke: '#1a0805', strokeThickness: 9
  }).setOrigin(0.5);
  head.setShadow(0, 6, '#000', 16, true, true);
  card.add(head);
  card.add(scene.add.text(110, -ch / 2 + 148,
    d.boss ? 'الزعيم لسه واقف… نفس الشارع تاني' : 'الشارع لسه مفتوح… نفس المرحلة تاني', {
    fontFamily: FONT_UI, fontSize: '19px', color: '#ecd9bd', rtl: true
  }).setOrigin(0.5));

  // stats on soot-black tiles with a red hairline, not on nothing
  const nz2 = (v) => (v === '٠' || v === '0' || v === '' || v === null || v === undefined) ? '—' : v;
  const stats = [['النقاط', nz2(fmtScore(d.score || 0))], ['القتلات', nz2(arNum(String(d.kills || 0)))], ['أعلى نتيجة', nz2(fmtScore(d.best || 0))]];
  const bw = 176, gap = 14;
  stats.forEach((st, i) => {
    const bx = 96 + (i - 1) * (bw + gap);
    const sg = scene.add.graphics();
    sg.fillStyle(0x000000, 0.45).fillRect(bx - bw / 2, ch / 2 - 104, bw, 92);
    sg.lineStyle(1.4, 0xc0453a, 0.7).strokeRect(bx - bw / 2, ch / 2 - 104, bw, 92);
    sg.fillStyle(0xb3352a, 0.85).fillRect(bx - bw / 2, ch / 2 - 104, bw, 3);
    card.add(sg);
    card.add(scene.add.text(bx, ch / 2 - 76, st[0], { fontFamily: FONT_UI, fontSize: '14px', color: '#c2ab92', rtl: true }).setOrigin(0.5));
    card.add(scene.add.text(bx, ch / 2 - 44, st[1], { fontFamily: FONT_DISP, fontSize: '32px', color: '#f3e6d2', rtl: true }).setOrigin(0.5));
  });
  box.add(card);

  // one button, and it puts him back on the street he died on: same tank, same
  // stage, the run's score where it stood. No menu in between, no restart from
  // stage 1.
  const retry = () => scene.scene.start('Game', {
    level: d.level || 0, score: d.score || 0, kills: d.kills || 0, time: d.time || 0
  });
  box.add(SC.btn(scene, { x: cx + 140, y: cy + ch / 2 + 58, w: 260, h: 58, label: 'جرب تاني',
    primary: true, onClick: retry }));
  // a run that ends has to have a door back to the menu, not only a retry
  box.add(SC.btn(scene, { x: cx - 170, y: cy + ch / 2 + 58, w: 230, h: 54, label: 'الرئيسية',
    onClick: () => scene.scene.start('Title') }));

  card.setScale(1.06).setAlpha(0);
  scene.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 300, ease: 'Cubic.easeOut' });
  scene.cameras.main.shake(320, 0.008);
  scene.input.keyboard.on('keydown-R', retry);
  return box;
};

/* ------------------------------------------------------------ mission title */
// the orange card the original dropped over the level: MISSION n, the station
// under it, the objective one line below, then it clears
SC.missionTitle = function (scene, d) {
  const W = GAME_W;
  const box = scene.add.container(W / 2, GAME_H * 0.30).setDepth(34).setAlpha(0).setScale(0.92);
  const n = d.n || 1;
  // Arabic, like the map and the brief call it. It used to read "MISSION n" in
  // Latin caps on an otherwise Arabic screen.
  const head = scene.add.text(0, -46, 'المهمة ' + arNum(n), {
    fontFamily: FONT_DISP, fontStyle: 'bold', fontSize: '72px', color: '#ff8c1a',
    stroke: '#3a1503', strokeThickness: 11, rtl: true
  }).setOrigin(0.5);
  head.setShadow(0, 7, '#000', 18, true, true);
  const rule = scene.add.graphics();
  rule.fillStyle(0xff8c1a, 0.95).fillRect(-230, 6, 460, 3);
  rule.fillStyle(0xff8c1a, 0.35).fillRect(-150, 13, 300, 1.5);
  const station = scene.add.text(0, 26, d.station || '', {
    fontFamily: FONT_DISP, fontSize: '46px', color: '#ffb04a', rtl: true,
    stroke: '#2a1004', strokeThickness: 7
  }).setOrigin(0.5);
  station.setShadow(0, 4, '#000', 12, true, true);
  const line = scene.add.text(0, 88, d.line || '', {
    fontFamily: FONT_UI, fontSize: '21px', color: '#f6e2c2', rtl: true,
    stroke: '#1a0d04', strokeThickness: 4
  }).setOrigin(0.5);
  box.add([rule, head, station, line]);

  scene.tweens.add({ targets: box, alpha: 1, scale: 1, y: GAME_H * 0.32, duration: 340, ease: 'Back.easeOut' });
  scene.tweens.add({
    targets: box, alpha: 0, y: GAME_H * 0.26, delay: 2400, duration: 420,
    onComplete: () => box.destroy()
  });
  return box;
};

/* --------------------------------------------------------------- missions */
// the card that opens a stage's mission: a stencilled order slip, dropped in
// under the stage banner and gone again before the first wave arrives
SC.missionCard = function (scene, d) {
  const W = GAME_W;
  const box = scene.add.container(W / 2, 268).setDepth(34).setAlpha(0);
  const w = 660, h = 156;

  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.42).fillRect(-w / 2 + 8, -h / 2 + 9, w, h);
  g.fillStyle(SC.sand, 1).fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle(0xffffff, 0.24).fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, 3);
  g.lineStyle(3, 0x6b5527, 0.95).strokeRect(-w / 2, -h / 2, w, h);
  SC.hazard(g, -w / 2 + 3, -h / 2 + 3, 26, h - 6, 11, SC.ink, SC.hazard);
  SC.hazard(g, w / 2 - 29, -h / 2 + 3, 26, h - 6, 11, SC.ink, SC.hazard);
  g.fillStyle(SC.ink, 0.9).fillRect(-w / 2 + 40, -h / 2 + 16, w - 80, 30);
  box.add(g);

  box.add(scene.add.text(-w / 2 + 56, -h / 2 + 31, 'مهمة المرحلة', {
    fontFamily: FONT_UI, fontSize: '17px', color: '#f2e2bd', rtl: true
  }).setOrigin(0, 0.5));

  const r = d.reward || {};
  const rl = r.kind === 'weapon'
    ? 'المكافأة: سلاح ' + (r.tier === 2 ? 'ليزر' : 'سريع') + ' ' + arNum(String(Math.round((r.ms || 0) / 1000))) + ' ثانية'
    : 'المكافأة: +' + fmtScore(r.amount || 0) + ' نقطة';
  box.add(scene.add.text(w / 2 - 56, -h / 2 + 31, rl, {
    fontFamily: FONT_UI, fontSize: '15px', color: '#e8c98a', rtl: true
  }).setOrigin(1, 0.5));

  const title = scene.add.text(w / 2 - 56, -h / 2 + 66, d.title || '', {
    fontFamily: FONT_DISP, fontSize: '38px', color: '#2a2415', rtl: true
  }).setOrigin(1, 0);
  title.setShadow(0, 2, 'rgba(255,255,255,.3)', 0, false, true);
  box.add(title);

  box.add(scene.add.text(w / 2 - 56, h / 2 - 42, d.line || '', {
    fontFamily: FONT_UI, fontSize: '19px', color: '#3a3524', rtl: true
  }).setOrigin(1, 0.5));

  box.y = 236;
  scene.tweens.add({ targets: box, y: 268, alpha: 1, duration: 320, ease: 'Back.easeOut' });
  scene.tweens.add({
    targets: box, alpha: 0, y: 250, delay: 2600, duration: 380,
    onComplete: () => box.destroy()
  });
  return box;
};

// the tracker: one strip under the score panel, one anchor constant, so the
// HUD rebuild moves it with a single number
SC.MISSION_ANCHOR = { x: GAME_W - 20, y: 178 };
SC.missionTracker = function (scene) {
  const w = 300, h = 56;
  const box = scene.add.container(SC.MISSION_ANCHOR.x, SC.MISSION_ANCHOR.y)
    .setDepth(7).setAlpha(0);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.45).fillRect(-w + 4, 4, w, h);
  g.fillStyle(SC.oliveDk, 0.94).fillRect(-w, 0, w, h);
  g.lineStyle(1.6, 0x8d7444, 0.85).strokeRect(-w, 0, w, h);
  g.fillStyle(0xd6a45a, 0.95).fillRect(-w, 0, 5, h);
  box.add(g);

  const tab = scene.add.text(-w + 16, 9, 'مهمة', {
    fontFamily: FONT_UI, fontSize: '12px', color: '#cdbb9b', rtl: true
  }).setOrigin(0, 0);
  const name = scene.add.text(-w + 16, 24, '', {
    fontFamily: FONT_UI, fontSize: '15px', color: '#f4e2bd', rtl: true, fontStyle: 'bold'
  }).setOrigin(0, 0);
  const val = scene.add.text(-14, 12, '', {
    fontFamily: FONT_DISP, fontSize: '22px', color: '#f3d18a', rtl: true
  }).setOrigin(1, 0);
  const left = scene.add.text(-w + 16, 42, '', {
    fontFamily: FONT_UI, fontSize: '12px', color: '#cdbb9b', rtl: true
  }).setOrigin(0, 0);
  const bar = scene.add.rectangle(-w + 16, h - 7, w - 34, 3, 0x3a2b18).setOrigin(0, 0.5);
  const fill = scene.add.rectangle(-w + 16, h - 7, 0, 3, 0xd6a45a).setOrigin(0, 0.5);
  box.add([tab, name, val, left, bar, fill]);

  return {
    container: box,
    show(d) {
      name.setText(d.title || '');
      left.setText('');
      fill.width = 0;
      val.setColor('#f3d18a');
      if (d.kind === 'clean') val.setText(d.wave !== undefined ? 'الموجة ' + (d.wave + 1) : '');
      else if (d.kind === 'kills') val.setText('0');
      box.setAlpha(1);
      scene.tweens.add({ targets: box, alpha: 1, duration: 200 });
    },
    progress(p) {
      if (p.got !== undefined && p.target) {
        val.setText(Math.round(p.got) + '/' + Math.round(p.target));
        fill.width = Math.max(0, (w - 34) * Math.min(1, p.got / p.target));
      }
      if (p.timeLeft !== undefined) {
        left.setText(Math.max(0, Math.ceil(p.timeLeft)) + ' ثانية');
        if (!p.target) fill.width = Math.max(0, (w - 34) * Math.min(1, p.timeLeft / (p.total || 1)));
      }
    },
    done(d) {
      val.setText(d.ok ? 'تمّت' : 'فاتت');
      val.setColor(d.ok ? '#8fe08a' : '#ff8a6a');
      fill.setFillStyle(d.ok ? 0x8fe08a : 0xff8a6a);
      fill.width = w - 34;
      scene.tweens.add({ targets: box, alpha: 0, delay: 1900, duration: 500 });
    }
  };
};

/* ---------------------------------------------------------- mission result */
SC.missionResult = function (scene, d) {
  const W = GAME_W, H = GAME_H;
  const ok = !!d.ok;
  // a run can also end because the player closed the room it was played in: that
  // is not a failure, and it is not nothing either
  const closed = !!d.closedRoom;
  const box = scene.add.container(0, 0).setDepth(42);
  box.add(scene.add.rectangle(0, 0, W, H, 0x0a0b08, 0.72).setOrigin(0));

  const cw = 700, ch = 432, cx = W / 2, cy = H / 2 - 10;
  const card = scene.add.container(cx, cy);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.5).fillRect(-cw / 2 + 9, -ch / 2 + 11, cw, ch);
  g.fillStyle(closed ? 0x3a3320 : (ok ? 0x2b3a26 : 0x3a2420), 1).fillRect(-cw / 2, -ch / 2, cw, ch);
  g.lineStyle(3, closed ? 0xd6a45a : (ok ? 0x8fe08a : 0xe8624a), 0.9).strokeRect(-cw / 2, -ch / 2, cw, ch);
  g.fillStyle(closed ? 0xd6a45a : (ok ? 0x8fe08a : 0xe8624a), 1).fillRect(-cw / 2, -ch / 2, cw, 5);
  card.add(g);

  card.add(scene.add.text(0, -ch / 2 + 46, closed ? 'الغرفة اتقفلت' : (ok ? 'المهمة تمّت' : 'المهمة فشلت'), {
    fontFamily: FONT_DISP, fontSize: '54px', color: closed ? '#f0d79a' : (ok ? '#bff0b4' : '#ff9a80'), rtl: true
  }).setOrigin(0.5));
  card.add(scene.add.text(0, -ch / 2 + 96, d.def ? d.def.title : '', {
    fontFamily: FONT_UI, fontSize: '22px', color: '#f2e2bd', rtl: true
  }).setOrigin(0.5));

  const r = (d.def && d.def.reward) || {};
  const rl = closed ? 'المهمة اتوقفت هنا، مش خسرتها'
    : !ok ? 'المكافأة راحت مع المهمة'
    : r.kind === 'weapon'
      ? 'المكافأة: سلاح ' + (r.tier === 2 ? 'ليزر' : 'سريع') + ' ' + arNum(String(Math.round((r.ms || 0) / 1000))) + ' ثانية'
      : 'المكافأة: ' + fmtScore(r.amount || 0) + ' نقطة';
  card.add(scene.add.text(0, -ch / 2 + 140, rl, {
    fontFamily: FONT_UI, fontSize: '19px', color: ok ? '#e8c98a' : '#b8a888', rtl: true
  }).setOrigin(0.5));

  // three stars, and each one has to be earned: finish it, keep most of the hull,
  // and clear the street rather than scrape through
  const stars = !ok ? 0 : 1 + ((d.armor === undefined || d.armor >= 2) ? 1 : 0) + ((d.kills || 0) >= 12 ? 1 : 0);
  // the map shows what was earned here, and only ever the best run
  if (ok && typeof saveMissionStars === 'function' && d.flat !== undefined && d.flat !== null) saveMissionStars(d.flat, stars);
  // the fourth mission of a city is the moment the street is finished, and until
  // now the card looked exactly like the third: one gold line in the corner, no
  // new layout, so the numbers and the buttons stay where the player last saw them
  if (ok && !closed) {
    const lm = window.__lastMission;
    const c0 = lm && lm.city;
    if (c0 && c0.missions && c0.missions.length && typeof missionCleared === 'function') {
      let all = true;
      for (let i = 0; i < c0.missions.length; i++) if (!missionCleared(c0.id, i)) { all = false; break; }
      if (all) {
        // the last station's last mission finishes the whole campaign, and that is
        // a bigger thing than a city: the corner says so instead
        const whole = (typeof missionProgress === 'function' && typeof missionChain === 'function')
          && missionProgress() >= missionChain().length;
        const mark = whole
          ? 'خلصت الحملة كلها — ' + (typeof starsTotal === 'function' ? arNum(starsTotal()) : '') + ' ★'
          : 'خلّصت ' + c0.name + ' كلها';
        card.add(scene.add.text(cw / 2 - 18, -ch / 2 + 16, mark, {
          fontFamily: FONT_DISP, fontSize: '21px', color: '#ffd97a', rtl: true
        }).setOrigin(1, 0));
      }
    }
  }
  if (!closed) {
    const starY = -ch / 2 + 186;
    for (let i = 0; i < 3; i++) {
      const on = i < stars;
      card.add(scene.add.text((i - 1) * 46, starY, on ? '★' : '☆', {
        fontFamily: FONT_DISP, fontSize: '38px', color: on ? '#ffd97a' : '#6b6154', rtl: false
      }).setOrigin(0.5));
    }
  }

  // primary on the right, like the pause card and the tank picker: in RTL the
  // right-hand button is the one you read first, so the retry must not sit there
  if (closed) {
    card.add(scene.add.text(0, -ch / 2 + 196, 'والشارع لسه قدامك', {
      fontFamily: FONT_UI, fontSize: '18px', color: '#e8c98a', rtl: true
    }).setOrigin(0.5));
    // the run is over, but nobody is pushed out of the game: the same street is
    // one tap away, solo
    card.add(SC.btn(scene, { x: 214, y: ch / 2 - 104, w: 232, h: 58, label: 'كمّل لوحدك',
      primary: true, onClick: () => scene.scene.start('Game', { mission: d.retry }) }));
    card.add(SC.btn(scene, { x: -6, y: ch / 2 - 104, w: 170, h: 54, label: 'تاني',
      onClick: () => scene.scene.start('Game', { mission: d.retry }) }));
    card.add(SC.btn(scene, { x: -206, y: ch / 2 - 104, w: 190, h: 54, label: 'الخريطة',
      onClick: () => scene.scene.start('Map') }));
    card.add(SC.btn(scene, { x: 0, y: ch / 2 - 44, w: 220, h: 46, label: 'الرئيسية',
      onClick: () => scene.scene.start('Title') }));
  } else {
    // what the run actually did, in the space the stars used to leave empty:
  // three numbers, right-aligned labels under them, read before the buttons
  // a hairline ties the star band to the numbers so the card reads as one block
  const rule = scene.add.graphics();
  rule.lineStyle(1, 0xc8a86a, 0.20).lineBetween(-215, -2, 215, -2);
  card.add(rule);
  const st = [
    // a lone Arabic zero draws as a speck, which reads as a stray mark rather
    // than a count: the same dash the other end card uses says "none" on purpose
    { k: 'قتلات', v: (d.kills === undefined || d.kills === null) ? null : (d.kills ? (typeof arNum === 'function' ? arNum(d.kills) : String(d.kills)) : '—') },
    { k: 'وقت', v: (d.time === undefined || d.time === null) ? null : (typeof arNum === 'function' ? arNum(Math.round(d.time > 1000 ? d.time / 1000 : d.time)) : String(Math.round(d.time > 1000 ? d.time / 1000 : d.time))) + ' ث' },
    { k: 'درع', v: (d.armor === undefined || d.armor === null) ? null : (typeof arNum === 'function' ? arNum(d.armor) : String(d.armor)) }
  ].filter(x => x.v !== null);
  if (st.length) {
    const step = 190, x0 = ((st.length - 1) * step) / 2;
    st.forEach((x, i2) => {
      const px = x0 - i2 * step;
      const v = scene.add.text(px, ch / 2 - 202, x.v, {
        fontFamily: FONT_DISP, fontStyle: 'bold', fontSize: '30px', color: '#ffe6a8', rtl: true
      }).setOrigin(0.5, 0).setDepth(3);
      v.setShadow(0, 3, '#000', 8, true, true);
      const lb = scene.add.text(px, ch / 2 - 168, x.k, {
        fontFamily: FONT_UI, fontSize: '15px', color: '#9dbb86', rtl: true
      }).setOrigin(0.5, 0).setDepth(3).setAlpha(0.9);
      card.add(v); card.add(lb);
    });
  }

  const again = SC.btn(scene, { x: -130, y: ch / 2 - 104, w: 210, h: 58, label: 'تاني',
      onClick: () => scene.scene.start('Game', { mission: d.retry }) });
    const back = SC.btn(scene, { x: 130, y: ch / 2 - 104, w: 230, h: 58,
      label: ok ? 'كمّل' : 'الخريطة', primary: true,
      onClick: () => scene.scene.start('Map') });
    card.add([again, back]);
    // his people are on WhatsApp, so the result goes there in one tap
    // the city was missing from the line the game built: it only ever had the
    // mission title, so the share read as if every run happened in one place
    const lmC = window.__lastMission && window.__lastMission.city;
    const cityName = d.city || (lmC && lmC.name) || '';
    const line = 'خلصت ' + ((d.def && d.def.title) || 'مهمة') + (cityName ? ' في ' + cityName : '')
      + ' — ' + fmtScore(d.score || 0) + ' نقطة ' + ('★'.repeat(stars) || '')
      + '\nحرب إمبابة: https://harb-embaba.pages.dev/';
    card.add(SC.btn(scene, { x: -160, y: ch / 2 - 44, w: 220, h: 46, label: 'شارك النتيجة',
      onClick: () => {
        // a phone's own sheet first: he picks WhatsApp, Telegram or anything else,
        // and the wa.me tab is only the desktop fallback
        if (navigator.share) {
          navigator.share({ text: line }).catch(() => {});
          return;
        }
        const url = 'https://wa.me/?text=' + encodeURIComponent(line);
        try { window.open(url, '_blank'); } catch (e) { location.href = url; }
      } }));
    card.add(SC.btn(scene, { x: 90, y: ch / 2 - 44, w: 190, h: 46, label: 'الرئيسية',
      onClick: () => scene.scene.start('Title') }));
  }
  box.add(card);

  card.setScale(1.06).setAlpha(0);
  scene.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 280, ease: 'Back.easeOut' });
  return box;
};

/* ------------------------------------------------------------ boss arrival */
SC.bossBanner = function (scene, text, onDone) {
  const W = GAME_W;
  // the plate used to be 830x132 sitting at y 128, right over the sky the boss
  // flies into. Smaller, higher, and gone before the fight starts.
  const box = scene.add.container(W / 2, -180).setDepth(35);
  const w = 700, h = 82;
  const g = scene.add.graphics();
  g.fillStyle(0x120d08, 0.86).fillRect(-w / 2, -h / 2, w, h);
  SC.hazard(g, -w / 2, -h / 2, w, 12, 14, SC.redLt, 0x120d08);
  SC.hazard(g, -w / 2, h / 2 - 12, w, 12, 14, SC.redLt, 0x120d08);
  g.lineStyle(2, 0xe8624a, 0.5).strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
  box.add(g);
  const t = scene.add.text(0, 1, text, {
    fontFamily: FONT_DISP, fontSize: '54px', color: '#ffe6b0', rtl: true,
    stroke: '#3a0f06', strokeThickness: 8
  }).setOrigin(0.5);
  t.setShadow(0, 6, '#000', 16, true, true);
  box.add(t);

  scene.tweens.add({ targets: box, y: 62, duration: 240, ease: 'Back.easeOut',
    onComplete: () => {
      scene.cameras.main.shake(280, 0.010);
      scene.tweens.add({ targets: t, scale: { from: 1.16, to: 1 }, duration: 240, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: box, alpha: 0, y: 20, delay: 950, duration: 300,
        onComplete: () => { box.destroy(); if (onDone) onDone(); } });
    } });
  return box;
};
