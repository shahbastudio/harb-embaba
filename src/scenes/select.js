/* ==========================================================================
   Tank select — one row of skins between the menu and the level.
   Same hull as the game, recoloured, so every choice reads at gameplay size.
   The pick is remembered on the device and comes back next time.
   ========================================================================== */
'use strict';

const SKINS = [
  { key: 'default', name: 'الأصلي',  note: 'إمبابة كما هي' },
  { key: 'rose',    name: 'وردي',    note: 'قلب وشرائط' },
  { key: 'sky',     name: 'أزرق',    note: 'خط سرعة' },
  { key: 'kitty',   name: 'كيتي',    note: 'ودان وشارب' },
  { key: 'web',     name: 'العنكبوت', note: 'خيوط حمراء' },
  { key: 'gold',    name: 'ذهبي',    note: 'تاج' },
  { key: 'night',   name: 'ليلي',    note: 'هلال' },
  { key: 'sand',    name: 'صحراوي',  note: 'تمويه رملي' }
];

function currentSkin() {
  try { return localStorage.getItem('embaba.skin') || 'default'; } catch (e) { return 'default'; }
}
function skinTexture(key) { return 'skin_' + (key || 'default'); }

class SelectScene extends Phaser.Scene {
  constructor() { super('Select'); }

  create() {
    applyRS(this);
    const S = T.s, F = T.f;
    this.chosen = currentSkin();
    if (SKINS.every(s => s.key !== this.chosen)) this.chosen = 'default';

    this.add.image(0, 0, 'bg_mainmenu').setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(0);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0d09, 0.74).setOrigin(0).setDepth(1);

    UI.text(this, GAME_W / 2, 46, 'اختار دبابتك', { size: 46, color: T.goldHi, display: true, originX: 0.5, originY: 0.5, depth: 6 })
      .setShadow(0, 3, 'rgba(0,0,0,.8)', 8, false, true);
    UI.text(this, GAME_W / 2, 88, 'الدبابة اللي تختارها تفضل معاك في كل مرة', { size: F.label, color: T.textMute, originX: 0.5, originY: 0.5, depth: 6 });

    const cols = 4, cw = 268, ch = 176, gapX = 18, gapY = 18;
    const gw = cols * cw + (cols - 1) * gapX;
    const x0 = (GAME_W - gw) / 2 + cw / 2;
    const y0 = 200;
    this.cards = [];
    SKINS.forEach((sk, i) => {
      const cx = x0 + (i % cols) * (cw + gapX);
      const cy = y0 + Math.floor(i / cols) * (ch + gapY);
      const card = this.add.container(cx, cy).setDepth(5);
      const g = this.add.graphics();
      const draw = (hot) => {
        g.clear();
        g.fillStyle(0x151a13, hot ? 0.98 : 0.86);
        g.fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 8);
        g.lineStyle(2, this.chosen === sk.key ? 0xf0c878 : 0x4a523c, this.chosen === sk.key ? 1 : 0.8);
        g.strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, 8);
      };
      card.add(g);
      const tex = skinTexture(sk.key);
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
    this.time.delayedCall(340, () => this.scene.start('Game'));
  }

  back() {
    if (this._going) return;
    this._going = true;
    veilOut(this, 260);
    this.time.delayedCall(300, () => this.scene.start('Title'));
  }
}
