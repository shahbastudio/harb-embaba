/* ==========================================================================
   MISSION BRIEFING — the screen the original showed before a run: a dark map
   of the station's ground with Arabic place labels, the territory filled
   green, the intel block in green mono, ENEMY INTEL over the enemy sprite,
   and ادخل at the bottom-left. Shown in full once, then a tap skips it.
   ========================================================================== */
'use strict';

class BriefScene extends Phaser.Scene {
  constructor() { super('Brief'); }

  init(data) {
    this.job = data && data.mission;
    // a scene instance is reused, so never keep the latch: a stale _gone made
    // ادخل (and ESC) dead on every briefing after the first one
    this._gone = false;
    this.enter = null;
  }

  preload() {
    // the street the mission is fought on: it is this screen's bed, and loading it
    // here means the run itself never waits on the network for it
    const c = this.job && this.job.city;
    const PS = window.PLATES && window.PLATES.stages;
    const st = c && PS && PS[c.plate];
    this.bedKey = null;
    if (st && st.layers) {
      const L = st.layers.flat || st.layers[Object.keys(st.layers)[0]];
      if (L && L.key && L.path) {
        this.bedKey = L.key;
        if (!this.textures.exists(L.key)) this.load.image(L.key, L.path);
      }
    }
    if (!this.bedKey && this.textures.exists('title_pan')) this.bedKey = 'title_pan';
  }

  create() {
    applyRS(this);
    const W = GAME_W, H = GAME_H, job = this.job;
    // the page either side of the canvas carries this mission's street too
    const bst = window.PLATES && PLATES.stages && job && job.city && PLATES.stages[job.city.plate];
    const bL = bst && (bst.layers.flat || bst.layers[Object.keys(bst.layers)[0]]);
    setBleed(bL && bL.path);
    if (!job || !job.def) { this.scene.start('Map'); return; }
    const city = job.city, m = job.def;
    const flat = (job.flat === undefined || job.flat === null)
      ? missionIndex(city, job.index || 0) : job.flat;
    const seen = missionSeen(flat);

    // the bed is the mission's own street, dimmed: a plan laid over the ground it
    // describes. The black sheet that used to be here read as a broken screen.
    if (this.bedKey && this.textures.exists(this.bedKey)) {
      const bed = this.add.image(0, 0, this.bedKey).setOrigin(0).setDepth(0);
      const bs = Math.max(W / bed.width, H / bed.height);
      bed.setScale(bs).setPosition((W - bed.width * bs) / 2, (H - bed.height * bs) / 2);
    }
    this.add.rectangle(0, 0, W, H, 0x081118, 0.60).setOrigin(0).setDepth(0);

    /* ---------------- header ---------------- */
    const N = (v) => (typeof arNum === 'function' ? arNum(v) : String(v));
    const n = this.add.text(W / 2, 30, 'المهمة ' + N(flat + 1), {
      fontFamily: FONT_UI, fontStyle: 'bold', fontSize: '52px', color: '#ff8c1a',
      stroke: '#3a1503', strokeThickness: 9, rtl: true
    }).setOrigin(0.5, 0).setDepth(4);
    n.setShadow(0, 5, '#000', 16, true, true);
    const station = this.add.text(W / 2, 96, city.name, {
      fontFamily: FONT_DISP, fontSize: '34px', color: '#ffb04a', rtl: true,
      stroke: '#2a1004', strokeThickness: 6
    }).setOrigin(0.5, 0).setDepth(4);

    /* ---------------- the map of the station's ground ---------------- */
    const MX = 20, MY = 140, MW = 838, MH = H - MY - 24;
    const panel = this.add.graphics().setDepth(1);
    panel.fillStyle(0x0e2028, 1).fillRect(MX, MY, MW, MH);
    panel.lineStyle(2, 0x3d5a5f, 0.9).strokeRect(MX, MY, MW, MH);

    /* the station's own ground, zoomed in: the districts around it, the
       landmark it is named for, and the ground this mission is fought over
       filled green. The whole country stays on the mission-select screen. */
    const RIVER_W = 92;
    const LFT = MX + RIVER_W + 8, RGT = MX + MW - 20;
    const TOP = MY + 18, BOT = MY + MH - 80;
    const midX = (LFT + RGT) / 2, midY = (TOP + BOT) / 2;

    // a station's local map is the same every time it opens
    let sd = 0;
    for (let i = 0; i < city.id.length; i++) sd = (sd * 31 + city.id.charCodeAt(i)) & 0xffff;
    const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
    const J = (n) => (rnd() - 0.5) * (n || 18);

    // the Nile down the left edge, with a wavy bank
    // a river, not a stripe: it meanders and it widens as it runs south, and it
    // sits inside the plan instead of hugging the frame
    const nile = this.add.graphics().setDepth(1);
    const rTop = MY + 8, rBot = MY + MH - 8;
    const centreAt = (t) => MX + 30 + Math.sin(t * 3.05) * 11 + t * 8;
    const widthAt = (t) => 9 + t * 17;
    const rLeft = [], rRight = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, y = rTop + (rBot - rTop) * t;
      const c = centreAt(t), w = widthAt(t);
      rLeft.push({ x: c - w / 2, y });
      rRight.push({ x: c + w / 2, y });
    }
    nile.fillStyle(0x1c4a63, 1).fillPoints(rLeft.concat(rRight.slice().reverse()), true);
    nile.lineStyle(1.6, 0x4489a8, 0.85).strokePoints(rLeft, false);
    nile.lineStyle(1.6, 0x4489a8, 0.85).strokePoints(rRight, false);
    // the corniche: a sand edge where the east bank meets the ground
    nile.lineStyle(2, 0xcdbb9b, 0.22).strokePoints(rRight.map((p) => ({ x: p.x + 5, y: p.y })), false);

    /* ---------------- the street plan ---------------- */
    // a street grid, not four quadrants: the ground is blocks between roads, the
    // roads carry the names, and the districts are tinted areas with a label
    const COLS = 6, ROWS = 4;
    const vx = [], hy = [];
    for (let i = 0; i <= COLS; i++) vx.push(LFT + (RGT - LFT) * (i / COLS) + (i > 0 && i < COLS ? J(16) : 0));
    for (let j = 0; j <= ROWS; j++) hy.push(TOP + (BOT - TOP) * (j / ROWS) + (j > 0 && j < ROWS ? J(14) : 0));

    const clip = this.make.graphics({ x: 0, y: 0, add: false });
    clip.fillRect(MX, MY, MW, MH);
    const clipMask = clip.createGeometryMask();

    // 0 top left, 1 top right, 2 bottom left, 3 bottom right: the mission's own
    const HERE = 3;
    const cellDistrict = (ci, rj) => (rj < ROWS / 2 ? 0 : 2) + (ci < COLS / 2 ? 0 : 1);

    // every district gets an open square at its centre: the name sits on ground,
    // never on top of a block
    // a district's name belongs in the middle of a block, never on a road line
    const quadCentre0 = (q) => {
      const ci = q % 2 ? 4 : 1, rj = q > 1 ? 2 : 0;
      return { x: (vx[ci] + vx[ci + 1]) / 2, y: (hy[rj] + hy[rj + 1]) / 2 };
    };
    const openSq = [0, 1, 2, 3].map((q) => ({ c: quadCentre0(q), w: 122, h: 46 }));
    // the ground behind the vertical road's name stays clear too, so no block
    // ever sits under the letters
    const vLabelY = (hy[2] + hy[3]) / 2;
    openSq.push({ c: { x: vx[3] + 96, y: vLabelY }, w: 190, h: 30 });
    const hitsOpen = (x, y, w, h) => openSq.some((o) =>
      x < o.c.x + o.w / 2 && x + w > o.c.x - o.w / 2 &&
      y < o.c.y + o.h / 2 && y + h > o.c.y - o.h / 2);

    const ground = this.add.graphics().setDepth(2);
    ground.setMask(clipMask);
    for (let ci = 0; ci < COLS; ci++) {
      for (let rj = 0; rj < ROWS; rj++) {
        const x0 = vx[ci] + 5, x1 = vx[ci + 1] - 5, y0 = hy[rj] + 5, y1 = hy[rj + 1] - 5;
        const hereCell = cellDistrict(ci, rj) === HERE;
        const gTone = hereCell ? 0x1d3529 : 0x1a2b33;
        const tone = hereCell ? 0x2a5340 : 0x263a45;
        ground.fillStyle(gTone, 1).fillRect(x0, y0, x1 - x0, y1 - y0);
        const nb = 2 + Math.floor(rnd() * 4);
        for (let b = 0; b < nb; b++) {
          const bw = 10 + rnd() * Math.min(50, (x1 - x0) * 0.55);
          const bh = 8 + rnd() * Math.min(38, (y1 - y0) * 0.55);
          const bx = x0 + 4 + rnd() * Math.max(2, (x1 - x0) - bw - 8);
          const by = y0 + 4 + rnd() * Math.max(2, (y1 - y0) - bh - 8);
          if (hitsOpen(bx - 3, by - 3, bw + 6, bh + 6)) continue;
          ground.fillStyle(tone, 1).fillRect(bx, by, bw, bh);
          // a cut corner: a block is a built shape, not a stamped rectangle
          if (rnd() > 0.45) {
            const c = 4 + rnd() * 5;
            const right = rnd() > 0.5, low = rnd() > 0.5;
            const px = right ? bx + bw : bx, py = low ? by + bh : by;
            ground.fillStyle(gTone, 1)
              .fillTriangle(px, py, px + (right ? -c : c), py, px, py + (low ? -c : c));
          }
          // an alley cut through the block, or a courtyard left open inside it
          if (rnd() > 0.72 && bw > 22) {
            const ax = bx + bw * (0.34 + rnd() * 0.3);
            ground.fillStyle(gTone, 1).fillRect(ax, by + 2, 3, bh - 4);
          } else if (rnd() > 0.78 && bw > 26 && bh > 22) {
            ground.fillStyle(gTone, 1).fillRect(bx + bw * 0.24, by + bh * 0.26, bw * 0.5, bh * 0.46);
          }
          // about a third of the blocks step out on one side, so the city does not
          // read as a field of identical rectangles
          if (rnd() > 0.62) {
            const sw = bw * (0.35 + rnd() * 0.3), sh = bh * (0.35 + rnd() * 0.3);
            const sx = rnd() > 0.5 ? bx + bw - 2 : bx - sw + 2;
            const sy = rnd() > 0.5 ? by + bh - 2 : by - sh + 2;
            if (!hitsOpen(sx - 3, sy - 3, sw + 6, sh + 6)) {
              ground.fillStyle(tone, 1).fillRect(sx, sy, sw, sh);
              ground.fillStyle(0xffffff, 0.045).fillRect(sx, sy, sw, 2);
            }
          }
          ground.fillStyle(0xffffff, 0.055).fillRect(bx, by, bw, 2);
        }
      }
    }

    // the roads: a surface with a kerb down each side and a dashed centre line,
    // and the dashes stop short of every junction so no line runs through one
    const roads = this.add.graphics().setDepth(4);
    roads.setMask(clipMask);
    const centreDash = (x0, y0, x1, y1, crosses, alpha) => {
      const vert = Math.abs(x1 - x0) < 0.5;
      const from = vert ? Math.min(y0, y1) : Math.min(x0, x1);
      const to = vert ? Math.max(y0, y1) : Math.max(x0, x1);
      for (let d = from + 10; d < to - 12; d += 16) {
        if (crosses.some((c) => Math.abs(d + 3.5 - c) < 15)) continue;
        roads.lineStyle(1.5, 0x9fb4bb, alpha);
        if (vert) roads.lineBetween(x0, d, x0, d + 7);
        else roads.lineBetween(d, y0, d + 7, y0);
      }
    };
    for (let i = 0; i <= COLS; i++) {
      const w = (i === 3 || i === 0) ? 14 : 8;
      roads.lineStyle(w, 0x5d7681, 1).lineBetween(vx[i], TOP, vx[i], BOT);
      roads.lineStyle(1.1, 0x7f979e, 0.32).lineBetween(vx[i] - w / 2 + 1.2, TOP, vx[i] - w / 2 + 1.2, BOT);
      roads.lineStyle(1.1, 0x7f979e, 0.32).lineBetween(vx[i] + w / 2 - 1.2, TOP, vx[i] + w / 2 - 1.2, BOT);
      centreDash(vx[i], TOP, vx[i], BOT, hy, i === 3 ? 0.5 : 0.2);
    }
    for (let j = 0; j <= ROWS; j++) {
      const w = (j === 2 || j === 0) ? 14 : 8;
      roads.lineStyle(w, 0x5d7681, 1).lineBetween(LFT, hy[j], RGT, hy[j]);
      roads.lineStyle(1.1, 0x7f979e, 0.32).lineBetween(LFT, hy[j] - w / 2 + 1.2, RGT, hy[j] - w / 2 + 1.2);
      roads.lineStyle(1.1, 0x7f979e, 0.32).lineBetween(LFT, hy[j] + w / 2 - 1.2, RGT, hy[j] + w / 2 - 1.2);
      centreDash(LFT, hy[j], RGT, hy[j], vx, j === 2 ? 0.5 : 0.2);
    }

    // the square where the two arterials meet: a kerbed roundabout, the way an
    // Egyptian plan marks a ميدان, with the island left open inside it
    const sq = { x: vx[3], y: hy[2] };
    roads.fillStyle(0x5d7681, 1).fillCircle(sq.x, sq.y, 27);
    roads.lineStyle(1.4, 0x7f979e, 0.45).strokeCircle(sq.x, sq.y, 27);
    roads.fillStyle(0x1a2b33, 1).fillCircle(sq.x, sq.y, 13);
    roads.lineStyle(1.4, 0x7f979e, 0.45).strokeCircle(sq.x, sq.y, 13);
    // one step off the ground, so the island reads raised rather than punched out
    roads.lineStyle(2, 0x22323c, 1).strokeCircle(sq.x, sq.y, 9);

    // the ground this mission is fought over: a green wash over its own district,
    // with a dashed line along the streets that bound it
    const terr = this.add.graphics().setDepth(3);
    terr.setMask(clipMask);
    terr.fillStyle(0x22c247, 0.13);
    for (let ci = COLS / 2; ci < COLS; ci++) {
      for (let rj = ROWS / 2; rj < ROWS; rj++) {
        terr.fillRect(vx[ci] + 4, hy[rj] + 4, vx[ci + 1] - vx[ci] - 8, hy[rj + 1] - hy[rj] - 8);
      }
    }
    const dash = (x0, y0, x1, y1) => {
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / 18));
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = t0 + 0.62 / n;
        terr.lineStyle(3, 0x66f07a, 0.95)
          .lineBetween(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1);
      }
    };
    dash(vx[3], hy[2], vx[COLS], hy[2]);
    dash(vx[3], hy[ROWS], vx[COLS], hy[ROWS]);
    dash(vx[3], hy[2], vx[3], hy[ROWS]);
    dash(vx[COLS], hy[2], vx[COLS], hy[ROWS]);

    // the districts, as tinted areas with a name, never as frames
    const names = (city.districts && city.districts.length) ? city.districts.slice() : [city.name];
    const quadCentre = (q) => quadCentre0(q);
    [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([q, ni]) => {
      const c = quadCentre(q);
      const nm = names[ni] || city.name;
      const hereQ = q === HERE;
      if (hereQ) return;   // the street name inside the zone already carries this one
      this.add.text(c.x, c.y, nm, {
        fontFamily: FONT_UI, fontSize: '18px',
        color: '#b9d6e2', rtl: true
      }).setOrigin(0.5).setDepth(6).setAlpha(1)
        .setShadow(0, 2, 'rgba(0,0,0,.95)', 5, false, true);
    });

    // one street is named on the plan, and it is the one the objective stands on.
    // The archive gives each station a single real street name - its landmark -
    // so a second named road could only repeat a district name or invent one.
    // Arabic never runs sideways down a road: the name sits on the ground beside
    // it with a leader touching the kerb, so the street surface is never cut.
    const vName = city.landmark || city.name;
    const vText = this.add.text(vx[3] + 16, vLabelY, vName, {
      fontFamily: FONT_UI, fontSize: '14px', color: '#ffd79a', rtl: true,
      stroke: '#140d05', strokeThickness: 4
    }).setOrigin(0, 0.5).setDepth(6).setAlpha(0.98);
    const lead = this.add.graphics().setDepth(6);
    lead.lineStyle(1.2, 0xe2c98f, 0.55).lineBetween(vx[3] + 7, vLabelY, vText.x - 3, vLabelY);

    // the objective marker, on the road it names: a gold triangle on the surface,
    // no drop shadow under it
    const mk = this.add.graphics().setDepth(7);
    mk.fillStyle(0xffb04a, 1).fillTriangle(vx[3], vLabelY - 20, vx[3] - 8, vLabelY - 6, vx[3] + 8, vLabelY - 6);
    mk.lineStyle(1.6, 0x2a1605, 0.85)
      .strokeTriangle(vx[3], vLabelY - 20, vx[3] - 8, vLabelY - 6, vx[3] + 8, vLabelY - 6);
    mk.fillStyle(0xffe6a8, 1).fillRect(vx[3] - 1.4, vLabelY - 16, 2.8, 8);

    // north and a scale, the way a printed map signs itself
    const margin = this.add.graphics().setDepth(5);
    margin.lineStyle(1, 0xcdbb9b, 0.22).lineBetween(LFT, BOT + 6, RGT, BOT + 6);
    this.add.text(MX + MW - 46, BOT + 16, 'ش', {
      fontFamily: FONT_DISP, fontSize: '20px', color: '#cdbb9b', rtl: true
    }).setOrigin(0.5, 0).setDepth(6).setAlpha(0.85);
    const arrow = this.add.graphics().setDepth(6);
    arrow.fillStyle(0xcdbb9b, 0.8).fillTriangle(MX + MW - 46, BOT + 44, MX + MW - 53, BOT + 62, MX + MW - 39, BOT + 62);
    const chip = this.add.graphics().setDepth(6);
    chip.fillStyle(0x1c4a63, 1).fillRect(MX + 244, BOT + 36, 18, 12);
    chip.lineStyle(1.4, 0x4489a8, 0.9).strokeRect(MX + 244, BOT + 36, 18, 12);
    this.add.text(MX + 272, BOT + 42, 'النيل', {
      fontFamily: FONT_UI, fontSize: '15px', color: '#9fd0e6', rtl: true
    }).setOrigin(0, 0.5).setDepth(6).setAlpha(0.95);
    const bar = this.add.graphics().setDepth(6);
    bar.lineStyle(2, 0xcdbb9b, 0.7).lineBetween(MX + 360, BOT + 44, MX + 440, BOT + 44);
    bar.lineStyle(2, 0xcdbb9b, 0.7).lineBetween(MX + 360, BOT + 38, MX + 360, BOT + 50);
    bar.lineStyle(2, 0xcdbb9b, 0.7).lineBetween(MX + 440, BOT + 38, MX + 440, BOT + 50);
    this.add.text(MX + 400, BOT + 18, '٥٠٠ م', {
      fontFamily: FONT_UI, fontSize: '12px', color: '#cdbb9b', rtl: true
    }).setOrigin(0.5, 0).setDepth(6).setAlpha(0.75);

    /* ---------------- intel column ---------------- */
    const CX = 880, CW = W - CX - 22, CY = MY, CH = MH;
    const col = this.add.graphics().setDepth(1);
    col.fillStyle(0x0b1b24, 0.97).fillRect(CX, CY, CW, CH);
    col.lineStyle(2, 0x2f4d59, 0.9).strokeRect(CX, CY, CW, CH);
    col.fillStyle(0x3ee85f, 0.9).fillRect(CX, CY, CW, 3);

    const it = job.def.intel || {};
    const G = '#3ee85f';
    // the UI face, not monospace: the system monospace has no Arabic and falls
    // back to a serif, which is what this column used to render in
    const monoF = (x, y, txt, size) => this.add.text(x, y, txt, {
      fontFamily: FONT_UI, fontSize: (size || 16) + 'px', color: G, rtl: true
    }).setOrigin(1, 0).setDepth(3);
    const arab = (x, y, txt, size) => this.add.text(x, y, txt, {
      fontFamily: FONT_UI, fontSize: (size || 17) + 'px', color: G, rtl: true
    }).setOrigin(1, 0).setDepth(3);
    const LX = CX + CW - 16;

    const head1 = this.add.text(LX, CY + 18, 'المعلومات', {
      fontFamily: FONT_UI, fontSize: '15px', color: '#9dffb0', rtl: true
    }).setOrigin(1, 0).setDepth(3);
    col.lineStyle(1.2, 0x3ee85f, 0.35).lineBetween(CX + 16, CY + 42, LX, CY + 42);

    // a row: the latin label in mono, the value to its left
    const row = (y, label, value, isArabic) => {
      const lt = monoF(LX, y, label, 16);
      if (value === undefined || value === null || value === '') return lt;
      const vx = LX - lt.width - 10;
      const avail = vx - (CX + 16);
      const t = isArabic
        ? arab(vx, y - 1, String(value), 17)
        : monoF(vx, y, String(value), 16);
      // one line, always inside the panel: shrink rather than overflow or wrap
      if (t.width > avail) t.setScale(Math.max(0.62, avail / t.width));
      return t;
    };

    // the numeric rows read label-first in one LTR string: bidi keeps them straight
    const lrow = (y, label, value) => {
      const t = monoF(LX, y, label + ' ' + value, 16);
      if (t.width > CW - 34) t.setScale(Math.max(0.66, (CW - 34) / t.width));
      return t;
    };

    let y = CY + 52;
    // a fact reads label over value, both right-aligned: two scripts never
    // share a line, so bidi cannot scramble the row
    const fact = (yy, label, value, size) => {
      this.add.text(LX, yy, label, {
        fontFamily: FONT_UI, fontSize: '13px', color: '#5fc47a', rtl: true
      }).setOrigin(1, 0).setDepth(3).setAlpha(0.92);
      const t = this.add.text(LX, yy + 17, String(value), {
        fontFamily: FONT_UI, fontSize: (size || 18) + 'px', color: '#9dffb0', rtl: true
      }).setOrigin(1, 0).setDepth(3);
      if (t.width > CW - 34) t.setScale(Math.max(0.7, (CW - 34) / t.width));
      return yy + 44;
    };

    y = fact(y, 'الهدف', it.obj || m.line || '');

    /* the transmission: a voice from this street, before the orders. The map
       already names the street, so the second fact row gave way to it. */
    const story = (typeof missionStory === 'function')
      ? missionStory(city.id, job.index || 0, m.kind) : null;
    if (story) {
      // pinned to the foot of the column: the transmission is the last thing read
      // before ادخل, and it is the only block there with room to breathe
      const sy = CY + CH - 96;
      col.lineStyle(1.2, 0x3ee85f, 0.22).lineBetween(CX + 16, sy, LX, sy);
      // the station's colour on the edge of the panel marks a live transmission
      const mic = this.add.graphics().setDepth(3);
      mic.fillStyle(0xff8c1a, 0.9).fillRect(CX + CW - 6, sy + 12, 3, 20);
      const who = this.add.text(LX, sy + 12, story.who || '', {
        fontFamily: FONT_UI, fontSize: '13px', color: '#ffb04a', rtl: true
      }).setOrigin(1, 0).setDepth(3).setAlpha(0.95);
      const say = this.add.text(LX, sy + 34, '«' + (story.line || '') + '»', {
        fontFamily: FONT_UI, fontSize: '15px', color: '#e8f5ea', rtl: true,
        wordWrap: { width: CW - 40 }, lineSpacing: 3
      }).setOrigin(1, 0).setDepth(3).setAlpha(0.94);
      if (say.height > 46) say.setScale(Math.max(0.82, 46 / say.height));
    }

    // ENEMY INTEL
    const eHead = this.add.text(CX + CW / 2, CY + 190, 'استخبارات العدو', {
      fontFamily: FONT_DISP, fontStyle: 'bold', fontSize: '30px', color: '#ff8c1a',
      stroke: '#2a1004', strokeThickness: 6, rtl: true
    }).setOrigin(0.5, 0).setDepth(3);
    eHead.setShadow(0, 4, '#000', 10, true, true);
    col.lineStyle(1.5, 0xff8c1a, 0.5).lineBetween(CX + 16, CY + 232, LX, CY + 232);

    const en = job.def.enemy || {};
    // a bomber seen from above, flat fills only, in the same language as the map
    const bmx = CX + CW / 2, bmy = CY + 286;
    const bg = this.add.graphics().setDepth(3);
    bg.fillStyle(0x000000, 0.32).fillEllipse(bmx, bmy + 24, 182, 22);
    bg.fillStyle(0x2c3d47, 1);
    bg.beginPath();
    bg.moveTo(bmx - 92, bmy + 16); bg.lineTo(bmx - 16, bmy - 12);
    bg.lineTo(bmx + 16, bmy - 12); bg.lineTo(bmx + 92, bmy + 16);
    bg.lineTo(bmx + 66, bmy + 28); bg.lineTo(bmx - 66, bmy + 28);
    bg.closePath(); bg.fillPath();
    bg.fillStyle(0x22303a, 1);
    bg.fillRect(bmx - 56, bmy + 4, 13, 24); bg.fillRect(bmx + 43, bmy + 4, 13, 24);
    bg.fillStyle(0x3b4f5a, 1);
    bg.beginPath();
    bg.moveTo(bmx, bmy - 54); bg.lineTo(bmx + 13, bmy - 22);
    bg.lineTo(bmx + 15, bmy + 32); bg.lineTo(bmx - 15, bmy + 32);
    bg.lineTo(bmx - 13, bmy - 22);
    bg.closePath(); bg.fillPath();
    bg.fillStyle(0x33454f, 1);
    bg.fillPoints([{ x: bmx - 32, y: bmy + 30 }, { x: bmx - 6, y: bmy + 16 }, { x: bmx - 6, y: bmy + 36 }, { x: bmx - 30, y: bmy + 38 }], true);
    bg.fillPoints([{ x: bmx + 32, y: bmy + 30 }, { x: bmx + 6, y: bmy + 16 }, { x: bmx + 6, y: bmy + 36 }, { x: bmx + 30, y: bmy + 38 }], true);
    bg.fillStyle(0x7fd4d8, 0.92).fillEllipse(bmx, bmy - 36, 12, 16);
    bg.lineStyle(1.2, 0x5d7480, 0.55);
    bg.lineBetween(bmx - 92, bmy + 16, bmx - 16, bmy - 12);
    bg.lineBetween(bmx + 92, bmy + 16, bmx + 16, bmy - 12);
    // the payload, on the racks under the wings
    [[-64, 8], [-40, 12], [40, 12], [64, 8]].forEach(([dx, dy]) => {
      bg.fillStyle(0x1b2830, 1).fillEllipse(bmx + dx, bmy + dy + 18, 9, 22);
      bg.fillStyle(0xff8c1a, 0.95).fillTriangle(
        bmx + dx, bmy + dy + 30, bmx + dx - 4.5, bmy + dy + 24, bmx + dx + 4.5, bmy + dy + 24);
    });

    // a boss run shows the boss on the intel page, not a bomber silhouette
    if (m.kind === 'boss') {
      bg.setVisible(false);
      const EPS = window.ENEMYPACK;
      const bkey = (EPS && EPS.active && EPS.boss) || 'art_boss';
      if (this.textures.exists(bkey)) {
        const img = this.add.image(bmx, bmy + 4, bkey).setDepth(3);
        img.setScale(Math.min(250 / img.width, 176 / img.height));
      }
    }

    let ey = CY + 320;
    ey = fact(ey, 'السلاح', en.weapon || '—');
    ey = fact(ey, 'النقاط', N(en.score || 0), 17);

    const rw = m.reward || {};
    const rline = rw.kind === 'weapon'
      ? 'المكافأة: سلاح ' + (rw.tier === 2 ? 'ليزر' : 'سريع') + ' ' + N(Math.round((rw.ms || 0) / 1000)) + ' ثانية'
      : 'المكافأة: ' + N(rw.amount || 0) + ' نقطة';
    col.lineStyle(1.2, 0x3ee85f, 0.3).lineBetween(CX + 16, ey - 6, LX, ey - 6);
    const rl = this.add.text(LX, ey + 8, rline, {
      fontFamily: FONT_UI, fontSize: '16px', color: '#9dffb0', rtl: true
    }).setOrigin(1, 0).setDepth(3);
    if (rl.width > CW - 34) rl.setScale(Math.max(0.66, (CW - 34) / rl.width));

    /* ---------------- ادخل ---------------- */
    const enter = () => {
      if (this._gone) return;
      this._gone = true;
      markMissionSeen(flat);
      this.sound.play('sfx_buttondown', { volume: 0.35 });
      this.scene.start('Game', { mission: job });
    };
    this.enter = enter;

    SC.btn(this, {
      x: MX + 116, y: BOT + 42, w: 190, h: 54, label: 'ادخل', primary: true, onClick: enter
    }).setDepth(6);

    /* ---------------- dismiss ---------------- */
    this.input.keyboard.on('keydown-ESC', () => { if (!this._gone) { this._gone = true; this.scene.start('Map'); } });
    this.input.keyboard.on('keydown-ENTER', enter);
    this.input.keyboard.on('keydown-SPACE', enter);
    this.time.delayedCall(420, () => {
      this.input.on('pointerdown', (p) => {
        if (p.y > BOT + 6 && p.x < MX + 240) return;   // the button owns its own corner
        enter();
      });
    });

    veilIn(this, 300);
  }
}
