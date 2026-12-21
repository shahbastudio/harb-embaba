/* ==========================================================================
   end of the street — two different screens, not one template twice:
   a cream victory poster for the win, a charred cracked plate for the wreck.
   ========================================================================== */
'use strict';

class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  init(data) { this.d = data || {}; }

  create() {
    applyRS(this);
    const d = this.d;
    veilIn(this, 400);
    const F = T.f;

    /* ---------------- backdrop: the street, dimmed, not a menu ---------------- */
    const P = window.PLATES && window.PLATES.stages && window.PLATES.stages.embaba;
    if (P) {
      const sc = P.scale || 2;
      Object.keys(P.layers).forEach(k => {
        const L = P.layers[k];
        if (!this.textures.exists(L.key)) return;
        const t = this.add.tileSprite(0, L.top, GAME_W, L.height, L.key).setOrigin(0).setDepth(1);
        t.tileScaleX = 1 / sc; t.tileScaleY = 1 / sc;
      });
      this.add.rectangle(0, 0, GAME_W, GAME_H, d.won ? 0x0d0c08 : 0x120806, d.won ? 0.34 : 0.30)
        .setOrigin(0).setDepth(2);
    } else {
      this.add.image(0, 0, 'skyWarm').setOrigin(0).setDepth(0);
      this.add.rectangle(0, 0, GAME_W, GAME_H, 0x080a0e, 0.16).setOrigin(0).setDepth(2);
    }
    this.add.image(0, 0, 'vignette').setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(3);

    /* ---------------- the screen itself ---------------- */
    if (d.won) SC.win(this, d); else SC.lose(this, d);

    /* ---------------- footer ---------------- */
    UI.text(this, GAME_W - T.s.xl, GAME_H - 30,
      'الأصل: حرب إمبابة ٢٠٠٥ — أحمد علي ستوديو · أرشيف: archive.org/details/7arp-embaba',
      { size: F.caption, color: T.textMute, originX: 1, depth: 9 });
  }
}
