# Next up (as of commit 51532a2, 21:42)

## Load path: audio is the tail
- assets/audio = 2.0 MB / 79 files, all in the boot preload, after the art:
  69 sfx 960 KB, 8 voice 464 KB, music 551 KB.
- Live, 1 Mbps/300 ms cold: loader at 92% «بيرت الشارع» at 60 s, 1.74 MB / 55 reqs.
  (Never run two throttled browsers in parallel; it starves itself. Old "no title in 50 s" was rig error.)
1. Boot preload: only what Title + level 1 need (~12 clips). Load the rest per level.
   main.js already wraps Phaser.Sound.BaseSoundManager play/add with a SILENT stub, so a
   missing key must stay silent instead of throwing. That throw is what broke the last try.
2. Re-encode the 69 sfx mono at lower bitrate (960 KB for sub-second clips is not optimised).
3. Re-measure single-browser cold at 1 Mbps/300 ms and 400 kbps/300 ms:
   time-to-title + time-to-playable. Rig: /tmp/pptr/th3.js (DOWN, RTT, LABEL, CAP env).

## Phone layout (done, pushed)
- Portrait: full-screen rotate gate (.rot-plate in index.html + css/style.css).
- Short viewports (<560px height): HUD icons bigger (hud.js `small`), title plates 58->78 (title.js smallScreen).
- Stills: /downloads/N2-<size>-*.png at 360x800, 390x844, 360x640.

## Still owed to Main
- Clean throttled numbers on the final commit after the audio fix.
- ZIP re-cut + fresh play video, only after he approves the look.
