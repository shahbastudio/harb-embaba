# State, 3:34 AM Dec 22
Live: https://shahbastudio.github.io/harb-embaba/  pushed 2a2e515 (Pages caches 10 min).
Push: `bash /tmp/push.sh` (rsync project -> /workspace/embaba-repo, commit, push main, prints hash).

## Done and pushed this run
- a21b11b  win poster threw "retry is not defined" and froze the canvas at the end of the
           campaign; SC.win now defines retry. Verified: End scene renders, R retries.
- d99cd94  the parent's six items from the status-pass stills:
  1. HUD mega cell: was "M1"/"M2" (mega weapon tier, not music). Now a bolt + a bar that
     drains while armed (hud.js drawMega, game.js weaponDur).
  2. One numeral system: arNum lives in core.js and fmtScore converts, so HUD score, win/lose
     posters and the menu chip are all Arabic-Indic. Score is unpadded (six Arabic-Indic
     zeros read as six dots).
  3. Boss label: no band; الزعيم on the sky at 36 px, stroke 7.
  4. Boss bar: dark sunk track + inset fill (624 of 636).
  5. رقم قياسي stamp: inside the poster at (cw/2-84, 40), r=44.
  6. Win poster: cw 860 / ch 272, stats centred at -46, hazard top+bottom, olive rails left
     and right, stamp in the space at the right.
  7. Touch controls at full contrast; stick dot was 36 px off-centre, now 132.
- Street plan (brief.js): blocks cut on one corner, ~1/3 get an alley or courtyard, roads
  have kerb lines both sides plus a centre dash that skips junctions (0.5 arterial / 0.2 other).

## Verified by rig this run
boss fight, slow-mo kill (tweens 0.22), stage-clear plate, win poster, best score on the menu,
touch stick/fire on an emulated phone, arrows/A/D/P/Esc/M/R keys, all 8 voice clips cached and
v_danger firing at the boss. Rigs: /tmp/pptr/status6.js, status6m.js, status6k.js, winfix.js,
fix6.js, fix7.js (local http server on 8477-8482 inside each script).

## Street plan queue (after d99cd94)
- 0b91ff9 readout cells back to Latin on the seven-segment face (score, mission counts,
  score pops). Panels, posters, map, prose stay Arabic-Indic. The UI face has no
  Arabic-Indic glyphs; do not put Arabic-Indic in the LED/readout cells.
- 7a438f3 kerbed roundabout where the two arterials cross.
- 816b1ce island ring one step off the ground, corniche along the east bank, and a name on
  the vertical arterial (beside the road with a leader, named after its own quadrant -
  never the landmark street, which caused a duplicate المعز first time).

## After the plan queue (all pushed)
- b7437f7 briefing plan: objective marker on the road it names (no drop shadow), clean ground
  reserved behind the vertical street label, ONE named street per station (the landmark) so no
  label repeats a district name. Do not invent street names.
- 6b46336 intel column helper off system monospace onto FONT_UI; measured every text object in
  the column on all six stations, no clipping.
- Live sweep (shahbastudio.github.io/harb-embaba) on b7437f7: map, six briefings, mission, win
  card, R retry, touch at 844x390 - zero page errors. Rig: /tmp/pptr/livesweep.js.

## Map label fix (last item of the night)
- 2a2e515 station 4 (embaba) label/fraction/lock moved below the ring on the land side.
  The map has TWO label tables: VPOS (alex, cairo, embaba, portsaid) and SIDE/DY (luxor,
  aswan). Fixing SIDE alone did nothing - change VPOS for station 4.
  Verification: read each label's bounds from the scene, sample the rendered pixels; water
  under all six names and all six fractions = 0%.

## Open
- Parent has the six fixes and the street-plan crop; awaiting his notes.
- Briefing intel column uses fontFamily 'monospace' and falls back to a serif Arabic face in
  headless captures. If the parent flags it, switch that column to FONT_UI.
- Second Alexandria plate still held unwired at assets/scenery/cities/held/alex-3.webp.
