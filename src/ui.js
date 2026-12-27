/* ==========================================================================
   حرب إمبابة — design system
   One set of tokens (colour, type, space, radius, motion) and a small set of
   components (surface, panel, button, field, badge, divider) used by every
   screen: title, loading, HUD, pause, game over.
   ========================================================================== */
'use strict';

const T = {
  // colour
  bg0: 0x07080c, bg1: 0x0b0e13, bg2: 0x12161d, bg3: 0x1a1f28,
  line: 0xd6a45a, lineDim: 0.34, lineStrong: 0.62,
  ink: '#0b0e13',
  text: '#f4e6cf', textDim: '#b7a88f', textMute: '#7d7466',
  gold: '#d6a45a', goldHi: '#f0c878', good: '#9fe08a', bad: '#e8624a', cool: '#8fe6ff',
  accent: 0xd6a45a, accentHi: 0xf0c878, goodHex: 0x9fe08a, badHex: 0xe8624a,

  // type scale (px)
  f: { display: 96, h1: 44, h2: 30, h3: 22, body: 18, label: 15, caption: 13 },

  // space scale (px)
  s: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 },

  // radius
  r: { sm: 8, md: 12, lg: 18 },

  // motion
  m: { fast: 110, base: 180, slow: 320, ease: 'Quad.easeOut', out: 'Cubic.easeOut' }
};

const UI = {

  /* ---- text ---------------------------------------------------------- */
  text(scene, x, y, str, opt) {
    opt = opt || {};
    const size = opt.size || T.f.body;
    const t = scene.add.text(x, y, str, {
      fontFamily: opt.display ? FONT_DISP : FONT_UI,
      fontSize: size + 'px',
      color: opt.color || T.text,
      fontStyle: opt.weight || (opt.display ? 'normal' : 'bold'),
      align: opt.align || 'right',
      rtl: true,
      padding: { x: 4, y: 2 },
      stroke: opt.stroke || undefined,
      strokeThickness: opt.strokeThickness || 0
    });
    t.setOrigin(opt.originX === undefined ? 1 : opt.originX,
      opt.originY === undefined ? 0.5 : opt.originY);
    if (opt.alpha !== undefined) t.setAlpha(opt.alpha);
    if (opt.depth !== undefined) t.setDepth(opt.depth);
    if (opt.lineHeight) t.setLineSpacing(opt.lineHeight - size);
    if (opt.wrap) t.setWordWrapWidth(opt.wrap, true);
    if (opt.shadow) t.setShadow(0, opt.shadowY || 2, opt.shadowColor || 'rgba(0,0,0,.55)', opt.shadowBlur || 6, false, true);
    return t;
  },

  /* ---- surfaces ------------------------------------------------------ */
  // draws a panel into an existing Graphics object
  surface(g, x, y, w, h, opt) {
    opt = opt || {};
    const r = opt.radius === undefined ? T.r.md : opt.radius;
    g.fillStyle(opt.fill === undefined ? T.bg1 : opt.fill, opt.fillAlpha === undefined ? 0.86 : opt.fillAlpha);
    g.fillRoundedRect(x, y, w, h, r);
    if (opt.sheen !== false) {
      g.fillStyle(0xffffff, 0.02);
      g.fillRoundedRect(x + 1, y + 1, w - 2, h * 0.45, r);
    }
    g.lineStyle(opt.strokeWidth || 1.2, opt.stroke === undefined ? T.accent : opt.stroke,
      opt.strokeAlpha === undefined ? T.lineDim : opt.strokeAlpha);
    g.strokeRoundedRect(x, y, w, h, r);
    return g;
  },

  panel(scene, x, y, w, h, opt) {
    opt = opt || {};
    const c = scene.add.container(0, 0);
    const g = scene.add.graphics();
    UI.surface(g, x, y, w, h, opt);
    c.add(g);
    if (opt.title) {
      const t = UI.text(scene, x + w - T.s.lg, y + T.s.md + 2, opt.title,
        { size: T.f.label, color: T.textDim, originY: 0 });
      c.add(t);
    }
    return { container: c, g, x, y, w, h };
  },

  divider(scene, x, y, w, alpha) {
    const g = scene.add.graphics();
    g.fillStyle(T.accent, alpha === undefined ? 0.18 : alpha);
    g.fillRect(x, y, w, 1);
    return g;
  },

  // the folk-pattern rule used as a section marker on every screen
  rule(scene, x, y, w, h) {
    return scene.add.tileSprite(x, y, w, h || 18, 'khaya').setOrigin(0).setAlpha(0.9);
  },

  /* ---- button -------------------------------------------------------- */
  button(scene, opt) {
    const w = opt.w || 320, h = opt.h || 56;
    const x = opt.x, y = opt.y;
    const primary = !!opt.primary;
    const c = scene.add.container(x, y);
    const g = scene.add.graphics();
    let state = 'idle';

    const draw = () => {
      g.clear();
      const hot = state === 'hover' || state === 'focus';
      const down = state === 'press';
      const off = state === 'disabled';
      const fill = primary ? (hot ? 0x3a2410 : 0x2a1a0c) : (hot ? 0x1a202a : T.bg2);
      g.fillStyle(fill, off ? 0.4 : 0.94);
      g.fillRoundedRect(-w, -h / 2, w, h, T.r.md);
      if (hot) {
        g.fillStyle(T.accent, 0.10);
        g.fillRoundedRect(-w, -h / 2, w, h, T.r.md);
      }
      g.lineStyle(hot ? 1.8 : 1.2, primary ? T.accentHi : T.accent, off ? 0.2 : hot ? 0.95 : 0.42);
      g.strokeRoundedRect(-w, -h / 2, w, h, T.r.md);
      // focus ring
      if (state === 'focus') {
        g.lineStyle(1, T.accentHi, 0.35);
        g.strokeRoundedRect(-w - 4, -h / 2 - 4, w + 8, h + 8, T.r.md + 3);
      }
      // right-edge chevron
      g.fillStyle(primary ? T.accentHi : T.accent, off ? 0.2 : hot ? 1 : 0.5);
      g.fillTriangle(-T.s.lg - 6, -6, -T.s.lg - 6, 6, -T.s.lg + 4, 0);
    };
    draw();

    const label = UI.text(scene, -T.s.xl - 12, 0, opt.label, {
      size: opt.labelSize || T.f.h3,
      color: primary ? T.text : T.textDim,
      originX: 1, originY: 0.5
    });
    const sub = opt.sub ? UI.text(scene, -T.s.xl - 12, h / 2 - 6, opt.sub, {
      size: T.f.caption, color: T.textMute, originX: 1, originY: 1
    }) : null;
    c.add([g, label]);
    if (sub) c.add(sub);

    const zone = scene.add.zone(-w / 2, 0, w, h).setInteractive({ useHandCursor: !opt.disabled });
    c.add(zone);

    const set = (s) => {
      if (opt.disabled) s = 'disabled';
      if (s === state) return;
      state = s;
      draw();
      scene.tweens.add({ targets: c, scaleX: s === 'press' ? 0.98 : 1, scaleY: s === 'press' ? 0.98 : 1, duration: T.m.fast, ease: T.m.ease });
      if (s === 'hover' || s === 'focus') scene.sound.play('sfx_buttonup', { volume: 0.18 });
    };

    zone.on('pointerover', () => set('hover'));
    zone.on('pointerout', () => set('idle'));
    zone.on('pointerdown', () => {
      if (opt.disabled) { scene.sound.play('sfx_denied', { volume: 0.3 }); return; }
      set('press');
      scene.sound.play('sfx_buttondown', { volume: 0.35 });
    });
    zone.on('pointerup', () => {
      if (opt.disabled) return;
      set('hover');
      if (opt.onClick) opt.onClick();
    });

    const api = {
      container: c, set, zone,
      focus: () => set('focus'),
      blur: () => set('idle'),
      press: () => {
        if (opt.disabled) return;
        set('press');
        scene.sound.play('sfx_buttondown', { volume: 0.35 });
        if (opt.onClick) opt.onClick();
      }
    };
    return api;
  },

  /* ---- keyboard focus group ------------------------------------------ */
  focusGroup(scene, buttons, onEnter) {
    let i = 0;
    const set = (n) => {
      buttons.forEach((b, k) => (k === n ? b.focus() : b.blur()));
      i = n;
    };
    set(0);
    const kb = scene.input.keyboard;
    kb.on('keydown-DOWN', () => set((i + 1) % buttons.length));
    kb.on('keydown-UP', () => set((i - 1 + buttons.length) % buttons.length));
    kb.on('keydown-TAB', (e) => { e.preventDefault(); set((i + 1) % buttons.length); });
    kb.on('keydown-ENTER', () => buttons[i].press());
    kb.on('keydown-SPACE', () => buttons[i].press());
    return set;
  },

  /* ---- misc ---------------------------------------------------------- */
  badge(scene, x, y, label, color) {
    const t = UI.text(scene, x, y, label, { size: T.f.caption, color: color || T.gold });
    const pad = 8;
    const g = scene.add.graphics();
    g.fillStyle(T.accent, 0.12);
    g.fillRoundedRect(x - t.width - pad, y - 10, t.width + pad * 2, 20, 10);
    g.lineStyle(1, T.accent, 0.35);
    g.strokeRoundedRect(x - t.width - pad, y - 10, t.width + pad * 2, 20, 10);
    t.setDepth(1);
    return { g, t };
  }
};

/* ------------------------------------------------------------------ bleed
   On a phone the canvas keeps 16:9, so there is page either side of it. That
   space carries the current screen's own art, blurred and dimmed, so the game
   looks framed for the screen rather than dropped on it. */
window.setBleed = function (path) {
  const el = document.getElementById('bleed');
  if (!el) return;
  if (!path) { el.classList.remove('on'); return; }
  if (el.dataset.src !== path) { el.style.backgroundImage = 'url("' + path + '")'; el.dataset.src = path; }
  el.classList.add('on');
};
