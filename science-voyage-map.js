import { lessonInProgress, scenario } from './science-engine.js';
import { physicsLevels, physicsLevelFor, sealGoal } from './physics-progression.js';
import { scienceLessons } from './science-lessons.js';
import { scienceVoyages, scienceVoyageVoiceLines } from './science-voyages.js';
import { voyagePrompts, stationMapCue } from './science-voyage-prompts.js';
import { icon } from './icons.js';
import { stationLine } from './station-narration.js';
import { paintTrail, trailLink, trailView, trailVoices } from './science-trail.js';
import { secretSlot } from './secrets-catalog.js';
import { setDrawingScale } from './space-art.js';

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

export function launchStation(area, id, store) {
  const rec = store.scenes[id] || {};
  const base = '#' + area + '/' + id;
  const lastMode = id === store.last ? store.lastMode : null;
  if (lastMode === 'target' && rec.target) return {href:base + '/target', label:'להמשך הקליעה'};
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

  const journal = '<a href="' + base + '/notebook">' + icon('book') + 'יומן התגליות</a>';
  if (path[0] === 'map' && path[1] === 'trail') {
    const home = resumeInstruments(store, chapters[recommended].ids, allowed) ||
      resumeInstruments(store, [...stationNumbers.keys()], allowed);
    const focus = stationNumbers.has(path[2]) ? path[2] : home;
    const stops = chapters.flatMap((chapter, i) => chapter.ids.map(id => {
      const record = store.scenes[id];
      const target = allowed(id) ? launchStation(area,id,store) : null;
      const state = target ? stationProgress(record,true) : 'עוד ' + sealGoal(chapter.threshold - totalSeals) + ' לפתיחה';
      return {id, title:byId.get(id).title, chapter:i, target, state, earned:!!record?.mastered};
    }));
    return {
      html:trailView({area,chapters,stops,home,selected:focus,starred,escape}),
      voice:trailVoices[area],
    };
  }

  if (topics || stations) {
    const inTopic = topic >= 0;
    const group = inTopic ? meta.groups[topic] : chapter;
    const title = topics ? 'חיפוש לפי נושא' : inTopic ? group.name : chapter.name;
    const back = topics ? base : inTopic ? base + '/topics' : chapterHref;
    const lockedList = physics && !topics && !inTopic && access.seals < chapter.threshold;
    const section = topics ? meta.title : inTopic ? 'נושאי החקר' : 'פרק ' + (selected + 1) + (lockedList ? ' · הצצה לפרק נעול' : '');
    const items = topics
      ? meta.groups.map((g, i) => {
        const earned = g.ids.filter(id => store.scenes[id]?.mastered).length;
        return '<a class="voy-row" data-journey-topic="' + (i + 1) + '" href="' +
          topicRoute(i) + '"><span class="voy-stop-icon" aria-hidden="true">◇</span><span><strong>' + escape(g.name) +
          '</strong><small>' + stationName(area,g.ids.length) + '</small></span>' +
          (earned ? '<span class="voy-state is-earned">' + (earned === 1 ? 'חותם אחד' : earned + ' חותמים') + '</span>' : '<span></span>') +
          '<i aria-hidden="true">←</i></a>';
      })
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
          '</small></span><span class="voy-state' + (canEnter && rec?.mastered ? ' is-earned' : '') + '">' + escape(state) + '</span>' +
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
      journal + '</footer></section>';
    return {html:content, voice:lockedList ? stationLine('physics-locked', 'nitza', false) : cue};
  }

  const open = !physics || access.seals >= chapter.threshold;
  const requested = path[0] === 'map' && chapter.ids.includes(path[2]) && allowed(path[2]) ? path[2] : null;
  const nextId = requested || resumeInstruments(store, chapter.ids, allowed);
  const choice = path[0] === 'map' && path[1] ? nextId || chapter.ids[0] : null;
  const footer = '<footer class="voy-tools voy-places">' + trailLink(base, stationNumbers.size, choice) +
    '<a href="' + base + '/topics" aria-label="חיפוש לפי נושא">' + icon('orbit') +
    '<span class="voy-wide">חיפוש לפי נושא</span><span class="voy-small">נושאים</span></a>' + journal + '</footer>';
  const nextChapter = physics && access.next ? physicsLevels.indexOf(access.next) : -1;
  const spread = atlasSpread(area, selected, chapters.length);
  const trail = chapters.slice(spread.start, spread.end).map((destination, slot) => {
    const i = spread.start + slot;
    const seals = destination.ids.filter(id => store.scenes[id]?.mastered).length;
    const done = seals === destination.ids.length;
    const unlocked = !physics || access.seals >= destination.threshold;
    const [x,y] = spread.slots[slot];
    const status = !unlocked ? 'נעול · הצצה לפרק · נדרשים ' + sealGoal(destination.threshold) :
      done ? 'הושלם' : 'פתוח · ' + seals + ' מתוך ' + destination.ids.length + ' חותמים';
    const badge = !unlocked ? '<i class="voy-lock"></i> ' : done ? '✦ ' : '';
    return '<a class="voy-pin" data-chapter="' + (i + 1) + '" data-open="' + unlocked + '" data-complete="' + done +
      '" data-recommended="' + (i === recommended) + '" href="' + chapterRoute(i) + '" style="left:' + x +
      '%;top:' + y + '%;--earned:' + (seals / destination.ids.length) * 100 + '%" ' +
      (selected === i ? 'aria-current="step" ' : '') + 'aria-label="פרק ' + (i + 1) + ' · ' +
      escape(destination.name) + ' · ' + status + '"><b aria-hidden="true">' + (i + 1) +
      '</b><small aria-hidden="true">' + badge + escape(destination.name) + '</small></a>';
  }).join('');
  const spreadNav = spread.start > 0 || spread.next !== null ? '<div class="voy-spread-nav">' +
    (spread.previous !== null ? '<a rel="prev" href="' + chapterRoute(spread.previous) + '" aria-label="לפרקים הקודמים">→</a>' : '') +
    '<span>פרקים <bdi dir="ltr">' + (spread.start + 1) + '–' + spread.end + '</bdi></span>' +
    (spread.next !== null ? '<a rel="next" href="' + chapterRoute(spread.next) + '" aria-label="לפרקים הבאים">←</a>' : '') + '</div>' : '';
  let dispatch, preview = '', voice = cue;
  if (open && nextId) {
    const scene = byId.get(nextId);
    const launch = launchStation(area, nextId, store);
    const rec = store.scenes[nextId];
    const index = chapter.ids.indexOf(nextId);
    const stations = chapter.ids.length;
    const change = (delta, label) => {
      const id = chapter.ids[(index + delta + stations) % stations];
      const name = label + ' · ' + byId.get(id).title;
      return '<a href="' + chapterHref + '/' + id + '" aria-label="' + escape(name) +
        '" data-voy-shift="' + delta + '">' + icon(delta < 0 ? 'right' : 'left') + '</a>';
    };
    const marker = (physics ? 'ניסוי ' : 'תצפית ') + (index + 1) + ' מתוך ' + stations;
    const navigator = '<nav class="voy-slider" aria-label="בחירת תחנה בפרק">' +
      (stations > 1 ? change(-1,'לתחנה הקודמת') : '') + '<span>' + marker + '</span>' +
      (stations > 1 ? change(1,'לתחנה הבאה') : '') + '</nav>';
    const prompt = voyagePrompts[nextId] || scienceLessons[nextId]?.question || scene.intro;
    const quickPrompt = scienceLessons[nextId]?.question || scene.intro;
    const state = rec?.mastered ? 'החותם שלך' : rec?.clean?.length ? 'עוד תחזית עצמאית אחת לחותם' :
      stationProgress(rec, true, physicsLevelFor(nextId));
    preview = '<div class="voy-sample"><canvas data-preview-id="' + nextId + '" aria-hidden="true"></canvas></div>';
    const resumingGame = launch.href.endsWith('/target');
    const alternative = resumingGame ? (rec.target.fromMission ? '/mission' : '') : '/target';
    const alternateLabel = resumingGame ? (physics ? 'לניסוי' : 'לתצפית') : 'קליעה למטרה';
    const sideQuest = '<a class="voy-target" href="#' + area + '/' + nextId + alternative + '" aria-label="' +
      alternateLabel + ' · ' + escape(scene.title) + '"><span aria-hidden="true">' +
      (resumingGame ? '↪' : '◎') + '</span>' + alternateLabel + '</a>';
    dispatch = navigator + '<strong><span>' + escape(scene.title) + '</span>' + sideQuest + '</strong>' +
      '<p class="voy-hook">' + escape(prompt) + '</p><p class="voy-short-hook">' + escape(quickPrompt) + '</p>' +
      (state ? '<span class="voy-progress">' + escape(state) + '</span>' : '') +
      '<a class="voy-launch" data-journey-launch data-station-id="' + nextId + '" href="' + launch.href +
      '" data-station-name="' + escape(scene.title) + '"><span class="voy-play-icon" aria-hidden="true"></span>' +
      launch.label + '</a>';
    if (nextId !== chapter.firstStation) voice = stationMapCue(area, scene) || cue;
  } else {
    voice = stationLine('physics-locked', 'nitza', false);
    dispatch = '<small><i aria-hidden="true" class="voy-lock"></i> הצצה לפרק נעול</small><strong>עוד ' +
      sealGoal(chapter.threshold - access.seals) + ' לפתיחה</strong>' +
      '<p class="voy-lock-help">כדי לקבל חותם, נבאי נכון שתי תוצאות שונות באותו ניסוי בלי רמז.</p>' +
      '<a class="voy-launch voy-return" data-journey-unlock href="' + chapterRoute(recommended) + '">לפרק פתוח · ' +
      escape(chapters[recommended].name) + '</a>';
  }
  const goal = nextChapter !== -1 ? '<div class="voy-next"><span aria-hidden="true">✦</span> עוד ' +
    sealGoal(access.next.seals - totalSeals) + ' לפתיחת פרק ' + (nextChapter + 1) + '</div>' : '';
  const html='<section class="sc-map voy-map" data-journey-view="atlas" ' + art + '>' +
    '<header class="voy-head"><h1 tabindex="-1">' + escape(meta.title) + '</h1>' + starred + '</header>' +
    '<div class="voy-spread"><section class="sc-map-hero voy-brief" data-gated="' + !open + '">' +
    '<div class="voy-chapter-copy"><div class="voy-caption">פרק ' + (selected+1) + ' מתוך ' +
    chapters.length + '</div><h2>' + escape(chapter.name) + '</h2>' +
    (!open && chapter.story ? '<p>' + escape(chapter.story) + '</p>' : '') + '</div>' + preview +
    '<div class="voy-dispatch">' + dispatch +
    '<a class="voy-manifest" data-journey-stations href="' + chapterHref + '/stations">' +
    (open ? 'כל התחנות' : 'הצצה לתחנות') + ' (' + chapter.ids.length + ') ' + icon('left') + '</a></div></section>' +
    '<nav class="voy-terrain" aria-label="פרקי המסע"><div class="voy-route"><canvas class="voy-path" data-path="' + area + '" aria-hidden="true"></canvas>' +
    trail + '</div>' + goal + spreadNav + secretSlot(physics ? 'two-suns' : 'queens-crown') + '<div class="voy-guide sc-crew" aria-label="' + host + '"></div></nav></div>' +
    footer + '</section>';
  return {html, voice};
}

// Draw the station's first demonstration without starting a run, playing sound
// or modifying its saved parameters. A new preview plays only once.
export function paintStationPreview(canvas, scene, animate = false, params, still = .56) {
  if (!canvas || !scene || !canvas.clientWidth || !canvas.clientHeight) return;
  const ctx = canvas.getContext('2d');
  if (!ctx || canvas.dataset.previewed === scene.id) return;
  canvas.dataset.previewed = scene.id;
  canvas.width = 800;
  canvas.height = 400;
  params ??= scenario(scene, {index:0}).a;
  setDrawingScale(ctx, Math.min(canvas.clientWidth / 800, canvas.clientHeight / 400));
  const draw = fraction => {
    ctx.save();
    ctx.clearRect(0, 0, 800, 400);
    scene.draw(ctx, params, scene.duration * fraction);
    ctx.restore();
  };
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw(still);
    return;
  }
  const start = performance.now();
  let lastFrame = -Infinity;
  function tick(now) {
    if (!canvas.isConnected || canvas.dataset.previewed !== scene.id) return;
    const elapsed = now - start;
    if (elapsed > 2600 || document.hidden) return draw(still);
    if (now - lastFrame > 40) {
      draw(still * elapsed / 2600);
      lastFrame = now;
    }
    requestAnimationFrame(tick);
  }
  tick(start);
}

export function paintScienceMap(root, requestedPage, pageDelta = 0, byId) {
  const trail = root.querySelector('.tr-map');
  if (trail) {
    paintTrail(trail, byId);
    return 0;
  }
  const line = root.querySelector('.voy-path');
  if (line) {
    const preview = root.querySelector('[data-preview-id]');
    if (preview) paintStationPreview(preview, byId?.get(preview.dataset.previewId), true);
    const {width,height} = line.getBoundingClientRect();
    if (!width || !height) return 0;
    const scale = Math.min(2,devicePixelRatio || 1);
    line.width = Math.round(width*scale);
    line.height = Math.round(height*scale);
    const ctx = line.getContext('2d');
    if (!ctx) return 0;
    ctx.scale(scale,scale);
    const pins = [...root.querySelectorAll('.voy-pin')];
    const points = pins.map(pin => [
      width * parseFloat(pin.style.left) / 100, height * parseFloat(pin.style.top) / 100,
    ]);
    ctx.lineCap = 'round';
    for (let i = 1; i < points.length; i++) {
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      const open = pins[i].dataset.open === 'true';
      ctx.beginPath();
      ctx.moveTo(ax,ay);
      ctx.bezierCurveTo(ax+(bx-ax)*.52,ay,bx-(bx-ax)*.52,by,bx,by);
      ctx.setLineDash([]);
      ctx.strokeStyle = '#142932b8';
      ctx.lineWidth = open ? 8 : 5;
      ctx.stroke();
      if (!open) ctx.setLineDash([2,7]);
      ctx.strokeStyle = open ? '#ffe390' : '#fff0be';
      ctx.lineWidth = open ? 4.5 : 2;
      ctx.stroke();
    }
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
    const {rowGap, gridTemplateColumns} = getComputedStyle(list);
    const gap = parseFloat(rowGap) || 0;
    // A phone on its side shows two stations in every row of the list.
    const columns = gridTemplateColumns === 'none' ? 1 : gridTemplateColumns.split(' ').length;
    let used = 0;
    let page = 0;
    for (let i = 0; i < rows.length; i += columns) {
      const line = rows.slice(i, i + columns);
      const height = Math.max(...line.map(row => row.getBoundingClientRect().height));
      if (needsPager && used && used + gap + height > available + 0.5) {
        page++;
        used = 0;
      }
      for (const row of line) row.dataset.page = String(page);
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
