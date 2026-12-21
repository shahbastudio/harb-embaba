# State at commit e2a9902 (21 Dec 22:09) — live and verified

## Done and proven on the live link
- Freeze on every kill and on the lose screen: the 'boom' anim was created in Boot
  before the explosion sheet loaded, so it had 0 frames and play() threw inside the
  scene update. Now rebuilt on demand (GameScene.ensureBoomAnim / playBoom) with a
  tween fallback. Proof: copter/jet/bomber/tank kills, 50 s firefight (21 kills,
  0 errors), lose -> End, win -> End. Rig: /tmp/pptr/test2.js, testlive.js, play.js, win.js.
- Fullscreen: HUD 4th control (drawn corner icon), F key, Esc exits fullscreen first
  and only pauses when not fullscreen. iOS Safari has no page fullscreen (no-op).
- HUD controls now 4 with captions: إيقاف / مؤثرات / موسيقى / شاشة كاملة, gap 96 (88 small).
- Archive credit line removed from lose and win screens (end.js footer deleted).
- Phone pass: portrait rotate gate, bigger HUD icons and title plates under 560px height.
- No object leak in play: children 30-40, tweens 8-18, particles bounded over 50 s.

## Still parked (parent's instruction: do not do before the crash/fullscreen pass)
- Audio preload: assets/audio 2.0 MB / 79 files all in the boot preload. Plan:
  1) preload only Title + level 1 clips (~12), rest per level (sound-key guard exists);
  2) re-encode 69 sfx mono lower bitrate; 3) re-measure cold at 1 Mbps/300 ms and
  400 kbps/300 ms single-browser (rig /tmp/pptr/th3.js, env DOWN RTT LABEL CAP).
  Last live 1 Mbps reading: 92% on the loader at 60 s, 1.74 MB / 55 reqs.
- ZIP re-cut + fresh play video after he approves the look.
