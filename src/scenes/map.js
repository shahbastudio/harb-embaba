/* ==========================================================================
   المحطات — the station map, in three design directions.

   One scene, three skins. Everything that is not paint is shared: the six
   cities, the four missions inside each, progress as city:mission keys, and
   the rule that every city is open from the first launch while the missions
   inside a city gate in order.

   Pick the direction with ?map=atlas|night|minimal (default atlas).
   ========================================================================== */
'use strict';

// he picked الأطلس, so it is the map: the other two directions were removed
// rather than left behind a query string. A few inert S.key checks remain from
// the shared painter and come out in the next pass.
const MAP_SKIN = 'atlas';

/* ---------- the three directions ------------------------------------------
   atlas   premium cartographic: a printed sheet, warm paper, engraved sea,
           the Nile as the hero, stations as cartographic seals
   night   dark cinematic: a night map, land as a dark mass with a rim light,
           the Nile and the stations glowing
   minimal modern: one flat silhouette on paper, big confident Arabic type,
           one accent colour, no ornament
   ------------------------------------------------------------------------- */
const MAP_SKINS = {
  atlas: {
    key: 'atlas',
    page: 0x151009, pageGlow: 0x3a2a12, header: 0x1b140c, headerRule: 0xd6a45a,
    title: '#f3d18a', back: '#e4cf9f', dim: '#b8a680',
    sheet: '#e9dcbe', sheetEdge: '#4a3a22', sheetGold: '#b8862f',
    seaTop: '#9bb6b0', seaBot: '#86a19c', seaInk: '#7d9a94', seaLine: 'rgba(60,90,86,.16)',
    land: '#dfcda4', landHi: '#efe0bd', landLo: '#c9b585', coast: 'rgba(58,46,28,.9)',
    nile: '#6f9fb0', nileCore: '#cfe6e6',
    ink: '#33291a', inkSoft: '#6d5c3d', inkFaint: '#8f7d5c',
    done: '#3f6b3a', next: '#a8341f', idle: '#8a7a5c',
    tagFill: '#f1e6cb', tagEdge: '#b9a67c', tagText: '#33291a',
    panelFill: '#efe4ca', panelEdge: '#b9a67c', panelInk: '#33291a', panelSoft: '#6d5c3d',
    panelHead: '#8a2f18', panelRule: '#b9a67c', cardCleared: '#e2e6cd', cardOpen: '#f6eed6', cardLocked: '#e6ddc4',
    rowRule: 'rgba(74,58,34,.22)', accent: '#b8862f'
  },
};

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

/* where each station's name tag sits, measured from its node. The delta is
   crowded: القاهرة and إمبابة are 15 px apart, so their tags take opposite
   sides and the northern pair stacks instead of running together. */
const TAGPOS = {
  alex:     { side: -1, dx: 16, dy: 0 },
  portsaid: { side: 1,  dx: 16, dy: 0 },
  cairo:    { side: -1, dx: 16, dy: 16 },
  embaba:   { side: 1,  dx: 16, dy: 20 },
  luxor:    { side: 1,  dx: 16, dy: 0 },
  aswan:    { side: 1,  dx: 16, dy: 0 }
};
const NUDGE = { cairo: [-9, -9], embaba: [9, 9] };
/* the same tag, nudged per direction: the sheet has a frame the tags must stay
   inside, and the flat silhouette has no frame at all */
const TAGSKIN = {
  atlas:   { alex: { dy: -16 }, portsaid: { dy: -2 } },
  night:   { alex: { dy: -16 }, portsaid: { dy: -2 } },
  minimal: { alex: { dy: -24, dx: 10 }, portsaid: { dy: 24, dx: 14 }, embaba: { dy: 24 } }
};

class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }

  preload() {}

  create() {
    setBleed('assets/scenery/title/pan.webp');   // the page either side of the canvas carries the street
    if (typeof CoopUI !== 'undefined') CoopUI.presence();
    applyRS(this);
    const W = GAME_W, H = GAME_H;
    const S = this.S = MAP_SKINS[MAP_SKIN] || MAP_SKINS.atlas;
    this.W = W; this.H = H;

    /* ---------------- data (identical in all three directions) ------------- */
    const clearedIn = (c) => c.missions.filter((m, i) => missionCleared(c.id, i)).length;
    const isDone = (c) => c.missions.length > 0 && clearedIn(c) >= c.missions.length;
    const started = (c) => clearedIn(c) > 0;
    const nextIn = (c) => {
      for (let i = 0; i < c.missions.length; i++) {
        if (!missionCleared(c.id, i)) return { city: c, def: c.missions[i], index: i };
      }
      return null;
    };
    let lastCity = '';
    try { lastCity = localStorage.getItem('embaba.lastcity') || ''; } catch (e) {}
    const homeCity = MISSION_CITIES.find((c) => c.id === lastCity && !isDone(c))
      || MISSION_CITIES.find((c) => started(c) && !isDone(c))
      || MISSION_CITIES.find((c) => !isDone(c))
      || MISSION_CITIES[0];
    const nextJob = nextIn(homeCity);
    let selected = (nextJob && nextJob.city) || MISSION_CITIES[0];
    const prog = missionProgress(), chain = missionChain();
    this.sel = selected;
    this.d = { clearedIn, isDone, started, nextJob, prog, chain };

    /* ---------------- geometry ---------------- */
    const bx = 34, by = 96, bw = 706, bh = 520;
    this.G = { bx, by, bw, bh };
    const VB = (window.EGY && window.EGY.viewBox || '0 0 1124 1000').split(/\s+/).map(Number);
    const subs = this.subs = window.EGY ? parsePath(window.EGY.path) : [];
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    subs.forEach((sub) => sub.forEach(([x, y]) => {
      mnx = Math.min(mnx, x); mxx = Math.max(mxx, x);
      mny = Math.min(mny, y); mxy = Math.max(mxy, y);
    }));
    const pad = S.key === 'minimal' ? 26 : 16;
    const k = Math.min((bw - pad * 2) / (mxx - mnx), (bh - pad * 2) / (mxy - mny));
    const ox = bx + (bw - (mxx - mnx) * k) / 2 - mnx * k;
    const oy = by + (bh - (mxy - mny) * k) / 2 - mny * k;
    const P = this.P = (x, y) => ({ x: ox + x * k, y: oy + y * k });
    this.k = k;

    const anchors = (window.EGY && window.EGY.cities) || {};
    const norm = (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').trim();
    this.node = MISSION_CITIES.map((c) => {
      const a = anchors[norm(CITY_ANCHOR[c.id])] || [600, 300];
      const n = NUDGE[c.id] || [0, 0];
      const p = P(a[0], a[1]);
      return { city: c, p: { x: p.x + n[0], y: p.y + n[1] } };
    });

    this.paintPage();
    this.paintBoard();
    this.stationLayer();

    // in a room, the friend's pick arrives here and opens the same briefing
    if (typeof COOP !== 'undefined' && COOP.room) {
      COOP.clear();
      COOP.on('mission', (msg) => {
        if (!msg || msg.kind !== 'mission') return;
        const city = MISSION_CITIES.find((c) => c.id === msg.city);
        if (!city || !city.missions[msg.index]) return;
        const job = { def: city.missions[msg.index], city, index: msg.index,
          flat: missionIndex(city, msg.index) };
        window.__lastMission = job;
        this.scene.start('Brief', { mission: job });
      });
    }
    veilIn(this, 260);
  }

  /* ================================================================ page */
  paintPage() {
    const { W, H } = this, S = this.S;
    this.add.rectangle(0, 0, W, H, S.page, 1).setOrigin(0);
    // one soft light, so the flat page colour is never dead flat
    const glow = this.add.graphics().setDepth(0);
    for (let i = 6; i >= 1; i--) {
      glow.fillStyle(S.pageGlow, 0.016 * i).fillCircle(W * 0.30, H * 0.12, 150 + i * 96);
    }
    const hb = this.add.graphics().setDepth(2);
    hb.fillStyle(S.header, S.key === 'minimal' ? 1 : 0.94).fillRect(0, 0, W, 74);
    hb.fillStyle(S.headerRule, S.key === 'minimal' ? 1 : 0.9).fillRect(0, 72, W, S.key === 'minimal' ? 1.5 : 2);
    if (S.key === 'atlas') {
      hb.fillStyle(S.headerRule, 0.35).fillRect(0, 68, W, 1);
    }this.add.text(W - 34, S.key === 'minimal' ? 12 : 14, 'المحطات', {
      fontFamily: FONT_DISP, fontSize: S.key === 'minimal' ? '46px' : '40px',
      color: S.title, rtl: true
    }).setOrigin(1, 0).setDepth(3);
    this.add.text(34, 28, '‹ رجوع', {
      fontFamily: FONT_UI, fontSize: '17px', color: S.back, rtl: true
    }).setOrigin(0, 0).setDepth(3).setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.scene.start('Title'));
    const d = this.d;
    const starSum = (typeof starsTotal === 'function') ? starsTotal() : 0;
    const allDone = d.chain.length > 0 && d.prog >= d.chain.length;
    this.add.text(W / 2, 27, (allDone
      ? 'خلصت الحملة كلها — ' + arNum(d.prog) + ' مهمة'
      : 'خلصت ' + arNum(d.prog) + ' من ' + arNum(d.chain.length) + ' مهام') +
      (starSum ? '  ·  ★ ' + arNum(starSum) : ''), {
      fontFamily: FONT_UI, fontSize: '16px', color: allDone ? '#ffd97a' : S.dim, rtl: true
    }).setOrigin(0.5, 0).setDepth(3);

    // footer: the hint, and the two seas named outside the water
    const fy = H - 22;
    const f = this.add.graphics().setDepth(2);
    if (S.key === 'minimal') {
      f.fillStyle(S.headerRule, 1).fillRect(34, H - 52, W - 68, 1);
    } else {
      f.fillStyle(S.headerRule, 0.22).fillRect(34, H - 50, W - 68, 1);
    }
    this.add.text(W - 34, fy, 'دوس على المحطة عشان تفتح مهماتها', {
      fontFamily: FONT_UI, fontSize: '15px', color: S.dim, rtl: true
    }).setOrigin(1, 0.5).setDepth(3);
    if (S.key !== 'minimal') [['البحر المتوسط', 34], ['البحر الأحمر', 200]].forEach(([t, x]) => {
      const g = this.add.graphics().setDepth(3);
      g.fillStyle(Phaser.Display.Color.HexStringToColor(S.seaBot || S.land).color, S.key === 'minimal' ? 0.9 : 1)
        .fillRect(x, fy - 5, 14, 9);
      g.lineStyle(1, Phaser.Display.Color.HexStringToColor(S.seaInk).color, 0.8).strokeRect(x, fy - 5, 14, 9);
      this.add.text(x + 22, fy, t, {
        fontFamily: FONT_UI, fontSize: '14px', color: S.seaInk, rtl: true
      }).setOrigin(0, 0.5).setDepth(3).setAlpha(0.95);
    });
    [['خلصت', '✓'], ['الجاية', '›']].forEach(([t, mark], i) => {
      const x = W - 520 - i * 130;
      this.add.text(x, fy, mark, { fontFamily: FONT_DISP, fontSize: '16px', color: S.dim })
        .setOrigin(0.5).setDepth(3);
      this.add.text(x - 12, fy, t, { fontFamily: FONT_UI, fontSize: '14px', color: S.dim, rtl: true })
        .setOrigin(1, 0.5).setDepth(3);
    });
  }

  /* =============================================================== board */
  paintBoard() {
    const S = this.S, { bx, by, bw, bh } = this.G;
    const P = this.P, subs = this.subs;
    const d = this.d;
    const pathOf = (g, scale, dx, dy) => {
      g.beginPath();
      subs.forEach((sub) => {
        sub.forEach(([x, y], i) => {
          const q = P(x, y);
          const lx = (q.x - dx) * scale, ly = (q.y - dy) * scale;
          if (i === 0) g.moveTo(lx, ly); else g.lineTo(lx, ly);
        });
        g.closePath();
      });
    };
    const hx = (c) => Phaser.Display.Color.HexStringToColor(c).color;

    /* ---- the sheet / frame ---- */
    if (S.key === 'atlas') {
      const sh = this.add.graphics().setDepth(1);
      sh.fillStyle(0x000000, 0.5).fillRect(bx + 8, by + 10, bw, bh);
      sh.fillStyle(hx(S.sheet), 1).fillRect(bx, by, bw, bh);
      // paper: a warm wash, a few broad stains, and a fine grain on top
      const SS = 2;
      const key = 'map-paper-' + bw + 'x' + bh;
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, bw * SS, bh * SS);
      const g = tex.getContext();
      g.fillStyle = S.sheet; g.fillRect(0, 0, bw * SS, bh * SS);
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 22; i++) {
        const cx = rnd() * bw * SS, cy = rnd() * bh * SS, rr = (90 + rnd() * 220) * SS;
        const gg = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
        gg.addColorStop(0, 'rgba(160,132,86,' + (0.03 + rnd() * 0.05).toFixed(3) + ')');
        gg.addColorStop(1, 'rgba(160,132,86,0)');
        g.fillStyle = gg; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 5200; i++) {
        g.fillStyle = 'rgba(90,72,44,' + (0.02 + rnd() * 0.05).toFixed(3) + ')';
        g.fillRect(rnd() * bw * SS, rnd() * bh * SS, 1, 1);
      }
      tex.refresh();
      this.add.image(bx, by, key).setOrigin(0).setDisplaySize(bw, bh).setDepth(1);
      // the printed frame: a double rule with corner ticks
      const fr = this.add.graphics().setDepth(6);
      fr.lineStyle(2.5, hx(S.sheetEdge), 0.95).strokeRect(bx + 8, by + 8, bw - 16, bh - 16);
      fr.lineStyle(1, hx(S.sheetGold), 0.75).strokeRect(bx + 14, by + 14, bw - 28, bh - 28);
      [[bx + 8, by + 8, 1, 1], [bx + bw - 8, by + 8, -1, 1], [bx + 8, by + bh - 8, 1, -1], [bx + bw - 8, by + bh - 8, -1, -1]]
        .forEach(([x, y, sx, sy]) => {
          fr.lineStyle(2, hx(S.sheetGold), 0.9);
          fr.lineBetween(x, y, x + 22 * sx, y);
          fr.lineBetween(x, y, x, y + 22 * sy);
        });
      // the cartouche: what the sheet is, and its scale, in the empty western desert
      const cx0 = bx + 30, cy0 = by + bh - 116, cw0 = 224, ch0 = 86;
      fr.fillStyle(hx('#efe3c6'), 0.92).fillRect(cx0, cy0, cw0, ch0);
      fr.lineStyle(1, hx(S.sheetGold), 0.85).strokeRect(cx0, cy0, cw0, ch0);
      fr.lineStyle(1, hx(S.sheetEdge), 0.35).strokeRect(cx0 + 4, cy0 + 4, cw0 - 8, ch0 - 8);
      this.add.text(cx0 + cw0 - 12, cy0 + 9, 'خريطة المحطات', {
        fontFamily: FONT_DISP, fontSize: '21px', color: '#33291a', rtl: true
      }).setOrigin(1, 0).setDepth(7);
      this.add.text(cx0 + cw0 - 12, cy0 + 34, 'ست محطات · أربع مهام في كل محطة', {
        fontFamily: FONT_UI, fontSize: '11px', color: '#6d5c3d', rtl: true
      }).setOrigin(1, 0).setDepth(7);
      // a north arrow in the sea, where a printed map puts it
      const nx = bx + 44, ny = by + 44;
      fr.fillStyle(hx('#4a3a22'), 0.9);
      fr.fillPoints([{ x: nx, y: ny - 16 }, { x: nx + 6, y: ny + 6 }, { x: nx, y: ny + 1 }, { x: nx - 6, y: ny + 6 }], true);
      this.add.text(nx, ny + 10, 'ش', { fontFamily: FONT_UI, fontSize: '11px', color: '#4a3a22' })
        .setOrigin(0.5, 0).setDepth(7);
    }/* ---- the sea ---- */
    if (S.key !== 'minimal') {
      const sk = 'map-sea-' + S.key + '-' + bw + 'x' + bh;
      if (this.textures.exists(sk)) this.textures.remove(sk);
      const st = this.textures.createCanvas(sk, bw * 2, bh * 2);
      const sg = st.getContext();
      const grd = sg.createLinearGradient(0, 0, 0, bh * 2);
      grd.addColorStop(0, S.seaTop); grd.addColorStop(1, S.seaBot);
      sg.fillStyle = grd; sg.fillRect(0, 0, bw * 2, bh * 2);
      if (S.key === 'atlas') {
        // an engraved sea: fine parallel lines, the way a printed atlas does it
        sg.strokeStyle = S.seaLine; sg.lineWidth = 1;
        for (let y = 4; y < bh * 2; y += 9) {
          sg.beginPath(); sg.moveTo(0, y); sg.lineTo(bw * 2, y); sg.stroke();
        }
      }st.refresh();
      this.add.image(bx, by, sk).setOrigin(0).setDisplaySize(bw, bh).setDepth(1)
        .setMask(this.landMaskInverted());
    }

    /* ---- the land ---- */
    if (S.key === 'minimal') {
      const lg = this.add.graphics().setDepth(1);
      lg.fillStyle(hx(S.land), 1);
      subs.forEach((sub) => lg.fillPoints(sub.map(([x, y]) => P(x, y)), true));
      lg.lineStyle(1.5, hx(S.coast), 0.8);
      subs.forEach((sub) => lg.strokePoints(sub.map(([x, y]) => P(x, y)), true));
    } else {
      const SS = 2;
      const key = 'map-land-' + S.key + '-' + bw + 'x' + bh;
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, bw * SS, bh * SS);
      const g = tex.getContext();
      pathOf(g, SS, bx, by);
      g.fillStyle = S.land; g.fill('evenodd');
      g.save();
      pathOf(g, SS, bx, by);
      g.clip('evenodd');
      let seed = S.key === 'night' ? 23 : 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      if (S.key === 'atlas') {
        // relief: broad light and shade, then a soft inner shadow along the coast
        for (let i = 0; i < 40; i++) {
          const cx = rnd() * bw * SS, cy = rnd() * bh * SS, rr = (90 + rnd() * 230) * SS;
          const light = rnd() > 0.4;
          const a = (light ? 0.075 : 0.07) + rnd() * 0.07;
          const gg = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
          gg.addColorStop(0, (light ? 'rgba(255,246,214,' : 'rgba(120,96,54,') + a.toFixed(3) + ')');
          gg.addColorStop(1, (light ? 'rgba(255,246,214,0)' : 'rgba(120,96,54,0)'));
          g.fillStyle = gg; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill();
        }
        const grd2 = g.createLinearGradient(0, 0, bw * SS * 0.25, bh * SS);
        grd2.addColorStop(0, 'rgba(255,248,220,.16)');
        grd2.addColorStop(0.55, 'rgba(255,248,220,0)');
        grd2.addColorStop(1, 'rgba(110,86,44,.10)');
        g.fillStyle = grd2; g.fillRect(0, 0, bw * SS, bh * SS);
      }
      if (S.key === 'atlas') {
        // an inner shadow along the coast, so the land sits on the sea
        pathOf(g, SS, bx, by);
        g.lineJoin = 'round';
        g.lineWidth = 12 * SS; g.strokeStyle = 'rgba(96,76,42,.13)'; g.stroke();
        g.lineWidth = 5 * SS; g.strokeStyle = 'rgba(96,76,42,.10)'; g.stroke();
      }g.restore();
      pathOf(g, SS, bx, by);
      g.lineJoin = 'round';
      g.lineWidth = (S.key === 'night' ? 2.4 : 3.2) * SS;
      g.strokeStyle = S.coast; g.stroke();
      if (S.key === 'atlas') {
        g.lineWidth = 1.1 * SS; g.strokeStyle = 'rgba(250,240,206,.35)'; g.stroke();
      }
      tex.refresh();
      this.add.image(bx, by, key).setOrigin(0).setDisplaySize(bw, bh).setDepth(2);
    }

    /* ---- the Nile: the one line that makes the shape read as Egypt ---- */
    const NILE = [[755.6, 784.1], [731.6, 618.9], [742, 545], [728, 470], [700, 405],
                  [662, 345], [632, 296], [614, 232], [604, 172], [601, 146]];
    // the delta is two mouths, Rosetta west and Damietta east: the middle
    // branch was a third arm the country does not have
    const DELTA = [
      [[601, 146], [586, 126], [568, 100], [550, 74], [530, 40]],
      [[601, 146], [614, 124], [628, 100], [642, 74], [658, 40]]
    ];
    const water = this.add.graphics().setDepth(3);
    const maskG = this.make.graphics({ add: false });
    maskG.fillStyle(0xffffff, 1);
    subs.forEach((sub) => {
      const pts = sub.map(([x, y]) => P(x, y));
      if (pts.length > 2) maskG.fillPoints(pts, true);
    });
    water.setMask(maskG.createGeometryMask());
    const spline = (pts) => new Phaser.Curves.Spline(pts.map(([x, y]) => P(x, y))).getPoints(110);
    const river = (pts, w) => {
      const line = spline(pts);
      if (S.key === 'night') {
        water.lineStyle(w * 3.4, hx(S.nile), 0.10).strokePoints(line, false);
        water.lineStyle(w * 1.7, hx(S.nile), 0.28).strokePoints(line, false);
        water.lineStyle(w * 0.55, hx(S.nileCore), 0.85).strokePoints(line, false);
      } else if (S.key === 'minimal') {
        water.lineStyle(w * 0.95, hx(S.nile), 0.95).strokePoints(line, false);
        water.lineStyle(Math.max(1, w * 0.3), hx(S.nileCore), 0.55).strokePoints(line, false);
      } else {
        water.lineStyle(w, hx(S.nile), 0.95).strokePoints(line, false);
        water.lineStyle(Math.max(1, w * 0.38), hx(S.nileCore), 0.7).strokePoints(line, false);
      }
    };
    const NW = S.key === 'minimal' ? 8 : 9.5;
    river(NILE, NW);
    DELTA.forEach((b) => river(b, NW * 0.58));
    const nasser = [[748, 795], [762, 832], [757, 884], [745, 930], [731, 930], [738, 876], [744, 832]];
    water.fillStyle(hx(S.nile), S.key === 'night' ? 0.55 : 0.9);
    water.fillPoints(nasser.map(([x, y]) => P(x, y)), true);
    const qarun = [[612, 214], [622, 214], [624, 224], [614, 226], [608, 220]];
    water.fillStyle(hx(S.nile), S.key === 'night' ? 0.45 : 0.8);
    water.fillPoints(qarun.map(([x, y]) => P(x, y)), true);

    /* ---- night: the cities themselves, as light ---- */
    if (S.key === 'night') {
      const lg = this.add.graphics().setDepth(2);
      let sd2 = 31;
      const r2 = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647;
      this.node.forEach((n) => {
        for (let i = 0; i < 16; i++) {
          const a = r2() * Math.PI * 2, rr = 5 + r2() * 26;
          lg.fillStyle(0xffc074, 0.08 + r2() * 0.16)
            .fillCircle(n.p.x + Math.cos(a) * rr, n.p.y + Math.sin(a) * rr * 0.75, 1 + r2() * 1.2);
        }
      });
    }

    /* ---- the route between the stations, dashed ---- */
    const route = this.add.graphics().setDepth(4);
    for (let i = 0; i + 1 < this.node.length; i++) {
      const a = this.node[i].p, b = this.node[i + 1].p;
      const done = d.isDone(this.node[i].city);
      route.lineStyle(done ? 2.6 : 2.2, hx(done ? S.done : S.inkSoft), done ? 0.8 : 0.55);
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      for (let t = 18; t < len - 14; t += 17) {
        const t0 = t / len, t1 = Math.min((t + 9) / len, 1);
        route.lineBetween(a.x + dx * t0, a.y + dy * t0, a.x + dx * t1, a.y + dy * t1);
      }
    }

    /* ---- the seas, named in the water ---- */
    const seaLbl = (x, y, t, ang) => {
      this.add.text(x, y, t, {
        fontFamily: FONT_UI, fontSize: S.key === 'minimal' ? '12px' : '13px',
        color: S.seaInk, rtl: true
      }).setOrigin(0.5).setAlpha(S.key === 'minimal' ? 0.9 : 0.72).setDepth(4).setAngle(ang || 0);
    };
    seaLbl(bx + bw * 0.895, by + bh * 0.58, 'البحر الأحمر', -64);
    if (S.key === 'minimal') seaLbl(bx + bw * 0.95, by + 54, 'البحر المتوسط');
    else seaLbl(bx + bw * 0.80, by + 26, 'البحر المتوسط');
  }

  /* a mask that keeps the sea outside the coastline */
  landMaskInverted() {
    const { bx, by, bw, bh } = this.G;
    const P = this.P;
    const key = 'map-seamask-' + bw + 'x' + bh;
    if (!this.textures.exists(key)) {
      const t = this.textures.createCanvas(key, bw, bh);
      const g = t.getContext();
      g.fillStyle = '#fff'; g.fillRect(0, 0, bw, bh);
      g.globalCompositeOperation = 'destination-out';
      this.subs.forEach((sub) => {
        g.beginPath();
        sub.forEach(([x, y], i) => {
          const q = P(x, y);
          const lx = q.x - bx, ly = q.y - by;
          if (i === 0) g.moveTo(lx, ly); else g.lineTo(lx, ly);
        });
        g.closePath(); g.fill();
      });
      t.refresh();
    }
    const img = this.add.image(bx, by, key).setOrigin(0).setVisible(false);
    return img.createBitmapMask();
  }

  /* ============================================================ stations */
  stationLayer() {
    this.sLayer = this.add.container(0, 0).setDepth(7);
    this.pLayer = this.add.container(0, 0).setDepth(8);
    this.repaintStations();
    this.repaintPanel();
  }

  repaintStations() {
    const S = this.S, d = this.d, sel = this.sel;
    this.sLayer.removeAll(true);
    const add = (o) => { this.sLayer.add(o); return o; };
    const hx = (c) => Phaser.Display.Color.HexStringToColor(c).color;

    this.node.forEach((n) => {
      const c = n.city, p = n.p;
      const done = d.isDone(c), isNext = d.nextJob && c.id === d.nextJob.city.id;
      const isSel = sel.id === c.id;
      const cleared = d.clearedIn(c), total = c.missions.length;
      const col = done ? hx(S.done) : isNext ? hx(S.next) : hx(S.idle);

      /* ---- the marker ---- */
      if (S.key === 'atlas') {
        // a cartographic seal: shadow, ink ring, coloured core, tiny centre dot
        const g = add(this.add.graphics());
        g.fillStyle(0x000000, 0.28).fillCircle(p.x + 1.5, p.y + 2, 11);
        g.fillStyle(hx('#f4ead0'), 1).fillCircle(p.x, p.y, 10);
        g.lineStyle(2.2, hx(S.sheetEdge), 1).strokeCircle(p.x, p.y, 10);
        g.fillStyle(col, 1).fillCircle(p.x, p.y, 6.2);
        g.fillStyle(hx('#f7efd8'), 0.85).fillCircle(p.x, p.y, 1.9);
        if (isSel) {
          g.lineStyle(1.6, hx(S.accent), 0.95).strokeCircle(p.x, p.y, 15);
          g.lineStyle(1, hx(S.accent), 0.4).strokeCircle(p.x, p.y, 18);
        }
      }

      /* ---- the name tag: name, progress, state ---- */
      const T = Object.assign({ side: 1, dx: 16, dy: 0 }, TAGPOS[c.id] || {}, (TAGSKIN[S.key] || {})[c.id] || {});
      const nameSize = S.key === 'minimal' ? 21 : S.key === 'night' ? 18 : 19;
      const name = this.add.text(0, 0, c.name, {
        fontFamily: S.key === 'minimal' ? FONT_UI : FONT_DISP,
        fontStyle: S.key === 'minimal' ? 'bold' : 'normal',
        fontSize: nameSize + 'px',
        color: done ? (S.key === 'night' ? '#d8ffe4' : S.key === 'minimal' ? S.panelInk : '#3f5c33')
          : isNext ? (S.key === 'minimal' ? '#c8452a' : S.tagText) : S.tagText,
        rtl: true
      }).setOrigin(0, 0.5);
      const nameW = name.width;

      // progress: four marks, filled as the city is cleared
      const pipW = 9, pipH = 9, gap = 6;
      const pipRowW = total * pipW + (total - 1) * gap;
      const blockW = Math.max(nameW, pipRowW);
      const padX = S.key === 'atlas' ? 10 : S.key === 'night' ? 10 : 0;
      const padY = S.key === 'atlas' ? 7 : S.key === 'night' ? 7 : 0;
      const blockH = nameSize + 6 + pipH;

      const anchorX = T.side === 1 ? p.x + T.dx : p.x - T.dx;
      const anchorY = p.y + T.dy;
      const boxW = blockW + padX * 2, boxH = blockH + padY * 2;
      let boxX = T.side === 1 ? anchorX : anchorX - boxW;
      // keep the tag on the sheet
      boxX = Math.max(this.G.bx + 10, Math.min(this.G.bx + this.G.bw - 10 - boxW, boxX));
      let boxY = anchorY - boxH / 2;
      boxY = Math.max(this.G.by + 12, Math.min(this.G.by + this.G.bh - 12 - boxH, boxY));

      if (S.tagFill) {
        const bg = add(this.add.graphics());
        if (S.key === 'atlas') {
          bg.fillStyle(hx(S.tagFill), 0.97).fillRoundedRect(boxX, boxY, boxW, boxH, 2);
          bg.lineStyle(1, hx(S.tagEdge), 0.9).strokeRoundedRect(boxX, boxY, boxW, boxH, 2);
        }
        // the leader, from the marker to the tag
        const lg = add(this.add.graphics());
        lg.lineStyle(1, S.key === 'atlas' ? hx(S.tagEdge) : col, S.key === 'atlas' ? 0.75 : 0.35);
        const edgeX = T.side === 1 ? boxX : boxX + boxW;
        lg.lineBetween(p.x + (T.side === 1 ? 11 : -11), p.y, edgeX, boxY + boxH / 2);
      }

      name.setPosition(boxX + padX, boxY + padY + nameSize / 2);
      add(name);
      const pg = add(this.add.graphics());
      const py = boxY + padY + nameSize + 5;
      // four round pips: a filled one for a mission cleared, an open ring for one
      // still to do, so the count reads as progress and not as four grey dashes
      for (let i = 0; i < total; i++) {
        const cx2 = boxX + padX + pipW / 2 + i * (pipW + gap), cy2 = py + pipH / 2;
        // a done mission is a solid disc with a dark rim; a mission still to do is
        // a smaller hollow ring. At phone size a filled pip and a ringed one were
        // nearly the same blob, and the map read as further along than it was.
        if (i < cleared) {
          pg.fillStyle(done ? hx(S.done) : hx(S.next), 1).fillCircle(cx2, cy2, pipW / 2 + 0.6);
          pg.lineStyle(1.1, hx('#3a2a16'), 0.55).strokeCircle(cx2, cy2, pipW / 2 + 0.6);
        } else {
          pg.lineStyle(1.4, hx(S.ink), 0.55).strokeCircle(cx2, cy2, pipW / 2 - 1.8);
        }
      }
      if (done) {
        const tick = this.add.text(boxX + padX + blockW + 4, boxY + boxH / 2, '✓', {
          fontFamily: FONT_DISP, fontSize: '15px', color: S.key === 'minimal' ? '#2f6b46' : '#8fe08a'
        }).setOrigin(0, 0.5);
        if (!S.tagFill) tick.setPosition(boxX + padX + blockW + 6, py - 4);
        add(tick);
      }

      const hit = this.add.zone(p.x, p.y, Math.max(70, boxW), Math.max(46, boxH)).setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => {
        this.sound.play('sfx_buttondown', { volume: 0.22 });
        this.sel = c;
        this.repaintStations();
        this.repaintPanel();
      });
      add(hit);
    });
  }

  /* =============================================================== panel */
  repaintPanel() {
    const S = this.S, d = this.d, W = this.W;
    const { by, bh } = this.G;
    const add = (o) => { this.pLayer.add(o); return o; };
    this.pLayer.removeAll(true);
    const hx = (c) => Phaser.Display.Color.HexStringToColor(c).color;

    const c = this.sel;
    const px = W - 452, pw = 418, rbh = bh;
    const cleared = d.clearedIn(c), total = c.missions.length || 1;

    /* ---- surface ---- */
    const pg = add(this.add.graphics());
    if (S.key === 'atlas') {
      pg.fillStyle(0x000000, 0.45).fillRect(px + 8, by + 10, pw, rbh);
      pg.fillStyle(hx(S.panelFill), 1).fillRect(px, by, pw, rbh);
      pg.lineStyle(2.5, hx(S.panelEdge), 0.95).strokeRect(px, by, pw, rbh);
      pg.lineStyle(1, hx(S.accent), 0.5).strokeRect(px + 6, by + 6, pw - 12, rbh - 12);
    }

    /* ---- head ---- */
    add(this.add.text(px + pw - 24, by + 20, c.name, {
      fontFamily: FONT_DISP, fontSize: S.key === 'minimal' ? '38px' : '40px', color: S.panelHead, rtl: true
    }).setOrigin(1, 0));
    add(this.add.text(px + pw - 24, by + 70, c.sub, {
      fontFamily: FONT_UI, fontSize: '15px', color: S.panelSoft, rtl: true
    }).setOrigin(1, 0));
    add(this.add.text(px + 24, by + 68, arNum(cleared) + ' من ' + arNum(total), {
      fontFamily: FONT_UI, fontSize: '16px', color: S.key === 'minimal' ? S.accent : S.panelHead
    }).setOrigin(0, 0));

    /* ---- progress: a bar, four segments, or four pips ---- */
    const barW = pw - 48, barY = by + 100;
    const bar = add(this.add.graphics());
    if (S.key === 'atlas') {
      bar.fillStyle(hx('#3a2e1c'), 0.10).fillRect(px + 24, barY, barW, 10);
      if (cleared) bar.fillStyle(hx(S.done), 0.95).fillRect(px + 24 + barW * (1 - cleared / total), barY, barW * cleared / total, 10);
      bar.lineStyle(1, hx(S.panelEdge), 0.9).strokeRect(px + 24, barY, barW, 10);
    }

    /* ---- the four missions ---- */
    const cy0 = by + 132;
    const intelH = 148;
    const rowsAvail = (by + rbh) - 20 - intelH - cy0;
    const step = Math.max(54, Math.min(78, Math.floor(rowsAvail / Math.max(1, total))));
    const cardH = step - 12;

    c.missions.forEach((m, i) => {
      const isCleared = missionCleared(c.id, i);
      const isOpen = isCleared || i === 0 || missionCleared(c.id, i - 1);
      const isNext = d.nextJob && d.nextJob.city.id === c.id && d.nextJob.index === i;
      const y = cy0 + i * step;

      const card = add(this.add.graphics());
      if (S.key === 'atlas') {
        card.fillStyle(hx(isCleared ? S.cardCleared : isOpen ? S.cardOpen : S.cardLocked), 1)
          .fillRect(px + 24, y, barW, cardH);
        card.lineStyle(1, hx(isNext ? S.next : S.panelEdge), isNext ? 1 : 0.55).strokeRect(px + 24, y, barW, cardH);
        if (isNext) card.fillStyle(hx(S.next), 1).fillRect(px + 24, y, 5, cardH);
      }

      const tCol = isCleared ? (S.key === 'night' ? '#8fe0a8' : S.key === 'minimal' ? '#2f6b46' : '#3f5c33')
        : isNext ? (S.key === 'minimal' ? '#c8452a' : S.panelHead)
          : isOpen ? S.panelInk : (S.key === 'night' ? '#5d7076' : '#9a9284');
      const ty = S.key === 'minimal' ? y + 6 : y + Math.round(cardH * 0.12);
      add(this.add.text(px + pw - 40, ty, arNum(i + 1) + '. ' + m.title, {
        fontFamily: S.key === 'minimal' ? FONT_UI : FONT_DISP,
        fontStyle: S.key === 'minimal' ? 'bold' : 'normal',
        fontSize: (S.key === 'minimal' ? 20 : cardH >= 56 ? 23 : 20) + 'px', color: tCol, rtl: true
      }).setOrigin(1, 0));
      add(this.add.text(px + pw - 40, ty + (S.key === 'minimal' ? 26 : cardH - 26), m.line, {
        fontFamily: FONT_UI, fontSize: '13px',
        color: isCleared ? (S.key === 'night' ? '#7ba98a' : '#6d7a5f') : S.panelSoft, rtl: true
      }).setOrigin(1, 0));

      const markX = px + 44;
      if (isCleared) {
        // the tick and, under it, the stars this mission has earned so far
        const got = (typeof missionStars === 'function') ? missionStars(missionIndex(c, i)) : 0;
        add(this.add.text(markX, y + cardH / 2 - (cardH >= 52 ? 8 : 4), '✓', {
          fontFamily: FONT_DISP, fontSize: '20px', color: S.key === 'minimal' ? '#2f6b46' : '#8fe08a'
        }).setOrigin(0.5));
        if (got > 0) {
          add(this.add.text(markX, y + cardH / 2 + (cardH >= 52 ? 12 : 10), '★'.repeat(got) + '☆'.repeat(3 - got), {
            fontFamily: FONT_UI, fontSize: '11px',
            color: S.key === 'minimal' ? '#a8863c' : '#ffd76a'
          }).setOrigin(0.5));
        }
      } else if (!isOpen) {
        const lg = add(this.add.graphics());
        const lc = hx(S.key === 'night' ? '#4d6066' : S.key === 'minimal' ? '#c3bcae' : '#8f7d5c');
        lg.fillStyle(lc, 0.9).fillRoundedRect(markX - 5, y + cardH / 2 - 1, 10, 8, 1.5);
        lg.lineStyle(1.5, lc, 0.9);
        lg.beginPath(); lg.arc(markX, y + cardH / 2 - 2, 3.6, Math.PI, 0); lg.strokePath();
      } else if (isNext) {
        add(this.add.text(markX, y + cardH / 2, '›', {
          fontFamily: FONT_DISP, fontSize: '24px', color: S.key === 'minimal' ? '#c8452a' : '#e08a3c'
        }).setOrigin(0.5));
      }

      if (isOpen) {
        const zone = add(this.add.zone(px + 24 + barW / 2, y + cardH / 2, barW, cardH).setOrigin(0.5)
          .setInteractive({ useHandCursor: true }));
        zone.on('pointerup', () => {
          this.sound.play('sfx_buttondown', { volume: 0.3 });
          try { localStorage.setItem('embaba.lastcity', c.id); } catch (e) {}
          const job = { def: m, city: c, index: i, flat: missionIndex(c, i) };
          window.__lastMission = job;
          // in a room the friend is taken to the same mission
          if (typeof COOP !== 'undefined' && COOP.room) {
            try { if (COOP.send.ms) COOP.send.ms({ kind: 'mission', city: c.id, index: i }); } catch (e) {}
          }
          this.scene.start('Brief', { mission: job });
        });
      }
    });

    /* ---- the station's own intel, so the panel never reads unfinished ---- */
    const m0 = c.missions[0];
    const rw = m0.reward || {};
    const iy = Math.min(cy0 + total * step + 4, by + rbh - intelH);
    const head = add(this.add.text(px + pw - 40, iy + 10, c.name + ' — ' + c.sub, {
      fontFamily: FONT_DISP, fontSize: '21px', color: S.key === 'minimal' ? S.panelInk : S.panelHead, rtl: true
    }).setOrigin(1, 0));
    const rows = [
      'المعلم · ' + c.landmark,
      'الأحياء · ' + (c.districts || []).join(' · '),
      'المهمة · ' + m0.title + ' — ' + m0.line,
      'المكافأة · ' + (rw.kind === 'weapon' ? 'سلاح جديد' : arNum(rw.amount || 0) + ' نقطة')
    ];
    const wrapW = barW - 32;
    const texts = rows.map((t, i2) => add(this.add.text(px + pw - 40, iy + 42 + i2 * 25, t, {
      fontFamily: FONT_UI, fontSize: '14px', color: i2 === 2 ? S.panelInk : S.panelSoft, rtl: true,
      wordWrap: { width: wrapW, useAdvancedWrap: true }
    }).setOrigin(1, 0)));
    const boxH = Math.max(head.y + head.height, ...texts.map((t) => t.y + t.height)) - iy + 12;
    const box = add(this.add.graphics());
    if (S.key === 'atlas') {
      box.fillStyle(hx('#3a2e1c'), 0.05).fillRect(px + 24, iy, barW, boxH);
      box.lineStyle(1, hx(S.panelEdge), 0.85).strokeRect(px + 24, iy, barW, boxH);
      box.fillStyle(hx(S.accent), 0.85).fillRect(px + 24, iy, 4, boxH);
    }
    this.pLayer.sendToBack(box);
  }
}
