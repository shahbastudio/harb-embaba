# State at commit 50eb032 (21 Dec 22:47) — live

## Done and proven on the live link
- Freeze on every kill / on lose: 'boom' anim created empty in Boot before its sheet
  loaded -> play() threw inside the scene update. Fixed (ensureBoomAnim/playBoom + fallback).
- Slow-line hang (the phone freeze): Title.music() called sound.add('mus_love-theme')
  before decode -> "audio key not found in cache" thrown out of scene create -> the
  render loop died with the loader on screen. Fixed: wait/retry until the key exists,
  plus a 1.2 s frame-counter watchdog in main.js that restarts game.loop if it stalls.
- Fullscreen (HUD 4th control + F, Esc exits then pauses), 4 named HUD controls,
  pause overlay owns the music switch (HUD music icon hides while paused).
- Archive credit line removed from lose/win. Instagram handle beside his name (d42b112).
- Audio: sfx trimmed 69 -> 22 used clips (204 KB vs 622 KB), mono 40k re-encode,
  voice 44k mono. audio dir 2.0 MB -> 1.5 MB.
- Load, live, single browser cold: 1 Mbps/300ms -> title 15.8 s, playable 27.6 s,
  2.63 MB / 260 reqs. 400 kbps/300ms -> 23.2 s / 35.3 s. (Before: hung, never reached.)

## Owed
- Full play video through the boss kill. Rig /tmp/pptr/liverec3.js sets g.firing=true
  but kills stay 0 on the live page (works on the local server, /tmp/pptr/play.js).
  Next: drive with real pointer input (mouse.down + aim) or find what resets firing
  when the scene starts. Partial clip: /downloads/embaba-full.mp4 (93 s, to the boss).
- ZIP: project is 61 MB > 20 MB attachment cap. Offered the GitHub archive link
  https://github.com/shahbastudio/harb-embaba/archive/refs/heads/main.zip
  Slim option needs approval: drop stages or convert stage art to WebP.
