# State at commit ac52676 (21 Dec 23:13) — live

## Done
- Pickups fixed (0bf8181): tankHit loses its body at runtime so the overlap never
  fired; now GameScene.updatePickups collects on distance. Verified live on all
  four drop types from four tank positions.
- Tank select (ac52676): SelectScene between Title and Game, 8 skins from the same
  hull art (assets/skins/<key>.webp + <key>_turret.webp, 227 KB total), remembered
  in localStorage embaba.skin, applied in Game.buildPlayer via skinTexture().
- Earlier tonight: freeze fix, slow-line hang fix (music-before-decode throw),
  loop watchdog, fullscreen + Esc, 4 named HUD controls, pause owns music switch,
  archive credit removed, Instagram link, phone layout, audio trim + numbers.

## Owed / next
- Full play video through the boss kill. Rig /tmp/pptr/liverec3.js sets
  g.firing=true but kills stay 0 on the LIVE page (works locally: /tmp/pptr/play.js).
  Suspect the scene resets firing on start; drive it with real pointer input instead.
- ZIP: 61 MB > 20 MB cap. Offered the GitHub archive link.
- Waiting on him: which of the 8 skins to keep.
- Optional: dress the picker with the street plate; polish kitty/web skins.
