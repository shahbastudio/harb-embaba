/* ==========================================================================
   HUD kit — the pieces of the original's steel status bar, drawn here so the
   strip needs no art: chrome plate, riveted separators, black slots, 7-segment
   LED digits, tank silhouettes, the radiation trefoil and the mountain ridge
   of the progress bar.
   ========================================================================== */
'use strict';

const HUD_H = 56;
const LED_GREEN = 0x4dff6a;
const LED_DIM = 0x0c2413;

// classic seven-segment map
const LED_SEGMENTS = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
  '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcfgd',
  'M': 'abcef', 'm': 'abcef', '-': 'g', ' ': ''
};

function ledDigitBox(g, x, y, w, h, ch, color, dim) {
  const t = Math.max(2, Math.round(h * 0.14));
  if (ch === 'M' || ch === 'm') {
    // the letter the mega slot needs: two posts and two diagonals, same weight
    g.fillStyle(color, 1);
    g.fillRect(x, y, t, h);
    g.fillRect(x + w - t, y, t, h);
    g.lineStyle(t, color, 1);
    g.lineBetween(x + t * 0.5, y + t * 0.5, x + w * 0.5, y + h * 0.52);
    g.lineBetween(x + w - t * 0.5, y + t * 0.5, x + w * 0.5, y + h * 0.52);
    return;
  }
  const on = LED_SEGMENTS[ch] === undefined ? '' : LED_SEGMENTS[ch];
  const half = h / 2;
  const S = {
    a: [x + t, y, w - 2 * t, t],
    b: [x + w - t, y + t, t, half - t * 1.2],
    c: [x + w - t, y + half + t * 0.2, t, half - t * 1.2],
    d: [x + t, y + h - t, w - 2 * t, t],
    e: [x, y + half + t * 0.2, t, half - t * 1.2],
    f: [x, y + t, t, half - t * 1.2],
    g: [x + t, y + half - t / 2, w - 2 * t, t]
  };
  ['a', 'b', 'c', 'd', 'e', 'f', 'g'].forEach((k) => {
    const lit = on.indexOf(k) >= 0;
    const r = S[k];
    g.fillStyle(lit ? color : dim, lit ? 1 : 0.5);
    g.fillRect(r[0], r[1], r[2], r[3]);
  });
  if (ch === '1') {
    // a bare bar reads as an exclamation mark: give the one its top-left flag
    g.fillStyle(color, 1);
    g.fillRect(x + t * 0.4, y, Math.max(3, w * 0.5), t);
    g.fillRect(x + t * 0.4, y, t, Math.max(3, h * 0.2));
  }
}

// one LED string: set('001200') redraws it, left aligned like the original
function ledString(scene, x, y, opt) {
  const o = Object.assign({ digitW: 17, digitH: 26, gap: 5, color: LED_GREEN, dim: LED_DIM, depth: 23 }, opt || {});
  const g = scene.add.graphics().setDepth(o.depth);
  let last = null;
  const api = {
    gfx: g,
    set(text) {
      const s = String(text);
      if (s === last) return;
      last = s;
      g.clear();
      let cx = x;
      for (const ch of s) {
        ledDigitBox(g, cx, y, o.digitW, o.digitH, ch, o.color, o.dim);
        cx += o.digitW + o.gap;
      }
    },
    widthFor(n) { return n * (o.digitW + o.gap) - o.gap; }
  };
  api.set('');
  return api;
}

// a tank silhouette, the way the original counts lives
function tankGlyph(g, x, y, w, h, color) {
  g.fillStyle(color, 1);
  g.fillRect(x + w * 0.12, y + h * 0.40, w * 0.76, h * 0.26);   // hull
  g.fillRect(x + w * 0.34, y + h * 0.14, w * 0.30, h * 0.28);   // turret
  g.fillRect(x + w * 0.60, y + h * 0.20, w * 0.34, h * 0.10);   // barrel
  g.fillRect(x + w * 0.06, y + h * 0.72, w * 0.88, h * 0.20);   // track
  g.fillStyle(0x0b0d0a, 1);
  for (let i = 0; i < 4; i++) g.fillCircle(x + w * (0.20 + i * 0.20), y + h * 0.82, h * 0.065);
}

// radiation trefoil = a nuke charge
function trefoil(g, cx, cy, r, color, bg) {
  const back = bg === undefined ? 0x0a0b08 : bg;
  g.fillStyle(back, 1).fillCircle(cx, cy, r * 1.18);
  g.fillStyle(color, 1);
  for (let i = 0; i < 3; i++) {
    const a0 = -Math.PI / 2 + i * (Math.PI * 2 / 3) + 0.34;
    const a1 = a0 + (Math.PI * 2 / 3) - 0.46;
    g.slice(cx, cy, r, a0, a1, false);
    g.fillPath();
  }
  g.fillStyle(back, 1).fillCircle(cx, cy, r * 0.30);
}

// the steel plate the whole strip is cut into
function chromeBar(scene, W, H) {
  const key = 'hud_chrome';
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, W, H);
    const ctx = tex.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#f4f4ef');
    grad.addColorStop(0.09, '#d6d7d1');
    grad.addColorStop(0.28, '#b2b3ad');
    grad.addColorStop(0.50, '#91928c');
    grad.addColorStop(0.72, '#6f706a');
    grad.addColorStop(0.90, '#54554f');
    grad.addColorStop(1, '#45463f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // brushed metal grain
    for (let y = 0; y < H; y += 2) {
      ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, 0.055 - (y / H) * 0.05).toFixed(3) + ')';
      ctx.fillRect(0, y, W, 1);
    }
    // a hot line along the top, a shadow along the bottom
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.fillRect(0, 0, W, 2);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(0, H - 3, W, 3);
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.fillRect(0, H - 8, W, 1);
    tex.refresh();
  }
  return scene.add.image(0, 0, key).setOrigin(0).setDepth(20);
}

// round riveted separator between two slots
function rivet(g, x, cy) {
  g.fillStyle(0x22231f, 0.45).fillCircle(x + 1, cy + 2, 14);
  g.fillStyle(0xdedfd8, 1).fillCircle(x, cy, 12.5);
  g.fillStyle(0x9d9e98, 1).fillCircle(x, cy, 9.5);
  g.fillStyle(0x66675f, 1).fillCircle(x, cy, 6.5);
  g.lineStyle(1.4, 0x2b2c27, 0.85);
  g.lineBetween(x - 5, cy, x + 5, cy);
  g.lineBetween(x, cy - 5, x, cy + 5);
}

// a black rounded slot sunk into the plate
function hudSlot(g, x, y, w, h, rad) {
  const r = rad === undefined ? Math.min(h / 2, 12) : rad;
  g.fillStyle(0x000000, 0.6).fillRoundedRect(x - 1.5, y - 1.5, w + 3, h + 3, r + 1.5);
  g.fillStyle(0x060805, 1).fillRoundedRect(x, y, w, h, r);
  g.lineStyle(1.2, 0x45463e, 0.95).strokeRoundedRect(x, y, w, h, r);
  g.fillStyle(0xffffff, 0.07).fillRoundedRect(x + 4, y + 2.5, w - 8, Math.max(2, h * 0.16), r * 0.7);
}

// a jagged mountain range, the original's stage-progress silhouette
function ridgeProfile(n, seed) {
  let s = (seed || 7) >>> 0;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const out = [];
  let h = 0.34;
  let peakIn = 9 + Math.floor(rnd() * 8);
  for (let i = 0; i < n; i++) {
    // a slow drift so ranges rise and fall, plus small jitter for the teeth
    h += (rnd() - 0.5) * 0.16;
    if (i % 7 === 0) h += (rnd() - 0.5) * 0.22;
    peakIn--;
    if (peakIn <= 0) {                    // every so often a real summit
      h = 0.72 + rnd() * 0.28;
      peakIn = 8 + Math.floor(rnd() * 10);
    }
    h = Math.max(0.10, Math.min(1, h));
    out.push(h);
  }
  return out;
}
