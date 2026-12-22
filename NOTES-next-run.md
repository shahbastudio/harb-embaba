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

## Title screen, pass of 10:12-10:20 (pushed 9a1d1bc)
- Best-score tag: number was T.f.h2 (30px) against a 15px label -> now 16px, tag narrowed 240 -> 214.
- "ابدأ من": bare text at y 562 sat on the kerb stripes and was clipped by the chip row -> own opaque
  plate at y 566 (capH 22, right-aligned to the row), chip row moved 598 -> 606.
- Locked street chips: the padlock glyph fell back to a small round mark that read as an Arabic zero
  ("٠ المنيرة"). Replaced with the word مقفولة in 10px under the street name, name 13px at y -8.
- 'spark' particle texture was NEVER created anywhere in src/. Every emitter (title sand, game fxSpark /
  fxEmber, the game.js:480 emitter) was drawing Phaser's green __MISSING box. Added sparkTexture() in
  core.js (radial white dot, 32px) and call it in boot.js next to grainTexture. This was the source of the
  "stray green marks" on the title backdrop. Gameplay FX changed as a side effect - check them once.

## Playthrough pass, reported 10:20 (no fixes yet, waiting on him)
1. Win card (scenes/screens SC.missionResult): primary كمّل on the LEFT, تاني on the RIGHT - inverted vs pause
   and the tank picker. Swap the two x offsets.
2. "MISSION 1" Latin banner at mission start; map + brief say المهمة ١. Same banner is used by the campaign.
3. HUD weapon cell at zero weapons: black pill, bolt icon at very low contrast -> reads dead.
4. Copy: "أسقط ٠ طيارات في ٦٠ ثانية" - zero takes the singular (٠ طائرة).

## Rig note for the campaign
Title -> Select transition took ~7-10 s in headless with a cold cache (queueGameAssets loader still running),
so a scripted Select.go() lands on a scene whose clock is not ticking and the delayedCall never fires.
Wait for getScenes(true) to contain 'Select' before calling go(), do not sleep a fixed 2 s.
livecheck5/6/7.js in /tmp/pptr show the failure mode.

## The four fixes, pushed f63b238 (10:23)
- screens.js missionResult: again x -130 (left), back x +130 (right) - primary on the right like pause.
- screens.js missionTitle: head is now 'المهمة ' + arNum(n), FONT_DISP 72px, same y -46. Was 'MISSION n' Latin.
- hud.js: this.megaZero text ('0', monospace 17px, #4e8f5c) at (857, 28); drawMega empty state draws a dim
  trough and returns early; bolt colour 0x6d7c6d at alpha 1 when off.
- missions.js: all 12 kill lines + their intel.obj spell the count (خمس / أربع / ست). 24 replacements.
  Every count in the 24 missions is 4, 5 or 6, so the plural was already correct - no 0/1/2/11+ case exists.
- The "٠" he saw was Arabic-Indic ٥ (a closed ring), not a live counter. Proof crop: /downloads/c-line.png.

## Load numbers (measured 10:22, local server, no GPU)
5.0 MB / 179 requests for a first visit; title ready at 14.8 s; first click landed after 13.6 s.
The scene change itself is a 340 ms timer - the wait is webp decode on a software renderer.
Offered to load the title street only and pull each level plate on demand. Waiting on his call.

## Rig gotcha
The mission banner lives in the HUD scene (hud.js emits hud:mission:title and SC.missionTitle is called with
the HUD scene), so HUD renders above the Game scene and a banner will draw over a missionResult card if you
fire the card from a harness while the intro banner is still up. Not a real-play overlap.

## All stations open, pushed ff1c067 (10:56)
He decided: every city playable from the first launch, only the missions inside a city gate.
- map.js: nextJob is now per city (nextIn(homeCity)); canOpen() always true; mission rows use
  isOpen = cleared || i===0 || cleared(i-1). Clicking a mission writes localStorage embaba.lastcity.
- map.js: homeCity = last played & unfinished -> started & unfinished -> first unfinished -> first.
- map.js: station order numbers 1..6 removed (they implied a sequence), legend key مقفولة removed.
- title.js: all five street chips open, locked branch + مقفولة word deleted; embaba.unlocked is now unused
  by the title (game.js still writes it).
- Progress storage unchanged: embaba.cleared is a set of "city:mission" keys, already independent per city.
- Verified fresh-progress render: 6 interactive station zones, alex panel 1 open / 2-4 locked. U1-map.png.
