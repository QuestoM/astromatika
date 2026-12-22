import { icon } from './icons.js';
import { playMode, playModes } from './game-directory.js';
import { findGames, searchIndex, searchText } from './game-search.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);

// A few old entries share a generic inventory image. These are scenes from
// their own new games or subject illustrations, chosen for a wide crop.
const covers = {
  five:'field-atlas/linear-race.webp', times:'desk-practice.webp', knowledge:'knowledge/gecko-cover.webp',
  logic:'passport/thinking-resume.webp', 'english-vocabulary':'area-english.webp',
  'english-words':'passport/english-explore.webp', 'english-radio':'passport/english-resume.webp',
  'class-clock':'area-classroom.webp', expedition:'area-thinking.webp',
};

export const flightGameCover = (track, fallback) => covers[track] || fallback;

// Index only authored text. A query stays on this device, outside the URL,
// account records, narration and any other learner's search.
function tile(game) {
  const mode = playModes.find(item => item.id === (game.mode || playMode(game.id)))?.title || '';
  const note = (game.note || '').replace(/<\/?bdi>/g,'');
  const src = './assets/'+flightGameCover(game.track, game.cover);
  const action = esc(game.resumeHref || game.href);
  const search = searchText([game.title,[game.keywords,game.id,game.track].join(' '),[game.subject,mode,game.stories].join(' '),game.description]);
  return '<a class="st-card flight-tile" href="'+action+'" data-game-href="'+esc(game.href)+'"'+
    (game.track ? ' data-track="'+esc(game.track)+'"' : '')+' data-search="'+esc(search)+'"'+
    ' data-feature-action="'+action+'" data-intro="'+esc(game.description)+'"'+
    ' data-subject="'+esc(game.subject)+'" data-mode-title="'+esc(mode)+'"'+
    (game.resumeHref?' data-resumable':'')+'>'+
    '<div class="flight-tile-art"><img alt="" decoding="async" src="'+esc(src)+'"></div>'+
    '<div class="flight-tile-copy"><small>'+esc(game.subject)+'</small><h3>'+esc(game.title)+'</h3>'+
    (note?'<span class="flight-tile-note">'+esc(note)+'</span>':'')+'</div></a>';
}

const subjectArt = {
  arcade:'arcade-sky.webp',
  body:'area-body.webp', math:'field-atlas/growth-mosaic.webp',
  '':'field-atlas/cabinet-night.webp', thinking:'crew-kepler.webp', skills:'crew-roni.webp', english:'crew-pip.webp',
  classroom:'crew-luma.webp', physics:'crew-nitza.webp', astronomy:'crew-lyra.webp', knowledge:'knowledge/gecko-cover.webp',
};

function subjectControls(options) {
  const selected = options.find(option => option.active) || options[0];
  const portrait = id => '<img alt="" src="./assets/'+subjectArt[id]+'">';
  const label = value => value ? portrait(value) : ['thinking','physics','english'].map(portrait).join('');
  const trigger = '<button type="button" data-flight-subjects aria-haspopup="dialog" aria-expanded="false" aria-controls="flight-subject-sheet">'+
    '<span class="flight-subject-samples">'+label(selected.id)+'</span><span><small>תחום</small><b>'+esc(selected.title)+
    '</b></span><i aria-hidden="true"></i></button>';
  const native = '<label class="st-filter flight-native-subject">תחום <select data-library-area>'+
    options.map(o => '<option value="'+esc(o.id)+'" data-href="'+esc(o.href)+'"'+(o.active?' selected':'')+'>'+esc(o.title)+'</option>').join('')+
    '</select></label>';
  const choices = options.map(o => {
    const note = o.note ? '<small>'+esc(o.note)+'</small>' : '';
    return '<a href="'+esc(o.href)+'" data-flight-subject="'+esc(o.id)+'"'+(o.active?' aria-current="page"':'')+'>'+
      '<span class="flight-subject-face">'+portrait(o.id)+'</span><strong>'+esc(o.title)+'</strong>'+note+'</a>';
  }).join('');
  const sheet = '<dialog class="flight-subject-sheet" id="flight-subject-sheet" aria-labelledby="flight-subject-heading" dir="rtl">'+
    '<header><h2 id="flight-subject-heading">בחירת תחום</h2><academy-voice></academy-voice>'+
    '<button type="button" data-close-subjects aria-label="סגירת בחירת התחום">×</button></header>'+
    '<nav aria-label="תחומי המשחק">'+choices+'</nav></dialog>';
  return {trigger:trigger+native,sheet};
}

export function flightLibrary(games, filters, modes) {
  const {trigger,sheet} = subjectControls(filters);
  return '<div class="st-library browse-library flight-library"><section class="flight-library-shell" aria-labelledby="deck-title">'+
    '<header class="flight-library-head"><h1 id="deck-title">חיפוש משחק</h1>'+
    '<div class="flight-search" role="search">'+
    '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6" stroke-linecap="round"/></svg>'+
    '<input type="search" data-flight-search dir="auto" placeholder="שם משחק או נושא" aria-label="חיפוש לפי שם משחק או נושא" aria-controls="flight-results" enterkeyhint="search" autocomplete="off" maxlength="70">'+
    '<button type="button" data-clear-search aria-label="לנקות את החיפוש" hidden>×</button></div></header>'+
    '<article class="flight-spot" aria-labelledby="flight-feature-name">'+
    '<div class="flight-spot-picture"><img alt="" data-feature-image>'+
    '<nav class="flight-preview-arrows" aria-label="הצצה למשחקים">'+
    '<button type="button" data-preview-delta="-1" aria-label="הצצה למשחק הקודם">'+icon('right')+'</button>'+
    '<button type="button" data-preview-delta="1" aria-label="הצצה למשחק הבא">'+icon('left')+'</button></nav></div>'+
    '<div class="flight-spot-copy"><p class="flight-spot-meta"></p><h2 id="flight-feature-name"></h2>'+
    '<p class="flight-spot-description"></p><a class="flight-feature-play"><span></span>'+icon('left')+'</a></div></article>'+
    '<div class="flight-library-tools"><div class="flight-filters">'+trigger+
    '<div class="flight-modes"><span>דרך משחק</span>'+modes+'</div></div>'+
    '<div class="flight-count"></div>'+
    '<div class="st-pager" hidden><button type="button" data-turn="-1" aria-label="העמוד הקודם">'+icon('right')+
    '</button><span dir="ltr" aria-live="polite"></span><button type="button" data-turn="1" aria-label="העמוד הבא">'+
    icon('left')+'</button></div></div><div id="flight-results" class="st-grid flight-shelf" aria-label="משחקים לבחירה">'+
    games.map(tile).join('')+'</div>'+
    '<div class="flight-empty" hidden><strong>לא מצאנו משחק מתאים</strong>'+
    '<div class="flight-ideas" role="group" aria-label="רעיונות לחיפוש"><span>אפשר לנסות</span>'+
    ideas.map(word => '<button type="button" data-search-idea>'+word+'</button>').join('')+'</div>'+
    '<a href="#games" data-reset-search>להציג את כל המשחקים</a></div>'+
    '<span class="flight-announcement" role="status"></span></section>'+sheet+'</div>';
}

// Keep the sizing tied to useful landscape artwork and a complete game name.
// A short landscape phone uses fewer columns; the controls remain reachable.
export function flightColumns(width) {
  if (width < 460) return 2;
  if (width < 900) return 3;
  return 4;
}

// Offered when nothing was found. Each one has games waiting.
export const ideas = ['שברים', 'אנגלית', 'חלל', 'סיפורים'];
let focusAfterFiltering;

function mountSubjectPicker(gallery) {
  const sheet = gallery.querySelector('.flight-subject-sheet');
  const trigger = gallery.querySelector('[data-flight-subjects]');
  const native = gallery.querySelector('[data-library-area]');
  const close = () => { if (sheet.open) sheet.close(); };
  const activeTrigger = () => trigger.offsetWidth ? trigger : native;
  // After rotation the compact layout uses a native select instead of the sheet.
  const observer = new ResizeObserver(() => { if (!trigger.offsetWidth) close(); });
  observer.observe(trigger);
  trigger.addEventListener('click', () => {
    if (sheet.open) return;
    sheet.showModal();
    trigger.setAttribute('aria-expanded','true');
    const line = window.AstroVoiceLines?.['flight-subject-chooser'];
    if (line) window.AstroVoice?.setNarration({id:'flight-subject-chooser',speaker:line.speaker,text:line.text},sheet);
    sheet.querySelector('[aria-current]')?.focus({preventScroll:true});
  });
  sheet.querySelector('[data-close-subjects]').onclick = close;
  sheet.addEventListener('click', event => {
    if (event.target.closest('[data-flight-subject]')) {
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) close();
      return;
    }
    if (event.target !== sheet) return;
    const bounds = sheet.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
  });
  sheet.addEventListener('close', () => {
    window.AstroVoice?.clearLayer(sheet);
    trigger.setAttribute('aria-expanded','false');
    if (gallery.isConnected) activeTrigger().focus({preventScroll:true});
  });
  gallery.addEventListener('click', event => {
    const link=event.target.closest('[data-flight-subject],.browse-modes a');
    if (!link || event.detail || link.hash===location.hash || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    focusAfterFiltering={hash:link.hash,subject:link.hasAttribute('data-flight-subject')};
  });
  native.addEventListener('change', () => {
    focusAfterFiltering={hash:native.selectedOptions[0].dataset.href,subject:true};
  });
  if (focusAfterFiltering?.hash===location.hash) {
    const target=focusAfterFiltering.subject ? activeTrigger() : gallery.querySelector('.browse-modes [aria-current]');
    requestAnimationFrame(() => { if(gallery.isConnected)target?.focus({preventScroll:true}); });
  }
  focusAfterFiltering=undefined;
  return () => {observer.disconnect();close();window.AstroVoice?.clearLayer(sheet);};
}

let nextSearch;

export function mountFlightPreview(gallery, tiles, reveal, onFilter) {
  const dispose = mountSubjectPicker(gallery);
  const announcement = gallery.querySelector('.flight-announcement');
  const image = gallery.querySelector('[data-feature-image]');
  const title = gallery.querySelector('#flight-feature-name');
  const meta = gallery.querySelector('.flight-spot-meta');
  const intro = gallery.querySelector('.flight-spot-description');
  const play = gallery.querySelector('.flight-feature-play');
  const arrows = [...gallery.querySelectorAll('[data-preview-delta]')];
  let selected = -1;
  function show(index) {
    if (selected === index || !tiles[index]) return;
    if (tiles[selected]) delete tiles[selected].dataset.featured;
    selected = index;
    const tile = tiles[selected];
    tile.dataset.featured = 'true';
    const spot = image.closest('.flight-spot');
    image.src = tile.querySelector('img').src;
    title.textContent = tile.querySelector('h3').textContent;
    intro.textContent = tile.dataset.intro;
    meta.textContent = [tile.dataset.subject,tile.dataset.modeTitle].filter(Boolean).join(' · ');
    play.href = tile.dataset.featureAction;
    for (const el of [spot,play]) {
      if (tile.dataset.track) el.dataset.track = tile.dataset.track;
      else delete el.dataset.track;
    }
    play.querySelector('span').textContent = tile.hasAttribute('data-resumable')?'להמשיך במשחק':'לשחק';
    play.setAttribute('aria-label',play.textContent+' · '+title.textContent);
    arrows.forEach(button => {
      button.setAttribute('aria-disabled',String(!tiles[selected+Number(button.dataset.previewDelta)]));
      button.hidden = tiles.length===1;
    });
  }
  const shelf = gallery.querySelector('.flight-shelf');
  const input = gallery.querySelector('[data-flight-search]');
  const clear = gallery.querySelector('[data-clear-search]');
  const empty = gallery.querySelector('.flight-empty');
  const count = gallery.querySelector('.flight-count');
  const all = tiles.slice();
  const indexes = all.map(tile => searchIndex(tile.dataset.search));
  const scope = window.AstroAccounts?.scope() || 'guest';
  const route = location.hash;
  function applyQuery(restore) {
    const matches = input.value.trim() ? findGames(input.value, indexes).map(i => all[i]) : all;
    // The preview, the keyboard and the pager must all index the same list.
    if (tiles[selected]) delete tiles[selected].dataset.featured;
    selected = -1;
    tiles.splice(0, tiles.length, ...matches);
    shelf.replaceChildren(...matches);
    clear.hidden = !input.value;
    empty.hidden = !!matches.length;
    count.textContent = matches.length === 1 ? 'משחק אחד' : matches.length+' משחקים';
    const state = {...history.state};
    if (!restore) {
      delete state.academyDeck;
      announcement.textContent = matches.length ? count.textContent : 'לא מצאנו משחק מתאים';
    }
    if (input.value) state.academySearch={scope,route,query:input.value};
    else delete state.academySearch;
    history.replaceState(state,'');
    onFilter(restore);
  }
  function reset() {
    input.value = '';
    applyQuery(false);
    input.focus({preventScroll:true});
  }
  const saved = nextSearch || history.state?.academySearch;
  nextSearch = undefined;
  if (saved?.scope === scope && saved.route === route && typeof saved.query === 'string') input.value=saved.query;
  applyQuery(true);
  input.addEventListener('input', () => applyQuery(false));
  input.addEventListener('keydown',event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      reset();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (tiles.length) reveal(0,true);
      (tiles[0] || empty.querySelector('a')).focus({preventScroll:true});
    }
  });
  clear.addEventListener('click',reset);
  empty.addEventListener('click', event => {
    const idea = event.target.closest('[data-search-idea]');
    if (!idea) return;
    // An idea may live outside the subject she is browsing.
    if (route !== '#games') {
      nextSearch = {route:'#games', scope, query:idea.textContent};
      location.hash = '#games';
      return;
    }
    input.value = idea.textContent;
    applyQuery(false);
    if (tiles.length) reveal(0,true);
    (tiles[0] || input).focus({preventScroll:true});
  });
  gallery.querySelector('[data-reset-search]').addEventListener('click', event => {
    if (route === '#games') {
      event.preventDefault();
      reset();
    }
  });
  // Carry the text only on explicit filter changes. Browser Back restores
  // each entry's own text and page; opening Search from home starts afresh.
  function carry(hash) {
    if (hash !== route) nextSearch = {route:hash,scope,query:input.value};
  }
  gallery.querySelector('[data-library-area]').addEventListener('change', e => {
    const hash=e.target.selectedOptions[0].dataset.href;
    carry(hash);
    location.hash=hash;
  });
  gallery.addEventListener('click',event => {
    const link = event.target.closest('[data-flight-subject],.browse-modes a');
    if (link && !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) carry(link.hash);
  });
  shelf.addEventListener('pointerover',event => {
    if (event.pointerType === 'touch' || !matchMedia('(any-hover:hover)').matches) return;
    const tile = event.target.closest('.flight-tile');
    if (tile) reveal(tiles.indexOf(tile),false);
  });
  gallery.addEventListener('click',event => {
    const button = event.target.closest('[data-preview-delta]');
    if (button && button.getAttribute('aria-disabled') !== 'true') {
      reveal(selected+Number(button.dataset.previewDelta),true);
      announcement.textContent = title.textContent+' · '+intro.textContent;
    }
    if (event.target.closest('.flight-feature-play')) reveal(selected,true);
  });
  shelf.addEventListener('keydown',event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const steps = {ArrowLeft:1, ArrowRight:-1};
    if (!(event.key in steps)) return;
    const index = tiles.indexOf(event.target.closest('.flight-tile')) + steps[event.key];
    if (!tiles[index]) return;
    event.preventDefault();
    reveal(index,true);
    tiles[index].focus({preventScroll:true});
  });
  return {show,dispose};
}
