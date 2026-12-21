# next run

## live
six stations, one long street each (owner-baked joins), one mission per station.
map: Nile + delta + Nasser + Qarun, sea gradient, labels beside own node.

## queue
1. free station picker: per-mission cleared set in localStorage instead of the
   linear missionProgress() counter, so a station can be replayed and any
   cleared station can be re-entered.
2. briefing street map (src/scenes/brief.js still draws the 2x2 quadrant grid):
   real streets, thin road network with named arteries, dark blocks, Nile band
   with a bank, drawn landmark icon, districts as labelled areas.
3. Alexandria label still sits on the coast shadow; Mediterranean name is in the
   key row now (keep it there).
4. optional: owner may send a seventh Alexandria plate to replace the 340 px
   dissolve ghost past Stanley Bridge.
