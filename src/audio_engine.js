/* The sound of the tank and the street, made rather than downloaded: an engine
   that follows the throttle, tracks on asphalt, and a low city bed with the odd
   horn a long way off. Nothing is fetched, so it costs no bytes on mobile data,
   and nothing starts until the player has touched the screen once. */
window.EngineAudio = (function () {
  let ctx = null, master = null, eng = null, trd = null, amb = null;
  let muted = false, speed = 0, started = false, hornTimer = null;

  function build() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    // engine: a low saw and a detuned square, both under a soft lowpass
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 42;
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 63;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 4.5;
    const eg = ctx.createGain(); eg.gain.value = 0.0;
    o1.connect(lp); o2.connect(lp); lp.connect(eg); eg.connect(master);
    o1.start(); o2.start();
    eng = { o1: o1, o2: o2, lp: lp, g: eg };

    // tracks: filtered noise, its band opening up with speed
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + (Math.random() * 2 - 1) * 0.22) * 0.96; d[i] = last; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 720; bp.Q.value = 0.9;
    const tg = ctx.createGain(); tg.gain.value = 0.0;
    src.connect(bp); bp.connect(tg); tg.connect(master); src.start();
    trd = { g: tg, bp: bp };

    // the street itself: a wide, quiet bed so the silence between shots is not dead
    const buf2 = ctx.createBuffer(1, len, ctx.sampleRate);
    const d2 = buf2.getChannelData(0);
    let l2 = 0;
    for (let i = 0; i < len; i++) { l2 = (l2 + (Math.random() * 2 - 1) * 0.05) * 0.995; d2[i] = l2; }
    const s2 = ctx.createBufferSource(); s2.buffer = buf2; s2.loop = true;
    const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 420;
    const ag = ctx.createGain(); ag.gain.value = 0.16;
    s2.connect(lp2); lp2.connect(ag); ag.connect(master); s2.start();
    amb = { g: ag };

    hornTimer = setInterval(horn, 11000);
    started = true;
    return true;
  }

  // a car horn somewhere down the street, now and then
  function horn() {
    if (!ctx || muted || ctx.state !== 'running') return;
    if (Math.random() > 0.55) return;
    const t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(300 + Math.random() * 90, t);
    o.connect(g);
    const vol = 0.02 + Math.random() * 0.03;
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.linearRampToValueAtTime(vol * 0.8, t + 0.20);
    g.gain.linearRampToValueAtTime(0, t + 0.42);
    o.start(t); o.stop(t + 0.45);
    o.onended = function () { try { g.disconnect(); } catch (e) {} };
  }

  function unlock(scene) {
    const go = function () {
      if (!build()) return;
      if (ctx.state === 'suspended') ctx.resume();
    };
    if (scene && scene.sound && scene.sound.context && scene.sound.context.state === 'running') { go(); return; }
    const once = function () { go(); window.removeEventListener('pointerdown', once); window.removeEventListener('keydown', once); };
    window.addEventListener('pointerdown', once);
    window.addEventListener('keydown', once);
    if (scene && scene.sound && scene.sound.once) scene.sound.once('unlocked', go);
  }

  return {
    init: function (scene) { unlock(scene); },
    speed: function (v) {
      speed = Math.max(0, Math.min(1.4, v || 0));
      if (!ctx || !eng) return;
      const t = ctx.currentTime;
      const g = 0.045 + speed * 0.11;
      eng.g.gain.setTargetAtTime(g, t, 0.12);
      eng.o1.frequency.setTargetAtTime(38 + speed * 34, t, 0.15);
      eng.o2.frequency.setTargetAtTime(57 + speed * 52, t, 0.15);
      eng.lp.frequency.setTargetAtTime(220 + speed * 420, t, 0.15);
      trd.g.gain.setTargetAtTime(0.015 + speed * 0.055, t, 0.10);
      trd.bp.frequency.setTargetAtTime(680 + speed * 700, t, 0.10);
    },
    mute: function (m) {
      muted = !!m;
      if (!ctx || !master) return;
      master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.05);
    },
    isMuted: function () { return muted; },
    debug: function () {
      return { built: !!ctx, state: ctx ? ctx.state : null,
        engine: eng ? Math.round(eng.g.gain.value * 1000) / 1000 : null,
        tread: trd ? Math.round(trd.g.gain.value * 1000) / 1000 : null,
        master: master ? Math.round(master.gain.value * 1000) / 1000 : null,
        speed: speed };
    },
    stop: function () {
      if (!ctx) return;
      if (eng) { eng.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); trd.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); }
    }
  };
})();
