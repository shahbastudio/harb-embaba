# Next run (1:26 AM) — state and queue

Live commit: **09c66c1**. Notes for whoever picks this up.

## Done this stretch
- Fire-rate regression found and fixed: `Math.min(delta, 40)` in GameScene.update slowed the
  whole sim on a slow frame. Now 100 ms, and the gun cooldown carries its overshoot, so fire
  rate is flat from 60 fps to 10 fps (measured 4.67 shots/s at every frame time; it was 1.83 at
  10 fps before). Rig: /tmp/pptr/dt2.js.
- No ground vehicles: GROUND_TO_AIR in game.js (truck>jet, dozer>copter, tank>bomber), escort
  parked (startEscort returns null), Luxor's escort mission replaced. Audit rig: /tmp/pptr/audit.js.
- Twelve named plates installed as assets/scenery/cities/{alex,said,cairo,giza,luxor,aswan}-{1,2}.webp.
  Pipeline: /tmp/install3.py (kerb align to row 681, tone match, push-back grade, 200 px wrap
  dissolve, plates.js rewrite). Each plate is a self-looping street, one per mission.
- Six stations, two missions each (12 in the chain), in missions.js, order Alexandria, Port Said,
  Cairo, Giza (إمبابة, plate giza), Luxor, Aswan.
- Map screen rewritten (src/scenes/map.js): outline, nodes, dashed route, selection, progress bar,
  mission cards. Seam stills rig: /tmp/pptr/loops.js.

## Queue, in the parent's order
1. **Map screen fixes** (first pass is in, parent has the still and knows it is rough):
   - node labels collide at the top (الإسكندرية over البحر المتوسط, القاهرة near الجيزة) —
     give each station a hand-placed label offset in a data table rather than the auto position.
   - the padlock renders as a boxed zero: the UI font has no emoji. Draw the lock with graphics
     (a small shackle arc plus a body rect) instead of a glyph.
   - locked labels too small/dim against the tan; bump size and add a shadow.
2. **Free station picker** from the normal start: all six stations playable immediately,
   difficulty still ramps, played stations keep their badge, missions inside a station stay in order.
   This needs a real change to the progress model: `missionProgress()` is a single linear
   counter, so playing Aswan before Alexandria would mark Alexandria's mission cleared.
   Plan: store a set of cleared missions in localStorage (`embaba.cleared` = ["alex:0", ...]),
   add `missionCleared(city, i)` / `setMissionCleared(city, i)` in missions.js, keep
   `missionProgress()` as the count for headers, set `canOpen = () => true` in map.js,
   a city's card is playable when it is the first uncleared in that city, and the "next"
   highlight is the first uncleared mission in chain order. Touch points: map.js (prog uses),
   end.js (where progress advances), brief.js (flat index for seen), screens.js result line.
3. **Briefing street map**: replace the 2x2 quadrant grid with real streets — thin road network
   with a few named arteries, dark blocks between, Nile as a solid band with a bank, landmark as a
   drawn icon plus name, districts as labelled areas, no quadrant frames. Optional: the station's
   own plate, darkened, as the ground texture under the roads.
4. Campaign flow stays untouched.

## Notes
- The parent judges stills closely and rejects anything that reads as cheap or AI. Send a still
  before the user sees a screen.
- Rig pattern: `python3 -m http.server 8473` in the project root, `node <script>` from /tmp/pptr,
  `pkill -f "http.server 8473"` after. Headless Chrome runs at 3-5 fps, so drive the sim with
  `g.update(t, delta)` in a loop when a test needs real time to pass.
