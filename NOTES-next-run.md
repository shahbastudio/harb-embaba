# State, 2:02 AM Dec 22

Live: commit 868ccb3, https://shahbastudio.github.io/harb-embaba/
Push: `bash /tmp/push.sh` (rsync project -> /workspace/embaba-repo, commit, push main).

## Map (src/scenes/map.js) - approved by the parent
- Arabic-Indic numerals everywhere (local `arNum`), header "خلصت ٠ من ٦ مهام".
- Nile + delta widened (9 / 5.4 px) with a light core so it reads at 1x.
- Port Said: name east of node 2, fraction under it, lock after, all on land.
- Cairo below node 3; إمبابة to the RIGHT of node 4 (parent's call, do not move it).
- Lake Qarun deleted; Lake Nasser kept; legend carries both seas.
- Station label colours lifted for contrast on the tan land.

## Briefing (src/scenes/brief.js) - under review
- 6x4 street grid, roads 0x4a5f66, blocks 0x1b2830 / 0x1d3a2b (green zone), ground 0x101a20.
- District names sit in an open square at a cell centre (`quadCentre0`), never on a road;
  the green-zone district label is deliberately skipped (the street name carries it).
- Street name rides the road with a stroke halo - never a plate (a plate cut the road).
- Nile: lighter channel at the left edge, name is a flat legend entry in the bottom margin.
- Bottom margin strip holds: ادخل button, النيل chip + name, ٥٠٠ م scale bar, north arrow.
- Intel column is Arabic end to end; المكان (not المعلم), no الدرع row, bomber drawn as a
  flat vector flying wing with bombs under the wings (parent approved the silhouette).
- Mission line text lives in src/missions.js: "خلص الموجة التانية من غير ما تتضرب".

## Rig
python3 -m http.server 8473 in the project root, then from /tmp/pptr:
  mapdiag.js (map still, local)  maplive.js / brieflive.js (live stills)
  brief2.js (brief still, local) dt2.js (frame rate)
Kill the server by pid file: `kill $(cat /tmp/srv.pid)`.
Never `pkill -f "http.server 8473"` - it matches your own shell command and kills the call.
GitHub Pages serves assets with max-age=600: a fresh push can show the old build for a
few minutes. Wait ~90 s and re-capture before claiming a still is live.

## Open
- Parent has the briefing still; wait for his notes.
- Second Alexandria plate held at assets/scenery/cities/held/alex-3.webp, unwired.
