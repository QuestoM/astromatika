import { areaJourney, mountAreaJourney } from './journey-areas.js';
import { flightLibrary, flightColumns, mountFlightPreview } from './flight-library.js';
import { directory, parentOf, searchEntries, playModes, browseHref } from './game-directory.js';
import { academyStars } from './academy-stars.js';
import { starJournalLabel, starsView } from './stars-view.js';
import { collections, passportProgress, passportRoute } from './passport.js';
import { areas, tracks, gamesIn, gameHref } from './catalog.js';
import { load } from './storage.js';
import { icon } from './icons.js';
import { secrets, secretSlot } from './secrets-catalog.js';
import { loadFound } from './secret-progress.js';
import { mountHome, lastKey } from './game-map.js';
export { home, lastKey } from './game-map.js';

const art = (name) => './assets/' + name;
const arrow = '<span class="st-enter" aria-hidden="true">' + icon('left') + '</span>';

function card({ title, cover, focalPoint, description, label, href, track, tint, pale, progress, subject, host, replay, mark }) {
  const meter = Number.isFinite(progress)
    ? '<progress value="' + progress + '" max="100" aria-label="התקדמות"></progress>'
    : '';
  return (
    (replay ? '<button type="button" data-secret-replay="' + replay + '" aria-haspopup="dialog"' : '<a href="' + href + '"') +
    ' class="st-card" style="--tint:' +
    tint +
    ';--pale:' +
    pale +
    '"' +
    (track ? ' data-track="' + track + '"' : '') +
    '>' +
    '<div class="st-art"><img src="' +
    art(cover) + '"' + (focalPoint ? ' style="object-position:' + focalPoint + '"' : '') + ' alt="">' +
    (host ? '<img class="st-cast-portrait" data-crew-area="' + host + '" src="' + AstroCrew.portrait(host) + '" alt="">' : '') +
    (subject ? '<span class="st-subject-name">' + subject + '</span>' : '') +
    (mark ? '<span class="pp-mark" aria-hidden="true">' + mark + '</span>' : '') +
    '</div><div class="st-card-copy"><h3>' +
    title +
    '</h3>' +
    (description ? '<p>' + description + '</p>' : '') +
    '<div class="st-card-footer"><span>' +
    meter +
    label +
    '</span>' +
    arrow +
    '</div></div>' + (replay ? '</button>' : '</a>')
  );
}

export function deck(title, cards, filter = '', after = '') {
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
    '</div>' + after + '</section>'
  );
}

const mapClues = { thinking: 'folded-fox', skills: 'echo-dial', classroom: 'moon-stone', english: 'fire-fly' };

function scene({ title, description, cover = 'bridge.webp', action = '', original = false, host, clue, corner = '' }) {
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
    corner + secretSlot(clue) +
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
export function gamePath(id) {
  if (tracks[id]?.style === 'science' || ['knowledge','five','mind','body','rover','market'].includes(id)) return '';
  const group = parentOf(id);
  if (!group) return '';
  return '<nav class="st-crumbs" aria-label="נתיב באקדמיה"><a href="#home/' + group.id + '/' + id + '">' +
    icon('right') + group.title + '</a><span aria-hidden="true">/</span><b>' + tracks[id].title + '</b></nav>';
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
  return areaJourney({area, subject, node, back, lastId:load(lastKey).track,
    clue:!subject && !topic && mapClues[area.id]});
}
// A direct route for a child who remembers the game, but not which branch contains it.
export function library(areaId, requestedMode) {
  const groups = directory(load).map(group=>({...group, games:searchEntries(group,load)}));
  const selected=groups.find(group=>group.id===areaId);
  const areaKey=selected?.id || '';
  const all = selected ? selected.games : groups.flatMap(group=>group.games);
  const available=playModes.filter(item=>all.some(game=>game.mode===item.id));
  const current=available.find(item=>item.id===requestedMode)?.id || '';
  const filters = [{id:'',title:'כל התחומים',href:browseHref('',current),active:!areaKey}, ...groups.map(group=>{
    const matched=group.games.filter(game=>!current||game.mode===current);
    const count=matched.length||group.games.length;
    const note=count===1?'משחק אחד':count+' משחקים';
    return {id:group.id,title:group.title,note,href:browseHref(group.id,matched.length?current:''),active:group===selected};
  })];
  const choices = [{id:'', title:'הכול'}, ...available];
  const modes = '<nav class="browse-modes" aria-label="בחירה לפי דרך המשחק">' + choices.map(item =>
    '<a href="' + browseHref(areaKey,item.id) + '"' + (current === item.id ? ' aria-current="page"' : '') +
    '>' + item.title + '</a>').join('') + '</nav>';
  const games = all.filter(game => !current || game.mode === current);
  // On a mixed page, sample each place before showing the next game from
  // the same shelf. Filtering by a single subject keeps its teaching order.
  if (!selected) {
    const turns = new Map();
    const ranked = games.map(game => {
      const turn = turns.get(game.subject) || 0;
      turns.set(game.subject, turn + 1);
      return {game, turn};
    });
    return flightLibrary(ranked.sort((a,b) => a.turn-b.turn).map(entry => entry.game), filters, modes);
  }
  return flightLibrary(games, filters, modes);
}
export function passportView([areaId, cardId, side]) {
  const area = areas.find(a => a.id === areaId);
  const storage = new Map();
  const read = key => {
    if (!storage.has(key)) storage.set(key, load(key));
    return storage.get(key);
  };
  const back = (href, title) => '<a class="st-return" href="' + href + '">' + icon('right') + title + '</a>';
  if (!area) {
    const found = areaId === 'pocket' ? loadFound() : new Set();
    const entries = secrets.filter(secret => found.has(secret.id));
    if (areaId === 'pocket' && entries.length) {
      const cards = entries.map(s => {
        const host = areas.find(a => a.id === s.area);
        return card({ title: s.title, cover: host.art, host: host.id, tint: host.tint, pale: host.pale,
          subject: collections[host.id].guide, mark: s.mark, label: 'לשחק שוב', replay: s.id });
      });
      return '<div class="st-library pp-map pp-pocket" data-passport-voice="secret-pocket">' +
        deck('מגירת המציאות', cards, back('#passport', 'לדרכון התגליות')) + '</div>';
    }
    const cards = areas.map(a => {
      const progress = passportProgress(a.id, read);
      const earned = Number(progress > 0) + Number(progress >= 3);
      return card({title: a.title, cover: a.art, host: a.id, tint: a.tint, pale: a.pale,
        description: earned === 2 ? 'שתי גלויות מ' + collections[a.id].guide + ' מחכות לך כאן.' : collections[a.id].goals[earned], label: earned + ' מתוך 2 גלויות',
        href: '#passport/' + a.id});
    });
    return '<div class="st-library pp-map" data-passport-voice="passport">' + deck('דרכון התגליות', cards, back('#log', 'ליומן')) + '</div>';
  }
  const collection = collections[area.id], progress = passportProgress(area.id, read);
  const path = '#passport/' + area.id;
  const position = ['first', 'second'].indexOf(cardId);
  const target = passportRoute(area.id, read, read(lastKey).track);
  const paint = {tint: area.tint, pale: area.pale};
  if (position < 0) {
    const cards = collection.cards.map((item, i) => {
      const needed = i === 0 ? 1 : 3, earned = progress >= needed;
      return card({...paint, title: item.title, cover: item.art, host: earned ? area.id : null,
        description: earned ? 'גלויה מ' + collection.guide : collection.goals[i],
        label: earned ? 'לפתוח את הגלויה' : 'בדרך לגלויה · ' + progress + ' מתוך ' + needed,
        href: path + (i === 0 ? '/first' : '/second')});
    });
    cards.push(card({...paint, ...target, cover: collection.covers.resume}));
    // A child can choose a different subject even when a saved flight is suggested.
    cards.push(card({...paint, title: 'מה עוד אפשר לנסות?', cover: collection.covers.explore, focalPoint: collection.exploreFocalPoint,
      description: area.description, label: 'לכל המשחקים באזור', href: '#games/' + area.id}));
    return '<div class="st-library pp-map pp-collection" data-passport-voice="passport-' + area.id + '">' + deck(area.title + ' · גלויות הצוות', cards,
      back('#passport', 'לכל התחומים')) + '</div>';
  }
  const needed = position ? 3 : 1, earned = progress >= needed;
  const item = collection.cards[position];
  const revealed = earned && side === 'read';
  const actions = !earned ? launch(target.href, target.label) :
    revealed ? launch(item.link, item.action) : launch(path + '/' + cardId + '/read', 'להפוך את הגלויה');
  const copy = earned ? (revealed ? item.discovery : item.prompt) : collection.goals[position];
  return `<div class="pp-reader" data-passport-voice="passport-${area.id}-${cardId}${!earned ? '-locked' : revealed ? '-read' : ''}" style="--pp-ink:${area.tint};--pp-paper:${area.pale}">
    <div>${back(path, 'לגלויות של ' + collection.guide)}</div>
    <article class="pp-postcard">
      <div class="pp-illustration"><img src="${art(item.art)}" alt="">
        ${earned ? '<div data-area-host="' + area.id + '" data-passport-crew></div>' : ''}</div>
      <div class="pp-letter"><span>${earned ? 'גלויה מ' + collection.guide : 'בדרך לגלויה · ' + progress + ' מתוך ' + needed}</span>
        <h1>${item.title}</h1><p>${copy}</p><div class="pp-actions">${actions}
        ${revealed ? back(path + '/' + cardId, 'לצד הראשון') : ''}</div></div>
    </article></div>`;
}

export function journalEntries(read = load) {
  return Object.entries(tracks).map(([id, t]) => {
    const saved = read(t.storage);
    return { id, t, saved, s: t.summary(saved) };
  });
}

export function logbook(page, section, item) {
  const snapshots = new Map();
  const read = key => {
    if (!snapshots.has(key)) snapshots.set(key, load(key));
    return snapshots.get(key);
  };
  const stars = academyStars(read);
  if (page === 'stars') return starsView(stars, section, item);
  const lastId = read(lastKey).track;
  const entries = journalEntries(read);
  // A visit alone is not learning evidence. A saved, unfinished activity still deserves a way back in.
  const practiced = entries.filter(({s}) => s.resume || s.started || s.done || s.journal);
  const priority = ({id, s}) => Number(id === lastId) * 2 + Number(Boolean(s.resume));
  practiced.sort((a, b) => priority(b) - priority(a));
  const cards = practiced.map(({ id, t, saved, s }) => {
    const area = areas.find(a => a.id === (t.area || (id === 'math' ? 'thinking' : 'skills')));
    const label = s.done ? s.label : s.resume ? 'להמשיך מהמקום ששמרת' : 'לחזור לפעילות';
    return card({
      title: t.title,
      cover: t.art,
      // The measured result is already on the bar below. Say something else here, or nothing.
      description: [s.journal, s.detail].find(text => text && text !== label) || (s.resume ? 'המשימה שלך שמורה כאן.' : ''),
      label,
      href: t.resumeHref?.(saved) || t.href,
      track: id,
      subject: parentOf(id)?.title || area.title,
      tint: area.tint,
      pale: area.pale,
      progress: s.done ? (s.done / t.total) * 100 : undefined,
    });
  });
  if (!cards.length) {
    const thinking = areas.find(area => area.id === 'thinking');
    const first = gamesIn(thinking).find(game => game.track === 'math' && game.world === 0);
    cards.push(card({
      title: first.title, description: first.description, cover: first.art, href: gameHref(first),
      label: 'לבחירת חידה ראשונה', tint: thinking.tint, pale: thinking.pale, subject: thinking.title,
    }));
  }
  const note = practiced.length
    ? 'בחרי פעילות כדי לחזור אליה. כאן שמורים גם ניסויים וחידות שעצרת באמצע.'
    : 'כאן יישמרו החידות שתפתרי והמשימות שתתחילי. רוצה לנסות חידה?';
  return '<div class="st-journal"><header class="st-journal-head"><div class="st-journal-intro"><h1>יומן הטיסה שלך</h1><p>' + note + '</p>' +
    '<nav class="st-journal-links" aria-label="דפים ביומן"><a href="#log/stars"><b aria-hidden="true">✦</b>' +
    starJournalLabel(stars.stars) + '</a><a href="#passport">' + icon('book') + 'דרכון התגליות</a></nav></div>' +
    '<a class="st-atlas-link" href="#log/atlas"><span>' + icon('orbit') + 'לאטלס המסעות ' + icon('left') + '</span></a></header>' +
    deck(practiced.length ? 'מה שכבר התחלת' : 'חידה להתחלה', cards,
      '<a class="st-journal-browse" href="#games">לכל המשחקים ' + icon('left') + '</a>') + '</div>';
}

// Page the actual card collection according to the room remaining beneath the scene.
export function fitDeck(main, map) {
  const grid = main.querySelector('.st-grid');
  if (!grid?.children.length) return;
  const journey = grid.closest('.journey-area');
  if (journey) return mountAreaJourney(journey);
  const homeView = grid.closest('.st-home-view');
  if (homeView) return mountHome(homeView, map);
  const items = Array.from(grid.children),
    pager = main.querySelector('.st-pager');
  const passportCollection = !!grid.closest('.pp-collection');
  const gallery = grid.closest('.flight-library');
  const route = location.hash || '#home';
  const scope = window.AstroAccounts?.scope() || 'guest';
  const saved = history.state?.academyDeck;
  const cardKey = card => card.dataset.gameHref || card.getAttribute('href') || card.dataset.secretReplay;
  let anchor = 0;
  if (saved?.route === route && saved.scope === scope && Number.isInteger(saved.index)) {
    anchor = Math.max(0, Math.min(saved.index, items.length - 1));
    if (saved.card && cardKey(items[anchor]) !== saved.card) {
      const found = items.findIndex(card => cardKey(card) === saved.card);
      if (found >= 0) anchor = found;
    }
  }
  let start = 0, capacity = 1;
  const preview = gallery && mountFlightPreview(gallery, items, (index, save) => {
    if (index < 0 || index >= items.length) return;
    anchor = index;
    if (anchor < start || anchor >= start + capacity) update();
    else preview.show(anchor);
    if (save) remember();
  }, restore => {
    anchor = restore && saved?.route === route && saved.scope === scope && saved.card
      ? Math.max(0, items.findIndex(card => cardKey(card) === saved.card))
      : restore ? Math.min(anchor, Math.max(0, items.length-1)) : 0;
    if(!restore) update();
  });
  function remember() {
    history.replaceState({ ...history.state, academyDeck: { route, scope, index: anchor, card: cardKey(items[anchor]) } }, '');
  }
  function update() {
    if (!items.length) { pager.hidden=true; return; }
    const width = grid.clientWidth,
      height = grid.clientHeight;
    if (!width || !height) return;
    const gap = parseFloat(getComputedStyle(grid).gap) || 0;
    const crewCollection = width >= 1040 && grid.querySelector('.st-cast-portrait');
    const minWidth = Number(grid.dataset.minWidth) || (crewCollection ? 160 : width < 640 ? 138 : 205);
    const availableCols = Math.max(1, Math.min(crewCollection ? 6 : 4, items.length, Math.floor((width + gap) / (minWidth + gap))));
    let cols = gallery ? flightColumns(width) : availableCols;
    // An illustrated passport card needs room for both its cover and its action.
    let minHeight = passportCollection ? 255 : width < 640 ? 140 : 165;
    if (grid.dataset.minWidth) {
      // Cards of plain text have no fixed shape: the longest one decides how many rows fit.
      grid.style.setProperty('--cols', cols);
      grid.dataset.measuring = '';
      for (const item of items) item.hidden = false;
      minHeight = Math.max(...items.map(item => item.offsetHeight));
      delete grid.dataset.measuring;
    }
    const rowCount = gallery ? Math.round((height + gap) / ((width / cols) * .57 + (width < 700 ? 46 : 65) + gap)) : Math.floor((height + gap) / (minHeight + gap));
    const rows = Math.max(
      1,
      Math.min(
        Math.ceil(items.length / cols),
        rowCount,
      ),
    );
    // When everything fits, share the cards out evenly: 4 and 3, not 6 and a lone one.
    if (!gallery && rows > 1 && cols * rows >= items.length) cols = Math.ceil(items.length / rows);
    capacity = cols * rows;
    // During Back and rotation, the grid may briefly fit more cards than in its
    // final layout. A derived page boundary must never replace the chosen card.
    start = Math.floor(anchor / capacity) * capacity;
    grid.style.setProperty('--cols', cols);
    grid.style.setProperty('--rows', rows);
    items.forEach((item, i) => {
      item.hidden = i < start || i >= start + capacity;
    });
    if (preview) preview.show(anchor);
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
    anchor = Math.max(0, Math.min(items.length - 1, start + Number(b.dataset.turn) * capacity));
    update();
    remember();
  });
  grid.addEventListener('focusin', e => {
    const index = items.indexOf(e.target.closest('.st-card'));
    if (index >= 0) {
      anchor = index;
      if (preview) preview.show(index);
    }
  });
  grid.addEventListener('click', e => {
    const index = items.indexOf(e.target.closest('a.st-card'));
    if (index < 0 || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    anchor = index;
    remember();
  });
  const observer = new ResizeObserver(() => update());
  observer.observe(grid);
  update();
  // Cards of text are measured to decide how many fit. The first measure can meet the
  // stand-in font, so the pages are counted again once the real letters have arrived.
  if (grid.dataset.minWidth) document.fonts.ready.then(() => { if (grid.isConnected) update(); });
  return () => { observer.disconnect();preview?.dispose(); };
}
