import { flightLibrary, flightColumns, flightGameCover, mountFlightPreview } from './flight-library.js';
import { learningDesk, playModes, playMode, browseHref } from './learning-desk.js';
import { academyStars } from './academy-stars.js';
import { starJournalLabel, starsView } from './stars-view.js';
import { collections, passportProgress, passportRoute } from './passport.js';
import { areas, tracks, gamesIn, gameHref, catalogDestination } from './catalog.js';
import { load } from './storage.js';
import { icon } from './icons.js';
import { secrets, secretSlot } from './secrets-catalog.js';
import { loadFound } from './secret-progress.js';
import { homeWorlds, homeFeatureVoiceLines } from './home-worlds.js';

export const lastKey = 'astromatika.station.v1';
const art = (name) => './assets/' + name;
const arrow = '<span class="st-enter" aria-hidden="true">' + icon('left') + '</span>';
const countGames = (n) => (n === 1 ? 'משחק אחד' : n + ' משחקים');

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

function deck(title, cards, filter = '', after = '') {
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
function lastWorld(lastId) {
  return areas.find(area => area.id === tracks[lastId]?.area || gamesIn(area).some(game => game.track === lastId));
}

function homeFeature(area, lastId) {
  const scene = homeWorlds[area.id];
  const game = gamesIn(area)[0];
  const returning = lastWorld(lastId)?.id === area.id;
  const trackId = returning ? lastId : game.track;
  const track = tracks[trackId], state = load(track.storage);
  const summary = track.summary(state);
  const saved = (returning || trackId !== 'math') && summary.resume;
  if (saved || returning && trackId !== game.track) {
    const href = saved && (trackId === 'math' ? './math.html?mode=resume' : track.resumeHref?.(state)) || track.href;
    const cover = flightGameCover(trackId, track.art || area.art);
    return { title:track.title, question:saved ? summary.journal || '' : '',
      cover, href, trackId, action:saved ? 'להמשיך במשימה שלי' : 'לחזור למשחק', returning:true };
  }
  return { ...scene, href:scene.href || gameHref(game), trackId };
}

function featureCopy(area, feature) {
  const question = feature.question.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return '<div class="home-guide-name"><span aria-hidden="true"></span><b>' + AstroCrew.name(area.id) + ' · ' + area.title + '</b></div>' +
    '<h1 id="home-scene-title">' + feature.title + '</h1>' +
    '<p' + (feature.question ? '' : ' hidden') + '>' + question + '</p>' +
    launch(feature.href, feature.action, feature.trackId);
}

export function home() {
  const {stars} = academyStars(load);
  const starLabel = stars === 1 ? 'כוכב למידה אחד' : stars + ' כוכבי למידה';
  const starLink = '<a class="as-home-total" href="#log/stars" aria-label="יומן הכוכבים שלי, ' + starLabel +
    '"><span aria-hidden="true">✦</span><bdi>' + stars.toLocaleString('he-IL') +
    '</bdi><span class="as-home-label">הכוכבים שלי</span></a>';
  const lastId = load(lastKey).track, selected = lastWorld(lastId) || areas[0];
  const more = '<nav class="st-map-links" aria-label="עוד דרכים לשחק">' +
    '<a class="st-knowledge-link" href="#knowledge">' + icon('book') + 'בית הסקרנות</a>' +
    '<button type="button" popovertarget="st-more-routes">עוד באקדמיה <span aria-hidden="true">⋯</span></button>' +
    '<div id="st-more-routes" class="st-route-popover" popover="auto" role="navigation" aria-label="עוד באקדמיה">' +
    '<header><strong>עוד באקדמיה</strong><button type="button" popovertarget="st-more-routes" popovertargetaction="hide" aria-label="סגירה">×</button></header>' +
    '<a href="#games">כל המשחקים</a><a href="#passport">דרכון התגליות</a>' +
    '<a href="./math.html?mode=daily" data-track="math">האתגר היומי במתמטיקה</a></div></nav>';
  const featured = homeFeature(selected, lastId);
  const guides = areas.map(area => {
    const href = catalogDestination(area) || '#area/' + area.id;
    return '<a class="st-card home-world" href="' + href + '" data-home-world="' + area.id + '"' +
      (area.id === selected.id ? ' data-featured aria-current="true"' : ' tabindex="-1"') +
      ' style="--world-color:' + area.tint + ';--world-paper:' + area.pale + ';--home-landscape:url(' + art(area.art) + ')" aria-label="' + area.title + ' עם ' + AstroCrew.name(area.id) + '">' +
      '<span class="home-world-medallion"><img class="st-cast-portrait" data-crew-area="' + area.id + '" alt="" src="' + AstroCrew.portrait(area.id) + '"></span>' +
      '<span class="home-world-title">' + area.title + '</span></a>';
  });
  return '<div class="st-overview st-home-view" data-feature="' + selected.id + '">' +
    '<nav class="home-gallery" aria-labelledby="home-worlds-title"><div class="home-gallery-head">' +
    '<h2 id="home-worlds-title">עולמות המשחק</h2>' + starLink + '</div>' +
    '<div class="st-grid home-worlds" role="toolbar" aria-label="בחירת עולם" aria-describedby="home-world-keys">' + guides.join('') + '</div>' +
    '<span class="home-status" id="home-world-keys">מקשי החצים מציגים מסע. מקש Enter פותח את העולם, ומקש Tab מעביר לכפתור המשחק.</span></nav>' +
    '<section class="st-hero home-stage" aria-labelledby="home-scene-title" style="--world-color:' + selected.tint + '">' +
    '<div class="home-scene-art" aria-hidden="true"><img class="home-backdrop" alt="" src="' + art(featured.cover || selected.art) + '">' +
    '<img class="home-portrait" alt="" src="' + AstroCrew.portrait(selected.id) + '"></div>' +
    '<div class="st-hero-copy">' + featureCopy(selected, featured) + '</div>' +
    '<div class="home-feature-controls"><button type="button" data-home-step="-1" aria-label="המסע הקודם">' + icon('right') + '</button>' +
    '<bdi class="home-feature-page" dir="ltr" aria-hidden="true">' + (areas.indexOf(selected) + 1) + ' / ' + areas.length + '</bdi><button type="button" data-home-step="1" aria-label="המסע הבא">' + icon('left') + '</button></div>' +
    '<span class="home-status" role="status"></span></section>' + learningDesk(id => {
      const t = tracks[id], state = load(t.storage);
      return t.summary(state).resume && t.resumeHref?.(state);
    }) + more + '</div>';
}

function mountHome(view) {
  const links = [...view.querySelectorAll('[data-home-world]')];
  const stage = view.querySelector('.home-stage'), copy = stage.querySelector('.st-hero-copy');
  const abort = new AbortController(), options = {signal:abort.signal};
  let index = areas.findIndex(area => area.id === view.dataset.feature);
  function select(next, announce = false) {
    const area = areas[next];
    if (!area || next === index) return;
    links[index].removeAttribute('data-featured');
    links[index].removeAttribute('aria-current');
    links[index].tabIndex = -1;
    index = next;
    links[index].setAttribute('data-featured','');
    links[index].setAttribute('aria-current','true');
    links[index].tabIndex = 0;
    view.dataset.feature = area.id;
    stage.style.setProperty('--world-color', area.tint);
    const feature = homeFeature(area, load(lastKey).track);
    stage.querySelector('.home-backdrop').src = art(feature.cover || area.art);
    stage.querySelector('.home-portrait').src = AstroCrew.portrait(area.id);
    stage.querySelector('.home-feature-page').textContent = (index + 1) + ' / ' + areas.length;
    copy.querySelector('.home-guide-name b').textContent = AstroCrew.name(area.id) + ' · ' + area.title;
    copy.querySelector('h1').textContent = feature.title;
    const question = copy.querySelector('p'), play = copy.querySelector('.st-jump');
    question.textContent = feature.question;
    question.hidden = !feature.question;
    play.setAttribute('href', feature.href);
    play.dataset.track = feature.trackId;
    play.lastChild.textContent = feature.action;
    if (announce) stage.querySelector('.home-status').textContent = area.title + ' · ' + feature.title;
    const cue = feature.returning ? window.AstroVoiceLines?.['area-' + area.id] :
      homeFeatureVoiceLines.find(line => line.id === 'home-feature-' + area.id);
    if (cue) window.AstroVoice?.setNarration({...cue, id:feature.returning ? 'area-' + area.id : cue.id, auto:false});
  }
  for (const [i, link] of links.entries()) {
    link.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen' && !e.buttons) select(i);
    }, options);
    link.addEventListener('focus', () => select(i), options);
    link.addEventListener('keydown', e => {
      const forward = (i + 1) % links.length, back = (i - 1 + links.length) % links.length;
      const next = { ArrowDown:forward, ArrowLeft:forward, ArrowUp:back, ArrowRight:back, Home:0, End:links.length-1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      links[next].focus({preventScroll:true});
    }, options);
  }
  stage.addEventListener('click', e => {
    const control = e.target.closest('[data-home-step]');
    if (control) select((index + Number(control.dataset.homeStep) + areas.length) % areas.length, true);
  }, options);
  return () => abort.abort();
}

export function gamePath(id) {
  if (tracks[id]?.style === 'science' || id === 'knowledge' || id === 'five') return '';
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
    cover: flightGameCover(game.track, game.art),
    description: game.description,
    subject: subject?.title === topic.title ? '' : subject?.title,
    label: summary.done || summary.resume ? summary.label : 'למשחק',
    href: gameHref(game),
    track: game.track,
    tint: area.tint,
    pale: area.pale,
    progress: summary.done ? (summary.done / t.total) * 100 : undefined,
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
  const games = topic ? topic.games : subject ? subject.topics.flatMap(t => t.games) : gamesIn(area);
  const lastId = load(lastKey).track;
  const last = area.id === 'thinking' && !subject && lastId === 'expedition'
    ? { track: lastId, title: tracks[lastId].title }
    : games.find(g => g.track === lastId);
  const track = last && tracks[last.track];
  const saved = track && load(track.storage);
  const resume = track && track.summary(saved).resume;
  const next = resume ? last : games[0];
  const nextHref = next && (resume && track.resumeHref?.(saved) || gameHref(next));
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
        cards.push(...t.games.map((g) => gameEntry(g, area, t, !subject && area.subjects.length > 1 ? s : null)));
      else
        cards.push(
          card({
            title: t.title,
            subject: !subject && area.subjects.length > 1 ? s.title : '',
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
    '<div class="st-overview st-area-view" data-area="'+area.id+'">' +
    scene({
      title: node.title,
      host: area.id,
      clue: !subject && !topic && mapClues[area.id],
      description: node.description,
      cover: node.art || area.art,
      action: next && (resume || !cards.some(html => html.includes('href="' + nextHref + '"'))) ? launch(nextHref, resume ? 'להמשיך · ' + track.title : 'לשחק · ' + next.title, next.track) : '',
    }) +
    deck(area.id === 'thinking' && !subject ? 'בחירת מקצוע' : 'בחירת משחק', cards,
      subject || topic ? back : area.id === 'thinking' ? launch('#expedition', 'מסע משולב · 20 חידות', 'expedition') : '',
      !subject && !topic && ['thinking','skills','english','classroom'].includes(area.id)
        ? '<middot-invitation data-mid-slot="'+area.id+'" data-mid-context="enter" data-mid-return="#area/'+area.id+'"></middot-invitation>' : '') +
    '</div>'
  );
}
// A direct route for a child who remembers the game, but not which branch contains it.
export function library(areaId, requestedMode) {
  const selected = areas.find(a => a.id === areaId);
  const knowledgeOnly = areaId === 'knowledge';
  const areaKey = selected?.id || (knowledgeOnly ? 'knowledge' : '');
  const mode = playModes.find(item => item.id === requestedMode)?.id || '';
  const subjects = [...areas, {id:'knowledge', title:'בית הסקרנות'}];
  const all = [];
  if (!selected) {
    const t = tracks.knowledge;
    const state = load(t.storage);
    const summary = t.summary(state);
    all.push({title:t.title, cover:t.art, subject:'ידע כללי', description:'מה קורה בכפות הרגליים של שממית כשהיא רצה על התקרה? פתחי תגלית, פענחי ראיה או סדרי רגעים בזמן.',
      href:t.href, track:'knowledge', resumeHref:summary.resume ? t.resumeHref(state) : '', note:summary.done ? summary.label : ''});
  }
  for (const area of knowledgeOnly ? [] : selected ? [selected] : areas) {
    for (const game of gamesIn(area)) {
      const t = tracks[game.track], state = load(t.storage), summary = t.summary(state);
      let note = summary.done || summary.resume ? summary.label : '';
      let resumeHref = summary.resume ? t.resumeHref?.(state) || t.href : '';
      if (Number.isInteger(game.world)) {
        const total = suffix => [0, 1, 2].filter(level => state.completed?.[game.world + '-' + level + suffix] === true).length;
        const classic = total(''), field = total('-field');
        note = classic || field ? 'חידות ' + classic + '/3 · שטח ' + field + '/3' : '';
        if (!String(state.lastMission || '').startsWith(game.world + '-')) resumeHref = '';
      }
      all.push({title:game.title, cover:game.art, description:game.description,
        subject:area.title, note, resumeHref, href:gameHref(game), track:game.track});
    }
    if (area.id === 'thinking') {
      const t = tracks.expedition;
      all.push({title:t.title, cover:t.art, subject:area.title, description:'מסע של 20 חידות מילים ומספרים.',
        track:'expedition', href:t.href, resumeHref:t.summary(load(t.storage)).resume ? t.href : ''});
    }
  }
  const available = playModes.filter(item => all.some(game => playMode(game.track) === item.id));
  const current = available.some(item => item.id === mode) ? mode : '';
  const filters = [{id:'', title:'כל התחומים', href:browseHref('',current), active:!areaKey}, ...subjects.map(area => {
    const kinds = area.id === 'knowledge' ? ['explore'] : gamesIn(area).map(game => playMode(game.track));
    if (area.id === 'thinking') kinds.push(playMode('expedition'));
    const matching = kinds.filter(kind => !current || kind === current);
    const count = matching.length || kinds.length;
    const countLabel = count === 1 ? 'משחק אחד' : count + ' משחקים';
    const otherMode = playModes.find(mode => mode.id === kinds[0]);
    const note = matching.length ? countLabel : kinds.every(kind => kind === kinds[0]) ? otherMode.title : 'כל דרכי המשחק';
    return {id:area.id, title:area.title, note, href:browseHref(area.id, matching.length ? current : ''), active:area.id === areaKey};
  })];
  const choices = [{id:'', title:'הכול'}, ...available];
  const modes = '<nav class="browse-modes" aria-label="בחירה לפי דרך המשחק">' + choices.map(item =>
    '<a href="' + browseHref(areaKey,item.id) + '"' + (current === item.id ? ' aria-current="page"' : '') +
    '>' + item.title + '</a>').join('') + '</nav>';
  const games = all.filter(game => !current || playMode(game.track) === current);
  // On a mixed page, sample each place before showing the next game from
  // the same shelf. Filtering by a single subject keeps its teaching order.
  if (!selected && !knowledgeOnly) {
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
    return card({
      title: t.title,
      cover: t.art,
      description: s.journal || s.detail || (s.resume ? 'המשימה שלך שמורה כאן.' : ''),
      label: s.done ? s.label : s.resume ? 'להמשיך מהמקום ששמרת' : 'לחזור לפעילות',
      href: t.resumeHref?.(saved) || t.href,
      track: id,
      subject: id === 'knowledge' ? '' : area.title,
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
export function fitDeck(main) {
  const grid = main.querySelector('.st-grid');
  if (!grid?.children.length) return;
  const homeView = grid.closest('.st-home-view');
  if (homeView) return mountHome(homeView);
  const items = Array.from(grid.children),
    pager = main.querySelector('.st-pager');
  const areaMap = !!grid.closest('.st-area-view');
  const passportCollection = !!grid.closest('.pp-collection');
  const gallery = grid.closest('.flight-library');
  const route = location.hash || '#home';
  const scope = window.AstroAccounts?.scope() || 'guest';
  const saved = history.state?.academyDeck;
  const cardKey = card => card.getAttribute('href') || card.dataset.secretReplay;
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
  });
  function remember() {
    history.replaceState({ ...history.state, academyDeck: { route, scope, index: anchor, card: cardKey(items[anchor]) } }, '');
  }
  function update() {
    const width = grid.clientWidth,
      height = grid.clientHeight;
    if (!width || !height) return;
    const gap = parseFloat(getComputedStyle(grid).gap) || 0;
    const crewCollection = width >= 1040 && grid.querySelector('.st-cast-portrait');
    const minWidth = crewCollection ? 160 : width < 640 ? 138 : 205;
    const availableCols = Math.max(1, Math.min(crewCollection ? 6 : 4, items.length, Math.floor((width + gap) / (minWidth + gap))));
    // Four destinations share two balanced pairs if a third column would leave one orphan.
    const cols = gallery ? flightColumns(width) : areaMap && items.length === 4 && availableCols === 3 ? 2 : availableCols;
    // An illustrated passport card needs room for both its cover and its action.
    const minHeight = areaMap ? (width >= 580 ? 205 : 142) : passportCollection ? 255 : width < 640 ? 140 : 165;
    const rowCount = gallery ? Math.round((height + gap) / ((width / cols) * .57 + (width < 700 ? 46 : 65) + gap)) : Math.floor((height + gap) / (minHeight + gap));
    const rows = Math.max(
      1,
      Math.min(
        Math.ceil(items.length / cols),
        rowCount,
      ),
    );
    capacity = cols * rows;
    // During Back and rotation, the grid may briefly fit more cards than in its
    // final layout. A derived page boundary must never replace the chosen card.
    start = Math.floor(anchor / capacity) * capacity;
    grid.style.setProperty('--cols', cols);
    grid.style.setProperty('--rows', rows);
    const cardHeight = (height - gap * (rows - 1)) / rows;
    if (areaMap) {
      grid.dataset.compactArea = String(cardHeight < 150);
      const cardWidth = (width - gap * (cols - 1)) / cols;
      grid.toggleAttribute('data-side-cover', cardWidth >= 305 && cardHeight < cardWidth * .73);
    }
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
  return () => { observer.disconnect();preview?.dispose(); };
}
