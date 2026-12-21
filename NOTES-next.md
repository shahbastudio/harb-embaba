# State at commit 0de1c6b (21 Dec 23:18) - live, skins stood down

## Current state
- The tank picker is OFF the play path: Title.startGame -> Game directly.
- No skin texture loads: Boot only loads assets/skins/* when window.SKINS_APPROVED is set.
  Verified on the live link: 0 requests for assets/skins, 0 skin textures in cache,
  hull texture = art_tank_hull.
- SelectScene (src/scenes/select.js) is present but dormant; SKINS array inside it.

## When the user's own tank art arrives
1. Drop files into assets/skins/<key>.webp (+ <key>_turret.webp if he supplies turrets).
2. Set window.SKINS_APPROVED = { key: true, ... } in index.html or main.js.
3. Put the SKINS array in select.js in his order with his names.
4. Restore the hook: Title.startGame -> scene.start('Select').
5. Game.buildPlayer already swaps the hull/turret texture via skinTexture().

## Ask him for
- side view facing right, transparent PNG, hull bottom edge on the canvas bottom
- same proportion as the original (381x122 hull) or any size, we scale
- separate turret image if the turret moves independently (the game rotates it)

## Everything else live and verified tonight
freeze fix, slow-line hang fix, loop watchdog, fullscreen+Esc, 4 named HUD controls,
pause owns the music switch, archive credit removed, Instagram link, phone layout,
audio trim (1 Mbps: title 15.8 s, playable 27.6 s), pickups fixed.

## Still owed
- full play video through the boss kill (rig issue: firing flag does not take on the
  live page; use real pointer input)
- ZIP over the 20 MB attachment cap, GitHub archive link offered

## 2026-12-21 23:40 — his three tanks shipped
- Commits: 61e3fa9 (kitty/batman/spider wired, pivots from his meta.json), 9cef01b (first card shows the 2005 hull instead of an empty plate).
- assets/skins/: kitty/batman/spider + _turret webp q95, 133 KB total. Old eight rejected skins removed from the repo.
- select.js: SKINS = default(الأصلي ٢٠٠٥) / kitty / batman / spider; default card uses art_tank_hull.
- game.js buildPlayer: registry 'skin' -> skin_<k> hull + skin_<k>_turret with setOrigin(px/w, py/h).
- Live check: hull skin_kitty, turret skin_kitty_turret, origin 0.082/0.577, turret ang -0.232 toward aim, tankY 654.8 (default 653.5), 0 page errors.
- Proofs: /downloads/PK2.png (picker), U-{kitty,batman,spider}-{right,up}.png, S-default-right.png.
- Still open: boss-kill video (firing flag does not take on the live page); ZIP held until he approves the look.
- 23:45 boss clip captured on the live page: /downloads/boss-kill.webm (33 s, 2.3 MB). Rig /tmp/pptr/bossrec3.js holds the real mouse button down (the old rig set g.firing, which pointerup cleared), calls g.startBoss() and forces bossHP=6 so the kill lands inside the capture window. Headless captureStream only emits ~2 fps, so the clip is choppy: proof of the boss fight and the kill, not a smooth trailer.

## 2026-12-22 00:07 — live 3aaa1c2: boards, auto-advance, retry, ramp, unlocks
- Boards: mirrored half painted at x+W in native coords then scaled again -> off-panel
  and doubled (سوق المنيرة); stage 1 painted before the join cross-fade -> ghosted
  (صيدليات العزبي). Now laid out on the finished loop in design coords, mirrored at
  2W-x, 16px min gap + wrap check (B.lay_boards / B.paint_design).
- Stage clear: names next street, no button, 2700 ms, then advanceStage(); score,
  kills and runTime carried through scene.restart.
- Lose: one button جرب تاني -> scene.start('Game', {level, score, kills, time}); R key same.
- DIFF table in game.js: hp/speed/gap/fire/boss per stage. Stage 1 = 11 aircraft, boss 60.
- Unlock: localStorage 'embaba.unlocked' written in winLevel; Title.buildStagePicker chips.
- Measured: stage 1 bot (perfect aim, armor 99) reached boss 5/60 hp at 21.8 game seconds.
- OPEN: timed runs for stages 2-5; locked-chip test on a clean profile; boss clip still owed
  as a real run; ZIP held until he approves the look.
- Rig note: headless Chrome at 1280x720 runs ~4.5 fps; use ?rs=0.5 (38 fps) for real-time work,
  and judge durations in g.time0 (game seconds), never wall clock.

## 2026-12-22 00:30 — missions became a second game mode (map screen designed)
Direction changed: missions are NOT in-run campaign objectives. They are a mode
chosen from the title: الحرب / المهمات / الدبابة. Map of Egypt, cities as nodes,
missions unlock strictly in order, cities unlock in order, progress saved separately
from the campaign. Cities are art-gated (he draws a street plate per city).

State on disk (NOT pushed; live is still commit 3aaa1c2):
- src/scenes/map.js — the map screen, design pass. Registered in main.js + index.html
  but NOT reachable from the title yet (no doors). Screenshot: /downloads/MAP-design.png.
  Cities/missions are data lists at the top of the file; projection is aspect-true.
- assets/vehicles/ambulance.webp — his ambulance (267x118) + boot.js loads it as v_ambulance.
- wip/game.js, wip/hud.js, wip/screens.js — the in-campaign mission system I built and
  then pulled back out of the campaign (per his direction). Reusable in the mission
  runner: MISSIONS table, kill/clean/escort logic, SC.missionCard, SC.missionTracker.
- Campaign src/scenes/game.js + hud.js are back to the committed (live) versions.

Verified before pulling it: escort spawns 151x67 at the tank ground line (y 656 vs 655),
one layer behind the tank, 3 hits fails the objective, crossing completes it and grants
the reward, additive light-bar pulse needs no new art. Kill mission resolved at 6/6.
Clean-wave logic untested end to end (my test damaged the wrong wave).

Next: (1) doors on the title, (2) mission runner scene reusing GameScene with a single
objective, (3) 5 Embaba missions, (4) mission save state separate from campaign.
Awaiting his call on: map art (mine vs his plate) and markers-on-map vs the column.

## 00:47 — HUD rebuilt, briefing, missions live (commit ecb1801)

Live: https://shahbastudio.github.io/harb-embaba/  (pushed 3aaa1c2..ecb1801)

Built and verified this round
- `src/hudkit.js` (new): chrome plate texture, riveted separators, black slots,
  7-segment LED strings, tank glyph, radiation trefoil, ridge profile.
- `src/scenes/hud.js` rewritten around one full-width strip: score LED / lives
  tanks / mountain progress + flag + needle / M1-M2 / armour pips / MENU pill;
  nuke trefoils bottom-left; score pops. Old panels, armour bar, combo chip,
  best chip and the four icon buttons are gone.
- game.js: `lives = 3` (spend a tank at 0 armour, armour refills), `nukes`
  charges (atomic pickup loads, N or trefoil fires), `stageProgress()`,
  `hud:pop`, `hud:mission:title`.
- `src/scenes/brief.js` (new): map/briefing screen between map and mission,
  `embaba.briefed` for skip-on-tap after the first view.
- `SC.missionTitle` in screens.js; map now starts `Brief`, not `Game`.
- index.html loads hudkit.js + scenes/brief.js; main.js registers BriefScene.

Plates received (saved, NOT wired yet)
- assets/scenery/cities/{alex,aswan,giza,luxor}-{1,2}.png, all 2172x724.
- Next: two plates per station, alternate as the level scrolls (or one per
  wave), mirror rather than repeat, keep the mirror seam off a shop sign.
  `plates.js` owns layer keys; a station's plates should be data.

Known harness quirk
- Headless Chrome runs the game at ~3 fps (dt clamp), so rigs cannot wait for
  waves; stage enemies with `g.spawnEnemy(type, side)` + reposition, or force
  `g.stageProgress`. Real browsers are fine.

Open
- Missions for Alexandria/Aswan/Luxor (data only, once plates are wired).
- Lives = 3 is a difficulty change; parent may want a different number.
