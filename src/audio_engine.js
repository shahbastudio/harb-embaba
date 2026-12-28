/* The sound of the tank and the street, made rather than downloaded: an engine
   that follows the throttle, tracks on asphalt, and a low city bed with the odd
   horn a long way off. Nothing is fetched, so it costs no bytes on mobile data,
   and nothing starts until the player has touched the screen once. */
window.EngineAudio = (function () {
  let ctx = null, master = null, eng = null, trd = null, amb = null;
  let muted = false, speed = 0, started = false, hornTimer = null, an = null;

  function build() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // a tap on the mix, so the balance can be measured rather than guessed
    try { an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.2; master.connect(an); } catch (e) { an = null; }

    // Engine, mixed for a phone speaker rather than headphones: a phone cannot
    // make anything under about 250 Hz, so the weight has to come from the
    // harmonics above it. Two saws a hair apart give the harmonics, a lowpass
    // well above the fundamental keeps them, a peaking filter puts body at
    // 420 Hz, and the firing pulse gives the diesel chug.
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 78;
    const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 78.9;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 230; hp.Q.value = 0.7;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 1.1;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 420; pk.Q.value = 1.6; pk.gain.value = 4;
    const pk2 = ctx.createBiquadFilter(); pk2.type = 'peaking'; pk2.frequency.value = 820; pk2.Q.value = 1.3; pk2.gain.value = 11;
    const eg = ctx.createGain(); eg.gain.value = 0.0;
    // the chug: the engine's firing rate riding on the gain
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 17;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.5;
    const pulse = ctx.createGain(); pulse.gain.value = 1;
    o1.connect(hp); o2.connect(hp); hp.connect(lp); lp.connect(pk); pk.connect(pk2); pk2.connect(pulse);
    lfo.connect(lfoG); lfoG.connect(pulse.gain);
    pulse.connect(eg); eg.connect(master);
    o1.start(); o2.start(); lfo.start();
    eng = { o1: o1, o2: o2, lp: lp, pk: pk, pk2: pk2, g: eg, lfo: lfo };

    // tracks: filtered noise, its band opening up with speed
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + (Math.random() * 2 - 1) * 0.22) * 0.96; d[i] = last; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 720; bp.Q.value = 0.9;
    const thp = ctx.createBiquadFilter(); thp.type = 'highpass'; thp.frequency.value = 260;
    const tg = ctx.createGain(); tg.gain.value = 0.0;
    src.connect(bp); bp.connect(thp); thp.connect(tg); tg.connect(master); src.start();
    trd = { g: tg, bp: bp };

    // the street itself: a wide, quiet bed so the silence between shots is not dead
    const buf2 = ctx.createBuffer(1, len, ctx.sampleRate);
    const d2 = buf2.getChannelData(0);
    let l2 = 0;
    for (let i = 0; i < len; i++) { l2 = (l2 + (Math.random() * 2 - 1) * 0.05) * 0.995; d2[i] = l2; }
    const s2 = ctx.createBufferSource(); s2.buffer = buf2; s2.loop = true;
    const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1400; lp2.Q.value = 0.8;
    const hp2 = ctx.createBiquadFilter(); hp2.type = 'highpass'; hp2.frequency.value = 240; hp2.Q.value = 0.7;
    const ag = ctx.createGain(); ag.gain.value = 0.10;
    s2.connect(lp2); lp2.connect(hp2); hp2.connect(ag); ag.connect(master); s2.start();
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
      eng.o1.frequency.setTargetAtTime(74 + speed * 34, t, 0.15);
      eng.o2.frequency.setTargetAtTime(74.9 + speed * 34.4, t, 0.15);
      eng.lp.frequency.setTargetAtTime(1100 + speed * 900, t, 0.15);
      eng.lfo.frequency.setTargetAtTime(15 + speed * 12, t, 0.2);
      trd.g.gain.setTargetAtTime(0.015 + speed * 0.055, t, 0.10);
      trd.bp.frequency.setTargetAtTime(680 + speed * 700, t, 0.10);
    },
    mute: function (m) {
      muted = !!m;
      if (!ctx || !master) return;
      master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.05);
    },
    isMuted: function () { return muted; },
    /* what the mix actually contains, in bands a phone speaker can and cannot
       make: the answer to "does this sound like an engine or a buzz" without ears */
    bands: function () {
      if (!an) return null;
      const n = an.frequencyBinCount;
      const buf = new Float32Array(n);
      an.getFloatFrequencyData(buf);
      const hz = ctx.sampleRate / 2 / n;
      const edges = [0, 120, 250, 500, 1000, 2000, 4000, 8000, 16000];
      const out = [];
      for (let b = 0; b < edges.length - 1; b++) {
        let sum = 0, cnt = 0;
        for (let i = Math.floor(edges[b] / hz); i < Math.min(n, Math.floor(edges[b + 1] / hz)); i++) {
          const v = buf[i];
          if (isFinite(v)) { sum += Math.pow(10, v / 10); cnt++; }
        }
        out.push({ band: edges[b] + '-' + edges[b + 1], pct: 0, _e: cnt ? sum / cnt : 0 });
      }
      const tot = out.reduce((a, x) => a + x._e, 0) || 1;
      out.forEach(x => { x.pct = Math.round(1000 * x._e / tot) / 10; delete x._e; });
      return out;
    },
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
