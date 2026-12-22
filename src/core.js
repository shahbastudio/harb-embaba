/* ==========================================================================
   حرب إمبابة — core: constants, palette, texture helpers, juice
   ========================================================================== */
'use strict';

// the five stages, named after the original 2005 game's stage list
const LEVELS = [
  { id: 'embaba', name: 'ميدان إمبابة', sub: 'قبل المغرب',
    waves: ['كوبري إمبابة', 'شارع ترعة السواحل', 'سوق إمبابة', 'محطة التروللي'] },
  { id: 'warraq', name: 'الوراق', sub: 'على النيل',
    waves: ['كورنيش الوراق', 'مرسى المراكب', 'جزيرة الوراق', 'كوبري الوراق'] },
  { id: 'bashtil', name: 'بشتيل', sub: 'على الترعة',
    waves: ['مزلقان بشتيل', 'ترعة بشتيل', 'حقول بشتيل', 'محطة بشتيل'] },
  { id: 'attaba', name: 'العتبة', sub: 'وسط البلد',
    waves: ['ميدان العتبة', 'شارع الأزهر', 'سوق العتبة', 'محطة الترام'] },
  { id: 'munira', name: 'المنيرة', sub: 'سوق المنيرة',
    waves: ['سوق المنيرة', 'شارع المدرسة', 'حارة المنيرة', 'محطة المنيرة'] }
];

const GAME_W = 1280;
const GAME_H = 720;
const GROUND_Y = 604;          // the kerb line: top of the asphalt strip
const DRIVE_Y = GROUND_Y + 46; // where the tank's tracks meet the asphalt
const ART = 1.7;                 // the 2005 art was drawn for a 640x480 screen
const HORIZON = 300;

const PAL = {
  ink:     0x0e1014,
  deep:    0x161a21,
  night:   0x1d232c,
  teal:    0x1f4a4e,
  tealLit: 0x2f7a78,
  sand:    0xe8c9a0,
  sandDk:  0xb08a5e,
  gold:    0xd6a45a,
  goldHi:  0xf0c878,
  rust:    0xa8442a,
  red:     0xc8392b,
  cream:   0xf4e6cf,
  smoke:   0x9a8d7c
};

const FONT_UI   = 'Almarai';
const FONT_DISP = 'Lalezar';

/* --------------------------------------------------------------------------
   texture helpers — everything is generated once at boot into canvas
   textures, so the shipped asset folder stays exactly the original art
   -------------------------------------------------------------------------- */

// tile seamlessly by mirroring: right edge of copy 2 == left edge of copy 1
function mirrorTexture(scene, key, srcKey, scale, crop, fadeTop) {
  scale = scale || 1;
  if (scene.textures.exists(key)) return key;
  const src = scene.textures.get(srcKey).getSourceImage();
  const sx = crop ? crop.x : 0, sy = crop ? crop.y : 0;
  const sw = crop ? crop.w : src.width, sh = crop ? crop.h : src.height;
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const tex = scene.textures.createCanvas(key, w * 2, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  ctx.save();
  ctx.translate(w * 2, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  ctx.restore();
  if (fadeTop) {
    ctx.globalCompositeOperation = 'destination-in';
    const g = ctx.createLinearGradient(0, 0, 0, fadeTop);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w * 2, fadeTop);
    ctx.globalCompositeOperation = 'source-over';
  }
  tex.refresh();
  return key;
}

// put an image on a canvas with soft (feathered) edges + rounded corners
function featherTexture(scene, key, srcKey, opt) {
  opt = opt || {};
  const pad = opt.pad || 26;
  const radius = opt.radius || 18;
  const blur = opt.blur || 16;
  if (scene.textures.exists(key)) return key;
  const src = scene.textures.get(srcKey).getSourceImage();
  const w = src.width + pad * 2;
  const h = src.height + pad * 2;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.drawImage(src, pad, pad);
  ctx.globalCompositeOperation = 'destination-in';
  if (ctx.filter !== undefined) ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = '#000';
  const r = radius, x = pad * 0.4, y = pad * 0.4, ww = w - pad * 0.8, hh = h - pad * 0.8;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + ww, y, x + ww, y + hh, r);
  ctx.arcTo(x + ww, y + hh, x, y + hh, r);
  ctx.arcTo(x, y + hh, x, y, r);
  ctx.arcTo(x, y, x + ww, y, r);
  ctx.closePath();
  ctx.fill();
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-over';
  tex.refresh();
  return key;
}

function vignetteTexture(scene, key, w, h, strength) {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(w / 2, h * 0.52, h * 0.20, w / 2, h * 0.52, h * 0.92);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.62, `rgba(0,0,0,${0.06 * strength})`);
  g.addColorStop(1, `rgba(0,0,0,${0.82 * strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  tex.refresh();
  return key;
}

function sideScrimTexture(scene, key, w, h, strength) {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, `rgba(8,6,4,${0.52 * strength})`);
  g.addColorStop(0.45, `rgba(8,6,4,${0.34 * strength})`);
  g.addColorStop(0.78, `rgba(8,6,4,${0.12 * strength})`);
  g.addColorStop(1, 'rgba(8,6,4,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  tex.refresh();
  return key;
}

/* a soft round dot for the particle emitters. 'spark' was never created, so every
   emitter (sand on the title, hit sparks and embers in a level) was falling back to
   Phaser's green __MISSING box, which is what those little green squares were. */
function sparkTexture(scene, key, size) {
  if (scene.textures.exists(key)) return key;
  size = size || 32;
  const tex = scene.textures.createCanvas(key, size, size);
  const ctx = tex.getContext();
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.42, 'rgba(255,240,208,0.6)');
  g.addColorStop(1, 'rgba(255,226,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
  return key;
}

function grainTexture(scene, key, size) {
  if (scene.textures.exists(key)) return key;
  size = size || 128;
  const tex = scene.textures.createCanvas(key, size, size);
  const ctx = tex.getContext();
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + Math.random() * 135;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 26;
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  return key;
}

// a khayamiya-style (tentmaker appliqué) strip: the folk pattern of Cairo
// street tents, as a 96x48 tile used for banner borders and panel edges
function khayamiyaTile(scene, key, c1, c2, c3) {
  if (scene.textures.exists(key)) return key;
  const W = 96, H = 48;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  ctx.fillStyle = c1 || '#14161c';
  ctx.fillRect(0, 0, W, H);
  // border bands
  ctx.fillStyle = c3 || '#d6a45a';
  ctx.fillRect(0, 0, W, 3);
  ctx.fillRect(0, H - 3, W, 3);
  // chevrons
  ctx.strokeStyle = c2 || '#c8392b';
  ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.lineTo(x + 12, 18);
    ctx.lineTo(x + 24, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, H - 6);
    ctx.lineTo(x + 12, H - 18);
    ctx.lineTo(x + 24, H - 6);
    ctx.stroke();
  }
  // diamonds in the middle band
  for (let x = 12; x < W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 20); ctx.lineTo(x + 6, 24); ctx.lineTo(x, 28); ctx.lineTo(x - 6, 24);
    ctx.closePath();
    ctx.fillStyle = c3 || '#d6a45a';
    ctx.fill();
  }
  tex.refresh();
  return key;
}

/* A phone's camera never moves. Shake, punch and zoom are all off there: the
   street is rock steady while he fires, and an impact still reads through the
   flash, the particles and the enemy coming apart. This is a switch, not a
   tuning knob - he has reported the shaking three times. */
function camFxOff() {
  try {
    if (typeof RS !== 'undefined' && RS > 0 && RS < 0.95) return true;
    return (typeof isPhoneLike === 'function') && isPhoneLike();
  } catch (e) { return false; }
}

/* --------------------------------------------------------------------------
   juice
   -------------------------------------------------------------------------- */
class Juice {
  constructor(scene) {
    this.scene = scene;
    this.tweenTS = 1;
    this.slowTween = null;
  }

  shake(intensity, duration) {
    if (camFxOff()) return;
    const cam = this.scene.cameras.main;
    cam.shake(duration || 180, intensity || 0.006, false);
  }

  /* the punch is a fraction of the camera's own zoom, never an absolute one.
     A phone renders at RS 0.72, and tweening zoom to a flat 1.004 snapped the
     camera to a different framing on every shot - held fire turned that into a
     continuous shudder across the whole street. */
  punch(zoom, duration) {
    if (camFxOff()) return;
    const cam = this.scene.cameras.main;
    const base = (typeof RS !== 'undefined' && RS > 0) ? RS : 1;
    const k = zoom || 1.012;
    this.scene.tweens.killTweensOf(cam);
    cam.setZoom(base);
    this.scene.tweens.add({
      targets: cam, zoom: base * k, duration: (duration || 90) * 0.35,
      yoyo: true, ease: 'Quad.easeOut',
      onComplete: () => cam.setZoom(base)
    });
  }

  flash(color, alpha, duration) {
    const cam = this.scene.cameras.main;
    cam.flash(duration || 160, (color >> 16) & 255, (color >> 8) & 255, color & 255, false);
  }

  // brief freeze on a heavy impact
  hitStop(ms) {
    if (this._stop) return;
    const s = this.scene;
    this._stop = true;
    const prev = s.physics.world.timeScale;
    s.physics.world.timeScale = 1;
    s.anims.globalTimeScale = 0.05;
    s.time.delayedCall(ms || 55, () => {
      s.anims.globalTimeScale = 1;
      s.physics.world.timeScale = prev;
      this._stop = false;
    });
  }

  slowMo(scale, holdMs, rampMs) {
    const s = this.scene;
    if (this.slowTween) { this.slowTween.stop(); this.slowTween = null; }
    s.anims.globalTimeScale = scale;
    s.physics.world.timeScale = 1 / scale;
    s.tweens.timeScale = scale;
    if (this._timer) this._timer.remove(false);
    this._timer = s.time.delayedCall(holdMs || 900, () => {
      const from = { v: scale };
      this.slowTween = s.tweens.add({
        targets: from, v: 1, duration: rampMs || 700, ease: 'Quad.easeIn',
        onUpdate: () => {
          s.anims.globalTimeScale = from.v;
          s.physics.world.timeScale = 1 / from.v;
          s.tweens.timeScale = from.v;
        }
      });
    });
  }

  restoreTime() {
    const s = this.scene;
    if (this._timer) { this._timer.remove(false); this._timer = null; }
    if (this.slowTween) { this.slowTween.stop(); this.slowTween = null; }
    s.anims.globalTimeScale = 1;
    s.physics.world.timeScale = 1;
    s.tweens.timeScale = 1;
  }
}

// render-scale support: the canvas may be smaller than the 1280x720 design
// space (phones, low-end laptops, the capture rig).  Zooming the camera by the
// same factor keeps the exact same framing, only softer.
function applyRS(scene) {
  if (typeof RS === 'undefined' || RS === 1) return;
  const c = scene.cameras.main;
  c.setZoom(RS);
  c.centerOn(GAME_W / 2, GAME_H / 2);
}

/* ---------------------------------------------------------------- fullscreen
   On a phone the way in is landscape, not a button hunt. A tap anywhere in the
   street asks for fullscreen and, where the browser allows it, locks the
   orientation; the control itself is a fixed DOM button so it is always on the
   visible part of the screen, whatever the page is doing.
   ------------------------------------------------------------------------- */
function isPhoneLike() {
  try {
    return (navigator.maxTouchPoints || 0) > 0 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  } catch (e) { return false; }
}

function fsLockLandscape() {
  try {
    const o = screen.orientation;
    if (o && o.lock) { const r = o.lock('landscape'); if (r && r.catch) r.catch(() => {}); }
  } catch (e) {}
}

function fsIsOn() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

function fsRequest(el) {
  const node = el || document.documentElement;
  try {
    const fn = node.requestFullscreen || node.webkitRequestFullscreen;
    if (!fn) return null;
    const r = fn.call(node, { navigationUI: 'hide' });
    return r && r.catch ? r : null;
  } catch (e) { return null; }
}

function fsExit() {
  try {
    const fn = document.exitFullscreen || document.webkitExitFullscreen;
    if (fn) fn.call(document);
  } catch (e) {}
}

function fsToggle() {
  if (fsIsOn()) { fsExit(); return; }
  const r = fsRequest();
  if (r) r.then(fsLockLandscape).catch(() => {});
  else fsLockLandscape();
}

/* the first tap in the street is the gesture the browser wants: ask there, once,
   so he never has to find a control to get a full screen */
function fsArmFirstTap(scene) {
  if (!isPhoneLike() || fsIsOn()) return;
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    fsToggle();
  };
  try {
    scene.input.once('pointerdown', fire);
    // the same gesture on the canvas element, for browsers that only accept a
    // fullscreen request bound to the element that was touched
    scene.game.canvas.addEventListener('pointerdown', function once() {
      scene.game.canvas.removeEventListener('pointerdown', once);
      fire();
    }, { once: true });
  } catch (e) {}
}

/* small utils -------------------------------------------------------------- */
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

/* one numeral system across the whole interface: Arabic-Indic everywhere a
   number is shown, the posters and the menu included */
function arNum(n) {
  const d = '٠١٢٣٤٥٦٧٨٩';
  return String(n).replace(/[0-9]/g, (c) => d[+c]);
}

function fmtScore(n) {
  // no thousands separator: under bidi a ، between Arabic-Indic digits lands on
  // the wrong end of the number (٣،٠٠٠ draws as ٣٠٠٠،), so the digits run bare
  return arNum(String(Math.round(n)));
}

// Phaser text helper that always uses the right Arabic style
function txt(scene, x, y, str, size, color, opt) {
  opt = opt || {};
  const t = scene.add.text(x, y, str, {
    fontFamily: opt.display ? FONT_DISP : FONT_UI,
    fontSize: (size || 24) + 'px',
    color: color || '#f4e6cf',
    fontStyle: opt.bold === false ? 'normal' : (opt.display ? 'normal' : 'bold'),
    align: opt.align || 'right',
    rtl: true,
    padding: { x: 6, y: 4 },
    stroke: opt.stroke || undefined,
    strokeThickness: opt.strokeThickness || 0,
    shadow: opt.shadow ? {
      offsetX: 0, offsetY: opt.shadowY || 3,
      color: opt.shadowColor || 'rgba(0,0,0,.65)', blur: opt.shadowBlur || 8, fill: true
    } : undefined
  });
  t.setOrigin(opt.originX === undefined ? 1 : opt.originX, opt.originY === undefined ? 0.5 : opt.originY);
  if (opt.alpha !== undefined) t.setAlpha(opt.alpha);
  if (opt.depth !== undefined) t.setDepth(opt.depth);
  return t;
}

/* a fade we own: camera fades can stall in some renderers and leave a dark sheet */
function veilIn(scene, ms, depth) {
  const r = scene.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 1).setOrigin(0)
    .setDepth(depth === undefined ? 999 : depth);
  scene.tweens.add({ targets: r, alpha: 0, duration: ms || 420, ease: 'Quad.easeOut',
    onComplete: () => r.destroy() });
  return r;
}
function veilOut(scene, ms, depth) {
  const r = scene.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0).setOrigin(0)
    .setDepth(depth === undefined ? 999 : depth);
  scene.tweens.add({ targets: r, alpha: 1, duration: ms || 320, ease: 'Quad.easeIn' });
  return r;
}
