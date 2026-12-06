import { lessonInProgress } from './science-engine.js';
import { physicsLevels, physicsLevelFor, sealGoal } from './physics-progression.js';
import { scienceLessons } from './science-lessons.js';
import { scienceVoyages, scienceVoyageVoiceLines } from './science-voyages.js';
import { stationLine } from './station-narration.js';
import { secretSlot } from './secrets-catalog.js';

const escape = text => String(text).replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[ch]);
const pins = {
  physics:[[82,61], [56,68], [28,61], [17,27], [46,18], [76,24]],
  astronomy:[[78,65], [48,29], [19,58]],
};
const voiceLines = new Map(scienceVoyageVoiceLines.map(line => [line.id, line]));
const stationName = (area, n) => area === 'physics' ? n + ' ניסויים' : n + ' תצפיות';

function hasUnfinishedWork(record) {
  return record && (!record.mastered || lessonInProgress(record.lesson) || record.run && !record.run.scored);
}

function resumeInstruments(store, ids, allowed) {
  const available = ids.filter(allowed);
  if (!available.length) return null;
  const last = available.includes(store.last) ? store.last : null;
  if (last && hasUnfinishedWork(store.scenes[last])) return last;
  return available.find(id => !store.scenes[id]?.mastered) || last || available[0];
}

function launchStation(area, id, store) {
  const rec = store.scenes[id] || {};
  const base = '#' + area + '/' + id;
  const lastMode = id === store.last ? store.lastMode : null;
  if (lessonInProgress(rec.lesson)) return {href:base + (lastMode === 'mission' ? '/mission' : ''), label:'להמשך הסיור'};
  if (lastMode === 'free' && rec.free) return {href:base, label:'בחזרה לניסוי'};
  if (rec.run && !rec.run.scored) return {href:base + '/mission', label:'להמשך החקירה'};
  if (rec.run?.scored) return {href:base + '/mission/next', label:'לחקירה נוספת'};
  if (rec.lesson?.phase === 'done') return {href:base + '/mission', label:'למשימת החקר'};
  if (rec.free) return {href:base, label:'בחזרה לניסוי'};
  return {href:base, label:area === 'physics' ? 'יוצאות לניסוי' : 'יוצאות לתצפית'};
}

function stationProgress(rec, available, level) {
  if (!available) return 'ייפתח עם ' + sealGoal(level.seals);
  if (rec?.mastered) return 'חותם חקר הושג';
  if (rec?.clean?.length) return 'פענוח עצמאי אחד בדרך לחותם';
  if (rec?.run && !rec.run.scored) return 'החקירה שלך מחכה כאן';
  if (rec?.guidedDone) return 'החקירה המודרכת הושלמה';
  if (lessonInProgress(rec?.lesson)) return 'הסיור שלך מחכה כאן';
  if (rec?.lesson?.phase === 'done') return 'הסיור הושלם';
  return '';
}

function readIndex(raw, total, fallback) {
  if (!/^[1-9]\d*$/.test(raw)) return fallback;
  const i = Number(raw) - 1;
  return i >= 0 && i < total ? i : fallback;
}

// One illustrated spread holds a legible set of pins even as the curriculum grows.
function atlasSpread(area, selected, total) {
  const slots = pins[area];
  const start = Math.floor(selected / slots.length) * slots.length;
  const end = Math.min(total, start + slots.length);
  return {start, end, slots, previous: start > 0 ? start - slots.length : null, next: end < total ? end : null};
}

export function scienceMapView(area, path, meta, byId, store, access) {
  const physics = area === 'physics';
  const base = '#' + area;
  const allowed = physics ? access.available : () => true;
  const chapters = (physics ? physicsLevels : meta.groups).map((group, i) => ({
    name:group.title || group.name, story:'', ...scienceVoyages[area][i],
    ids:group.ids, threshold:group.seals || 0,
  }));
  const stationNumbers = new Map(chapters.flatMap((chapter, i) =>
    chapter.ids.map((id, j) => [id, (i + 1) + '.' + (j + 1)])));
  const last = store.scenes[store.last];
  const lastChapter = chapters.findIndex(c => c.ids.includes(store.last));
  let recommended = physics ? physicsLevels.indexOf(access.current) :
    chapters.findIndex(c => c.ids.some(id => !store.scenes[id]?.mastered));
  if (recommended < 0) recommended = chapters.length - 1;
  if (lastChapter >= 0 && allowed(store.last) && hasUnfinishedWork(last)) recommended = lastChapter;
  const selected = path[0] === 'map' ? readIndex(path[1], chapters.length, recommended) : recommended;
  const chapter = chapters[selected];
  const chapterRoute = i => base + '/map/' + (i + 1);
  const topicRoute = i => base + '/topics/' + (i + 1);
  const chapterHref = chapterRoute(selected);
  const topic = path[0] === 'topics' ? readIndex(path[1], meta.groups.length, -1) : -1;
  const topics = path[0] === 'topics' && topic < 0;
  const stations = topic >= 0 || (path[0] === 'map' && path[2] === 'stations');
  const totalSeals = physics ? access.seals : [...byId.keys()].filter(id => store.scenes[id]?.mastered === true).length;
  const starred = '<span class="voy-seals" data-seals="' + totalSeals + '"><span aria-hidden="true">✦</span> ' +
    '<bdi dir="ltr">' + totalSeals + ' / ' + byId.size + '</bdi> חותמי חקר</span>';
  const host = physics ? 'ניצה' : 'לירה';
  const atlasArt = './assets/journeys/' + area + '-atlas.webp';
  const art = 'style="--voy-atlas:url(' + atlasArt + ');--voy-fallback:url(./assets/' + meta.art + ')"';
  const cueId = 'voyage-' + area + '-' + (topics ? 'topics' : stations ? 'stations' : selected + 1);
  const cue = voiceLines.get(cueId);

  const footer = '<footer class="voy-tools"><a href="' + base + '/topics">חיפוש לפי נושא</a><a href="' +
    base + '/notebook">יומן התגליות</a></footer>';

  if (topics || stations) {
    const inTopic = topic >= 0;
    const group = inTopic ? meta.groups[topic] : chapter;
    const title = topics ? 'חיפוש לפי נושא' : inTopic ? group.name : chapter.name;
    const back = topics ? base : inTopic ? base + '/topics' : chapterHref;
    const lockedList = physics && !topics && !inTopic && access.seals < chapter.threshold;
    const section = topics ? meta.title : inTopic ? 'נושאי החקר' : 'פרק ' + (selected + 1) + (lockedList ? ' · הצצה לפרק נעול' : '');
    const items = topics
      ? meta.groups.map((g, i) => '<a class="voy-row" data-journey-topic="' + (i + 1) + '" href="' +
        topicRoute(i) + '"><span class="voy-stop-icon" aria-hidden="true">◇</span><span><strong>' + escape(g.name) +
        '</strong><small>' + stationName(area,g.ids.length) + '</small></span><i aria-hidden="true">←</i></a>')
      : group.ids.map(id => {
        const rec = store.scenes[id], canEnter = allowed(id);
        const state = stationProgress(rec, canEnter, physicsLevelFor(id));
        const stop = byId.get(id);
        const row = canEnter ? '<a class="voy-row" href="' + launchStation(area, id, store).href + '"' :
          '<div class="voy-row sc-locked" role="group" aria-disabled="true"';
        return row + ' data-station="' + id + '" data-available="' + canEnter +
          '"><span class="voy-stop-icon' + (!canEnter ? ' is-locked' : '') +
          '"><span class="sc-sr">תחנה </span><bdi dir="ltr">' + stationNumbers.get(id) + '</bdi></span><span><strong>' +
          (!canEnter ? '<span class="sc-sr">נעולה · </span>' : '') +
          escape(stop.title) + '</strong><small>' + escape(scienceLessons[id]?.question || stop.intro || '') +
          '</small></span><span class="voy-state">' + escape(state) + '</span>' +
          (canEnter ? '<i aria-hidden="true">←</i></a>' : '<i aria-hidden="true" class="voy-lock"></i></div>');
      });
    const invitation = lockedList ? '<a href="' + chapterRoute(recommended) + '">חזרה לפרק פתוח</a>' : !topics && !inTopic ? '<middot-invitation data-mid-slot="' + area +
      '" data-mid-context="enter" data-mid-return="' + base + '"></middot-invitation>' : '';
    const artCopy = !topics && !inTopic ? '<div>' + escape(chapter.story) + '</div>' : '';
    const content = '<section class="sc-map voy-index" data-journey-view="' + (topics ? 'topics' : 'stations') + '" ' + art + '>' +
      '<header class="voy-head"><a class="voy-back" data-journey-back href="' + back + '">→ ' +
      (topics ? 'למפת המסע' : inTopic ? 'לנושאים' : 'למפת המסע') + '</a>' + starred + '</header>' +
      '<div class="voy-index-body"><div class="voy-illustration" aria-hidden="true">' + artCopy + '</div>' +
      '<section class="voy-list"><div class="voy-list-heading"><small>' + escape(section) + '</small><h1 tabindex="-1">' +
      escape(title) + '</h1></div><div class="voy-rows">' + items.join('') +
      '</div><nav class="voy-pages" aria-label="עמודי הרשימה" hidden><button type="button" data-sc="map-prev" aria-label="עמוד קודם">→</button>' +
      '<span aria-live="polite"></span><button type="button" data-sc="map-next" aria-label="עמוד הבא">←</button></nav></section></div>' +
      '<footer class="voy-tools">' + invitation +
      '<a href="' + base + '/notebook">יומן התגליות</a></footer></section>';
    return {html:content, voice:lockedList ? stationLine('physics-locked', 'nitza', false) : cue};
  }

  const nextId = resumeInstruments(store, chapter.ids, allowed);
  const completed = chapter.ids.filter(id => store.scenes[id]?.mastered).length;
  const open = !physics || access.seals >= chapter.threshold;
  const spread = atlasSpread(area, selected, chapters.length);
  const trail = chapters.slice(spread.start, spread.end).map((destination, slot) => {
    const i = spread.start + slot;
    const done = destination.ids.every(id => store.scenes[id]?.mastered);
    const unlocked = !physics || access.seals >= destination.threshold;
    const [x,y] = spread.slots[slot];
    const status = !unlocked ? 'נעול · הצצה לפרק' : done ? 'הושלם' : 'פתוח';
    const badge = !unlocked ? '<i class="voy-lock"></i> ' : done ? '✦ ' : '';
    return '<a class="voy-pin" data-chapter="' + (i + 1) + '" data-open="' + unlocked + '" data-complete="' + done +
      '" href="' + chapterRoute(i) + '" style="left:' + x + '%;top:' + y + '%" ' +
      (selected === i ? 'aria-current="step" ' : '') + 'aria-label="פרק ' + (i + 1) + ' · ' +
      escape(destination.name) + ' · ' + status + '"><b aria-hidden="true">' + (i + 1) +
      '</b><small aria-hidden="true">' + badge + escape(destination.name) + '</small></a>';
  }).join('');
  const spreadNav = spread.start > 0 || spread.next !== null ? '<div class="voy-spread-nav">' +
    (spread.previous !== null ? '<a rel="prev" href="' + chapterRoute(spread.previous) + '" aria-label="לפרקים הקודמים">→</a>' : '') +
    '<span>פרקים <bdi dir="ltr">' + (spread.start + 1) + '–' + spread.end + '</bdi></span>' +
    (spread.next !== null ? '<a rel="next" href="' + chapterRoute(spread.next) + '" aria-label="לפרקים הבאים">←</a>' : '') + '</div>' : '';
  let dispatch;
  if (open && nextId) {
    const launch = launchStation(area, nextId, store);
    const progress = stationProgress(store.scenes[nextId],true,physicsLevelFor(nextId)) ||
      (completed ? completed + ' מתוך ' + chapter.ids.length + ' חותמים בפרק' : '');
    dispatch = '<small>תחנה <bdi dir="ltr">' + stationNumbers.get(nextId) + '</bdi></small><strong>' + escape(byId.get(nextId).title) +
      '</strong>' + (progress ? '<span class="voy-progress">' + escape(progress) + '</span>' : '') +
      '<a class="voy-launch" data-journey-launch data-station-id="' + nextId + '" href="' + launch.href +
      '"><span class="voy-play-icon" aria-hidden="true"></span>' + launch.label + '</a>';
  } else {
    dispatch = '<small><i aria-hidden="true" class="voy-lock"></i> הצצה לפרק נעול</small><strong>עוד ' +
      sealGoal(chapter.threshold - access.seals) + ' לפתיחה</strong><span class="voy-progress">חותם מרוויחים כשאת מנבאת נכון פעמיים בעצמך, במשימות שונות באותו ניסוי.</span>' +
      '<a class="voy-launch voy-return" data-journey-unlock href="' + chapterRoute(recommended) + '">לפרק פתוח · ' +
      escape(chapters[recommended].name) + '</a>';
  }
  const html='<section class="sc-map voy-map" data-journey-view="atlas" ' + art + '>' +
    '<header class="voy-head"><h1 tabindex="-1">' + escape(meta.title) + '</h1>' + starred + '</header>' +
    '<div class="voy-spread"><section class="sc-map-hero voy-brief"><div class="voy-chapter-copy"><div class="voy-caption">פרק ' +
    (selected+1) + ' מתוך ' + chapters.length + '</div><h2>' + escape(chapter.name) + '</h2><p>' +
    escape(chapter.story) + '</p></div><div class="voy-dispatch">' + dispatch +
    '<a class="voy-manifest" data-journey-stations href="' + chapterHref + '/stations">' +
    (open ? 'כל התחנות בפרק' : 'הצצה לתחנות') + ' (' + chapter.ids.length + ') ←</a></div></section>' +
    '<nav class="voy-terrain" aria-label="פרקי המסע"><canvas class="voy-path" data-path="' + area + '" aria-hidden="true"></canvas>' +
    trail + spreadNav + secretSlot(physics ? 'two-suns' : 'queens-crown') + '<div class="voy-guide sc-crew" aria-label="' + host + '"></div></nav></div>' +
    footer + '</section>';
  return {html, voice: open ? cue : stationLine('physics-locked', 'nitza', false)};
}

export function paintScienceMap(root, requestedPage, pageDelta = 0) {
  const line = root.querySelector('.voy-path');
  if (line) {
    const {width,height} = line.getBoundingClientRect();
    if (!width || !height) return 0;
    const scale = Math.min(2,devicePixelRatio || 1);
    line.width = Math.round(width*scale);
    line.height = Math.round(height*scale);
    const ctx = line.getContext('2d');
    if (!ctx) return 0;
    ctx.scale(scale,scale);
    const points=Array.from(root.querySelectorAll('.voy-pin'), pin => [
      width * parseFloat(pin.style.left) / 100, height * parseFloat(pin.style.top) / 100,
    ]);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i=1;i<points.length;i++) {
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      ctx.bezierCurveTo(ax+(bx-ax)*.52,ay,bx-(bx-ax)*.52,by,bx,by);
    }
    ctx.strokeStyle='#142932b8';ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle='#fff0be';ctx.lineWidth=2.2;ctx.setLineDash([3,7]);ctx.stroke();
    return 0;
  }
  const list = root.querySelector('.voy-rows');
  const pager = root.querySelector('.voy-pages');
  if (!list || !pager || !list.clientHeight) return 0;
  const rows = Array.from(list.children);
  if (!rows.length) return 0;

  const hasPages = list.hasAttribute('data-page-count');
  const anchor = hasPages && rows.find(row => !row.hidden);
  if (!pageDelta || !hasPages) {
    // Measure with the actual footer and font. The optional invitation can
    // resize the list even while the outer viewport remains unchanged.
    pager.hidden = true;
    rows.forEach(row => { row.hidden = false; });
    const needsPager = list.scrollHeight > list.clientHeight + 1;
    pager.hidden = !needsPager;
    const available = list.clientHeight;
    const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
    let used = 0;
    let page = 0;
    for (const row of rows) {
      const height = row.getBoundingClientRect().height;
      if (needsPager && used && used + gap + height > available + 0.5) {
        page++;
        used = 0;
      }
      row.dataset.page = String(page);
      used += (used ? gap : 0) + height;
    }
    list.dataset.pageCount = String(page + 1);
    if (anchor) requestedPage = Number(anchor.dataset.page);
  }
  // Turning the page consumes exactly the rows listed on the previous page.
  // Rotation or a changed footer can repaginate around the current first row.
  const count = Number(list.dataset.pageCount);
  const page = Math.min(Math.max(0, requestedPage + pageDelta), count - 1);
  for (const row of rows) row.hidden = Number(row.dataset.page) !== page;
  pager.hidden = count === 1;
  pager.querySelector('span').textContent = (page + 1) + ' / ' + count;
  pager.firstElementChild.disabled = page === 0;
  pager.lastElementChild.disabled = page === count - 1;
  return page;
}
