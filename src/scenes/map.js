/* ==========================================================================
   مهمات — the mission map. Egypt from the supplied boundary path, cities as
   nodes in unlock order, and the open city's missions in a column beside it.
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

  create() {
    applyRS(this);
    const W = GAME_W, H = GAME_H;

    this.add.rectangle(0, 0, W, H, 0x0d0f0b).setOrigin(0);

    /* ---------------- the board ---------------- */
    const bx = 34, by = 86, bw = 700, bh = H - 196;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.5).fillRect(bx + 7, by + 9, bw, bh);
    bg.fillStyle(0x10262b, 1).fillRect(bx, by, bw, bh);
    bg.lineStyle(2.5, 0x6b5527, 0.9).strokeRect(bx, by, bw, bh);
    for (let gx = bx + 36; gx < bx + bw; gx += 56) bg.lineStyle(1, 0x8d7444, 0.08).lineBetween(gx, by + 5, gx, by + bh - 5);
    for (let gy = by + 36; gy < by + bh; gy += 56) bg.lineStyle(1, 0x8d7444, 0.08).lineBetween(bx + 5, gy, bx + bw - 5, gy);

    /* ---------------- Egypt, from the supplied path ---------------- */
    const VB = (window.EGY && window.EGY.viewBox || '0 0 1124 1000').split(/\s+/).map(Number);
    const vw = VB[2] || 1124, vh = VB[3] || 1000;
    const pad = 16;
    const k = Math.min((bw - pad * 2) / vw, (bh - pad * 2) / vh);
    const ox = bx + (bw - vw * k) / 2, oy = by + (bh - vh * k) / 2;
    const P = (x, y) => ({ x: ox + x * k, y: oy + y * k });

    const land = this.add.graphics();
    land.fillStyle(0x9a8a58, 1);
    land.lineStyle(1.5, 0x2a2415, 0.9);
    const subs = window.EGY ? parsePath(window.EGY.path) : [];
    subs.forEach((sub) => {
      const pts = sub.map(([x, y]) => P(x, y));
      if (pts.length > 2) { land.fillPoints(pts, true); land.strokePoints(pts, true); }
    });

    const seaLbl = (x, y, t, ang) => {
      const s = this.add.text(x, y, t, { fontFamily: FONT_UI, fontSize: '14px', color: '#7fb6c8', rtl: true })
        .setOrigin(0.5).setAlpha(0.75);
      if (ang) s.setAngle(ang);
    };
    seaLbl(bx + bw * 0.40, by + 22, 'البحر المتوسط');
    seaLbl(bx + bw * 0.72, by + bh * 0.40, 'البحر الأحمر', -66);

    /* ---------------- cities ---------------- */
    const prog = missionProgress();
    const chain = missionChain();
    const curM = chain[Math.min(prog, chain.length - 1)];
    const anchors = (window.EGY && window.EGY.cities) || {};
    const norm = (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').trim();

    MISSION_CITIES.forEach((c) => {
      const a = anchors[norm(CITY_ANCHOR[c.id])] || [600, 200];
      const p = P(a[0], a[1]);
      const isCur = c.id === curM.city.id;
      const cleared = c.missions.filter((m, i) => missionIndex(c, i) < prog).length;
      const done = c.missions.length > 0 && cleared >= c.missions.length;
      const col = isCur ? 0xe08a3c : done ? 0x8fe08a : 0x5c5a4e;

      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.5).fillCircle(p.x + 2, p.y + 3, isCur ? 13 : 8);
      g.fillStyle(col, 1).fillCircle(p.x, p.y, isCur ? 11 : 7);
      g.lineStyle(2, 0x14150f, 0.9).strokeCircle(p.x, p.y, isCur ? 11 : 7);
      if (isCur) {
        const ring = this.add.circle(p.x, p.y, 18).setStrokeStyle(2, 0xe08a3c, 0.9);
        this.tweens.add({ targets: ring, radius: 30, alpha: 0, duration: 1400, repeat: -1, ease: 'Quad.easeOut' });
      }
      this.add.text(p.x - 16, p.y - 8, c.name, {
        fontFamily: FONT_DISP, fontSize: isCur ? '24px' : '18px',
        color: isCur ? '#f6e6bd' : c.art ? '#dfe8cf' : '#9a9484', rtl: true
      }).setOrigin(1, 0.5).setShadow(0, 2, 'rgba(0,0,0,.9)', 5, false, true);
      this.add.text(p.x - 16, p.y + 14,
        c.art ? (c.missions.length ? cleared + ' / ' + c.missions.length : '') : '🔒 مقفولة', {
          fontFamily: FONT_UI, fontSize: '13px', color: c.art ? '#e8c98a' : '#8d8477', rtl: true
        }).setOrigin(1, 0.5).setShadow(0, 2, 'rgba(0,0,0,.85)', 4, false, true);
    });

    /* ---------------- the open city's missions, in order ---------------- */
    const cy0 = 156, step = 78;
    this.add.text(W - 40, 92, 'مهمات ' + curM.city.name, {
      fontFamily: FONT_DISP, fontSize: '26px', color: '#f3d18a', rtl: true
    }).setOrigin(1, 0);
    this.add.text(W - 40, 124, 'بالترتيب، واحدة ورا التانية', {
      fontFamily: FONT_UI, fontSize: '14px', color: '#cdbb9b', rtl: true
    }).setOrigin(1, 0);

    curM.city.missions.forEach((m, i) => {
      const y = cy0 + i * step;
      const idx = missionIndex(curM.city, i);
      const cleared = idx < prog;
      const isNext = idx === prog;
      const col = cleared ? 0x8fe08a : isNext ? 0xe08a3c : 0x5c5a4e;
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.45).fillRect(W - 420 + 4, y + 4, 380, 64);
      g.fillStyle(cleared ? 0x2b3a26 : isNext ? 0x3a3020 : 0x24261e, 0.98).fillRect(W - 420, y, 380, 64);
      g.lineStyle(isNext ? 2.4 : 1.4, col, isNext ? 0.95 : 0.55).strokeRect(W - 420, y, 380, 64);
      g.fillStyle(col, 1).fillRect(W - 46, y, 6, 64);
      this.add.text(W - 64, y + 11, (i + 1) + '. ' + m.title, {
        fontFamily: FONT_DISP, fontSize: '22px', color: cleared ? '#bcd7b4' : isNext ? '#f6e6bd' : '#8d8477', rtl: true
      }).setOrigin(1, 0);
      this.add.text(W - 64, y + 40, m.line, {
        fontFamily: FONT_UI, fontSize: '14px', color: cleared ? '#93a88c' : '#b8a888', rtl: true
      }).setOrigin(1, 0);
      if (cleared) this.add.text(W - 400, y + 32, '✓', { fontFamily: FONT_DISP, fontSize: '26px', color: '#8fe08a' }).setOrigin(0.5);
      if (!cleared && !isNext) this.add.text(W - 400, y + 32, '🔒', { fontSize: '16px' }).setOrigin(0.5).setAlpha(0.6);
      if (isNext) {
        const zone = this.add.zone(W - 230, y + 32, 380, 64).setOrigin(0.5).setInteractive({ useHandCursor: true });
        zone.on('pointerup', () => {
          this.sound.play('sfx_buttondown', { volume: 0.3 });
          const job = { def: m, city: curM.city, index: i, flat: idx };
          window.__lastMission = job;          // so «تاني» can replay the same one
          this.scene.start('Brief', { mission: job });
        });
        const ring = this.add.rectangle(W - 230, y + 32, 380, 64).setStrokeStyle(2, 0xe08a3c, 0.9);
        this.tweens.add({ targets: ring, scaleX: 1.03, scaleY: 1.1, alpha: 0, duration: 1500, repeat: -1, ease: 'Quad.easeOut' });
      }
    });

    /* ---------------- header ---------------- */
    const hb = this.add.graphics();
    hb.fillStyle(0x0b0d09, 0.94).fillRect(0, 0, W, 74);
    hb.fillStyle(0xd6a45a, 0.9).fillRect(0, 72, W, 2);
    this.add.text(W - 34, 20, 'المهمات', { fontFamily: FONT_DISP, fontSize: '40px', color: '#f3d18a', rtl: true })
      .setOrigin(1, 0).setShadow(0, 3, 'rgba(0,0,0,.8)', 6, false, true);
    this.add.text(34, 28, '‹ رجوع', { fontFamily: FONT_UI, fontSize: '18px', color: '#cdbb9b', rtl: true })
      .setOrigin(0, 0).setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.scene.start('Title'));
    this.add.text(W / 2, 30, prog + ' من ' + chain.length + ' مهمة خلصت', {
      fontFamily: FONT_UI, fontSize: '17px', color: '#cdbb9b', rtl: true
    }).setOrigin(0.5, 0);

    /* ---------------- legend ---------------- */
    [['خلصت', 0x8fe08a], ['الجاية', 0xe08a3c], ['مقفولة', 0x5c5a4e]].forEach(([t, col], i) => {
      const x = W - 60 - i * 150;
      this.add.rectangle(x, H - 24, 13, 13, col).setOrigin(0.5);
      this.add.text(x - 13, H - 24, t, { fontFamily: FONT_UI, fontSize: '14px', color: '#cdbb9b', rtl: true })
        .setOrigin(1, 0.5);
    });
  }
}
