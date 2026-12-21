# لعبة حرب امبابة — نسخة المتصفح

A browser remake of the 2005 Arabic game **حرب امبابة** (a Heavy Weapon Deluxe mod), built with Phaser 3. Front-end only: no server code, no accounts, no network calls.

## Run it

The game needs to be served over HTTP (the audio and asset files are fetched, so opening `index.html` from the file system will not work).

macOS / Linux:

```bash
./run.sh
```

Windows: double-click `run.bat`.

Or by hand, from this folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | `A` / `D` or `←` / `→` | drag the stick on the left |
| Aim | mouse | the same stick, in any direction |
| Fire | left mouse button or `Space` | the round fire button on the right |
| Pause | `Esc` or the pause button | the pause button |

Best score is kept in `localStorage` under `embaba.best`.

## What is in here

```
index.html            entry point
css/style.css         page shell, Arabic font faces, loading splash
lib/phaser.min.js     Phaser 3.90.0
src/core.js           constants, palette, texture helpers, the "juice" system
src/art.js            procedural textures (particles, gradients, khayamiya tile)
src/ui.js             the design system: colour + type + spacing tokens, panel/button/badge
src/scenes/boot.js    loading screen, asset loading, mirrored + derived textures
src/scenes/title.js   title screen
src/scenes/game.js    the level: player, enemies, boss, waves, parallax world
src/scenes/hud.js     in-game HUD, pause overlay, touch controls
src/scenes/end.js     results screen
assets/               built atlases, scenery layers, vehicles, sfx, voice lines, fonts
tools/                the scripts that built the assets from the original 2005 files
assets/scenery/*.svg  the level art, authored as vector at 1280x720 design units
```

## The art

Every background layer is vector-authored at 1280x720 design units and exported at 3x, so it stays clean on a retina display. The level is a researched reconstruction of **ميدان إمبابة** in Giza: the iron swing railway bridge (كوبري إمبابة), the Nile, grain silos, dense shaabi blocks with laundry and satellite dishes, and a street of shopfronts, ahwa tables, market stalls and tuk-tuks.

Sprites (tank, gunship, jet) are redrawn vectors that keep the original silhouettes.

## Rebuilding the assets

`tools/` holds the build scripts. They expect the original 2005 game folder at `/tmp/emb2/7arp_Embaba/7arp_Embaba` (extracted from `7arp_Embaba.rar`):

```bash
python3 tools/build_assets.py     # sprites, sfx, voice lines, music -> assets/
python3 tools/build_scenery.py    # level-one scenery -> assets/scenery/
python3 tools/build_vehicles.py   # tank / helicopter / jet -> assets/vehicles/
```

`tools/build_scenery.py` writes SVG. To turn it into PNGs you need a browser-based rasteriser (`/tmp/pptr/render_svg.js` in the build environment used puppeteer-core), or open the SVGs and export at 3x.

## The five stages

The original game's stage list is kept, and each stage is a different real place with its own layers:

| # | Stage | What you see |
| --- | --- | --- |
| 1 | ميدان إمبابة | the iron swing bridge over the Nile, grain silos, red-brick blocks, a street of shops and tuk-tuks |
| 2 | الوراق | the river island: feluccas, fishing boats, low plaster houses, palms, reeds |
| 3 | بشتيل | the rural fringe: railway embankment with a passing train, irrigation canal, farmland, mud-brick walls, a donkey cart |
| 4 | العتبة | downtown: tall facades with iron balconies, rooftop billboards, tram wires, bookshops, vendors |
| 5 | المنيرة | the dense market street: brick blocks, laundry lines, water towers, fruit stalls, butchers |

Clear a stage's boss and the next stage loads with your score carried over.

Each stage has its own four waves, named after its own landmarks, and its own enemy mix: the island is air-heavy, the rural road is ground-heavy with tanks, downtown comes at you with jets, and the market throws everything at once. Clear a stage and a results card shows the stage, your score and kills, with a button to carry on (it advances by itself after eight seconds if you do not press it).

## Known gaps

- The results card is the only per-stage screen; there is no per-stage best score.
- The touch stick is a fixed ring in the corner. Touch input itself is free: the left half of the screen steers, the right half fires.

## Note on the renderer

The build machine had no GPU, so captures were recorded with Phaser's canvas renderer (`index.html?r=canvas`). On normal hardware the game uses WebGL automatically and the live tint effects are active. `?rs=1.5` renders at 1.5x for hi-dpi screens.
