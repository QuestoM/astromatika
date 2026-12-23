// Each chapter spans a stretch of one continuous right-to-left road. The
// scenery belongs to the game, while progress and links come from five-road.
const questions = {
  linear: [
    'בתחילת הנסיעה משלמים מחיר קבוע, ואז עוד על כל קילומטר. לאן יספיק הכסף?',
    'הרצה הסגולה מתחילה קרוב יותר לסיום. מתי הכתומה תשיג אותה?',
    'המחירון נעלם. שתי קבלות יספיקו כדי לשחזר אותו?',
  ],
  balance: [
    'הכפות מאוזנות. כמה שוקלת כל קופסה סגורה?',
    'מה אפשר להוריד משתי הכפות בלי לקלקל את האיזון?',
    'איך משאירים את הקופסאות בצד אחד ואת המשקולות בצד השני?',
  ],
  graph: [
    'איך מוצאים כתובת בשכונה בעזרת שני מספרים?',
    'מתחילות בכתובת ידועה. לאן נגיע אחרי שתי פניות?',
    'איפה כדאי להיפגש כדי שכל אחת תעבור חצי מהדרך?',
  ],
  scale: [
    'איך משנים את גודל הדגם בלי לשנות את הצורה שלו?',
    'איך מתאימים את גודל הדגם להיקף של מסגרת?',
    'אם נכפיל את שתי הצלעות, פי כמה יגדל השטח?',
  ],
  chance: [
    'מה הסיכוי להוציא כוכב מהשק בלי להציץ?',
    'האם בשני שקים בגדלים שונים יכול להיות אותו סיכוי לזכות?',
    'מגרילות משני שקים. איך אפשר לחשב את הסיכוי לשתי הצלחות?',
  ],
  growth: [
    'בכל שלב מתווספת אותה כמות. כמה אריחים יהיו בהמשך?',
    'מוסיפות שורה וטור לריבוע. איך נספור את האריח שבפינה רק פעם אחת?',
    'החצר גדלה גם לאורך וגם לרוחב. באיזה שלב נשתמש בכל האריחים?',
  ],
};

function trailArt(chapters) {
  const scenery = ['area-math', 'area-verbal', 'area-classroom'];
  const width = chapters.length * 100;
  const layers = [];
  let route = '', earned = '';
  let previous;
  const bays = chapters.map(({game, stops}, i) => {
    if (i % 2 === 0) {
      const environment = scenery[(i / 2) % scenery.length];
      layers.push('<div class="ft-land" style="right:' + (i / chapters.length * 100) +
        '%;background-image:url(./assets/journeys/' + environment + '.webp)"></div>');
    }
    const pins = stops.map((stop, index) => {
      const across = 100 * (index + .5) / stops.length;
      const x = width - (i * 100 + across);
      const y = (i % 2 ? [53, 34, 65] : [65, 36, 53])[index % 3];
      if (previous) {
        const half = (previous.x + x) / 2;
        const lift = previous.y === y ? -12 : 0;
        const curve = ' C' + half + ' ' + (previous.y + lift) + ' ' + half + ' ' + (y + lift) + ' ' + x + ' ' + y;
        route += curve;
        if (previous.done && stop.done) earned += 'M' + previous.x + ' ' + previous.y + curve;
      } else route = 'M' + x + ' ' + y;
      previous = {x,y,done:stop.done};
      const state = stop.locked ? 'locked' : stop.done ? 'done' : 'open';
      const badge = stop.locked ? '<i class="fr-lock"></i>' : stop.done ? '✓' : stop.resume ? '▶' : '';
      const status = stop.locked ? 'נעולה, אפשר לנסות אתגר קפיצה' : stop.done ? 'הושלמה' : stop.resume ? 'יש שמירה' : 'פתוחה';
      const label = 'תחנה ' + stop.number + ', ' + game.title + ', ' + stop.title + ', ' + status +
        (stop.recommended ? ', התחנה שלי' : '');
      return '<button type="button" class="ft-stop" tabindex="-1" aria-label="' + label +
        '" aria-pressed="false" data-ft-stop="' + stop.number + '" data-state="' + state +
        '" style="right:' + across + '%;top:' + y + '%"' +
        (stop.recommended ? ' aria-current="step"' : '') +
        '><b>' + stop.number + '</b>' + (badge ? '<i aria-hidden="true">' + badge + '</i>' : '') +
        '<span>' + stop.title + '</span></button>';
    }).join('');
    return '<div class="ft-bay" role="group" aria-label="' + game.title + '" inert>' +
      '<strong class="ft-banner">' + game.title + '</strong>' + pins + '</div>';
  });
  const road = '<svg class="ft-threads" aria-hidden="true" viewBox="0 0 ' + width +
    ' 100" preserveAspectRatio="none"><path d="' + route + '"/><path d="' + route +
    '"/><path d="' + route + '"/>' + (earned ? '<path class="ft-earned" d="' + earned + '"/>' : '') + '</svg>';
  return '<div class="ft-wrap" style="--chapters:' + chapters.length + '">' +
    layers.join('') + road + bays.join('') + '</div>';
}

function gameLink({game, art, href, stops}, current) {
  const complete = stops.filter(stop => stop.done).length;
  return '<a class="ft-game" href="' + href + '" data-fr-game="' + game.id + '"' +
    (current ? ' aria-current="location"' : '') + ' aria-label="' + game.title + ', לבחירת שלב, ' +
    complete + ' מתוך ' + stops.length + ' הושלמו"><img alt="" src="' + art + '"><span>' + game.title +
    '</span><small aria-hidden="true">' + stops.map(stop => '<i data-done="' + stop.done + '"></i>').join('') +
    '</small></a>';
}

// What a station offers now. A finished one leads on to its stories, and
// playing it again waits beside them.
export function stationOffer(stop) {
  const {mode, resume, done, locked, stories} = stop;
  if (mode === 'workshop') return {name:'מגרש האימונים', state:'כל התחנות הושלמו', action:'להתאמן', href:stop.href,
    question:'כמה חידות קצרות בכל פעם שומרות על מה שלמדת לאורך השביל.'};
  if (mode === 'free') return {name:'התנסות חופשית', state:'יש שמירה', action:'להמשיך', href:stop.href, cue:'free',
    question:'אפשר לשנות את הנתונים ולראות מה משתנה בדגם שלך.'};
  if (mode === 'transfer' && resume) return {name:'חידה מהחיים', state:'יש שמירה', action:'להמשיך', href:stop.href, cue:'transfer',
    question:'חזרי לחידה השמורה וחפשי את המשוואה שמספרת את הסיפור.'};
  const offer = {name:stop.title, cue:stop.game.id + '-' + stop.level,
    question:questions[stop.game.id]?.[stop.level] || stop.game.description};
  if (locked) return {...offer, href:stop.href, state:resume ? 'אתגר שמור' : 'אחרי תחנה ' + (stop.number - 1),
    action:resume ? 'להמשך הקפיצה' : 'לאתגר קפיצה'};
  if (resume) return {...offer, href:stop.href, state:'יש שמירה', action:'להמשיך'};
  if (!done) return {...offer, href:stop.href, state:'פתוחה', action:'לשחק'};
  const again = {href:stop.play, action:'לשחק שוב'};
  if (!stories.length) return {...offer, ...again, state:'הושלמה עם החידות'};
  return {...offer, href:stop.storyHref, action:'לחידות מהחיים', again,
    state:stories.length === 1 ? 'נשארה חידה אחת' : 'מחכות שתי חידות'};
}

export function mountFiveTrail(root, chapters, requested, setNarration, due = 0) {
  const stops = chapters.flatMap(chapter => chapter.stops);
  const home = stops.find(stop => stop.recommended);
  const completed = stops.filter(stop => stop.done).length;
  const pageSize = 3;
  const first = chapters.find(chapter => chapter.game === requested)?.suggested || home;
  root.innerHTML = '<div class="fr-road fr-map" data-fr-screen="map">' +
    '<header class="ft-title"><h1 tabindex="-1">הדרך ל־5 יחידות</h1>' +
    '<span class="ft-proof"><progress max="' + stops.length + '" value="' + completed +
    '" aria-label="תחנות שהושלמו"></progress><b>' + completed + ' מתוך ' + stops.length + '</b> תחנות הושלמו</span>' +
    '<a class="pr-entry" href="#five/practice"' + (due ? ' aria-label="מגרש האימונים, נושאים לחזרה: ' + due + '"' : '') +
    '><span aria-hidden="true">✦</span> מגרש האימונים' + (due ? '<b class="pr-due" aria-hidden="true">↻ ' + due + '</b>' : '') + '</a></header>' +
    '<section class="ft-atlas" aria-label="שביל התחנות">' +
    '<div class="ft-view"><div class="ft-scroll" id="ft-route">' + trailArt(chapters) + '</div>' +
    '<button type="button" class="ft-turn" data-ft-shift="-1" aria-controls="ft-route" aria-label="למשחק הקודם">›</button>' +
    '<button type="button" class="ft-turn" data-ft-shift="1" aria-controls="ft-route" aria-label="למשחק הבא">‹</button></div>' +
    '<section class="ft-info" aria-label="התחנה שבחרת"><img class="ft-preview" alt="">' +
    '<div class="ft-brief" aria-live="polite" aria-atomic="true"></div>' +
    '<div class="ft-actions"><a class="ft-start" data-fr-play></a><a class="ft-again" hidden></a></div></section></section>' +
    '<nav class="ft-doors" aria-label="מעבר למשחק ולבחירת שלב"><div class="ft-index">' +
    '<h2>לפי משחק</h2><button type="button" data-fr-page aria-controls="fr-list"></button></div>' +
    '<div id="fr-list"></div></nav>' +
    '<footer class="fr-bottom"><a href="./math.html">→ לכוכבי החידות</a><span>בחרי מספר על השביל כדי לגלות מה מחכה בתחנה.</span>' +
    '<button type="button" class="ft-home" aria-controls="ft-route">' +
    '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">' +
    '<circle cx="10" cy="10" r="6.5"/><path d="M10 0v5m0 10v5M0 10h5m10 0h5"/><circle cx="10" cy="10" r="1"/></svg> התחנה שלי</button></footer></div>';

  const road = root.querySelector('.fr-map');
  const panel = road.querySelector('.ft-scroll');
  const doors = road.querySelector('#fr-list');
  const turn = road.querySelector('[data-fr-page]');
  const badges = [...road.querySelectorAll('.ft-stop')];
  const bays = [...road.querySelectorAll('.ft-bay')];
  const arrows = road.querySelectorAll('[data-ft-shift]');
  const preview = road.querySelector('.ft-preview');
  const briefing = road.querySelector('.ft-brief');
  const play = road.querySelector('[data-fr-play]');
  const replay = road.querySelector('.ft-again');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();
  const options = {signal:abort.signal};
  let index = 0, selected, count = 1, width = 0, span = 0, page = -1, settle, align, destination, wheelAt = -Infinity;

  function describe(stop) {
    if (selected === stop) return;
    const changedStop = selected !== undefined;
    selected = stop;
    index = chapters.findIndex(chapter => chapter.game === stop.game);
    const freshPage = Math.floor(index / pageSize);
    if (freshPage !== page) {
      page = freshPage;
      doors.innerHTML = chapters.slice(page * pageSize, (page + 1) * pageSize)
        .map(chapter => gameLink(chapter, chapter.game === stop.game)).join('');
      turn.hidden = chapters.length <= pageSize;
      turn.textContent = page === Math.ceil(chapters.length / pageSize) - 1 ? 'לקודמים →' : 'לעוד משחקים ←';
    }
    for (const door of doors.children) {
      if (door.dataset.frGame === stop.game.id) door.setAttribute('aria-current','location');
      else door.removeAttribute('aria-current');
    }
    for (const [i, pin] of badges.entries()) {
      const active = i + 1 === stop.number;
      pin.tabIndex = active ? 0 : -1;
      pin.setAttribute('aria-pressed', String(active));
    }
    for (const arrow of arrows) arrow.disabled = !chapters[index + Number(arrow.dataset.ftShift)];
    const {name, state, question, action, href, again, cue} = stationOffer(stop);
    preview.src = chapters[index].art;
    briefing.innerHTML = '<small>' + (stop.mode === 'workshop' ? '' :
      'תחנה ' + stop.number + ' · <span>' + stop.game.title + ' · </span>') + state +
      '</small><h2>' + name + '</h2><p>' + question + '</p>';
    play.href = href;
    play.setAttribute('aria-label', action + ' · ' + name + (stop.locked ? ' · לפתיחת תחנה ' + stop.number : ''));
    play.innerHTML = '<i aria-hidden="true" class="fr-play-icon"></i>' + action;
    replay.hidden = !again;
    if (again) {
      replay.href = again.href;
      replay.textContent = again.action;
      replay.setAttribute('aria-label', again.action + ' · ' + name);
    }
    if (cue && changedStop && road.isConnected && !document.querySelector('dialog[open]'))
      setNarration?.({id:'five-pin-' + cue, speaker:'kepler', text:question});
  }
  // Off-screen buttons must never receive keyboard focus. Arrow navigation
  // reveals the next chapter before focusing its selected stop.
  function visible() {
    const start = Math.min(chapters.length - count, Math.round(Math.abs(panel.scrollLeft) / span) || 0);
    bays.forEach((bay, i) => { bay.inert = i < start || i >= start + count; });
    return start;
  }
  function move(stop, focus = false, instant = false) {
    clearTimeout(settle);
    describe(stop);
    const start = Math.min(index, chapters.length - count);
    const smooth = !instant && !focus && !reduced.matches && Math.abs(panel.scrollLeft + start * span) > 1;
    destination = smooth ? start : null;
    panel.scrollTo({left: -start * span, behavior:smooth ? 'smooth' : 'instant'});
    visible();
    if (focus) badges[selected.number - 1].focus({preventScroll:true});
  }
  function resize() {
    if (!panel.clientWidth || width === panel.clientWidth) return;
    width = panel.clientWidth;
    count = Math.min(chapters.length, width >= 1020 ? 3 : width >= 665 ? 2 : 1);
    panel.style.setProperty('--in-view',count);
    span = width / count;
    move(selected || first, false, true);
    cancelAnimationFrame(align);
    align = requestAnimationFrame(() => {
      move(selected, false, true);
    });
  }
  function shift(delta, focus = false) {
    const chapter = chapters[index + delta];
    if (chapter) move(chapter.suggested, focus);
  }
  panel.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (width !== panel.clientWidth) { resize(); return; }
      // A slow device can pause between animation frames. Keep the requested
      // destination until arrival, unless the child starts a separate gesture.
      if (destination != null && Math.abs(panel.scrollLeft + destination * span) > 1) {
        move(selected, false, true);
        return;
      }
      destination = null;
      const start = visible();
      // Align only after the child stops panning. CSS snap can otherwise move
      // to an adjacent game when WebKit rotates a partially visible chapter.
      if (Math.abs(panel.scrollLeft + start * span) > 1) {
        destination = start;
        panel.scrollTo({left:-start * span,behavior:reduced.matches ? 'instant' : 'smooth'});
      }
      if (index < start || index >= start + count) describe(chapters[start].suggested);
    }, 110);
  }, options);
  panel.addEventListener('pointerdown', () => { destination = null; }, options);
  panel.addEventListener('wheel', event => {
    if (event.ctrlKey) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
      destination = null;
      return;
    }
    event.preventDefault();
    const time = performance.now();
    if (time - wheelAt > 290) shift(Math.sign(event.deltaY));
    wheelAt = time;
  }, {...options,passive:false});
  road.addEventListener('keydown', event => {
    if (!event.target.closest('.ft-scroll, .ft-home, .ft-turn, [data-fr-page]')) return;
    const n = selected.number - 1;
    const targets = {ArrowLeft:n+1,ArrowRight:n-1,Home:0,End:stops.length-1,
      PageUp:n-pageSize,PageDown:n+pageSize};
    if (!Object.hasOwn(targets,event.key)) return;
    event.preventDefault();
    move(stops[Math.max(0,Math.min(stops.length - 1,targets[event.key]))],true);
  }, options);
  road.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    const keyboard = event.detail === 0;
    if (target.dataset.ftStop) describe(stops[Number(target.dataset.ftStop) - 1]);
    if (target.dataset.ftShift) shift(Number(target.dataset.ftShift), keyboard);
    if (target.matches('.ft-home')) move(home, keyboard);
    if (target === turn) {
      const nextPage = (page + 1) % Math.ceil(chapters.length / pageSize);
      move(chapters[nextPage * pageSize].suggested, keyboard);
    }
  }, options);
  const observer = new ResizeObserver(resize);
  observer.observe(panel);
  resize();
  return () => { cancelAnimationFrame(align); clearTimeout(settle); abort.abort(); observer.disconnect(); };
}
