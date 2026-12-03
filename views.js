import { areas, tracks, gamesIn, gameHref, catalogDestination } from './catalog.js';
import { load } from './storage.js';
import { icon } from './icons.js';

export const lastKey = 'astromatika.station.v1';
const art = (name) => './assets/' + name;
const arrow = '<span class="st-enter" aria-hidden="true">' + icon('left') + '</span>';
const countGames = (n) => (n === 1 ? 'משחק אחד' : n + ' משחקים');

function card({ title, cover, description, label, href, track, tint, pale, progress, subject, host }) {
  const meter = Number.isFinite(progress)
    ? '<progress value="' + progress + '" max="100" aria-label="התקדמות"></progress>'
    : '';
  return (
    '<a class="st-card" style="--tint:' +
    tint +
    ';--pale:' +
    pale +
    '" href="' +
    href +
    '"' +
    (track ? ' data-track="' + track + '"' : '') +
    '>' +
    '<div class="st-art"><img src="' +
    art(cover) +
    '" alt="">' +
    (host ? '<img class="st-cast-portrait" src="' + AstroCrew.portrait(host) + '" alt="">' : '') +
    (subject ? '<span class="st-subject-name">' + subject + '</span>' : '') +
    '</div><div class="st-card-copy"><h3>' +
    title +
    '</h3>' +
    (description ? '<p>' + description + '</p>' : '') +
    '<div class="st-card-footer"><span>' +
    meter +
    label +
    '</span>' +
    arrow +
    '</div></div></a>'
  );
}

function deck(title, cards, filter = '') {
  return (
    '<section class="st-map" aria-labelledby="deck-title"><header class="st-heading">' +
    '<h2 id="deck-title">' +
    icon('orbit') +
    title +
    '</h2>' + filter + '<div class="st-pager" hidden>' +
    '<button type="button" data-turn="-1" aria-label="העמוד הקודם">' +
    icon('right') +
    '</button>' +
    '<span aria-live="polite" dir="ltr"></span><button type="button" data-turn="1" aria-label="העמוד הבא">' +
    icon('left') +
    '</button></div></header>' +
    '<div class="st-grid">' +
    cards.join('') +
    '</div></section>'
  );
}

function scene({ title, description, cover = 'bridge.webp', action = '', original = false, host }) {
  return (
    '<header class="st-hero' +
    (original ? ' st-original' : host ? ' st-hosted' : '') +
    '" style="--scene:url(' +
    art(cover) +
    ')">' +
    '<div class="st-hero-copy"><h1>' +
    title +
    '</h1>' +
    (description ? '<p>' + description + '</p>' : '') +
    action +
    '</div>' +
    (host ? '<div class="st-hero-crew" data-area-host="' + host + '"></div>' : '') +
    '</header>'
  );
}
const launch = (href, label, id) =>
  '<a class="st-jump" href="' +
  href +
  '"' +
  (id ? ' data-track="' + id + '"' : '') +
  '>' +
  icon('launch') +
  label +
  '</a>';
export function home() {
  const lastId = load(lastKey).track;
  const last = Object.hasOwn(tracks, lastId) && tracks[lastId];
  const action = last
    ? launch(last.resumeHref?.(load(last.storage)) || last.href,
        (last.summary(load(last.storage)).resume ? 'המשיכי · ' : 'חזרה אל ') + last.title, lastId)
    : launch('./math.html?mode=daily', 'לאתגר היומי', 'math');
  const cards = areas.map((a) => {
    const n = gamesIn(a).length + Number(a.id === 'thinking');
    const href = catalogDestination(a) || '#area/' + a.id;
    return card({
      title: a.title,
      cover: a.art,
      host: a.id,
      description: a.description,
      label: a.featureCount || (n ? countGames(n) : 'משחקים בהמשך'),
      href,
      track: href === tracks.math.href ? 'math' : null,
      tint: a.tint,
      pale: a.pale,
    });
  });
  return (
    '<div class="st-overview">' +
    scene({
      title: 'לאן טסות <em>היום?</em>',
      action: '<div class="st-launch-actions">' + action + launch('#games', 'לכל המשחקים') + '</div>',
      original: true,
    }) +
    deck('מפת האקדמיה', cards) +
    '</div>'
  );
}
export function gamePath(id) {
  if (tracks[id]?.style === 'science') return '';
  if (tracks[id]?.style === 'research') {
    const area = areas.find(a => a.id === tracks[id].area);
    const subject = area.subjects.find(s => s.topics.some(t => t.games.some(g => g.track === id)));
    const subjectPage = subject && area.subjects.length > 1 && subject.topics.length > 1;
    const href = '#area/' + area.id + (subjectPage ? '/' + subject.id : '');
    return '<nav class="st-crumbs" aria-label="נתיב באקדמיה"><a href="' + href + '">' +
      icon('right') + (subjectPage ? subject.title : area.title) + '</a><span aria-hidden="true">/</span><b>' +
      tracks[id].title + '</b></nav>';
  }
  for (const area of areas)
    for (const subject of area.subjects)
      for (const topic of subject.topics) {
        const game = topic.games.find((g) => g.track === id);
        if (game)
          return (
            '<nav class="st-crumbs" aria-label="נתיב באקדמיה"><a href="#area/' +
            area.id +
            '">' +
            icon('right') +
            area.title +
            '</a><span aria-hidden="true">/</span><b>' +
            game.title +
            '</b></nav>'
          );
      }
  return '';
}
function gameEntry(game, area, topic, subject) {
  const t = tracks[game.track],
    summary = t.summary(load(t.storage));
  return card({
    title: topic.games.length === 1 ? topic.title : game.title,
    cover: game.art,
    description: game.description,
    subject: subject?.title === topic.title ? '' : subject?.title,
    label: summary.label,
    href: gameHref(game),
    track: game.track,
    tint: area.tint,
    pale: area.pale,
    progress: (summary.done / t.total) * 100,
  });
}
export function areaView({ area, subject, topic, node }) {
  const path = '#area/' + area.id;
  const parentHref = topic ? path + '/' + subject.id : subject ? path : '#home';
  const backLabel = topic ? subject.title : subject ? area.title : 'מפת האקדמיה';
  const back = '<a class="st-return" href="' + parentHref + '">' + icon('right') + backLabel + '</a>';
  if (!area.subjects.length)
    return (
      '<div class="st-coming">' +
      scene({
        title: area.title,
        cover: area.art,
        description: 'משחקים בהמשך',
        host: area.id,
        action: launch('#home', 'בחזרה למפת האקדמיה'),
      }) +
      '</div>'
    );
  const cards = [];
  for (const s of subject ? [subject] : area.subjects) {
    if (!subject && area.subjects.length > 1 && s.topics.length > 1) {
      cards.push(
        card({
          title: s.title,
          description: s.description || 'בחרי נושא לתרגול.',
          cover: s.art || s.topics[0].games[0]?.art || area.art,
          label: s.topics.length + ' נושאים',
          href: path + '/' + s.id,
          tint: area.tint,
          pale: area.pale,
        }),
      );
      continue;
    }
    for (const t of topic ? [topic] : s.topics) {
      if (
        t.games.length === 1 ||
        topic ||
        (s.topics.length === 1 && (subject || area.subjects.length === 1))
      )
        cards.push(...t.games.map((g) => gameEntry(g, area, t, s)));
      else
        cards.push(
          card({
            title: t.title,
            subject: s.title,
            description: t.description,
            cover: t.games[0]?.art || area.art,
            label: countGames(t.games.length),
            href: catalogDestination(t) || path + '/' + s.id + '/' + t.id,
            tint: area.tint,
            pale: area.pale,
          }),
        );
    }
  }
  return (
    '<div class="st-overview st-area-view">' +
    scene({
      title: node.title,
      host: area.id,
      description: node.description,
      cover: area.art,
      action:
        subject || topic
          ? back
          : area.id === 'thinking'
            ? launch('#expedition', 'מסע משולב · 20 חידות', 'expedition')
            : '',
    }) +
    deck(area.id === 'thinking' && !subject ? 'בחירת מקצוע' : 'בחירת משחק', cards) +
    '</div>'
  );
}
// A direct route for a child who remembers the game, but not which branch contains it.
export function library(areaId) {
  const selected = areas.find(a => a.id === areaId);
  const filter = '<label class="st-filter">אזור לימוד <select data-library-area>' +
    '<option value="">כל האזורים</option>' + areas.map(a =>
      '<option value="' + a.id + '"' + (a === selected ? ' selected' : '') + '>' + a.title + '</option>'
    ).join('') + '</select></label>';
  const cards = [];
  for (const area of selected ? [selected] : areas) {
    for (const game of gamesIn(area)) {
      const track = tracks[game.track];
      const saved = load(track.storage);
      const summary = track.summary(saved);
      const label = Number.isInteger(game.world)
        ? Object.keys(saved.completed || {}).filter(k => k.startsWith(game.world + '-') &&
            /^[0-3]-[0-2](?:-field)?$/.test(k) && saved.completed[k] === true).length + ' מתוך 6 משימות'
        : summary.label;
      cards.push(card({ title: game.title, cover: game.art, description: game.description,
        subject: area.title, label, href: gameHref(game), track: game.track, tint: area.tint, pale: area.pale }));
    }
    if (area.id === 'thinking') {
      const t = tracks.expedition;
      cards.push(card({ title: t.title, cover: t.art, subject: area.title, description: 'מסע של 20 חידות מילים ומספרים.',
        label: t.summary(load(t.storage)).label, track: 'expedition', href: t.href, tint: area.tint, pale: area.pale }));
    }
  }
  return '<div class="st-library">' + deck('כל המשחקים', cards, filter) + '</div>';
}
export function logbook() {
  const lastId = load(lastKey).track;
  const entries = Object.entries(tracks).map(([id, t]) => {
    const saved = load(t.storage);
    return { id, t, saved, s: t.summary(saved) };
  });
  // Keep every active flight visible in the journal, with the most recent one first.
  const priority = ({ id, s }) => s.resume ? (id === lastId ? 3 : 2) : (s.done || s.started || id === lastId) ? 1 : 0;
  entries.sort((a, b) => priority(b) - priority(a));
  const cards = entries.map(({ id, t, saved, s }) => {
    const area = areas.find(a => a.id === (t.area || (id === 'math' ? 'thinking' : 'skills')));
    return card({
      title: t.title,
      cover: t.art,
      description: s.journal || (s.resume ? 'יש לך משימה שמורה' : s.detail || ''),
      label: s.label,
      href: t.resumeHref?.(saved) || t.href,
      track: id,
      subject: area.title,
      tint: area.tint,
      pale: area.pale,
      progress: (s.done / t.total) * 100,
    });
  });
  return (
    '<div class="st-overview">' +
    scene({
      title: 'יומן <em>הטיסה שלך</em>',
      original: true,
    }) +
    deck('ההתקדמות שלי', cards) +
    '</div>'
  );
}

// Page the actual card collection according to the room remaining beneath the scene.
export function fitDeck(main) {
  const grid = main.querySelector('.st-grid');
  if (!grid) return;
  const items = Array.from(grid.children),
    pager = main.querySelector('.st-pager');
  let start = 0,
    capacity = 1;
  function update() {
    const width = grid.clientWidth,
      height = grid.clientHeight;
    if (!width || !height) return;
    const gap = parseFloat(getComputedStyle(grid).gap) || 0;
    const fullAcademy = width >= 1040 && grid.querySelector('.st-cast-portrait');
    const minWidth = fullAcademy ? 160 : width < 640 ? 138 : 205;
    const cols = Math.max(
      1,
      Math.min(fullAcademy ? 6 : 4, items.length, Math.floor((width + gap) / (minWidth + gap))),
    );
    const rows = Math.max(
      1,
      Math.min(
        Math.ceil(items.length / cols),
        Math.floor((height + gap) / ((width < 640 ? 140 : 165) + gap)),
      ),
    );
    capacity = cols * rows;
    const focused = items.indexOf(document.activeElement);
    const first = focused >= 0 ? focused : start;
    start = Math.floor(Math.min(first, items.length - 1) / capacity) * capacity;
    grid.style.setProperty('--cols', cols);
    grid.style.setProperty('--rows', rows);
    items.forEach((item, i) => {
      item.hidden = i < start || i >= start + capacity;
    });
    pager.hidden = items.length <= capacity;
    pager.querySelector('span').textContent =
      Math.floor(start / capacity) + 1 + ' / ' + Math.ceil(items.length / capacity);
    // Keep focus on the paging control at both ends of the collection.
    pager.querySelector('[data-turn="-1"]').setAttribute('aria-disabled', String(start === 0));
    pager
      .querySelector('[data-turn="1"]')
      .setAttribute('aria-disabled', String(start + capacity >= items.length));
  }
  pager.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    start += Number(b.dataset.turn) * capacity;
    update();
  });
  const observer = new ResizeObserver(update);
  observer.observe(grid);
  update();
  return () => observer.disconnect();
}
