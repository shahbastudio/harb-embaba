/* ==========================================================================
   غرفة اللعب مع صاحبك — one room, two players, no server.
   The host opens a room and gets a code and a link; the friend opens the link
   and lands in the same room. Two is the cap. Both then go into the same
   street, each in their own lane, with one shared mission list.
   ========================================================================== */
'use strict';

class LobbyScene extends Phaser.Scene {
  constructor() { super('Lobby'); }

  init(data) {
    this.d = data || {};
    this._gone = false;      // a scene instance is reused: never keep the latch
  }

  create() {
    setBleed('assets/scenery/title/pan.webp');   // the page either side of the canvas carries the street
    applyRS(this);
    const W = GAME_W, H = GAME_H, S = T.s, F = T.f;
    this.veil = veilIn(this, 320);

    // the street he already knows, so the room belongs to the same game
    const P = window.PLATES && window.PLATES.stages && window.PLATES.stages.embaba;
    if (P && this.textures.exists(P.layers.blocks.key)) {
      const sc = P.scale || 2;
      Object.keys(P.layers).forEach((k) => {
        const L = P.layers[k];
        if (!this.textures.exists(L.key)) return;
        const t = this.add.tileSprite(0, L.top, GAME_W, L.height, L.key).setOrigin(0).setDepth(1);
        t.tileScaleX = 1 / sc; t.tileScaleY = 1 / sc;
      });
    }
    this.add.rectangle(0, 0, W, H, 0x0a0d09, 0.82).setOrigin(0).setDepth(2);
    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(3).setDisplaySize(W, H);
    this.add.tileSprite(0, 0, W, 26, 'khaya').setOrigin(0).setDepth(9).setAlpha(0.9);
    this.add.tileSprite(0, H - 26, W, 26, 'khaya').setOrigin(0).setDepth(9).setAlpha(0.9);

    UI.text(this, W / 2, 62, 'لعب مع صاحبك', {
      size: 54, color: T.goldHi, display: true, originX: 0.5, originY: 0.5, depth: 6,
      stroke: '#241503', strokeThickness: 8
    }).setShadow(0, 3, 'rgba(0,0,0,.85)', 12, false, true);
    UI.text(this, W / 2, 108, 'اتنين بس، شارع واحد، ومهمات واحدة للاتنين', {
      size: F.label, color: '#e2d4b8', originX: 0.5, originY: 0.5, depth: 6, stroke: '#1b1206', strokeThickness: 4
    });

    /* ---- the room plate ---- */
    const px = 96, py = 156, pw = 700, ph = 420;
    const g = this.add.graphics().setDepth(4);
    g.fillStyle(0x000000, 0.5).fillRect(px + 8, py + 10, pw, ph);
    g.fillStyle(0x101a14, 0.97).fillRect(px, py, pw, ph);
    g.lineStyle(2.4, 0x6b5527, 0.95).strokeRect(px, py, pw, ph);
    g.lineStyle(1, 0xd6a45a, 0.35).strokeRect(px + 7, py + 7, pw - 14, ph - 14);

    const code = (this.d.code || coopRoomFromUrl() || '').toUpperCase();
    this.code = code || coopCode();
    // a link is a guest seat; the menu opens the room
    this.host = this.d.host === true ? true : (this.d.host === false ? false : !code);

    UI.text(this, px + pw - 26, py + 22, 'كود الغرفة', { size: 17, color: '#cdbb9b', originX: 1, originY: 0, depth: 6 });
    this.codeText = UI.text(this, px + pw - 26, py + 48, this.code, {
      size: 62, color: '#f6e6bd', display: true, originX: 1, originY: 0, depth: 6
    }).setShadow(0, 3, 'rgba(0,0,0,.9)', 10, false, true);

    // The link sits under the two seats, left-aligned, in the band that used to be
    // empty. Right-aligned on the code line it ran leftwards straight across the
    // صاحبك seat, which is what the phone still showed.
    const linkMax = 360;
    UI.text(this, px + 26, py + 264, 'ابعت اللينك ده لصاحبك', { size: 16, color: '#cdbb9b', originX: 0, originY: 0, depth: 6 });
    // the link gets its own plate: the join control used to sit on this line and
    // covered it, and a bare green line over a busy street plate was hard to read
    const linkPlate = this.add.graphics().setDepth(5);
    linkPlate.fillStyle(0x0b110d, 0.92).fillRect(px + 18, py + 288, linkMax + 22, 28);
    linkPlate.lineStyle(1, 0x4a5433, 0.9).strokeRect(px + 18, py + 288, linkMax + 22, 28);
    this.linkText = UI.text(this, px + 26, py + 296, coopLink(this.code), {
      size: 15, color: '#9fd3b8', originX: 0, originY: 0, depth: 6
    });
    if (this.linkText.width > linkMax) this.linkText.setScale(linkMax / this.linkText.width);

    this.status = UI.text(this, px + 26, py + 48, 'بندور على صاحبك…', {
      size: 20, color: '#e8c98a', originX: 0, originY: 0, depth: 6
    });
    this.peerLine = UI.text(this, px + 26, py + 84, '', {
      size: 16, color: '#a8dca2', originX: 0, originY: 0, depth: 6
    });

    // the two seats
    this.seats = [0, 1].map((i) => {
      const cx = px + 26 + i * 210, cy = py + 150;
      const sg = this.add.graphics().setDepth(5);
      sg.fillStyle(0x0b110d, 0.95).fillRect(cx, cy, 190, 104);
      sg.lineStyle(1.6, 0x4a5433, 1).strokeRect(cx, cy, 190, 104);
      const t = UI.text(this, cx + 95, cy + 40, i === 0 ? 'انت' : 'صاحبك', {
        size: 22, color: '#f2d79c', display: true, originX: 0.5, originY: 0.5, depth: 6
      });
      const s2 = UI.text(this, cx + 95, cy + 72, i === 0 ? 'جاهز' : 'مستني…', {
        size: 14, color: '#9a927e', originX: 0.5, originY: 0.5, depth: 6
      });
      return { g: sg, cx, cy, t, s: s2 };
    });

    /* ---- buttons ---- */
    // SC.btn returns a container at the default depth, which put every button in
    // this room *under* the card's own graphics: invisible, but still clickable.
    this.copyBtn = SC.btn(this, { x: px + 130, y: py + ph - 52, w: 200, h: 52, label: 'انسخ اللينك',
      fill: 0x4a5433, line: 0xe4cf9f, onClick: () => this.copyLink() }).setDepth(7);
    this.startBtn = SC.btn(this, { x: px + pw - 160, y: py + ph - 52, w: 260, h: 58, label: 'ابدأ الحرب',
      primary: true, onClick: () => this.start() }).setDepth(7);
    this.startBtn.setAlpha(0.5);
    // two ways in: a free street, or the mission map together
    this.missionsBtn = SC.btn(this, { x: px + pw - 160, y: py + ph - 116, w: 260, h: 48, label: 'المهمات مع بعض',
      fill: 0x39442a, line: 0xd9bb85, onClick: () => this.toMissions() }).setDepth(7);
    this.missionsBtn.setAlpha(0.5);
    SC.btn(this, { x: 130, y: H - 60, w: 200, h: 52, label: 'رجوع', fill: 0x4a5433, line: 0xe4cf9f,
      onClick: () => this.back() }).setDepth(7);

    // the chat panel docks bottom-right in the room, so the hint moves left to stay
    // readable and clear of both the panel and رجوع
    UI.text(this, 40, H - 110, 'اللعب مع صاحبك الاتصال فيه مباشر بينك وبينه، عشان كده بتبعتله كود أو لينك',
      { size: 14, color: '#9a927e', originX: 0, originY: 0.5, depth: 6 }).setAlpha(0.9);

    // fullscreen from the room too, same control as the street
    if (!(typeof isPhoneLike === 'function' && isPhoneLike())) SC.fullscreenBtn(this, W - 44, 44);

    // join by code: the same five characters the room shows, typed by hand
    // the join control sits on the bottom row, between انسخ اللينك and ابدأ الحرب:
    // where it was, it covered the link it is supposed to help with
    const joinBtn = SC.btn(this, { x: px + 320, y: py + ph - 52, w: 174, h: 52,
      label: 'عندك كود؟ ادخل', fill: 0x39442a, line: 0xd9bb85,
      onClick: () => this.askCode() }).setDepth(7);
    this.joinBtn = joinBtn;

    /* ---- the chat, in the same panel for the room and the street ---- */
    CoopUI.tab();
    CoopUI.label('شات الغرفة ' + this.code);
    CoopUI.peerCount('١/٢');
    this.wireNet();
    this.connect();

    this.input.keyboard.on('keydown-ESC', () => this.back());
    this.time.delayedCall(400, () => { if (this.veil) this.veil.destroy(); });
  }

  wireNet() {
    // one owner per scene: a second pass through the room screen used to add a
    // second chat handler and every message then arrived twice
    COOP.clear();
    COOP.on('join', (id) => {
      const n = COOP.names[id] || 'صاحبك';
      this.status.setText('صاحبك وصل');
      this.peerLine.setText(n + ' معاك في الغرفة');
      this.seats[1].s.setText(n).setColor('#a8dca2');
      this.seats[1].g.clear();
      this.seats[1].g.fillStyle(0x1b2a1d, 1).fillRect(this.seats[1].cx, this.seats[1].cy, 190, 104);
      this.seats[1].g.lineStyle(2, 0x8fe08a, 1).strokeRect(this.seats[1].cx, this.seats[1].cy, 190, 104);
      this.startBtn.setAlpha(1);
      if (this.missionsBtn) this.missionsBtn.setAlpha(1);
      CoopUI.peerCount('٢/٢');
      CoopUI.sys(n + ' دخل الغرفة');
    });
    COOP.on('leave', () => {
      this.status.setText('صاحبك خرج… بندور على حد تاني');
      this.seats[1].s.setText('مستني…').setColor('#9a927e');
      this.startBtn.setAlpha(0.5);
      CoopUI.peerCount('١/٢');
      CoopUI.sys('صاحبك خرج من الغرفة');
    });
    COOP.on('hello', (d, id) => {
      this.peerSkin = d.skin;
      this.seats[1].s.setText(d.name || 'صاحبك').setColor('#a8dca2');
      this.status.setText('صاحبك وصل');
      this.startBtn.setAlpha(1);
    });
    COOP.on('chat', (m, from) => {
      const mine = from === COOP.selfId;
      const who = mine ? 'انت' : (COOP.names[from] || 'صاحبك');
      CoopUI.chatLine(who, m);
    });
    // the host's start lands on the mission channel; a failed send must never
    // keep the room from starting
    COOP.on('mission', (d) => {
      if (!d) return;
      if (d.kind === 'start') this.go(d);
      if (d.kind === 'map') this.toMap(true);
      if (d.kind === 'mission') {
        const city = MISSION_CITIES.find((c) => c.id === d.city);
        if (city && city.missions[d.index]) {
          const job = { def: city.missions[d.index], city, index: d.index, flat: missionIndex(city, d.index) };
          window.__lastMission = job;
          this.scene.start('Brief', { mission: job });
        }
      }
    });
    COOP.on('error', (e) => {
      this.status.setText('مش قادرين نوصل');
      CoopUI.sys(e === 'timeout'
        ? 'الاتصال بصاحبك فشل. جربوا شبكة تانية، أو ابعتوا اللينك تاني.'
        : 'حصلت مشكلة في الاتصال: ' + e);
    });
  }

  async connect() {
    try {
      await COOP.join(this.code, {
        host: this.host,
        name: 'لاعب',
        skin: (function () { try { return localStorage.getItem('embaba.skin') || 'default'; } catch (e) { return 'default'; } })()
      });
      this.status.setText('بندور على صاحبك…');
      CoopUI.sys('الغرفة ' + this.code + ' جاهزة');
      if (Object.keys(COOP.room.getPeers()).length) {
        this.startBtn.setAlpha(1);
        this.status.setText('صاحبك معاك');
      }
    } catch (e) {
      this.status.setText('الشبكة مش راضية');
      CoopUI.sys('مش قادرين نفتح الغرفة. اتأكد من النت وجرب تاني.');
    }
  }

  copyLink() {
    const link = coopLink(this.code);
    try { navigator.clipboard.writeText(link); } catch (e) {}
    CoopUI.sys('اللينك اتنسخ');
    this.copyBtn.label.setText('اتنسخ');
    this.time.delayedCall(1400, () => this.copyBtn.label.setText('انسخ اللينك'));
  }

  start() {
    if (!this.peers()) { CoopUI.sys('مستني صاحبك يدخل الأول'); return; }
    const payload = { level: 0, skin: this.mySkin(), name: 'لاعب' };
    try { if (COOP.send.ms) COOP.send.ms({ kind: 'start', ...payload }); }
    catch (e) { CoopUI.sys('مش قادر أبعت لصاحبك، بس هبدأ'); }
    this.go(payload);
  }

  toMissions() {
    if (!this.peers()) { CoopUI.sys('مستني صاحبك يدخل الأول'); return; }
    try { if (COOP.send.ms) COOP.send.ms({ kind: 'map' }); } catch (e) {}
    this.toMap(false);
  }

  toMap() {
    if (this._gone) return;
    this._gone = true;
    this.game.registry.set('coopOn', true);
    this.game.registry.set('coopRole', COOP.host ? 'host' : 'guest');
    COOP.clear();              // the map owns the room's traffic from here
    this.scene.start('Map', { coop: true });
  }

  peers() { return COOP.room ? Object.keys(COOP.room.getPeers()).length : 0; }
  mySkin() { try { return localStorage.getItem('embaba.skin') || 'default'; } catch (e) { return 'default'; } }

  go(d) {
    if (this._gone) return;
    this._gone = true;
    window.COOP_ACTIVE = true;
    try {
      CoopUI.label('شات الشارع');
      // the same delayed hand-off the menu uses: starting a scene in the middle
      // of a network callback can be swallowed by the scene manager
      const data = { level: (d && d.level) || 0, coop: true, role: COOP.host ? 'host' : 'guest' };
      // go through the scene manager itself and shut this room down first: the
      // scene plugin's queued start was being swallowed on the host once a peer
      // was connected, while the guest's identical call went through
      // drop this room's handlers before the scene goes away: the peer's traffic
      // keeps arriving during the change and was landing on destroyed objects
      COOP.clear();
      // hand off through the vehicle picker, the one path this game already
      // takes into a level: the room screen starting Game directly was being
      // swallowed on whichever peer created the room
      this.game.registry.set('coopOn', true);
      this.game.registry.set('coopRole', COOP.host ? 'host' : 'guest');
      this.scene.start('Select', { level: 0, fromMenu: true, coop: true });
    } catch (e) { window.__goErr = String(e && e.stack || e).slice(0, 300); }
  }

  /* typing a code from the other phone: five characters, case does not matter,
     and the field sits at the top so the keyboard cannot cover it */
  askCode() {
    const form = document.getElementById('joincode');
    const input = document.getElementById('joincode-input');
    const cancel = document.getElementById('joincode-cancel');
    if (!form || !input) return;
    form.hidden = false;
    input.value = '';
    setTimeout(() => input.focus(), 40);
    const close = () => { form.hidden = true; };
    cancel.onclick = close;
    form.onsubmit = (e) => {
      e.preventDefault();
      const code = (input.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (code.length < 5) { input.value = ''; input.placeholder = '٥ حروف أو أرقام'; return; }
      close();
      try { COOP.leave(); } catch (err) {}
      this._gone = true;
      this.scene.restart({ host: false, code });
    };
  }

  back() {
    const f = document.getElementById('joincode'); if (f) f.hidden = true;
    COOP.leave();
    CoopUI.show(false);
    this.scene.start('Title');
  }
}
