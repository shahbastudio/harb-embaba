/* ==========================================================================
   حرب إمبابة — art: the Cairo street scenery is drawn procedurally
   (crisp at any size, no extra downloads) in the same dusk palette as the
   2005 painted backgrounds, so it reads as the same street, further back.
   ========================================================================== */
'use strict';

const Art = {

  canvas(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return key;
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    draw(ctx, w, h);
    tex.refresh();
    return key;
  },

  /* a flat one-colour copy of a sprite, for burnt-out wrecks (renderer-safe:
     tintFill is WebGL-only, canvas would show the wreck in full colour) */
  silhouette(scene, key, srcKey, color) {
    if (scene.textures.exists(key)) return key;
    const src = scene.textures.get(srcKey).getSourceImage();
    if (!src || !src.width) return srcKey;
    const tex = scene.textures.createCanvas(key, src.width, src.height);
    const ctx = tex.getContext();
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#' + ('000000' + color.toString(16)).slice(-6);
    ctx.fillRect(0, 0, src.width, src.height);
    ctx.globalCompositeOperation = 'source-over';
    tex.refresh();
    return key;
  },

  /* ---- distant Imbaba skyline: blocks, minarets, tanks, dishes, laundry -- */
  skyline(scene) {
    return this.canvas(scene, 'skyline', 1600, 210, (ctx, W, H) => {
      const SIL = '#1a1f28';
      const RIM = 'rgba(198,140,74,.55)';
      const WIN = (a) => `rgba(255,178,92,${a})`;

      // soft haze so the far city melts into the sky
      const hz = ctx.createLinearGradient(0, H * 0.1, 0, H);
      hz.addColorStop(0, 'rgba(214,164,90,0)');
      hz.addColorStop(1, 'rgba(232,201,160,.16)');
      ctx.fillStyle = hz;
      ctx.fillRect(0, 0, W, H);

      const block = (x, w, h) => {
        const y = H - h;
        ctx.fillStyle = SIL;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = RIM;
        ctx.fillRect(x, y, w, 1.5);
        // windows
        const cols = Math.max(2, Math.floor(w / 13));
        const rows = Math.max(2, Math.floor(h / 16));
        const pad = (w - cols * 13) / 2;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (Math.random() < 0.45) {
              ctx.fillStyle = WIN(0.18 + Math.random() * 0.45);
              ctx.fillRect(x + pad + c * 13 + 3, y + 8 + r * 16, 5, 6);
            }
          }
        }
        // rooftop clutter
        const kind = Math.random();
        if (kind < 0.34) { // water tank
          ctx.fillStyle = SIL;
          ctx.fillRect(x + w * 0.2, y - 13, 13, 11);
          ctx.fillRect(x + w * 0.2 + 1, y - 2, 2, 3);
          ctx.fillRect(x + w * 0.2 + 10, y - 2, 2, 3);
          ctx.fillStyle = RIM;
          ctx.fillRect(x + w * 0.2, y - 13, 13, 1.2);
        } else if (kind < 0.62) { // satellite dish
          const cx = x + w * 0.62, cy = y - 9;
          ctx.strokeStyle = 'rgba(180,150,110,.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, cy); ctx.stroke();
          ctx.fillStyle = SIL;
          ctx.beginPath(); ctx.ellipse(cx, cy, 9, 6, -0.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = RIM; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(cx, cy, 9, 6, -0.5, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
        } else if (kind < 0.8) { // antenna
          ctx.strokeStyle = 'rgba(40,46,56,.9)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x + w * 0.4, y); ctx.lineTo(x + w * 0.4, y - 20); ctx.stroke();
          for (let i = 0; i < 3; i++) {
            const yy = y - 6 - i * 6;
            ctx.beginPath(); ctx.moveTo(x + w * 0.4 - 6, yy); ctx.lineTo(x + w * 0.4 + 6, yy); ctx.stroke();
          }
        }
        return { x, y, w, h };
      };

      let x = 0;
      const blocks = [];
      while (x < W) {
        const w = 46 + Math.random() * 78;
        const h = 52 + Math.random() * 118;
        blocks.push(block(x, w, h));
        x += w + 2 + Math.random() * 10;
      }

      // laundry lines strung between two rooftops
      const laundry = (ax, ay, bx, by) => {
        ctx.strokeStyle = 'rgba(24,28,36,.85)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 7, bx, by); ctx.stroke();
        const n = 4 + Math.floor(Math.random() * 4);
        for (let i = 1; i < n; i++) {
          const t = i / n;
          const px = lerp(ax, bx, t);
          const py = lerp(ay, by, t) + Math.sin(t * Math.PI) * 7;
          const hh = 9 + Math.random() * 11;
          ctx.fillStyle = pick(['rgba(226,206,178,.42)', 'rgba(196,86,66,.42)', 'rgba(90,140,140,.4)', 'rgba(232,178,92,.35)']);
          ctx.fillRect(px - 4, py, 9, hh);
        }
      };
      for (let i = 0; i < 4; i++) {
        const a = blocks[2 + i * 3] || blocks[2];
        const b = blocks[3 + i * 3] || blocks[3];
        if (a && b) laundry(a.x + a.w - 6, a.y - 4, b.x + 6, b.y - 6);
      }

      // minarets — the unmistakable Cairo silhouette
      const minaret = (mx, mh) => {
        const base = H;
        ctx.fillStyle = SIL;
        ctx.fillRect(mx - 7, base - mh, 14, mh);
        ctx.fillRect(mx - 13, base - mh * 0.62, 26, 6);      // balcony
        ctx.fillRect(mx - 9, base - mh * 0.62 - 10, 18, 10);
        ctx.fillRect(mx - 11, base - mh * 0.62 - 14, 22, 4);
        // dome + spire
        ctx.beginPath();
        ctx.ellipse(mx, base - mh - 2, 9, 10, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(mx - 1.5, base - mh - 26, 3, 12);
        ctx.beginPath(); ctx.arc(mx, base - mh - 27, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = RIM;
        ctx.fillRect(mx - 7, base - mh, 1.4, mh);
        // the small green light at the top
        ctx.fillStyle = 'rgba(120,255,190,.75)';
        ctx.beginPath(); ctx.arc(mx, base - mh - 22, 1.8, 0, Math.PI * 2); ctx.fill();
      };
      minaret(210, 128);
      minaret(1010, 150);
      minaret(1395, 112);

      // a couple of date palms poking above the roofline
      const palm = (px) => {
        ctx.strokeStyle = SIL; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px, H); ctx.quadraticCurveTo(px + 4, H - 26, px + 1, H - 44); ctx.stroke();
        ctx.strokeStyle = 'rgba(26,31,40,.95)'; ctx.lineWidth = 2;
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.34;
          ctx.beginPath();
          ctx.moveTo(px + 1, H - 44);
          ctx.quadraticCurveTo(px + 1 + Math.cos(a) * 12, H - 44 + Math.sin(a) * 8,
            px + 1 + Math.cos(a) * 20, H - 44 + Math.sin(a) * 13 + 7);
          ctx.stroke();
        }
      };
      palm(560); palm(1240);
    });
  },

  /* ---- a baladi ahwa (street café) ------------------------------------- */
  ahwa(scene) {
    return this.canvas(scene, 'propAhwa', 300, 170, (ctx, W, H) => {
      const SIL = '#1b202a';
      const GOLD = '#c99a53';
      // ground shadow
      ctx.fillStyle = 'rgba(60,40,24,.22)';
      ctx.beginPath(); ctx.ellipse(W / 2, H - 4, 130, 9, 0, 0, Math.PI * 2); ctx.fill();
      // awning
      ctx.fillStyle = SIL;
      ctx.beginPath();
      ctx.moveTo(20, 46); ctx.lineTo(W - 20, 46);
      ctx.lineTo(W - 34, 66); ctx.lineTo(34, 66); ctx.closePath(); ctx.fill();
      // striped valance
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? '#8d3324' : '#d9c9a8';
        ctx.beginPath();
        const x0 = 34 + i * ((W - 68) / 8);
        const w = (W - 68) / 8;
        ctx.moveTo(x0, 66); ctx.lineTo(x0 + w, 66);
        ctx.lineTo(x0 + w / 2, 78); ctx.closePath(); ctx.fill();
      }
      // posts
      ctx.fillStyle = SIL;
      ctx.fillRect(28, 46, 5, H - 52);
      ctx.fillRect(W - 33, 46, 5, H - 52);
      // signboard
      ctx.fillStyle = '#12312e';
      ctx.fillRect(W / 2 - 62, 8, 124, 34);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 62, 8, 124, 34);
      ctx.fillStyle = '#f2e2c4';
      ctx.font = '700 22px Cairo, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('قهوة النصر', W / 2, 26);
      // tables + chairs + shisha
      const table = (tx, ty) => {
        ctx.fillStyle = SIL;
        ctx.fillRect(tx - 20, ty, 40, 4);
        ctx.fillRect(tx - 2, ty + 4, 4, 16);
        ctx.fillRect(tx - 12, ty + 19, 24, 3);
        ctx.fillRect(tx - 24, ty - 12, 8, 3);  // chair
        ctx.fillRect(tx - 22, ty - 12, 3, 14);
        ctx.fillRect(tx + 16, ty - 12, 8, 3);
        ctx.fillRect(tx + 19, ty - 12, 3, 14);
        ctx.fillStyle = 'rgba(232,178,92,.75)';
        ctx.fillRect(tx - 5, ty - 6, 5, 5);    // tea glass
      };
      table(80, 128); table(150, 136); table(226, 124);
      // shisha
      ctx.fillStyle = SIL;
      ctx.beginPath(); ctx.ellipse(266, 146, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(264, 120, 3, 26);
      ctx.beginPath(); ctx.arc(266, 118, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,36,46,.9)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(268, 122); ctx.quadraticCurveTo(284, 132, 276, 146); ctx.stroke();
      // warm glow from under the awning
      const g = ctx.createLinearGradient(0, 66, 0, H);
      g.addColorStop(0, 'rgba(255,180,92,.20)');
      g.addColorStop(1, 'rgba(255,180,92,0)');
      ctx.fillStyle = g;
      ctx.fillRect(34, 66, W - 68, H - 66);
    });
  },

  /* ---- Egyptian street sign ------------------------------------------- */
  streetSign(scene) {
    return this.canvas(scene, 'propSign', 230, 150, (ctx, W, H) => {
      ctx.fillStyle = '#1a1f28';
      ctx.fillRect(W / 2 - 3, 40, 6, H - 40);
      ctx.fillStyle = 'rgba(60,40,24,.2)';
      ctx.beginPath(); ctx.ellipse(W / 2, H - 4, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
      // plate
      const pw = 208, ph = 52, px = (W - pw) / 2, py = 14;
      ctx.fillStyle = '#0d3b33';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = '#e9e3d2'; ctx.lineWidth = 3;
      ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
      ctx.fillStyle = '#f6f2e6';
      ctx.font = '700 27px Cairo, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('شارع إمبابة', W / 2, py + ph / 2 + 1);
      // little bolts
      ctx.fillStyle = '#8b8f96';
      [[px + 10, py + 10], [px + pw - 10, py + 10], [px + 10, py + ph - 10], [px + pw - 10, py + ph - 10]]
        .forEach(([bx, by]) => { ctx.beginPath(); ctx.arc(bx, by, 2, 0, Math.PI * 2); ctx.fill(); });
    });
  },

  /* ---- tuk-tuk -------------------------------------------------------- */
  tuktuk(scene) {
    return this.canvas(scene, 'propTuktuk', 140, 96, (ctx, W, H) => {
      const SIL = '#1b202a';
      ctx.fillStyle = 'rgba(60,40,24,.2)';
      ctx.beginPath(); ctx.ellipse(W / 2, H - 5, 56, 7, 0, 0, Math.PI * 2); ctx.fill();
      // body
      ctx.fillStyle = SIL;
      ctx.beginPath();
      ctx.moveTo(14, H - 12);
      ctx.lineTo(16, 52);
      ctx.quadraticCurveTo(20, 24, 52, 22);
      ctx.lineTo(96, 22);
      ctx.quadraticCurveTo(120, 24, 122, 50);
      ctx.lineTo(124, H - 12);
      ctx.closePath(); ctx.fill();
      // canopy stripe (the paintwork every tuk-tuk in Cairo has)
      ctx.fillStyle = '#a83b28';
      ctx.fillRect(22, 44, 100, 9);
      ctx.fillStyle = '#d6a45a';
      ctx.fillRect(22, 54, 100, 3);
      // windscreen + window
      ctx.fillStyle = 'rgba(180,220,225,.30)';
      ctx.fillRect(30, 30, 78, 12);
      // wheels
      ctx.fillStyle = '#12161c';
      [[38, H - 14, 12], [104, H - 14, 12]].forEach(([cx, cy, r]) => {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = 'rgba(190,160,110,.5)'; ctx.lineWidth = 1.4;
      [[38, H - 14, 12], [104, H - 14, 12]].forEach(([cx, cy, r]) => {
        ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, Math.PI * 2); ctx.stroke();
      });
      // headlight glow
      const g = ctx.createRadialGradient(126, 58, 1, 126, 58, 16);
      g.addColorStop(0, 'rgba(255,214,140,.75)');
      g.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(126, 58, 16, 0, Math.PI * 2); ctx.fill();
    });
  },

  /* ---- foreground lamp post with a hanging sign ----------------------- */
  lampPost(scene) {
    return this.canvas(scene, 'propLamp', 160, 330, (ctx, W, H) => {
      const SIL = '#101318';
      ctx.fillStyle = SIL;
      ctx.fillRect(30, 40, 7, H - 40);
      // arm
      ctx.strokeStyle = SIL; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(33, 46); ctx.quadraticCurveTo(70, 20, 104, 34); ctx.stroke();
      // lamp head + glow
      ctx.fillStyle = SIL;
      ctx.beginPath(); ctx.ellipse(108, 40, 16, 8, 0.2, 0, Math.PI * 2); ctx.fill();
      const g = ctx.createRadialGradient(108, 50, 2, 108, 50, 78);
      g.addColorStop(0, 'rgba(255,196,120,.55)');
      g.addColorStop(0.35, 'rgba(255,180,100,.18)');
      g.addColorStop(1, 'rgba(255,180,100,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(108, 50, 78, 0, Math.PI * 2); ctx.fill();
      // hanging shop sign
      ctx.fillStyle = '#102e2b';
      ctx.fillRect(18, 96, 122, 44);
      ctx.strokeStyle = '#c99a53'; ctx.lineWidth = 2;
      ctx.strokeRect(18, 96, 122, 44);
      ctx.fillStyle = '#f2e2c4';
      ctx.font = '700 24px Cairo, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('كشري التحرير', 79, 119);
      ctx.strokeStyle = SIL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(50, 88); ctx.lineTo(50, 96); ctx.moveTo(108, 88); ctx.lineTo(108, 96); ctx.stroke();
    });
  },

  /* ---- near foreground sand lip --------------------------------------- */
  fgStrip(scene) {
    return this.canvas(scene, 'fgStrip', 1600, 120, (ctx, W, H) => {
      ctx.fillStyle = '#1a1512';
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, 46);
      let x = 0;
      while (x < W) {
        const nx = x + 60 + Math.random() * 90;
        const ny = 40 + Math.random() * 34;
        ctx.quadraticCurveTo((x + nx) / 2, ny - 22, nx, ny);
        x = nx;
      }
      ctx.lineTo(W, H);
      ctx.closePath(); ctx.fill();
      // a few tufts
      ctx.strokeStyle = 'rgba(28,22,18,.95)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 40; i++) {
        const px = Math.random() * W, py = 44 + Math.random() * 60;
        ctx.beginPath(); ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + rand(-6, 6), py - 10, px + rand(-10, 10), py - 16);
        ctx.stroke();
      }
    });
  },

  /* ---- composite band of the painted mid-ground props ------------------ */
  midBand(scene) {
    const W = 1900, H = 190;
    return this.canvas(scene, 'midBand', W, H, (ctx) => {
      const put = (key, x, y, scale) => {
        const img = scene.textures.get(key).getSourceImage();
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, x, y - h, w, h);
      };
      put('bg_pyramid', 120, H, 0.62);
      put('bg_tents', 300, H - 4, 0.55);
      put('bg_oasis', 470, H, 0.34);
      put('propAhwa', 860, H, 0.42);
      put('bg_pyramid', 1120, H, 0.5);
      put('propSign', 1240, H, 0.48);
      put('bg_tents', 1470, H - 2, 0.5);
      put('propTuktuk', 1690, H, 0.44);
      put('bg_pyramid', 1820, H, 0.4);
    });
  }
};
