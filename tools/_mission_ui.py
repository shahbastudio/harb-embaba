import io

# ---------------------------------------------------------------- hud wiring
p = 'src/scenes/hud.js'
s = open(p, encoding='utf-8').read()
old = "    /* ---------------- wiring ---------------- */"
assert old in s
s = s.replace(old, """    /* ---------------- mission tracker ---------------- */
    this._missionUI = SC.missionTracker(this);

    /* ---------------- wiring ---------------- */
    this.g.events.on('hud:mission', (d) => { this._missionUI.show(d); SC.missionCard(this, d); });
    this.g.events.on('hud:mission:progress', (p) => this._missionUI.progress(p));
    this.g.events.on('hud:mission:done', (d) => this._missionUI.done(d));""", 1)

old = "    if (this.stickDot && g.stick) {"
assert old in s
s = s.replace(old, """    const m = g.mission;
    if (m && m.state === 'active' && this._missionUI && m.def.kind === 'kills' && m.t0) {
      const left = m.def.time - (g.time0 - m.t0);
      const kk = Math.ceil(left);
      if (this.last.mt !== kk) {
        this.last.mt = kk;
        this._missionUI.progress({ got: m.got, target: m.def.target, timeLeft: left, total: m.def.time });
      }
    }
    if (this.stickDot && g.stick) {""", 1)
open(p, 'w', encoding='utf-8').write(s)

# ------------------------------------------------------- the result card
p = 'src/screens.js'
s = open(p, encoding='utf-8').read()
anchor = "/* ------------------------------------------------------------ boss arrival */"
assert anchor in s
add = '''/* ---------------------------------------------------------- mission result */
SC.missionResult = function (scene, d) {
  const W = GAME_W, H = GAME_H;
  const ok = !!d.ok;
  const box = scene.add.container(0, 0).setDepth(42);
  box.add(scene.add.rectangle(0, 0, W, H, 0x0a0b08, 0.72).setOrigin(0));

  const cw = 700, ch = 380, cx = W / 2, cy = H / 2 - 10;
  const card = scene.add.container(cx, cy);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.5).fillRect(-cw / 2 + 9, -ch / 2 + 11, cw, ch);
  g.fillStyle(ok ? 0x2b3a26 : 0x3a2420, 1).fillRect(-cw / 2, -ch / 2, cw, ch);
  g.lineStyle(3, ok ? 0x8fe08a : 0xe8624a, 0.9).strokeRect(-cw / 2, -ch / 2, cw, ch);
  g.fillStyle(ok ? 0x8fe08a : 0xe8624a, 1).fillRect(-cw / 2, -ch / 2, cw, 5);
  card.add(g);

  card.add(scene.add.text(0, -ch / 2 + 52, ok ? 'المهمة تمّت' : 'المهمة فشلت', {
    fontFamily: FONT_DISP, fontSize: '54px', color: ok ? '#bff0b4' : '#ff9a80', rtl: true
  }).setOrigin(0.5));
  card.add(scene.add.text(0, -ch / 2 + 110, d.def ? d.def.title : '', {
    fontFamily: FONT_UI, fontSize: '22px', color: '#f2e2bd', rtl: true
  }).setOrigin(0.5));

  const r = (d.def && d.def.reward) || {};
  const rl = !ok ? 'المكافأة راحت مع المهمة'
    : r.kind === 'weapon'
      ? 'المكافأة: سلاح ' + (r.tier === 2 ? 'ليزر' : 'سريع') + ' ' + Math.round((r.ms || 0) / 1000) + ' ثانية'
      : 'المكافأة: +' + fmtScore(r.amount || 0) + ' نقطة';
  card.add(scene.add.text(0, -ch / 2 + 160, rl, {
    fontFamily: FONT_UI, fontSize: '19px', color: ok ? '#e8c98a' : '#b8a888', rtl: true
  }).setOrigin(0.5));

  const again = SC.btn(scene, { x: 130, y: ch / 2 - 54, w: 210, h: 58, label: 'تاني',
    onClick: () => scene.scene.start('Game', { mission: d.retry }) });
  const back = SC.btn(scene, { x: -130, y: ch / 2 - 54, w: 230, h: 58,
    label: ok ? 'كمّل' : 'الخريطة', primary: true,
    onClick: () => scene.scene.start('Map') });
  card.add([again, back]);
  box.add(card);

  card.setScale(1.06).setAlpha(0);
  scene.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 280, ease: 'Back.easeOut' });
  return box;
};

'''
s = s.replace(anchor, add + anchor, 1)
open(p, 'w', encoding='utf-8').write(s)

# ------------------------------------------------------------- end scene
p = 'src/scenes/end.js'
s = open(p, encoding='utf-8').read()
old = "    if (d.won) SC.win(this, d); else SC.lose(this, d);"
assert old in s
s = s.replace(old, """    if (d.missionResult) {
      d.retry = window.__lastMission || null;
      SC.missionResult(this, d);
    } else if (d.won) SC.win(this, d); else SC.lose(this, d);""", 1)
open(p, 'w', encoding='utf-8').write(s)

# --------------------------------------------------------------- title doors
p = 'src/scenes/title.js'
s = open(p, encoding='utf-8').read()
old = """    const items = [
      { label: 'ابدأ الحرب', sub: 'Enter', act: () => this.startGame() },
      { label: 'التحكم', act: () => this.showControls() },
      { label: 'عن اللعبة', act: () => this.showAbout() }
    ];"""
assert old in s
s = s.replace(old, """    const items = [
      { label: 'الحرب', sub: 'Enter', act: () => this.startGame() },
      { label: 'المهمات', sub: 'خريطة مصر', act: () => this.openMissions() },
      { label: 'الدبابة', act: () => this.openTank() },
      { label: 'التحكم', act: () => this.showControls() },
      { label: 'عن اللعبة', act: () => this.showAbout() }
    ];""", 1)
s = s.replace("const plateTop = smallScreen ? 300 : 308;", "const plateTop = smallScreen ? 268 : 274;", 1)
s = s.replace("const plateH = smallScreen ? 78 : 58;", "const plateH = smallScreen ? 70 : 52;", 1)
s = s.replace("const plateStep = smallScreen ? 88 : 70;", "const plateStep = smallScreen ? 78 : 62;", 1)
old = "  startGame() {"
assert old in s
s = s.replace(old, """  openMissions() {
    this.sound.play('sfx_buttondown');
    veilOut(this, 260);
    this.time.delayedCall(280, () => this.scene.start('Map'));
  }

  openTank() {
    this.sound.play('sfx_buttondown');
    veilOut(this, 260);
    this.time.delayedCall(280, () => this.scene.start('Select', { level: 0, fromMenu: true }));
  }

  startGame() {""", 1)
open(p, 'w', encoding='utf-8').write(s)
print('hud + result + end + doors ok')
