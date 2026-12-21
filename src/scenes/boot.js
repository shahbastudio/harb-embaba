/* ==========================================================================
   boot + loader — manifest driven, so the asset folder is the single
   source of truth for what exists.
   ========================================================================== */
'use strict';

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.load.json('manifest', 'assets/manifest.json');
    this.load.spritesheet('loaderTank', 'assets/sheets/tank.webp', { frameWidth: 80, frameHeight: 55 });
  }
  create() {
    applyRS(this);
    khayamiyaTile(this, 'khaya');
    this.scene.start('Preload');
  }
}

class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }

  preload() {
    const m = this.cache.json.get('manifest');
    const S = m.sheets, B = m.backgrounds, U = m.ui, A = m.audio;

    Object.keys(S).forEach(k => {
      const e = S[k];
      if (e.frame_w) this.load.spritesheet(k, 'assets/' + e.file, { frameWidth: e.frame_w, frameHeight: e.frame_h });
      else this.load.image(k, 'assets/' + e.file);
    });
    Object.keys(B).forEach(k => this.load.image('bg_' + k, 'assets/' + B[k].file));
    Object.keys(U).forEach(k => this.load.image('ui_' + k, 'assets/' + U[k].file));
    // the owner's own sprite sheet, cut by tools/build_sprite_pack.py
    if (window.SPRITEPACK && window.SPRITEPACK.active) {
      const P = window.SPRITEPACK;
      ['hull', 'turret', 'heli'].forEach(k => this.load.image(P[k], 'assets/vehicles/' + P[k] + '.webp'));
    }
    // the owner's enemy sheet, cut by tools/build_enemy_pack.py
    if (window.ENEMYPACK && window.ENEMYPACK.active) {
      const E = window.ENEMYPACK;
      ['boss', 'shell', 'rocket', 'bomb'].concat(E.tanks).forEach(k => {
        const key = E[k] || k;
        this.load.image(key, 'assets/vehicles/' + key + '.webp');
      });
    }
    // the entry-screen backdrop: one of the owner's own streets, slow pan
    this.load.image('title_pan', 'assets/scenery/title/pan.webp');
    // stage 1 from the owner's own plates (src/plates.js), when present
    // stage 1's set here; every other stage loads its own when it starts
    if (window.PLATES && window.PLATES.stages) {
      const st = window.PLATES.stages.embaba;
      Object.keys(st.layers).forEach(k =>
        this.load.image(st.layers[k].key, st.layers[k].path));
    }
    // the old banded scenery is only a fallback now: with the owner's plates
    // active it is never drawn, and it used to cost 6.4 MB on first load
    if (!(window.PLATES && window.PLATES.active)) {
      ['sky', 'far', 'blocks', 'street', 'ground', 'foreground', 'overhead'].forEach(k =>
        this.load.image('sc_' + k, 'assets/scenery/' + k + '.png'));
    }
    // redrawn vehicles
    ['tank_hull', 'tank_turret', 'heli', 'rotor', 'jet', 'bomber', 'bomb'].forEach(k =>
      this.load.image('v_' + k, 'assets/vehicles/' + k + '.webp'));
    // boss gunship + its rotor use their own keys ('v_' is taken by the voice lines)
    this.load.image('art_boss', 'assets/vehicles/boss_orig.webp');
    this.load.image('art_rotor', 'assets/vehicles/rotor.webp');
    A.sfx.forEach(k => this.load.audio('sfx_' + k, 'assets/audio/sfx/' + k + '.ogg'));
    A.voice.forEach(k => this.load.audio('v_' + k, 'assets/audio/voice/' + k + '.ogg'));
    A.music.forEach(k => this.load.audio('mus_' + k, 'assets/audio/music/' + k + '.ogg'));

    this.buildLoaderUI();
  }

  buildLoaderUI() {
    const cx = GAME_W / 2;
    const S = T.s, F = T.f;
    this.add.rectangle(0, 0, GAME_W, GAME_H, T.bg0).setOrigin(0).setDepth(0);

    // warm dusk behind the loader
    const sky = this.add.graphics().setDepth(0);
    for (let i = 0; i < 26; i++) {
      sky.fillStyle(0x2a1a08, 0.028).fillRect(0, GAME_H - 90 - i * 16, GAME_W, 16);
    }
    const glow = this.add.circle(cx, 470, 420, 0xd6a45a, 0.06).setDepth(0);
    this.tweens.add({ targets: glow, alpha: 0.10, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add.tileSprite(0, 0, GAME_W, 22, 'khaya').setAlpha(0.9).setDepth(2);
    this.add.tileSprite(0, GAME_H - 22, GAME_W, 22, 'khaya').setAlpha(0.9).setDepth(2);

    UI.text(this, cx, 132, 'لعبة حرب امبابة',
      { size: 84, color: T.goldHi, display: true, originX: 0.5, originY: 0, depth: 3 })
      .setShadow(0, 6, '#3d2408', 16, true, true);
    UI.text(this, cx, 226, 'النسخة الحديثة للمتصفح — ٢٠٢٦',
      { size: F.body, color: T.textDim, originX: 0.5, originY: 0, depth: 3 });

    // the tank drives along a road while the street is built
    this.road = this.add.graphics().setDepth(1);
    this.road.fillStyle(0x191309, 1).fillRect(0, 480, GAME_W, 26);
    this.road.fillStyle(0x2c2213, 1).fillRect(0, 480, GAME_W, 2);
    this.road.fillStyle(0x0f0b06, 1).fillRect(0, 505, GAME_W, 2);
    this.dashes = [];
    for (let i = 0; i < 26; i++) {
      this.dashes.push(this.add.rectangle(i * 60, 493, 26, 3, 0x6b5a3c).setOrigin(0, 0.5).setDepth(1).setAlpha(0.7));
    }
    this.tank = this.add.sprite(-120, 482, 'loaderTank', 0).setDepth(4).setScale(2).setOrigin(0.5, 1);
    if (!this.anims.exists('tankroll')) {
      this.anims.create({
        key: 'tankroll', frames: this.anims.generateFrameNumbers('loaderTank', { start: 0, end: 9 }),
        frameRate: 14, repeat: -1
      });
    }
    this.tank.play('tankroll');

    // progress, on a plate in the game's own language
    const barW = 660, barH = 16, plateY = 498;
    const plate = this.add.graphics().setDepth(2);
    plate.fillStyle(0x000000, 0.45).fillRoundedRect(cx - barW / 2 - 30 + 6, plateY + 7, barW + 60, 104, 10);
    plate.fillStyle(0x2a2216, 0.97).fillRoundedRect(cx - barW / 2 - 30, plateY, barW + 60, 104, 10);
    plate.lineStyle(2, 0x8d7444, 0.85).strokeRoundedRect(cx - barW / 2 - 30, plateY, barW + 60, 104, 10);
    plate.fillStyle(0x8d7444, 1).fillRect(cx - barW / 2 - 30, plateY, 8, 104);
    const track = this.add.graphics().setDepth(3);
    track.fillStyle(0x15100a, 1).fillRoundedRect(cx - barW / 2, plateY + 50, barW, barH, barH / 2);
    track.lineStyle(1.4, 0xd6a45a, 0.35).strokeRoundedRect(cx - barW / 2, plateY + 50, barW, barH, barH / 2);
    this.bar = this.add.graphics().setDepth(4);
    this.barW = barW; this.barH = barH; this.barY = plateY + 50;
    this.pct = UI.text(this, cx + barW / 2, plateY + 32, '٠٪', { size: 26, color: '#f4e2bd', originX: 1, originY: 1, depth: 4 });
    this.stage = UI.text(this, cx - barW / 2, plateY + 32, 'بحمّل الصور', { size: F.label, color: '#cdbb9b', originX: 0, originY: 1, depth: 4 });
    this.tip = UI.text(this, cx, 634, '', { size: F.caption, color: '#a8967a', originX: 0.5, originY: 0.5, depth: 3 });

    const tips = [
      'الماوس بيصوّب المدفع، والكليك بيضرب',
      'على الموبايل: إصبع شمال بيحرّك، وإصبع يمين بيصوّب ويضرب',
      'خد بالك من القنابل اللي بتقع من فوق',
      'الدرع بيخلص، بس الشوارع الجانبية فيها حاجات بتنقذك'
    ];
    this.tip.setText(tips[0]);
    let ti = 0;
    this.time.addEvent({
      delay: 2600, loop: true, callback: () => {
        ti = (ti + 1) % tips.length;
        this.tweens.add({ targets: this.tip, alpha: 0, duration: 200, yoyo: true, onYoyo: () => this.tip.setText(tips[ti]) });
      }
    });

    // ---- sound: browsers block audio until a gesture, so the loader owns the tap
    const gate = this.add.container(cx, 676).setDepth(6);
    const gplate = this.add.graphics();
    gplate.fillStyle(0x000000, 0.45).fillRect(-150, -21, 300, 42);
    gplate.fillStyle(T.accent, 0.92).fillRect(-150, -21, 300, 42);
    gplate.lineStyle(2, 0xf4e2bd, 0.7).strokeRect(-150, -21, 300, 42);
    gate.add(gplate);
    gate.add(UI.text(this, 0, 0, 'دوس عشان تسمع الموسيقى', { size: F.label, color: '#2a1d10', originX: 0.5, originY: 0.5 }));
    this.tweens.add({ targets: gate, alpha: { from: 0.75, to: 1 }, duration: 1100, yoyo: true, repeat: -1 });

    const startMusic = () => {
      if (this.game.registry.get('music')) return;
      if (!this.cache.audio.exists('mus_embaba-loop')) return;
      const mm = this.sound.add('mus_embaba-loop', { loop: true, volume: 0 });
      mm.play();
      if (localStorage.getItem('embaba.music') !== '0')
        this.tweens.add({ targets: mm, volume: 0.24, duration: 1600 });
      this.game.registry.set('music', mm);
      if (this.game.registry.get('muted')) mm.setVolume(0);
    };
    const unlock = () => {
      if (this._sndOn) return;
      this._sndOn = true;
      try { if (this.sound.context && this.sound.context.state === 'suspended') this.sound.context.resume(); } catch (e) {}
      gate.destroy();
      if (this.cache.audio.exists('mus_embaba-loop')) startMusic();
      else this.load.once('complete', startMusic);   // tapped before the ogg landed
    };
    this.input.on('pointerdown', unlock);
    this.input.keyboard.on('keydown', unlock);

    this.load.on('progress', p => {
      this.bar.clear();
      const fw = Math.max(this.barH, this.barW * p);
      this.bar.fillStyle(T.accent, 1).fillRoundedRect(cx - this.barW / 2, this.barY, fw, this.barH, this.barH / 2);
      this.bar.fillStyle(0xfff0cf, 0.85).fillRoundedRect(cx - this.barW / 2 + 3, this.barY + 3, Math.max(4, fw - 6), 4, 2);
      const pc = Math.round(p * 100);
      this.pct.setText(pc + '٪');
      this.stage.setText(p >= 1 ? 'جاهز — استنى لحظة'
        : pc < 25 ? 'بحمّل الشارع'
        : pc < 60 ? 'بحمّل العربيات والصور'
        : pc < 88 ? 'بحمّل الأصوات'
        : 'بيرتّب الشارع');
      this.tank.x = -120 + (GAME_W + 240) * p;
      this.dashes.forEach((d, i) => {
        d.x = ((i * 60 - this.tank.x * 0.9) % (GAME_W + 60) + GAME_W + 60) % (GAME_W + 60) - 30;
      });
    });
  }

  create() {
    applyRS(this);
    // ---- generated textures -------------------------------------------
    Art.skyline(this);
    Art.ahwa(this);
    Art.streetSign(this);
    Art.tuktuk(this);
    Art.lampPost(this);
    Art.fgStrip(this);
    Art.midBand(this);

    // pre-baked dusk sky (tint is a WebGL-only nicety; baking keeps the
    // canvas fallback looking identical)
    Art.canvas(this, 'skyWarm', GAME_W, GAME_H, (ctx, W, H) => {
      const img = this.textures.get('bg_sky').getSourceImage();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, W, H);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#ffc98e';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(24,16,10,.30)');
      g.addColorStop(0.55, 'rgba(40,22,10,.16)');
      g.addColorStop(1, 'rgba(60,34,14,.30)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    });

    // warm sunlight falling across the street from the left
    Art.canvas(this, 'sunWash', GAME_W, GAME_H, (ctx, W, H) => {
      const g = ctx.createRadialGradient(W * 0.16, H * 0.30, 40, W * 0.16, H * 0.30, W * 0.95);
      g.addColorStop(0, 'rgba(255,214,150,0.42)');
      g.addColorStop(0.40, 'rgba(255,176,108,0.10)');
      g.addColorStop(1, 'rgba(255,150,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const v = ctx.createLinearGradient(0, H * 0.55, 0, H);
      v.addColorStop(0, 'rgba(60,30,10,0)');
      v.addColorStop(1, 'rgba(40,20,8,0.22)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
    });

    // scorch decal left on the street by an explosion
    Art.canvas(this, 'scorch', 128, 56, (ctx, W, H) => {
      const gr = ctx.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2);
      gr.addColorStop(0, 'rgba(18,12,8,0.85)');
      gr.addColorStop(0.45, 'rgba(30,20,12,0.5)');
      gr.addColorStop(1, 'rgba(30,20,12,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W / 2, H / 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(14,10,6,0.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * 10, H / 2 + Math.sin(a) * 5);
        ctx.lineTo(W / 2 + Math.cos(a) * (30 + Math.random() * 22), H / 2 + Math.sin(a) * (12 + Math.random() * 9));
        ctx.stroke();
      }
    });

    // a bird, two strokes
    Art.canvas(this, 'bird', 24, 12, (ctx, W, H) => {
      ctx.strokeStyle = 'rgba(30,22,16,0.9)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(2, 8); ctx.quadraticCurveTo(7, 2, 12, 7);
      ctx.quadraticCurveTo(17, 2, 22, 8); ctx.stroke();
    });

    // small generated bits
    Art.canvas(this, 'shell', 28, 10, (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(255,214,150,0)');
      g.addColorStop(0.45, 'rgba(255,246,222,.95)');
      g.addColorStop(1, 'rgba(255,160,70,.9)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2, W / 2, H / 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    Art.canvas(this, 'orbShot', 22, 22, (ctx, W) => {
      const g = ctx.createRadialGradient(W / 2, W / 2, 1, W / 2, W / 2, W / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,190,120,.95)');
      g.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); ctx.fill();
    });
    if (!this.anims.exists('boom')) {
      this.anims.create({
        key: 'boom',
        frames: this.anims.generateFrameNumbers('explosion', { start: 0, end: 19 }),
        frameRate: 34, repeat: 0
      });
    }

    // the Cairo street: mirrored at 1.5x so it tiles without a seam and stays
    // sharp when the canvas renders above 1280 px
    // the organic layers tile by mirroring; the shop row and the pavement
    // clutter carry Arabic lettering, so they repeat unmirrored instead
    ['far', 'blocks', 'ground', 'foreground', 'overhead'].forEach(k =>
      mirrorTexture(this, 'm_' + k, 'sc_' + k, 1 / 3));
    mirrorTexture(this, 'dunesM', 'bg_dunes', 1.6, { x: 0, y: 150, w: 960, h: 136 }, 16);
    mirrorTexture(this, 'groundM', 'bg_ground', 2);
    mirrorTexture(this, 'midM', 'midBand', 1);
    mirrorTexture(this, 'skylineM', 'skyline', 1);
    mirrorTexture(this, 'fgM', 'fgStrip', 1);
    vignetteTexture(this, 'vignette', GAME_W, GAME_H, 1);
    grainTexture(this, 'grain', 128);
    khayamiyaTile(this, 'khaya');
    featherTexture(this, 'poster', 'ui_title', { pad: 30, radius: 16, blur: 14 });

    this.scene.start('Title');
  }
}
