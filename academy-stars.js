import { workshops } from './workshop-progress.js';
import { practiceMastered } from './practice-memory.js';
// Academy stars use durable learning milestones. Replaying a flight or syncing a
// second device changes the total only when a new, distinct achievement is proved.
import { science } from './science-tracks.js';
import { research } from './research-tracks.js';
import { bestCorrect, correctCount } from './research-score.js';
import { knowledgeTotal } from './knowledge-meta.js';
import { timesPeaks } from './times-engine.js';
import { mindTotal, summary as mindSummary, resumeHref as mindResume } from './mind-progress.js';
import { bodyCount, summary as bodySummary, resumeHref as bodyResume } from './body-progress.js';
import { fiveLevelCount, fiveMasteredCount, fiveTransferCount, fiveTransferPoints } from './five-progress.js';
import { feelingProofs, knowledgeRates, knowledgeSummary } from './knowledge-progress.js';
import { unitLessons } from './unit-workshop.js';
import { secrets } from './secrets-catalog.js';

const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
const bounded = (n, max) => Math.min(count(n), max);
const list = value => Array.isArray(value) ? value : [];
const uniqueStages = (ids, max) => new Set(list(ids).filter(i => Number.isInteger(i) && i >= 0 && i < max)).size;
const rule = (label, points, earned) => ({ label, points, earned });
const goal = (text, href) => ({ text, href });

export const constellations = [
  { at: 1, chart:'uma', title: 'הדובה הגדולה', clue: 'שבע הנקודות הזהובות הן העגלה הגדולה בתוך הדובה. ארבע יוצרות קערה ושלוש יוצרות ידית. נסי למצוא את הצורה הזאת בשמי הצפון.' },
  { at: 5, chart:'cas', title: 'קסיופאה', clue: 'ציירי חמש נקודות בזיגזג וחברי אותן. סובבי את הדף בחצי סיבוב. איזו אות לועזית רואים מכל צד?' },
  { at: 15, chart:'ori', title: 'אוריון', clue: 'בתרשים של אוריון חפשי שלושה כוכבים זהובים בשורה כמעט ישרה. הם החגורה שלו. איזה ציור אחר היית בונה סביב אותה חגורה?' },
  { at: 35, chart:'cyg', title: 'הברבור', clue: 'הכוכב הזהוב הוא דנב. כוכב הזנב של הברבור הוא גם קודקוד במשולש הקיץ. נסי לבנות שני ציורים שונים שמשתמשים באותה נקודה.' },
  { at: 75, chart:'lyr', title: 'הנבל', clue: 'הנקודה הזהובה מסמנת את וגה, הכוכב הבולט בקבוצת הנבל. גם כוכב רחוק וגדול יכול להיראות חלש מכוכב קטן וקרוב. איך תדגימי זאת בעזרת שני פנסים?' },
  { at: 150, chart:'tau', title: 'שור', clue: 'הטבעת הקטנה בתרשים של שור מסמנת את צביר הכוכבים הפליאדות. ציירי את מה שהעין רואה, ואז השווי לתצלום שצולם בחשיפה ארוכה.' },
  { at: 350, chart:'crb', title: 'הכתר הצפוני', clue: 'כמה מכוכבי הכתר הצפוני מסתדרים בקשת. פרשי חרוזים במרחקים שונים מהעין. האם אפשר לסדר אותם כך שייראו כקשת מנקודה אחת בלבד?' },
  { at: 800, chart:'and', title: 'אנדרומדה', clue: 'הטבעת בתרשים של אנדרומדה מסמנת גלקסיה שלמה. מצאי בתצלום את מרכז הגלקסיה ואת השוליים שלה. איזה חלק נראה בהיר יותר?' }
];

function mathGroup(s) {
  const completed = new Set(Object.keys(s.completed || {}).filter(id => /^[0-3]-[0-5](-field)?$/.test(id) && s.completed[id] === true));
  let exam = false;
  // The original daily flight set this marker only after all five puzzles were
  // solved. A legacy exam counter, on the other hand, can include zero scores.
  let daily = false;
  if (typeof s.dailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.dailyDate)) {
    const date = new Date(s.dailyDate + 'T00:00:00Z');
    daily = Number.isFinite(+date) && date.toISOString().startsWith(s.dailyDate + 'T');
  }
  for (const reward of Object.values(s.awards || {})) {
    if (!reward || !count(reward.score)) continue;
    if (reward.mode === 'practice' && /^[0-3]-[0-5](-field)?$/.test(reward.levelKey)) completed.add(reward.levelKey);
    if (reward.mode === 'exam') exam = true;
    if (reward.mode === 'daily') daily = true;
  }
  // Some early versions only recorded a positive balance and mission count.
  const firstFlight = completed.size > 0 || exam || daily || (count(s.xp) > 0 && count(s.missions) > 0);
  const href = './math.html';
  return { title:'חשיבה מתמטית', href, rules:[
    rule('הצלחה ראשונה בטיסה מתמטית', 1, Number(firstFlight)),
    rule('שלב מתמטיקה שהושלם', 3, completed.size),
    rule('הצלחה ראשונה בסימולציה או באתגר היומי, אחת מכל סוג', 2, Number(exam) + Number(daily))
  ], goal: completed.size < 48 && goal('השלימי שלב מתמטיקה שעוד לא סומן במפה.', href) };
}

function morseGroup(s) {
  const stations = uniqueStages(s.completed, 6);
  const letters = [...'אבגדהוזחטיכלמנסעפצקרשת'].reduce((sum, letter) =>
    sum + ['receive','send'].filter(dir => count(s.evidence?.[letter]?.[dir]?.clean)).length, 0);
  return { title:'קוד מורס', href:'#morse', rules:[
    rule('אות שפענחת או שידרת בעצמך בפעם הראשונה, לכל כיוון', 1, letters),
    rule('השלמת היסודות או תחנת מורס', 3, stations + Number(s.foundation?.completed === true)),
    rule('קבלת תעודת הקשר', 5, Number(s.certified === true))
  ], goal: !s.foundation?.completed && goal('השלימי את אימון היסודות עם רוני.', '#morse') };
}
function typingGroup(s) {
  const passed = Math.max(uniqueStages(s.passed, 8), bounded(s.completed, 8));
  const distinct = Math.max(passed, uniqueStages([...list(s.passed), ...list(s.practiced)], 8));
  return { title:'הקלדה עיוורת', href:'#typing', rules:[
    rule('תחנת הקלדה שתרגלת או שעברת', 1, distinct), rule('מבחן תחנה שעברת', 2, passed)
  ], goal: distinct < 8 && goal('סיימי תרגול בתחנת הקלדה חדשה.', '#typing') };
}
function researchGroup(s) {
  let answers = 0, cases = 0, next;
  for (const [mode, meta] of Object.entries(research)) {
    const total = mode === 'expedition' ? 20 : 5;
    const run = s.runs?.[mode];
    const best = bounded(Math.max(bestCorrect(s, mode), run?.results?.length === total ? correctCount(run) : 0), total);
    answers += best;
    if (!next && best < total) next = goal('נסי לסיים סיבוב עם ' + (best + 1) + ' תשובות נכונות לפחות ב' + meta.title + '.', '#' + mode);
  }
  for (const [id, lesson] of Object.entries(unitLessons))
    cases += lesson.cases.filter((_, i) => s.units?.topics?.[id]?.proofs?.[i] === true).length;
  const skills = Object.values(s.skills || {}).filter(skill => count(skill?.clean)).length;
  return { title:'משחקי החידות', href:'#games', rules:[
    rule('תשובה נוספת בשיא הסיבוב של כל משחק חידות', 1, answers),
    rule('חידה ראשונה שפתרת בעצמך בכל מיומנות', 2, skills),
    rule('מקרה מדידה חדש שפתרת בעצמך בסדנת היחידות', 2, cases)
  ], goal:next };
}
function scienceGroup(s, id) {
  const ids = science[id].groups.flatMap(group => group.ids);
  const records = ids.map(key => s.scenes?.[key] || {});
  const observations = records.filter(r => count(r.discoveries) || r.guidedDone === true || r.mastered === true).length;
  const mastered = records.filter(r => r.mastered === true).length;
  return {title:science[id].title, href:'#' + id, rules:[
    rule('השלמת ניסוי או תצפית ראשונים בכל מכשיר', 1, observations),
    rule('שתי תחזיות עצמאיות שונות שאומתו באותו מכשיר', 3, mastered)
  ], goal: mastered < ids.length && goal('בחרי מכשיר פתוח והשלימי בו שתי תחזיות עצמאיות שונות.', '#' + id) };
}
function vocabularyGroup(s) {
  const recalled = Object.values(s.words || {}).filter(word => word &&
    (count(word.stage) || (Number.isSafeInteger(word.lastProofDay) && word.lastProofDay >= 0) ||
      list(word.proofDays).some(day => Number.isSafeInteger(day) && day >= 0))).length;
  return {title:'אטלס האנגלית', href:'#english-vocabulary', rules:[
    rule('מילה חדשה שזיהית או אייתת בעצמך, גם ברשימה אישית', 1, recalled)
  ], goal:goal('בחרי מילה שטרם פתרת ונסי לזהות או לאיית אותה בעצמך.', '#english-vocabulary') };
}
function knowledgeGroup(doc) {
  const s = knowledgeSummary(doc);
  let next;
  if (s.explored.length < knowledgeTotal) next = goal('בחרי עובדה שעוד לא קראת ופתחי את ההסבר שלה.', '#knowledge');
  else if (s.solved.length < knowledgeTotal) next = goal('בחרי שאלת יישום שעוד לא פתרת ונסי לענות בעצמך.', '#knowledge');
  return {title:'בית הסקרנות', href:'#knowledge', rules:[
    rule('פתיחת הסבר של עובדה חדשה', knowledgeRates.explored, s.explored.length),
    rule('פתרון עצמאי ראשון של שאלת העובדה', knowledgeRates.solved, s.solved.length),
    rule('השלמת משחק העמקה חדש', knowledgeRates.proof, Object.entries(s.proofs).filter(([id, evidence]) => !id.startsWith('feel-') && evidence.length).length)
  ], goal:next };
}
function fiveGroup(s) {
  const achieved = fiveMasteredCount(s);
  return {title:'הדרך ל־5 יחידות', href:'#five', rules:[
    rule('רמת אימון חדשה שבה פתרת לפחות שתיים משלוש המשימות בניסיון הראשון', 3, achieved),
    rule('בעיית העברה חדשה שבה התאמת משוואה ומצאת פתרון', fiveTransferPoints, fiveTransferCount(s)),
    rule('נושא שפתרת לבד בשלושה סיפורים ובשני ימים לפחות', 2, practiceMastered(s))
  ], goal:achieved < fiveLevelCount && goal('בחרי מעבדה ורמת אימון שעוד לא סיימת. אפשר לנסות תחילה בחקירה החופשית.', '#five')};
}
function mindGroup(doc) {
  const {done} = mindSummary(doc);
  return {title:'מועדון החידות', href:'#mind', rules:[
    rule('שלב שבו פתרת שתי חידות שונות בניסיון הראשון בלי רמז', 1, done)
  ], goal:done < mindTotal && goal('בחרי שלב בלי כוכב ופתרי בו שתי חידות שונות בלי רמז.', mindResume(doc))};
}
function workshopGroup(track,activity) {
  return doc => {
    const {done} = track.summary(doc);
    return {title:track.title, href:track.href, rules:[
      rule('שלב עם שתי משימות שונות שפתרת בעצמך בלי רמז', 1, done)
    ], goal:done < track.total && goal(activity,track.resumeHref(doc))};
  };
}
function bodyGroup(doc) {
  const {done} = bodySummary(doc), next = bodyResume(doc);
  return {title:'מסע בגוף האדם', href:'#body', rules:[
    rule('סיור שסיימת בשאלת גילוי, גם אחרי ניסיון נוסף', 1, done)
  ], goal:done < bodyCount && goal('חקרי תופעה בגוף ועני על שאלת הגילוי בסוף הסיור.', next === '#body/oxygen' ? '#body' : next)};
}
function timesGroup(doc) {
  const {known,fast,retained} = timesPeaks(doc);
  return {title:'מעבדת לוח הכפל', href:'#times', rules:[
    rule('תרגיל חדש שפתרת בעצמך', 1, known),
    rule('תרגיל שהצלחת לשלוף במהירות בפעם הראשונה', 1, fast),
    rule('תרגיל שזכרת גם אחרי חזרה מרווחת של כמה ימים', 2, retained)
  ], goal:retained < 100 && goal('פתחי את מפת לוח הכפל ובחרי שורה לתרגול או לחזרה.', '#times')};
}
function feelingsGroup(s) {
  return {title:'מחליפות עדשה', href:'#knowledge/feelings', rules:[
    rule('כשמגיעים לסוף סיפור בפעם הראשונה. הבחירות שלך נשארות פרטיות', 3, feelingProofs(s.proofs).size)
  ]};
}
function secretGroup(s) {
  const ids = new Set(list(s.found));
  const earned = secrets.filter(secret => ids.has(secret.id)).length;
  return {title:'מגירת המציאות', href:earned ? '#passport/pocket' : '#passport', rules:[
    rule('הפתעות שכבר נשמרו במשחקים קודמים', 2, earned)
  ]};
}

// Adding a document-backed learning area requires one rules function and its domain.
// Reading the station remembers where to suggest an activity; navigation itself earns nothing.
const groups = {
  knowledge: knowledgeGroup, feelings: feelingsGroup, progress: mathGroup, five: fiveGroup, times: timesGroup, research: researchGroup,
  rover: workshopGroup(workshops.rover, 'תכנתי את הרובוט בשני מסלולים שונים באותו שלב בלי רמז.'),
  market: workshopGroup(workshops.market, 'השלימי שתי קניות שונות באותו שלב בלי רמז.'),
  mind: mindGroup, body: bodyGroup, physics: s => scienceGroup(s, 'physics'), astronomy: s => scienceGroup(s, 'astronomy'),
  morse: morseGroup, typing: typingGroup, vocabulary: vocabularyGroup, secrets: secretGroup,
};
export function academyStars(read) {
  const documents = new Map();
  const get = name => {
    if (!documents.has(name)) documents.set(name, read('astromatika.' + name + '.v1') || {});
    return documents.get(name);
  };
  // A saved document this version cannot read counts as an empty one, so the other areas keep their stars.
  const group = (build, saved) => { try { return build(saved); } catch { return build({}); } };
  const areas = Object.entries(groups).map(([id, build]) => {
    const area = group(build, get(id === 'feelings' ? 'knowledge' : id));
    return { ...area, id, stars: area.rules.reduce((n, r) => n + r.earned * r.points, 0) };
  }).filter(area => area.id !== 'secrets' || area.stars > 0);
  const stars = areas.reduce((n, area) => n + area.stars, 0);
  const unlocked = constellations.filter(item => item.at <= stars);
  const next = constellations[unlocked.length] || null;
  const last = get('station').track;
  const domain = last === 'math' ? 'progress' : last === 'english-vocabulary' ? 'vocabulary' : Object.hasOwn(research, last) ? 'research' : last;
  const recent = areas.find(area => area.id === domain);
  return {stars, areas, unlocked, next, goal: recent?.goal || areas.find(area => area.goal).goal};
}
