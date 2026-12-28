/* ==========================================================================
   boot + loader — manifest driven, so the asset folder is the single
   source of truth for what exists.
   ========================================================================== */
'use strict';

/* the tank skins that ship: his own art, hull + turret each, plus the 2005 hull */
window.SKIN_SET = ['kitty', 'batman', 'spider', 'tuktuk'];
window.SKIN_PIVOT = {                      // turret rotation pivot, in turret pixels
  kitty:  { w: 311, h: 81, px: 25.5, py: 46.7 },
  batman: { w: 313, h: 80, px: 25.7, py: 46.2 },
  spider: { w: 312, h: 79, px: 25.6, py: 45.6 },
  // the tuk-tuk is a vehicle, not a recolour, so it carries its own seat: the
  // cannon turns about the centre of its 830x830 canvas, and that point is
  // pinned to (375.5, 0) on the body - the roof plate - with the hull drawn at
  // its own width. ax/ay are that point in tank-root space, muzzlePx is how far
  // the barrel reaches past the pivot.
  tuktuk: { w: 830, h: 830, px: 415, py: 415,
            hullW: 210, turretScale: 0.20,
            ax: -31.8, ay: -144.5, muzzlePx: 72 }
};

/* every effect key the code plays; the rest of the archive's clips are unused */
const SFX_USED = ['alert', 'bigexplode', 'bombfall', 'bosscopter', 'bosslaser', 'boltcharge',
  'bullethit', 'buttondown', 'buttonup', 'denied', 'diesel', 'enemyfire', 'enemytankgun',
  'laser', 'megalaser', 'missile', 'nukeblast', 'powerup', 'shielddown', 'smallexplode',
  'tankfire', 'upgrade'];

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

/* everything the level needs, queued on whatever scene is on screen. The
   title calls this so the street loads behind the menu instead of in front
   of it. Keys already in the texture cache are skipped, so it is safe to run
   more than once. */
function queueGameAssets(scene, opts) {
  opts = opts || {};
  const m = scene.cache.json.get('manifest');
  const S = m.sheets, U = m.ui, A = m.audio;
  Object.keys(S).forEach(k => {
    const e = S[k];
    if (scene.textures.exists(k)) return;
    if (e.frame_w) scene.load.spritesheet(k, 'assets/' + e.file, { frameWidth: e.frame_w, frameHeight: e.frame_h });
    else scene.load.image(k, 'assets/' + e.file);
  });
  Object.keys(U).forEach(k => {
    if (!scene.textures.exists('ui_' + k)) scene.load.image('ui_' + k, 'assets/' + U[k].file);
  });
  if (window.SPRITEPACK && window.SPRITEPACK.active) {
    const P = window.SPRITEPACK;
    ['hull', 'turret', 'heli'].forEach(k => {
      if (!scene.textures.exists(P[k])) scene.load.image(P[k], 'assets/vehicles/' + P[k] + '.webp');
    });
  }
  if (window.ENEMYPACK && window.ENEMYPACK.active) {
    const E = window.ENEMYPACK;
    // every key the pack declares and the code asks for. missile and tracers
    // were missing from this list, so a boss missile was born on __MISSING and
    // flew down the screen as a green square.
    ['boss', 'shell', 'rocket', 'bomb', 'missile', 'tracers'].concat(E.tanks).forEach(k => {
      const key = E[k] || k;
      if (!scene.textures.exists(key)) scene.load.image(key, 'assets/vehicles/' + key + '.webp');
    });
  }
  ['tank_hull', 'tank_turret', 'heli', 'rotor', 'jet', 'bomber', 'bomb', 'ambulance'].forEach(k => {
    if (!scene.textures.exists('v_' + k)) scene.load.image('v_' + k, 'assets/vehicles/' + k + '.webp');
  });
  ['art_boss:boss_orig', 'art_rotor:rotor'].forEach(pair => {
    const [key, file] = pair.split(':');
    if (!scene.textures.exists(key)) scene.load.image(key, 'assets/vehicles/' + file + '.webp');
  });
  const st = window.PLATES && window.PLATES.stages && window.PLATES.stages.embaba;
  if (st && st.layers) {
    Object.keys(st.layers).forEach(k => {
      const L = st.layers[k];
      if (!scene.textures.exists(L.key)) scene.load.image(L.key, L.path);
    });
  }
  // the street's near plane and its moving cloth, then the tank skins: all of it
  // loads while the menu is already usable, and every reader guards for it
  if (!scene.textures.exists('depth_overhead')) scene.load.image('depth_overhead', 'assets/scenery/depth/overhead.webp');
  if (!scene.textures.exists('depth_flag')) scene.load.spritesheet('depth_flag', 'assets/scenery/depth/flag.webp', { frameWidth: 104, frameHeight: 66 });
  if (!scene.textures.exists('depth_laundry')) scene.load.spritesheet('depth_laundry', 'assets/scenery/depth/laundry.webp', { frameWidth: 210, frameHeight: 92 });
  (window.SKIN_SET || []).forEach(k => {
    if (!scene.textures.exists('skin_' + k)) scene.load.image('skin_' + k, 'assets/skins/' + k + '.webp');
    if (!scene.textures.exists('skin_' + k + '_turret')) scene.load.image('skin_' + k + '_turret', 'assets/skins/' + k + '_turret.webp');
  });
  const MA = (scene.cache.json.get('manifest') || {}).audio || { music: [] };
  (MA.music || []).forEach(k => { if (!scene.cache.audio.exists('mus_' + k)) scene.load.audio('mus_' + k, 'assets/audio/music/' + k + '.ogg'); });
  if (opts.audio !== false) {
    // only the effects the game actually asks for: the folder carries 69 clips
    // from the original archive, 47 of which nothing ever plays
    A.sfx.filter(k => SFX_USED.indexOf(k) >= 0).forEach(k => {
      if (!scene.cache.audio.exists('sfx_' + k)) scene.load.audio('sfx_' + k, 'assets/audio/sfx/' + k + '.ogg');
    });
    A.voice.forEach(k => { if (!scene.cache.audio.exists('v_' + k)) scene.load.audio('v_' + k, 'assets/audio/voice/' + k + '.ogg'); });
  }
}

class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }

  preload() {
    // the loader plate is laid out in the 1280x720 design space, so the camera has
    // to be zoomed by the render scale before it is built: without this a phone at
    // 0.72 was drawing the progress bar and the megabyte counter past the bottom
    // edge of a 518px canvas, and the one honest number on the screen was the one
    // nobody could see.
    applyRS(this);
    const m = this.cache.json.get('manifest');
    const B = m.backgrounds, A = m.audio, U = m.ui;
    // the title needs almost nothing: its own backdrop, the small backgrounds
    // the generated textures are baked from, and the music, so the menu is on
    // screen in a couple of seconds. Everything else loads behind the menu.
    Object.keys(B).forEach(k => this.load.image('bg_' + k, 'assets/' + B[k].file));
    this.load.image('title_pan', 'assets/scenery/title/pan.webp');
    // the street's depth layers and the tank skins are not the menu's business:
    // they load behind it (queueGameAssets), and the street guards for them
    // anyway. 527KB off the first paint for nothing the menu draws.
    // the poster is cut from ui_title during create(), so the ui set comes too
    Object.keys(U).forEach(k => this.load.image('ui_' + k, 'assets/' + U[k].file));
    // the bed is 94KB and the menu is usable without it for a moment: it is
    // queued behind the menu with the rest of the street and fades in when it
    // arrives, which the title's music() already waits for

    this.buildLoaderUI();
    // No deadline. A timer that opens the menu on whatever happened to arrive
    // gave a fast line a black backdrop, a missing poster and half a button
    // panel, and gave a slow line the same holes twelve seconds later. The menu
    // opens when the menu's own files are in, and the bar below counts real
    // bytes, so the wait is honest instead of truncated.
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
      'على الموبايل: إيد شمال بتحرّك، وإيد يمين بتصوّب وتضرب',
      'خد بالك من القنابل اللي بتقع من فوق',
      'الدرع بيخلص، بس الشوارع الجانبية فيها حاجات بتنقذك'
    ];
    this.tip.setText(tips[0]);
    let ti = 0;
    this.time.addEvent(2600, () => {
      ti = (ti + 1) % tips.length;
      this.tweens.add({ targets: this.tip, alpha: 0, duration: 200, yoyo: true, onYoyo: () => this.tip.setText(tips[ti]) });
    }, null, -1);

    // ---- sound: browsers block audio until a gesture, so the FIRST tap
    // anywhere on the page starts the music. No special button to find.
    const hint = this.add.container(cx, 676).setDepth(6);
    const hg = this.add.graphics();
    hg.fillStyle(0x000000, 0.40).fillRect(-210, -18, 420, 36);
    hg.lineStyle(1.4, 0xd6a45a, 0.55).strokeRect(-210, -18, 420, 36);
    hint.add(hg);
    hint.add(UI.text(this, 0, 0, 'دوس في أي حتة عشان تسمع الموسيقى', { size: F.label, color: '#e8d3ad', originX: 0.5, originY: 0.5 }));
    this.tweens.add({ targets: hint, alpha: { from: 0.6, to: 1 }, duration: 1200, yoyo: true, repeat: -1 });

    const startMusic = () => {
      if (this.game.registry.get('music')) return;
      if (!this.cache.audio.exists('mus_street-loop')) return;
      try { if (this.sound.context && this.sound.context.state === 'suspended') this.sound.context.resume(); } catch (e) {}
      const mm = this.sound.add('mus_street-loop', { loop: true, volume: 0 });
      mm.play();
      if (localStorage.getItem('embaba.music') !== '0')
        this.tweens.add({ targets: mm, volume: 0.18, duration: 1600 });
      this.game.registry.set('music', mm);
      if (this.game.registry.get('muted')) mm.setVolume(0);
    };
    this._startMusic = startMusic;
    const unlock = () => {
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
      if (this.cache.audio.exists('mus_street-loop')) startMusic();
      else this.load.once('complete', startMusic);
      if (hint.active) hint.destroy();
    };
    document.addEventListener('pointerdown', unlock);
    document.addEventListener('keydown', unlock);

    // ---- sound switch on the loader itself: same setting as the game's
    const sOn0 = localStorage.getItem('embaba.music') !== '0';
    const icoG = this.add.graphics().setDepth(7);
    const drawIco = (on, hot) => {
      icoG.clear();
      icoG.fillStyle(0x14100a, hot ? 0.95 : 0.72).fillCircle(GAME_W - 46, 46, 22);
      icoG.lineStyle(1.6, 0xd6a45a, on ? 0.85 : 0.32).strokeCircle(GAME_W - 46, 46, 22);
    };
    drawIco(sOn0, false);
    const icoT = UI.text(this, GAME_W - 46, 47, sOn0 ? '♫' : '♪',
      { size: 20, color: sOn0 ? '#e8d3ad' : '#8a7a63', originX: 0.5, originY: 0.5, depth: 8 });
    const icoZ = this.add.zone(GAME_W - 46, 46, 50, 50).setInteractive({ useHandCursor: true }).setDepth(9);
    icoZ.on('pointerover', () => drawIco(localStorage.getItem('embaba.music') !== '0', true));
    icoZ.on('pointerout', () => drawIco(localStorage.getItem('embaba.music') !== '0', false));
    const applyMusic = (on) => {
      localStorage.setItem('embaba.music', on ? '1' : '0');
      if (on) {
        if (this.cache.audio.exists('mus_street-loop')) startMusic();
        else this.load.once('complete', startMusic);
      }
      const m = this.game.registry.get('music');
      if (m) m.setVolume(on ? 0.26 : 0);
      drawIco(on, false);
      icoT.setText(on ? '♫' : '♪');
      icoT.setColor(on ? '#e8d3ad' : '#8a7a63');
    };
    icoZ.on('pointerup', () => applyMusic(localStorage.getItem('embaba.music') === '0'));
    this._applyMusic = applyMusic;

    // what the bar is allowed to mean: bytes on the wire, not a file count and
    // not a timer. Phaser reports bytesLoaded/bytesTotal per file once the
    // response headers are in, so this is the real figure for anything fetched
    // over XHR; the file-count fraction is only the fallback for image-tag loads
    // Phaser keeps finished files out of the queue and moving ones in `inflight`,
    // so a counter that read only `list` summed nothing and fell back to a
    // percentage on every real load: the megabyte figure never once reached the
    // screen. Bytes of finished files are banked here, and the moving ones are
    // added on top, so the number only ever climbs.
    this._doneBytes = 0;
    this.load.on('filecomplete', (key, type, data, file) => {
      if (file && file.bytesTotal > 0) this._doneBytes += file.bytesTotal;
    });
    const grab = (set) => {
      try {
        if (!set) return [];
        if (typeof set.getArray === 'function') return set.getArray();
        return Array.isArray(set) ? set : [];
      } catch (e) { return []; }
    };
    const bytesDone = () => {
      let l = this._doneBytes || 0, t = this._doneBytes || 0;
      try {
        const arr = grab(this.load.list).concat(grab(this.load.inflight));
        for (let i = 0; i < arr.length; i++) {
          const f = arr[i];
          if (f && f.bytesTotal > 0) { t += f.bytesTotal; l += Math.min(f.bytesLoaded || 0, f.bytesTotal); }
        }
      } catch (e) {}
      return t > 0 ? { l, t, frac: Math.min(1, l / t) } : null;
    };
    this.load.on('progress', p => {
      const b = bytesDone();
      if (b) p = b.frac;
      this.bar.clear();
      const fw = Math.max(this.barH, this.barW * p);
      this.bar.fillStyle(T.accent, 1).fillRoundedRect(cx - this.barW / 2, this.barY, fw, this.barH, this.barH / 2);
      this.bar.fillStyle(0xfff0cf, 0.85).fillRoundedRect(cx - this.barW / 2 + 3, this.barY + 3, Math.max(4, fw - 6), 4, 2);
      const pc = Math.round(p * 100);
      const mb = (n) => (n / 1048576).toFixed(1);
      // 0.0 / 0.0 for the first half second reads as a broken counter: until a
      // real byte total is known the percentage carries the line, then the
      // megabyte figure takes over and stays.
      this.pct.setText((b && b.t >= 100000) ? mb(b.l) + ' / ' + mb(b.t) + ' م.ب' : pc + '٪');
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
    if (!this.anims.exists('boom') && this.textures.exists('explosion') &&
        this.textures.get('explosion').frameTotal > 1) {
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
    sparkTexture(this, 'spark', 32);
    khayamiyaTile(this, 'khaya');
    featherTexture(this, 'poster', 'ui_title', { pad: 30, radius: 16, blur: 14 });

    this.scene.start('Title');
  }
}
