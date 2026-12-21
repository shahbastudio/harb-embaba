#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حرب إمبابة — asset pipeline.

Takes the original 2005 game folder (as extracted from archive.org item
"7arp-embaba") and produces a tidy, web-ready asset folder:

  * every sprite that shipped as a colour image (jpg/gif) + a twin alpha mask
    ("name_.png") is merged into one clean transparent PNG.  The mask is
    greyscale: its luminance becomes the alpha channel.  No pixel of the
    original colour art is touched, redrawn or recoloured.
  * every frame-strip is copied as a horizontal / grid spritesheet and its
    frame size is recorded in assets/manifest.json, so the game code never
    has to guess.
  * backgrounds, UI art, sound effects, voice lines and the Love Theme are
    copied / re-encoded (ogg @96k) into the same tree.

Usage:  python3 tools/build_assets.py <path-to-7arp_Embaba-folder> [--out assets]
"""
import json
import os
import shutil
import subprocess
import sys
from PIL import Image

SRC_DEFAULT = "/tmp/emb2/7arp_Embaba/7arp_Embaba"

# name, source path (relative to Images/), frame width, frame height, mask
# frame width 0 == single image, no slicing.
SHEETS = [
    # --- player -----------------------------------------------------------
    ("tank",        "tank.png",                 80,  55, None),
    ("turret",      "gun.png",                  80,  50, None),
    ("tank_shadow", "tankshadow.png",           80,  20, None),
    ("tank_flame",  "tankflame.png",            80,  40, None),
    ("muzzle",      "muzzleflash.png",          50,  50, None),
    ("spark",       "spark.png",                20,  20, None),
    ("smoke",       "smoke.png",                40,  40, None),
    ("dust",        "sanddust.png",             40,  40, None),
    ("crater",      "crater.png",              250,  25, None),
    ("casing",      "casing.png",               10,  10, None),
    ("explosion",   "explosion.jpg",           160, 160, "explosion_.png"),
    ("tracks",      "tracks.png",              644,  17, None),
    # --- enemies ----------------------------------------------------------
    ("copter_small", "smallcopter.png",         90,  40, None),
    ("rotors",       "rotors.png",              70,  30, None),
    ("copter_big",   "bigcopter.png",          100,  60, None),
    ("blades",       "copterblades.png",       100,  50, None),
    ("bomber",       "bomber.png",             120,  44, None),
    ("deltabomber",  "deltabomber.png",        110,  36, None),
    ("superbomber",  "superbomber.png",        160,  43, None),
    ("jet",          "jetfighter.png",          80,  28, None),
    ("propfighter",  "propfighter.png",        280,  30, None),
    ("strafer",      "strafer.png",             85,  72, None),
    ("truck",        "truck.png",               90,  60, None),
    ("enemy_tank",   "enemytank.png",          100,  60, None),
    ("enemy_gun",    "enemygun.png",           100,  56, None),
    ("medcopter",    "medcopter.jpg",          100,  60, "medcopter_.png"),
    ("fatbomber",    "fatbomber.jpg",          200,  77, "fatbomber_.png"),
    # --- boss: the giant copter ------------------------------------------
    ("boss_body",    "hugecopter/hugecopter.jpg", 0, 0, "hugecopter/hugecopter_.png"),
    ("boss_turret",  "hugecopter/turret.png",   90,  40, None),
    ("boss_blades",  "hugecopter/copterblades.png", 100, 50, None),
    ("launcher",     "hugecopter/launcher.png", 40,  22, None),
    # --- projectiles / debris --------------------------------------------
    ("missile",      "missile.png",             30,  30, None),
    ("rocket",       "rocket.png",              26,  26, None),
    ("homing",       "homing.png",              84,  25, None),
    ("ironbomb",     "ironbomb.png",            30,  30, None),
    ("dumbbomb",     "dumbbomb.png",            26,  26, None),
    ("bigmissile",   "bigmissile.png",         300, 200, None),
    ("headmissile",  "headmissile.png",         40,  40, None),
    ("bigdebris",    "bigdebris.png",           80,  80, None),
    ("bombfrag",     "bombfrag.png",            20,  20, None),
    ("boulder",      "boulder.png",             48,  48, None),
    ("rock",         "rock.png",                 8,   8, None),
    ("bulletglow",   "bulletglow.jpg",         100,  20, None),
    # --- pickups / ui -----------------------------------------------------
    ("powerup",      "powerups.png",            32,  32, None),
    ("upgrade",      "upgrades.png",            72,  72, None),
    ("statusbar",    "statusbar.png",          640,  30, None),
    ("statuscovers", "statuscovers.png",       299,  28, None),
    ("danger",       "danger.png",             100,  82, None),
    ("milemarker",   "milemarker.png",          65, 101, None),
    ("dialog",       "dialog.png",              90,  90, None),
    ("button",       "button.png",              90,  30, None),
    ("btn_big",      "mainbigbtn.png",         110, 110, None),
    ("btn_small",    "mainsmallbtn.png",       120,  40, None),
    ("logo",         "LOGOmaster23 copy.jpg",    0,   0, None),
    ("insignia",     "largeinsignia.jpg",     2660, 170, "largeinsignia_.png"),
    ("armory",       "armory.jpg",               0,   0, None),
]
for i in range(1, 9):
    SHEETS.append((f"target{i}", f"target{i}.png", 56, 56, f"target{i}_.png"))
for i in range(1, 11):
    SHEETS.append((f"mission{i}", f"mission{i}.png", 0, 0, None))

BACKGROUNDS = [
    ("sky",     "Backgrounds/antagonistan_sky.jpg"),
    ("dunes",   "Backgrounds/antagonistan_bg.jpg"),
    ("ground",  "Backgrounds/antagonistan_ground.jpg"),
    ("sky2",    "Backgrounds/antagonistan_bg2.jpg"),
    ("oasis",   "Anims/Antagonistan/oasis.jpg",   "Anims/Antagonistan/oasis_.gif"),
    ("pyramid", "Anims/Antagonistan/Pyramid.gif", "Anims/Antagonistan/Pyramid_.gif"),
    ("tents",   "Anims/Antagonistan/bedouin-tents.gif", "Anims/Antagonistan/bedouin-tents_.gif"),
]

UI_SCREENS = [
    ("title",    "title.jpg"),
    ("mainmenu", "mainmenu.jpg"),
    ("map",      "map.jpg"),
]

SFX = """tankfire tankfire1 tankfire2 tankfire3 tankfire4 bullethit smallexplode
bigexplode enemyfire enemytankgun powerup alert meteor bosslaser bossblast
nukeblast star upgrade shielddown laser flak diesel earthquake thunder airraid
reinforcements Swoosh buttondown buttonup denied statbeep mapover orbhit
sparking shorting chain deflect bombfall bigthud jetdive smallmissile missile
statichit staticshot stats robotsmash robotlaser tractorbeam energyfire
megalaser megaup1 megaup2 megaup3 megaup4 satlaser sat1 sat2 sat3 speedup
longkey shortkey airbrake airmine boltcharge gunpowerup laserpowerup pupcopter
shieldup bosscopter rocket""".split()

VOICE = ["v_getready.WAV", "v_prepare.WAV", "v_danger.WAV", "v_levelcomplete.WAV",
         "v_gameover.WAV", "v_megalaser.WAV", "v_atomictank.wav", "v_waffle.ogg"]

VOICE_OUT = {
    "v_getready.WAV": "getready", "v_prepare.WAV": "prepare", "v_danger.WAV": "danger",
    "v_levelcomplete.WAV": "levelcomplete", "v_gameover.WAV": "gameover",
    "v_megalaser.WAV": "megalaser", "v_atomictank.wav": "atomictank",
    "v_waffle.ogg": "waffle",
}


def mask_to_alpha(path):
    """The masks are RGBA with a constant alpha and the real mask in the
    colour channels, or plain greyscale.  Either way: luminance -> alpha."""
    im = Image.open(path)
    if im.mode in ("RGBA", "LA") and im.getchannel("A").getextrema() != (255, 255):
        return im.convert("RGBA").getchannel("A")
    return im.convert("L")


def load(name, src):
    p = os.path.join(src, "Images", name)
    if not os.path.exists(p):
        return None
    return Image.open(p)


def merge(colour_path, mask_path):
    col = Image.open(colour_path)
    mask = mask_to_alpha(mask_path)
    if mask.size != col.size:
        mask = mask.resize(col.size, Image.LANCZOS)
    out = col.convert("RGBA")
    out.putalpha(mask)
    return out


def ogg(src, dst, bitrate="96k", mono=False):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-c:a", "libvorbis",
           "-b:a", bitrate, "-ar", "44100"]
    if mono:
        cmd += ["-ac", "1"]
    cmd += [dst]
    subprocess.run(cmd, check=True)


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else SRC_DEFAULT
    out = "assets"
    if "--out" in sys.argv:
        out = sys.argv[sys.argv.index("--out") + 1]
    for sub in ("sprites", "sheets", "bg", "ui", "audio/sfx", "audio/voice", "audio/music"):
        os.makedirs(os.path.join(out, sub), exist_ok=True)

    manifest = {"project": "حرب إمبابة — browser remake",
                "source": "archive.org item 7arp-embaba (حرب امبابة, 2005)",
                "note": "colour art is untouched; the twin '_' image supplies the alpha mask",
                "sheets": {}, "images": {}, "backgrounds": {}, "ui": {},
                "audio": {"sfx": [], "voice": [], "music": []}}

    # ---- sprites ---------------------------------------------------------
    for name, rel, fw, fh, mask in SHEETS:
        p = os.path.join(src, "Images", rel)
        if not os.path.exists(p):
            print("  !! missing", rel)
            continue
        if mask:
            img = merge(p, os.path.join(src, "Images", mask))
        else:
            img = Image.open(p)
            if img.mode in ("P", "LA", "L"):
                img = img.convert("RGBA")
            elif img.mode == "RGB":
                img = img.convert("RGBA")       # no mask twin: keep opaque
        dst = os.path.join(out, "sheets", name + ".png")
        img.save(dst)
        entry = {"file": f"sheets/{name}.png", "w": img.width, "h": img.height,
                 "source": rel}
        if mask:
            entry["alpha_mask"] = mask
        if fw:
            entry["frame_w"], entry["frame_h"] = fw, fh
            entry["cols"] = img.width // fw
            entry["rows"] = img.height // fh
            entry["frames"] = entry["cols"] * entry["rows"]
            if img.width % fw or img.height % fh:
                print(f"  !  {name}: {img.width}x{img.height} is not a clean "
                      f"{fw}x{fh} grid")
        manifest["sheets"][name] = entry

    # ---- backgrounds -----------------------------------------------------
    for item in BACKGROUNDS:
        name, rel = item[0], item[1]
        mask = item[2] if len(item) > 2 else None
        p = os.path.join(src, "Images", rel)
        if not os.path.exists(p):
            print("  !! missing", rel)
            continue
        if mask:
            img = merge(p, os.path.join(src, "Images", mask))
            dst = os.path.join(out, "bg", name + ".png")
            img.save(dst)
        else:
            img = Image.open(p).convert("RGB")
            dst = os.path.join(out, "bg", name + ".jpg")
            img.save(dst, quality=92)
        manifest["backgrounds"][name] = {"file": os.path.relpath(dst, out),
                                         "w": img.width, "h": img.height,
                                         "source": rel}

    # ---- ui screens ------------------------------------------------------
    for name, rel in UI_SCREENS:
        p = os.path.join(src, "Images", rel)
        img = Image.open(p).convert("RGB")
        dst = os.path.join(out, "ui", name + ".jpg")
        img.save(dst, quality=92)
        manifest["ui"][name] = {"file": f"ui/{name}.jpg", "w": img.width,
                                "h": img.height, "source": rel}

    # ---- audio -----------------------------------------------------------
    snd = os.path.join(src, "Sounds")
    for s in SFX:
        p = os.path.join(snd, s + ".ogg")
        if not os.path.exists(p):
            print("  !! missing sfx", s)
            continue
        ogg(p, os.path.join(out, "audio/sfx", s + ".ogg"))
        manifest["audio"]["sfx"].append(s)
    for v in VOICE:
        p = os.path.join(snd, v)
        if not os.path.exists(p):
            print("  !! missing voice", v)
            continue
        ogg(p, os.path.join(out, "audio/voice", VOICE_OUT[v] + ".ogg"),
            bitrate="80k", mono=True)
        manifest["audio"]["voice"].append(VOICE_OUT[v])
    ogg(os.path.join(src, "Music", "LoveTheme.ogg"),
        os.path.join(out, "audio/music/love-theme.ogg"), bitrate="112k")
    manifest["audio"]["music"].append("love-theme")

    with open(os.path.join(out, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)

    tot = sum(os.path.getsize(os.path.join(dp, f))
              for dp, _, fs in os.walk(out) for f in fs)
    print(f"\n{len(manifest['sheets'])} sheets, {len(manifest['backgrounds'])} "
          f"backgrounds, {len(manifest['audio']['sfx'])} sfx, "
          f"{len(manifest['audio']['voice'])} voice lines  ->  "
          f"{tot/1048576:.1f} MB in {out}/")


if __name__ == "__main__":
    main()
