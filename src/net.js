/* ==========================================================================
   co-op transport — one room, two players, no server.
   Trystero over the public Nostr relays for signalling, then plain WebRTC
   between the two browsers. Nothing of ours runs anywhere: the site stays a
   static upload, there is no key, no account and no bill.
   ========================================================================== */
'use strict';

const COOP = {
  code: '',
  joined: false,
  peers: [],          // peer ids currently connected
  names: {},          // peer id -> what they call themselves
  skins: {},          // peer id -> the vehicle they picked
  host: false,        // the player who opened the room owns the mission state
  handlers: {},
  stats: { sent: 0, recv: 0 },
  room: null,
  send: {},           // action name -> send function
  _ready: null,

  /* The transport is 219 KB and only the co-op room needs it, so it is fetched
     the first time someone opens a room instead of on every page load. */
  waitTrystero() {
    if (window.Trystero) return Promise.resolve(window.Trystero);
    if (this._ready) return this._ready;
    this._ready = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('trystero-timeout')), 20000);
      // resolved against the page, not against this file: a classic script's
      // relative import lands under /src otherwise
      import(new URL('lib/trystero-nostr.mjs', document.baseURI).href)
        .then((T) => { clearTimeout(t); window.Trystero = T; resolve(T); })
        .catch((e) => { clearTimeout(t); reject(e); });
    });
    return this._ready;
  },

  on(kind, fn) { (this.handlers[kind] = this.handlers[kind] || []).push(fn); },
  emit(kind, data, from) {
    // a handler that throws must never take the frame down with it: traffic keeps
    // arriving while scenes change, and the old scene's objects are gone by then
    (this.handlers[kind] || []).forEach((f) => { try { f(data, from); } catch (e) {} });
  },

  async join(code, opts) {
    opts = opts || {};
    const T = await this.waitTrystero();
    this.code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'EMBABA';
    this.host = !!opts.host;
    this.selfId = T.selfId;
    // appId namespaces the room so these codes cannot collide with anyone
    // else's app on the same public relays
    const room = T.joinRoom({ appId: 'harb-embaba-coop' }, this.code);
    this.room = room;

    // makeAction has shipped as a tuple and as {send, receive}; take either
    const act = (name) => {
      const a = room.makeAction(name);
      if (Array.isArray(a)) return { send: a[0], recv: a[1] };
      // 0.27 hands back {send, onMessage, onReceive, onReceiveProgress}
      return { send: a.send, recv: (cb) => (a.onMessage || a.onReceive)(cb) };
    };
    const A = { st: act('st'), ms: act('ms'), ch: act('ch'), hi: act('hi') };
    const sendSt = A.st.send, getSt = A.st.recv;
    const sendMs = A.ms.send, getMs = A.ms.recv;
    const sendCh = A.ch.send, getCh = A.ch.recv;
    const sendHi = A.hi.send, getHi = A.hi.recv;
    this.send = { st: sendSt, ms: sendMs, ch: sendCh, hi: sendHi };

    getSt((d, id) => { this.stats.recv++; this.emit('state', d, id); });
    getMs((d, id) => this.emit('mission', d, id));
    getCh((d, id) => this.emit('chat', d, id));
    getHi((d, id) => { this.names[id] = d.name; this.skins[id] = d.skin; this.emit('hello', d, id); });

    room.onPeerJoin((id) => {
      this.peers = Object.keys(room.getPeers());
      // two is the cap: a third browser is refused by the room itself
      this.emit('join', id);
      try { sendHi({ name: opts.name || 'لاعب', skin: opts.skin || 'default' }, id); } catch (e) {}
    });
    room.onPeerLeave((id) => {
      this.peers = Object.keys(room.getPeers());
      delete this.names[id]; delete this.skins[id];
      this.emit('leave', id);
    });
    this.peers = Object.keys(room.getPeers());
    this.joined = true;
    return room;
  },

  chat(text) {
    const msg = { t: String(text).slice(0, 140), at: Date.now() };
    if (this.send.ch) this.send.ch(msg);
    this.emit('chat', msg, this.selfId);
  },

  leave() {
    try { if (this.room) this.room.leave(); } catch (e) {}
    this.room = null; this.joined = false; this.peers = [];
  }
};

/* the room code and the share link */
function coopCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}
function coopLink(code) {
  const u = new URL(location.href);
  u.search = '?room=' + code;
  u.hash = '';
  return u.toString();
}
function coopRoomFromUrl() {
  try {
    const c = new URLSearchParams(location.search).get('room');
    return c ? c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : '';
  } catch (e) { return ''; }
}

/* ---------------- the chat panel, shared by the room and the street ---------- */
const CoopUI = {
  el: null, log: null, input: null, form: null, status: null, title: null,
  mount() {
    if (this.el) return;
    this.el = document.getElementById('coopui');
    if (!this.el) return;
    this.log = document.getElementById('coopui-log');
    this.input = document.getElementById('coopui-input');
    this.form = document.getElementById('coopui-form');
    this.status = document.getElementById('coopui-status');
    this.title = document.getElementById('coopui-title');
    // the chat has to be dismissable: a message box that cannot be closed owns
    // the bottom of a phone screen, which is where the tank is driven
    this.toggle = document.getElementById('coopui-toggle');
    if (this.toggle) {
      this.toggle.addEventListener('click', (e) => {
        e.preventDefault();
        const min = !this.el.classList.contains('min');
        this.el.classList.toggle('min', min);
        this.toggle.setAttribute('aria-expanded', String(!min));
        if (!min && this.input) setTimeout(() => this.input.focus(), 30);
      });
    }
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = this.input.value.trim();
      if (!v) return;
      this.input.value = '';
      COOP.chat(v);
    });
  },
  show(on) { this.mount(); if (this.el) this.el.hidden = !on; },
  strip(on) { this.mount(); if (this.el) this.el.classList.toggle('strip', !!on); },
  label(t) { this.mount(); if (this.title) this.title.textContent = t; },
  peerCount(t) { this.mount(); if (this.status) this.status.textContent = t; },
  line(who, text, cls) {
    this.mount();
    if (!this.log) return;
    const d = document.createElement('div');
    d.className = 'm ' + (cls || '');
    if (who) { const w = document.createElement('span'); w.className = 'who'; w.textContent = who + ': '; d.appendChild(w); }
    d.appendChild(document.createTextNode(text));
    this.log.appendChild(d);
    this.log.scrollTop = this.log.scrollHeight;
  },
  sys(text) { this.line('', text, 'sys'); }
};
