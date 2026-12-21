g = open('src/scenes/game.js', encoding='utf-8').read()

# ---- per-stage colour grade + background life, added at the end of buildWorld
g = g.replace("""    this.scroll = 0;
    this.groundSpeed = 120;
  }""",
"""    // per-stage colour grade: the same street at a different hour
    const GRADES = {
      embaba: { col: 0xffb070, a: 0.10 },
      warraq: { col: 0x8fd0ff, a: 0.10 },
      bashtil: { col: 0xffd08a, a: 0.12 },
      attaba: { col: 0xff9a7a, a: 0.11 },
      munira: { col: 0xffc27a, a: 0.12 }
    };
    const grade = GRADES[LEVELS[this.levelIndex].id] || GRADES.embaba;
    this.add.rectangle(0, 0, GAME_W, GAME_H, grade.col, grade.a)
      .setOrigin(0).setDepth(11).setBlendMode(Phaser.BlendModes.ADD);

    // life in the background: smoke off the rooftops, birds crossing
    this.smokePlumes = [];
    [[260, 300], [700, 286], [1050, 306]].forEach(([x, y]) => {
      const p = this.add.particles(x, y, 'smoke', {
        lifespan: { min: 2600, max: 4200 }, speedY: { min: -26, max: -12 }, speedX: { min: -14, max: 14 },
        scale: { start: 0.16, end: 0.72 }, alpha: { start: 0.18, end: 0 }, frequency: 900, quantity: 1
      }).setDepth(6);
      this.smokePlumes.push(p);
    });
    this.birds = [];
    for (let i = 0; i < 3; i++) {
      const b = this.add.image(rand(0, GAME_W), rand(90, 190), 'bird').setDepth(7).setAlpha(0.55).setScale(rand(0.7, 1.1));
      this.tweens.add({
        targets: b, x: GAME_W + 120, duration: rand(26000, 40000), repeat: -1,
        onRepeat: () => { b.x = -120; b.y = rand(80, 200); },
        onUpdate: () => { b.y += Math.sin(b.x * 0.01) * 0.25; }
      });
      this.birds.push(b);
    }
    // a sign lamp that flickers on the shop row
    this.signLamp = this.add.circle(rand(200, 900), 500, 26, 0xffd08a, 0.10).setDepth(8);
    this.tweens.add({ targets: this.signLamp, alpha: { from: 0.04, to: 0.18 },
      duration: 90, yoyo: true, repeat: -1, repeatDelay: 0 });
    this.time.addEvent({ delay: 3400, loop: true, callback: () => {
      this.tweens.killTweensOf(this.signLamp);
      this.tweens.add({ targets: this.signLamp, alpha: 0.02, duration: 120, yoyo: true, repeat: 5 });
    } });

    this.scroll = 0;
    this.groundSpeed = 120;
  }""")

# ---- explosion decals: a scorch mark that stays on the asphalt
g = g.replace("""  explodeAt(x, y, scale) {""",
"""  decal(x, y, scale) {
    if (!this.textures.exists('scorch')) return;
    const d = this.add.image(x, Math.min(GROUND_Y + 6, Math.max(520, y)), 'scorch')
      .setDepth(9).setAlpha(0.0).setScale(scale || 1);
    this.tweens.add({ targets: d, alpha: 0.55, duration: 120,
      onComplete: () => this.tweens.add({ targets: d, alpha: 0, delay: 7000, duration: 2600,
        onComplete: () => d.destroy() }) });
  }

  explodeAt(x, y, scale) {""")

open('src/scenes/game.js', 'w', encoding='utf-8').write(g)
print('ok')
