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
  { key: 'spider',  name: 'سبايدرمان',  note: 'أحمر وأزرق' },
  { key: 'tuktuk',  name: 'توك توك',    note: 'ابن الشارع' }
];

function currentSkin() {
  try { return localStorage.getItem('embaba.skin') || 'default'; } catch (e) { return 'default'; }
}
function skinTexture(key) { return 'skin_' + (key || 'default'); }

class SelectScene extends Phaser.Scene {
  constructor() { super('Select'); }

  preload() {
    // the 2005 hull is the first card's art. It arrives with the street assets,
    // so load it here too: an empty card next to three tanks reads as broken.
    if (!this.textures.exists('art_tank_hull')) {
      this.load.image('art_tank_hull', 'assets/vehicles/tank_hull.webp');
    }
    SKINS.forEach((sk) => {
      if (sk.key === 'default') return;
      if (!this.textures.exists('skin_' + sk.key)) this.load.image('skin_' + sk.key, 'assets/skins/' + sk.key + '.webp');
    });
  }

  init(data) {
    this.level = (data && data.level) || 0;
    this.coop = !!(data && data.coop);
  }

  create() {
    setBleed('assets/scenery/title/pan.webp');   // the page either side of the canvas carries the street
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

    const cols = 5, cw = 236, ch = 176, gapX = 16, gapY = 18;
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
        const chosen = this.chosen === sk.key;
        // a card that can be pressed has to look like it. The old face was a
        // near-black panel with a grey edge, which read as switched off; now the
        // face is solid, the edge is the game's sand, the top edge is lit, and
        // the chosen card carries a gold frame and a tag instead of a hairline.
        g.fillStyle(0x000000, 0.45).fillRoundedRect(-cw / 2 + 5, -ch / 2 + 6, cw, ch, 10);
        g.fillStyle(chosen ? 0x333a26 : hot ? 0x2c3323 : 0x242b1d, 1)
          .fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 10);
        g.lineStyle(chosen ? 3 : 2, chosen ? 0xf3d18a : hot ? 0xe6c684 : 0x8d7444, chosen || hot ? 1 : 0.85)
          .strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, 10);
        g.fillStyle(0xffffff, chosen ? 0.16 : 0.09).fillRoundedRect(-cw / 2 + 4, -ch / 2 + 4, cw - 8, 3, 2);
        if (chosen) g.fillStyle(0xf3d18a, 1).fillRoundedRect(-cw / 2 + 12, -ch / 2 + 12, 84, 26, 4);
      };
      card.add(g);
      // the 2005 tank is not a skin: it is the archive's own hull art
      const tex = sk.key === 'default' ? 'art_tank_hull' : skinTexture(sk.key);
      if (this.textures.exists(tex)) {
        const img = this.add.image(0, -22, tex).setOrigin(0.5);
        img.setScale(Math.min((cw - 26) / img.width, 104 / img.height));
        card.add(img);
      }
      card.add(UI.text(this, 0, 46, sk.name, { size: 24, color: '#f6e3b8', display: true, originX: 0.5, originY: 0.5 }));
      card.add(UI.text(this, 0, 70, sk.note, { size: 13, color: '#cbbfa6', originX: 0.5, originY: 0.5 }));
      // the tag on the chosen card, in the game's own gold plate
      const tag = UI.text(this, -cw / 2 + 54, -ch / 2 + 25, 'مختارة', { size: 15, color: '#2a2008', display: true, originX: 0.5, originY: 0.5 });
      tag.setVisible(this.chosen === sk.key);
      card.add(tag);
      const z = this.add.zone(cx, cy, cw, ch).setInteractive({ useHandCursor: true }).setDepth(7);
      z.on('pointerover', () => draw(true));
      z.on('pointerout', () => draw(false));
      z.on('pointerdown', () => {
        this.chosen = sk.key;
        try { localStorage.setItem('embaba.skin', sk.key); } catch (e) {}
        // in a room the pick has to travel: the friend's screen draws this vehicle,
        // so the choice goes out on the hello channel the room already uses
        try {
          if (window.COOP && COOP.room && COOP.send.hi) {
            COOP.send.hi({ name: 'لاعب', skin: sk.key });
          }
        } catch (e) {}
        this.sound.play('sfx_buttondown', { volume: 0.3 });
        this.cards.forEach(c => { c.draw(false); if (c.tag) c.tag.setVisible(c.key === this.chosen); });
      });
      card.draw = draw;
      card.tag = tag;
      card.key = sk.key;
      draw(false);
      this.cards.push(card);
    });

    SC.btn(this, { x: GAME_W / 2 + 130, y: GAME_H - 74, w: 300, h: 62, label: 'ابدأ الحرب', primary: true,
      onClick: () => this.go() });
    // what the button will start with, so nobody thinks they must choose first
    const curName = (SKINS.find(s => s.key === this.chosen) || SKINS[0]).name;
    const sub = this.add.text(GAME_W / 2 + 130, GAME_H - 116, 'بدبابة ' + curName + ' — تقدر تبدأ على طول',
      { fontFamily: FONT_UI, fontSize: '15px', color: '#cbb894', rtl: true }).setOrigin(0.5, 0.5).setDepth(6);
    sub.setAlpha(0.9);
    // and a skip that leaves the cards alone entirely
    SC.btn(this, { x: 132, y: 44, w: 168, h: 46, label: 'تخطي', fill: 0x2a3324, line: 0x8d7444,
      onClick: () => this.go() });
    // the way back is a real button too, not a dark plate that reads disabled
    SC.btn(this, { x: GAME_W / 2 - 190, y: GAME_H - 74, w: 220, h: 56, label: 'رجوع',
      fill: 0x4a5433, line: 0xe4cf9f, onClick: () => this.back() });

    this.input.keyboard.on('keydown-ENTER', () => this.go());
    this.input.keyboard.on('keydown-ESC', () => this.back());
  }

  go() {
    if (this._going) return;
    this._going = true;
    this.game.registry.set('skin', this.chosen);
    this.sound.play('sfx_buttondown');
    veilOut(this, 300);
    this.time.delayedCall(340, () => this.scene.start('Game', { level: this.level || 0, coop: this.coop }));
  }

  back() {
    if (this._going) return;
    this._going = true;
    veilOut(this, 260);
    this.time.delayedCall(300, () => this.scene.start('Title'));
  }
}
