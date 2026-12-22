# Next run

## Pushed (1c21d6d latest)
- Missions: 24 total, four at every station, all live. Each station runs kill-count -> clean wave -> type hunt
  -> boss, rewards 1200-3000 or a weapon for 12-14 s. بورسعيد and الأقصر got the hunt they were missing
  (قنابل على الميناء only bomber 4/75, طيران فوق الكرنك only jet 5/70). Verified: hunt counter counts only its type
  (portsaid 3 bombers+3 jets+copter -> ٣/٤; luxor 5 jets+2 bombers -> ٥/٥); boss win writes embaba:3 to cleared.
- Numbers in prose: fmtScore no longer inserts a thousands separator. Under bidi a ، between Arabic-Indic digits
  lands at the wrong end (٣،٠٠٠ drew as ٣٠٠٠،), so digits run bare. Affects win/lose cards and the title best tag.
- Drop table: chance 0.22, weights 32/30/22/16 (armor/rapid/laser/atomic), pity 10 kills, gap 4 s, max 2 on street.
  Measured 400 kills -> 92 drops (0.23): armor 28, rapid 26, laser 22, atomic 16, worst dry stretch 9.
- Campaign stages 2-5 now draw the owner's painted plates: warraq=s2, bashtil=s3, attaba=s4, munira=s5,
  each a single whole plate from assets/scenery/plates/sN/flat.webp (scale 1, top 0, height 720, scroll 1.0).
- Stage 1 (embaba) back on its five-band set: assets/scenery/plates/{far,blocks,street,ground,foreground}.webp
  with manifest.json values (parallax 0.16/0.32/0.72/1/1). The إمبابة mission station still uses giza on purpose
  (missions.js plate: 'giza').
- s3 flat.webp patched: source art's rocky bottom edge filled with road tone (588 KB).
- plates.js now has 11 stage keys: alex, portsaid, cairo, giza, luxor, aswan (missions) + embaba, warraq,
  bashtil, attaba, munira (campaign).

## Open with the parent
- "15 remaining missions": he said 15 are left. Live build has all 24 (checked the deployed missions.js, not the
  working copy). Asked which 15 he means / whether he is on a cached page. Do not rebuild anything until he answers.
- العتبة / Cairo Tower pairing: CLOSED 9:58 AM, keep the Cairo Tower plate for العتبة, no new art.
- المنيرة's faint bottom patch: left alone per his instruction.
- Laser pickup voice line: still `voice('megalaser')` (archive's own 12.0 s clip), gated by laserLineUntil so it
  cannot stack. Asked whether he wants a recorded Arabic line; if so: 1-2 s, Egyptian, male, shouted, dry.

## Regenerating plates (careful)
tools/build_plate_flat.py rewrites src/plates.js from embaba + s2..s5 only, which DROPS the six city plates the
missions use. If you re-run it, re-apply the city entries (git show 4ba3de5:src/plates.js) before pushing.
The _work raw PNGs for stages 2-4 are bottom crops; stage5_work is not a plain crop.

## Test rigs (box workspace, /tmp/pptr)
- missions6.js (8507): dumps the 24-mission table, runs the two new hunts, screenshots title/win card -> /tmp/shots/.
- mplay.js (8502): in-game hunt HUD + boss arrival + boss win. Note: starting Game from the page leaves the Map
  scene running on top, so stop Map/Select first or the screenshot is the map, not the game.
- render.js (port 8498): LV=0,1,2,3,4 -> starts each campaign level, logs plate/layer info, writes
  /downloads/R-stage{n}.png and a moved frame R-stage{n}b.png.
- picks.js (8496), armor.js (8497): pickup verification with HUD crops in /downloads/Q-*.
- lasercheck.js, play.js (8495), drops.js (8500), mapcheck.js, bgcheck.js, livesweep.js, brief2.js (8501).


## Map label gotcha
Two label tables: VPOS for alex/cairo/embaba/portsaid, SIDE/DY for luxor/aswan.
