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
  scene: [BootScene, PreloadScene, TitleScene, GameScene, HudScene, EndScene]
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
  window.game = new Phaser.Game(config);

  // don't keep the tank firing in a hidden tab
  document.addEventListener('visibilitychange', () => {
    const g = window.game;
    if (!g || !g.sound) return;
    if (document.hidden) g.sound.pauseAll(); else g.sound.resumeAll();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
