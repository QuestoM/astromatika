// The companion reads the same per-game measures as the journal. A tour,
// a postcard and an independently earned science seal are different events.
import { tracks } from './catalog.js';
import { physicsAccess, physicsLevels, sealGoal } from './physics-progression.js';
import { scienceVoyages } from './science-voyages.js';

const startingTrack = {
  thinking: 'math', physics: 'physics', skills: 'morse', body:'body',
  astronomy: 'astronomy', classroom: 'class-clock', english: 'english-vocabulary',
};
const areaFor = id => tracks[id].area || (id === 'math' ? 'thinking' : 'skills');

function scienceStep(id, saved, summary, path, launch) {
  const physics = id === 'physics';
  const access = physics ? physicsAccess(saved.scenes) : null;
  const selected = path[1] === 'map' && physics && physicsLevels[Number(path[2]) - 1];
  const next = selected && access.seals < selected.seals ? selected : access?.next;
  const record = saved.scenes?.[launch?.station || path[1]];
  const remaining = tracks[id].total - summary.done;
  let detail;
  if (!remaining) detail = 'אספת את כל החותמים. ביומן התגליות תוכלי לחזור למה שמדדת.';
  else if (next) {
    const name = scienceVoyages.physics[physicsLevels.indexOf(next)]?.name || next.title;
    detail = 'עוד ' + sealGoal(next.seals - access.seals) + ' לפתיחת ״' + name + '״.';
  } else detail = remaining === 1 ? 'נשאר חותם אחד להשלמת המסע.' : 'עוד ' + remaining + ' חותמים להשלמת המסע.';
  if (remaining && !record?.mastered && record?.clean?.length === 1)
    detail += ' בתחנה הזאת חסרה תחזית עצמאית נכונה אחת.';
  if (!remaining) return { detail, href: '#' + id + '/notebook', action: 'ליומן התגליות' };
  if (launch) return { detail, ...launch };
  return { detail, href: '#' + id, action: 'למפת המסע' };
}

export function journeyProgress({ area, path, math, launch }, read) {
  const last = read('astromatika.station.v1').track;
  const track = math ? 'math' : Object.hasOwn(tracks, path[0]) ? path[0]
    : Object.hasOwn(tracks, last) && areaFor(last) === area ? last : startingTrack[area];
  const game = tracks[track];
  const saved = read(game.storage);
  const summary = game.summary(saved);
  const progress = { track, title: game.title, label: summary.label };
  if (game.style === 'science') {
    return {
      ...progress, done: summary.done, total: game.total,
      ...scienceStep(track, saved, summary, path, launch),
    };
  }
  const href = (summary.resume && game.resumeHref?.(saved)) || game.href;
  const action = summary.resume ? 'להמשיך במשחק' : 'לפתוח את המשחק';
  const firstSteps = {
    typing: 'מתחילות באימון קצר. כשתהיי מוכנה, הקלידי בעצמך במקלדת פיזית כדי לעבור תחנה.',
    'english-vocabulary': 'בחרי נושא והקשיבי למילים. מילים שתזהי שוב בימים שונים יצטרכו פחות חזרות.',
    math: 'לכל כוכב יש שלושה שלבים בחידות ושלושה במשימות שטח.',
  };
  let detail = summary.journal || summary.detail || firstSteps[track];
  if (track === 'times') detail = summary.detail;
  if (track === 'knowledge') detail = summary.done + ' מתוך ' + game.total + ' חידות פוענחו.';
  if (game.style === 'research' && !detail)
    detail = 'בסוף הסיבוב תראי כמה חידות פתרת מתוך ' + game.total + '. השיא שלך נשמר.';
  if (track !== 'morse' && track !== 'knowledge') {
    progress.done = summary.done;
    progress.total = game.total;
  }
  return { ...progress, href, action, detail: detail || 'אחרי המשחק תוכלי לראות כאן מה הושלם.' };
}
