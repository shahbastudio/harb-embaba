/* ==========================================================================
   boot the game (after the Arabic webfonts are really available, so no text
   is ever measured with a fallback face)
   ========================================================================== */
'use strict';

const QS = new URLSearchParams(location.search);
const FORCE_CANVAS = QS.get('r') === 'canvas';
const RS = Math.max(0.4, Math.min(1, parseFloat(QS.get('rs') || '1')));   // render scale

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

  // don't keep the tank firing in a hidden tab
  document.addEventListener('visibilitychange', () => {
    const g = window.game;
    if (!g || !g.sound) return;
    if (document.hidden) g.sound.pauseAll(); else g.sound.resumeAll();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
