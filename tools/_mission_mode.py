import re
p = 'src/scenes/game.js'
s = open(p, encoding='utf-8').read()

def rep(old, new):
    global s
    assert old in s, old[:60]
    s = s.replace(old, new, 1)

rep("""  init(data) {
    this.levelIndex = (data && data.level) || 0;""",
"""  init(data) {
    this.missionData = (data && data.mission) || null;
    this.levelIndex = (data && data.level) || 0;
    if (this.missionData) {
      const c = this.missionData.city;
      const i = LEVELS.findIndex(l => l.id === (c && c.plate));
      this.levelIndex = i < 0 ? 0 : i;
    }""")

rep("    this.score = this.carryScore || 0; this.kills = this.carryKills || 0;",
"""    this.score = this.carryScore || 0; this.kills = this.carryKills || 0;
    this.mission = null; this.waveHits = 0; this.waveClosed = false;
    if (this.missionData) {
      this.mission = { def: this.missionData.def, state: 'active', got: 0, t0: 0,
                       wave: this.missionData.def.wave === undefined ? -1 : this.missionData.def.wave };
    }""")

rep("""    this.events.emit('hud:wave', L.name + ' — ' + L.sub, true);
    this.voice('getready');""",
"""    this.events.emit('hud:wave', L.name + ' — ' + L.sub, true);
    this.voice('getready');
    if (this.mission) {
      const m = this.mission.def;
      this.time.delayedCall(900, () => this.events.emit('hud:mission', {
        title: m.title, line: m.line, kind: m.kind, reward: m.reward, wave: m.wave
      }));
      if (m.kind === 'escort') this.time.delayedCall(4200, () => this.startEscort(m));
    }""")

rep("""    this.addScore(def.score);
    this.kills++;""",
"""    this.addScore(def.score);
    this.kills++;
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'kills') {
      const only = this.mission.def.only;
      if (!only || only === e.type) {
        this.mission.got++;
        this.events.emit('hud:mission:progress', { got: this.mission.got, target: this.mission.def.target });
        if (this.mission.got >= this.mission.def.target) this.resolveMission(true);
      }
    }""")

rep("""  nextWave() {
    this.waveIndex++;""",
"""  nextWave() {
    this.waveIndex++;
    this.waveHits = 0; this.waveClosed = false;
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'kills' &&
        !this.mission.t0) this.mission.t0 = this.time0;""")

rep("""    const alive = this.enemies.countActive(true);
    if (alive > 0) { this.time.delayedCall(400, () => this.checkWaveClear()); return; }""",
"""    const alive = this.enemies.countActive(true);
    if (alive > 0) { this.time.delayedCall(400, () => this.checkWaveClear()); return; }
    if (!this.waveClosed) {
      this.waveClosed = true;
      if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'clean' &&
          this.mission.def.wave === this.waveIndex) this.resolveMission(this.waveHits === 0);
    }""")

rep("""    this.invuln = 1.4;
    this.juice.shake(0.014, 320);""",
"""    this.invuln = 1.4;
    this.waveHits = (this.waveHits || 0) + 1;
    this.juice.shake(0.014, 320);""")

rep("""  startBoss() {
    this.bossActive = true;""",
"""  startBoss() {
    this.bossActive = true;
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind !== 'boss' &&
        this.mission.def.kind !== 'escort') {
      this.resolveMission(this.mission.def.kind === 'kills' && this.mission.got >= this.mission.def.target);
    }""")

rep("""    this.time0 += dt;
    this.runTime = (this.runTime || 0) + dt;""",
"""    this.time0 += dt;
    this.runTime = (this.runTime || 0) + dt;
    if (this.escort) {
      const e = this.escort;
      const x0 = e.x - e.w * 0.45, x1 = e.x + e.w * 0.45;
      const y0 = e.y - e.h * 0.95, y1 = e.y - e.h * 0.05;
      const hits = [];
      this.eBullets.children.each(b => {
        if (b && b.active && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) hits.push(b);
      });
      hits.forEach(b => { if (b.active) { b.destroy(); this.hurtEscort(1); } });
    }
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'kills' &&
        this.mission.t0 && this.time0 - this.mission.t0 > this.mission.def.time) this.resolveMission(false);""")

rep("""  /* ------------------------------------------------------------- damage/end */""",
"""  /* --------------------------------------------------------------- missions */
  resolveMission(ok) {
    const m = this.mission;
    if (!m || m.state !== 'active') return;
    m.state = ok ? 'done' : 'failed';
    if (ok) {
      const r = m.def.reward || {};
      if (r.kind === 'weapon') this.setWeapon(r.tier || 1, r.ms || 12000);
      else this.addScore(r.amount || 1000);
      if (this.missionData && this.missionData.flat >= missionProgress()) {
        setMissionProgress(this.missionData.flat + 1);
      }
      this.sound.play('sfx_upgrade', { volume: 0.35 });
    } else {
      this.sound.play('sfx_shielddown', { volume: 0.25 });
    }
    this.events.emit('hud:mission:done', { ok, reward: m.def.reward, title: m.def.title });
    if (this.missionData) {
      this.over = true; this.firing = false;
      const flat = this.missionData.flat;
      this.time.delayedCall(900, () => {
        this.scene.stop('Hud');
        this.scene.start('End', { missionResult: true, ok, def: m.def, flat, score: this.score });
      });
    }
  }

  startEscort(def) {
    if (!this.textures.exists('v_ambulance')) return null;
    const y = DRIVE_Y + 6;
    const e = this.add.container(-200, y).setDepth(11);
    const body = this.add.image(0, 0, 'v_ambulance').setOrigin(0.5, 1).setScale(ART / 3);
    e.add(body);
    e.sprite = body; e.h = body.displayHeight; e.w = body.displayWidth;
    const lw = body.displayWidth * 0.20;
    e.lightBar = this.add.rectangle(body.displayWidth * 0.02, -e.h + e.h * 0.06, lw, 7, 0x4aa8ff, 0.85)
      .setBlendMode(Phaser.BlendModes.ADD);
    e.add(e.lightBar);
    this.tweens.add({ targets: e.lightBar, alpha: 0.15, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    e.pips = [];
    for (let i = 0; i < (def.hp || 3); i++) {
      const pip = this.add.rectangle(-22 + i * 22, -e.h - 12, 16, 5, 0x8fe08a, 0.95).setOrigin(0.5);
      e.pips.push(pip); e.add(pip);
    }
    e.hp = def.hp || 3; e.maxHp = e.hp;
    this.escort = e;
    this.events.emit('hud:mission:progress', { got: e.hp, target: e.maxHp });
    this.tweens.add({ targets: e, x: GAME_W + 220, duration: ((GAME_W + 420) / (def.speed || 62)) * 1000,
      ease: 'Linear', onComplete: () => {
        if (this.escort === e) { this.escort = null; e.destroy(); this.resolveMission(true); }
      } });
    return e;
  }

  hurtEscort(dmg) {
    const e = this.escort;
    if (!e || e.hp <= 0) return;
    e.hp -= dmg;
    this.flashHit(e.sprite);
    this.juice.shake(0.006, 160);
    this.fxSpark.emitParticleAt(e.x, e.y - e.h * 0.6, 8);
    e.pips.forEach((pip, i) => pip.setFillStyle(i < e.hp ? 0x8fe08a : 0x4a2a20));
    if (e.hp <= 0) {
      this.boom(e.x, e.y - e.h * 0.5, 1.4);
      this.fxSmoke.emitParticleAt(e.x, e.y - e.h * 0.5, 10);
      this.escort = null; e.destroy();
      this.resolveMission(false);
    }
  }

  /* ------------------------------------------------------------- damage/end */""")

rep("""  gameOver() {
    if (this.over) return;""",
"""  gameOver() {
    if (this.over) return;
    if (this.missionData) {
      this.over = true; this.firing = false;
      this.voice('gameover');
      this.juice.slowMo(0.3, 900, 800);
      this.bigBoom(this.tankX, DRIVE_Y - 60, 2.2);
      this.tankRoot.setVisible(false);
      if (this.mission) this.mission.state = 'failed';
      this.time.delayedCall(1200, () => {
        this.scene.stop('Hud');
        this.scene.start('End', { missionResult: true, ok: false, def: this.missionData.def,
          flat: this.missionData.flat, score: this.score });
      });
      return;
    }""")

rep("""          this.time.delayedCall(700, () => { if (b) b.destroy(); this.boss = null; this.winLevel(); });""",
"""          this.time.delayedCall(700, () => {
            if (b) b.destroy(); this.boss = null;
            if (this.missionData) this.resolveMission(true); else this.winLevel();
          });""")

open(p, 'w', encoding='utf-8').write(s)
print('game.js mission mode ok')
