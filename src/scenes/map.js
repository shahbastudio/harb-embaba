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
    const clearedIn = (c) => c.missions.filter((m, i) => missionCleared(c.id, i)).length;
    const isDone = (c) => c.missions.length > 0 && clearedIn(c) >= c.missions.length;
    const started = (c) => clearedIn(c) > 0;
    // every station is open from the first launch, and clearing one city unlocks
    // nothing in another: only the four missions inside a city gate, in order.
    // So "next" is a per-city idea and the board must not imply an order between
    // stations.
    const nextIn = (c) => {
      for (let i = 0; i < c.missions.length; i++) {
        if (!missionCleared(c.id, i)) return { city: c, def: c.missions[i], index: i };
      }
      return null;
    };
    let lastCity = '';
    try { lastCity = localStorage.getItem('embaba.lastcity') || ''; } catch (e) {}
    // the cue points at the station he is in: the one he played last, else one he
    // has started and not finished, else the first unfinished one
    const homeCity = MISSION_CITIES.find((c) => c.id === lastCity && !isDone(c))
      || MISSION_CITIES.find((c) => started(c) && !isDone(c))
      || MISSION_CITIES.find((c) => !isDone(c))
      || MISSION_CITIES[0];
    const nextJob = nextIn(homeCity);
    const canOpen = () => true;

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
    const subs = window.EGY ? parsePath(window.EGY.path) : [];
    // fit the land to the frame: the board is the map, not a picture of one, so the
    // shape touches the edges with a small margin and the sea bleeds around it
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    subs.forEach((sub) => sub.forEach(([x, y]) => {
      mnx = Math.min(mnx, x); mxx = Math.max(mxx, x);
      mny = Math.min(mny, y); mxy = Math.max(mxy, y);
    }));
    const pad = 14;
    const k = Math.min((bw - pad * 2) / (mxx - mnx), (bh - pad * 2) / (mxy - mny));
    const ox = bx + (bw - (mxx - mnx) * k) / 2 - mnx * k;
    const oy = by + (bh - (mxy - mny) * k) / 2 - mny * k;
    const P = (x, y) => ({ x: ox + x * k, y: oy + y * k });

    // the sea, edge to edge behind the land
    // the sea is a gradient, not two bands: one edge anywhere reads as a mistake
    const seaKey = 'egy-sea-' + bw + 'x' + bh;
    if (this.textures.exists(seaKey)) this.textures.remove(seaKey);
    const stex = this.textures.createCanvas(seaKey, bw * 2, bh * 2);
    const sg = stex.getContext();
    const sgrad = sg.createLinearGradient(0, 0, 0, bh * 2);
    sgrad.addColorStop(0, '#091a21');
    sgrad.addColorStop(0.55, '#0c2530');
    sgrad.addColorStop(1, '#0f2c36');
    sg.fillStyle = sgrad;
    sg.fillRect(0, 0, bw * 2, bh * 2);
    stex.refresh();
    this.add.image(bx + 2, by + 2, seaKey).setOrigin(0, 0).setDisplaySize(bw - 4, bh - 4);

    // the land is painted once into a texture: a real gradient plus soft dune
    // wisps, so the ground reads as drawn rather than a flat cut, and there are
    // no band edges anywhere to catch the eye
    const SS = 2;
    const landKey = 'egy-land-' + bw + 'x' + bh;
    if (this.textures.exists(landKey)) this.textures.remove(landKey);
    const tex = this.textures.createCanvas(landKey, bw * SS, bh * SS);
    const g = tex.getContext();
    const pathOf = () => {
      g.beginPath();
      subs.forEach((sub) => {
        sub.forEach(([x, y], i) => {
          const q = P(x, y);
          const lx = (q.x - bx) * SS, ly = (q.y - by) * SS;
          if (i === 0) g.moveTo(lx, ly); else g.lineTo(lx, ly);
        });
        g.closePath();
      });
    };
    pathOf();
    g.fillStyle = '#8d7f4d';
    g.fill('evenodd');
    g.save();
    pathOf();
    g.clip('evenodd');
    const grd = g.createLinearGradient(0, 0, bw * SS * 0.2, bh * SS);
    grd.addColorStop(0, '#a99b64');
    grd.addColorStop(0.42, '#98894f');
    grd.addColorStop(0.76, '#877a45');
    grd.addColorStop(1, '#776a3d');
    g.fillStyle = grd;
    g.fillRect(0, 0, bw * SS, bh * SS);
    // soft ground: broad, round, low-alpha patches, never banded or streaked
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 34; i++) {
      const cx = rnd() * bw * SS, cy = rnd() * bh * SS;
      const rr = (110 + rnd() * 240) * SS;
      const light = rnd() > 0.42;
      const a = (light ? 0.035 : 0.030) + rnd() * 0.045;
      const gg = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gg.addColorStop(0, (light ? 'rgba(222,206,152,' : 'rgba(96,86,52,') + a.toFixed(3) + ')');
      gg.addColorStop(1, (light ? 'rgba(222,206,152,0)' : 'rgba(96,86,52,0)'));
      g.fillStyle = gg;
      g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    // the coastline: a dark edge with a thin light inner line, so the shape reads
    pathOf();
    g.lineJoin = 'round';
    g.lineWidth = 3.4 * SS;
    g.strokeStyle = 'rgba(26,22,11,0.95)';
    g.stroke();
    g.lineWidth = 1.2 * SS;
    g.strokeStyle = 'rgba(234,220,176,0.15)';
    g.stroke();
    tex.refresh();
    this.add.image(bx, by, landKey).setOrigin(0, 0).setDisplaySize(bw, bh);

    // the Nile, Aswan north through the valley to Cairo, then the delta fan.
    // It is the one line that makes the shape read as Egypt at a glance.
    const NILE = [[755.6, 784.1], [731.6, 618.9], [742, 545], [728, 470], [700, 405],
                  [662, 345], [632, 296], [614, 232], [604, 172], [601, 146]];
    // the delta fans: each mouth curves out on its own line, and the middle one
    // stops short of the coast instead of running to it
    const DELTA = [
      [[601, 146], [586, 126], [568, 100], [550, 74], [530, 40]],
      [[601, 146], [614, 124], [628, 100], [642, 74], [658, 40]],
      [[601, 146], [598, 122], [600, 96], [599, 58]]
    ];
    const water = this.add.graphics().setDepth(1);
    // the river is clipped to the land, so every branch ends exactly at the
    // shoreline instead of floating in the sea or stopping short of it
    const maskG = this.make.graphics({ add: false });
    maskG.fillStyle(0xffffff, 1);
    subs.forEach((sub) => {
      const pts = sub.map(([x, y]) => P(x, y));
      if (pts.length > 2) maskG.fillPoints(pts, true);
    });
    water.setMask(maskG.createGeometryMask());
    const spline = (pts) => {
      const v = pts.map(([x, y]) => P(x, y));
      return new Phaser.Curves.Spline(v).getPoints(90);
    };
    const river = (pts, w, core) => {
      const line = spline(pts);
      water.lineStyle(w, 0x2f5f62, 0.95).strokePoints(line, false);
      water.lineStyle(Math.max(1, w * 0.40), 0x8fc9c6, core).strokePoints(line, false);
    };
    river(NILE, 9, 0.62);
    DELTA.forEach((b) => river(b, 5.4, 0.5));
    // the two lakes: Nasser behind Aswan, and Qarun out by Fayoum
    const nasser = [[748, 795], [762, 832], [757, 884], [745, 930], [731, 930], [738, 876], [744, 832]];
    water.fillStyle(0x3a7376, 0.95);
    water.fillPoints(nasser.map(([x, y]) => P(x, y)), true);


    const seaLbl = (x, y, t, ang) => {
      const q = { x: x, y: y };
      const s2 = this.add.text(q.x, q.y, t, { fontFamily: FONT_UI, fontSize: '13px', color: '#7fb6c8', rtl: true })
        .setOrigin(0.5).setAlpha(0.65);
      if (ang) s2.setAngle(ang);
    };
    seaLbl(bx + bw * 0.90, by + bh * 0.56, 'البحر الأحمر', -64);
    seaLbl(bx + bw * 0.83, by + 26, 'البحر المتوسط');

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
      // the station panel carries four runs now, so it runs to the foot of the
      // screen instead of stopping with the map
      const rbh = H - by - 44;   // clear of the legend strip along the foot
      const pg = this.add.graphics();
      pg.fillStyle(0x000000, 0.55).fillRect(px + 7, by + 9, pw, rbh);
      pg.fillStyle(0x101a14, 1).fillRect(px, by, pw, rbh);
      pg.lineStyle(2.5, 0x6b5527, 0.9).strokeRect(px, by, pw, rbh);
      panel.add(pg);

      const done = clearedIn(c), total = c.missions.length || 1;
      panel.add(this.add.text(px + pw - 22, by + 18, c.name, {
        fontFamily: FONT_DISP, fontSize: '40px', color: '#f6e6bd', rtl: true
      }).setOrigin(1, 0));
      panel.add(this.add.text(px + pw - 22, by + 66, c.sub, {
        fontFamily: FONT_UI, fontSize: '16px', color: '#cdbb9b', rtl: true
      }).setOrigin(1, 0));
      panel.add(this.add.text(px + 22, by + 66, arNum(done) + ' من ' + arNum(total), {
        fontFamily: FONT_UI, fontSize: '16px', color: '#e8c98a'
      }).setOrigin(0, 0));

      // a progress bar, so the station's state reads without reading the words
      const barW = pw - 44;
      const bar = this.add.graphics();
      bar.fillStyle(0x0a0d07, 1).fillRect(px + 22, by + 95, barW, 12);
      bar.fillStyle(0xffffff, 0.03).fillRect(px + 22, by + 95, barW, 1);
      if (done > 0) {
        // RTL: the filled part grows from the right edge
        bar.fillStyle(0x9dffb0, 1).fillRect(px + 22 + barW * (1 - done / total), by + 95, barW * (done / total), 12);
      }
      bar.lineStyle(1, 0x3b3218, 1).strokeRect(px + 22, by + 95, barW, 12);
      panel.add(bar);

      const cy0 = by + 128;
      const intelH = 152;                      // the station block under the runs
      const rowsAvail = (by + rbh) - 18 - intelH - cy0;
      const step = Math.max(56, Math.min(84, Math.floor(rowsAvail / Math.max(1, c.missions.length))));
      const cardH = step - 14;
      c.missions.forEach((m, i) => {
        const idx = missionIndex(c, i);
        const isCleared = missionCleared(c.id, i);
        // inside a city the four missions still gate in order: the first is always
        // open, the rest need the one before them cleared
        const isOpen = isCleared || i === 0 || missionCleared(c.id, i - 1);
        const isNext = nextJob && nextJob.city.id === c.id && nextJob.index === i;
        const y = cy0 + i * step;
        const card = this.add.graphics();
        card.fillStyle(0x000000, 0.45).fillRect(px + 22 + 4, y + 4, barW, cardH);
        card.fillStyle(isCleared ? 0x22301f : isNext ? 0x3a3020 : isOpen ? 0x24281c : 0x1d2018, 1).fillRect(px + 22, y, barW, cardH);
        card.lineStyle(isNext ? 2.4 : 1.4, isCleared ? 0x8fe08a : isNext ? 0xe08a3c : isOpen ? 0x6b6a52 : 0x4a4a3c, isNext ? 0.95 : 0.6)
          .strokeRect(px + 22, y, barW, cardH);
        card.fillStyle(isCleared ? 0x8fe08a : isNext ? 0xe08a3c : isOpen ? 0x6b6a52 : 0x4a4a3c, 1).fillRect(px + 22, y, 6, cardH);
        panel.add(card);
        const tSize = cardH >= 58 ? 23 : 20;
        panel.add(this.add.text(px + pw - 44, y + Math.round(cardH * 0.14), (i + 1) + '. ' + m.title, {
          fontFamily: FONT_DISP, fontSize: tSize + 'px',
          color: isCleared ? '#bcd7b4' : isNext ? '#f6e6bd' : isOpen ? '#e6d3b3' : '#8d8477', rtl: true
        }).setOrigin(1, 0));
        panel.add(this.add.text(px + pw - 44, y + cardH - 22, m.line, {
          fontFamily: FONT_UI, fontSize: '13px', color: isCleared ? '#93a88c' : '#b8a888', rtl: true
        }).setOrigin(1, 0));
        if (isCleared) {
          panel.add(this.add.text(px + 44, y + cardH / 2, '✓', {
            fontFamily: FONT_DISP, fontSize: '28px', color: '#8fe08a'
          }).setOrigin(0.5));
        } else if (!isOpen) {
          const lg = this.add.graphics();
          lg.fillStyle(0x9aa392, 0.75);
          lg.fillRoundedRect(px + 38, y + cardH / 2 - 2, 12, 10, 2);
          lg.lineStyle(2, 0x9aa392, 0.75);
          lg.beginPath();
          lg.arc(px + 44, y + cardH / 2 - 2, 4.2, Math.PI, 0);
          lg.strokePath();
          panel.add(lg);
        }
        // a cleared mission is still his to play: the picker is not a queue
        if (isOpen) {
          const zone = this.add.zone(px + 22 + barW / 2, y + cardH / 2, barW, cardH).setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
          zone.on('pointerup', () => {
            this.sound.play('sfx_buttondown', { volume: 0.3 });
            // remember the station he is playing, so the map's cue comes back to it
            try { localStorage.setItem('embaba.lastcity', c.id); } catch (e) {}
            const job = { def: m, city: c, index: i, flat: idx };
            window.__lastMission = job;
            this.scene.start('Brief', { mission: job });
          });
          panel.add(zone);
        }
        if (isNext) {
          const glow = this.add.rectangle(px + 22 + barW / 2, y + cardH / 2, barW, cardH)
            .setStrokeStyle(2, 0xe08a3c, 0.9);
          panel.add(glow);
          this.tweens.add({ targets: glow, scaleX: 1.02, scaleY: 1.08, alpha: 0, duration: 1500, repeat: -1, ease: 'Quad.easeOut' });
        }
      });

      // the panel's lower half carries the station's own line, so it never reads
      // as an unfinished panel
      const m0 = c.missions[0];
      const rw = m0.reward || {};
      const iy = Math.min(cy0 + c.missions.length * step + 6, by + rbh - intelH);
      const head = this.add.text(px + pw - 30, iy + 12, c.name + ' — ' + c.sub, {
        fontFamily: FONT_DISP, fontSize: '23px', color: '#f3d18a', rtl: true
      }).setOrigin(1, 0);
      const rows = [
        'المعلم · ' + c.landmark,
        'الأحياء · ' + (c.districts || []).join(' · '),
        'المهمة · ' + m0.title + ' — ' + m0.line,
        'المكافأة · ' + (rw.kind === 'weapon' ? 'سلاح جديد' : arNum(rw.amount || 0) + ' نقطة')
      ];
      const wrapW = barW - 32;
      const texts = rows.map((t, i2) => this.add.text(px + pw - 30, iy + 44 + i2 * 26, t, {
        fontFamily: FONT_UI, fontSize: '15px', color: i2 === 2 ? '#efe2bd' : '#d8cdb0', rtl: true,
        wordWrap: { width: wrapW, useAdvancedWrap: true }
      }).setOrigin(1, 0));
      const boxH = Math.max(head.y + head.height, ...texts.map((t) => t.y + t.height)) - iy + 14;
      const box = this.add.graphics();
      box.fillStyle(0x1d2018, 1).fillRect(px + 22, iy, barW, boxH);
      box.lineStyle(1.4, 0x6b5527, 0.95).strokeRect(px + 22, iy, barW, boxH);
      box.fillStyle(0x6b5527, 1).fillRect(px + 22, iy, 6, boxH);
      panel.add(box);
      panel.add(head);
      texts.forEach((t) => panel.add(t));
    };

    // every label sits beside its own node, 8 px from the marker. Only القاهرة and
    // الجيزة need a side, because they are six map units apart: Cairo's label goes
    // east, Giza's west, and the crossing disappears.
    // station 4 sits against the Suez Canal, so its label goes on the land side
    // and drops a line to clear القاهرة's label above it
    const SIDE = { cairo: 'left', embaba: 'left', alex: 'left', portsaid: 'left',
                   luxor: 'left', aswan: 'right' };
    const DY = { embaba: 16 };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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
      rings.forEach((r) => { this.tweens.killTweensOf(r); r.destroy(); });
      rings.length = 0;
      node.forEach((n, i) => {
        const c = n.city, p = n.p;
        const done = isDone(c), open = canOpen(c);
        const isNext = nextJob && c.id === nextJob.city.id;
        const isSel = selected.id === c.id;
        const R = isNext ? 14 : 11;

        // a solid footing first: the Nile runs under the valley stations and a
        // soft shadow alone let the water tint through the marker
        nodeGfx.fillStyle(0x0b0f0a, 1).fillCircle(p.x, p.y, R + 3);
        nodeGfx.fillStyle(0x000000, 0.55).fillCircle(p.x + 2, p.y + 3, R + 2);
        nodeGfx.fillStyle(done ? 0x8fe08a : isNext ? 0xe08a3c : 0x7a8a66, 1).fillCircle(p.x, p.y, R);
        nodeGfx.lineStyle(2.5, 0x0b0f0a, 1).strokeCircle(p.x, p.y, R);
        if (isSel) nodeGfx.lineStyle(2.5, 0xffe6a8, 0.95).strokeCircle(p.x, p.y, R + 7);
        if (isNext) {
          // the pulse stays inside the label gap so it never runs through the text
          const ring = this.add.circle(p.x, p.y, R + 4).setStrokeStyle(2, 0xe08a3c, 0.55);
          this.tweens.add({ targets: ring, radius: R + 11, alpha: 0, duration: 1500, repeat: -1, ease: 'Quad.easeOut' });
          rings.push(ring);
        }

        // no order numbers on the nodes any more: the stations are all open from
        // the start, so numbering them 1..6 would promise a sequence that is gone
        // the two northern stations are 8 px apart, so their labels stack instead
        // of running into one line: Alexandria below its ring, Port Said above
        // the north is tight: Cairo and Giza are 22 px apart, so the pair is taken
        // out of the row entirely. Cairo below node 3, Giza above node 4, and the
        // fraction inline on the outer side of each.
        const VPOS = {
          alex: { dir: 'below', dx: -35, gap: 22, inline: null },
          cairo: { dir: 'below', dx: -30, gap: 24, inline: 'west' },
          // station 4 sits against the canal: its label goes below the ring on
          // the land side, clear of Cairo's label above it and clear of the water
          embaba: { dir: 'below', dx: -46, gap: 30, inline: 'west' },
          portsaid: { dir: 'east', dy: 12, gap: 15, inline: null }
        };
        if (VPOS[c.id]) {
          const v = VPOS[c.id];
          const below = v.dir === 'below';
          const lb = this.add.text(0, 0, c.name, {
            fontFamily: FONT_DISP, fontSize: '18px',
            color: done ? '#e6f0d6' : isNext ? '#f6e6bd' : '#ded5bd', rtl: true
          }).setOrigin(0.5, 0.5).setDepth(5).setShadow(0, 2, 'rgba(0,0,0,.95)', 6, false, true);
          const gap = v.gap || 22;
          const east = v.dir === 'east';
          const ly2 = east
            ? p.y + (v.dy || 0)
            : below
              ? Math.min(p.y + R + gap, by + bh - 42)
              : Math.max(p.y - R - gap, by + 13);
          const cx = east
            ? p.x + R + gap
            : clamp(p.x + (v.dx || 0), bx + 14 + lb.width / 2, bx + bw - 14 - lb.width / 2);
          lb.setOrigin(east ? 0 : 0.5, 0.5).setPosition(cx, ly2);
          const txt = arNum(clearedIn(c)) + ' من ' + arNum(c.missions.length);
          const fr = this.add.text(0, 0, txt, {
            fontFamily: FONT_UI, fontSize: '13px',
            color: done ? '#a8dca2' : isNext ? '#e8c98a' : '#c9bd9c'
          }).setDepth(5).setShadow(0, 2, 'rgba(0,0,0,.9)', 5, false, true);
          let mx;
          if (v.inline === 'west') {
            const leftEdge = east ? cx : cx - lb.width / 2;
            fr.setOrigin(1, 0.5).setPosition(leftEdge - 12, ly2);
            mx = leftEdge - fr.width - 10;
          } else if (v.inline === 'east') {
            const fx2 = east ? cx + lb.width + 12 : cx + lb.width / 2 + 12;
            fr.setOrigin(0, 0.5).setPosition(fx2, ly2);
            mx = fr.x + fr.width + 10;
          } else {
            const fx = east ? cx + lb.width - fr.width : cx - fr.width / 2;
            fr.setOrigin(0, 0.5).setPosition(fx, ly2 + 18);
            mx = fx + fr.width + 10;
          }
          const fy = fr.y;
          if (done) {
            this.add.text(mx, fy, '✓', { fontFamily: FONT_DISP, fontSize: '15px', color: '#8fe08a' })
              .setOrigin(0.5).setDepth(6);
          } else if (!open) {
            const lg = this.add.graphics().setDepth(6);
            drawLock(lg, mx, fy);
            rings.push(lg);
          }
          const hit0 = this.add.zone(p.x, p.y, 90, 54).setOrigin(0.5).setInteractive({ useHandCursor: open });
          hit0.on('pointerup', () => {
            if (!open) { this.sound.play('sfx_buttonup', { volume: 0.2 }); return; }
            this.sound.play('sfx_buttondown', { volume: 0.22 });
            selected = c; drawNodes(); drawPanel();
          });
          rings.push(lb, fr);
          return;
        }

        // the label sits beside its own marker, 8 px clear of the ring, and is
        // measured before it is placed so it can never leave the board
        const fs = isNext || isSel ? '25px' : '20px';
        const label = this.add.text(0, 0, c.name, {
          fontFamily: FONT_DISP, fontSize: fs,
          color: done ? '#e6f0d6' : open ? '#f6e6bd' : '#ded5bd', rtl: true
        }).setOrigin(0, 0.5).setDepth(5).setShadow(0, 2, 'rgba(0,0,0,.95)', 6, false, true);
        const fw = label.width;
        const PAD = 12, GAPX = 15;
        const ly = clamp(p.y + (DY[c.id] || 0), by + 20, by + bh - 32);
        const roomR = (bx + bw - PAD) - (p.x + R + GAPX);
        const roomL = (p.x - R - GAPX) - (bx + PAD);
        let side = SIDE[c.id] || 'right';
        if (side === 'right' && roomR < fw) side = roomL > roomR ? 'left' : 'right';
        else if (side === 'left' && roomL < fw) side = roomR > roomL ? 'right' : 'left';
        const rightSide = side === 'right';
        let lx = rightSide ? p.x + R + GAPX : p.x - R - GAPX;
        lx = rightSide ? Math.min(lx, bx + bw - PAD - fw) : Math.max(lx, bx + PAD + fw);
        label.setPosition(lx, ly).setOrigin(rightSide ? 0 : 1, 0.5);
        if (Math.abs(lx - p.x) > 34) {
          // a leader line, so a moved label still belongs to its node
          const lead = this.add.graphics().setDepth(4);
          lead.lineStyle(1.4, 0x8d9a7a, 0.55);
          lead.lineBetween(p.x + (rightSide ? R + 2 : -R - 2), p.y, lx + (rightSide ? -4 : 4), ly);
          rings.push(lead);
        }
        // the fraction reads as one Latin-order string, so it cannot flip in RTL
        const frac = this.add.text(lx, ly + 20, arNum(clearedIn(c)) + ' من ' + arNum(c.missions.length), {
          fontFamily: FONT_UI, fontSize: '14px',
          color: done ? '#a8dca2' : open ? '#e8c98a' : '#c9bd9c'
        }).setOrigin(rightSide ? 0 : 1, 0.5).setDepth(5).setShadow(0, 2, 'rgba(0,0,0,.9)', 5, false, true);
        const markX = rightSide ? lx + frac.width + 11 : lx - frac.width - 11;
        if (done) {
          this.add.text(markX, ly + 20, '✓', {
            fontFamily: FONT_DISP, fontSize: '16px', color: '#8fe08a'
          }).setOrigin(0.5).setDepth(6);
        } else if (!open) {
          const lg = this.add.graphics().setDepth(6);
          drawLock(lg, markX, ly + 20);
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
    this.add.text(W / 2, 28, 'خلصت ' + arNum(prog) + ' من ' + arNum(chain.length) + ' مهام', {
      fontFamily: FONT_UI, fontSize: '17px', color: '#cdbb9b', rtl: true
    }).setOrigin(0.5, 0);

    /* ---------------- the key ---------------- */
    [['خلصت', '✓'], ['الجاية', '›']].forEach(([t, mark], i) => {
      const x = W - 74 - i * 168;
      this.add.text(x, H - 26, mark, { fontFamily: FONT_DISP, fontSize: '17px', color: '#cdbb9b' })
        .setOrigin(0.5).setAlpha(0.9);
      this.add.text(x - 14, H - 26, t, { fontFamily: FONT_UI, fontSize: '15px', color: '#cdbb9b', rtl: true })
        .setOrigin(1, 0.5).setAlpha(0.9);
    });
    // the sea is named here, not in the water: the strip above Alexandria is 20 px
    const sw = this.add.graphics();
    [['البحر المتوسط', 44], ['البحر الأحمر', 214]].forEach(([t, x]) => {
      sw.fillStyle(0x1d4451, 1).fillRect(x, H - 31, 16, 10);
      sw.lineStyle(1, 0x3d7a86, 0.9).strokeRect(x, H - 31, 16, 10);
      this.add.text(x + 24, H - 26, t, {
        fontFamily: FONT_UI, fontSize: '15px', color: '#7fb6c8', rtl: true
      }).setOrigin(0, 0.5).setAlpha(0.85);
    });
    this.add.text(W - 560, H - 26, 'دوس على المحطة عشان تفتح مهماتها', {
      fontFamily: FONT_UI, fontSize: '15px', color: '#9a927e', rtl: true
    }).setOrigin(1, 0.5).setAlpha(0.85);

    veilIn(this, 260);
  }
}
