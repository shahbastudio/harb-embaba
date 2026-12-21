/* ==========================================================================
   المحطات — the station map. Egypt from the supplied boundary path, the six
   stations on their real coordinates, the order they are taken drawn as a
   route between them, and the selected station's run in a column beside it.
   States are carried by shape as well as colour: a tick for cleared, a padlock
   for locked, a pulsing ring and an arrow for the one that is next.
   ========================================================================== */
'use strict';

function parsePath(d) {
  const subs = [];
  let cur = null;
  const re = /([MLZ])\s*([-\d.\s,]*)/gi;
  let m;
  while ((m = re.exec(d))) {
    const cmd = m[1].toUpperCase();
    const nums = (m[2] || '').trim().split(/[\s,]+/).filter(s => s).map(Number);
    if (cmd === 'M') {
      cur = [];
      for (let i = 0; i + 1 < nums.length; i += 2) cur.push([nums[i], nums[i + 1]]);
      subs.push(cur);
    } else if (cmd === 'L') {
      for (let i = 0; i + 1 < nums.length; i += 2) cur.push([nums[i], nums[i + 1]]);
    } else if (cmd === 'Z') {
      cur = null;
    }
  }
  return subs;
}

function missionIndex(city, i) {
  let n = 0;
  for (const c of MISSION_CITIES) {
    if (c.id === city.id) return n + i;
    n += c.missions.length;
  }
  return n + i;
}

class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }

  preload() {
    if (!this.textures.exists('egy_outline')) this.load.image('egy_outline', 'assets/egy-outline.png');
  }

  create() {
    applyRS(this);
    const W = GAME_W, H = GAME_H;

    this.add.rectangle(0, 0, W, H, 0x0a0d0a).setOrigin(0);

    const prog = missionProgress();
    const chain = missionChain();
    const nextJob = chain[Math.min(prog, chain.length - 1)];
    const clearedIn = (c) => c.missions.filter((m, i) => missionIndex(c, i) < prog).length;
    const isDone = (c) => c.missions.length > 0 && clearedIn(c) >= c.missions.length;
    // the station he can play now, and any station he has already cleared
    const canOpen = (c) => isDone(c) || (nextJob && c.id === nextJob.city.id);

    /* ---------------- the board ---------------- */
    const bx = 34, by = 92, bw = 706, bh = H - 200;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(bx + 7, by + 9, bw, bh);
    bg.fillStyle(0x0e2027, 1).fillRect(bx, by, bw, bh);
    bg.lineStyle(2.5, 0x6b5527, 0.9).strokeRect(bx, by, bw, bh);
    for (let gx = bx + 36; gx < bx + bw; gx += 56) bg.lineStyle(1, 0x8d7444, 0.07).lineBetween(gx, by + 5, gx, by + bh - 5);
    for (let gy = by + 36; gy < by + bh; gy += 56) bg.lineStyle(1, 0x8d7444, 0.07).lineBetween(bx + 5, gy, bx + bw - 5, gy);

    /* ---------------- Egypt, from the supplied path ---------------- */
    const VB = (window.EGY && window.EGY.viewBox || '0 0 1124 1000').split(/\s+/).map(Number);
    const vw = VB[2] || 1124, vh = VB[3] || 1000;
    const pad = 22;
    const k = Math.min((bw - pad * 2) / vw, (bh - pad * 2) / vh);
    const ox = bx + (bw - vw * k) / 2, oy = by + (bh - vh * k) / 2;
    const P = (x, y) => ({ x: ox + x * k, y: oy + y * k });

    // the owner's own boundary path, rasterised once at 2x and tinted here: the
    // northwest coast, the isthmus and the Gulf of Suez are exactly as he drew them
    if (this.textures.exists('egy_outline')) {
      this.add.image(ox, oy, 'egy_outline').setOrigin(0)
        .setDisplaySize(vw * k, vh * k).setTint(0x8a7c4c).setAlpha(0.96);
    } else {
      const land = this.add.graphics();
      land.fillStyle(0x9a8a58, 1);
      land.lineStyle(1.6, 0x241f11, 0.95);
      (window.EGY ? parsePath(window.EGY.path) : []).forEach((sub) => {
        const pts = sub.map(([x, y]) => P(x, y));
        if (pts.length > 2) { land.fillPoints(pts, true); land.strokePoints(pts, true); }
      });
    }

    const seaLbl = (x, y, t, ang) => {
      const s = this.add.text(x, y, t, { fontFamily: FONT_UI, fontSize: '13px', color: '#7fb6c8', rtl: true })
        .setOrigin(0.5).setAlpha(0.7);
      if (ang) s.setAngle(ang);
    };
    seaLbl(bx + bw * 0.36, by + 20, 'البحر المتوسط');
    seaLbl(bx + bw * 0.74, by + bh * 0.42, 'البحر الأحمر', -64);

    /* ---------------- the route, in the order the country is taken ---------------- */
    const anchors = (window.EGY && window.EGY.cities) || {};
    const norm = (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').trim();
    // القاهرة and الجيزة are six units apart on the real map, which is under three
    // pixels here: the pair is nudged apart so both nodes and numbers are visible
    const NUDGE = { cairo: [-11, -11], embaba: [11, 11] };
    const node = MISSION_CITIES.map((c) => {
      const a = anchors[norm(CITY_ANCHOR[c.id])] || [600, 300];
      const n = NUDGE[c.id] || [0, 0];
      const p = P(a[0], a[1]);
      return { city: c, p: { x: p.x + n[0], y: p.y + n[1] } };
    });

    const route = this.add.graphics();
    route.lineStyle(3, 0x2c4a52, 0.9);
    for (let i = 0; i + 1 < node.length; i++) {
      const a = node[i].p, b = node[i + 1].p;
      const done = isDone(node[i].city);
      route.lineStyle(3, done ? 0x8fe08a : 0x2c4a52, done ? 0.85 : 0.5);
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      // dashes, so the route reads as a route and not as a border
      for (let d = 16; d < len - 12; d += 18) {
        const t0 = d / len, t1 = Math.min((d + 10) / len, 1);
        route.lineBetween(a.x + dx * t0, a.y + dy * t0, a.x + dx * t1, a.y + dy * t1);
      }
    }

    /* ---------------- where each station's label sits ---------------- */
    // hand-placed, side and offset per station: القاهرة and الجيزة are six units
    // apart on the real map, so they can only be readable on opposite sides
    const LABEL = {
      alex: { side: 'right', dx: 16, dy: -2 },
      portsaid: { side: 'right', dx: 16, dy: -2 },
      cairo: { side: 'left', dx: -16, dy: -14 },
      embaba: { side: 'right', dx: 16, dy: 16 },
      luxor: { side: 'left', dx: -16, dy: -2 },
      aswan: { side: 'right', dx: 16, dy: 4 }
    };

    /* ---------------- the stations ---------------- */
    let selected = (nextJob && nextJob.city) || MISSION_CITIES[0];
    const rings = [];

    const panel = this.add.container(0, 0);
    const drawPanel = () => {
      panel.removeAll(true);
      const c = selected;
      const px = W - 452, pw = 418;
      const pg = this.add.graphics();
      pg.fillStyle(0x000000, 0.55).fillRect(px + 7, by + 9, pw, bh);
      pg.fillStyle(0x101a14, 1).fillRect(px, by, pw, bh);
      pg.lineStyle(2.5, 0x6b5527, 0.9).strokeRect(px, by, pw, bh);
      panel.add(pg);

      const done = clearedIn(c), total = c.missions.length || 1;
      panel.add(this.add.text(px + pw - 22, by + 18, c.name, {
        fontFamily: FONT_DISP, fontSize: '40px', color: '#f6e6bd', rtl: true
      }).setOrigin(1, 0));
      panel.add(this.add.text(px + pw - 22, by + 66, c.sub, {
        fontFamily: FONT_UI, fontSize: '16px', color: '#cdbb9b', rtl: true
      }).setOrigin(1, 0));
      panel.add(this.add.text(px + 22, by + 66, done + ' / ' + total, {
        fontFamily: FONT_UI, fontSize: '16px', color: '#e8c98a'
      }).setOrigin(0, 0));

      // a progress bar, so the station's state reads without reading the words
      const barW = pw - 44;
      const bar = this.add.graphics();
      bar.fillStyle(0x4a4230, 1).fillRect(px + 22, by + 96, barW, 10);
      bar.fillStyle(0xf6e6bd, 0.25).fillRect(px + 22, by + 96, barW, 10);
      if (done > 0) {
        bar.fillStyle(0x9dffb0, 1).fillRect(px + 22 + barW * (1 - done / total), by + 96, barW * (done / total), 10);
      }
      bar.lineStyle(1.5, 0x6b5527, 0.9).strokeRect(px + 22, by + 96, barW, 10);
      panel.add(bar);

      const cy0 = by + 132, step = 84;
      c.missions.forEach((m, i) => {
        const idx = missionIndex(c, i);
        const isCleared = idx < prog;
        const isNext = nextJob && idx === prog;
        const y = cy0 + i * step;
        const card = this.add.graphics();
        card.fillStyle(0x000000, 0.45).fillRect(px + 22 + 4, y + 4, barW, 70);
        card.fillStyle(isCleared ? 0x22301f : isNext ? 0x3a3020 : 0x1d2018, 1).fillRect(px + 22, y, barW, 70);
        card.lineStyle(isNext ? 2.4 : 1.4, isCleared ? 0x8fe08a : isNext ? 0xe08a3c : 0x4a4a3c, isNext ? 0.95 : 0.6)
          .strokeRect(px + 22, y, barW, 70);
        card.fillStyle(isCleared ? 0x8fe08a : isNext ? 0xe08a3c : 0x4a4a3c, 1).fillRect(px + 22, y, 6, 70);
        panel.add(card);
        panel.add(this.add.text(px + pw - 44, y + 12, (i + 1) + '. ' + m.title, {
          fontFamily: FONT_DISP, fontSize: '23px',
          color: isCleared ? '#bcd7b4' : isNext ? '#f6e6bd' : '#8d8477', rtl: true
        }).setOrigin(1, 0));
        panel.add(this.add.text(px + pw - 44, y + 42, m.line, {
          fontFamily: FONT_UI, fontSize: '14px', color: isCleared ? '#93a88c' : '#b8a888', rtl: true
        }).setOrigin(1, 0));
        if (isCleared) {
          panel.add(this.add.text(px + 44, y + 34, '✓', {
            fontFamily: FONT_DISP, fontSize: '28px', color: '#8fe08a'
          }).setOrigin(0.5));
        } else if (!isNext) {
          panel.add(this.add.text(px + 44, y + 34, '🔒', { fontSize: '17px' }).setOrigin(0.5).setAlpha(0.6));
        } else {
          const zone = this.add.zone(px + 22 + barW / 2, y + 35, barW, 70).setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
          zone.on('pointerup', () => {
            this.sound.play('sfx_buttondown', { volume: 0.3 });
            const job = { def: m, city: c, index: i, flat: idx };
            window.__lastMission = job;
            this.scene.start('Brief', { mission: job });
          });
          panel.add(zone);
          const glow = this.add.rectangle(px + 22 + barW / 2, y + 35, barW, 70)
            .setStrokeStyle(2, 0xe08a3c, 0.9);
          panel.add(glow);
          this.tweens.add({ targets: glow, scaleX: 1.02, scaleY: 1.08, alpha: 0, duration: 1500, repeat: -1, ease: 'Quad.easeOut' });
        }
      });
    };

    // six labels, two columns, stacked in map order with a minimum gap: no two
    // can collide however close the real coordinates are
    const labelSpot = (() => {
      const order = node.map((n, i) => ({ id: n.city.id, y: n.p.y, x: n.p.x }))
        .sort((a, b) => a.y - b.y);
      const spots = {};
      const leftX = bx + 196, rightX = bx + bw - 26;
      let lastL = -1e9, lastR = -1e9;
      order.forEach((n, i) => {
        const right = i % 2 === 1;
        const minY = right ? lastR + 46 : lastL + 46;
        const y = Math.max(n.y, minY);
        if (right) { lastR = y; spots[n.id] = { side: 'right', x: rightX, y: y }; }
        else { lastL = y; spots[n.id] = { side: 'left', x: leftX, y: y }; }
      });
      return spots;
    })();

    const nodeGfx = this.add.graphics().setDepth(3);
    const drawLock = (g, x, y) => {
      // a lock drawn as a shape: the UI font has no padlock glyph
      g.fillStyle(0xcfd6c8, 0.9);
      g.fillRoundedRect(x - 5, y - 1, 10, 8, 1.5);
      g.lineStyle(1.6, 0xcfd6c8, 0.9);
      g.beginPath();
      g.arc(x, y - 2, 3.4, Math.PI, 0);
      g.strokePath();
    };

    const drawNodes = () => {
      nodeGfx.clear();
      rings.forEach((r) => r.destroy());
      rings.length = 0;
      node.forEach((n, i) => {
        const c = n.city, p = n.p;
        const done = isDone(c), open = canOpen(c);
        const isNext = nextJob && c.id === nextJob.city.id;
        const isSel = selected.id === c.id;
        const R = isNext ? 14 : 11;

        nodeGfx.fillStyle(0x000000, 0.55).fillCircle(p.x + 2, p.y + 3, R + 2);
        nodeGfx.fillStyle(done ? 0x8fe08a : open ? 0xe08a3c : 0x3a4a3c, 1).fillCircle(p.x, p.y, R);
        nodeGfx.lineStyle(2.5, 0x0b0f0a, 1).strokeCircle(p.x, p.y, R);
        if (isSel) nodeGfx.lineStyle(2.5, 0xffe6a8, 0.95).strokeCircle(p.x, p.y, R + 7);
        if (isNext) {
          const ring = this.add.circle(p.x, p.y, R + 6).setStrokeStyle(2, 0xe08a3c, 0.9);
          this.tweens.add({ targets: ring, radius: R + 22, alpha: 0, duration: 1500, repeat: -1, ease: 'Quad.easeOut' });
          rings.push(ring);
        }

        // the order, on the node itself
        this.add.text(p.x, p.y + 1, String(i + 1), {
          fontFamily: FONT_DISP, fontSize: (isNext ? 17 : 15) + 'px',
          color: done ? '#12300f' : open ? '#2a1400' : '#cfd6c8'
        }).setOrigin(0.5).setDepth(7);

        const L = labelSpot[c.id] || { side: 'right', x: p.x + 16, y: p.y };
        const rightSide = L.side === 'right';
        const lx = L.x, ly = L.y;
        if (Math.abs(lx - p.x) > 26 || Math.abs(ly - p.y) > 8) {
          // a leader line, so a moved label still belongs to its node
          const lead = this.add.graphics().setDepth(4);
          lead.lineStyle(1.4, 0x8d9a7a, 0.55);
          lead.lineBetween(p.x + (rightSide ? R + 2 : -R - 2), p.y, lx + (rightSide ? -4 : 4), ly);
          rings.push(lead);
        }
        const label = this.add.text(lx, ly, c.name, {
          fontFamily: FONT_DISP, fontSize: isNext || isSel ? '25px' : '20px',
          color: done ? '#dfe8cf' : open ? '#f6e6bd' : '#b9b3a0', rtl: true
        }).setOrigin(rightSide ? 0 : 1, 0.5).setDepth(5).setShadow(0, 2, 'rgba(0,0,0,.95)', 6, false, true);
        // the fraction reads as one Latin-order string, so it cannot flip in RTL
        const frac = this.add.text(lx, ly + 21, clearedIn(c) + ' / ' + c.missions.length, {
          fontFamily: FONT_UI, fontSize: '14px',
          color: done ? '#9fd49a' : open ? '#e8c98a' : '#8f8877'
        }).setOrigin(rightSide ? 0 : 1, 0.5).setDepth(5).setShadow(0, 2, 'rgba(0,0,0,.9)', 5, false, true);
        const mark = done ? '✓' : (!open ? '' : '');
        if (mark) {
          this.add.text(lx + (rightSide ? 0 : -6), ly - 24, mark, {
            fontFamily: FONT_DISP, fontSize: '17px', color: '#8fe08a'
          }).setOrigin(rightSide ? 0 : 1, 0.5);
        }
        if (!open) {
          const lg = this.add.graphics().setDepth(6);
          drawLock(lg, lx + (rightSide ? 7 : -7), ly - 22);
          rings.push(lg);
        }

        const hit = this.add.zone(p.x, p.y, 90, 54).setOrigin(0.5).setInteractive({ useHandCursor: open });
        hit.on('pointerup', () => {
          if (!open) { this.sound.play('sfx_buttonup', { volume: 0.2 }); return; }
          this.sound.play('sfx_buttondown', { volume: 0.22 });
          selected = c;
          drawNodes();
          drawPanel();
        });
        rings.push(label, frac);
      });
    };

    drawNodes();
    drawPanel();

    /* ---------------- header and footer ---------------- */
    const hb = this.add.graphics();
    hb.fillStyle(0x0b0d09, 0.96).fillRect(0, 0, W, 78);
    hb.fillStyle(0xd6a45a, 0.9).fillRect(0, 76, W, 2);
    this.add.text(W - 34, 18, 'المحطات', { fontFamily: FONT_DISP, fontSize: '42px', color: '#f3d18a', rtl: true })
      .setOrigin(1, 0).setShadow(0, 3, 'rgba(0,0,0,.8)', 6, false, true);
    this.add.text(34, 26, '‹ رجوع', { fontFamily: FONT_UI, fontSize: '18px', color: '#cdbb9b', rtl: true })
      .setOrigin(0, 0).setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.scene.start('Title'));
    this.add.text(W / 2, 28, 'خلصت ' + prog + ' من ' + chain.length + ' مهمة', {
      fontFamily: FONT_UI, fontSize: '17px', color: '#cdbb9b', rtl: true
    }).setOrigin(0.5, 0);

    /* ---------------- the key ---------------- */
    [['خلصت', '✓'], ['الجاية', '›'], ['مقفولة', '']].forEach(([t, mark], i) => {
      const x = W - 74 - i * 168;
      this.add.text(x, H - 26, mark, { fontFamily: FONT_DISP, fontSize: '17px', color: '#cdbb9b' })
        .setOrigin(0.5).setAlpha(0.9);
      this.add.text(x - 14, H - 26, t, { fontFamily: FONT_UI, fontSize: '15px', color: '#cdbb9b', rtl: true })
        .setOrigin(1, 0.5).setAlpha(0.9);
    });
    this.add.text(W - 560, H - 26, 'دوس على المحطة عشان تفتح مهماتها', {
      fontFamily: FONT_UI, fontSize: '15px', color: '#9a927e', rtl: true
    }).setOrigin(1, 0.5).setAlpha(0.85);

    veilIn(this, 260);
  }
}
