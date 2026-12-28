/* ==========================================================================
   end of the street — two different screens, not one template twice:
   a cream victory poster for the win, a charred cracked plate for the wreck.
   ========================================================================== */
'use strict';

class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  init(data) { this.d = data || {}; }

  preload() {
    // the run normally has the street in memory already; opening the result
    // screen on its own must not fall back to black
    const PS = window.PLATES && window.PLATES.stages;
    const st = PS && PS.embaba;
    const L = st && st.layers && (st.layers.flat || st.layers[Object.keys(st.layers)[0]]);
    if (L && L.key && L.path && !this.textures.exists(L.key)) this.load.image(L.key, L.path);
  }

  create() {
    setBleed('assets/scenery/title/pan.webp');   // the page either side of the canvas carries the street
    applyRS(this);
    const d = this.d;
    veilIn(this, 400);
    const F = T.f;

    /* ---------------- backdrop: the street, dimmed, not a menu ---------------- */
    // a floor that always covers the frame, so no entry path can leave black
    // under the card: the sky first, then the street laid over it
    if (this.textures.exists('skyWarm')) this.add.image(0, 0, 'skyWarm').setOrigin(0).setDepth(0);
    const city = (window.__lastMission && window.__lastMission.city) || null;
    const P = window.PLATES && window.PLATES.stages &&
      (window.PLATES.stages[(city && city.plate) || 'embaba'] || window.PLATES.stages.embaba);
    if (P && P.layers) {
      // the whole street, cover-scaled to the frame: the plates carry their own
      // tops for the run's camera, and those tops leave the foot of the screen
      // empty, which read as the game having broken
      const L = P.layers.flat || P.layers[Object.keys(P.layers)[0]];
      if (L && this.textures.exists(L.key)) {
        const bed = this.add.image(0, 0, L.key).setOrigin(0).setDepth(1);
        const bs = Math.max(GAME_W / bed.width, GAME_H / bed.height);
        bed.setScale(bs).setPosition((GAME_W - bed.width * bs) / 2, (GAME_H - bed.height * bs) / 2);
      }
    }
    this.add.rectangle(0, 0, GAME_W, GAME_H, d.won ? 0x0d0c08 : 0x120806, d.won ? 0.34 : 0.30)
      .setOrigin(0).setDepth(2);
    this.add.image(0, 0, 'vignette').setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(3);

    /* ---------------- the screen itself ---------------- */
    if (d.missionResult) {
      d.retry = window.__lastMission || null;
      SC.missionResult(this, d);
    } else if (d.won) SC.win(this, d); else SC.lose(this, d);

  }
}
