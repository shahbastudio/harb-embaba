/* ==========================================================================
   المهمات — the mission list. Data, not code: a city is a name, an anchor on
   the map, the ground it holds and a street plate; a mission is a kind, a
   target, a reward and the briefing intel the original printed before a run.
   Unlock order is the array order, and progress is one number.
   ========================================================================== */
'use strict';

const MISSION_CITIES = [
  // the only city with art today: إمبابة, on the plates he drew
  { id: 'embaba', name: 'إمبابة', sub: 'الجيزة', art: true, plate: 'embaba', territory: 26,
    missions: [
      { kind: 'kills', target: 6, time: 60, title: 'الطريق فاضي',
        line: 'دمّر ٦ عربيات في ٦٠ ثانية', reward: { kind: 'score', amount: 1200 },
        intel: { pop: 24400, what: 'شارع إمبابة الرئيسي', obj: 'دمّر ٦ عربيات قبل ما الوقت يخلص' },
        enemy: { sheet: 'truck', weapon: 'مدفع رشاش', armor: 4, score: 150 } },
      { kind: 'clean', wave: 1, title: 'ولا خدش',
        line: 'خلّص الموجة التانية من غير ولا ضربة', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 31440, what: 'سوق إمبابة', obj: 'خلّص الموجة التانية من غير ولا ضربة' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ٧٥', armor: 5, score: 200 } },
      { kind: 'escort', hp: 3, speed: 62, title: 'الإسعاف لازم يعدّي',
        line: 'الإسعاف يعدّي الشارع من غير ما يتضرب', reward: { kind: 'weapon', tier: 2, ms: 12000 },
        intel: { pop: 45200, what: 'مستشفى إمبابة العام', obj: 'وصّل الإسعاف لآخر الشارع سليم' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 100 } },
      { kind: 'kills', only: 'copter', target: 4, time: 75, title: 'طيارة وطيارة',
        line: 'دمّر ٤ هليكوبتر في ٧٥ ثانية', reward: { kind: 'score', amount: 2000 },
        intel: { pop: 60000, what: 'كراج المدرعات', obj: 'دمّر ٤ هليكوبتر في ٧٥ ثانية' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'boss', title: 'الزعيم',
        line: 'اقضي على زعيم الشارع', reward: { kind: 'score', amount: 3000 },
        intel: { pop: 90000, what: 'ميدان إمبابة', obj: 'اقضي على زعيم الشارع' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
    ] },
  // the next cities, art not drawn yet: they show on the map, locked
  { id: 'alex', name: 'الإسكندرية', sub: 'ستانلي', art: false, plate: null, territory: 30, missions: [] },
  { id: 'aswan', name: 'أسوان', sub: 'المعابد', art: false, plate: null, territory: 24, missions: [] },
  { id: 'luxor', name: 'الأقصر', sub: 'الكرنك', art: false, plate: null, territory: 26, missions: [] }
];

// the anchors the map data already projects into its own viewBox
const CITY_ANCHOR = {
  embaba: 'الجيزة', alex: 'الاسكندرية', aswan: 'اسوان', luxor: 'الاقصر'
};

function missionProgress() {
  try { return Math.max(0, +(localStorage.getItem('embaba.missions') || 0)); } catch (e) { return 0; }
}
function setMissionProgress(n) {
  try { localStorage.setItem('embaba.missions', String(n)); } catch (e) {}
}

// the flat run of missions, in unlock order
function missionChain() {
  const out = [];
  MISSION_CITIES.forEach((c) => c.missions.forEach((m, i) => out.push({ city: c, def: m, index: i })));
  return out;
}

// a briefing is shown in full once per mission; after that a tap skips it
function missionSeen(flat) {
  try {
    const a = JSON.parse(localStorage.getItem('embaba.briefed') || '[]');
    return a.indexOf(flat) >= 0;
  } catch (e) { return false; }
}
function markMissionSeen(flat) {
  try {
    const a = JSON.parse(localStorage.getItem('embaba.briefed') || '[]');
    if (a.indexOf(flat) < 0) { a.push(flat); localStorage.setItem('embaba.briefed', JSON.stringify(a)); }
  } catch (e) {}
}
