/* ==========================================================================
   MISSION BRIEFING — the screen the original showed before a run: a dark map
   of the station's ground with Arabic place labels, the territory filled
   green, the intel block in green mono, ENEMY INTEL over the enemy sprite,
   and ادخل at the bottom-left. Shown in full once, then a tap skips it.
   ========================================================================== */
'use strict';

class BriefScene extends Phaser.Scene {
  constructor() { super('Brief'); }

  init(data) { this.job = data && data.mission; }

  create() {
    applyRS(this);
    const W = GAME_W, H = GAME_H, job = this.job;
    if (!job || !job.def) { this.scene.start('Map'); return; }
    const city = job.city, m = job.def, flat = job.flat;
    const seen = missionSeen(flat);

    this.add.rectangle(0, 0, W, H, 0x05090d, 1).setOrigin(0);

    /* ---------------- header ---------------- */
    const n = this.add.text(W / 2, 34, 'MISSION ' + (flat + 1), {
      fontFamily: FONT_UI, fontStyle: 'bold', fontSize: '58px', color: '#ff8c1a',
      stroke: '#3a1503', strokeThickness: 9
    }).setOrigin(0.5, 0).setDepth(4);
    n.setShadow(0, 5, '#000', 16, true, true);
    const station = this.add.text(W / 2, 96, city.name, {
      fontFamily: FONT_DISP, fontSize: '34px', color: '#ffb04a', rtl: true,
      stroke: '#2a1004', strokeThickness: 6
    }).setOrigin(0.5, 0).setDepth(4);

    /* ---------------- the map of the station's ground ---------------- */
    const MX = 20, MY = 140, MW = 838, MH = H - MY - 16;
    const panel = this.add.graphics().setDepth(1);
    panel.fillStyle(0x0a141b, 1).fillRect(MX, MY, MW, MH);
    panel.lineStyle(2, 0x3d5a5f, 0.9).strokeRect(MX, MY, MW, MH);

    /* the station's own ground, zoomed in: the districts around it, the
       landmark it is named for, and the ground this mission is fought over
       filled green. The whole country stays on the mission-select screen. */
    const RIVER_W = 92;
    const LFT = MX + RIVER_W + 8, RGT = MX + MW - 20;
    const TOP = MY + 18, BOT = MY + MH - 18;
    const midX = (LFT + RGT) / 2, midY = (TOP + BOT) / 2;

    // a station's local map is the same every time it opens
    let sd = 0;
    for (let i = 0; i < city.id.length; i++) sd = (sd * 31 + city.id.charCodeAt(i)) & 0xffff;
    const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
    const J = (n) => (rnd() - 0.5) * (n || 18);

    // the Nile down the left edge, with a wavy bank
    const nile = this.add.graphics().setDepth(1);
    const bank = [];
    for (let yy = MY; yy <= MY + MH; yy += 20) bank.push({ x: MX + RIVER_W - 12 + Math.sin((yy - MY) / 74) * 9, y: yy });
    bank.push({ x: MX + RIVER_W - 4, y: MY + MH }, { x: MX + RIVER_W - 4, y: MY });
    nile.fillStyle(0x0d2634, 1).fillPoints(bank, true);
    nile.lineStyle(2, 0x22556b, 0.8).strokePoints(bank.slice(0, -2), false);
    this.add.text(MX + 34, MY + MH / 2, 'النيل', {
      fontFamily: FONT_UI, fontSize: '17px', color: '#6fa8c4', rtl: true
    }).setOrigin(0.5).setAngle(-90).setDepth(4).setAlpha(0.9);

    // four districts: the mission's own at the bottom right, the neighbours around it
    const xs = [LFT, midX + J(70), RGT];
    const ys = [TOP, midY + J(56), BOT];
    const P00 = { x: xs[0], y: ys[0] }, P01 = { x: xs[1] + J(), y: ys[0] + J(10) }, P02 = { x: xs[2], y: ys[0] };
    const P10 = { x: xs[0], y: ys[1] + J() }, P11 = { x: xs[1] + J(), y: ys[1] + J() }, P12 = { x: xs[2], y: ys[1] + J() };
    const P20 = { x: xs[0], y: ys[2] }, P21 = { x: xs[1] + J(), y: ys[2] }, P22 = { x: xs[2], y: ys[2] };
    const cells = [
      [P00, P01, P11, P10],   // 0 top left
      [P01, P02, P12, P11],   // 1 top right
      [P10, P11, P21, P20],   // 2 bottom left
      [P11, P12, P22, P21]    // 3 bottom right: the mission's own district
    ];
    const HERE = 3;

    const blocks = this.add.graphics().setDepth(2);
    const blockMask = this.make.graphics({ x: 0, y: 0, add: false });
    blockMask.fillRect(MX, MY, MW, MH);
    blocks.setMask(blockMask.createGeometryMask());
    cells.forEach((poly, i) => {
      blocks.fillStyle(i === HERE ? 0x1b3a2c : 0x1b2a31, 1).fillPoints(poly, true);
      // a few built-up blocks inside each district, so it reads as a city quarter
      let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
      poly.forEach((q) => { mnx = Math.min(mnx, q.x); mxx = Math.max(mxx, q.x); mny = Math.min(mny, q.y); mxy = Math.max(mxy, q.y); });
      for (let b = 0; b < 16; b++) {
        const bw = 14 + rnd() * 34, bh = 10 + rnd() * 22;
        const bx = mnx + 10 + rnd() * Math.max(4, (mxx - mnx) - bw - 20);
        const by = mny + 10 + rnd() * Math.max(4, (mxy - mny) - bh - 20);
        blocks.fillStyle(i === HERE ? 0x24503a : 0x223640, 1).fillRect(bx, by, bw, bh);
      }
    });

    // the ground this mission is fought over, filled green over its district
    const terr = this.add.graphics().setDepth(3);
    terr.setMask(blockMask.createGeometryMask());
    terr.fillStyle(0x22c247, 0.30).fillPoints(cells[HERE], true);
    terr.lineStyle(2.4, 0x66f07a, 0.95).strokePoints(cells[HERE], true);

    // the streets between the districts
    const roads = this.add.graphics().setDepth(4);
    roads.setMask(blockMask.createGeometryMask());
    roads.lineStyle(11, 0x0c161c, 1);
    cells.forEach((poly) => roads.strokePoints(poly, true));
    roads.lineStyle(2, 0x2c4753, 0.5);
    cells.forEach((poly) => roads.strokePoints(poly, true));

    // district labels at the heart of each quarter
    const centre = (poly) => {
      const x = poly.reduce((a, q) => a + q.x, 0) / poly.length;
      const y = poly.reduce((a, q) => a + q.y, 0) / poly.length;
      return { x, y };
    };
    const names = (city.districts && city.districts.length) ? city.districts.slice() : [city.name];
    const order = [1, 0, 2, 3];
    order.forEach((ci, k) => {
      const nm = names[(k + 1) % names.length];
      const c = centre(cells[ci]);
      const here = ci === HERE;
      this.add.text(c.x, c.y + (here ? 26 : 0), here ? (names[0] || city.name) : nm, {
        fontFamily: FONT_UI, fontSize: here ? '19px' : '16px',
        color: here ? '#b6ffb0' : '#8fb8c8', rtl: true
      }).setOrigin(0.5).setDepth(6).setAlpha(here ? 1 : 0.88)
        .setShadow(0, 2, 'rgba(0,0,0,.95)', 5, false, true);
    });

    // the landmark the station is named for
    const here = centre(cells[HERE]);
    const lm = { x: here.x + 34, y: here.y - 46 };
    const lmG = this.add.graphics().setDepth(6);
    lmG.fillStyle(0xffb04a, 1);
    lmG.fillTriangle(lm.x, lm.y - 11, lm.x - 8, lm.y + 3, lm.x + 8, lm.y + 3);
    lmG.fillStyle(0x2a1004, 1).fillCircle(lm.x, lm.y - 2, 3.2);
    this.add.text(lm.x, lm.y + 8, city.landmark || city.name, {
      fontFamily: FONT_DISP, fontSize: '17px', color: '#ffd79a', rtl: true
    }).setOrigin(0.5, 0).setDepth(6).setShadow(0, 2, 'rgba(0,0,0,.95)', 6, false, true);

    // north and a scale, the way a printed map signs itself
    this.add.text(MX + MW - 30, MY + MH - 54, 'ش', {
      fontFamily: FONT_DISP, fontSize: '22px', color: '#cdbb9b', rtl: true
    }).setOrigin(0.5).setDepth(6).setAlpha(0.85);
    const arrow = this.add.graphics().setDepth(6);
    arrow.fillStyle(0xcdbb9b, 0.85).fillTriangle(MX + MW - 30, MY + MH - 84, MX + MW - 37, MY + MH - 66, MX + MW - 23, MY + MH - 66);
    const bar = this.add.graphics().setDepth(6);
    bar.lineStyle(2, 0xcdbb9b, 0.7).lineBetween(MX + 24, MY + MH - 24, MX + 94, MY + MH - 24);
    this.add.text(MX + 59, MY + MH - 44, '٥٠٠ م', {
      fontFamily: FONT_UI, fontSize: '12px', color: '#cdbb9b', rtl: true
    }).setOrigin(0.5).setDepth(6).setAlpha(0.75);

    /* ---------------- intel column ---------------- */
    const CX = 880, CW = W - CX - 22, CY = MY, CH = MH;
    const col = this.add.graphics().setDepth(1);
    col.fillStyle(0x08131a, 0.96).fillRect(CX, CY, CW, CH);
    col.lineStyle(2, 0x2f4d59, 0.9).strokeRect(CX, CY, CW, CH);
    col.fillStyle(0x3ee85f, 0.9).fillRect(CX, CY, CW, 3);

    const it = job.def.intel || {};
    const G = '#3ee85f';
    const monoF = (x, y, txt, size) => this.add.text(x, y, txt, {
      fontFamily: 'monospace', fontSize: (size || 16) + 'px', color: G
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

    let y = CY + 56;
    lrow(y, 'Population:', fmtScore(it.pop || 0)); y += 28;
    row(y, 'Primary:', it.what || '', true); y += 28;
    row(y, 'Objective:', it.obj || m.line || '', true);

    // ENEMY INTEL
    const eHead = this.add.text(CX + CW / 2, CY + 186, 'ENEMY INTEL', {
      fontFamily: FONT_UI, fontStyle: 'bold', fontSize: '28px', color: '#ff8c1a',
      stroke: '#2a1004', strokeThickness: 6
    }).setOrigin(0.5, 0).setDepth(3);
    eHead.setShadow(0, 4, '#000', 10, true, true);
    col.lineStyle(1.5, 0xff8c1a, 0.5).lineBetween(CX + 16, CY + 226, LX, CY + 226);

    const en = job.def.enemy || {};
    const sheet = en.sheet || 'truck';
    if (this.textures.exists(sheet)) {
      const fr = this.textures.getFrame(sheet, 0);
      const sp = this.add.sprite(CX + CW / 2, CY + 286, sheet, 0).setDepth(3);
      const maxW = CW - 70;
      if (fr && fr.width) sp.setScale(Math.min(1.7, maxW / fr.width));
    }

    let ey = CY + 344;
    row(ey, 'Weapon:', en.weapon || '—', true); ey += 26;
    lrow(ey, 'Armor:', en.armor || 0); ey += 26;
    lrow(ey, 'Score:', fmtScore(en.score || 0)); ey += 34;

    const rw = m.reward || {};
    const rline = rw.kind === 'weapon'
      ? 'المكافأة: سلاح ' + (rw.tier === 2 ? 'ليزر' : 'سريع') + ' ' + Math.round((rw.ms || 0) / 1000) + ' ثانية'
      : 'المكافأة: ' + fmtScore(rw.amount || 0) + ' نقطة';
    col.lineStyle(1.2, 0x3ee85f, 0.3).lineBetween(CX + 16, ey - 14, LX, ey - 14);
    const rl = this.add.text(LX, ey, rline, {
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
      x: 122, y: H - 56, w: 200, h: 62, label: 'ادخل', primary: true, onClick: enter
    }).setDepth(6);

    if (seen) {
      this.add.text(W / 2, H - 40, 'دوس في أي حتة عشان تعدّي', {
        fontFamily: FONT_UI, fontSize: '17px', color: '#cdbb9b', rtl: true
      }).setOrigin(0.5).setDepth(6).setAlpha(0.9);
    } else {
      this.add.text(W / 2, H - 40, 'الشرح بيظهر كامل أول مرة بس', {
        fontFamily: FONT_UI, fontSize: '15px', color: '#8fa39a', rtl: true
      }).setOrigin(0.5).setDepth(6).setAlpha(0.75);
    }

    /* ---------------- dismiss ---------------- */
    this.input.keyboard.on('keydown-ESC', () => { if (!this._gone) { this._gone = true; this.scene.start('Map'); } });
    this.input.keyboard.on('keydown-ENTER', enter);
    this.input.keyboard.on('keydown-SPACE', enter);
    this.time.delayedCall(420, () => {
      this.input.on('pointerdown', (p) => {
        if (p.y > H - 100 && p.x < 260) return;   // the button owns its own corner
        enter();
      });
    });

    veilIn(this, 300);
  }
}
