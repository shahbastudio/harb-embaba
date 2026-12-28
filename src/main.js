/* ==========================================================================
   boot the game (after the Arabic webfonts are really available, so no text
   is ever measured with a fallback face)
   ========================================================================== */
'use strict';

const QS = new URLSearchParams(location.search);
const FORCE_CANVAS = QS.get('r') === 'canvas';
/* render scale. A phone draws a 1280x720 canvas every frame, which is the whole
   frame cost on a Redmi-class GPU: the street is heavy because it is filling
   921k pixels sixty times a second, not because the game logic is doing work
   (update+physics measures 0.2 ms a frame). So a phone boots at 0.72 of the
   design space and the camera zooms by the same factor: identical framing, a
   little softer, about half the fill. ?rs= still overrides it. */
const RS_Q = parseFloat(QS.get('rs') || '');
const RS = (RS_Q === RS_Q && RS_Q > 0)
  ? Math.max(0.4, Math.min(1, RS_Q))
  : ((typeof isPhoneLike === 'function' && isPhoneLike() &&
      Math.min(window.innerWidth || 9999, window.innerHeight || 9999) <= 480) ? 0.72 : 1);

const config = {
  type: FORCE_CANVAS ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  width: Math.round(GAME_W * RS),
  height: Math.round(GAME_H * RS),
  backgroundColor: '#07080c',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
  render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
  audio: { disableWebAudio: false },
  scene: [BootScene, PreloadScene, TitleScene, SelectScene, GameScene, HudScene, EndScene, MapScene, BriefScene, LobbyScene]
};

/* the game must never wait on a font: a stalled woff2 request used to hold the
   whole boot hostage and the player just saw a loading screen forever */
const FONT_WAIT_MS = 2500;
const waitFonts = () => new Promise((resolve) => {
  let done = false;
  const finish = () => { if (!done) { done = true; resolve(); } };
  setTimeout(finish, FONT_WAIT_MS);
  try {
    Promise.all([
      document.fonts.load('800 40px Almarai', 'حرب امبابة ١٢٣٤٥٦٧٨٩٠'),
      document.fonts.load('700 24px Almarai', 'حرب امبابة'),
      document.fonts.load('400 20px Almarai', 'حرب امبابة'),
      document.fonts.load('400 40px Lalezar', 'حرب امبابة')
    ]).then(() => document.fonts.ready).then(finish).catch(finish);
  } catch (e) { finish(); }
});

async function boot() {
  const splash = document.getElementById('splash');
  await waitFonts();

  if (splash) { splash.classList.add('gone'); setTimeout(() => splash.remove(), 500); }

  /* the phone's fullscreen control lives outside the canvas, fixed to the
     viewport, so it is on screen whatever the page or the browser chrome does */
  try {
    const fsb = document.getElementById('fsbtn');
    if (fsb) {
      const phone = typeof isPhoneLike === 'function' && isPhoneLike();
      fsb.hidden = !phone;
      fsb.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (typeof fsToggle === 'function') fsToggle();
      });
      const sync = () => fsb.setAttribute('aria-pressed',
        String(typeof fsIsOn === 'function' ? fsIsOn() : !!document.fullscreenElement));
      const gate = document.getElementById('rot-go');
      if (gate) gate.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (typeof fsToggle === 'function') fsToggle();
      });
      document.addEventListener('fullscreenchange', sync);
      document.addEventListener('webkitfullscreenchange', sync);
      sync();
    }
  } catch (e) {}

  // the sound files now arrive while he plays, so a missing key must never
  // throw in the middle of a scene transition
  const proto = Phaser.Sound.BaseSoundManager.prototype;
  const _play = proto.play, _add = proto.add;
  proto.play = function (key) {
    try { if (!this.game.cache.audio.exists(key)) return null; } catch (e) { return null; }
    return _play.apply(this, arguments);
  };
  const SILENT = {
    play() { return this; }, stop() { return this; }, pause() { return this; },
    resume() { return this; }, setVolume() { return this; }, setMute() { return this; },
    destroy() {}, isPlaying: false, volume: 0, key: ''
  };
  proto.add = function (key) {
    try { if (!this.game.cache.audio.exists(key)) return SILENT; } catch (e) { return SILENT; }
    return _add.apply(this, arguments);
  };

  window.game = new Phaser.Game(config);

  // A watchdog for the one failure a player cannot recover from: an exception
  // thrown out of a scene callback can stop the render loop dead, and the game
  // then sits there frozen with no error on screen. If the frame counter has not
  // moved for a few seconds while the tab is visible, kick the loop back to life.
  let lastFrame = -1, stalls = 0;
  setInterval(() => {
    const g = window.game;
    if (!g || !g.loop || document.visibilityState !== 'visible') { stalls = 0; return; }
    if (g.loop.frame === lastFrame) {
      if (++stalls >= 3) {
        stalls = 0;
        try {
          // TimeStep.start() assigns whatever it is given to loop.callback, so a
          // bare start() leaves the loop calling undefined every frame. Hand it
          // the step function it had, or the game's own step.
          const cb = g.loop.callback;
          g.loop.stop();
          g.loop.start(typeof cb === 'function' ? cb : g.step);
        } catch (e) {}
      }
    } else { stalls = 0; lastFrame = g.loop.frame; }
  }, 1200);

  // the portrait gate is a CSS overlay: without this the fight carried on behind
  // it and the tank took hits the player could not see or answer. Rotate to
  // portrait and the run pauses; rotate back and it resumes where it was.
  try {
    const gate = window.matchMedia('(max-width:900px) and (orientation:portrait)');
    const onGate = () => {
      const g = window.game && window.game.scene && window.game.scene.keys.Game;
      if (!g || !g.scene || !g.scene.isActive() || typeof g.togglePause !== 'function') return;
      if (gate.matches) {
        if (!g.paused && !g.over) { g._pausedByGate = true; g.togglePause(); }
      } else if (g._pausedByGate) {
        g._pausedByGate = false;
        if (g.paused) g.togglePause();
      }
    };
    if (gate.addEventListener) gate.addEventListener('change', onGate);
    else if (gate.addListener) gate.addListener(onGate);
  } catch (e) {}

  // don't keep the tank firing in a hidden tab
  document.addEventListener('visibilitychange', () => {
    const g = window.game;
    if (!g || !g.sound) return;
    if (document.hidden) g.sound.pauseAll(); else g.sound.resumeAll();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
