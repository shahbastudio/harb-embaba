/* ==========================================================================
   Tank select — one row of skins between the menu and the level.
   Same hull as the game, recoloured, so every choice reads at gameplay size.
   The pick is remembered on the device and comes back next time.
   ========================================================================== */
'use strict';

const SKINS = [
  { key: 'default', name: 'الأصلي ٢٠٠٥', note: 'زي ما هو' },
  { key: 'kitty',   name: 'كيتي',        note: 'وردي وأبيض' },
  { key: 'batman',  name: 'باتمان',      note: 'أسود وذهبي' },
  { key: 'spider',  name: 'سبايدرمان',  note: 'أحمر وأزرق' }
];

function currentSkin() {
  try { return localStorage.getItem('embaba.skin') || 'default'; } catch (e) { return 'default'; }
}
function skinTexture(key) { return 'skin_' + (key || 'default'); }

class SelectScene extends Phaser.Scene {
  constructor() { super('Select'); }

  init(data) { this.level = (data && data.level) || 0; }

  create() {
    applyRS(this);
    this._going = false;          // a scene instance is reused, so never keep the latch
    const S = T.s, F = T.f;
    this.chosen = currentSkin();
    if (SKINS.every(s => s.key !== this.chosen)) this.chosen = 'default';

    // the same street plate the menu uses, panning slowly, so this screen belongs
    // to the same place instead of floating on a flat bed
    const pan = this.add.image(0, 0, 'title_pan').setOrigin(0).setDepth(0);
    pan.setScale(GAME_H / pan.height);
    const room = Math.max(0, pan.displayWidth - GAME_W);
    pan.x = -room * 0.28;
    this.tweens.add({ targets: pan, x: -room * 0.72, duration: 54000, yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut' });
    // enough bed under the cards to read, not a blackout over the street
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0a0d09, 0.56).setOrigin(0).setDepth(1);
    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(9).setDisplaySize(GAME_W, GAME_H);
    if (this.textures.exists('grainFull')) {
      this.add.image(0, 0, 'grainFull').setOrigin(0).setDepth(10).setAlpha(0.12);
    }

    UI.text(this, GAME_W / 2, 46, 'اختار دبابتك',
      { size: 46, color: T.goldHi, display: true, originX: 0.5, originY: 0.5, depth: 6, stroke: '#241503', strokeThickness: 7 })
      .setShadow(0, 3, 'rgba(0,0,0,.85)', 10, false, true);
    UI.text(this, GAME_W / 2, 88, 'الدبابة اللي تختارها تفضل معاك في كل مرة',
      { size: F.label, color: '#e2d4b8', originX: 0.5, originY: 0.5, depth: 6, stroke: '#1b1206', strokeThickness: 4 });

    const cols = 4, cw = 268, ch = 176, gapX = 18, gapY = 18;
    const gw = cols * cw + (cols - 1) * gapX;
    const x0 = (GAME_W - gw) / 2 + cw / 2;
    const y0 = 200;
    // the same khayamiya edge every other screen carries
    this.add.tileSprite(0, 0, GAME_W, 26, 'khaya').setOrigin(0).setDepth(8).setAlpha(0.9);
    this.add.tileSprite(0, GAME_H - 26, GAME_W, 26, 'khaya').setOrigin(0).setDepth(8).setAlpha(0.9);

    this.cards = [];
    SKINS.forEach((sk, i) => {
      const cx = x0 + (i % cols) * (cw + gapX);
      const cy = y0 + Math.floor(i / cols) * (ch + gapY);
      const card = this.add.container(cx, cy).setDepth(5);
      const g = this.add.graphics();
      const draw = (hot) => {
        g.clear();
        g.fillStyle(0x141910, hot ? 0.98 : 0.90);
        g.fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 8);
        g.lineStyle(2, this.chosen === sk.key ? 0xf0c878 : 0x4a523c, this.chosen === sk.key ? 1 : 0.8);
        g.strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, 8);
      };
      card.add(g);
      // the 2005 tank is not a skin: it is the archive's own hull art
      const tex = sk.key === 'default' ? 'art_tank_hull' : skinTexture(sk.key);
      if (this.textures.exists(tex)) {
        const img = this.add.image(0, -22, tex).setOrigin(0.5);
        img.setScale(Math.min((cw - 26) / img.width, 104 / img.height));
        card.add(img);
      }
      card.add(UI.text(this, 0, 46, sk.name, { size: 24, color: '#f2d79c', display: true, originX: 0.5, originY: 0.5 }));
      card.add(UI.text(this, 0, 70, sk.note, { size: 13, color: '#a29684', originX: 0.5, originY: 0.5 }));
      const z = this.add.zone(cx, cy, cw, ch).setInteractive({ useHandCursor: true }).setDepth(7);
      z.on('pointerover', () => draw(true));
      z.on('pointerout', () => draw(false));
      z.on('pointerdown', () => {
        this.chosen = sk.key;
        try { localStorage.setItem('embaba.skin', sk.key); } catch (e) {}
        this.sound.play('sfx_buttondown', { volume: 0.3 });
        this.cards.forEach(c => c.draw(false));
      });
      card.draw = draw;
      draw(false);
      this.cards.push(card);
    });

    SC.btn(this, { x: GAME_W / 2 + 130, y: GAME_H - 74, w: 300, h: 62, label: 'ابدأ الحرب', primary: true,
      onClick: () => this.go() });
    SC.btn(this, { x: GAME_W / 2 - 190, y: GAME_H - 74, w: 220, h: 56, label: 'رجوع',
      fill: 0x39442a, line: 0xd9bb85, onClick: () => this.back() });

    this.input.keyboard.on('keydown-ENTER', () => this.go());
    this.input.keyboard.on('keydown-ESC', () => this.back());
  }

  go() {
    if (this._going) return;
    this._going = true;
    this.game.registry.set('skin', this.chosen);
    this.sound.play('sfx_buttondown');
    veilOut(this, 300);
    this.time.delayedCall(340, () => this.scene.start('Game', { level: this.level || 0 }));
  }

  back() {
    if (this._going) return;
    this._going = true;
    veilOut(this, 260);
    this.time.delayedCall(300, () => this.scene.start('Title'));
  }
}
