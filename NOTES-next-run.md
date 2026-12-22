# Next run

## Pushed (4ba3de5 latest)
- Campaign stages 2-5 now draw the owner's painted plates: warraq=s2, bashtil=s3, attaba=s4, munira=s5,
  each a single whole plate from assets/scenery/plates/sN/flat.webp (scale 1, top 0, height 720, scroll 1.0).
- Stage 1 (embaba) back on its five-band set: assets/scenery/plates/{far,blocks,street,ground,foreground}.webp
  with manifest.json values (parallax 0.16/0.32/0.72/1/1). The إمبابة mission station still uses giza on purpose
  (missions.js plate: 'giza').
- s3 flat.webp patched: source art's rocky bottom edge filled with road tone (588 KB).
- plates.js now has 11 stage keys: alex, portsaid, cairo, giza, luxor, aswan (missions) + embaba, warraq,
  bashtil, attaba, munira (campaign).

## Open with the parent
- Munira's plate has a faint light patch along the very bottom edge (source art's own foreground edge).
  Offered to smooth it; awaiting his call.
- Pairing caveat already reported: stage4 = العتبة but the picture shows Cairo Tower + Nile corniche (العتبة is inland).
- Laser pickup voice line: still `voice('megalaser')` (12.0 s). Clip list and durations were sent; awaiting his pick.

## Regenerating plates (careful)
tools/build_plate_flat.py rewrites src/plates.js from embaba + s2..s5 only, which DROPS the six city plates the
missions use. If you re-run it, re-apply the city entries (git show 4ba3de5:src/plates.js) before pushing.
The _work raw PNGs for stages 2-4 are bottom crops; stage5_work is not a plain crop.

## Test rigs (box workspace, /tmp/pptr)
- render.js (port 8498): LV=0,1,2,3,4 -> starts each campaign level, logs plate/layer info, writes
  /downloads/R-stage{n}.png and a moved frame R-stage{n}b.png.
- picks.js (8496), armor.js (8497): pickup verification with HUD crops in /downloads/Q-*.
- lasercheck.js, play.js (8495).

## Map label gotcha
Two label tables: VPOS for alex/cairo/embaba/portsaid, SIDE/DY for luxor/aswan.
