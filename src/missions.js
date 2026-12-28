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
        line: 'أسقط خمس طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 1500 },
        intel: { pop: 52000, what: 'كورنيش الإسكندرية', obj: 'أسقط خمس طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } },
      { kind: 'clean', wave: 1, title: 'موجة على البحر',
        line: 'خلّص الموجة التانية ومتاخدش غير ضربة واحدة', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 61000, what: 'كورنيش الإسكندرية المشمس', obj: 'خلّص الموجة التانية ومتاخدش غير ضربة واحدة' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } }
    ,
      { kind: 'kills', only: 'copter', target: 4, time: 75, title: 'مروحيات فوق البحر',
        line: 'أسقط أربع هليكوبتر في ٧٥ ثانية', reward: { kind: 'score', amount: 2100 },
        intel: { pop: 64000, what: 'كورنيش الإسكندرية', obj: 'أسقط أربع هليكوبتر قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } },
      { kind: 'boss', title: 'زعيم الكورنيش',
        line: 'اقضي على زعيم الكورنيش', reward: { kind: 'weapon', tier: 2, ms: 14000 },
        intel: { pop: 72000, what: 'كورنيش الإسكندرية', obj: 'اقضي على زعيم الكورنيش' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
    ] },

  { id: 'portsaid', name: 'بورسعيد', sub: 'الميناء', art: true, plate: 'portsaid', territory: 22,
    districts: ['بورسعيد', 'الشرق', 'المناخ', 'العرب'], landmark: 'ممشى الميناء',
    missions: [
      { kind: 'kills', target: 5, time: 60, title: 'الميناء',
        line: 'أسقط خمس طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 1600 },
        intel: { pop: 36000, what: 'ممشى الميناء', obj: 'أسقط خمس طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } },
      { kind: 'kills', only: 'bomber', target: 4, time: 75, title: 'قنابل على الميناء',
        line: 'أسقط أربع قاذفات في ٧٥ ثانية', reward: { kind: 'weapon', tier: 2, ms: 12000 },
        intel: { pop: 41000, what: 'واجهة بورسعيد البحرية', obj: 'أسقط أربع قاذفات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } }
    ,
      { kind: 'clean', wave: 1, title: 'من غير خدش',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 44000, what: 'ممشى الميناء', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'boss', title: 'زعيم الميناء',
        line: 'اقضي على زعيم الميناء', reward: { kind: 'score', amount: 2600 },
        intel: { pop: 48000, what: 'ممشى الميناء', obj: 'اقضي على زعيم الميناء' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
    ] },

  { id: 'cairo', name: 'القاهرة', sub: 'المعز', art: true, plate: 'cairo', territory: 28,
    districts: ['المعز', 'الحسين', 'باب زويلة', 'السيدة زينب'], landmark: 'شارع المعز',
    missions: [
      { kind: 'clean', wave: 1, title: 'شارع المعز',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 68000, what: 'شارع المعز لدين الله', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'kills', target: 6, time: 60, title: 'الحسين',
        line: 'أسقط ست طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 2000 },
        intel: { pop: 74000, what: 'شارع القاهرة الإسلامية', obj: 'أسقط ست طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } }
    ,
      { kind: 'kills', only: 'jet', target: 5, time: 70, title: 'طيران فوق المعز',
        line: 'أسقط خمس طيارات في ٧٠ ثانية', reward: { kind: 'weapon', tier: 2, ms: 12000 },
        intel: { pop: 78000, what: 'شارع المعز', obj: 'أسقط خمس طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } },
      { kind: 'boss', title: 'زعيم المعز',
        line: 'اقضي على زعيم المعز', reward: { kind: 'score', amount: 2800 },
        intel: { pop: 86000, what: 'شارع المعز', obj: 'اقضي على زعيم المعز' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
    ] },

  { id: 'embaba', name: 'إمبابة', sub: 'الجيزة', art: true, plate: 'giza', territory: 26,
    districts: ['إمبابة', 'الوراق', 'المنيرة', 'بحر إمبابة'], landmark: 'ميدان إمبابة',
    missions: [
      { kind: 'kills', target: 6, time: 60, title: 'الطريق فاضي',
        line: 'أسقط ست طيارات في ٦٠ ثانية', reward: { kind: 'score', amount: 1200 },
        intel: { pop: 24400, what: 'شارع إمبابة الرئيسي', obj: 'أسقط ست طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } },
      { kind: 'clean', wave: 1, title: 'ولا خدش',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 31440, what: 'شارع مصري ملون بجوار المسجد', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } }
    ,
      { kind: 'kills', only: 'copter', target: 4, time: 75, title: 'طيارة وطيارة',
        line: 'أسقط أربع هليكوبتر في ٧٥ ثانية', reward: { kind: 'score', amount: 2000 },
        intel: { pop: 60000, what: 'ميدان إمبابة', obj: 'أسقط أربع هليكوبتر قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'boss', title: 'الزعيم',
        line: 'اقضي على زعيم الشارع', reward: { kind: 'score', amount: 3000 },
        intel: { pop: 90000, what: 'ميدان إمبابة', obj: 'اقضي على زعيم الشارع' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
    ] },

  { id: 'luxor', name: 'الأقصر', sub: 'الكرنك', art: true, plate: 'luxor', territory: 26,
    districts: ['الأقصر', 'الكرنك', 'البيبان', 'الرملة'], landmark: 'معبد الكرنك',
    missions: [
      { kind: 'kills', target: 5, time: 60, title: 'بين المعابد',
        line: 'أسقط خمس طيارات في ٦٠ ثانية', reward: { kind: 'weapon', tier: 2, ms: 12000 },
        intel: { pop: 45200, what: 'شارع الأقصر بين المعابد والأسواق', obj: 'أسقط خمس طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } },
      { kind: 'kills', only: 'jet', target: 5, time: 70, title: 'طيران فوق الكرنك',
        line: 'أسقط خمس طيارات في ٧٠ ثانية', reward: { kind: 'score', amount: 2200 },
        intel: { pop: 51000, what: 'شارع مصري قديم بجوار المعابد', obj: 'أسقط خمس طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } }
    ,
      { kind: 'clean', wave: 1, title: 'أعمدة الكرنك',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'score', amount: 2300 },
        intel: { pop: 55000, what: 'معبد الكرنك', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_heli', weapon: 'رشاش دوّار', armor: 2, score: 110 } },
      { kind: 'boss', title: 'زعيم الكرنك',
        line: 'اقضي على زعيم الكرنك', reward: { kind: 'weapon', tier: 2, ms: 14000 },
        intel: { pop: 61000, what: 'معبد الكرنك', obj: 'اقضي على زعيم الكرنك' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
    ] },

  { id: 'aswan', name: 'أسوان', sub: 'المعابد', art: true, plate: 'aswan', territory: 24,
    districts: ['أسوان', 'إلفنتين', 'الجزيرة النوبية', 'الدراو'], landmark: 'معبد فيلة',
    missions: [
      { kind: 'clean', wave: 1, title: 'ضفة هادية',
        line: 'خلّص الموجة التانية من غير ما تتضرب', reward: { kind: 'weapon', tier: 1, ms: 14000 },
        intel: { pop: 31440, what: 'شارع نوبي على ضفاف النيل', obj: 'خلّص الموجة التانية من غير ما تتضرب' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'kills', target: 5, time: 55, title: 'الجزيرة النوبية',
        line: 'أسقط خمس طيارات في ٥٥ ثانية', reward: { kind: 'score', amount: 1900 },
        intel: { pop: 38000, what: 'شارع نوبي ملوّن على ضفاف النيل', obj: 'أسقط خمس طيارات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_jet', weapon: 'رشاش جوّي', armor: 2, score: 130 } }
    ,
      { kind: 'kills', only: 'bomber', target: 4, time: 75, title: 'قنابل على النيل',
        line: 'أسقط أربع قاذفات في ٧٥ ثانية', reward: { kind: 'weapon', tier: 2, ms: 12000 },
        intel: { pop: 42000, what: 'معبد فيلة', obj: 'أسقط أربع قاذفات قبل ما الوقت يخلص' },
        enemy: { sheet: 'v_bomber', weapon: 'قنابل', armor: 3, score: 150 } },
      { kind: 'boss', title: 'زعيم فيلة',
        line: 'اقضي على زعيم فيلة', reward: { kind: 'score', amount: 2600 },
        intel: { pop: 47000, what: 'معبد فيلة', obj: 'اقضي على زعيم فيلة' },
        enemy: { sheet: 'enemy_tank', weapon: 'مدفع ثقيل', armor: 9, score: 3000 } }
    ] }
];

// Four runs per station: a kill count, a clean wave, a hunt for one type of
// aircraft and the station's boss, in that order, so the chain climbs.
const MISSIONS_PER_CITY = 4;
const MISSION_HELD = {};
MISSION_CITIES.forEach((c) => {
  if (c.missions.length > MISSIONS_PER_CITY) {
    MISSION_HELD[c.id] = c.missions.slice(MISSIONS_PER_CITY);
    c.missions = c.missions.slice(0, MISSIONS_PER_CITY);
  }
});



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

// the transmission that opens a run: somebody from the street tells you why
// this ground matters before the intel page lists what to do on it. Keyed by
// city and mission index, so the data array above stays pure mission data.
const MISSION_STORY = {
  alex: [
    { who: 'عم صابر، بائع ذرة على الكورنيش',
      line: 'الطيران ده بقى يعدّي كل يوم نفس الوقت. الناس بقت تعرف توقيته، وأنا مش عارف أبيع ذرّة واحدة.' },
    { who: 'الأسطى منصور، صياد',
      line: 'الموج النهاردة عالي والشبك اتقطع. نضّف السما وأنا أصلّح الشبك.' },
    { who: 'أم خليل، من الشباك',
      line: 'أنا مش قافلة الشباك من الصبح. نزّلهم يا ابني قبل ما يهدّوا العمارة.' },
    { who: 'بلاغ من نقطة ستانلي',
      line: 'الكبير نفسه جاي على الكورنيش. محدش قدامه غيرك.' },
  ],
  portsaid: [
    { who: 'الأسطى سيد، ونش الميناء',
      line: 'الحاويات واقفة والشغل باظ. الطيارات دي لو مش نازلة، الميناء كله بيقفل.' },
    { who: 'المعلم فتحي، التوكيل',
      line: 'القاذفات بترمي على الرصيف مش علينا. الرصيف ده رزق ألف بيت.' },
    { who: 'حسن، عسكري الاحتياط',
      line: 'الرصيف نضيف من امبارح. خلّيه نضيف، ومن غير ولا خدش.' },
    { who: 'برج المراقبة',
      line: 'الرادار شايف حاجة كبيرة جاية من البحر. دي مش طيارة عادية.' },
  ],
  cairo: [
    { who: 'عم عبده، صاحب القهوة',
      line: 'الشارع ده فيه ألف سنة. ماتخليش حد يوسّخه.' },
    { who: 'الشيخ، من باب الجامع',
      line: 'الدنيا لسه هادية… بس صوت الطيران مش بعيد. خد بالك من الناس.' },
    { who: 'بائع الكتب على الرصيف',
      line: 'الطيارات بتعدّي من فوق المآذن. مافيش حد في الشارع عارف ينام.' },
    { who: 'غرفة العمليات',
      line: 'الكبير طالع من ناحية باب زويلة. الشارع كله بيتفرج عليك.' },
  ],
  embaba: [
    { who: 'عم رجب، سواق ميكروباص',
      line: 'الطريق فاضي والدنيا مقلوبة. لو نزّلتهم، أنا راجع بالعربية بسرعة.' },
    { who: 'أم هدى، من البلكونة',
      line: 'أنا ونورا قاعدين على البلكونة. خلّي بالك من العيال اللي في الشارع.' },
    { who: 'قهوة إمبابة',
      line: 'الطيران ده واقف فوق الميدان من ساعة. الناس مش عارفة ترجع بيوتها.' },
    { who: 'العمدة',
      line: 'آخر واحد فيهم جاي بنفسه. الشارع ده بتاعنا، ماتخليهوش ياخده.' },
  ],
  luxor: [
    { who: 'المرشد السياحي',
      line: 'الأجانب رجعوا الفنادق. الحجر اللي في الكرنك أقدم من كل اللي فوقنا.' },
    { who: 'بواب المعبد',
      line: 'الطيارات بتحلّق واطي على الأعمدة. لو وقع حجر واحد، مافيش تعويض.' },
    { who: 'أمينة المتحف',
      line: 'الجداريات لسه مفتوحة للتهوية. أي شرز بيوصلها بيضيع للأبد.' },
    { who: 'شرطة السياحة',
      line: 'الكبير مستخبي بين المعابد. إحنا حاصرناها، وناقصك إنت.' },
  ],
  aswan: [
    { who: 'عم إبراهيم، فلوكة',
      line: 'الضفة هادية النهاردة… هدوء مش طبيعي. البحر مابيسكتش كده.' },
    { who: 'سعاد من الجزيرة',
      line: 'البيوت الملوّنة دي كلها أهلنا. ماتسيبش حاجة تنزل عليها.' },
    { who: 'إبراهيم، من الفلوكة',
      line: 'القنابل لو وقعت في الماية، الموج بياخد الفلوكات. اضرب بدري.' },
    { who: 'معبد فيلة',
      line: 'فيلة كانت أمان ألف سنة. النهاردة الأمان ده إنت.' },
  ],
};

// a mission without its own transmission still gets one, by kind
const STORY_BY_KIND = {
  kills: { who: 'الشارع', line: 'الطيران ده بقى يعدّي كل يوم. النهاردة إحنا اللي هنعدّي عليه.' },
  clean: { who: 'الشارع', line: 'ماتخليش حاجة توصل للأرض. ولا خدش.' },
  boss: { who: 'غرفة العمليات', line: 'الكبير جاي بنفسه. محدش قدامه غيرك.' }
};
function missionStory(cityId, index, kind) {
  const a = MISSION_STORY[cityId];
  return (a && a[index]) || STORY_BY_KIND[kind] || STORY_BY_KIND.kills;
}

// stars are kept per mission, best result kept: the map shows them, and a
// replay that does worse never takes a star away
function missionStars(flat) {
  try {
    const o = JSON.parse(localStorage.getItem('embaba.stars') || '{}');
    return +(o[flat] || 0);
  } catch (e) { return 0; }
}
function saveMissionStars(flat, n) {
  try {
    const o = JSON.parse(localStorage.getItem('embaba.stars') || '{}');
    if (+(o[flat] || 0) < n) { o[flat] = n; localStorage.setItem('embaba.stars', JSON.stringify(o)); }
  } catch (e) {}
}
function starsTotal() {
  try {
    const o = JSON.parse(localStorage.getItem('embaba.stars') || '{}');
    let t = 0;
    for (const k in o) t += +o[k] || 0;
    return t;
  } catch (e) { return 0; }
}
