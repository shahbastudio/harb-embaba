/* ==========================================================================
   co-op transport — one room, two players, no server.
   Trystero over the public Nostr relays for signalling, then plain WebRTC
   between the two browsers. Nothing of ours runs anywhere: the site stays a
   static upload, there is no key, no account and no bill.
   ========================================================================== */
'use strict';

const COOP = {
  // The room in play. Everything below it mirrors the active room, so the street
  // and the room screen keep working exactly as they did with one room.
  code: '',
  joined: false,
  peers: [],          // peer ids currently connected
  names: {},          // peer id -> what they call themselves
  skins: {},          // peer id -> the vehicle they picked
  host: false,        // the player who opened the room owns the mission state
  handlers: {}, always: {},
  stats: { sent: 0, recv: 0 },
  room: null,
  send: {},           // action name -> send function
  _ready: null,

  /* Up to three rooms at once. Each keeps its own transport, its own peers and
     its own mission ownership; `activeId` says which one the street is playing. */
  rooms: {},          // room id (the code) -> record
  roomOrder: [],      // ids, oldest first
  activeId: null,
  maxRooms: 3,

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

  /* two bags of handlers. A scene owns `handlers` and throws them away when it
     leaves; `always` belongs to the module and must survive every scene change,
     because it is what keeps the rooms chip honest. Both were one bag, and every
     scene change silently killed the chip's listeners. */
  on(kind, fn, keep) {
    const bag = keep ? this.always : this.handlers;
    (bag[kind] = bag[kind] || []).push(fn);
  },
  clear() { this.handlers = {}; },
  emit(kind, data, from) {
    // a handler that throws must never take the frame down with it: traffic keeps
    // arriving while scenes change, and the old scene's objects are gone by then
    (this.always[kind] || []).concat(this.handlers[kind] || [])
      .forEach((f) => { try { f(data, from); } catch (e) {} });
  },

  async join(code, opts) {
    opts = opts || {};
    const id = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'EMBABA';
    // already in this room: just make it the one in play
    if (this.rooms[id]) { this.activate(id); return this.rooms[id].room; }
    if (this.roomOrder.length >= this.maxRooms) {
      this.emit('error', { code: 'room-limit', max: this.maxRooms });
      throw new Error('room-limit');
    }
    const T = await this.waitTrystero();
    this.selfId = T.selfId;
    // appId namespaces the room so these codes cannot collide with anyone
    // else's app on the same public relays
    const room = T.joinRoom({ appId: 'harb-embaba-coop' }, id);
    const rec = { id, code: id, room, peers: [], names: {}, skins: {},
      host: !!opts.host, send: {}, joinedAt: Date.now() };
    this.rooms[id] = rec;
    this.roomOrder.push(id);
    this.activate(id);

    // makeAction has shipped as a tuple and as {send, receive}; take either
    const act = (name) => {
      const a = room.makeAction(name);
      if (Array.isArray(a)) return { send: a[0], recv: a[1] };
      // 0.27 hands back {send, onMessage, onReceive, onReceiveProgress}
      return { send: a.send, recv: (cb) => (a.onMessage || a.onReceive)(cb) };
    };
    const A = { st: act('st'), ms: act('ms'), ch: act('ch'), hi: act('hi'), ev: act('ev') };
    const sendSt = A.st.send, getSt = A.st.recv;
    const sendMs = A.ms.send, getMs = A.ms.recv;
    const sendCh = A.ch.send, getCh = A.ch.recv;
    const sendHi = A.hi.send, getHi = A.hi.recv;
    const sendEv = A.ev.send, getEv = A.ev.recv;
    const sends = { st: sendSt, ms: sendMs, ch: sendCh, hi: sendHi, ev: sendEv };
    rec.send = sends;
    this.send = sends;

    getSt((d, id) => { this.stats.recv++; this.emit('state', d, id); });
    getMs((d, id) => this.emit('mission', d, id));
    getCh((d, id) => this.emit('chat', d, id));
    getHi((d, id) => { this.names[id] = d.name; this.skins[id] = d.skin; this.emit('hello', d, id); });
    // the street's own events: shots and the damage they do, decided by the host
    getEv((d, id) => this.emit('event', d, id));

    room.onPeerJoin((peer) => {
      rec.peers = Object.keys(room.getPeers());
      if (this.activeId === id) this.peers = rec.peers;
      // two is the cap: a third browser is refused by the room itself
      this.emit('join', peer, id);
      try { sendHi({ name: opts.name || 'لاعب', skin: opts.skin || 'default' }, peer); } catch (e) {}
    });
    room.onPeerLeave((peer) => {
      rec.peers = Object.keys(room.getPeers());
      if (this.activeId === id) this.peers = rec.peers;
      delete rec.names[peer]; delete rec.skins[peer];
      delete this.names[peer]; delete this.skins[peer];
      this.emit('leave', peer, id);
    });
    rec.peers = Object.keys(room.getPeers());
    this.peers = rec.peers;
    this.joined = true;
    return room;
  },

  /* make a room the one the street is playing in */
  activate(id) {
    const r = this.rooms[id];
    if (!r) return null;
    this.activeId = id;
    this.room = r.room; this.code = r.code; this.host = r.host;
    this.peers = r.peers; this.names = r.names; this.skins = r.skins;
    this.send = r.send; this.joined = true;
    return r;
  },

  /* the chip's list: one row per room, oldest first */
  roomList() {
    return this.roomOrder.map((id) => {
      const r = this.rooms[id];
      return { id, code: r.code, peers: r.peers.length, host: r.host, active: id === this.activeId };
    });
  },

  /* closing a room leaves that transport and drops it from the list. The other
     side hears a leave from the transport itself, so nothing has to be announced
     before the door shuts. */
  closeRoom(id) {
    const r = this.rooms[id];
    if (!r) return false;
    try { r.room.leave(); } catch (e) {}
    delete this.rooms[id];
    this.roomOrder = this.roomOrder.filter((x) => x !== id);
    if (this.activeId === id) {
      const next = this.roomOrder[this.roomOrder.length - 1];
      if (next) this.activate(next);
      else {
        this.activeId = null; this.room = null; this.code = '';
        this.joined = false; this.peers = []; this.send = {};
      }
    }
    this.emit('roomclosed', { id });
    return true;
  },

  chat(text) {
    // every message carries an id: a room that has been joined twice, or a scene
    // that left a handler behind, used to draw the same line two or three times
    const msg = { t: String(text).slice(0, 140), at: Date.now(),
      id: (this.selfId || 'me') + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 7) };
    if (this.send.ch) this.send.ch(msg);
    this.emit('chat', msg, this.selfId);
  },

  leave() {
    Object.keys(this.rooms).forEach((id) => {
      try { this.rooms[id].room.leave(); } catch (e) {}
      delete this.rooms[id];
    });
    this.roomOrder = []; this.activeId = null;
    this.room = null; this.joined = false; this.peers = [];
    this.send = {}; this.code = '';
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
        this.el.classList.remove('presence');
        this.toggle.setAttribute('aria-expanded', String(!min));
        // opening the chat with no room open: say why it is empty, once
        if (!min && !(COOP.roomOrder || []).length) {
          this.line('', 'مفيش غرفة مفتوحة — اعمل غرفة من «لعب مع صاحبك»', 'sys');
        }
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
  show(on) {
    this.mount();
    if (!this.el) return;
    this.el.hidden = !on;
    if (on) {
      // the chip collapses to a button outside a room; inside one the chat is
      // open, which is what he expects to see when he gets into the street
      this.el.classList.remove('min', 'presence');
      if (this.toggle) { this.toggle.textContent = 'الشات'; this.toggle.setAttribute('aria-expanded', 'true'); }
      this.renderRooms();
    }
  },

  /* inside a street or a room the chat is a tab, not a panel over the play: it
     sits closed in the corner and opens when he taps it */
  tab() {
    this.mount();
    if (!this.el) return;
    this.el.hidden = false;
    this.el.classList.remove('strip');
    this.el.classList.add('min', 'tab');
    if (this.toggle) { this.toggle.textContent = 'الشات'; this.toggle.setAttribute('aria-expanded', 'false'); }
    this.renderRooms();
  },

  /* outside the room the chip still has to exist: a player can be in up to three
     rooms and needs to see them from the menu and the map, not only in a street */
  presence() {
    this.mount();
    if (!this.el) return;
    const n = (typeof COOP !== 'undefined' && COOP.roomOrder) ? COOP.roomOrder.length : 0;
    this.el.hidden = false;
    this.el.classList.add('min', 'presence');
    const t = this.toggle;
    if (t) t.textContent = n ? ('الغرف ' + arNum(String(n))) : 'الشات';
  },

  /* the list of rooms this player is in. One room is not a list, so it stays
     hidden until there is a second one to choose between. */
  renderRooms() {
    this.mount();
    const el = document.getElementById('coopui-rooms');
    if (!el) return;
    const list = (typeof COOP !== 'undefined' && COOP.roomList) ? COOP.roomList() : [];
    if (list.length < 2) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '';
    const h = document.createElement('div');
    h.className = 'h';
    h.textContent = 'غرفك (' + list.length + '/' + arNum(String(COOP.maxRooms || 3)) + ')';
    el.appendChild(h);
    list.forEach((r) => {
      const row = document.createElement('div');
      row.className = 'coopui-room' + (r.active ? ' on' : '');
      const c = document.createElement('span');
      c.className = 'code'; c.textContent = r.code;
      row.appendChild(c);
      const n = document.createElement('span');
      n.className = 'n'; n.textContent = r.peers ? (arNum(String(r.peers)) + ' جوه') : 'لوحده';
      row.appendChild(n);
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.title = 'اقفل الغرفة';
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        const was = r.active;
        COOP.closeRoom(r.id);
        this.renderRooms();
        this.sys('قفلت غرفة ' + r.code);
        if (was && COOP.rooms[COOP.activeId]) this.sys('بقيت في غرفة ' + COOP.code);
      });
      row.appendChild(x);
      row.addEventListener('click', () => {
        if (r.active) return;
        COOP.activate(r.id);
        this.renderRooms();
        this.sys('بقيت في غرفة ' + r.code);
      });
      el.appendChild(row);
    });
    // opening a second room from the list, so nobody has to back out to the room
    // screen to do it
    if (list.length < (COOP.maxRooms || 3)) {
      const add = document.createElement('div');
      add.className = 'coopui-room add';
      add.textContent = '＋ غرفة جديدة';
      add.addEventListener('click', async () => {
        const code = coopCode();
        try {
          await COOP.join(code, { host: true, name: 'لاعب' });
          this.renderRooms();
          this.sys('فتحت غرفة ' + code);
        } catch (e) { this.sys('مش قادرين نفتح غرفة تانية'); }
      });
      el.appendChild(add);
    }
  },
  strip(on) { this.mount(); if (this.el) this.el.classList.toggle('strip', !!on); },
  label(t) { this.mount(); if (this.title) this.title.textContent = t; },
  peerCount(t) { this.mount(); if (this.status) this.status.textContent = t; },
  line(who, text, cls) {
    this.mount();
    if (!this.log) return;
    if (this._seen && this._seen.has(who + '|' + text)) return;
    const d = document.createElement('div');
    d.className = 'm ' + (cls || '');
    if (who) { const w = document.createElement('span'); w.className = 'who'; w.textContent = who + ': '; d.appendChild(w); }
    d.appendChild(document.createTextNode(text));
    this.log.appendChild(d);
    this.log.scrollTop = this.log.scrollHeight;
  },
  sys(text) { this.line('', text, 'sys'); },

  /* the chat line, de-duplicated by message id: the same message arriving twice
     is one line on screen */
  chatLine(who, msg) {
    this.mount();
    if (!msg) return;
    if (!this._seenIds) this._seenIds = new Set();
    const key = msg.id || (who + '|' + msg.at + '|' + msg.t);
    if (this._seenIds.has(key)) return;
    this._seenIds.add(key);
    if (this._seenIds.size > 400) {
      const it = this._seenIds.values();
      for (let i = 0; i < 200; i++) this._seenIds.delete(it.next().value);
    }
    this.line(who, msg.t);
  }
};

/* the room list has to follow the transport: a peer arriving, a peer leaving and
   a room closing all change what the chip shows */
COOP.on('join', () => CoopUI.renderRooms && CoopUI.renderRooms(), true);
COOP.on('leave', () => CoopUI.renderRooms && CoopUI.renderRooms(), true);
COOP.on('roomclosed', () => {
  if (!CoopUI.renderRooms) return;
  CoopUI.renderRooms();
  // the last room is gone: the chip has nothing left to count
  if (!COOP.roomOrder.length && CoopUI.el) {
    CoopUI.el.hidden = true;
    CoopUI.el.classList.remove('presence', 'min');
  }
}, true);
