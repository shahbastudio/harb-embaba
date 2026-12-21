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

    const VB = (window.EGY && window.EGY.viewBox || '0 0 1124 1000').split(/\s+/).map(Number);
    const anchors = (window.EGY && window.EGY.cities) || {};
    const norm = (s) => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').trim();
    const a0 = anchors[norm(CITY_ANCHOR[city.id])] || [600, 400];
    const spanW = 430;
    const k = MW / spanW;
    const P = (x, y) => ({ x: MX + MW / 2 + (x - a0[0]) * k, y: MY + MH / 2 + (y - a0[1]) * k });

    const grid = this.add.graphics().setDepth(1);
    grid.lineStyle(1, 0x2a4650, 0.35);
    for (let gx = 0; gx < MW; gx += 64) grid.lineBetween(MX + gx, MY, MX + gx, MY + MH);
    for (let gy = 0; gy < MH; gy += 64) grid.lineBetween(MX, MY + gy, MX + MW, MY + gy);

    const land = this.add.graphics().setDepth(2);
    const maskG = this.make.graphics({ x: 0, y: 0, add: false });
    maskG.fillRect(MX, MY, MW, MH);
    land.setMask(maskG.createGeometryMask());
    land.fillStyle(0x1e3038, 1);
    land.lineStyle(2.2, 0x40636f, 0.95);
    if (window.EGY && typeof parsePath === 'function') {
      parsePath(window.EGY.path).forEach((sub) => {
        const pts = sub.map(([x, y]) => P(x, y));
        if (pts.length > 2) { land.fillPoints(pts, true); land.strokePoints(pts, true); }
      });
    }

    // the ground this mission is fought over, filled green
    const terr = this.add.graphics().setDepth(3);
    terr.setMask(maskG.createGeometryMask());
    const R = (city.territory || 60);
    let sd = 0;
    for (let i = 0; i < city.id.length; i++) sd = (sd * 31 + city.id.charCodeAt(i)) & 0xffff;
    const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
    const poly = [];
    for (let i = 0; i < 15; i++) {
      const ang = (i / 15) * Math.PI * 2;
      const rr = R * (0.66 + rnd() * 0.5);
      poly.push(P(a0[0] + Math.cos(ang) * rr * 1.35, a0[1] + Math.sin(ang) * rr));
    }
    terr.fillStyle(0x22c247, 0.88).fillPoints(poly, true);
    terr.lineStyle(2, 0xb6ffb0, 0.9).strokePoints(poly, true);

    // place labels, the way the original stamped Arabic over its dark map
    let li = 0;
    Object.keys(anchors).forEach((nm) => {
      const p = P(anchors[nm][0], anchors[nm][1]);
      if (p.x < MX + 20 || p.x > MX + MW - 20 || p.y < MY + 14 || p.y > MY + MH - 14) return;
      const here = nm === norm(CITY_ANCHOR[city.id]);
      if (!here) {
        const cp = P(a0[0], a0[1]);
        if (Math.abs(p.x - cp.x) < 46 && Math.abs(p.y - cp.y) < 40) return;
      }
      const dy = here ? -34 : (li++ % 2 ? 18 : -18);
      this.add.text(p.x, p.y + dy, nm, {
        fontFamily: FONT_UI, fontSize: here ? '20px' : '16px',
        color: here ? '#ffe6a8' : '#8fb8c8', rtl: true
      }).setOrigin(0.5).setDepth(5).setAlpha(here ? 1 : 0.85)
        .setShadow(0, 2, 'rgba(0,0,0,.95)', 5, false, true);
      if (here) {
        this.add.circle(p.x, p.y, 6, 0x22c247).setDepth(5).setStrokeStyle(2, 0x0a141b);
      }
    });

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
      if (value === undefined || value === null || value === '') { monoF(LX, y, label, 16); return; }
      if (!isArabic) {
        // a latin row reads left to right in one piece, like the original's
        monoF(LX, y, label + ' ' + value, 16);
        return;
      }
      const lt = monoF(LX, y, label, 16);
      arab(LX - lt.width - 10, y - 1, String(value), 17);
    };

    let y = CY + 56;
    row(y, 'Population:', fmtScore(it.pop || 0)); y += 26;
    row(y, 'Primary:', it.what || '', true); y += 30;
    monoF(LX, y, 'Objective:', 16); y += 24;
    this.add.text(LX, y, it.obj || m.line || '', {
      fontFamily: FONT_UI, fontSize: '16px', color: G, rtl: true, align: 'right',
      wordWrap: { width: CW - 34 }
    }).setOrigin(1, 0).setDepth(3);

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
    row(ey, 'Armor:', en.armor || 0); ey += 26;
    row(ey, 'Score:', fmtScore(en.score || 0)); ey += 34;

    const rw = m.reward || {};
    const rline = rw.kind === 'weapon'
      ? 'المكافأة: سلاح ' + (rw.tier === 2 ? 'ليزر' : 'سريع') + ' ' + Math.round((rw.ms || 0) / 1000) + ' ثانية'
      : 'المكافأة: +' + fmtScore(rw.amount || 0) + ' نقطة';
    col.lineStyle(1.2, 0x3ee85f, 0.3).lineBetween(CX + 16, ey - 14, LX, ey - 14);
    this.add.text(LX, ey, rline, {
      fontFamily: FONT_UI, fontSize: '16px', color: '#9dffb0', rtl: true
    }).setOrigin(1, 0).setDepth(3);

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
