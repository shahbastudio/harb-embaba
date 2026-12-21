
## Next run, in the parent's order (2:00 AM)

1. SHOOTING REGRESSION - FOUND AND FIXED (measurement, not a diff). The fire path
   was identical to 3aaa1c2; the cause was the frame clamp in GameScene.update:
   `Math.min(delta, 40)` made a slow frame slow the whole sim. The heavier plates
   dropped his phone's fps and the gun went with it. Measured shots/sec at fixed
   frame times, old clamp 40: 16.6ms 4.67 | 50ms 3.83 | 100ms 1.83 | 200ms 1.00.
   After the fix (clamp 100 + cooldown carries its overshoot): 4.67 at every frame
   time down to 10 fps. Rig: /tmp/pptr/dt2.js (calls g.update with synthetic deltas).
2. GROUND VEHICLES OUT - DONE (7f32923). GROUND_TO_AIR in game.js redirects every
   ground spawn to air (truck>jet, dozer>copter, tank>bomber); mission objectives and
   ENEMY INTEL speak of aircraft on all six stations. Escort/ambulance is not in any
   live mission.
3. FREE STATION PICKER from the normal start: all six stations playable immediately,
   difficulty still ramps, played stations keep their badge, missions inside a
   station stay in order.
4. MAP SCREEN REBUILD ("حسن ui الخريطة كتير"): real Egypt outline, city nodes on
   their real coordinates, clear selected state, station name + progress at a glance,
   ordered path between stations, locked/played/unplayed distinct without colour
   alone, same typography as the rest. Send the parent a still BEFORE he sees it.
5. BRIEFING MAP: still a debug view (2x2 quadrants with grey rectangles). Draw a
   street map: thin road network with a few named arteries, dark blocks between,
   Nile as a solid band with a bank, landmark as a drawn icon + name, districts as
   labelled areas with no quadrant frames. Optional: the station's own plate,
   darkened and desaturated, as the ground texture underneath.
6. Campaign flow stays untouched.

State: live commit eb6789b. Six stations, twelve plates (webp ~450KB each), plates
alternate + mirror with kerb alignment (PLATES.stages[*].offsets). MISSION_SPARE in
missions.js holds Giza's other four missions. Rig: /tmp/pptr/plates2.js <cityIndex>
<tag> captures a brief + two run stills for one city.
