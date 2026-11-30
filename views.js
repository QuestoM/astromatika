import { areas, tracks, gamesIn, gameHref } from './catalog.js';
import { load } from './storage.js';
import { icon } from './icons.js';

export const lastKey = 'astromatika.station.v1';
const initialArea = '#area/';
const theme = (a) => 'style="--tint:' + a.tint + ';--pale:' + a.pale + '"';
const art = (name) => '<img src="./assets/' + name + '" alt="">';
const arrow = '<span class="st-enter">' + icon('left') + '</span>';
const countGames = (n) => (n === 1 ? 'משחק אחד' : n + ' משחקים');
const enter = (id, title, href) =>
  '<a class="st-link" data-track="' +
  id +
  '" href="' +
  href +
  '">' +
  title +
  ' ' +
  icon('left') +
  '</a>';
function areaCard(area) {
  const n = gamesIn(area).length;
  return (
    '<a class="st-card" ' +
    theme(area) +
    ' href="' +
    initialArea +
    area.id +
    '"><div class="st-art">' +
    art(area.art) +
    '</div><div class="st-card-copy"><h3>' +
    area.title +
    '</h3><p>' +
    area.description +
    '</p><div class="st-card-footer"><span>' +
    (n ? countGames(n) : 'משחקים בהמשך') +
    '</span>' +
    arrow +
    '</div></div></a>'
  );
}
export function home() {
  const lastId = load(lastKey).track;
  const last = Object.hasOwn(tracks, lastId) && tracks[lastId];
  const cta = last
    ? '<a class="st-jump" data-track="' +
      lastId +
      '" href="' +
      last.href +
      '">' +
      icon('launch') +
      'בחזרה למסלול ' +
      last.title +
      '</a>'
    : '<a class="st-jump" href="#map" data-scroll>' + icon('launch') + 'לבחירת עולם</a>';
  return (
    '<section class="st-hero" aria-labelledby="station-title"><div class="st-hero-copy"><h1 id="station-title">לאן טסות <span>היום?</span></h1><p>בחרי עולם במפת האקדמיה וצאי למשימה.<br>הכוכבים שכבר גילית יחכו לך כאן גם בפעם הבאה.</p><div class="st-actions">' +
    cta +
    '</div></div></section>' +
    '<section class="st-list" id="map" aria-labelledby="map-title"><div class="st-heading"><div><h2 class="st-section-title" id="map-title" tabindex="-1">' +
    icon('orbit') +
    'מפת האקדמיה</h2></div></div><div class="st-grid st-areas">' +
    areas.map(areaCard).join('') +
    '</div></section>' +
    '<section class="st-quick" aria-labelledby="quick-title"><h2 id="quick-title">ישר למשחק</h2><div>' +
    enter('math', 'מפת המתמטיקה', tracks.math.href) +
    enter('morse', 'קוד מורס', tracks.morse.href) +
    enter('typing', 'הקלדה עיוורת', tracks.typing.href) +
    '</div></section>'
  );
}
function gameCard(g, area) {
  const state = load(tracks[g.track].storage);
  let label = tracks[g.track].summary(state).label;
  if (Number.isInteger(g.world)) {
    const done = [0, 1, 2].filter((l) => state.completed?.[g.world + '-' + l]).length;
    label = done + ' מתוך 3 שלבים';
  }
  return (
    '<a class="st-game" ' +
    theme(area) +
    ' href="' +
    gameHref(g) +
    '" data-track="' +
    g.track +
    '"><div class="st-game-art">' +
    art(g.art) +
    '</div><div class="st-game-copy"><h4>' +
    g.title +
    '</h4><p>' +
    g.description +
    '</p><span>' +
    label +
    '</span></div>' +
    arrow +
    '</a>'
  );
}
function crumbs(parts) {
  return (
    '<nav class="st-crumbs" aria-label="נתיב באקדמיה"><a href="#home">האקדמיה</a>' +
    parts
      .map(
        ([title, href]) =>
          '<span aria-hidden="true">‹</span>' +
          (href
            ? '<a href="' + href + '">' + title + '</a>'
            : '<b aria-current="page">' + title + '</b>'),
      )
      .join('') +
    '</nav>'
  );
}
export function areaView(parts) {
  const [, id, subjectId, topicId] = parts;
  const area = areas.find((a) => a.id === id);
  if (!area) return null;
  const subject = area.subjects.find((s) => s.id === subjectId),
    topic = subject?.topics.find((t) => t.id === topicId);
  if ((subjectId && !subject) || (topicId && !topic) || parts.length > 4) return null;
  const path = initialArea + area.id;
  const names = [[area.title, subject ? path : null]];
  if (subject) names.push([subject.title, topic ? path + '/' + subject.id : null]);
  if (topic) names.push([topic.title, null]);
  const active = topic || subject || area;
  const header =
    crumbs(names) +
    '<header class="st-area-hero" ' +
    theme(area) +
    '><div><h1>' +
    active.title +
    '</h1><p>' +
    (active.description || area.description) +
    '</p></div>' +
    art(area.art) +
    '</header>';
  if (!area.subjects.length)
    return {
      title: area.title,
      body:
        header +
        '<section class="st-empty"><h2>משחקים בהמשך</h2><p>' +
        area.empty +
        '</p><a class="st-link" href="#home">בחזרה למפת האקדמיה ' +
        icon('left') +
        '</a></section>',
    };
  const groups = (subject ? [subject] : area.subjects)
    .map((s) => {
      const sp = path + '/' + s.id;
      return (
        '<section class="st-subject">' +
        (subject ? '' : '<h2><a href="' + sp + '">' + s.title + '</a></h2>') +
        (topic ? [topic] : s.topics)
          .map((t) => {
            const tp = sp + '/' + t.id;
            return (
              '<div class="st-topic">' +
              (topic ? '' : '<h3><a href="' + tp + '">' + t.title + '</a></h3>') +
              '<div class="st-gamelist">' +
              t.games.map((g) => gameCard(g, area)).join('') +
              '</div></div>'
            );
          })
          .join('') +
        '</section>'
      );
    })
    .join('');
  const fullMath =
    area.id === 'thinking'
      ? '<p class="st-extras">' +
        enter('math', 'למפת המתמטיקה, לאתגר היומי ולסימולציה', tracks.math.href) +
        '</p>'
      : '';
  return { title: active.title, body: header + groups + fullMath };
}
export function logbook() {
  return (
    '<div class="st-log-head">' +
    crumbs([['יומן הטיסה', null]]) +
    '<h1>יומן הטיסה שלך</h1><p>השלבים שכבר סיימת והמשימות שמחכות לך בהמשך.</p></div><div class="st-loglist">' +
    Object.entries(tracks)
      .map(([id, t]) => {
        const s = t.summary(load(t.storage)),
          details = [s.label, s.detail, s.resume ? 'יש משימה שמורה' : ''].filter(Boolean);
        return (
          '<article class="st-log-row">' +
          art(t.art) +
          '<div><h2>' +
          t.title +
          '</h2><p>' +
          details.join(' · ') +
          '</p></div>' +
          enter(id, 'למסלול ' + t.title, t.href) +
          '</article>'
        );
      })
      .join('') +
    '</div>'
  );
}
export function gamePath(id) {
  for (const a of areas)
    for (const s of a.subjects)
      for (const t of s.topics) {
        if (t.games.some((g) => g.track === id)) {
          const p = initialArea + a.id;
          return crumbs([
            [a.title, p],
            [s.title, p + '/' + s.id],
            [t.title, p + '/' + s.id + '/' + t.id],
            [t.games.find((g) => g.track === id).title, null],
          ]);
        }
      }
  return '';
}
