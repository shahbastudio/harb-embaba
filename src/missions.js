/* ==========================================================================
   المهمات — the mission list. Data, not code: a city is a name, an anchor on
   the map, the ground it holds and a street plate; a mission is a kind, a
   target, a reward and the briefing intel the original printed before a run.
   Unlock order is the array order, and progress is one number.
   ========================================================================== */
'use strict';

const MISSION_CITIES = [
  // six stations, in the order the country is taken. Each carries the two street
  // plates it is fought on, the districts its briefing map labels and the
  // landmark it is named for. Reorder this array to reorder the whole map.
  { id: 'alex', name: 'الإسكندرية', sub: 'ستانلي', art: true, plate: 'alex', territory: 30,
    districts: ['ستانلي', 'سيدي بشر', 'العجمي', 'المنتزه'], landmark: 'كورنيش الإسكندرية',
    missions: [
      { kind: 'kills', target: 5, time: 60, title: 'الكورنيش',
        line: 'أسقط ٥ طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 1500 },
        intel: { pop: 52000, what: 'كورنيش الإسكندرية', obj: 'أسقط ٥ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } },
      { kind: 'clean', wave: 1, title: 'موجة على البحر',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 61000, what: 'كورنيش الإسكندرية المشمس', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } }
    ] },

  { id: 'portsaid', name: 'بورسعيد', sub: 'الميناء', art: true, plate: 'portsaid', territory: 22,
    districts: ['بورسعيد', 'الشرق', 'المناخ', 'العرب'], landmark: 'ممشى الميناء',
    missions: [
      { kind: 'kills', target: 5, time: 60, title: 'الميناء',
        line: 'أسقط ٥ طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 1600 },
        intel: { pop: 36000, what: 'ممشى الميناء', obj: 'أسقط ٥ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } },
      { kind: 'kills', target: 6, time: 55, title: 'واجهة بورسعيد',
        line: 'أسقط ٦ طيارات في ٥٥ ثانية', reward: { kind: 'score', amount: 1800 },
        intel: { pop: 41000, what: 'واجهة بورسعيد البحرية', obj: 'أسقط ٦ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } }
    ] },

  { id: 'cairo', name: 'القاهرة', sub: 'المعز', art: true, plate: 'cairo', territory: 28,
    districts: ['المعز', 'الحسين', 'باب زويلة', 'السيدة زينب'], landmark: 'شارع المعز',
    missions: [
      { kind: 'clean', wave: 1, title: 'شارع المعز',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 68000, what: 'شارع المعز لدين الله', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'kills', target: 6, time: 60, title: 'الحسين',
        line: 'أسقط ٦ طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 2000 },
        intel: { pop: 74000, what: 'شارع القاهرة الإسلامية', obj: 'أسقط ٦ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } }
    ] },

  { id: 'embaba', name: 'إمبابة', sub: 'الجيزة', art: true, plate: 'giza', territory: 26,
    districts: ['إمبابة', 'الوراق', 'المنيرة', 'بحر إمبابة'], landmark: 'ميدان إمبابة',
    missions: [
      { kind: 'kills', target: 6, time: 60, title: 'الطريق فاضي',
        line: 'أسقط ٦ طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 1200 },
        intel: { pop: 24400, what: 'شارع إمبابة الرئيسي', obj: 'أسقط ٦ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } },
      { kind: 'clean', wave: 1, title: 'ولا خدش',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 31440, what: 'شارع مصري ملون بجوار المسجد', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } }
    ] },

  { id: 'luxor', name: 'الأقصر', sub: 'الكرنك', art: true, plate: 'luxor', territory: 26,
    districts: ['الأقصر', 'الكرنك', 'البيبان', 'الرملة'], landmark: 'معبد الكرنك',
    missions: [
      { kind: 'kills', target: 5, time: 60, title: 'بين المعابد',
        line: 'أسقط ٥ طيارات في ٦٠ ثانية', reward: { kind: 'weapon', tier: 2, ms: 12000 },
        intel: { pop: 45200, what: 'شارع الأقصر بين المعابد والأسواق', obj: 'أسقط ٥ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } },
      { kind: 'kills', target: 6, time: 55, title: 'الكرنك',
        line: 'أسقط ٦ طيارات في ٥٥ ثانية', reward: { kind: 'score', amount: 2200 },
        intel: { pop: 51000, what: 'شارع مصري قديم بجوار المعابد', obj: 'أسقط ٦ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } }
    ] },

  { id: 'aswan', name: 'أسوان', sub: 'المعابد', art: true, plate: 'aswan', territory: 24,
    districts: ['أسوان', 'إلفنتين', 'الجزيرة النوبية', 'الدراو'], landmark: 'معبد فيلة',
    missions: [
      { kind: 'clean', wave: 1, title: 'ضفة هادية',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 31440, what: 'شارع نوبي على ضفاف النيل', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'kills', target: 5, time: 55, title: 'الجزيرة النوبية',
        line: 'أسقط ٥ طيارات في ٥٥ ثانية', reward: { kind: 'score', amount: 1900 },
        intel: { pop: 38000, what: 'شارع نوبي ملوّن على ضفاف النيل', obj: 'أسقط ٥ طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } }
    ] }
];

// One street per station, so one mission per station: the second runs stay
// written in the data and come back by raising this to 2.
const MISSIONS_PER_CITY = 1;
const MISSION_HELD = {};
MISSION_CITIES.forEach((c) => {
  if (c.missions.length > MISSIONS_PER_CITY) {
    MISSION_HELD[c.id] = c.missions.slice(MISSIONS_PER_CITY);
    c.missions = c.missions.slice(0, MISSIONS_PER_CITY);
  }
});

// الجيزة's other four runs: written, not in the chain yet — one mission per city
// to start, and these go back in as soon as the first pass is approved
const MISSION_SPARE = {
  embaba: [
    { kind: 'clean', wave: 1, title: 'ولا خدش',
      line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
      intel: { pop: 31440, what: 'سوق إمبابة', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
      enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
    { kind: 'escort', hp: 3, speed: 62, title: 'الإسعاف لازم يعدّي',
      line: 'الإسعاف يعدّي الشارع من غير ما يتضرب', reward: { kind: 'weapon', tier: 2, ms: 12000 },
      intel: { pop: 45200, what: 'مستشفى إمبابة العام', obj: 'وصّل الإسعاف لآخر الشارع سليم' },
      enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } },
    { kind: 'kills', only: 'copter', target: 4, time: 75, title: 'طيارة وطيارة',
      line: 'دمر ٤ هليكوبتر في ٧٥ ثانية', reward: { kind: 'score', amount: 2000 },
      intel: { pop: 60000, what: 'كراج المدرعات', obj: 'دمر ٤ هليكوبتر في ٧٥ ثانية' },
      enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
    { kind: 'boss', title: 'الزعيم',
      line: 'اقضي على زعيم الشارع', reward: { kind: 'score', amount: 3000 },
      intel: { pop: 90000, what: 'ميدان إمبابة', obj: 'اقضي على زعيم الشارع' },
      enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
  ]
};

// the anchors the map data already projects into its own viewBox
const CITY_ANCHOR = {
  embaba: 'الجيزة', alex: 'الاسكندرية', aswan: 'اسوان', luxor: 'الاقصر',
  portsaid: 'بورسعيد', cairo: 'القاهرة'
};

// progress is a set of cleared missions, not a counter: any station he has
// already reached can be replayed, and the frontier is simply the first mission
// still uncleared in the chain's order
function missionKey(cityId, i) { return cityId + ':' + i; }
function missionClearedSet() {
  try {
    const raw = localStorage.getItem('embaba.cleared');
    if (raw) return JSON.parse(raw) || [];
    // one-time migration from the old linear counter
    const n = Math.max(0, +(localStorage.getItem('embaba.missions') || 0));
    const out = [];
    let k = 0;
    MISSION_CITIES.forEach((c) => c.missions.forEach((m, i) => {
      if (k++ < n) out.push(missionKey(c.id, i));
    }));
    localStorage.setItem('embaba.cleared', JSON.stringify(out));
    return out;
  } catch (e) { return []; }
}
function missionCleared(cityId, i) {
  return missionClearedSet().indexOf(missionKey(cityId, i)) >= 0;
}
function markMissionCleared(cityId, i) {
  try {
    const a = missionClearedSet();
    if (a.indexOf(missionKey(cityId, i)) < 0) {
      a.push(missionKey(cityId, i));
      localStorage.setItem('embaba.cleared', JSON.stringify(a));
    }
  } catch (e) {}
}
function missionProgress() { return missionClearedSet().length; }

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
