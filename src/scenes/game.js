/* ==========================================================================
   the level — one street, one tank, one boss
   ========================================================================== */
'use strict';

const ENEMY = {
  copter: { sheet: 'v_heli', scale: 1.55, hp: 2, score: 100, speed: 190, air: true },
  bomber: { sheet: 'v_bomber', scale: 1.75, hp: 3, score: 150, speed: 120, air: true },
  tank:   { sheet: 'enemy_tank', scale: 3.4, hp: 5, score: 200, speed: 62, air: false },
  jet:    { sheet: 'v_jet', scale: 1.7, hp: 2, score: 130, speed: 420, air: true },
  // the original's other two ground units (data/craft.xml: TRUCK, DOZER)
  truck:  { sheet: 'truck', scale: 2.6, hp: 4, score: 150, speed: 74, air: false, groundDy: 46 },
  dozer:  { sheet: 'dozer', scale: 2.4, hp: 6, score: 0, speed: 104, air: false, groundDy: 44, ram: true }
};

/* The spawn table follows the original 2005 build's own wave data
   (data/waves.xml in the archive), not a schedule of our own. The original has
   ten levels; we have five stages, so each stage takes the roster of the
   original level at twice its number minus one:

     stage 1 ميدان إمبابة  <- level 1  aircraft only
     stage 2 الوراق        <- level 3  + Power truck (first ground unit)
     stage 3 بشتيل         <- level 5  copters, bombers, truck
     stage 4 العتبة         <- level 7  + T-63 tank
     stage 5 المنيرة        <- level 9  + bulldozer

   In the original: trucks first appear in level 3, tanks in level 7, dozers in
   level 9. Nothing ground-based shows up before its original level. */

// stage 1 = the original's level 1: SMALLJET, PROPFIGHTER, BOMBER. Air only.
const WAVES = [
  { name: 'الموجة ١ — كوبري إمبابة', spawn: [['jet', 'right', 0], ['jet', 'left', 600],
      ['bomber', 'right', 1200]] },
  { name: 'الموجة ٢ — شارع ترعة السواحل', spawn: [['bomber', 'right', 0], ['jet', 'left', 600],
      ['jet', 'right', 1200], ['bomber', 'left', 1800]] },
  { name: 'الموجة ٣ — محطة التروللي', spawn: [['jet', 'right', 0], ['bomber', 'left', 600],
      ['jet', 'left', 1200], ['jet', 'right', 1800]] }
];

/* Difficulty ramp, one row per stage. Everything that makes a stage harder lives
   here so the numbers can be read and changed in one place:
     hp    enemy health multiplier (base hp: jet 2, copter 2, bomber 3, truck 4,
           tank 5, dozer 6)
     speed enemy speed multiplier (base: jet 420, copter 190, bomber 120,
           dozer 104, truck 74, tank 62)
     gap   multiplier on every spawn time in the wave table, so a later stage
           puts the same roster on the street with less air between it
     fire  multiplier on the gap between an enemy's shots (lower = shoots more)
     boss  the boss's health for that stage
   Stage 1 is the gentle one: 11 enemies, all aircraft, and a 60 hp boss. */
const DIFF = {
  embaba: { hp: 1.00, speed: 1.00, gap: 0.85, fire: 1.00, boss: 60 },
  warraq: { hp: 1.15, speed: 1.05, gap: 1.00, fire: 0.95, boss: 80 },
  bashtil: { hp: 1.35, speed: 1.10, gap: 0.95, fire: 0.90, boss: 100 },
  attaba: { hp: 1.55, speed: 1.15, gap: 0.90, fire: 0.85, boss: 125 },
  munira: { hp: 1.80, speed: 1.22, gap: 0.85, fire: 0.80, boss: 150 },

  /* the mission cities, keyed by the street plate the mission carries. They run
     the same curve as the free-play stages, in the order the mission map lists
     them, so a Luxor fight is not fought with Embaba's numbers. */
  // steeper than the old 1.00-1.75 walk, so a city's first mission is harder
  // than the one before it ended and the slope is felt, not just stored
  alex:     { hp: 1.00, speed: 1.00, gap: 0.90, fire: 1.00, boss: 60 },
  portsaid: { hp: 1.35, speed: 1.06, gap: 0.87, fire: 0.94, boss: 78 },
  cairo:    { hp: 1.70, speed: 1.12, gap: 0.84, fire: 0.88, boss: 96 },
  giza:     { hp: 2.05, speed: 1.18, gap: 0.81, fire: 0.82, boss: 114 },
  luxor:    { hp: 2.45, speed: 1.24, gap: 0.78, fire: 0.77, boss: 132 },
  aswan:    { hp: 2.90, speed: 1.30, gap: 0.75, fire: 0.72, boss: 150 }
};
/* The street remembers how many times it has beaten you. A run that failed
   twice already gives back a little: fewer hit points on the aircraft, a longer
   breath between spawns, slower guns. It only ever eases, never hardens, and a
   cleared run wipes the count, so a good player sees the numbers the city was
   balanced at and a stuck one gets to the end of the street. */
function triesKeyOf(scene) {
  if (!scene) return 'l0';
  if (scene.missionData) return 'm' + (scene.missionData.flat || 0);
  return 'l' + (scene.levelIndex || 0);
}
function triesGet(k) {
  try { const o = JSON.parse(localStorage.getItem('embaba.tries') || '{}'); return +(o[k] || 0); }
  catch (e) { return 0; }
}
function triesBump(k) {
  try {
    const o = JSON.parse(localStorage.getItem('embaba.tries') || '{}');
    o[k] = Math.min(6, (+(o[k] || 0)) + 1);
    localStorage.setItem('embaba.tries', JSON.stringify(o));
  } catch (e) {}
}
function triesClear(k) {
  try {
    const o = JSON.parse(localStorage.getItem('embaba.tries') || '{}');
    if (o[k]) { delete o[k]; localStorage.setItem('embaba.tries', JSON.stringify(o)); }
  } catch (e) {}
}

/* Twenty-four steps, not six. The city table is the anchors; a mission's own
   flat index interpolates between them, so the fourth mission of a city is
   already climbing towards the next city and a city's first mission can never
   reset to easy. The second mission of each city climbs at a third of the slope:
   that is the breather, a change of pace rather than a dip. */
const CITY_ANCHORS = [
  { hp: 1.00, speed: 1.00, gap: 0.90, fire: 1.00, boss: 60 },   // alex
  { hp: 1.35, speed: 1.06, gap: 0.87, fire: 0.94, boss: 78 },   // portsaid
  { hp: 1.70, speed: 1.12, gap: 0.84, fire: 0.88, boss: 96 },   // cairo
  { hp: 2.05, speed: 1.18, gap: 0.81, fire: 0.82, boss: 114 },  // embaba
  { hp: 2.45, speed: 1.24, gap: 0.78, fire: 0.77, boss: 132 },  // luxor
  { hp: 2.90, speed: 1.30, gap: 0.75, fire: 0.72, boss: 150 }   // aswan
];
function diffAtFlat(flat) {
  const pos = Math.max(0, Math.min(23, flat | 0));
  const A = CITY_ANCHORS;
  const seg = pos / 4;
  const i = Math.min(A.length - 1, Math.floor(seg));
  const j = Math.min(A.length - 1, i + 1);
  const f = Math.min(1, seg - i);
  const L = (k) => A[i][k] + (A[j][k] - A[i][k]) * f;
  let out = { hp: L('hp'), speed: L('speed'), gap: L('gap'), fire: L('fire'), boss: Math.round(L('boss')) };
  // the breather: the second mission of a city climbs at a third of the slope
  if (pos % 4 === 1) {
    const prev = diffAtFlat(pos - 1);
    const mix = (k) => prev[k] + (out[k] - prev[k]) * 0.34;
    out = { hp: mix('hp'), speed: mix('speed'), gap: mix('gap'), fire: mix('fire'), boss: out.boss };
  }
  return out;
}

/* The multiplier alone cannot make the campaign climb, because the enemy types
   change underneath it: a wave of copters carries more health than a wave of
   jets, so a higher multiplier on lighter aircraft still reads as an easier
   mission. So the curve is written in the thing the player feels, total health
   put on the street, and the multiplier is solved backwards from it. */
const HEALTH_START = 54, HEALTH_STEP = 0.10;
const HEALTH_CAP = 1.8;          // a jet is 3-4 hits at the end, never six
function targetHealth(flat) {
  const at = (f) => HEALTH_START * (1 + HEALTH_STEP * f);
  if (flat === 23) return at(22) * 1.3;                                  // the last mission is a peak
  const v = at(flat);
  if (flat % 4 === 1) return at(flat - 1) + (v - at(flat - 1)) * 0.35;   // breather: flatter, never lower
  return v;
}
/* what a mission actually puts on the street at a given health multiplier:
   the same arithmetic spawnEnemy uses, so the table and the game agree */
function missionRealisedHealth(data, hpMult) {
  let total = 0, count = 0;
  try {
    missionWaves(data).forEach(w => w.spawn.forEach(sp => {
      const t = GROUND_TO_AIR[sp[0]] || sp[0];
      const base = (ENEMY[t] || { hp: 2 }).hp;
      total += Math.max(1, Math.ceil(base * hpMult - 0.001));
      count++;
    }));
  } catch (e) {}
  return { total, count };
}
/* the whole 24 solved once, in order, with a floor so no mission is ever lighter
   than the one before it. Built lazily because it needs the enemy table. */
let MISSION_DIFF = null;
function missionDiffTable() {
  if (MISSION_DIFF) return MISSION_DIFF;
  MISSION_DIFF = [];
  let prev = 0;
  for (let flat = 0; flat < 24; flat++) {
    const city = MISSION_CITIES[(flat / 4) | 0];
    if (!city || !city.missions) break;
    const data = { city, def: city.missions[flat % 4], flat };
    const a = diffAtFlat(flat);
    const bh = missionRealisedHealth(data, 1).total;
    let hp = bh > 0 ? Math.min(HEALTH_CAP, targetHealth(flat) / bh) : 1;
    // the floor: never lighter than the mission before it
    // reach the target total with aircraft, not with armour: health stops at the
    // cap and every remaining point of difficulty arrives as another plane
    let bonus = 0;
    const goal = (flat === 23) ? targetHealth(22) * 1.25 : targetHealth(flat);
    while (missionRealisedHealth(data, hp).total < goal && bonus < 10) {
      bonus++;
      data.bonus = bonus;
    }
    // and never lighter than the mission before it
    let guard = 0;
    while (missionRealisedHealth(data, hp).total <= prev && bonus < 14 && guard++ < 20) {
      bonus++;
      data.bonus = bonus;
    }
    // the last mission of the game is the peak in fact, not only on paper: it
    // has to beat the realised total of the one before it by a quarter
    if (flat === 23) {
      let g2 = 0;
      while (missionRealisedHealth(data, hp).total < prev * 1.25 && bonus < 16 && g2++ < 20) {
        bonus++;
        data.bonus = bonus;
      }
    }
    const realised = missionRealisedHealth(data, hp).total;
    // speed and fire run the whole twenty-four, not four steps and a pin
    const t = flat / 23;
    MISSION_DIFF.push({
      hp, bonus, speed: 1 + 0.42 * t, gap: 0.90 - 0.16 * t, fire: 1 - 0.35 * t,
      boss: a.boss, total: realised
    });
    prev = realised;
  }
  return MISSION_DIFF;
}

function diffOf(scene) {
  // a mission carries its city's plate: that city's numbers, not stage one's
  const mc = scene && scene.missionData && scene.missionData.city;
  const flat = scene && scene.missionData && scene.missionData.flat;
  const key = (mc && mc.plate) ? mc.plate : LEVELS[scene.levelIndex].id;
  let base = (typeof flat === 'number') ? diffAtFlat(flat) : (DIFF[key] || DIFF.embaba);
  // the solved row for this mission, not a bare anchor
  if (typeof flat === 'number') {
    const row = missionDiffTable()[flat];
    if (row) base = { hp: row.hp, speed: row.speed, gap: row.gap, fire: row.fire, boss: row.boss };
  }
  if (!scene || !scene.coop) {
    // the ease a repeat loser has earned, applied to the city's own numbers
    const n = triesGet(triesKeyOf(scene));
    if (!n) return base;
    const e = Math.min(0.26, 0.065 * n);
    return { hp: base.hp * (1 - e), speed: base.speed * (1 - e * 0.5),
             gap: base.gap * (1 + e * 1.5), fire: base.fire * (1 - e * 0.9), boss: base.boss };
  }
  const d = base;
  // two guns clear a street twice as fast, so co-op pays for it: more health,
  // less air between spawns, and a heavier boss
  return { hp: d.hp * 1.35, speed: d.speed * 1.05, gap: d.gap * 0.75,
           fire: d.fire * 0.85, boss: Math.round(d.boss * 1.4) };
}

/* The four waves a mission fields. A mission has to put on the street exactly
   what its line asks the player to kill: a copter mission flies copters, a
   bomber mission flies bombers, and a wave mission gets real waves to clear.
   Five aircraft a wave over four waves leaves room for every target in the list
   (the largest is six) even if a shot or two is missed. */
const MISSION_MIX = ['jet', 'bomber', 'copter'];
/* Each city fights its own street. Before this, every mission in every city put
   the same jet/bomber/copter rotation on the road, which is why the six missions
   felt like one mission six times. Alexandria is the corniche: air. Port Said is
   the harbour: trucks coming at you on the ground with bombers overhead. Cairo
   and Aswan are the tank fight. Luxor brings the bulldozer. */
const CITY_MIX = {
  alex: ['jet', 'bomber', 'jet', 'copter', 'bomber'],
  portsaid: ['truck', 'bomber', 'truck', 'jet', 'bomber'],
  cairo: ['copter', 'tank', 'jet', 'tank', 'copter'],
  embaba: ['jet', 'bomber', 'jet', 'bomber', 'copter'],
  luxor: ['copter', 'dozer', 'copter', 'bomber', 'jet'],
  aswan: ['truck', 'tank', 'bomber', 'tank', 'copter']
};
function missionWaves(data) {
  const def = (data && data.def) || {};
  const city = data && data.city;
  const base = (city && CITY_MIX[city.plate]) || MISSION_MIX;
  const want = def.kind === 'kills' && def.only ? def.only : null;
  const out = [];
  // later missions put more aircraft in the air rather than more armour on each:
  // a jet that takes nine hits reads as spongy, a street with four more jets
  // reads as a war. extra grows by one every six missions, so the last city
  // fields three more per wave than Alexandria does.
  const flat = (data && typeof data.flat === 'number') ? data.flat : 0;
  const extra = Math.min(3, Math.floor(flat / 6));
  const bonus = (data && data.bonus) | 0;   // added when health alone cannot lift a mission
  for (let w = 0; w < 4; w++) {
    const spawn = [];
    // each wave is a little heavier than the last, and tighter
    const n = 5 + extra + bonus + (w >= 2 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const type = want || base[(w * 2 + i) % base.length];
      spawn.push([type, i % 2 ? 'left' : 'right', i * (720 - w * 60)]);
    }
    out.push({ spawn });
  }
  return out;
}

const PATTERNS = {
  embaba: WAVES,
  // original level 3: bombers + Power trucks + jets, then copters
  warraq: [
    { spawn: [['bomber', 'right', 0], ['truck', 'right', 800], ['jet', 'left', 1600],
              ['bomber', 'left', 2400], ['truck', 'left', 3200]] },
    { spawn: [['copter', 'right', 0], ['bomber', 'left', 700], ['copter', 'left', 1400],
              ['bomber', 'right', 2200], ['copter', 'right', 3000]] },
    { spawn: [['jet', 'right', 0], ['bomber', 'left', 600], ['jet', 'left', 1300],
              ['bomber', 'right', 2000], ['jet', 'right', 2800], ['truck', 'left', 3600]] },
    { spawn: [['copter', 'left', 0], ['jet', 'right', 700], ['truck', 'right', 1400],
              ['copter', 'right', 2200], ['jet', 'left', 3000], ['bomber', 'right', 3800]] }
  ],
  // original level 5: copter waves, heavy bombers, trucks with fighters
  bashtil: [
    { spawn: [['copter', 'right', 0], ['copter', 'left', 700], ['copter', 'right', 1400],
              ['copter', 'left', 2100], ['copter', 'right', 2800]] },
    { spawn: [['bomber', 'right', 0], ['bomber', 'left', 800], ['copter', 'right', 1600],
              ['bomber', 'right', 2400], ['copter', 'left', 3200]] },
    { spawn: [['bomber', 'left', 0], ['copter', 'right', 700], ['jet', 'left', 1400],
              ['bomber', 'right', 2100], ['copter', 'left', 2900]] },
    { spawn: [['truck', 'right', 0], ['bomber', 'left', 700], ['jet', 'right', 1400],
              ['truck', 'left', 2100], ['bomber', 'right', 2900], ['copter', 'left', 3700]] }
  ],
  // original level 7: the T-63 tank arrives, with copters and bombers
  attaba: [
    { spawn: [['copter', 'right', 0], ['tank', 'right', 800], ['copter', 'left', 1600],
              ['tank', 'left', 2400], ['copter', 'right', 3200]] },
    { spawn: [['bomber', 'right', 0], ['jet', 'left', 600], ['jet', 'right', 1300],
              ['bomber', 'left', 2000], ['jet', 'right', 2700]] },
    { spawn: [['tank', 'right', 0], ['jet', 'left', 800], ['tank', 'left', 1600],
              ['copter', 'right', 2400], ['tank', 'right', 3200]] },
    { spawn: [['copter', 'left', 0], ['bomber', 'right', 700], ['copter', 'right', 1400],
              ['bomber', 'left', 2100], ['tank', 'left', 2900]] }
  ],
  // original level 9: tanks and bulldozers together
  munira: [
    { spawn: [['tank', 'right', 0], ['tank', 'left', 800], ['jet', 'right', 1600],
              ['tank', 'right', 2400]] },
    { spawn: [['dozer', 'right', 0], ['bomber', 'left', 700], ['tank', 'right', 1400],
              ['dozer', 'left', 2200], ['bomber', 'right', 3000]] },
    { spawn: [['jet', 'right', 0], ['copter', 'left', 700], ['copter', 'right', 1400],
              ['jet', 'left', 2100], ['tank', 'right', 2800]] },
    { spawn: [['tank', 'right', 0], ['dozer', 'right', 800], ['jet', 'left', 1600],
              ['bomber', 'right', 2300], ['tank', 'left', 3000], ['dozer', 'left', 3700]] }
  ]
};

/* The pickup roll. 22% of kills is the base rate: at this game's kill pace that
   is a drop roughly every four or five kills, which keeps one on the street most
   of the time without turning the run into a powerup conveyor. On top of the
   roll: a weighted table so armour and rapid (the bread and butter) come up about
   twice as often as the laser and the nuke, a hard guarantee after ten dry kills
   so a bad stretch cannot starve the player, at least 4 s between drops and at
   most two on the street so they never stack on one spot. */
const DROP = {
  chance: 0.22,
  pity: 10,
  gap: 4.0,
  max: 2,
  kinds: ['armor', 'rapid', 'laser', 'atomic'],
  weights: [32, 30, 22, 16]
};

/* ground units are out of the game: every ground spawn is redirected to air */
const GROUND_TO_AIR = { truck: 'jet', dozer: 'copter', tank: 'bomber' };

class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.missionData = (data && data.mission) || null;
    this.levelIndex = (data && data.level) || 0;
    if (this.missionData) {
      const c = this.missionData.city;
      const i = LEVELS.findIndex(l => l.id === (c && c.plate));
      this.levelIndex = i < 0 ? 0 : i;
      // the mission fields its own waves and its city's numbers, not stage one's
      try {
        const f = this.missionData.flat;
        if (typeof f === 'number') {
          const row = missionDiffTable()[f];
          if (row && row.bonus) this.missionData.bonus = row.bonus;
        }
      } catch (e) {}
      this.missionWaves = missionWaves(this.missionData);
    } else {
      this.missionWaves = null;
    }
    // one run from stage 1 to the end: the score, the kills and the clock all
    // come across with the player, so a clear never restarts the run
    this.carryScore = (data && data.score) || 0;
    this.carryKills = (data && data.kills) || 0;
    this.carryTime = (data && data.time) || 0;
    // co-op: two players, two lanes, one shared mission list. Solo is untouched.
    // co-op can arrive on the level data or through the registry (the room hands
    // off through the picker, which does not carry the room's flags itself)
    this.coop = !!(data && data.coop) || !!this.game.registry.get('coopOn');
    this.coopRole = (data && data.role) || this.game.registry.get('coopRole') || 'host';
  }

  /* which plate set this run draws: a mission carries its own city's plates,
     the campaign walks the stage list */
  plateId() {
    const c = this.missionData && this.missionData.city;
    return (c && c.plate) ? c.plate : LEVELS[this.levelIndex].id;
  }

  preload() {
    // the owner's plates: one layer set per stage, loaded when that stage starts.
    // They come over the network, so while they arrive the frame is painted in the
    // stage's own sky with a line saying so: a black screen reads as a crash.
    const PS = window.PLATES && window.PLATES.stages;
    const pid = this.plateId();
    const P0 = PS && PS[pid];
    applyRS(this);                      // centre the camera before the tag is placed
    this.cameras.main.setBackgroundColor(P0 ? P0.skyColor : '#1d2a33');
    this._loadTag = this.add.text(GAME_W / 2, GAME_H / 2, 'الشارع بيوصل…', {
      fontFamily: FONT_UI, fontSize: '34px', color: '#ffe6c0', rtl: true,
      stroke: '#241503', strokeThickness: 7
    }).setOrigin(0.5).setDepth(50);
    if (PS && PS[pid]) {
      const P = PS[pid];
      (P.platePaths || []).forEach((path, i) => {
        const key = P.plates[i];
        if (!this.textures.exists(key)) this.load.image(key, path);
      });
      Object.keys(P.layers).forEach(k => {
        const L = P.layers[k];
        if (!this.textures.exists(L.key)) this.load.image(L.key, L.path);
      });
      return;
    }
    if (this.levelIndex === 0) return;                 // stage 1 is loaded in Boot
    const a = LEVELS[this.levelIndex].id;
    ['sky', 'far', 'blocks', 'street', 'ground', 'foreground', 'overhead'].forEach(k => {
      if (!this.textures.exists('sc_' + a + '_' + k))
        this.load.image('sc_' + a + '_' + k, 'assets/scenery/' + a + '/' + k + '.png');
    });
  }

  layerKey(layer) {
    const a = LEVELS[this.levelIndex].id;
    const raw = (layer === 'street' || layer === 'clutter');
    if (a === 'embaba') return raw ? 'sc_' + layer : 'm_' + layer;
    return raw ? 'sc_' + a + '_' + layer : 'm_' + a + '_' + layer;
  }

  skyKey() {
    const a = LEVELS[this.levelIndex].id;
    return a === 'embaba' ? 'sc_sky' : 'sc_' + a + '_sky';
  }

  create() {
    if (this._loadTag) { this._loadTag.destroy(); this._loadTag = null; }
    this.ensureBoomAnim();
    this.makeLaserTexture();
    applyRS(this);
    if (this.levelIndex > 0) {
      const a = LEVELS[this.levelIndex].id;
      ['far', 'blocks', 'ground', 'foreground', 'overhead'].forEach(k =>
        mirrorTexture(this, 'm_' + a + '_' + k, 'sc_' + a + '_' + k, 1 / 3));
    }
    this.juice = new Juice(this);
    this.score = this.carryScore || 0; this.kills = this.carryKills || 0;
    this.mission = null; this.waveHits = 0; this.waveClosed = false;
    if (this.missionData) {
      this.mission = { def: this.missionData.def, state: 'active', got: 0, t0: 0,
                       wave: this.missionData.def.wave === undefined ? -1 : this.missionData.def.wave };
    }
    this.runTime = this.carryTime || 0;
    this.armor = 5; this.maxArmor = 5;
    this.lives = 3; this.maxLives = 3;   // one tank icon per life, the original's count
    this.nukes = 0;                       // trefoils at the bottom-left
    this.combo = 1; this.comboAt = 0;
    this.waveIndex = -1;
    this._wavePending = false;
    this.over = false; this.won = false;
    this.started = false; this.paused = false;
    // stage-to-stage latches: scene.restart() reuses this instance, so anything
    // the last stage set has to be cleared here or the next clear cannot advance
    this.advancing = false;
    this.nextLevel = null;
    this.autoNext = null;
    this.bossReady = false;
    this.boss = null; this.bossKilled = false;
    this.bossActive = false;
    this.time0 = 0;
    // The virtual stick belongs to a phone, not to anything that has a mouse.
    // A touchscreen laptop reports a coarse pointer alongside a fine one, so the
    // stick only counts as the device's control when coarse is the only pointer
    // it has; on a hybrid it appears the moment a finger actually touches the
    // screen, and never for a mouse.
    const mq = window.matchMedia ? window.matchMedia.bind(window) : null;
    const coarseOnly = !!(mq && mq('(pointer: coarse)').matches && !mq('(any-pointer: fine)').matches);
    this.isTouch = coarseOnly;
    this.touchSeen = false;

    this.buildWorld();
    this.time.delayedCall(1200, () => this.prefetchNextStage());
    this.time.delayedCall(2600, () => this.autoQuality());
    this.buildFx();
    this.buildPlayer();
    this.buildGroups();
    // a phone gets fullscreen from the first tap in the street, in landscape:
    // the way in should not be a button he has to find
    if (typeof fsArmFirstTap === 'function') fsArmFirstTap(this);
    if (this.coop) this.buildCoop();
    // solo play carries no chat: the tab belongs to a room and to the menu, and
    // on the play screen it only sat on top of the street. The chip is brought
    // back by title and map, which is where a player looks for their rooms.
    else if (typeof CoopUI !== 'undefined') CoopUI.show(false);
    this.setupInput();

    this.scene.launch('Hud');
    // a veil we own, not a camera fade: the camera fade can stick half-finished
    // and leave the whole street behind a dark sheet
    this.cameras.main.resetFX();
    const veil = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 1).setOrigin(0).setDepth(999);
    this.tweens.add({ targets: veil, alpha: 0, duration: 520, ease: 'Quad.easeOut',
      onComplete: () => veil.destroy() });
    // belt and braces: a camera fade that stalls would leave a dark sheet on the street
    this.time.delayedCall(760, () => {
      this.scene.manager.getScenes(true).forEach(sc => { if (sc.cameras && sc.cameras.main) sc.cameras.main.resetFX(); });
    });
    this.events.once('hud:ready', () => this.startIntro());
    this.time.delayedCall(800, () => this.startIntro());

    // the street bed: the tank engine under everything
    if (!this.sound.mute) {
      // the audio arrives behind the menu; a level started before the clip lands
      // must run silently, not throw out of create()
      try {
        this.engine = this.sound.add('sfx_diesel', { loop: true, volume: 0 });
        this.engine.play();
        this.tweens.add({ targets: this.engine, volume: 0.10, duration: 1500 });
      } catch (e) { this.engine = null; }
    }
    // the menu theme steps aside for the street: a recorded oud and darbuka
    // (Arab Instruments, CC BY 3.0) takes the run, and the theme comes back the
    // moment the run ends. Both are loops, so the handover is a volume crossfade
    // and never a restart.
    const mus = this.game.registry.get('music');
    if (mus) this.tweens.add({ targets: mus, volume: 0, duration: 900 });
    let bed = null;
    if (this.musicOn() && !this.sound.mute && this.cache.audio.exists('mus_street-loop')) {
      try {
        bed = this.sound.add('mus_street-loop', { loop: true, volume: 0 });
        bed.play();
        this.tweens.add({ targets: bed, volume: 0.17, duration: 1400 });
      } catch (e) { bed = null; }
    }
    this.runBed = bed;
    this.events.once('shutdown', () => {
      if (this.engine) { this.engine.stop(); this.engine.destroy(); this.engine = null; }
      if (this.runBed) {
        const b = this.runBed; this.runBed = null;
        this.tweens.add({ targets: b, volume: 0, duration: 500, onComplete: () => { try { b.stop(); b.destroy(); } catch (e) {} } });
      }
      const m = this.game.registry.get('music');
      if (m) this.tweens.add({ targets: m, volume: this.musicOn() ? 0.24 : 0, duration: 700 });
    });
  }

  /* ------------------------------------------------------------------ world */
  buildWorld() {
    const PS = window.PLATES && window.PLATES.stages;
    if (PS && PS[this.plateId()]) return this.buildPlateWorld();
    const TS = 1 / 3;   // the scenery is authored at 3x: 1/3 puts it back at design scale

    this.sky = this.add.image(0, 0, this.skyKey()).setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(0);

    // depth, back to front: river and bridge, the shaabi blocks, the shop row,
    // the pavement clutter, the asphalt, the near kerb, and the cables overhead
    this.far = this.add.tileSprite(0, 140, GAME_W, 320, this.layerKey('far')).setOrigin(0).setDepth(1);
    this.blocks = this.add.tileSprite(0, 170, GAME_W, 460, this.layerKey('blocks')).setOrigin(0).setDepth(2);
    this.street = this.add.tileSprite(0, 430, GAME_W, 180, this.layerKey('street')).setOrigin(0).setDepth(3);
    this.ground = this.add.tileSprite(0, 604, GAME_W, 120, this.layerKey('ground')).setOrigin(0).setDepth(5);
    this.fg = this.add.tileSprite(0, 656, GAME_W, 64, this.layerKey('foreground')).setOrigin(0).setDepth(20);
    this.ovh = this.add.tileSprite(0, 0, GAME_W, 300, this.layerKey('overhead')).setOrigin(0).setDepth(22);

    // mirrored textures are already at design scale; the raw ones are 3x
    [['far', this.far], ['blocks', this.blocks], ['street', this.street],
     ['ground', this.ground], ['foreground', this.fg], ['overhead', this.ovh]].forEach(([name, l]) => {
      const s = this.layerKey(name).startsWith('m_') ? 1 : TS;
      l.tileScaleX = s; l.tileScaleY = s;
    });

    // atmospheric perspective: the further back, the more the haze eats it
    this.far.setTint(0xe6dcc8);
    this.blocks.setTint(0xdfcfae);
    this.ovh.setAlpha(0.96);

    // warm sunlight from the left, laid over everything behind the tank
    this.sunWash = this.add.image(0, 0, 'sunWash').setOrigin(0).setDisplaySize(GAME_W, GAME_H)
      .setDepth(12).setAlpha(0.15).setBlendMode(Phaser.BlendModes.ADD);

    this.add.image(0, 0, 'vignette').setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(30).setAlpha(0.42);
    this.grain = this.addGrain(0.16);

    this.buildWorldExtras();
  }

  /* the light, the life and the scroll state: shared by both world builders */
  buildWorldExtras(gradeScale = 1) {
    // per-stage colour grade: the same street at a different hour
    const GRADES = {
      embaba: { col: 0xffb070, a: 0.10 },
      warraq: { col: 0x8fd0ff, a: 0.10 },
      bashtil: { col: 0xffd08a, a: 0.12 },
      attaba: { col: 0xff9a7a, a: 0.11 },
      munira: { col: 0xffc27a, a: 0.12 },
      alex: { col: 0x9fd8ff, a: 0.10 },     // sea light
      giza: { col: 0xffb070, a: 0.10 },     // the same warm street as إمبابة
      aswan: { col: 0xffcf8a, a: 0.12 },    // low sun off the river
      luxor: { col: 0xffa878, a: 0.11 }     // temple stone
    };
    const grade = GRADES[this.plateId()] || GRADES.embaba;
    this.add.rectangle(0, 0, GAME_W, GAME_H, grade.col, grade.a * gradeScale)
      .setOrigin(0).setDepth(11).setBlendMode(Phaser.BlendModes.ADD);

    // life in the background: smoke off the rooftops, birds crossing
    this.smokePlumes = [];
    [[260, 300], [700, 286], [1050, 306]].forEach(([x, y]) => {
      const p = this.add.particles(x, y, 'smoke', {
        lifespan: { min: 2600, max: 4200 }, speedY: { min: -26, max: -12 }, speedX: { min: -14, max: 14 },
        scale: { start: 0.16, end: 0.72 }, alpha: { start: 0.18, end: 0 }, frequency: 900, quantity: 1
      }).setDepth(6);
      this.smokePlumes.push(p);
    });
    this.birds = [];
    for (let i = 0; i < 3; i++) {
      const b = this.add.image(rand(0, GAME_W), rand(90, 190), 'bird').setDepth(7).setAlpha(0.55).setScale(rand(0.7, 1.1));
      this.tweens.add({
        targets: b, x: GAME_W + 120, duration: rand(26000, 40000), repeat: -1,
        onRepeat: () => { b.x = -120; b.y = rand(80, 200); },
        onUpdate: () => { b.y += Math.sin(b.x * 0.01) * 0.25; }
      });
      this.birds.push(b);
    }
    // a sign lamp that flickers on the shop row
    this.signLamp = this.add.circle(rand(200, 900), 500, 26, 0xffd08a, 0.10).setDepth(8);
    this.tweens.add({ targets: this.signLamp, alpha: { from: 0.04, to: 0.18 },
      duration: 90, yoyo: true, repeat: -1, repeatDelay: 0 });
    this.time.addEvent(3400, () => {
      this.tweens.killTweensOf(this.signLamp);
      this.tweens.add({ targets: this.signLamp, alpha: 0.02, duration: 120, yoyo: true, repeat: 5 });
    }, null, -1);

    this.scroll = 0;
    this.groundSpeed = 120;
  }

  /* phones that cannot hold 48 fps get the cheaper version of the same look:
     the overlays go, the emitters thin out, and the street itself is untouched */
  autoQuality() {
    if (this._qChecked) return;
    this._qChecked = true;
    const fps = this.game.loop.actualFps || 60;
    this.game.registry.set('measuredFps', Math.round(fps));
    if (fps >= 48) return;
    this.lowQuality = true;
    this.game.registry.set('lowQuality', true);
    if (this.grain) this.grain.setAlpha(0.02);
    if (this.sunWash) this.sunWash.setVisible(false);
    this.children.list.forEach(o => {
      if (o.texture && o.texture.key === 'vignette') o.setAlpha(0.07);
      if (o.emit && typeof o.frequency === 'number')
        try { o.frequency = Math.max(140, (o.frequency || 60) * 2.4); } catch (e) {}
    });
  }

  /* the grain used to be a full-screen tileSprite: the canvas renderer re-tiled
     a 128px texture ~60 times every frame, which cost about 5 ms and held the
     whole game at 45 fps. Baked once into one image it is a single draw. */
  addGrain(alpha) {
    const key = 'grainFull';
    if (!this.textures.exists(key)) {
      Art.canvas(this, key, GAME_W, GAME_H, (ctx, W, H) => {
        const src = this.textures.get('grain').getSourceImage();
        const pat = ctx.createPattern(src, 'repeat');
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, H);
      });
    }
    return this.add.image(0, 0, key).setOrigin(0).setDepth(31).setAlpha(alpha);
  }

  /* load the next stage's plate while the player is busy with this one, so the
     stage change never waits on the network */
  prefetchNextStage() {
    if (this.missionData) return;
    const nx = LEVELS[this.levelIndex + 1];
    const PS = window.PLATES && window.PLATES.stages;
    if (!nx || !PS || !PS[nx.id]) return;
    let any = false;
    Object.keys(PS[nx.id].layers).forEach(k => {
      const L = PS[nx.id].layers[k];
      if (!this.textures.exists(L.key)) { this.load.image(L.key, L.path); any = true; }
    });
    if (any) this.load.start();
  }

  /* the owner's own generated plates: five measured bands, the Nile behind the
     street, the shop row with the real boards painted into the blank panels */
  buildPlateWorld() {
    const P = window.PLATES.stages[this.plateId()];
    // the page either side of the canvas carries the same street the run draws
    const bl = P.layers.flat || P.layers[Object.keys(P.layers)[0]];
    setBleed((bl && bl.path) || (P.platePaths && P.platePaths[0]));
    const TS = 1 / (P.scale || window.PLATES.scale || 2);
    const sky = Phaser.Display.Color.HexStringToColor(P.skyColor).color;
    this.sky = this.add.rectangle(0, 0, GAME_W, GAME_H, sky).setOrigin(0).setDepth(0);

    this.plateLayers = [];
    if (P.plates && P.plates.length) {
      // one plate per run, looping into itself: the wrap dissolve is baked into
      // the texture's head, so the street never meets a different scene
      const idx = (this.missionData && this.missionData.index ? 1 : 0) % P.plates.length;
      const key = P.plates[idx];
      const img0 = this.textures.get(key).getSourceImage();
      const h = img0.height;
      const top = Math.round((GAME_H - h) / 2);
      const t = this.add.tileSprite(0, top, GAME_W, h, key).setOrigin(0, 0).setDepth(1);
      this.plateLoop = t;
      // the near half of the same painting: pavement and road, cut out of the
      // texture as a frame so it costs no extra bytes, drawn over the buildings
      // and driven at the tank's own speed while the buildings lag behind it
      const cut = Math.round(h * 0.78);
      const tex = this.textures.get(key);
      if (!tex.has('near')) tex.add('near', 0, 0, cut, img0.width, h - cut);
      this.plateNear = this.add.tileSprite(0, top + cut, GAME_W, h - cut, key, 'near')
        .setOrigin(0, 0).setDepth(3);
      this.far = this.blocks = this.street = this.ground = this.fg = t;
      this.buildDepthPlanes();
    } else if (P.layers.flat) {
      // one uninterrupted plate: sky, buildings, pavement and road are the same
      // texture at one scale, so no band can drift against its neighbour
      const L = P.layers.flat;
      const t = this.add.tileSprite(0, L.top, GAME_W, L.height, L.key).setOrigin(0).setDepth(1);
      t.tileScaleX = TS; t.tileScaleY = TS;
      this.plateLayers.push({ sprite: t, scroll: 0.62 });
      const fimg = this.textures.get(L.key).getSourceImage();
      const fcut = Math.round(fimg.height * 0.78);
      const ftex = this.textures.get(L.key);
      if (!ftex.has('near')) ftex.add('near', 0, 0, fcut, fimg.width, fimg.height - fcut);
      this.plateNear = this.add.tileSprite(0, L.top + fcut * TS, GAME_W, (fimg.height - fcut) * TS, L.key, 'near')
        .setOrigin(0).setDepth(3);
      this.plateNear.tileScaleX = TS; this.plateNear.tileScaleY = TS;
      this.far = this.blocks = this.street = this.ground = this.fg = t;
      this.buildDepthPlanes();
    } else {
      const DEPTH = { far: 1, blocks: 2, street: 3, foreground: 4, ground: 5 };
      ['far', 'blocks', 'street', 'ground', 'foreground'].forEach(name => {
        const L = P.layers[name];
        const t = this.add.tileSprite(0, L.top, GAME_W, L.height, L.key).setOrigin(0).setDepth(DEPTH[name]);
        t.tileScaleX = TS; t.tileScaleY = TS;
        this.plateLayers.push({ sprite: t, scroll: L.scroll });
      });
      this.far = this.plateLayers[0].sprite;
      this.blocks = this.plateLayers[1].sprite;
      this.street = this.plateLayers[2].sprite;
      this.ground = this.plateLayers[3].sprite;
      this.fg = this.plateLayers[4].sprite;
    }
    this.ovh = null;

    // the plates already carry their own light: only a breath of haze and the lens on top
    this.sunWash = this.add.image(0, 0, 'sunWash').setOrigin(0).setDisplaySize(GAME_W, GAME_H)
      .setDepth(12).setAlpha(0.13).setBlendMode(Phaser.BlendModes.ADD);
    // a soft vignette: the street falls away at the edges, the tank sits in the clear
    this.add.image(0, 0, 'vignette').setOrigin(0).setDisplaySize(GAME_W, GAME_H).setDepth(30).setAlpha(0.30);
    this.grain = this.addGrain(0.05);

    this.buildWorldExtras(0.05);
    this.buildLighting(P.light);
    this.buildWeather();
    // on the bright new road the track dust reads as a veil over the tank:
    // keep it, but let it sit behind the tank instead of on top of it
    if (this.fxDust) this.fxDust.setDepth(11);
  }

  /* Depth over a single-plate street. The plate is one flat painting, so the
     two planes that give it depth come from art the game already owns: the
     authored overhead layer (wires, bunting, two lamps, palm tips) crosses
     faster than the shopfronts, and a soft cloud bank barely moves at all.
     Neither costs a download: the overhead layer is already built at boot and
     the clouds are drawn into a canvas here. */
  buildDepthPlanes() {
    this.makeDepthTextures();
    this.depthFar = this.add.tileSprite(0, 0, GAME_W, 232, 'depthClouds')
      .setOrigin(0).setDepth(2).setAlpha(0.32);
    this.depthFar.baseH = 232;
    if (this.textures.exists('depth_overhead')) {
      this.depthNear = this.add.tileSprite(0, 0, GAME_W, 300, 'depth_overhead')
        .setOrigin(0).setDepth(4).setAlpha(0.97);
      this.depthNear.baseH = 300;
    }
    // rooftop flags, riding the building plane so they stay on their roofs
    this.flags = [];
    if (this.textures.exists('depth_flag')) {
      if (!this.anims.exists('flagwave')) {
        this.anims.create({
          key: 'flagwave', frames: this.anims.generateFrameNumbers('depth_flag', { start: 0, end: 7 }),
          frameRate: 9, repeat: -1
        });
      }
      [520, 1420, 2320, 3320].forEach((fx, i) => {
        const f = this.add.sprite(0, 0, 'depth_flag', 0).setDepth(3).setScale(0.62);
        f.flagX = fx; f.flagY = 196 + (i % 2) * 26;
        f.play({ key: 'flagwave', startFrame: i * 2 });
        this.flags.push(f);
      });
    }
    // a line of washing between two balconies, and a shop awning with a loose hem
    if (this.textures.exists('depth_laundry')) {
      if (!this.anims.exists('laundrywave')) {
        this.anims.create({
          key: 'laundrywave', frames: this.anims.generateFrameNumbers('depth_laundry', { start: 0, end: 5 }),
          frameRate: 6, repeat: -1
        });
      }
      [860, 2560, 3420].forEach((fx, i) => {
        const s = this.add.sprite(0, 0, 'depth_laundry', 0).setDepth(3).setScale(0.82);
        s.flagX = fx; s.flagY = 232 + (i % 2) * 62;
        s.play({ key: 'laundrywave', startFrame: i });
        this.flags.push(s);
      });
    }
    this.placeDepthPlanes();
  }

  scrollDepth(spd, dt) {
    if (this.depthFar) this.depthFar.tilePositionX += spd * 0.06 * dt;
    if (this.depthNear) this.depthNear.tilePositionX += spd * 2.4 * dt;
    this.placeDepthPlanes();
  }

  /* the world camera is zoomed and scrolled, so the planes are pinned to the
     top of what it can see rather than to a fixed world coordinate */
  placeDepthPlanes() {
    const v = this.cameras.main.worldView;
    if (!v || !v.width) return;
    [this.depthFar, this.depthNear].forEach(spr => {
      if (!spr) return;
      spr.setPosition(v.x, v.y);
      spr.setSize(v.width, spr.baseH || spr.height);
    });
    if (this.tankGlow) this.tankGlow.setPosition(this.tankX || 0, DRIVE_Y + 26);
    // the lamps in the overhead layer, lit at night, each with its pool on the road
    if (this.lampLights && this.depthNear) {
      const span = 2560;
      const base = this.depthNear.tilePositionX % span;
      const t = this.time.now / 1000;
      this.lampLights.forEach(g => {
        let x = g.lampX - base;
        while (x < -240) x += span;
        if (x > v.width + 240) { g.setVisible(false); return; }
        g.setVisible(true);
        g.setPosition(v.x + x, v.y + (g.isPool ? 545 : 188));
        g.setAlpha((g.isPool ? 0.11 : 0.34) + 0.05 * Math.sin(t * 2.3 + g.phase));
      });
    }
    // the flags belong to the buildings, so they travel with the plate, not the view
    const plate = this.plateLoop || (this.plateLayers && this.plateLayers[0] && this.plateLayers[0].sprite);
    if (this.flags && this.flags.length && plate) {
      const span = (plate.frame && plate.frame.source && plate.frame.source.width) || 4000;
      const base = plate.tilePositionX % span;
      this.flags.forEach(f => {
        let x = f.flagX - base;
        while (x < -260) x += span;
        if (x > v.width + 260) { f.setVisible(false); return; }
        f.setVisible(true);
        f.setPosition(v.x + x, v.y + f.flagY);
      });
    }
  }

  makeDepthTextures() {
    if (this.textures.exists('depthClouds')) return;
    const t = this.textures.createCanvas('depthClouds', 1024, 232);
    const c = t.getContext('2d');
    c.clearRect(0, 0, 1024, 232);
    let seed = 20261228;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const puff = (x, y, r, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,250,236,' + a.toFixed(3) + ')');
      g.addColorStop(0.5, 'rgba(255,248,230,' + (a * 0.5).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,246,228,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    };
    for (let i = 0; i < 14; i++) {
      const x = rnd() * 1024, y = 26 + rnd() * 96, r = 46 + rnd() * 76, a = 0.16 + rnd() * 0.14;
      puff(x, y, r, a);
      if (x < r) puff(x + 1024, y, r, a);
      if (x > 1024 - r) puff(x - 1024, y, r, a);
    }
    t.refresh();
  }

  /* The same street at another hour. The plates carry their own daylight, so the
     hour is built here: a multiply wash for the air, a gradient that takes the
     sky down faster than the street, warm windows and the overhead lamps lit,
     and a lamp pool on the pavement under each one. Nothing is repainted, so a
     city can be moved from day to dusk to night with one word in plates.js. */
  buildLighting(mode) {
    this.lightMode = mode || 'day';
    if (this.lightMode === 'day') return;
    const night = this.lightMode === 'night';
    const wash = night ? 0x0e1730 : 0x6d3520;
    this.add.rectangle(0, 0, GAME_W, GAME_H, wash, night ? 0.86 : 0.40)
      .setOrigin(0).setDepth(11).setBlendMode(Phaser.BlendModes.MULTIPLY);
    if (!this.textures.exists('lightGrad')) {
      const t = this.textures.createCanvas('lightGrad', 8, 256);
      const c = t.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(10,14,30,0.72)');
      g.addColorStop(0.55, 'rgba(12,16,32,0.30)');
      g.addColorStop(1, 'rgba(12,16,32,0)');
      c.fillStyle = g; c.fillRect(0, 0, 8, 256);
      t.refresh();
    }
    this.add.image(0, 0, 'lightGrad').setOrigin(0).setDisplaySize(GAME_W, GAME_H * 0.82)
      .setDepth(11.2);
    if (!night) return;
    if (!this.textures.exists('winGlow')) {
      const t = this.textures.createCanvas('winGlow', 40, 30);
      const c = t.getContext('2d');
      const g = c.createRadialGradient(20, 15, 1, 20, 15, 19);
      g.addColorStop(0, 'rgba(255,226,164,0.95)');
      g.addColorStop(0.5, 'rgba(255,196,110,0.55)');
      g.addColorStop(1, 'rgba(255,180,90,0)');
      c.fillStyle = g; c.fillRect(0, 0, 40, 30);
      t.refresh();
    }
    // shopfronts: one soft warm band along the shop row rather than scattered
    // orbs, because a window light has to sit in a window and the plates differ
    if (!this.textures.exists('shopGlow')) {
      const t = this.textures.createCanvas('shopGlow', 8, 64);
      const c = t.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, 'rgba(255,190,110,0)');
      g.addColorStop(0.45, 'rgba(255,186,104,0.55)');
      g.addColorStop(1, 'rgba(255,170,90,0)');
      c.fillStyle = g; c.fillRect(0, 0, 8, 64);
      t.refresh();
    }
    this.add.image(0, 386, 'shopGlow').setOrigin(0).setDisplaySize(GAME_W, 150)
      .setDepth(11.3).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.16);
    // the four lamps in the overhead layer, lit, each with a pool on the pavement
    this.lampLights = [];
    [339, 851, 1690, 2202].forEach((lx, i) => {
      const glow = this.add.image(0, 0, 'winGlow').setDepth(11.6).setScale(2.7)
        .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.62);
      glow.lampX = lx; glow.phase = i * 1.9;
      // the pool the lamp throws on the pavement under it
      const pool = this.add.image(0, 0, 'winGlow').setDepth(11.3).setScale(6.2, 1.9)
        .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.20);
      pool.lampX = lx; pool.phase = i * 1.9; pool.isPool = true;
      this.lampLights.push(glow, pool);
    });
    // the tank carries its own light at night, or it disappears into the road
    this.tankGlow = this.add.image(0, 0, 'winGlow').setDepth(12.2).setScale(3.4, 1.7)
      .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.16);
  }

  buildFx() {
    this.fxSpark = this.add.particles(0, 0, 'spark', {
      lifespan: { min: 260, max: 620 }, speed: { min: 80, max: 420 },
      scale: { start: 0.85, end: 0 }, alpha: { start: 1, end: 0 },
      blendMode: 'ADD', emitting: false, gravityY: 420
    }).setDepth(16);
    this.fxEmber = this.add.particles(0, 0, 'spark', {
      lifespan: { min: 600, max: 1400 }, speed: { min: 30, max: 200 },
      scale: { start: 0.6, end: 0 }, alpha: { start: 0.9, end: 0 },
      blendMode: 'ADD', emitting: false, gravityY: -60
    }).setDepth(16);
    this.fxSmoke = this.add.particles(0, 0, 'smoke', {
      lifespan: { min: 700, max: 1500 }, speed: { min: 20, max: 130 },
      scale: { start: 0.7, end: 1.9 }, alpha: { start: 0.42, end: 0 },
      emitting: false, gravityY: -30
    }).setDepth(15);
    // the wreck's own smoke: dark and thick, so it reads against a bright sky
    // instead of the pale grey the explosion uses
    this.fxWreck = this.add.particles(0, 0, 'smoke', {
      lifespan: { min: 900, max: 1600 }, speed: { min: 10, max: 60 },
      scale: { start: 0.5, end: 1.6 }, alpha: { start: 0.6, end: 0 },
      tint: 0x2e2a25, emitting: false, gravityY: -18
    }).setDepth(16);
    this.fxDust = this.add.particles(0, 0, 'dust', {
      lifespan: { min: 500, max: 1100 }, speed: { min: 10, max: 90 },
      scale: { start: 0.9, end: 2.2 }, alpha: { start: 0.34, end: 0 },
      emitting: false, gravityY: -20
    }).setDepth(14);
    this.fxDebris = this.add.particles(0, 0, 'bombfrag', {
      lifespan: { min: 500, max: 900 }, speed: { min: 90, max: 330 },
      scale: { start: 1.4, end: 0.5 }, alpha: { start: 1, end: 0.2 },
      rotate: { min: -360, max: 360 }, emitting: false, gravityY: 520
    }).setDepth(15);

    // ambient sand blowing through the street
    this.add.particles(0, 0, 'spark', {
      x: { min: -60, max: GAME_W + 60 }, y: { min: 200, max: DRIVE_Y },
      lifespan: { min: 2400, max: 5200 }, speedX: { min: -120, max: -40 },
      speedY: { min: -12, max: 14 }, scale: { start: 0.5, end: 0.12 },
      alpha: { start: 0.26, end: 0 }, quantity: 1, frequency: 110,
      blendMode: 'ADD'
    }).setDepth(13);
  }

  /* ----------------------------------------------------------------- player */
  buildPlayer() {
    const x = 240, y = DRIVE_Y + 4;
    this.tankRoot = this.add.container(x, y).setDepth(12);

    this.shadow = this.add.image(0, 2, 'tank_shadow').setOrigin(0.5, 0.5)
      .setScale(ART).setAlpha(0.30);
    const SP = window.SPRITEPACK;
    // the skin he picked on the way in; the default is the shipped hull
    let hullKey = SP && SP.active ? SP.hull : 'v_tank_hull';
    let turretKey = SP && SP.active ? SP.turret : 'v_tank_turret';
    let turretOx = SP && SP.active ? SP.ringFx : 14 / 64;
    let turretOy = SP && SP.active ? SP.ringFy : 15 / 26;
    // the pick can arrive through the registry or straight off the device; both
    // must land, because the level can also be started without the picker
    let picked = this.registry.get('skin');
    if (!picked) { try { picked = localStorage.getItem('embaba.skin'); } catch (e) {} }
    if (picked) this.registry.set('skin', picked);
    const skinKey = skinTexture(picked);
    // the seat: where this vehicle's gun mounts and how big it is drawn. A tank
    // recolour only needs a pivot; the tuk-tuk also needs its own width, its own
    // turret scale, and the point on its roof the cannon is bolted to.
    const seat = (window.SKIN_PIVOT && window.SKIN_PIVOT[picked]) || null;
    if (skinKey !== 'skin_default' && this.textures.exists(skinKey)) {
      hullKey = skinKey;                       // his art, scaled to the same width
      if (this.textures.exists(skinKey + '_turret')) {
        turretKey = skinKey + '_turret';
        // each turret turns around the pivot he drew it with, not the 2005 one
        if (seat) { turretOx = seat.px / seat.w; turretOy = seat.py / seat.h; }
      }
    }
    this.aimPivot = { x: 0, y: -34 * ART };
    this.muzzleR = 50 * ART;
    if (seat) {
      if (seat.ax !== undefined) this.aimPivot = { x: seat.ax, y: seat.ay };
      if (seat.muzzlePx) this.muzzleR = seat.muzzlePx;
    }
    this.hull = this.add.image(0, 0, hullKey)
      .setOrigin(0.5, 1).setScale(ART / 3);
    if (seat && seat.hullW) this.hull.setScale(seat.hullW / this.hull.width);
    this.turret = this.add.image(this.aimPivot.x, this.aimPivot.y, turretKey)
      .setOrigin(turretOx, turretOy)
      .setScale(seat && seat.turretScale ? seat.turretScale : ART / 3);
    this.muzzle = this.add.image(0, 0, 'muzzle', 0).setOrigin(0.5, 0.5)
      .setScale(ART * 0.8).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.tankRoot.add([this.shadow, this.hull, this.turret, this.muzzle]);

    // a thin track shadow under the wheels
    this.tankX = x; this.tankVX = 0;
    this.tankSpeed = 330;
    this.aimX = x + 300; this.aimY = 240;
    this.fireCooldown = 0;
    this.weaponTier = 0; this.weaponUntil = 0; this.weaponDur = 0;
    this.killsSinceDrop = 0; this.lastDropAt = -99; this.laserLineUntil = 0;
    // a beat to see what you are facing: two seconds of grace at the start of
    // every run, so nothing can take a life before the player has moved once
    this.invuln = 2.0;
    this.turretAngle = -Math.PI / 3;
    this.recoil = 0;

    this.tankHit = this.add.rectangle(x, DRIVE_Y - 40, 96, 62, 0xff0000, 0);
    this.physics.add.existing(this.tankHit);
    this.tankHit.body.setAllowGravity(false);
    this.tankHit.body.moves = false;
  }

  /* ---------------------------------------------------------------- co-op */
  /* Two lanes: the near band is yours, the far band is your friend's. Nothing
     crosses between them - the other vehicle is drawn, never simulated - so the
     two can never bump, block or push each other. */
  buildCoop() {
    const W = GAME_W;
    // The asphalt runs from the kerb line (GROUND_Y) to the bottom of the screen.
    // The lanes have to live inside that band: at a 78px gap the far lane's wheels
    // sat above the kerb, which is why the friend's tank read as parked on the
    // pavement. 40px keeps both tracks on the road.
    const LANE = 40;
    this.laneGap = LANE;
    const far = DRIVE_Y - LANE;

    // the far lane, drawn as a band of road with its own edge
    const lg = this.add.graphics().setDepth(6);
    lg.fillStyle(0x000000, 0.20).fillRect(0, far - 16, W, 38);
    lg.lineStyle(2, 0xffffff, 0.20);
    for (let x = -20; x < W + 20; x += 30) lg.lineBetween(x, far + 18, x + 15, far + 18);
    lg.lineStyle(1.5, 0xffffff, 0.12).lineBetween(0, far - 18, W, far - 18);
    // a soft dark seam between the lanes, so the two bands never read as one
    lg.fillStyle(0x000000, 0.14).fillRect(0, far + 22, W, 8);

    // which lane is whose, in Arabic, next to each vehicle
    const badge = (x, y, n, col) => {
      const c = this.add.container(x, y).setDepth(14);
      const g2 = this.add.graphics();
      g2.fillStyle(0x000000, 0.45).fillCircle(2, 3, 15);
      g2.fillStyle(col, 0.95).fillCircle(0, 0, 15);
      g2.lineStyle(2, 0x0b0f0a, 0.9).strokeCircle(0, 0, 15);
      c.add(g2);
      c.add(UI.text(this, 0, 1, arNum(n), { size: 19, color: '#141a10', display: true, originX: 0.5, originY: 0.5 }));
      return c;
    };
    // the number sits on the lane it names: mine on the near band, theirs on the far
    this.myBadge = badge(this.tankX - 74, DRIVE_Y - 74, 1, 0xd6a45a);
    this.peerBadge = badge(this.tankX - 74, far - 52, 2, 0x8fc9c6);

    // the friend's vehicle: drawn from their own pick, never simulated here
    const sk = COOP.peerSkin || (COOP.skins && COOP.skins[Object.keys(COOP.skins)[0]]) || 'default';
    const has = sk !== 'default' && this.textures.exists('skin_' + sk);
    // the friend's tank must be the same art mine is. The fallback here used to be
    // the vector tank, so a friend on the default pick - or one whose skin sheet
    // this client had not loaded yet - showed up as a tank drawn in code.
    const SPK = window.SPRITEPACK;
    const artHull = SPK && SPK.active ? SPK.hull : 'v_tank_hull';
    const artTur = SPK && SPK.active ? SPK.turret : 'v_tank_turret';
    const hullKey = has ? 'skin_' + sk : artHull;
    const turKey = has ? ((this.textures.exists('skin_' + sk + '_turret')) ? 'skin_' + sk + '_turret' : artTur) : artTur;
    if (sk !== 'default' && !has) this._wantSkin(sk);
    const seat = (window.SKIN_PIVOT && window.SKIN_PIVOT[sk]) || null;
    const sc = 0.86;          // the friend's vehicle sits a lane back and reads smaller
    this.rHull = this.add.image(this.tankX + 120, far, hullKey).setOrigin(0.5, 1).setDepth(11).setAlpha(0.88);
    this.rHull.setScale(seat && seat.hullW ? (seat.hullW * sc) / this.rHull.width : (ART / 3) * sc);
    this.rTurret = this.add.image(this.tankX + 120, far, turKey).setDepth(11).setAlpha(0.88);
    if (seat) {
      this.rTurret.setOrigin(seat.px / seat.w, seat.py / seat.h)
        .setScale((seat.turretScale || ART / 3) * sc)
        .setPosition(this.tankX + 120 + seat.ax * sc, far + seat.ay * sc);
      this.rPivot = { x: seat.ax * sc, y: seat.ay * sc };
    } else {
      this.rTurret.setOrigin(14 / 64, 15 / 26).setScale((ART / 3) * sc)
        .setPosition(this.tankX + 120, far - 34 * ART * sc);
      this.rPivot = { x: 0, y: -34 * ART * sc };
    }
    this.rLaneY = far;
    this.rX = this.tankX + 120;
    this.rTarget = null;
    this._peerSkin = sk;

    CoopUI.tab();                  // a tab in the corner, never a panel over the lanes
    CoopUI.label('شات الشارع');
    CoopUI.peerCount('٢/٢');

    // the room's traffic, for this scene only
    COOP.clear();
    COOP.on('state', (d) => { this.rTarget = d; });
    // a skin picked after the room was opened arrives here, and the vehicle on
    // this screen changes to match instead of staying on the old default
    COOP.on('hello', (d) => { if (d && d.skin) this.applyPeerSkin(d.skin); });
    COOP.on('chat', (m, from) => {
      CoopUI.chatLine(from === COOP.selfId ? 'انت' : (COOP.names[from] || 'صاحبك'), m);
    });
    // one street, one authority. The guest draws its own shell the moment it fires
    // and tells the host where it went; the host decides what it hit and says so,
    // and the guest applies the same damage to its copy. Nothing here waits for the
    // other side, so the shot still feels immediate.
    this._netEnemy = {};
    COOP.on('event', (d) => {
      if (!d || !this.coop) return;
      if (d.k === 'shot') { this.peerShotFx(d); if (this.coopRole === 'host') this.peerShot(d); return; }
      if (d.k === 'dmg') { if (this.coopRole === 'guest') this.applyNetDamage(d); return; }
      if (d.k === 'snap') { if (this.coopRole === 'guest') this.applySnap(d); return; }
      if (d.k === 'pick') {
        const nm = { armor: 'الدرع', rapid: 'الرشاش السريع', laser: 'الليزر', atomic: 'النووي' }[d.kind] || 'حاجة';
        CoopUI.sys('صاحبك خد ' + nm);
        return;
      }
    });

    // the room this street belongs to: closing it ends this run, and says so
    this.coopRoomId = COOP.activeId;
    COOP.on('roomclosed', (d) => {
      if (!d || d.id !== this.coopRoomId) return;
      if (this.over || !this.mission || this.mission.state !== 'active') return;
      this.over = true; this.firing = false;
      const def = this.mission.def, flat = this.missionData ? this.missionData.flat : 0;
      const score = this.score;
      CoopUI.sys('قفلت الغرفة، الشارع وقف هنا');
      this.time.delayedCall(300, () => {
        this.scene.stop('Hud');
        this.scene.start('End', { missionResult: true, ok: false, closedRoom: true,
          def, flat, score, retry: window.__lastMission || null });
      });
    });
    COOP.on('leave', () => {
      CoopUI.sys('صاحبك خرج من الشارع');
      // the door shutting must not take this run with it. The friend who was the
      // guest has no enemy simulation of its own any more, so the street has to be
      // handed back to it, not just the mission counter.
      if (this.coopRole === 'guest') {
        this.coopRole = 'host';
        this.takeOverStreet();
        if (this.mission && this.mission.state === 'active') CoopUI.sys('المهمة بقت عليك');
      }
    });
    COOP.on('mission', (d) => {
      if (!d) return;
      if (d.kind === 'out') { this.peerWrecked(); return; }
      if (d.kind === 'start') return;              // both are already in
      if (d.kind === 'mission') {                  // the host picked one: follow
        const city = MISSION_CITIES.find((c) => c.id === d.city);
        if (city && city.missions[d.index]) {
          window.__lastMission = { def: city.missions[d.index], city, index: d.index,
            flat: missionIndex(city, d.index) };
          this.scene.start('Brief', { mission: window.__lastMission });
        }
        return;
      }
      if (this.coopRole !== 'guest' || !this.mission) return;
      if (d.got !== undefined) this.mission.got = d.got;
      if (d.owner === 'guest' && this.mission.state === 'active') {
        // the friend's tank is gone: the counter is mine now, so my kills count
        // and the mission can still be finished on this screen
        this.coopRole = 'host';
        CoopUI.sys('صاحبك خلص شغله — المهمة بقت عليك');
      }
      if (d.state === 'done' || d.state === 'failed') {
        this.mission.state = d.state;
        this.events.emit('hud:mission:done', { ok: d.state === 'done', reward: this.mission.def.reward,
          title: this.mission.def.title });
        if (this.missionData) {
          this.over = true; this.firing = false;
          const flat = this.missionData.flat;
          this.time.delayedCall(900, () => {
            this.scene.stop('Hud');
            this.scene.start('End', { missionResult: true, ok: d.state === 'done',
              def: this.mission.def, flat, score: this.score });
          });
        }
        return;
      }
      this.events.emit('hud:mission:progress', { got: d.got, target: this.mission.def.target });
    });
  }

  /* the friend's run is over: their tank stops being a live thing on this screen
     and reads as what it is, a knocked-out hull on the far lane */
  peerWrecked() {
    if (this._peerWrecked) return;
    this._peerWrecked = true;
    if (this.rHull) {
      this.rHull.setTint(0x6a6154).setAlpha(1).setAngle(-3);
      this.tweens.add({ targets: this.rHull, y: this.rHull.y + 4, duration: 400, ease: 'Quad.easeOut' });
    }
    if (this.rTurret) {
      this.rTurret.setTint(0x5f574b).setAlpha(1).setAngle(24);
      if (this.rHull) this.rTurret.setPosition(this.rHull.x, this.rHull.y - 26);
    }
    try {
      this.fxSmoke.emitParticleAt(this.rX, this.rLaneY - 30, 18);
      this.bigBoom(this.rX, this.rLaneY - 24, 1.1);
    } catch (e) {}
    CoopUI.sys('صاحبك خلص الشارع');
  }

  /* the friend changed vehicle: swap the hull and turret in place */
  /* the friend's sheet is only in this client's cache if this client happened to
     load it; ask for it by name and put it on when it lands */
  _wantSkin(sk) {
    const key = 'skin_' + sk;
    if (!sk || sk === 'default' || this.textures.exists(key)) return;
    this._skinReqs = this._skinReqs || {};
    if (this._skinReqs[sk]) return;
    this._skinReqs[sk] = true;
    try {
      this.load.image(key, 'assets/skins/' + sk + '.webp');
      this.load.once('filecomplete-image-' + key, () => {
        this._skinReqs[sk] = false;
        this.applyPeerSkin(sk);
      });
      this.load.start();
    } catch (e) { this._skinReqs[sk] = false; }
  }

  /* the street itself, one copy: the host sends where every enemy is and how much
     health it has left, about eight times a second; the guest moves its copies to
     match instead of flying its own war */
  netEnemies(dt) {
    if (!this.coop || !COOP.send.ev) return;
    if (this.coopRole === 'host') {
      this._snapAt = (this._snapAt || 0) + dt * 1000;
      if (this._snapAt < 120) return;
      this._snapAt = 0;
      const l = [];
      this.enemies.children.each((e) => {
        if (!e || !e.active || e.dead) return;
        l.push({ i: e.uid, t: e.type, x: Math.round(e.x), y: Math.round(e.y), h: e.hp,
          vx: e.body ? Math.round(e.body.velocity.x) : 0 });
      });
      const msg = { k: 'snap', l, w: this.waveIndex, sc: this.score, kl: this.kills, lv: this.lives };
      // even a boss that is already dead goes out once, so the guest starts the
      // fight and then sees it end instead of never knowing it happened
      if (this.bossActive && this.boss) {
        msg.b = { h: this.bossHP, m: this.bossMaxHP, x: Math.round(this.boss.x), y: Math.round(this.boss.y) };
      }
      try { COOP.send.ev(msg); } catch (err) {}
      return;
    }
    // the guest: ease its copies onto the host's positions
    const k = Math.min(1, dt * 12);
    this.enemies.children.each((e) => {
      if (!e || !e.active || e.tx === undefined) return;
      // carry the target forward at the enemy's own speed between snapshots: a jet
      // covers 400px in the time a message takes to cross, and without this the
      // friend's street was always a step behind
      if (e.vx) e.tx += e.vx * dt;
      e.x += (e.tx - e.x) * k;
      e.y += (e.ty - e.y) * k;
      if (e.body) e.body.reset(e.x, e.y);
    });
  }

  /* the host has left: this client owns the street now, so its enemies move
     again and its wave machine restarts from where the snapshot left off */
  takeOverStreet() {
    CoopUI.sys('بقيت انت اللي ماشي في الشارع');
    this.enemies.children.each((e) => {
      if (!e || !e.active || e.dead) return;
      e.tx = undefined; e.ty = undefined;
      const def = ENEMY[e.type] || {};
      const D = diffOf(this);
      const sp = (def.speed || 120) * D.speed;
      if (e.body) { e.body.enable = true; e.setVelocityX((e.dir || -1) * sp); }
    });
    // this client never ran a wave machine, so nothing is watching for the street
    // to clear: start the watch, or it would be left driving an empty street once
    // it finishes what the host left behind
    if (!this.enemies.countActive(true)) this.waveClosed = true;
    this.time.delayedCall(800, () => this.checkWaveClear());
  }

  applySnap(msg) {
    const list = msg && msg.l;
    if (!msg || !this.enemies) return;
    // the wave is the host's: the guest shows the same banner and starts the same
    // boss, and never advances on its own timer
    if (typeof msg.w === 'number' && msg.w !== this.waveIndex) {
      this.waveIndex = msg.w;
      this.waveHits = 0; this.waveClosed = false; this.waveDone = false;
      const stage = LEVELS[this.levelIndex];
      const waves = this.missionWaves || PATTERNS[stage.id] || WAVES;
      if (msg.w < waves.length) {
        const nm = (stage.waves && stage.waves[msg.w]) || ('الموجة ' + arNum(String(msg.w + 1)));
        this.events.emit('hud:wave', msg.w === 0 ? 'الموجة ١ — ' + stage.name : nm, false);
      }
    }
    if (typeof msg.sc === 'number' && msg.sc !== this.score) {
      this.score = msg.sc;
      this.events.emit('hud:score', this.score, this.combo);
    }
    if (typeof msg.kl === 'number') this.kills = msg.kl;
    // the hull is each player's own, but the pair's lives are one shared strip:
    // without this the guest's strip sat at three while the host was down to two
    if (typeof msg.lv === 'number' && msg.lv !== this.lives) {
      this.lives = msg.lv;
      this.events.emit('hud:lives', this.lives);
    }
    if (msg.b && !this.bossActive) this.startBoss();
    if (msg.b && msg.b.h <= 0 && this.bossActive && !this.bossKilled) this.killBoss();
    if (msg.b && this.bossActive && this.boss) {
      this.bossHP = msg.b.h; this.bossMaxHP = msg.b.m || this.bossMaxHP;
      this.boss.x += (msg.b.x - this.boss.x) * 0.35;
      this.boss.y += (msg.b.y - this.boss.y) * 0.35;
      this.events.emit('hud:boss', 1, this.bossHP, this.bossMaxHP);
    }
    const seen = {};
    list.forEach((d) => {
      if (!d || !d.i) return;
      seen[d.i] = 1;
      let e = null;
      this.enemies.children.each((x) => { if (x && x.active && x.uid === d.i) e = x; });
      if (!e) {
        // an enemy the guest never spawned, or one it lost: put it on the street
        // from the host's word rather than waiting for its own wave machine
        e = this.spawnEnemy(d.t || 'jet', d.x > GAME_W / 2 ? 'right' : 'left', d.i);
        if (e) { e.setPosition(d.x, d.y); e.wantSheet = null; }
      }
      if (!e) return;
      e.tx = d.x; e.ty = d.y;
      e.vx = d.vx || 0;
      if (e.x === undefined) e.x = d.x;
      if (d.h !== undefined && d.h < e.hp) e.hp = d.h;
      if (d.h <= 0 && !e.dead) this.killEnemy(e);
    });
    // anything the host no longer lists is gone
    this.enemies.children.each((e) => {
      if (!e || !e.active || e.dead) return;
      if (e.uid && !seen[e.uid] && e.tx !== undefined) this.removeEnemy(e);
    });
  }

  /* the friend's shot, drawn on this screen: the muzzle flash at their barrel and
     a shell crossing the street from where they fired, so a person shooting is
     visible from the other lane */
  peerShotFx(d) {
    if (!d || this.over) return;
    // draw it at the friend's barrel as this screen shows their tank, not at the
    // shooter's own coordinates: the two lanes are drawn differently on each side,
    // and the flash landed a lane away from the tank it belonged to
    const a = d.a || 0;
    const lane = (this.rLaneY !== undefined) ? this.rLaneY : (DRIVE_Y - (this.laneGap || 40));
    const bx = (this.rX !== undefined) ? this.rX : GAME_W / 2;
    const r = 62;
    const x = bx + Math.cos(a) * r;
    const y = lane - 40 + Math.sin(a) * r;
    if (this.textures.exists('muzzle')) {
      const fl = this.add.image(x, y, 'muzzle', 0).setOrigin(0.5, 0.5)
        .setRotation(a).setDepth(17).setBlendMode(Phaser.BlendModes.ADD)
        .setScale(ART * 0.8).setAlpha(0.95);
      this.tweens.add({ targets: fl, alpha: 0, duration: 110, onComplete: () => fl.destroy() });
    }
    const EPS = window.ENEMYPACK;
    const key = d.l ? (this.textures.exists('laserbolt') ? 'laserbolt' : null)
      : ((EPS && EPS.active && this.textures.exists(EPS.shell)) ? EPS.shell
        : (this.textures.exists('shell') ? 'shell' : null));
    if (!key) return;
    const sh = this.add.image(x, y, key).setOrigin(0.5, 0.5).setRotation(a)
      .setDepth(17).setScale(1.1);
    if (!(EPS && EPS.active)) sh.setBlendMode(Phaser.BlendModes.ADD);
    const dist = 900, dur = 320;
    this.tweens.add({
      targets: sh,
      x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist,
      duration: dur, ease: 'Linear', onComplete: () => sh.destroy()
    });
  }

  /* a shell the friend fired, resolved on the host's street: same geometry the
     local bullets use, one damage event back to both sides */
  peerShot(d) {
    if (!d || this.over) return;
    const ax = d.x, ay = d.y, ang = d.a || 0;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let best = null, bestT = 1e9;
    this.enemies.children.each((e) => {
      if (!e || !e.active || e.dead) return;
      const rx = e.x - ax, ry = e.y - ay;
      const t = rx * dx + ry * dy;
      if (t < 0) return;
      const px = ax + dx * t, py = ay + dy * t;
      if (Math.hypot(e.x - px, e.y - py) > Math.max(46, e.displayWidth * 0.34)) return;
      if (t < bestT) { bestT = t; best = e; }
    });
    this.fxSpark.emitParticleAt(ax + dx * bestT, ay + dy * bestT, this.cheapFx ? 2 : 4);
    if (!best) {
      // no enemy on that line: the friend's shell can still be the one that lands
      // on the boss
      if (this.bossActive && this.boss && this.bossReady) {
        const t = (this.boss.x - ax) * dx + (this.boss.y - ay) * dy;
        if (t > 0) {
          const px = ax + dx * t, py = ay + dy * t;
          if (Math.hypot(this.boss.x - px, this.boss.y - py) < 170) this.hurtBoss(d.d || 1);
        }
      }
      return;
    }
    const dmg = d.d || 1;
    this.hurtEnemy(best, dmg);
    this.netDamage(best.uid, dmg);
  }

  /* the host's word on damage: both sides apply it, so both streets lose the same
     enemies and the count is one count */
  netDamage(uid, dmg) {
    if (!this.coop || !COOP.send.ev) return;
    try { COOP.send.ev({ k: 'dmg', uid, dmg }); } catch (e) {}
  }

  applyNetDamage(d) {
    if (!d || !d.uid) return;
    let hit = null;
    this.enemies.children.each((e) => { if (e && e.active && e.uid === d.uid) hit = e; });
    if (!hit) return;
    this.hurtEnemy(hit, d.dmg || 1);
  }

  applyPeerSkin(sk) {
    if (!sk || sk === this._peerSkin || !this.rHull) return;
    const has = sk !== 'default' && this.textures.exists('skin_' + sk);
    if (sk !== 'default' && !has) {
      // their sheet has not arrived yet: remember the pick and put it on the
      // moment it lands, instead of leaving the friend in the default tank for
      // the whole street
      this._pendingPeerSkin = sk;
      this._wantSkin(sk);
      return;
    }
    this._pendingPeerSkin = null;
    const seat = (window.SKIN_PIVOT && window.SKIN_PIVOT[sk]) || null;
    const sc = 0.86;
    this._peerSkin = sk;
    const SPK2 = window.SPRITEPACK;
    const artHull2 = SPK2 && SPK2.active ? SPK2.hull : 'v_tank_hull';
    const artTur2 = SPK2 && SPK2.active ? SPK2.turret : 'v_tank_turret';
    this.rHull.setTexture(has ? 'skin_' + sk : artHull2);
    this.rHull.setScale(seat && seat.hullW ? (seat.hullW * sc) / this.rHull.width : (ART / 3) * sc);
    const turKey = has ? ((this.textures.exists('skin_' + sk + '_turret')) ? 'skin_' + sk + '_turret' : artTur2) : artTur2;
    this.rTurret.setTexture(turKey);
    if (seat) {
      this.rTurret.setOrigin(seat.px / seat.w, seat.py / seat.h)
        .setScale((seat.turretScale || ART / 3) * sc)
        .setPosition(this.rX + seat.ax * sc, this.rLaneY + seat.ay * sc);
      this.rPivot = { x: seat.ax * sc, y: seat.ay * sc };
    } else {
      this.rTurret.setOrigin(14 / 64, 15 / 26).setScale((ART / 3) * sc)
        .setPosition(this.rX, this.rLaneY - 34 * ART * sc);
      this.rPivot = { x: 0, y: -34 * ART * sc };
    }
  }

  coopMission(payload) {
    if (!this.coop || !COOP.send.ms) return;
    try { COOP.send.ms(payload); } catch (e) {}
  }

  coopTick(dt) {
    if (!this.coop || !this.rHull) return;
    // 12 updates a second is enough for a vehicle that only slides sideways
    this._stAcc = (this._stAcc || 0) + dt;
    if (this._stAcc > 0.08) {
      this._stAcc = 0;
      if (COOP.send.st) { COOP.stats.sent++; COOP.send.st({ x: Math.round(this.tankX), a: +this.turretAngle.toFixed(3) }); }
    }
    const t = this.rTarget;
    // a wrecked friend is not driven by their last packet any more
    if (t && !this._peerWrecked) {
      this.rX = lerp(this.rX, t.x, 0.35);
      this.rHull.x = this.rX;
      this.rTurret.x = this.rX + this.rPivot.x;
      this.rTurret.setRotation(t.a || 0);
    }
    if (this.myBadge) this.myBadge.x = lerp(this.myBadge.x, this.tankX - 74, 0.35);
    if (this.peerBadge) this.peerBadge.x = lerp(this.peerBadge.x, this.rX - 74, 0.35);
  }

  buildGroups() {
    this.pBullets = this.physics.add.group();
    // every shot used to be a new physics image plus a destroy 2.2 s later, and on
    // a phone that churn is what made firing stutter: recycle them instead
    this._bulletPool = [];
    this.cheapFx = (typeof RS !== 'undefined' && RS < 0.95);
    this.eBullets = this.physics.add.group();
    this.enemies = this.physics.add.group();
    this.pickups = this.physics.add.group();

    this.physics.add.overlap(this.pBullets, this.enemies, this.onBulletHitEnemy, null, this);
    this.physics.add.overlap(this.eBullets, this.tankHit, this.onEnemyHitPlayer, null, this);
    this.physics.add.overlap(this.pickups, this.tankHit, this.onPickup, null, this);
  }

  /* ------------------------------------------------------------------ input */
  setupInput() {
    this.input.addPointer(2);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyA = this.input.keyboard.addKey('A');
    this.keyD = this.input.keyboard.addKey('D');
    this.keyP = this.input.keyboard.addKey('P');
    this.keyEsc = this.input.keyboard.addKey('ESC');
    this.keyM = this.input.keyboard.addKey('M');
    this.keyR = this.input.keyboard.addKey('R');
    this.keyN = this.input.keyboard.addKey('N');

    this.firing = false;
    // Two thumbs, two jobs, and each one owns its own finger. The left half is a
    // floating stick that appears under the thumb; the right half is the fire
    // zone - down fires, the drag aims, up stops. Nothing is drawn as a button.
    this.stickR = 54;                   // travel radius, world px (was 104, 70, 62)
    this.stickDZ = 5;                   // deadzone before the stick bites
    // The stick is drawn HERE, in the game scene, not in the HUD: the pointer
    // coordinates and the drawing then come from the same camera. Drawn in the
    // HUD it could sit somewhere the thumb never reaches.
    // getWorldPoint is the inverse of the transform this camera draws with, so
    // the ring lands where the thumb can reach it by construction
    const cam = this.cameras.main;
    const M = cam.getWorldPoint(cam.width * 0.5, 0);
    // far enough left that the ring clears the tank it would otherwise sit on
    const A = cam.getWorldPoint(cam.width * 0.075, cam.height * 0.962);
    this.zoneX = M.x;                                    // right half fires
    this.stickAnchor = { x: A.x, y: A.y };
    this.stick = { active: false, id: -1,
      x0: this.stickAnchor.x, y0: this.stickAnchor.y,
      x: this.stickAnchor.x, y: this.stickAnchor.y };
    this.buildStick();
    this.firePtr = -1;
    // Phaser hands out one touch pointer unless asked: without this the second
    // thumb never arrives and a two-finger hold drops one of the touches
    this.input.addPointer(2);

    this.input.on('pointerdown', (p) => {
      if (this.isTouchPointer(p)) {
        const wx = this.screenToWorldX(p.x), wy = this.screenToWorldY(p.y);
        if (wx < this.zoneX && !this.stick.active) {
          // the ring never moves: the thumb lands on it and the pad deflects
          this.stick.active = true; this.stick.id = p.id;
          this.stick.x = wx; this.stick.y = wy;
        } else if (wx >= this.zoneX && this.firePtr === -1) {
          this.firePtr = p.id; this.firing = true; this.aimX = wx; this.aimY = wy;
        }
      } else {
        this.firing = true; this.aimX = p.x; this.aimY = p.y;
      }
    });
    this.input.on('pointermove', (p) => {
      if (this.isTouchPointer(p)) {
        if (this.stick.active && p.id === this.stick.id) {
          this.stick.x = this.screenToWorldX(p.x); this.stick.y = this.screenToWorldY(p.y);
        } else if (p.id === this.firePtr) {
          this.aimX = this.screenToWorldX(p.x); this.aimY = this.screenToWorldY(p.y);
        }
      } else { this.aimX = p.x; this.aimY = p.y; }
    });
    const release = (p) => {
      if (this.isTouchPointer(p)) {
        if (p.id === this.stick.id) {
          this.stick.active = false; this.stick.id = -1;
          this.stick.x = this.stick.x0; this.stick.y = this.stick.y0;
        }
        else if (p.id === this.firePtr) { this.firePtr = -1; this.firing = false; }
      } else this.firing = false;
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    // a thumb still down when the tab loses focus would leave the gun firing.
    // The game emitter outlives this scene, so the handler is taken off again on
    // shutdown - otherwise every mission restart added another one.
    const onBlur = () => {
      this.firing = false; this.firePtr = -1;
      this.stick.active = false; this.stick.id = -1;
      this.stick.x = this.stick.x0; this.stick.y = this.stick.y0;
    };
    this.game.events.on('blur', onBlur);
    this.events.once('shutdown', () => this.game.events.off('blur', onBlur));

    this.keyP.on('down', () => this.togglePause());
    this.keyF = this.input.keyboard.addKey('F');
    this.keyF.on('down', () => this.toggleFullscreen());
    // Esc leaves fullscreen first; only when we are not fullscreen does it pause
    this.keyEsc.on('down', () => {
      if (fsIsOn()) this.toggleFullscreen(false);
      else this.togglePause();
    });
    this.scale.on('enterfullscreen', () => this.events.emit('hud:fullscreen', true));
    this.scale.on('leavefullscreen', () => this.events.emit('hud:fullscreen', false));
    this.keyM.on('down', () => this.toggleMute());
    if (window.EngineAudio) { window.EngineAudio.init(this); window.EngineAudio.mute(!!this.sound.mute); }
    this.events.once('shutdown', () => { if (window.EngineAudio) window.EngineAudio.stop(); });
    // capture only (?m=city:index&boss=1): the boss comes out at once instead of
    // after three waves, so a recorder can film the fight and the slow-motion
    // death without playing the mission. Nothing sets this flag but the link.
    if (this.missionData && this.missionData.skipToBoss) {
      this.time.delayedCall(1400, () => { if (!this.bossActive && !this.over) this.startBoss(); });
    }
    this.keyR.on('down', () => { if (this.over) this.restart(); });
  }

  /* full screen: the canvas fills the display, Esc (or the same button) comes back */
  toggleFullscreen(force) {
    // fullscreen goes on the DOCUMENT, never on the canvas: the chat button and
    // the chat panel are HTML outside the canvas, and a canvas-only fullscreen
    // leaves them outside the fullscreen element, where they simply do not draw.
    const want = (force === undefined) ? !fsIsOn() : !!force;
    try {
      if (want && !fsIsOn()) {
        const r = fsRequest();
        if (r) r.catch(() => this.events.emit('hud:fullscreen', false));
        if (typeof fsLockLandscape === 'function') fsLockLandscape();
      } else if (!want && fsIsOn()) {
        fsExit();
      }
    } catch (e) {
      // iOS Safari has no element fullscreen: the game stays in the window
    }
    this.events.emit('hud:fullscreen', fsIsOn());
  }

  togglePause() {
    if (this.over) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.pause(); this.anims.pauseAll(); this.sound.pauseAll();
      this.time.paused = true;              // wave spawns and mission timers wait with us
      this.tweens.pauseAll();
      if (window.EngineAudio) window.EngineAudio.stop();
      this.cameras.main.resetFX();          // a frozen damage flash would sit on the pause screen
    }
    else {
      this.physics.resume(); this.anims.resumeAll(); this.sound.resumeAll();
      this.time.paused = false; this.tweens.resumeAll();
    }
    this.events.emit('hud:pause', this.paused);
  }

  toggleMute() {
    const m = !this.sound.mute;
    this.sound.mute = m;
    this.game.registry.set('muted', m);
    if (window.EngineAudio) window.EngineAudio.mute(m);
    this.events.emit('hud:mute', m);
  }

  /* music has its own switch, separate from the game sound, and it sticks */
  musicOn() { return localStorage.getItem('embaba.music') !== '0'; }

  setMusic(on) {
    localStorage.setItem('embaba.music', on ? '1' : '0');
    let m = this.game.registry.get('music');
    if (!m && on) {
      try {
        if (this.sound.context && this.sound.context.state === 'suspended') this.sound.context.resume();
        m = this.sound.add('mus_street-loop', { loop: true, volume: 0 });
        m.play();
        this.game.registry.set('music', m);
      } catch (e) { m = null; }
    }
    if (m) m.setVolume(on ? 0.13 : 0);
    this.events.emit('hud:music', on);
  }

  toggleMusic() { this.setMusic(!this.musicOn()); }

  /* ---------------------------------------------------------------- update */
  /* ------------------------------------------------------------------ weather
     The sky over each station, built from two scrolling sheets and one wash:
     sea rain on the two coastal cities, blown sand in the south, the heavy warm
     haze of the delta everywhere else. Three draw calls at most and two texture
     offsets per frame, so it costs less than the birds do. Nothing is generated
     per frame: both sheets are painted once into canvas textures. */
  buildWeather(kind) {
    const BY_PLATE = {
      alex: 'rain', portsaid: 'rain',
      aswan: 'dust', luxor: 'dust',
      cairo: 'haze', embaba: 'haze', giza: 'haze',
      warraq: 'haze', bashtil: 'haze', attaba: 'haze', munira: 'haze'
    };
    const k = kind || BY_PLATE[this.plateId()] || 'haze';
    this.weather = { kind: k, t: 0, sheets: [], flash: null, nextFlash: 0 };

    if (k === 'rain') {
      // the sheet: slanted streaks on a transparent tile, painted once
      if (!this.textures.exists('rainSheet')) {
        const cv = this.textures.createCanvas('rainSheet', 128, 128);
        const c = cv.getContext();
        c.clearRect(0, 0, 128, 128);
        for (let i = 0; i < 16; i++) {
          const x = Math.random() * 128, y = Math.random() * 128;
          const len = 14 + Math.random() * 18;
          c.strokeStyle = 'rgba(198,222,255,' + (0.30 + Math.random() * 0.35).toFixed(2) + ')';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x, y); c.lineTo(x - len * 0.22, y + len);
          c.stroke();
        }
        cv.refresh();
      }
      // two sheets at different scales: near rain reads faster and larger
      const near = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'rainSheet')
        .setOrigin(0).setDepth(26).setAlpha(0.55);
      near.tileScaleX = 1.5; near.tileScaleY = 1.5;
      const far = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'rainSheet')
        .setOrigin(0).setDepth(25).setAlpha(0.28);
      far.tileScaleX = 0.8; far.tileScaleY = 0.8;
      this.weather.sheets.push({ t: near, vy: 1500, vx: -330 }, { t: far, vy: 900, vx: -200 });
      // the air itself goes grey-blue, and the road darkens a touch
      this.add.rectangle(0, 0, GAME_W, GAME_H, 0x3a4a63, 0.13).setOrigin(0).setDepth(24);
      // lightning: one sheet flash every so often, off the same rectangle
      this.weather.flash = this.add.rectangle(0, 0, GAME_W, GAME_H, 0xcfe2ff, 0)
        .setOrigin(0).setDepth(27);
      this.weather.nextFlash = 4200 + Math.random() * 6000;
    } else if (k === 'dust') {
      if (!this.textures.exists('dustSheet')) {
        const cv = this.textures.createCanvas('dustSheet', 256, 256);
        const c = cv.getContext();
        c.clearRect(0, 0, 256, 256);
        for (let i = 0; i < 220; i++) {
          const x = Math.random() * 256, y = Math.random() * 256;
          const r = 0.6 + Math.random() * 1.5;
          c.fillStyle = 'rgba(226,196,142,' + (0.10 + Math.random() * 0.22).toFixed(2) + ')';
          c.beginPath(); c.arc(x, y, r, 0, 6.284); c.fill();
        }
        cv.refresh();
      }
      const near = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'dustSheet')
        .setOrigin(0).setDepth(26).setAlpha(0.40);
      near.tileScaleX = 1.1; near.tileScaleY = 1.1;
      const far = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'dustSheet')
        .setOrigin(0).setDepth(25).setAlpha(0.22);
      far.tileScaleX = 0.6; far.tileScaleY = 0.6;
      this.weather.sheets.push({ t: near, vy: -26, vx: -150 }, { t: far, vy: -14, vx: -80 });
      this.add.rectangle(0, 0, GAME_W, GAME_H, 0xd7a95f, 0.12).setOrigin(0).setDepth(24);
    } else {
      // haze: no sheet, just the air the delta already has, thick enough to see
      this.add.rectangle(0, 0, GAME_W, GAME_H, 0xe8c98a, 0.075).setOrigin(0).setDepth(24);
    }
    return this.weather;
  }

  update(time, delta) {
    // a pause is a pause: the physics, the anims and the sound were held, but the
    // clock in here kept running, so the mission timer burned down behind the card
    // and waves kept arriving. A player who stepped away came back to a run already
    // half spent. Nothing in this scene moves while the card is up.
    if (this.paused) return;
    // a peer skin whose sheet arrived after the hello is applied here
    if (this._pendingPeerSkin && this.textures.exists('skin_' + this._pendingPeerSkin)) {
      const pend = this._pendingPeerSkin;
      this._pendingPeerSkin = null;
      this.applyPeerSkin(pend);
    }
    this.waveWatch();
    // weather: two texture offsets, and a flash timer in the rain
    const wx = this.weather;
    if (wx) {
      const sdt = Math.min(0.05, (delta || 16) / 1000);
      for (let i = 0; i < wx.sheets.length; i++) {
        const sh = wx.sheets[i];
        sh.t.tilePositionY -= sh.vy * sdt;
        sh.t.tilePositionX -= sh.vx * sdt;
      }
      if (wx.flash) {
        wx.t += (delta || 16);
        if (wx.t >= wx.nextFlash) {
          wx.t = 0; wx.nextFlash = 7000 + Math.random() * 9000;
          wx.flash.setAlpha(0.20);
          this.tweens.add({ targets: wx.flash, alpha: 0, duration: 220, ease: 'Quad.easeOut' });
        }
      }
    }
    // a slow frame must not slow the world: clamping at 40 ms made the gun fire
    // at a fraction of its rate and the shells crawl on a phone that dips below
    // 25 fps. 100 ms still guards against the multi-second delta of a tab switch.
    const dt = Math.min(delta, 100) / 1000;
    if (this.over) { this.updateWorld(dt, 0); return; }

    this.time0 += dt;
    this.runTime = (this.runTime || 0) + dt;
    if (this.escort) {
      const e = this.escort;
      const x0 = e.x - e.w * 0.45, x1 = e.x + e.w * 0.45;
      const y0 = e.y - e.h * 0.95, y1 = e.y - e.h * 0.05;
      const hits = [];
      this.eBullets.children.each(b => {
        if (b && b.active && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) hits.push(b);
      });
      hits.forEach(b => { if (b.active) { b.destroy(); this.hurtEscort(1); } });
    }
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'kills' &&
        this.mission.t0 && this.time0 - this.mission.t0 > this.mission.def.time) this.resolveMission(false);
    if (this.coop) { this.coopTick(dt); this.netEnemies(dt); }
    this.updateWorld(dt, this.tankVX);
    this.updatePlayer(dt);
    this.updatePickups();
    this.updateEnemies(dt);
    this.updateHomers(dt);
    this.updateBoss(dt);
    this.updateBullets();
    this.updateCombo(dt);
  }

  updateWorld(dt, vx) {
    const spd = this.groundSpeed + vx * 0.55;
    this.scroll += spd * dt;
    if (this.decals && this.decals.length) {
      for (let i = this.decals.length - 1; i >= 0; i--) {
        const d = this.decals[i];
        d.roadX -= spd * dt;
        d.x = d.roadX;
        if (d.roadX < -180) { d.destroy(); this.decals.splice(i, 1); }
      }
    }
    if (window.EngineAudio) {
      const a = Math.abs(spd);
      window.EngineAudio.speed(a <= 1 ? 0 : Math.min(1.25, a / 260));
    }
    if (this.plateLoop) {
      this.plateLoop.tilePositionX += spd * 0.62 * dt;
      if (this.plateNear) this.plateNear.tilePositionX += spd * dt;
      this.scrollDepth(spd, dt);
      this.grain.tilePositionX = (this.grain.tilePositionX + 8 * dt) % 128;
      return;
    }
    if (this.plateLayers) {
      this.plateLayers.forEach(l => { l.sprite.tilePositionX += spd * l.scroll * dt; });
      if (this.plateNear) this.plateNear.tilePositionX += spd * dt;
      this.scrollDepth(spd, dt);
      this.grain.tilePositionX = (this.grain.tilePositionX + 8 * dt) % 128;
      return;
    }
    this.far.tilePositionX += (spd * 0.16) * dt;
    this.blocks.tilePositionX += (spd * 0.32) * dt;
    this.street.tilePositionX += (spd * 0.72) * dt;
    this.ground.tilePositionX += spd * dt;
    this.fg.tilePositionX += spd * 1.35 * dt;
    this.ovh.tilePositionX += spd * 1.9 * dt;
    this.grain.tilePositionX = (this.grain.tilePositionX + 8 * dt) % 128;
  }

  updatePlayer(dt) {
    this.updateStick();
    // ---- movement
    let vx = 0;
    if (this.cursors.left.isDown || this.keyA.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.keyD.isDown) vx += 1;
    if (this.stick.active) {
      // a longer throw than the old 70 px, and a soft shoulder instead of a
      // cliff at the deadzone, so small thumb moves do not snap the tuk-tuk
      const d = clamp(this.stick.x - this.stick.x0, -this.stickR, this.stickR);
      const a = Math.abs(d);
      if (a <= this.stickDZ) vx = 0;
      else {
        const t = Math.min(1, (a - this.stickDZ) / (this.stickR - this.stickDZ));
        vx = Math.sign(d) * (t * t * (3 - 2 * t));
      }
    }
    this.tankVX = vx;
    this.tankX = clamp(this.tankX + vx * this.tankSpeed * dt, 80, GAME_W - 80);
    this.tankRoot.x = this.tankX;
    this.tankHit.x = this.tankX;
    if (this.tankHit.body) this.tankHit.body.reset(this.tankX, DRIVE_Y - 40);

    // lean + a little suspension bounce
    if (Math.abs(vx) > 0.08) {
      this.tankRoot.rotation = lerp(this.tankRoot.rotation, vx * 0.035, 0.15);
      this.tankRoot.y = DRIVE_Y + 4 + Math.sin(this.time0 * 26) * 1.2;
      if (Math.random() < 0.35) {
        this.fxDust.emitParticleAt(this.tankX - vx * 42, DRIVE_Y + 2, 1);
      }
    } else {
      this.tankRoot.rotation = lerp(this.tankRoot.rotation, 0, 0.2);
      this.tankRoot.y = DRIVE_Y + 4 + Math.sin(this.time0 * 3) * 1.0;
    }

    // ---- aiming: the turret is one sprite, rotated about its ring
    const px = this.tankX + this.aimPivot.x, py = DRIVE_Y + 4 + this.aimPivot.y;
    // a thumb is not a mouse: a tap within about 95px of an aircraft aims at the
    // aircraft, not at the pixel. Without it a first-timer taps the plane, the
    // shell passes 20px under it, and the game reads as broken
    let ax = this.aimX, ay = this.aimY;
    if (this.firing && this.enemies) {
      let best = null, bd = 110 * 110;
      this.enemies.children.each((e) => {
        if (!e || !e.active || e.dead) return;
        const dx = e.x - this.aimX, dy = e.y - this.aimY;
        const d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = e; }
      });
      // lead the target: a jet crosses 400px in a second, so aiming where it is
      // means hitting where it was
      if (best) { ax = best.x + (best.body ? best.body.velocity.x * 0.12 : 0); ay = best.y + 4; }
      else if (this.bossActive && this.boss && !this.bossKilled) {
        // the boss was never a candidate, so a thumb that tapped its hull got the
        // raw pixel: it bobs 28px, the shell passes under it, and the fight reads
        // as swallowing shots. A tap near the hull now goes to the hull.
        const dx = this.boss.x - this.aimX, dy = (this.boss.y + 10) - this.aimY;
        if (dx * dx + dy * dy < 130 * 130) { ax = this.boss.x; ay = this.boss.y + 10; }
      }
    }
    let ang = Math.atan2(ay - py, ax - px);
    ang = clamp(ang, -Math.PI * 0.97, -Math.PI * 0.03);
    this.aimAngle = ang;
    this.turretAngle = lerp(this.turretAngle, ang, 0.35);

    this.recoil = lerp(this.recoil, 0, 0.18);
    const dirX = Math.cos(this.turretAngle), dirY = Math.sin(this.turretAngle);
    this.turret.setRotation(this.turretAngle);
    this.turret.x = this.aimPivot.x - dirX * this.recoil;
    this.turret.y = this.aimPivot.y - dirY * this.recoil;

    // ---- firing
    if (this.fireCooldown > 0) this.fireCooldown -= dt * 1000;
    if (this.weaponTier > 0 && this.time0 > this.weaponUntil) {
      this.weaponTier = 0;
      // the revert is announced: the bolt goes out on the HUD and the gun coughs
      this.events.emit('hud:weapon', 0, 0);
      this.sound.play('sfx_shielddown', { volume: 0.22 });
      this.events.emit('hud:weaponout');
    }
    if (this.firing && this.fireCooldown <= 0) this.fire();

    if (this.invuln > 0) {
      this.invuln -= dt;
      this.tankRoot.alpha = (Math.sin(this.time0 * 40) > 0) ? 0.45 : 1;
      if (this.invuln <= 0) this.tankRoot.alpha = 1;
    }
  }

  /* the laser bolt: its own projectile, not the shell at 1.5x. A hot core with a
     cyan bloom, additive, so it reads as a beam at gameplay speed */
  makeLaserTexture() {
    const key = 'laserbolt';
    if (this.textures.exists(key)) return;
    const w = 128, h = 14;
    const tex = this.textures.createCanvas(key, w, h);
    const c = tex.getContext();
    const grad = c.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.00, 'rgba(90,220,255,0)');
    grad.addColorStop(0.12, 'rgba(90,220,255,0.85)');
    grad.addColorStop(0.45, 'rgba(200,250,255,1)');
    grad.addColorStop(0.62, 'rgba(255,255,255,1)');
    grad.addColorStop(0.88, 'rgba(90,220,255,0.85)');
    grad.addColorStop(1.00, 'rgba(90,220,255,0)');
    c.fillStyle = grad;
    c.fillRect(0, 3, w, h - 6);
    c.fillStyle = 'rgba(255,255,255,0.95)';
    c.fillRect(10, h / 2 - 1.5, w - 20, 3);
    tex.refresh();
  }

  /* a shot from the pool when there is one, so firing does not allocate a body
     and a sprite per trigger pull */
  _grabShot(x, y, key) {
    const b = this._bulletPool.pop();
    if (!b) return null;
    b.setTexture(key);
    b.setActive(true).setVisible(true);
    b.setPosition(x, y);
    b.body.enable = true;
    b.body.reset(x, y);
    b.prevX = x; b.prevY = y;
    // a pooled shell keeps its fields from the last life: a spent boss flag left
    // set made every recycled shell skip the boss for the rest of the fight, which
    // is exactly the "it swallows my shots" the recorder hit
    b._hitBoss = false;
    this.pBullets.add(b);
    return b;
  }

  _dropShot(b) {
    if (!b || !b.active) return;
    this.pBullets.remove(b, false, false);
    b.setActive(false).setVisible(false);
    if (b.body) { b.body.stop(); b.body.enable = false; }
    if (this._bulletPool.length < 26) this._bulletPool.push(b);
    else b.destroy();
  }

  /* pointer -> world, through this scene's own camera. Phaser's pointer.worldX
     came through a camera whose scroll was not applied, which is why the ring
     and the thumb disagreed. */
  screenToWorldX(sx) { return this.cameras.main.getWorldPoint(sx, 0).x; }
  screenToWorldY(sy) { return this.cameras.main.getWorldPoint(0, sy).y; }

  /* a finger, not a mouse: Phaser marks a pointer that came from touch */
  isTouchPointer(p) {
    if (!p) return false;
    if (p.wasTouch === true || p.pointerType === 'touch') {
      if (!this.touchSeen) { this.touchSeen = true; this.showStick(true); }
      return true;
    }
    return false;
  }

  showStick(on) {
    if (this.stickBox) this.stickBox.setVisible(!!on);
  }

  /* the fixed stick, drawn in the game scene so the ring and the touches share
     one camera. Look 2: segmented steel ring, hazard-striped segments, metal pad */
  buildStick() {
    const R = this.stickR;
    const box = this.add.container(this.stickAnchor.x, this.stickAnchor.y).setDepth(90);
    if (/debugstick/.test(location.search)) {
      this.add.circle(this.stickAnchor.x, this.stickAnchor.y, 6, 0xff00ff, 1).setDepth(60);
    }
    this.stickBox = box;
    // nothing on screen until the device is a phone or a finger lands
    box.setVisible(this.isTouch);
    // the owner's reference, re-created from his screenshot (there is no build of
    // ours that ever drew this): eight thick slate-blue arcs with clear gaps that
    // read as one broken circle, and a large glossy knob with a dark rim and a
    // bright highlight at the top, sitting on the ring.
    const gr = this.add.graphics();
    const N = 8, GAP = 0.33, TAU = Math.PI * 2, SLOT = TAU / N;
    for (let i = 0; i < N; i++) {
      const a0 = i * SLOT + GAP * SLOT * 0.5, a1 = (i + 1) * SLOT - GAP * SLOT * 0.5;
      gr.lineStyle(9, 0x2b333a, 0.88); gr.beginPath(); gr.arc(0, 0, R, a0, a1); gr.strokePath();
      gr.lineStyle(6.8, 0x4f5a63, 1); gr.beginPath(); gr.arc(0, 0, R, a0, a1); gr.strokePath();
      gr.lineStyle(1.6, 0x7f8a93, 0.35); gr.beginPath(); gr.arc(0, 0, R - 2.2, a0, a1); gr.strokePath();
    }
    box.add(gr);
    // the knob: glossy slate sphere, dark rim, bright highlight up and to the left
    const pad = this.add.graphics();
    pad.fillStyle(0x4b535c, 1).fillCircle(0, 2, 23);
    pad.fillStyle(0x6d767e, 1).fillCircle(0, 0, 22);
    pad.fillStyle(0x7f8993, 1).fillCircle(1.5, 2.5, 18.5);
    pad.fillStyle(0x98a1aa, 0.9).fillCircle(-5, -6.5, 12.5);
    pad.fillStyle(0xc6cfd7, 0.8).fillCircle(-7, -9.5, 6.5);
    pad.lineStyle(2.4, 0x343b42, 0.95).strokeCircle(0, 0, 22);
    this.stickPad = pad;
    box.add(pad);
  }

  updateStick() {
    if (!this.stickBox) return;
    const R = this.stickR;
    let dx = this.stick.x - this.stick.x0, dy = this.stick.y - this.stick.y0;
    const d = Math.hypot(dx, dy) || 0;
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    this.stickPad.setPosition(dx, dy);
  }

  muzzlePoint() {
    const px = this.tankX + this.aimPivot.x, py = DRIVE_Y + 4 + this.aimPivot.y;
    const SP = window.SPRITEPACK;
    const r = this.muzzleR || (SP && SP.active ? SP.muzzlePx : 50 * ART);
    return {
      x: px + Math.cos(this.turretAngle) * r,
      y: py + Math.sin(this.turretAngle) * r
    };
  }

  fire() {
    // a tap that lands somewhere new must not fire along the old bearing: the
    // turret swings over a few frames, so the first shot after a fresh aim would
    // otherwise leave while the barrel was still turning and miss by a barrel
    if (typeof this.aimAngle === 'number' && Math.abs(this.aimAngle - this.turretAngle) > 0.06) {
      this.turretAngle = this.aimAngle;
    }
    const m = this.muzzlePoint();
    const laser = this.weaponTier === 2;
    const speed = laser ? 2300 : 1250;
    // the rare pickup must never fire slower than the common one
    const cd = this.weaponTier === 1 ? 105 : laser ? 95 : 215;
    // carry the overshoot, so the gun keeps its exact cadence at any frame rate
    // instead of losing a slice of the gap every shot on a slow frame
    this.fireCooldown = Math.max(-cd, this.fireCooldown || 0) + cd;

    const EPS = window.ENEMYPACK;
    const packShot = EPS && EPS.active;
    const shotKey = laser ? 'laserbolt' : (packShot ? EPS.shell : 'shell');
    // a phone never needs more than a handful of shells in the air; past that the
    // oldest effect is the one that costs frames
    if (this.cheapFx && this.pBullets.countActive(true) > 16) return;
    // the pool is off: a recycled shell came out crawling (its body kept a
    // fraction of the speed), died of old age halfway across the street, and made
    // the boss look like it swallowed shots. A fresh shell per trigger pull is
    // what the game had before the pool, and it is cheap at this fire rate.
    let shot = null;
    if (shot) {
      shot.setBlendMode((!packShot || laser) ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
      shot.setAlpha(1);
    } else {
      shot = this.physics.add.image(m.x, m.y, shotKey);
      if (!packShot || laser) shot.setBlendMode(Phaser.BlendModes.ADD);
    }
    shot.setDepth(17);
    shot.setRotation(this.turretAngle);
    shot.setScale(laser ? 1 : 1.1);
    shot.damage = laser ? 3 : 1;
    shot.isLaser = laser;
    this.pBullets.add(shot);
    // velocity must be set after the group adopts the body, or the group resets it
    shot.body.setAllowGravity(false);
    shot.body.setVelocity(Math.cos(this.turretAngle) * speed, Math.sin(this.turretAngle) * speed);
    if (laser) {
      shot.body.setSize(46, 8);
    } else if (packShot) {
      shot.setFlipX(Math.cos(this.turretAngle) > 0);
      shot.body.setSize(18, 10);           // same hitbox as the old 28x10 shell
    }
    // a shell taken back out of the pool came out crawling: setSize/reset on a
    // recycled body left it at a fraction of the speed, so its shell died of old
    // age halfway across the street. The velocity is stamped last, every time.
    shot.body.setVelocity(Math.cos(this.turretAngle) * speed, Math.sin(this.turretAngle) * speed);
    this.time.delayedCall(2200, () => shot.active && this._dropShot(shot));

    // trail
    this.fxEmber.emitParticleAt(m.x, m.y, this.cheapFx ? 1 : 2);
    this.muzzle.setPosition(m.x, m.y).setRotation(this.turretAngle)
      .setVisible(true).setAlpha(1).setScale(ART * rand(0.85, 1.15));
    this.tweens.killTweensOf(this.muzzle);
    this.tweens.add({ targets: this.muzzle, alpha: 0, duration: 90, onComplete: () => this.muzzle.setVisible(false) });
    this.recoil = 9;
    // both sides tell the room they fired: the friend has to SEE the shot, not just
    // feel its damage
    if (this.coop && COOP.send.ev) {
      try {
        COOP.send.ev({ k: 'shot', x: m.x, y: m.y, a: this.turretAngle,
          d: shot.damage || 1, l: !!shot.isLaser });
      } catch (e) {}
    }
    // on a phone the shake and the zoom punch redraw the whole street with a new
    // camera transform on every trigger pull: that is the freeze he feels, so the
    // shot keeps its muzzle flash and its shell and drops the camera work
    if (!this.cheapFx) {
      this.juice.shake(0.0022, 70);
      this.juice.punch(1.004, 60);
    }
    this.buzz(9);
    this.sound.play(this.weaponTier === 2 ? 'sfx_laser' : pick(['sfx_tankfire', 'sfx_tankfire1', 'sfx_tankfire2']),
      { volume: 0.30, rate: rand(0.94, 1.08) });
    this.fxSpark.emitParticleAt(m.x, m.y, this.cheapFx ? 1 : 3);
  }

  updateBullets() {
    // arcade overlap alone tunnels at high bullet speeds on slow frames, so
    // every shot is also swept along the segment it travelled this frame
    const segHit = (x0, y0, x1, y1, ox, oy, r) => {
      const dx = x1 - x0, dy = y1 - y0;
      const L = dx * dx + dy * dy;
      let t = L > 0 ? ((ox - x0) * dx + (oy - y0) * dy) / L : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = x0 + dx * t, py = y0 + dy * t;
      return Math.hypot(ox - px, oy - py) <= r;
    };

    this.pBullets.children.each(b => {
      if (!b || !b.active) return;
      const x0 = b.prevX === undefined ? b.x : b.prevX;
      const y0 = b.prevY === undefined ? b.y : b.prevY;
      if (b.x < -140 || b.x > GAME_W + 140 || b.y < -140 || b.y > GAME_H + 60) { this._dropShot(b); return; }
      let done = false;
      this.enemies.children.each(e => {
        if (done || !e || !e.active || e.dead) return;
        if (segHit(x0, y0, b.x, b.y, e.x, e.y, Math.max(46, e.displayWidth * 0.34))) {
          done = true;
          this.onBulletHitEnemy(b, e);
        }
      });
      // the boss used to be a 170px circle around its centre: a shell vanished
      // more than a hundred pixels short of the hull, and the physics box behind
      // it counted the same shell a second time. Now it is the hull's own box,
      // swept along the frame, and a shell can only ever count once.
      if (!done && this.boss && this.bossReady && !b._hitBoss) {
        const hw = (this.bossHull ? this.bossHull.displayWidth : 330) * 0.46;
        const hh = (this.bossHull ? this.bossHull.displayHeight : 150) * 0.52;
        const bcx = this.boss.x, bcy = this.boss.y + 6;
        if (segHit(x0, y0, b.x, b.y, bcx, bcy, hh) ||
            segHit(x0, y0, b.x, b.y, bcx - hw * 0.7, bcy, hh * 0.9) ||
            segHit(x0, y0, b.x, b.y, bcx + hw * 0.7, bcy, hh * 0.9)) {
          b._hitBoss = true;
          this.fxSpark.emitParticleAt(b.x, b.y, this.cheapFx ? 2 : 5);
          this._dropShot(b);
          this.hurtBoss(b.damage || 1);
          done = true;
        }
      }
      if (b.active) { b.prevX = b.x; b.prevY = b.y; }
    });

    this.eBullets.children.each(b => {
      if (!b || !b.active) return;
      const x0 = b.prevX === undefined ? b.x : b.prevX;
      const y0 = b.prevY === undefined ? b.y : b.prevY;
      if (b.x < -200 || b.x > GAME_W + 200 || b.y > GAME_H + 140) { b.destroy(); return; }
      if (this.invuln <= 0 && !this.over &&
          segHit(x0, y0, b.x, b.y, this.tankX, DRIVE_Y - 40, 62)) {
        b.destroy();
        this.damagePlayer();
        return;
      }
      b.prevX = b.x; b.prevY = b.y;
    });
  }

  /* ---------------------------------------------------------------- enemies */
  /* a wave counts its own: how many it put on the street and how many the player
     actually killed. The wave is not over until those two numbers match. */
  spawnWaveEnemy(type, side, uid) {
    const e = this.spawnEnemy(type, side, uid);
    if (e) { e.wave = this.waveIndex; this.waveSpawned = (this.waveSpawned || 0) + 1; }
    return e;
  }

  spawnEnemy(type, side, uid) {
    const guestDriven = this.coop && this.coopRole === 'guest';
    // the street is aircraft now: a ground unit from the original wave table
    // becomes the nearest thing that flies, so no truck, dozer or tank drives in
    if (GROUND_TO_AIR[type]) type = GROUND_TO_AIR[type];
    const def = ENEMY[type];
    const SP = window.SPRITEPACK;
    const packHeli = SP && SP.active && type === 'copter';
    const EP = window.ENEMYPACK;
    const packTank = EP && EP.active && type === 'tank';
    let sheet = packHeli ? SP.heli
      : (packTank ? Phaser.Utils.Array.GetRandom(EP.tanks) : def.sheet);
    // a street can start before the aircraft art has finished arriving, and a
    // sprite born on a texture that is not there yet stays a black square for the
    // rest of its life. Fly the helicopter art instead and swap it when the real
    // sheet lands.
    let wantSheet = null;
    if (!this.textures.exists(sheet)) {
      wantSheet = sheet;
      const fbAir = (SP && SP.active && this.textures.exists(SP.heli)) ? SP.heli : null;
      const fbGround = this.textures.exists('enemy_tank') ? 'enemy_tank'
        : (this.textures.exists('truck') ? 'truck' : null);
      sheet = def.air ? (fbAir || fbGround || 'art_heli') : (fbGround || fbAir || 'art_heli');
      if (!this.textures.exists(sheet)) sheet = 'muzzle';
    }
    const scale = packHeli ? SP.heliScale : def.scale;
    const fromRight = side === 'right';
    const x = fromRight ? GAME_W + 160 : -160;
    const dir = fromRight ? -1 : 1;
    const y = def.air ? rand(150, 380) : DRIVE_Y - (def.groundDy || 52);

    const e = this.physics.add.sprite(x, y, sheet, 0);
    e.setDepth(10).setScale(scale / 3);
    e.body.setAllowGravity(false);
    e.body.moves = true;
    e.setFlipX(dir < 0);
    const D = diffOf(this);
    const B = this.waveBoost || { hp: 1, speed: 1 };
    // ceil, not round: a jet is 2 hp, so a 15% harder city rounded back to 2 and
    // the ramp flattened to nothing on exactly the enemies he meets first
    e.hp = Math.max(1, Math.ceil(def.hp * D.hp * B.hp - 0.001)); e.maxHp = e.hp;
    e.type = type; e.dir = dir; e.baseY = y;
    // the first aircraft of the whole campaign is a gift: already on screen, one
    // hit from falling, so a first-timer's first twenty seconds contain a kill
    if (this.missionData && this.missionData.flat === 0 && uid === '0:0') {
      e.hp = 1; e.maxHp = 1;
      e.setPosition(GAME_W * 0.78, 250);
      e.baseY = 250;
      // it holds still just long enough to be shot at: a first-timer's first
      // aircraft should not fly past him while he works out which thumb to use.
      // The hold has to run after the spawn sets its speed, so it is deferred.
      this.time.delayedCall(0, () => {
        if (!e.active || e.dead) return;
        e.speed = 0;
        if (e.body) e.setVelocityX(0);
      });
      this.time.delayedCall(1900, () => {
        if (!e.active || e.dead) return;
        e.speed = def.speed * 0.75;
        if (e.body) e.setVelocityX(e.dir * e.speed);
      });
    }
    e.wantSheet = wantSheet;
    e.uid = uid || (type + ':' + Math.round(x) + ':' + Math.round(y));
    e.t = rand(0, 6); e.fireAt = rand(700, 1600) * D.fire;
    e.speed = def.speed * D.speed * B.speed;
    // one behaviour per city, so a Luxor fight is not an Alexandria fight
    const plate = (this.missionData && this.missionData.city && this.missionData.city.plate) || null;
    if (plate === 'aswan' && def.air) e.shielded = true;              // one hit is absorbed
    if (plate === 'cairo' && type === 'copter') { e.speed *= 0.6; e.fireAt *= 0.6; e.hover = true; }
    if (plate === 'luxor') e.speed *= 1.12;                            // fast, and they weave
    // Embaba is the street the game is named after, so it flies its aircraft low
    // over the shop signs instead of high above them: the same hulls, closer to
    // the tank, which reads as a different fight without touching hp or speed
    // a look, not a difficulty: the offset is normalised back out of the shots
    // below, and bombers are left alone because a bomb falls, it is not aimed
    // by city id, not by plate: Embaba draws on the giza plate, so a plate test
    // here silently matched nothing and the street flew exactly like Cairo
    const cityId = (this.missionData && this.missionData.city && this.missionData.city.id) || null;
    if (cityId === 'embaba' && def.air && type !== 'bomber') { e.y += 46; e.baseY = e.y; e.lowFly = true; }
    this.enemies.add(e);

    // tread/wing animation where the art has frames
    const m = this.cache.json.get('manifest').sheets[def.sheet];
    // the pack art is a single still, so it skips the frame animation below - but
    // it must not skip the speed. Returning here before setVelocityX left every
    // pack helicopter parked at its spawn x, off the edge of the street: it never
    // came on screen, never got shot, never left, and the wave it belonged to
    // could never clear. That was the empty street in مرسى المراكب, which fields
    // three copters, and the two copters the boss brings with it.
    if (packHeli || packTank) { if (!guestDriven) e.setVelocityX(dir * e.speed); return e; }
    if (m && m.frames > 1) {
      const key = 'anim_' + def.sheet;
      if (!this.anims.exists(key)) {
        this.anims.create({
          key, frames: this.anims.generateFrameNumbers(def.sheet, { start: 0, end: m.frames - 1 }),
          frameRate: type === 'tank' ? 12 : 16, repeat: -1
        });
      }
      e.play(key);
    }
    // the guest's enemies are placed by the host's snapshot, so they must not carry
    // their own velocity: the physics step was dragging them away from it
    if (!guestDriven) e.setVelocityX(dir * e.speed);

    if (def.air && !guestDriven) {
      this.tweens.add({
        targets: e, y: y + rand(-26, 26), duration: rand(1400, 2200),
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
      });
    }
    return e;
  }

  updateEnemies(dt) {
    this.enemies.children.iterate((e) => {
      if (!e || !e.active) return;
      if (e.wantSheet && this.textures.exists(e.wantSheet)) {
        e.setTexture(e.wantSheet);
        e.wantSheet = null;
      }
      // in a room the guest's enemies are drawn from the host's snapshot: they do
      // not fly or leave on their own, or the two streets drift apart. They DO
      // still shoot at the guest's tank, because a player's own hull and shield are
      // his own business - otherwise the guest could never be hit at all.
      const frozen = this.coop && this.coopRole === 'guest';
      e.t += dt;
      const onScreen = e.x > 40 && e.x < GAME_W - 40;

      if (onScreen && !e.dead) {
        e.fireAt -= dt * 1000;
        if (e.fireAt <= 0) {
          e.fireAt = rand(900, 1900);
          this.enemyFire(e);
        }
      }
      if (frozen) return;   // position, holding and leaving are the host's call
      // ground units stop and hold their stretch of street; the dozer keeps
      // coming, because its whole job is the plow (the original's "war plow")
      const gdef = ENEMY[e.type];
      if (gdef && !gdef.air && onScreen && e.type !== 'dozer') {
        if (!e.holding) { e.holding = true; e.setVelocityX(0); }
        e.x += Math.sin(e.t * 0.8) * 0.2;
      }
      if (e.type === 'dozer' && !e.dead) {
        const dx = this.tankX - e.x;
        if (Math.abs(dx) < 78) {
          this.damagePlayer();
          this.boom(e.x, e.y - 12, 1.05);
          this.removeEnemy(e);
        } else if (Math.abs(dx) < 460) {
          e.setVelocityX(Math.sign(dx) * gdef.speed);
          e.setFlipX(dx < 0);
        }
      }
      // an aircraft that reaches the far edge turns and comes back: it is in the
      // wave until it is shot, and it used to just leave, which let a wave clear
      // with the player standing still
      if (gdef && gdef.air && !e.dead) {
        if (e.x < 40 && e.dir < 0) { e.dir = 1; e.setFlipX(false); e.setVelocityX(Math.abs(e.speed || gdef.speed)); }
        else if (e.x > GAME_W - 40 && e.dir > 0) { e.dir = -1; e.setFlipX(true); e.setVelocityX(-Math.abs(e.speed || gdef.speed)); }
      }
      if (e.x < -420 || e.x > GAME_W + 420) this.removeEnemy(e);
    });
  }

  /* Embaba's aircraft fly 46px lower. The look stays, the fight does not change:
     the shot is slowed by exactly the ratio the distance shrank, so a bullet from
     a low jet reaches the tank in the same time it would from a normal height. */
  normalShotSpeed(e, speed) {
    if (!e || !e.lowFly) return speed;
    const px = this.tankX, py = DRIVE_Y - 40;
    const d1 = Math.hypot(px - e.x, py - e.y);
    const d0 = Math.hypot(px - e.x, py - (e.y - 46));
    return speed * Math.min(1, d1 / Math.max(1, d0));
  }

  enemyFire(e) {
    if (e.dead || this.over) return;
    const px = this.tankX, py = DRIVE_Y - 40;
    if (e.type === 'tank') {
      // straight shell along the ground
      const ang = Math.atan2(py - e.y, px - e.x);
      this.shootAt(e.x, e.y - 18, ang, 520, 0xff8a3c);
      this.sound.play('sfx_enemytankgun', { volume: 0.24 });
      this.fxSmoke.emitParticleAt(e.x, e.y - 18, 2);
    } else if (e.type === 'truck') {
      // the original's Power truck: rocket-propelled grenades
      const ang = Math.atan2(py - e.y, px - e.x);
      this.shootAt(e.x, e.y - 30, ang, 360, 0xffb060);
      this.sound.play('sfx_enemyfire', { volume: 0.22, rate: 0.92 });
      this.fxSmoke.emitParticleAt(e.x, e.y - 30, 2);
    } else if (e.type === 'dozer') {
      return;                                  // no gun: it only rams
    } else if (e.type === 'bomber') {
      const EBm = window.ENEMYPACK;
      const packBomb = EBm && EBm.active && this.textures.exists(EBm.bomb);
      const b = this.physics.add.image(e.x, e.y + 20, packBomb ? EBm.bomb : 'v_bomb', 0)
        .setScale(0.5).setDepth(11);
      if (EBm && EBm.active) b.setRotation(Math.PI * 0.5);
      this.eBullets.add(b);
      b.body.setAllowGravity(true);
      b.body.setGravityY(420);
      b.body.setVelocityY(80);
      b.body.setVelocityX(e.dir * 60);
      this.time.delayedCall(6000, () => b.active && b.destroy());
      this.sound.play('sfx_bombfall', { volume: 0.18, rate: rand(0.9, 1.1) });
    } else if (e.type === 'jet') {
      const ang = Math.atan2(py - e.y, px - e.x);
      this.shootAt(e.x, e.y, ang, this.normalShotSpeed(e, 700), 0xffd08a);
      this.sound.play('sfx_enemyfire', { volume: 0.16 });
    } else {
      const ang = Math.atan2(py - e.y, px - e.x) + rand(-0.08, 0.08);
      this.shootAt(e.x, e.y + 8, ang, this.normalShotSpeed(e, 430), 0xff6a3c);
      this.sound.play('sfx_enemyfire', { volume: 0.2, rate: rand(0.9, 1.15) });
      this.fxSpark.emitParticleAt(e.x, e.y + 8, 2);
    }
  }

  shootAt(x, y, ang, speed, tint) {
    const EP = window.ENEMYPACK;
    const packRocket = EP && EP.active && this.textures.exists(EP.rocket);
    const s = packRocket
      ? this.physics.add.image(x, y, EP.rocket).setDepth(15)
      : this.physics.add.image(x, y, 'orbShot').setDepth(15).setTint(tint)
        .setBlendMode(Phaser.BlendModes.ADD);
    this.eBullets.add(s);
    s.body.setAllowGravity(false);
    s.body.setVelocity(Math.cos(ang) * speed, Math.sin(ang) * speed);
    if (packRocket) { s.setFlipX(Math.cos(ang) > 0); s.body.setSize(18, 12); }
    this.time.delayedCall(5000, () => s.active && s.destroy());
    return s;
  }

  onBulletHitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.active || enemy.dead) return;
    this.fxSpark.emitParticleAt(bullet.x, bullet.y, this.cheapFx ? 3 : 6);
    // sound only: a hit has to be heard. Armour gets a harder clank, everything
    // else the standard slug, and the rate wanders so a burst does not machine-gun
    const armoured = enemy.type === 'tank' || enemy.type === 'dozer';
    this.sound.play(armoured ? 'sfx_deflect' : 'sfx_bullethit',
      { volume: armoured ? 0.26 : 0.34, rate: rand(0.92, 1.14) });
    const dmg = bullet.damage || 1;
    this._dropShot(bullet);
    // in a room the guest's shells are cosmetic: its hits are decided by the host
    if (this.coop && this.coopRole === 'guest') return;
    this.hurtEnemy(enemy, dmg);
    if (this.coop) this.netDamage(enemy.uid, dmg);
  }

  hurtEnemy(e, dmg) {
    // Aswan's aircraft carry a shield: the first hit is absorbed, with a bright
    // flash and a refused clang, and the next one kills. No rule to learn, the
    // plane simply does not fall the first time you hit it.
    if (e.shielded) {
      e.shielded = false;
      this.flashHit(e);
      if (this.fxSpark) this.fxSpark.emitParticleAt(e.x, e.y, 12);
      try { this.sound.play('sfx_denied', { volume: 0.32 }); } catch (err) {}
      return;
    }
    e.hp -= dmg;
    this.flashHit(e);
    // the sparks and the slug's own clank already happen in onBulletHitEnemy, at
    // the bullet's position rather than the aircraft's centre. Doing them here as
    // well played every hit twice and threw the sparks off the impact point.
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    const def = ENEMY[e.type] || { score: 100 };
    this.spawnWreck(e);
    this.boom(e.x, e.y, e.type === 'tank' ? 1.15 : 0.9);
    // the score belongs to the host: the guest reads it out of the snapshot, so it
    // must not add its own on top. It did, which put +130 popups on the guest's
    // screen while its own score readout sat at zero waiting for the host's number
    const guestScore = this.coop && this.coopRole === 'guest';
    if (!guestScore) {
      this.addScore(def.score);
      if (def.score) this.events.emit('hud:pop', e.x, e.y - 26, def.score);
    }
    if (!(this.coop && this.coopRole === 'guest')) this.kills++;
    if (e.wave !== undefined && e.wave === this.waveIndex) this.waveKilled = (this.waveKilled || 0) + 1;
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'kills') {
      const only = this.mission.def.only;
      if ((!only || only === e.type) && !(this.coop && this.coopRole === 'guest')) {
        this.mission.got++;
        this.events.emit('hud:mission:progress', { got: this.mission.got, target: this.mission.def.target });
        if (this.coop && this.coopRole === 'host') this.coopMission({ got: this.mission.got, state: this.mission.state });
        if (this.mission.got >= this.mission.def.target) this.resolveMission(true);
      }
    }
    this.maybeDropPickup(e.x, e.y);
    this.removeEnemy(e);
  }

  /* the aircraft does not vanish inside its own fireball: it comes down. The
     wreck is decoration only, no body, no collision, nothing can target it, and
     the count is capped so a busy street never costs a frame on a phone */
  spawnWreck(e) {
    if (!e || !e.texture) return;
    const key = e.texture.key;
    if (!key || !this.textures.exists(key)) return;
    this._wrecks = this._wrecks || [];
    if (this._wrecks.length >= 8) return;
    const w = this.add.sprite(e.x, e.y, key, 0).setDepth(9)
      .setScale(e.scaleX || 1).setFlipX(!!e.flipX);
    if (w.setTint) w.setTint(0x6b5a48);
    const fall = rand(300, 420), drift = (e.dir || 1) * rand(60, 150), spin = rand(-300, 300);
    this._wrecks.push(w);
    this.tweens.add({
      targets: w, y: e.y + fall, x: e.x + drift, angle: spin,
      alpha: { from: 1, to: 0.2 }, duration: rand(700, 900), ease: 'Quad.easeIn',
      onComplete: () => {
        this._wrecks = this._wrecks.filter((x) => x !== w);
        w.destroy();
      }
    });
    let puffs = 0;
    this.time.addEvent({
      delay: 85, repeat: 7,
      callback: () => {
        if (!w.active) return;
        const smoke = this.fxWreck || this.fxSmoke;
        if (smoke) smoke.emitParticleAt(w.x, w.y, 3);
        if (this.fxEmber && (puffs++ % 3 === 0)) this.fxEmber.emitParticleAt(w.x, w.y, 2);
      }
    });
  }

  removeEnemy(e) {
    if (!e.active) return;
    e.active = false;
    this.tweens.killTweensOf(e);
    e.destroy();
  }

  /* -------------------------------------------------------------------- fx */
  // white flash on impact: tint where the renderer supports it, plus a
  // scale/alpha punch that reads on every renderer
  flashHit(obj) {
    if (!obj) return;
    if (this.game.renderer.type === Phaser.WEBGL) {
      // a warm multiply, not a white fill: setTintFill painted the whole sprite
      // flat white for 50 ms, which read as an untextured white blob in flight
      obj.setTint(0xffe0a8);
      this.time.delayedCall(70, () => obj.active && obj.clearTint());
    }
    this.tweens.killTweensOf(obj);
    obj.setScale(obj.scaleX * 1.09);
    this.tweens.add({ targets: obj, scaleX: obj.scaleX / 1.09, scaleY: obj.scaleY / 1.09, duration: 90, ease: 'Quad.easeOut' });
  }

  decal(x, y, scale) {
    if (!this.textures.exists('scorch')) return;
    const d = this.add.image(x, Math.min(DRIVE_Y + 8, Math.max(520, y)), 'scorch')
      .setDepth(9).setAlpha(0).setScale((scale || 1) * 0.9);
    // a scorch belongs to the road, not to the screen: it has to travel with it
    d.roadX = d.x;
    this.decals = this.decals || [];
    this.decals.push(d);
    this.tweens.add({ targets: d, alpha: 0.5, duration: 120,
      onComplete: () => this.tweens.add({ targets: d, alpha: 0, delay: 7000, duration: 2600,
        onComplete: () => { const i = this.decals.indexOf(d); if (i >= 0) this.decals.splice(i, 1); d.destroy(); } }) });
  }

  /* the phone in his pocket answers the gun: short for a shot, longer for a kill */
  /* the phone's own buzz, and a switch for it: some people want the rumble on
     every hit, some cannot stand it, and only they can decide which they are */
  hapticsOn() { try { return localStorage.getItem('embaba.haptic') !== '0'; } catch (e) { return true; } }
  setHaptics(on) {
    try { localStorage.setItem('embaba.haptic', on ? '1' : '0'); } catch (e) {}
    this.events.emit('hud:haptic', on);
  }
  toggleHaptics() { this.setHaptics(!this.hapticsOn()); return this.hapticsOn(); }
  buzz(p) {
    if (!this.hapticsOn()) return;
    try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not every browser allows it */ }
  }

  /* The 'boom' anim is declared in Boot, but the sheet only arrives with the
     level, so it was created empty and every play() threw. Rebuild it on demand
     and never let a missing animation take the scene down mid-fight. */
  ensureBoomAnim() {
    const a = this.anims.get('boom');
    if (a && a.frames && a.frames.length) return true;
    if (a) this.anims.remove('boom');
    if (!this.textures.exists('explosion')) return false;
    const total = this.textures.get('explosion').frameTotal - 1; // minus __BASE
    if (total < 1) return false;
    try {
      this.anims.create({
        key: 'boom',
        frames: this.anims.generateFrameNumbers('explosion', { start: 0, end: total - 1 }),
        frameRate: 34, repeat: 0
      });
      return true;
    } catch (e) { return false; }
  }

  playBoom(ex) {
    try {
      if (this.ensureBoomAnim()) { ex.play('boom'); return true; }
    } catch (e) { /* fall through to the tween below */ }
    this.tweens.add({ targets: ex, alpha: 0, scaleX: ex.scaleX * 1.4, scaleY: ex.scaleY * 1.4,
      duration: 260, ease: 'Quad.easeOut', onComplete: () => ex.destroy() });
    return false;
  }

  boom(x, y, scale) {
    scale = scale || 1;
    this.decal(x, y, scale);
    const ex = this.add.sprite(x, y, 'explosion', 0).setDepth(18).setScale(scale * 1.15)
      .setBlendMode(Phaser.BlendModes.NORMAL);
    if (this.playBoom(ex)) ex.on('animationcomplete', () => ex.destroy());
    this.fxSpark.emitParticleAt(x, y, 10);
    this.fxEmber.emitParticleAt(x, y, 6);
    this.fxSmoke.emitParticleAt(x, y, 4);
    this.fxDebris.emitParticleAt(x, y, 5);
    // a kill has to land harder than taking a scratch: the player's own hit
    // shakes at 0.014, so this sits above a hit and below being hurt
    this.juice.shake(0.010 * scale, 220 * scale);
    this.buzz(scale > 1 ? 26 : 16);
    this.sound.play('sfx_smallexplode', { volume: 0.28 * Math.min(1.2, scale), rate: rand(0.9, 1.1) });
  }

  bigBoom(x, y, scale) {
    scale = scale || 1.6;
    const ex = this.add.sprite(x, y, 'explosion', 0).setDepth(19).setScale(scale)
      .setBlendMode(Phaser.BlendModes.ADD);
    if (this.playBoom(ex)) ex.on('animationcomplete', () => ex.destroy());
    this.fxSpark.emitParticleAt(x, y, 22);
    this.fxEmber.emitParticleAt(x, y, 14);
    this.fxSmoke.emitParticleAt(x, y, 10);
    this.fxDebris.emitParticleAt(x, y, 12);
    this.juice.shake(0.016, 320);
    this.buzz([30, 26, 45]);
    this.juice.flash(0xffd0a0, 0.5, 120);
    this.sound.play('sfx_bigexplode', { volume: 0.42, rate: rand(0.92, 1.05) });
  }

  /* --------------------------------------------------------------- scoring */
  addScore(n) {
    // one score: in a room the host's number is the number, the guest is told it
    if (this.coop && this.coopRole === 'guest') return;
    const now = this.time0;
    if (now - this.comboAt < 3.2) this.combo = Math.min(5, this.combo + 1);
    else this.combo = 1;
    this.comboAt = now;
    const gained = Math.round(n * this.combo);
    this.score += gained;
    this.events.emit('hud:score', this.score, this.combo);
    return gained;
  }

  updateCombo(dt) {
    if (this.combo > 1 && this.time0 - this.comboAt > 3.2) {
      this.combo = 1;
      this.events.emit('hud:combo', 1);
    }
  }

  /* --------------------------------------------------------------- pickups */
  /* one roll per kill, with a floor under a bad stretch */
  maybeDropPickup(x, y) {
    if (!this.pickups) return;
    this.killsSinceDrop++;
    const live = this.pickups.getChildren().filter(p => p && p.active).length;
    if (live >= DROP.max) return;
    // later cities put more aircraft in the air, so they also hand out more
    // weapons: the player's firepower has to climb with the street or the end
    // becomes a wall instead of a fight
    const flat = (this.missionData && typeof this.missionData.flat === 'number') ? this.missionData.flat : 0;
    const boost = 1 + flat * 0.03;
    if (this.time0 - this.lastDropAt < DROP.gap / boost) return;
    if (Math.random() >= DROP.chance * boost && this.killsSinceDrop < DROP.pity) return;
    this.killsSinceDrop = 0;
    this.lastDropAt = this.time0;
    this.dropPickup(x, y);
  }

  dropPickup(x, y, forceKind) {
    let kind = forceKind;
    if (!kind) {
      const total = DROP.weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      let i = 0;
      while (i < DROP.kinds.length - 1 && (r -= DROP.weights[i]) > 0) i++;
      kind = DROP.kinds[i];
    }
    const p = this.physics.add.image(x, y, 'powerup', kind === 'armor' ? 0 : kind === 'rapid' ? 1 : kind === 'laser' ? 2 : 3)
      .setDepth(13).setScale(2);
    p.kind = kind;
    this.pickups.add(p);
    p.body.setAllowGravity(false);
    p.body.setVelocity(rand(-40, 40), -90);
    this.tweens.add({ targets: p, angle: 360, duration: 2200, repeat: -1 });
    // float down to the ground line and wait
    this.time.delayedCall(1400, () => {
      if (!p.active) return;
      this.tweens.add({ targets: p, y: DRIVE_Y - 40, duration: 700, ease: 'Quad.easeOut' });
      p.body.setVelocity(0, 0);
    });
    this.time.delayedCall(9000, () => { if (p.active) { this.fxSmoke.emitParticleAt(p.x, p.y, 3); p.destroy(); } });
  }

  /* The overlap between the pickup group and the tank hit box does not fire:
     the tank hit object ends up with no body once the scene is running, so the
     player could drive straight through a drop and never get it. Collect on
     distance instead: a handful of pickups on screen, so it costs nothing. */
  updatePickups() {
    if (!this.pickups) return;
    const ty = DRIVE_Y - 40;
    this.pickups.children.iterate((p) => {
      if (!p || !p.active) return;
      if (Math.abs(p.x - this.tankX) < 64 && Math.abs(p.y - ty) < 78) this.onPickup(p);
    });
  }

  onPickup(pickup, tank) {
    if (!pickup.active) return;
    const kind = pickup.kind;
    pickup.destroy();
    // the friend should know what was taken off the street, and by whom
    if (this.coop && COOP.send.ev) {
      try { COOP.send.ev({ k: 'pick', kind }); } catch (e) {}
    }
    if (kind === 'armor') {
      this.armor = Math.min(this.maxArmor, this.armor + 1);
      this.events.emit('hud:armor', this.armor);
      this.sound.play('sfx_upgrade', { volume: 0.4 });
    } else if (kind === 'rapid') {
      this.setWeapon(1, 15000);
      this.sound.play('sfx_powerup', { volume: 0.4 });
    } else if (kind === 'laser') {
      this.setWeapon(2, 14000);
      this.sound.play('sfx_megalaser_start', { volume: 0.4 });
      // the archive's own laser line runs 12 s: a refresh must not stack a second
      if (this.time0 >= this.laserLineUntil) {
        this.laserLineUntil = this.time0 + 12;
        this.voice('megalaser');
      }
    } else if (kind === 'atomic') {
      this.nukes = Math.min(2, this.nukes + 1);
      this.events.emit('hud:nukes', this.nukes);
      this.sound.play('sfx_powerup', { volume: 0.5 });
    }
  }

  setWeapon(tier, ms) {
    this.weaponTier = tier;
    this.weaponDur = ms / 1000;
    this.weaponUntil = this.time0 + ms / 1000;
    this.events.emit('hud:weapon', tier, ms);
  }

  // a loaded nuke, fired with N or a tap on the trefoil
  fireNuke() {
    if (this.over || this.paused) return;
    if (this.nukes <= 0) { this.sound.play('sfx_buttonup', { volume: 0.2 }); return; }
    this.nukes--;
    this.events.emit('hud:nukes', this.nukes);
    this.atomic();
  }

  atomic() {
    this.voice('atomictank');
    this.juice.flash(0xffffff, 0.9, 420);
    this.juice.shake(0.02, 600);
    this.sound.play('sfx_nukeblast', { volume: 0.6 });
    // the nuke punch is relative to the render scale too: zooming to a flat 1
    // left a phone at 0.72 zoomed in for the rest of the run
    const rs = (typeof RS !== 'undefined' && RS > 0) ? RS : 1;
    if (!camFxOff()) {
      this.cameras.main.zoomTo(rs * 1.06, 260, 'Quad.easeOut', true, (cam, p) => {
        if (p === 1) cam.zoomTo(rs, 420, 'Quad.easeIn');
      });
    }
    const x = this.tankX, y = DRIVE_Y - 90;
    const ring = this.add.circle(x, y, 20, 0xffe0b0, 0.9).setDepth(25).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: ring, radius: 900, alpha: 0, duration: 700, ease: 'Cubic.easeOut',
      onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy()
    });
    this.time.delayedCall(120, () => {
      this.enemies.children.each(e => {
        if (e && e.active) { this.addScore(50); this.boom(e.x, e.y, 1); this.removeEnemy(e); }
      });
      this.eBullets.clear(true, true);
      if (this.boss) this.hurtBoss(8);
    });
  }

  /* ------------------------------------------------------------ wave logic */
  startIntro() {
    if (this.started) return;
    this.started = true;
    const L = LEVELS[this.levelIndex];
    // A first-timer's opening banner named the street and nothing else, so the
    // first thing he read said where he was and not what to do. His first run
    // says the job; every run after it gets the street's own name back.
    let firstRun = false;
    try {
      firstRun = !localStorage.getItem('embaba.played');
      if (firstRun) localStorage.setItem('embaba.played', '1');
    } catch (e) {}
    if (!this.mission) this.events.emit('hud:wave',
      (firstRun && !this.coop) ? 'أسقط الطيارات — اسحب تحرك، دوس تولّع' : (L.name + ' — ' + L.sub), true);
    this.voice('getready');
    if (this.mission) {
      const m = this.mission.def;
      this.events.emit('hud:mission:title', {
        n: ((this.missionData && this.missionData.flat) || 0) + 1,
        station: (this.missionData && this.missionData.city && this.missionData.city.name) || L.name,
        line: m.line
      });
      this.time.delayedCall(900, () => this.events.emit('hud:mission', {
        title: m.title, line: m.line, kind: m.kind, reward: m.reward, wave: m.wave
      }));
      if (m.kind === 'escort') this.time.delayedCall(4200, () => this.startEscort(m));
    }
    this.time.delayedCall(2200, () => this.voice('prepare'));
    if (!(this.coop && this.coopRole === 'guest')) this.time.delayedCall(3600, () => this.nextWave());
  }

  nextWave() {
    this.waveIndex++;
    this.waveHits = 0; this.waveClosed = false;
    // every wave is harder than the one before it: more of them, faster, tougher
    const step = Math.max(0, this.waveIndex);
    this.waveBoost = { hp: 1 + 0.12 * step, speed: 1 + 0.05 * step, extra: step };
    this.waveSpawned = 0; this.waveKilled = 0;
    this.waveTotal = 0; this._refield = false;
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'kills' &&
        !this.mission.t0) this.mission.t0 = this.time0;
    const waves = this.missionWaves || PATTERNS[LEVELS[this.levelIndex].id] || WAVES;
    if (this.waveIndex >= waves.length) { this.startBoss(); return; }
    const w = waves[this.waveIndex];
    const stage = LEVELS[this.levelIndex];
    const city = this.missionData && this.missionData.city;
    const nm = (stage.waves && stage.waves[this.waveIndex]) || w.name;
    // a mission is fought on its own city's street: name that street, not stage one's
    // one moment per mission that is not just another wave: the third wave comes
    // as a named assault, tighter and announced differently. The boss missions
    // already have their beat, so they keep their numbering.
    const assault = this.waveIndex === 2 && !(this.mission && this.mission.def.kind === 'boss');
    const place = city ? city.name : stage.name;
    const label = assault
      ? 'هجوم على ' + place
      : (city
        ? (this.waveIndex === 0 ? 'الموجة ١ — ' + city.name
          : 'الموجة ' + arNum(this.waveIndex + 1) + ' — ' + city.name)
        : (this.waveIndex === 0 ? 'الموجة ١ — ' + stage.name : nm));
    this.events.emit('hud:wave', label, assault);
    if (assault) { try { this.sound.play('sfx_alert', { volume: 0.4 }); } catch (e) {} }
    const D = diffOf(this);
    // the host puts the street on the road; the guest's enemies arrive in its
    // snapshot. If the guest spawned its own too, every enemy would exist twice.
    // the roster this wave can re-field if anything flies off the street, and the
    // exact number that has to die before the street counts as clear
    this.waveRoster = w.spawn.map(([type, side]) => [type, side]);
    this.waveTotal = w.spawn.length + step;
    if (!(this.coop && this.coopRole === 'guest')) {
      w.spawn.forEach(([type, side, at], slot) => {
        // the id is the wave and the slot in the wave table, so both clients name
        // the same enemy the same thing without having to sync the spawn itself
        const uid = this.waveIndex + ':' + slot;
        // Port Said's bombers come in formation, not in a queue
        const plate0 = (city && city.plate) || '';
        const bunch = (plate0 === 'portsaid' && type === 'bomber') ? 0.45
          : (plate0 === 'luxor' && type === 'jet') ? 0.5 : 1;
        const gap = D.gap * (assault ? 0.62 : 1) * bunch;
        this.time.delayedCall(Math.round(at * gap), () => { if (!this.over) this.spawnWaveEnemy(type, side, uid); });
      });
      // the extra bodies that make the later waves heavier
      for (let k = 0; k < step; k++) {
        const pick = w.spawn[k % w.spawn.length];
        const at = w.spawn[w.spawn.length - 1][2] + 900 + k * 600;
        this.time.delayedCall(Math.round(at * D.gap), () => {
          if (!this.over) this.spawnWaveEnemy(pick[0], (k % 2) ? 'left' : 'right', this.waveIndex + ':x' + k);
        });
      }
    }
    this.waveEndAt = this.time.now + 999999;
    this.waveDone = false;
    // wait until the street is clear
    this.time.delayedCall(Math.round(w.spawn[w.spawn.length - 1][2] * D.gap) + 2600,
      () => { this.checkWaveClear(); });
  }

  /* One place decides that a wave is over and the next one starts. It looks at
     state (street closed, nothing alive, nobody dead) instead of trusting a
     chain of timers, so a dropped timer can never leave the street empty. */
  waveWatch() {
    if (this.coop && this.coopRole === 'guest') return;   // the host decides waves
    if (this.over || this.bossActive || this._wavePending) return;
    if (!this.waveClosed || !this.enemies || this.enemies.countActive(true) > 0) return;
    this._wavePending = true;
    this.time.delayedCall(400, () => {
      this._wavePending = false;
      if (this.over || this.bossActive) return;
      if (!this.waveClosed || this.enemies.countActive(true) > 0) return;
      this.nextWave();
    });
  }

  /* the stragglers: an enemy that leaves the street alive is put back on it, so
     the only way past a wave is to kill what it brought */
  refieldWave(missing) {
    if (this._refield) return;
    this._refield = true;
    const roster = this.waveRoster || [['jet', 'right']];
    const n = Math.min(3, Math.max(1, missing));
    for (let k = 0; k < n; k++) {
      const pick = roster[k % roster.length];
      this.time.delayedCall(500 + k * 450, () => {
        if (this.over || this.bossActive) return;
        this.spawnWaveEnemy(pick[0], (k % 2) ? 'left' : 'right', this.waveIndex + ':r' + this.refieldN + ':' + k);
      });
    }
    this.refieldN = (this.refieldN || 0) + 1;
    this.time.delayedCall(500 + n * 450 + 1400, () => { this._refield = false; this.checkWaveClear(); });
  }

  checkWaveClear() {
    if (this.coop && this.coopRole === 'guest') return;   // the host decides waves
    if (this.over || this.bossActive) return;
    const alive = this.enemies.countActive(true);
    if (alive > 0) { this.time.delayedCall(400, () => this.checkWaveClear()); return; }
    // nothing alive, but not everything dead: the ones that flew off the street
    // come back. A wave ends on kills, never on an empty screen.
    const need = this.waveTotal || 0, got = this.waveKilled || 0;
    if (got < need) { this.refieldWave(need - got); return; }
    if (!this.waveClosed) {
      this.waveClosed = true;
      if (this.mission && this.mission.state === 'active' && this.mission.def.kind === 'clean' &&
          this.mission.def.wave === this.waveIndex) {
        // the first city's no-hit mission is where a new player is still learning
        // the stick, so one hit is allowed there and only there. From the second
        // city on, «من غير خدش» means exactly what it says.
        const c0 = this.missionData && this.missionData.city;
        const firstCity = !!(c0 && typeof MISSION_CITIES !== 'undefined' && MISSION_CITIES.indexOf(c0) === 0);
        this.resolveMission(this.waveHits <= (firstCity ? 1 : 0));
      }
    }
    // the advance itself is driven from update() by waveWatch(): a single delayed
    // call here used to be the only way into the next wave, and when it was lost
    // the run sat on a closed, empty street forever - the الوراق empty loop.
  }

  /* ------------------------------------------------------------------ boss */
  startBoss() {
    this.bossActive = true;
    if (this.mission && this.mission.state === 'active' && this.mission.def.kind !== 'boss' &&
        this.mission.def.kind !== 'escort') {
      this.resolveMission(this.mission.def.kind === 'kills' && this.mission.got >= this.mission.def.target);
    }
    this.events.emit('hud:bossbanner');
    // the same beat when a boss arrives: it does not shoot for a few seconds, and
    // for those seconds nothing it brought with it can take a life either
    this.invuln = Math.max(this.invuln || 0, 2.0);
    this.voice('danger');
    if (!camFxOff()) this.cameras.main.shake(700, 0.004);

    const bx = GAME_W + 380;
    this.boss = this.add.container(bx, 258).setDepth(11);
    // the ORIGINAL 2005 boss hull (Images/FinalBoss/body1), colour-restyled only:
    // same silhouette, same star, same dome. Native 360x234, drawn at ~1.02x.
    // the same hull all campaign long, but it grows city by city: the boss of the
    // last station is a fifth larger than the boss of the first, which is the one
    // progression cue that needs no reading
    const cityIdx = (() => {
      const c = this.missionData && this.missionData.city;
      const i = c && typeof MISSION_CITIES !== 'undefined' ? MISSION_CITIES.indexOf(c) : -1;
      return i > 0 ? i : 0;
    })();
    this.bossCityIdx = cityIdx;
    const BS = 0.92 + 0.04 * cityIdx;
    const BSK = BS / 0.92;
    const EB = window.ENEMYPACK;
    const packBoss = EB && EB.active;
    this.bossHull = this.add.image(0, 0, packBoss ? EB.boss : 'art_boss').setScale(BS).setOrigin(0.5);
    this.bossShadow = this.add.ellipse(0, (packBoss ? 104 : 132) * BSK, 300 * BSK, 44 * BSK, 0x1a1108, 0.22);
    this.boss.add([this.bossShadow, this.bossHull]);
    this.bossBlades = null;
    this.bossTurret = null;

    this.waveBoost = { hp: 1, speed: 1, extra: 0 };
    const DB = diffOf(this);
    // the first boss is a triumph, not a test: 45 hits instead of the table's 60.
    // Later bosses keep their health.
    let bossHp = cityIdx === 0 ? Math.min(45, DB.boss) : DB.boss;
    // capture only (&bosshp=N on a ?m= link): the recorder's session cannot hold
    // a full boss fight, so this one link can shorten it. Without the parameter
    // nothing here changes.
    const capBossHp = this.missionData && this.missionData.bossHp;
    if (capBossHp > 0) bossHp = Math.min(capBossHp, bossHp);
    this.bossHP = bossHp; this.bossMaxHP = bossHp;
    this.bossPhase = 1;
    // the banner is short now, but the boss still does not shoot until it is gone.
    // The first boss of the campaign gets a longer breath: it is the first time a
    // player sees this thing, and 2.6s was barely enough to read the health bar.
    this.bossFireAt = (cityIdx === 0 ? 4200 : 3200) * DB.fire;
    this.bossHoverY = 258;
    this.events.emit('hud:boss', 1, this.bossHP, this.bossMaxHP);

    this.tweens.add({
      targets: this.boss, x: 880, duration: 2400, ease: 'Cubic.easeOut',
      onComplete: () => { this.bossReady = true; }
    });

    this.bossHit = this.add.rectangle(880, 268, 320 * BSK, 200 * BSK, 0xff0000, 0);
    this.physics.add.existing(this.bossHit);
    this.bossHit.body.setAllowGravity(false);
    this.bossHit.body.moves = false;
    // the boss takes its damage from the swept box test in updateBullets, one
    // count per shell. This overlap used to count the same shell a second time,
    // which is why one visible hit could take two points off the bar.
    this._bossHitZone = this.bossHit;
    this.physics.add.overlap(this.tankHit, this.bossHit, () => {
      if (this.invuln <= 0) this.damagePlayer();
    });
  }

  updateBoss(dt) {
    if (!this.boss) return;
    const b = this.boss;
    b.y = this.bossHoverY + Math.sin(this.time0 * 1.1) * 14;
    this.bossHit.x = b.x; this.bossHit.y = b.y + 10;
    // rotor spins
    if (this.bossBlades) this.bossBlades.rotation += dt * 22;

    if (!this.bossReady || this.over) return;
    this.bossFireAt -= dt * 1000;
    if (this.bossFireAt <= 0) {
      this.bossAttack();
      // the boss's aggression climbs with the city the way the aircraft do: the
      // first station's boss attacks every 1.5s, the last one about every 1.0s.
      // Health alone made the later bosses longer, not harder.
      const pace = 1 - 0.06 * (this.bossCityIdx || 0);
      this.bossFireAt = (this.bossPhase === 1 ? 1500 : this.bossPhase === 2 ? 1050 : 780) * pace;
    }
  }

  /* The original's level-1 boss is the Twinblade, listed in data/bosses.xml as
     "ENERGY CANNON / HOMING MISSILES", so those two are its attacks. */
  bossAttack() {
    const r = Math.random();
    if (r < 0.34) { this.bossLaser(); return; }
    if (r < 0.64) { this.bossMissiles(); return; }
    const b = this.boss;
    const px = this.tankX, py = DRIVE_Y - 40;
    const base = Math.atan2(py - (b.y + 62), px - b.x);
    const n = this.bossPhase >= 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      this.time.delayedCall(i * 130, () => {
        if (!this.boss || this.over) return;
        this.shootAt(b.x + rand(-40, 40), b.y + 70, base + rand(-0.09, 0.09), 560, 0xff5a2c);
        this.sound.play('sfx_bosslaser', { volume: 0.18, rate: rand(0.95, 1.1) });
      });
    }
    this.fxSpark.emitParticleAt(b.x, b.y + 70, 5);

    if (Math.random() < 0.6) {
      const EBb = window.ENEMYPACK;
      const bomb = this.physics.add.image(b.x + rand(-90, 90), b.y + 90,
        (EBb && EBb.active) ? EBb.bomb : 'v_bomb', 0).setScale(0.56).setDepth(11);
      if (EBb && EBb.active) bomb.setRotation(Math.PI * 0.5);
      this.eBullets.add(bomb);
      bomb.body.setAllowGravity(true); bomb.body.setGravityY(380);
      bomb.body.setVelocityY(60);
      this.time.delayedCall(6000, () => bomb.active && bomb.destroy());
      this.sound.play('sfx_bombfall', { volume: 0.2 });
    }
  }

  /* telegraphed energy cannon: a charge at the chin gun, then a beam to the
     tank. The beam lands where he aimed, so moving out of the line dodges it. */
  bossLaser() {
    if (!this.boss || this.over) return;
    const b = this.boss;
    const ox = b.x - 62, oy = b.y + 30;
    const tx = this.tankX, ty = DRIVE_Y - 44;
    const ang = Math.atan2(ty - oy, tx - ox);
    const len = Math.hypot(tx - ox, ty - oy);

    this.sound.play('sfx_boltcharge', { volume: 0.34 });
    const charge = this.add.circle(ox, oy, 5, 0xfff2b0, 0.9).setDepth(16);
    this.tweens.add({ targets: charge, radius: 24, alpha: 0.4, duration: 640, ease: 'Quad.easeIn' });
    this.fxSpark.emitParticleAt(ox, oy, 3);

    this.time.delayedCall(660, () => {
      this.tweens.killTweensOf(charge);
      if (charge.active) charge.destroy();
      if (!this.boss || this.over) return;
      const cx = ox + Math.cos(ang) * len / 2, cy = oy + Math.sin(ang) * len / 2;
      const glow = this.add.rectangle(cx, cy, len, 36, 0xffd75e, 0.26).setRotation(ang).setDepth(15);
      const beam = this.add.rectangle(cx, cy, len, 14, 0xffe98a, 0.95).setRotation(ang).setDepth(16);
      const core = this.add.rectangle(cx, cy, len, 5, 0xffffff, 1).setRotation(ang).setDepth(17);
      const hit = this.add.circle(tx, ty, 16, 0xfff6c0, 0.85).setDepth(17);
      this.tweens.add({ targets: hit, radius: 44, alpha: 0, duration: 420, ease: 'Quad.easeOut',
        onComplete: () => hit.destroy() });
      this.sound.play('sfx_bosslaser', { volume: 0.42 });
      this.juice.shake(0.011, 280);
      this.juice.flash(0xfff0b0, 0.16, 120);
      this.fxSpark.emitParticleAt(tx, ty, 14);
      this.fxSmoke.emitParticleAt(tx, ty, 4);
      if (Math.abs(this.tankX - tx) < 62) this.damagePlayer();
      this.tweens.add({
        targets: [glow, beam, core], alpha: 0, duration: 320, delay: 150,
        onComplete: () => { glow.destroy(); beam.destroy(); core.destroy(); }
      });
    });
  }

  /* homing missiles: they chase the tank, and a hard turn can shake them off */
  bossMissiles() {
    if (!this.boss || this.over) return;
    const b = this.boss;
    const n = this.bossPhase >= 2 ? 3 : 2;
    const EP = window.ENEMYPACK;
    const packMissile = EP && EP.active && this.textures.exists(EP.missile);
    for (let i = 0; i < n; i++) {
      this.time.delayedCall(i * 180, () => {
        if (!this.boss || this.over) return;
        const m = this.physics.add.image(b.x + rand(-34, 34), b.y + 56,
          packMissile ? EP.missile : 'orbShot').setDepth(15);
        m.homing = true; m.speed = this.bossPhase >= 2 ? 300 : 250;
        this.eBullets.add(m);
        m.body.setAllowGravity(false);
        if (packMissile) m.body.setSize(22, 14);
        const a0 = Math.atan2((DRIVE_Y - 40) - m.y, this.tankX - m.x) + rand(-0.8, 0.8);
        m.body.setVelocity(Math.cos(a0) * m.speed, Math.sin(a0) * m.speed);
        m.setRotation(a0 + Math.PI);
        this.sound.play('sfx_missile', { volume: 0.24, rate: rand(0.95, 1.12) });
      });
    }
    this.fxSmoke.emitParticleAt(b.x, b.y + 60, 4);
  }

  updateHomers(dt) {
    this.eBullets.children.iterate((m) => {
      if (!m || !m.active || !m.homing || !m.body) return;
      const want = Math.atan2((DRIVE_Y - 44) - m.y, this.tankX - m.x);
      const cur = Math.atan2(m.body.velocity.y, m.body.velocity.x);
      const d = Phaser.Math.Angle.Wrap(want - cur);
      const turn = Math.min(Math.abs(d), dt * 2.2) * Math.sign(d);
      const a = cur + turn;
      m.body.setVelocity(Math.cos(a) * m.speed, Math.sin(a) * m.speed);
      m.setRotation(a + Math.PI);
    });
  }

  hurtBoss(dmg) {
    if (!this.boss) return;
    this.bossHP = Math.max(0, this.bossHP - dmg);
    this.events.emit('hud:boss', 1, this.bossHP, this.bossMaxHP);
    this.flashHit(this.bossHull);
    if (this.bossPhase === 1 && this.bossHP <= 65) {
      this.bossPhase = 2;
      this.bossHoverY = 238;
      // the second phase used to be sound only, so a player with the phone muted
      // could not tell the fight had changed: one flash, one short shake
      this.juice.flash(0xffb070, 0.3, 260);
      if (!camFxOff()) this.cameras.main.shake(500, 0.006);
      this.voice('danger');
      this.spawnEnemy('copter', 'right');
      this.spawnEnemy('copter', 'left');
    }
    if (this.bossPhase === 2 && this.bossHP <= 28) {
      this.bossPhase = 3;
      this.bossHoverY = 218;
      this.juice.slowMo(0.45, 700, 500);
      this.juice.flash(0xffd0a0, 0.4, 300);
      this.sound.play('sfx_alert', { volume: 0.4 });
    }
    if (this.bossHP <= 0) this.killBoss();
  }

  killBoss() {
    if (this.bossKilled) return;
    this.bossKilled = true;
    this.juice.slowMo(0.22, 1500, 900);
    this.juice.flash(0xffffff, 0.8, 500);
    if (!camFxOff()) this.cameras.main.shake(1200, 0.012);
    this.sound.play('sfx_bosscopter', { volume: 0.5 });
    this.events.emit('hud:boss', 0, 0, this.bossMaxHP);

    const b = this.boss;
    for (let i = 0; i < 12; i++) {
      this.time.delayedCall(120 + i * 130, () => {
        if (!b) return;
        const x = b.x + rand(-190, 190), y = b.y + rand(-90, 90);
        this.bigBoom(x, y, rand(1.2, 2.1));
        if (i === 11) {
          this.bigBoom(b.x, b.y, 3);
          this.tweens.add({ targets: b, alpha: 0, y: b.y + 40, angle: 8, duration: 500 });
          this.time.delayedCall(700, () => {
            if (b) b.destroy(); this.boss = null;
            if (this.missionData) this.resolveMission(true); else this.winLevel();
          });
        }
      });
    }
    this.addScore(5000);
  }

  /* --------------------------------------------------------------- missions */
  resolveMission(ok) {
    const m = this.mission;
    if (!m || m.state !== 'active') return;
    m.state = ok ? 'done' : 'failed';
    if (ok) {
      const r = m.def.reward || {};
      if (r.kind === 'weapon') this.setWeapon(r.tier || 1, r.ms || 12000);
      else this.addScore(r.amount || 1000);
      if (this.missionData && this.missionData.city) {
        markMissionCleared(this.missionData.city.id, this.missionData.index || 0);
      }
      this.sound.play('sfx_upgrade', { volume: 0.35 });
    } else {
      this.sound.play('sfx_shielddown', { volume: 0.25 });
    }
    if (ok) triesClear(triesKeyOf(this));
    this.events.emit('hud:mission:done', { ok, reward: m.def.reward, title: m.def.title });
    this.tellPeerOut();
    // the friend's run ends with yours: the host owns the result, so it is sent
    if (this.coop && this.coopRole === 'host') {
      this.coopMission({ got: m.got, state: ok ? 'done' : 'failed' });
    }
    if (this.missionData) {
      this.over = true; this.firing = false;
      const flat = this.missionData.flat;
      this.time.delayedCall(900, () => {
        this.scene.stop('Hud');
        this.scene.start('End', { missionResult: true, ok, def: m.def, flat, score: this.score,
          kills: this.kills, armor: this.armor, time: this.runTime || 0,
          city: (this.missionData.city && this.missionData.city.name) || '' });
      });
    }
  }

  startEscort(def) {
    // no vehicle drives with him: the ambulance escort is parked until he asks for it
    return null;
    if (!this.textures.exists('v_ambulance')) return null;
    const y = DRIVE_Y + 6;
    const e = this.add.container(-200, y).setDepth(11);
    const body = this.add.image(0, 0, 'v_ambulance').setOrigin(0.5, 1).setScale(ART / 3);
    e.add(body);
    e.sprite = body; e.h = body.displayHeight; e.w = body.displayWidth;
    const lw = body.displayWidth * 0.20;
    e.lightBar = this.add.rectangle(body.displayWidth * 0.02, -e.h + e.h * 0.06, lw, 7, 0x4aa8ff, 0.85)
      .setBlendMode(Phaser.BlendModes.ADD);
    e.add(e.lightBar);
    this.tweens.add({ targets: e.lightBar, alpha: 0.15, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    e.pips = [];
    for (let i = 0; i < (def.hp || 3); i++) {
      const pip = this.add.rectangle(-22 + i * 22, -e.h - 12, 16, 5, 0x8fe08a, 0.95).setOrigin(0.5);
      e.pips.push(pip); e.add(pip);
    }
    e.hp = def.hp || 3; e.maxHp = e.hp;
    this.escort = e;
    this.events.emit('hud:mission:progress', { got: e.hp, target: e.maxHp });
    this.tweens.add({ targets: e, x: GAME_W + 220, duration: ((GAME_W + 420) / (def.speed || 62)) * 1000,
      ease: 'Linear', onComplete: () => {
        if (this.escort === e) { this.escort = null; e.destroy(); this.resolveMission(true); }
      } });
    return e;
  }

  hurtEscort(dmg) {
    const e = this.escort;
    if (!e || e.hp <= 0) return;
    e.hp -= dmg;
    this.flashHit(e.sprite);
    this.juice.shake(0.006, 160);
    this.fxSpark.emitParticleAt(e.x, e.y - e.h * 0.6, 8);
    e.pips.forEach((pip, i) => pip.setFillStyle(i < e.hp ? 0x8fe08a : 0x4a2a20));
    if (e.hp <= 0) {
      this.boom(e.x, e.y - e.h * 0.5, 1.4);
      this.fxSmoke.emitParticleAt(e.x, e.y - e.h * 0.5, 10);
      this.escort = null; e.destroy();
      this.resolveMission(false);
    }
  }

  // how far through the stage the run is: the wave list, then the boss
  stageProgress() {
    const waves = (typeof PATTERNS !== 'undefined' && PATTERNS[LEVELS[this.levelIndex].id]) || WAVES;
    const n = Math.max(1, waves.length);
    if (this.bossActive || this.bossKilled) {
      if (!this.boss || !this.bossMaxHP) return 0.94;
      return clamp(0.90 + 0.10 * (1 - this.bossHP / this.bossMaxHP), 0, 1);
    }
    return clamp((Math.max(0, this.waveIndex) / n) * 0.90, 0, 0.90);
  }

  /* ------------------------------------------------------------- damage/end */
  onEnemyHitPlayer(bullet, tank) {
    if (!bullet.active) return;
    bullet.destroy();
    this.damagePlayer();
  }

  damagePlayer() {
    if (this.invuln > 0 || this.over) return;
    this.armor--;
    this.events.emit('hud:armor', this.armor);
    this.invuln = 1.4;
    this.waveHits = (this.waveHits || 0) + 1;
    this.juice.shake(0.014, 320);
    this.juice.flash(0xff2a1a, 0.45, 220);
    this.juice.hitStop(70);
    this.buzz([45, 30, 70]);
    this.fxSpark.emitParticleAt(this.tankX, DRIVE_Y - 50, 14);
    this.fxSmoke.emitParticleAt(this.tankX, DRIVE_Y - 50, 6);
    this.sound.play('sfx_bullethit', { volume: 0.35 });
    this.sound.play('sfx_shielddown', { volume: 0.3 });
    if (this.armor <= 0) {
      // a tank spent: the armour refills and the next one rolls in, until the
      // last icon in the strip is gone
      if (this.lives > 1) {
        this.lives--;
        this.events.emit('hud:lives', this.lives);
        this.armor = this.maxArmor;
        this.events.emit('hud:armor', this.armor);
        this.invuln = 2.6;
        this.bigBoom(this.tankX, DRIVE_Y - 50, 1.5);
        this.voice('getready');
        this.tankRoot.setAlpha(0.35);
        this.time.delayedCall(2400, () => { if (this.tankRoot) this.tankRoot.setAlpha(1); });
        return;
      }
      this.gameOver();
    }
  }

  /* the friend's screen keeps drawing a tank for as long as we say nothing, so
     every way a run ends says so once */
  tellPeerOut() {
    if (!this.coop || this._toldOut) return;
    this._toldOut = true;
    this.coopMission({ kind: 'out' });
  }

  gameOver() {
    if (this.over) return;
    triesBump(triesKeyOf(this));
    if (this.missionData) {
      this.tellPeerOut();
      // The counter is the host's, so a host that dies used to leave the friend
      // with a mission nobody was counting any more: the survivor sat in a street
      // that could never finish. Ownership passes over before this run ends.
      if (this.coop && this.coopRole === 'host' && this.mission && this.mission.state === 'active') {
        this.coopMission({ got: this.mission.got, state: 'active', owner: 'guest' });
      }
      this.over = true; this.firing = false;
      this.voice('gameover');
      this.juice.slowMo(0.3, 900, 800);
      this.bigBoom(this.tankX, DRIVE_Y - 60, 2.2);
      this.tankRoot.setVisible(false);
      if (this.mission) this.mission.state = 'failed';
      this.time.delayedCall(1200, () => {
        this.scene.stop('Hud');
        this.scene.start('End', { missionResult: true, ok: false, def: this.missionData.def,
          flat: this.missionData.flat, score: this.score });
      });
      return;
    }
    this.over = true;
    this.firing = false;
    this.voice('gameover');
    this.juice.slowMo(0.3, 900, 800);
    this.bigBoom(this.tankX, DRIVE_Y - 60, 2.2);
    this.tankRoot.setVisible(false);
    this.time.delayedCall(1700, () => this.endScene(false));
  }

  winLevel() {
    if (this.over) return;
    // the street is beaten, so the mercy it was giving is forgotten
    triesClear(triesKeyOf(this));
    this.tellPeerOut();
    this.over = true; this.won = true;
    this.firing = false;
    this.juice.restoreTime();
    const next = this.levelIndex + 1;
    if (next >= LEVELS.length) {
      this.voice('levelcomplete');
      this.time.delayedCall(1500, () => this.endScene(true));
      return;
    }
    this.voice('levelcomplete');
    this.nextLevel = next;
    // once a street is reached it stays open on the start screen
    try {
      const un = Math.max(+(localStorage.getItem('embaba.unlocked') || 0), next);
      localStorage.setItem('embaba.unlocked', String(un));
    } catch (e) {}
    // the card names the street the player is about to drive into, then the run
    // carries straight on into it: no menu, no button, nothing to press
    this.events.emit('hud:stageclear', {
      name: LEVELS[this.levelIndex].name,
      next: LEVELS[next].name,
      nextSub: LEVELS[next].sub,
      stage: next + 1,
      of: LEVELS.length,
      score: this.score,
      kills: this.kills
    });
    this.autoNext = this.time.delayedCall(2700, () => this.advanceStage());
  }

  advanceStage() {
    if (this.advancing || !this.nextLevel) return;
    this.advancing = true;
    if (this.autoNext) { this.autoNext.remove(false); this.autoNext = null; }
    const next = this.nextLevel;
    this.cameras.main.fadeOut(420, 8, 6, 4);
    this.time.delayedCall(460, () => {
      this.scene.stop('Hud');
      this.scene.restart({ level: next, score: this.score, kills: this.kills, time: this.runTime });
    });
  }

  endScene(won) {
    const best = +(localStorage.getItem('embaba.best') || 0);
    const isBest = won && this.score > best;   // a record stamp is for a win only
    if (this.score > best) localStorage.setItem('embaba.best', String(this.score));
    this.scene.stop('Hud');
    this.scene.start('End', {
      won, score: this.score, best: Math.max(best, this.score),
      isBest, kills: this.kills, time: this.runTime || this.time0,
      level: this.levelIndex, boss: !!this.bossActive
    });
  }

  restart() {
    this.scene.stop('Hud');
    this.scene.restart();
  }

  voice(key) {
    if (this.sound.mute) return;
    this.sound.play('v_' + key, { volume: 0.85 });
  }
}
