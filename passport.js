import { timesPeaks } from './times-engine.js';
import { mindKey, summary as mindSummary } from './mind-progress.js';
// Postcards are a reading reward. Every destination can also be reached freely on the academy map.
import { areas, gamesIn, tracks } from './catalog.js';
import { science } from './science-tracks.js';
import { physicsAccess } from './physics-progression.js';
import { fiveKey, fiveMasteredCount, fiveTransferCount } from './five-progress.js';
import { knowledgeKey, knowledgeSummary } from './knowledge-progress.js';

export const collections = {
  thinking: {
    covers: {resume: 'passport/thinking-resume.webp', explore: 'passport/thinking-explore.webp'},
    guide: 'קפלר',
    goals: ['השלימי משימה במתמטיקה, סיבוב חידות או אתגר בבית הסקרנות.', 'השלימי שלושה אתגרים במתמטיקה, בחידות או בבית הסקרנות.'],
    cards: [
      { title: 'המכתב החוזר', art: 'world-violet.webp', prompt: 'קפלר קיבל שידור שחוזר על עצמו. שתי נקישות, מחיאת כף, שתי נקישות… מה בא עכשיו?',
        discovery: 'מחיאת כף! יחידת החזרה היא שתי נקישות ומחיאה. נסי להמציא יחידה בת ארבע תנועות ולתת למישהי אחרת להמשיך אותה.', link: './math.html?world=0', action: 'לחפש דפוס בכוכב הסדרות' },
      { title: 'המכונה ההפוכה', art: 'world-amber.webp', prompt: 'מכונת המרק מכפילה את מספר הגזרים, ואז מוסיפה גזר אחד. יצאו תשעה גזרים. כמה נכנסו?',
        discovery: 'נכנסו ארבעה. כשמתחקים אחרי המכונה לאחור, קודם מוציאים את הגזר הנוסף, ואז מחלקים את השמונה לשניים. המציאי מכונה עם שתי פעולות ובקשי מחברה להפוך אותה.', link: './math.html?world=2', action: 'לבקר בכוכב המכונות' }
    ]
  },
  skills: {
    covers: {resume: 'passport/skills-resume.webp', explore: 'passport/skills-explore.webp'},
    guide: 'רוני',
    goals: ['סיימי תחנה במורס או בהקלדה, או הרוויחי כוכב עם הרובוט של רוני.', 'סיימי שלוש תחנות שונות במורס, בהקלדה או בתכנות הרובוט. גם אימון היסודות במורס נחשב.'],
    cards: [
      { title: 'האור שמדבר', art: 'radio.webp', prompt: 'רוני רחוקה מכדי לשמוע אותך. איך תשלחי לחברה הבחנה בין נקודה לקו בלי להשמיע קול?',
        discovery: 'אפשר לפתוח כף יד לרגע בשביל נקודה ולהשאיר אותה פתוחה זמן ארוך פי שלושה בשביל קו. קבעו קצב, החליפו תפקידים ונסו לפענח זו את זו.', link: '#morse', action: 'לשדר בתחנת הקשר' },
      { title: 'סימני הדרך של האצבעות', art: 'keyboard.webp', prompt: 'איך מוצאים את מרכז המקלדת בעיניים עצומות? רוני החביאה את התשובה מתחת לקצות האצבעות.',
        discovery: 'במקלדות פיזיות רבות יש בליטות קטנות במקשי כ ו־ח. הניחי עליהן את האצבעות המורות, הרימי יד אחת ונסי לחזור לפי המגע.', link: '#typing', action: 'לתרגל בתא הטייס' }
    ]
  },
  body: {
    covers:{resume:'passport/body-resume.webp',explore:'passport/body-explore.webp'},
    guide:'ניצה',
    goals:['סיימי סיור אחד בגוף ופתרי את החידה שלו.', 'אספי תגליות בשלושה סיורים שונים בגוף.'],
    cards:[
      {title:'שליחות בלב הזרם',art:'area-body.webp',prompt:'הדם שלך עבר עכשיו בריאות. איזו מתנה הוא לוקח משם לשרירי הרגליים?',
        discovery:'בתאי הדם האדומים יש חלבון שנקשר לחמצן. במקום שבו השריר עובד קשה, יותר חמצן משתחרר אליו.',link:'#body/blood',action:'לעקוב אחרי טיפה'},
      {title:'פסנתר בצורת שבלול',art:'body-ear.webp',prompt:'חליל ותוף מגיעים לאותה אוזן. איך יודעים איזה צליל גבוה יותר?',
        discovery:'בשבלול שבאוזן, צלילים גבוהים מרעידים במיוחד אזור קרוב לכניסה וצלילים נמוכים אזור עמוק יותר. המוח מקבל אותות ממקומות שונים.',link:'#body/volume',action:'להציץ בשבלול'},
    ],
  },
  physics: {
    covers: {resume: 'passport/physics-resume.webp', explore: 'passport/physics-explore.webp'},
    exploreFocalPoint: '50% 8%',
    guide: 'ניצה',
    goals: ['תעדי תגלית או השלימי ניסוי מודרך בתחנת פיזיקה אחת.', 'תעדי תגלית או השלימי ניסוי מודרך בשלוש תחנות פיזיקה.'],
    cards: [
      { title: 'המאזניים של ניצה', art: 'mechanics-bench.webp', prompt: 'שתי משקולות שוות מאזנות נדנדה. מה יקרה אם נרחיק רק אחת מהן מהציר?',
        discovery: 'הצד הרחוק מהציר ירד. אותו משקל מסובב את הנדנדה חזק יותר כשהזרוע ארוכה יותר. נסי לאזן שוב בעזרת המרחק בלבד.', link: '#physics/lever-balance', action: 'לנסות על המנוף' },
      { title: 'גלויה מקרן אור', art: 'physics-lab.webp', prompt: 'קרן פוגעת במראה בזווית של שלושים מעלות מהקו הניצב למראה. לאן היא תמשיך?',
        discovery: 'הקרן המוחזרת יוצרת שלושים מעלות עם אותו קו, בצד השני שלו. שַני את הכיוון ובדקי אילו שתי זוויות נשארות שוות.', link: '#physics/mirror-ray', action: 'לכוון את הקרן' }
    ]
  },
  astronomy: {
    covers: {resume: 'passport/astronomy-resume.webp', explore: 'passport/astronomy-explore.webp'},
    guide: 'לירה',
    goals: ['תעדי תגלית או השלימי תצפית מודרכת בתחנה אחת.', 'תעדי תגלית או השלימי תצפית מודרכת בשלוש תחנות במצפה.'],
    cards: [
      { title: 'גלויה מן הירח', art: 'astronomy-dome.webp', prompt: 'לירה רואה סהר. אם תביטי על הירח מכיוון השמש באותו רגע, כמה מהצד שתראי יהיה מואר?',
        discovery: 'מכיוון השמש רואים את הצד המואר. מכדור הארץ רואים לפעמים רק פרוסה ממנו. הזיזי את הירח במסלול והשווי בין שני המבטים.', link: '#astronomy/lunar-phases', action: 'להחליף נקודת מבט' },
      { title: 'מכתב שהגיע באיחור', art: 'sky-gallery.webp', prompt: 'אור מכוכב מרוחק יצא לדרך לפני ארבע שנים. כשיגיע אלינו, איזה רגע בחיי הכוכב נראה?',
        discovery: 'נראה את הרגע מלפני ארבע שנים. גם כשהאור נע מהר, הדרך לוקחת זמן. בחרי מרחק אחר בתחנת האור ועקבי אחר רגע הגעתו.', link: '#astronomy/light-travel', action: 'לעקוב אחרי האור' }
    ]
  },
  classroom: {
    covers: {resume: 'passport/classroom-resume.webp', explore: 'passport/classroom-explore.webp'},
    guide: 'לומה',
    goals: ['סיימי סיבוב בשעון או במדידות, או הרוויחי כוכב בשוק השכונה.', 'אספי שלוש הצלחות. כל סיבוב בשעון או במדידות וכל כוכב חדש בשוק נחשבים.'],
    cards: [
      { title: 'חמש דקות לשיגור', art: 'bridge.webp', prompt: 'השעה תשע וחמישים וחמש. השיגור בשעה עשר ועשר. איזה פרק זמן נכנס ביניהם?',
        discovery: 'חמש דקות עד השעה העגולה ועוד עשר דקות עד השיגור. בסך הכול רבע שעה. ציירי שעון וכווני עליו שעת שיגור משלך.', link: '#class-clock', action: 'לתכנן שיגור' },
      { title: 'המטר המתקפל', art: 'mechanics-bench.webp', prompt: 'צריך למדוד מטר, אבל הסרגל של לומה באורך עשרים סנטימטרים. כמה פעמים נניח אותו ברצף?',
        discovery: 'חמש פעמים. מטר אחד הוא מאה סנטימטרים. סמני בכל פעם את הקצה והניחי עליו את האפס של הסרגל, כדי שלא יישאר רווח.', link: '#class-measure', action: 'לארוז ציוד במידות הנכונות' }
    ]
  },
  english: {
    covers: {resume: 'passport/english-resume.webp', explore: 'passport/english-explore.webp'},
    guide: 'פיפ',
    goals: ['השלימי סיבוב במילים או בהוראות באנגלית.', 'השלימי שלושה סיבובים במשחקי האנגלית.'],
    cards: [
      { title: 'הפתק שעל הארגז', art: 'supply-depot.webp', prompt: 'פיפ כתב על ארגז את המילה water. איזה ציוד כדאי לקחת ממנו לפני הטיסה?',
        discovery: 'Water פירושה מים. חפשי בבית שני חפצים שאת מכירה את שמם באנגלית. המציאי להם תוויות ובדקי אם מישהי אחרת מזהה מה ארזת.', link: '#english-words', action: 'לקרוא תוויות עם פיפ' },
      { title: 'פיקוד בצעדים', art: 'radio.webp', prompt: 'פיפ משדר Turn left ואז Stop. איך אפשר להעביר את אותה הודעה בתנועה?',
        discovery: 'פונים שמאלה ואז עוצרים. סמני בדרך שני מקומות בטוחים, החליפי תפקידים עם חברה ותני לה הוראות למסלול חדש.', link: '#english-radio', action: 'לפענח הוראות לצוות' }
    ]
  }
};

const natural = value => Number.isSafeInteger(value) && value > 0 ? value : 0;
const countStages = (list, limit) => new Set((Array.isArray(list) ? list : []).filter(id =>
  Number.isInteger(id) && id >= 0 && id < limit)).size;

function gamesFor(area) {
  const games = gamesIn(areas.find(a => a.id === area)).map(game => game.track);
  if (area === 'thinking') games.push('expedition', 'knowledge');
  return [...new Set(games)];
}

export function passportProgress(area, read) {
  if (area === 'body') return tracks.body.summary(read(tracks.body.storage)).done;
  if (area === 'physics' || area === 'astronomy') {
    const records = read(tracks[area].storage).scenes || {};
    return science[area].groups.flatMap(group => group.ids).filter(id => {
      const record = records[id];
      return natural(record?.discoveries) || record?.guidedDone === true || record?.mastered === true;
    }).length;
  }
  if (area === 'skills') {
    const m = read(tracks.morse.storage), t = read(tracks.typing.storage);
    const typed = [t.practiced, t.passed].filter(Array.isArray).flat();
    return tracks.rover.summary(read(tracks.rover.storage)).done + Number(m.foundation?.completed === true) + countStages(m.completed, 6) +
      Math.max(countStages(typed, 8), Math.min(8, natural(t.completed)));
  }
  const r = read(tracks.analogies.storage);
  const rounds = gamesFor(area).filter(id => tracks[id].style === 'research').reduce((n, id) => {
    const finished = r.runs?.[id]?.results?.length === tracks[id].total &&
      r.runs[id].id !== r.last?.[id]?.id;
    return n + Math.max(natural(r.stats?.[id]?.rounds), Number(!!r.last?.[id])) + Number(finished);
  }, 0);
  if (area === 'english') {
    const atlas = read(tracks['english-vocabulary'].storage) || {};
    return rounds + Math.max(natural(atlas.stats?.rounds), Number(!!atlas.last));
  }
  if (area === 'classroom') return rounds + tracks.market.summary(read(tracks.market.storage)).done;
  if (area !== 'thinking') return rounds;
  const math = read(tracks.math.storage);
  const road = read(fiveKey);
  const museum = knowledgeSummary(read(knowledgeKey));
  const challenges = Object.entries(museum.proofs).filter(([id, proofs]) =>
    !id.startsWith('feel-') && (proofs.includes('case') || proofs.includes('timeline'))).length;
  return rounds + mindSummary(read(mindKey)).done + Math.max(natural(math.missions), tracks.math.summary(math).done) +
    timesPeaks(read('astromatika.times.v1')).retained + fiveMasteredCount(road) + fiveTransferCount(road) + museum.solved.length + challenges;
}

export function passportRoute(area, read, last) {
  const ids = gamesFor(area);
  const priority = ids.includes(last) ? [last, ...ids.filter(id => id !== last)] : ids;
  for (const id of priority) {
    const track = tracks[id], state = read(track.storage);
    if (track.style === 'science') {
      const access = id === 'physics' ? physicsAccess(state.scenes) : null;
      const coach = science[id].groups.flatMap(group => group.ids).find(key =>
        state.scenes?.[key]?.needsCoach && (!access || access.available(key)));
      if (coach) return {href: '#' + id + '/' + coach + '/mission', title: 'עוד ניסוי יחד', label: 'לניסוי המודרך', description: 'חזרי לתחנה שמחכה בה חקירה עם המדריכה.'};
    }
    if (track.summary(state).resume) return {href: track.resumeHref?.(state) || track.href,
      title: 'המשימה שחיכתה לך', label: 'להמשיך במשימה', description: track.title};
  }
  for (const id of priority) {
    const track = tracks[id], state = read(track.storage);
    if (track.style === 'research' && state.last?.[id]?.results?.some(result => result.correct === false || result.assisted)) {
      return {href: track.href, title: 'עוד סיבוב לתרגול', label: 'לחזור לתחנה', description: track.title + ' · עוד הזדמנות לתרגל עם דוגמאות חדשות.'};
    }
    if (id === 'english-vocabulary' && Object.entries(state.words || {}).some(([key, word]) =>
      !key.startsWith('custom-') && Number.isFinite(word?.due) && word.due <= Date.now())) {
      return {href: track.href, title: 'הגיע הזמן לחזרת מילים', label: 'לחזור לאטלס', description: 'פיפ שמר מילים שכבר פגשת לתרגול נוסף.'};
    }
    if (id === 'typing' && Object.values(state.weak || {}).some(v => natural(v))) {
      return {href: track.href, title: 'אימון אצבעות אישי', label: 'לתא הטייס', description: 'במצב התרגול יחזרו אותיות שכדאי להתאמן עליהן.'};
    }
  }
  const id = priority.find(key => !tracks[key].summary(read(tracks[key].storage)).done) || priority[0];
  const track = tracks[id];
  return {href: track.href, title: 'לבחור משימה', label: 'למפת המשחק', description: track.title};
}
