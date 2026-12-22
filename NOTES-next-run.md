# Next run

## Pushed
- 6ba0a88 laser pickup fires a real laser: `laserbolt` texture, speed 2300, cd 95 ms, damage 3,
  hitbox 46x8, additive; reverts to art_shell on expiry with sfx_shielddown.
- 8cf0c45 armor capped at maxArmor (5) so state never exceeds the five pips the HUD draws.
- Live: https://shahbastudio.github.io/harb-embaba/

## Open with the parent
- Which voice clip should play on the laser pickup? `voice('megalaser')` (12.0 s) is wired now;
  other clips: atomictank 10.01, danger 7.68, gameover 7.68, levelcomplete 10.67, prepare 4.27,
  getready 3.84, waffle 1.06. Cannot hear them here. Do not invent audio.
- Campaign levels 2-5 (warraq, bashtil, attaba, munira) have no PLATES.stages entry, so buildWorld()
  falls to the vector world. Missions are all painted plates. Swapping in a plate = one entry in
  src/plates.js + a webp from tools/build_plate_stage.py.

## Test rigs (box workspace, /tmp/pptr)
- picks.js (port 8496): drops each pickup kind, drives over it, logs state, saves HUD crops to /downloads/Q-*.
- armor.js (8497): armor pips 2->3 and the full-armor cap case.
- lasercheck.js: laser texture/damage/revert assertions.
- play.js (8495): full playthrough, logs spawn/take to /tmp/shots/play.json.

## Map label gotcha
Two label tables: VPOS for alex/cairo/embaba/portsaid, SIDE/DY for luxor/aswan.
