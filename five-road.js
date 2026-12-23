import { mountFiveTrail } from './five-trail.js';
import { fiveGames } from './five-curriculum.js';
import { transferProblems } from './math-transfer-lines.js';
import { fiveRoadGuides } from './five-road-lines.js';
import { fiveTaskKey, finishFive, newFiveAttempt, readFive, fiveDraftWriter, recoverFiveRuns } from './five-progress.js';
import { practiceDue } from './practice-memory.js';
import { recoverModule } from './module-recovery.js';

const games = new Map(fiveGames.map(game => [game.id, game]));
const images = {
  linear:'linear-race', balance:'balance-crates', graph:'graph-beacons',
  scale:'scale-courtyard', chance:'chance-spinners', growth:'growth-mosaic',
};
const previews = {
  linear:'איזו נסיעה תעלה פחות כשהדרך מתארכת?', balance:'כמה שוקלת קופסה סגורה?',
  graph:'איך מוצאים כתובת בעזרת שני מספרים?', scale:'אם מכפילים אורך של דגם, מה קורה לשטח?',
  chance:'איך משנים את הסיכוי לשלוף כוכב מהשק?', growth:'כמה אריחים נצטרך לדגם הבא?',
};
const art = game => './assets/field-atlas/' + images[game.id] + '.webp';
// Wide chapter headers crop much more vertically than the illustrated cards.
const heroArt = game => '--fr-art:url(' + art(game) + ')' +
  (game.id === 'linear' ? ';--fr-focus:19%' : '');
const link = (href, copy, cls = 'fr-link') => '<a class="' + cls + '" href="' + href + '">' + copy + '</a>';
const gameHref = id => '#five/' + id;
const backToMap = game => '#five/map/' + (Math.floor(fiveGames.indexOf(game) / 3) + 1) + '/' + game.id;

export function highestFiveLevel(state, gameId) {
  const completed = state.completed[gameId] || [];
  return Math.min((games.get(gameId)?.levels.length || 1) - 1, Math.max(0, state.placement[gameId] || 0, ...completed.map(n => n + 1)));
}

const openStories = (state, gameId, level) => transferProblems.filter(story => story.game === gameId &&
  story.level === level && !state.transfers.includes([gameId, level, story.index].join('/')));

// Resume the most recent playable draft, including a checkpoint continued on another device.
// After the last level the road goes on through the stories, and ends at the workshop.
export function nextFiveTask(state) {
  for (const key of Object.keys(state.drafts || {})) {
    if (!key || !state.drafts?.[key]) continue;
    const [id, number, mode] = key.split('/');
    if (!games.has(id)) continue;
    const href = fiveTaskHref(id, Number(number), mode);
    const route = fiveRoute(href.slice(6).split('/'), state);
    if (route.screen === 'game' || route.screen === 'transfer') return {...route, href:key === state.last ? '#five/resume' : href, resume:true};
  }
  const hasNext = game => (state.completed[game.id] || []).length < game.levels.length;
  const game = fiveGames.find(game => highestFiveLevel(state, game.id) > 0 && hasNext(game)) ||
    fiveGames.find(hasNext);
  if (game) {
    const level = suggestedChapter(state, game);
    return {game, level, mode:'practice', href:fiveTaskHref(game.id, level, 'practice'), resume:false};
  }
  for (const game of fiveGames) {
    const level = game.levels.findIndex((_, i) => openStories(state, game.id, i).length);
    if (level >= 0) return {game, level, mode:'transfer', href:fiveTaskHref(game.id, level, 'transfer'), resume:false};
  }
  const last = fiveGames.at(-1);
  return {game:last, level:last.levels.length - 1, mode:'workshop', href:'#five/practice', resume:false};
}

function suggestedChapter(state, game) {
  const open = highestFiveLevel(state, game.id);
  const done = state.completed[game.id] || [];
  if (!done.includes(open)) return open;
  return Math.max(0, game.levels.findIndex((_, level) => level <= open && !done.includes(level)));
}

// Both stories of a level are solved. Lead to the practice she has not finished
// in this game, then to stories she has not met, and at the end to the map.
export function afterStories(state, game) {
  const done = state.completed[game.id] || [];
  const practice = suggestedChapter(state, game);
  if (!done.includes(practice)) return {
    href: fiveTaskHref(game.id, practice, 'practice'),
    label: 'לשלב ' + (practice + 1) + ' · ' + game.levels[practice].title,
  };
  const stories = game.levels.findIndex((_, level) => level <= highestFiveLevel(state, game.id) &&
    openStories(state, game.id, level).length);
  return stories < 0 ? {href: backToMap(game), label: 'לכל ששת המשחקים'} :
    {href: fiveTaskHref(game.id, stories, 'transfer'), label: 'לחידות של שלב ' + (stories + 1)};
}

export function fiveTaskHref(gameId, level, mode) {
  const base = gameHref(gameId);
  if (mode === 'free') return base + '/free';
  if (mode === 'transfer') return base + '/transfer/' + (level + 1);
  if (mode === 'placement') return base + '/placement/' + (level + 2);
  return base + '/play/' + (level + 1);
}

export function fiveRoute(parts, state) {
  const [id, action, number] = parts;
  if (id === 'resume' && state.last) {
    const [gameId, level, mode] = state.last.split('/');
    if (games.has(gameId)) return fiveRoute(fiveTaskHref(gameId, Number(level), mode).slice(6).split('/'), state);
  }
  if (id === 'map') {
    const page = Number(action) - 1;
    if (Number.isInteger(page) && page >= 0 && page < Math.ceil(fiveGames.length / 3)) {
      const selected = fiveGames.slice(page * 3, page * 3 + 3).find(game => game.id === number);
      return {screen:'map', page, ...(selected && {selected})};
    }
  }
  const game = games.get(id);
  if (!game) return {screen:'map', page:0};
  if (action === 'free' && parts.length === 2) return {screen:'game', game, mode:'free', level:0};
  if (!/^[1-9]\d*$/.test(number) || Number(number) > game.levels.length || parts.length !== 3) return {screen:'levels', game};
  const level = Number(number) - 1;
  const open = level <= highestFiveLevel(state, id);
  if (action === 'transfer' && open) return {screen:'transfer', game, level, mode:'transfer'};
  if (action === 'play' && open) return {screen:'game', game, mode:'practice', level};
  if (action === 'placement' && !open) return {screen:'game', game, mode:'placement', level:level - 1};
  if (['jump','play','transfer'].includes(action) && !open) return {screen:'jump', game, level};
  return {screen:'levels', game};
}

// A placement draft tests the previous level but points to the level it
// unlocks. Neither a preview nor an unlocked shortcut is proof of mastery.
export function fiveTrailState(state) {
  const next = nextFiveTask(state);
  const target = next.level + Number(next.mode === 'placement');
  let serial = 0;
  const chapters = fiveGames.map(game => {
    const open = highestFiveLevel(state, game.id);
    const completed = state.completed[game.id] || [];
    const stops = game.levels.map(({title}, level) => {
      const recommended = game === next.game && target === level;
      const locked = level > open;
      const draft = Boolean(state.drafts?.[fiveTaskKey(game.id, level - Number(locked), locked ? 'placement' : 'practice')]);
      const href = recommended ? next.href : locked ? gameHref(game.id) + '/jump/' + (level + 1)
        : fiveTaskHref(game.id, level, 'practice');
      return {
        game, level, title, href, number: ++serial, recommended, locked,
        done: completed.includes(level), resume: recommended ? next.resume : draft,
        mode: recommended ? next.mode : locked ? 'placement' : 'practice',
        play: fiveTaskHref(game.id, level, 'practice'),
        stories: openStories(state, game.id, level).map(story => story.title),
        storyHref: fiveTaskHref(game.id, level, 'transfer'),
      };
    });
    const suggested = stops.find(stop => stop.recommended) || stops.find(stop => stop.resume)
      || stops[suggestedChapter(state, game)];
    return {game, stops, suggested, art:art(game), href:gameHref(game.id)};
  });
  return chapters;
}

export function mountFiveRoad(root, api) {
  recoverFiveRuns().catch(() => {});
  if (api.path?.[0] === 'practice') {
    let cancelled = false, room;
    root.innerHTML = '<div class="fr-loading">פותחות את מגרש האימונים…</div>';
    import('./practice-room.js').then(({mountPractice}) => {
      if (!cancelled) room = mountPractice(root,api);
    }).catch(error => {
      if (cancelled) return;
      console.error('Practice workshop',error);
      root.innerHTML = '<div class="fr-loading">האימון לא נטען. <a href="#five">חזרה לשביל</a></div>';
    });
    const dispose = () => { cancelled=true; room?.(); };
    dispose.refreshProgress = () => room?.refreshProgress?.();
    return dispose;
  }
  let progress = readFive();
  const path = api.path || [];
  let disposeTrail;
  let disposed = false, gameDispose, inGame = false, warming = 0;
  const owner = window.AstroAccounts?.scope() || 'guest';

  function speak(id) {
    const line = fiveRoadGuides.find(guide => guide.id === id);
    api.setNarration({id:line.id, speaker:line.character, text:line.text});
  }

  function stationsOf(game, fieldMode) {
    const open = highestFiveLevel(progress, game.id);
    const done = progress.completed[game.id] || [];
    const taskMode = fieldMode ? 'transfer' : 'practice';
    return game.levels.map((level, i) => {
      const locked = i > open;
      const saved = !locked && progress.drafts[fiveTaskKey(game.id, i, taskMode)];
      const stories = transferProblems.filter(story => story.game === game.id && story.level === i);
      const unsolved = openStories(progress, game.id, i);
      const first = fieldMode && (stories[saved?.index] || unsolved[0] || stories[0]);
      const jumpDraft = locked && progress.drafts[fiveTaskKey(game.id, i - 1, 'placement')];
      const finished = fieldMode ? !unsolved.length : done.includes(i);
      const status = locked ? (jumpDraft ? 'המשיכי באתגר הקפיצה' : 'אתגר קפיצה לפתיחה') :
        saved ? 'המשיכי מהשמירה' : fieldMode ?
        (finished ? 'שתי החידות נפתרו' : unsolved.length === 1 ? 'נשארה עוד חידה אחת' : 'שתי חידות מהחיים') :
        finished ? (!unsolved.length ? 'הושלם, גם החידות' : unsolved.length === 1 ? 'הושלם · נשארה חידה' : 'הושלם · נשארו 2 חידות') :
        (i > 0 && progress.placement[game.id] >= i) ? 'פתוח בזכות קפיצה' : 'דוגמה עם קפלר ואז תורך';
      const href = locked ? gameHref(game.id) + '/jump/' + (i + 1) : fiveTaskHref(game.id, i, taskMode);
      return {title:first?.title || level.title, locked, saved, finished, status, href};
    });
  }

  // The same three stations stay in view when she chooses a level and when she
  // considers a leap. `apart` says that the step to take is not one of the rows.
  function expedition(game, {screen, small, title, text, rule, start, heading, stations, current, apart, foot}) {
    const rows = stations.map((stop, i) => {
      const here = stop === current, still = here && apart;
      return '<' + (still ? 'div aria-current="step"' : 'a href="' + stop.href + '"') + ' class="fr-level"' + (here ? ' data-fr-recommended' : '') +
        ' data-fr-level="' + (i + 1) + '" data-open="' + !stop.locked + '" data-finished="' + stop.finished +
        '"><span class="fr-number" aria-label="שלב ' + (i + 1) + '">' + (i + 1) +
        '</span><span><strong>' + stop.title + '</strong><small>' + stop.status +
        '</small></span><b aria-hidden="true">' + (here && !still ? '<i class="fr-play-icon"></i>' : stop.locked ? '<i class="fr-lock"></i>' : stop.finished ? '✓' : '←') +
        '</b></' + (still ? 'div>' : 'a>');
    }).join('');
    const trace = '<svg class="fr-track" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">' +
      '<path d="M50 0 C50 27 0 23 0 50 S50 73 50 100"/><path d="M50 0 C50 27 0 23 0 50 S50 73 50 100"/></svg>';
    return '<div class="fr-road fr-detail' + (apart ? ' fr-apart' : '') + '" data-fr-screen="' + screen + '"><div class="fr-expedition" style="' +
      heroArt(game) + '"><header class="fr-game-head"><div><small>' + small + '</small><h1 tabindex="-1">' + title + '</h1><p>' + text + '</p></div>' +
      '<div class="fr-start"><p class="fr-rule">' + rule + '</p><a class="fr-primary fr-play" href="' + start.href +
      '"><b aria-hidden="true"><i class="fr-play-icon"></i></b><span><small>' + start.tip + '</small><strong>' + start.label + '</strong></span></a></div>' +
      '</header><section class="fr-detail-body"><div class="fr-section-head"><h2>' + heading + '</h2>' +
      link(gameHref(game.id) + '/free','התנסות חופשית','fr-free') + '</div><nav class="fr-levels" aria-label="שלבי המשחק">' + trace + rows +
      '</nav></section></div><footer class="fr-bottom">' + foot + '</footer></div>';
  }

  function levelsView(game) {
    const fieldMode = path[1] === 'stories';
    const open = highestFiveLevel(progress, game.id);
    const stations = stationsOf(game, fieldMode);
    const playable = stations.slice(0, open + 1);
    const saved = playable.find(stop => stop.saved);
    const next = fieldMode ? playable.find(stop => !stop.finished) || playable[0] :
      stations[suggestedChapter(progress, game)];
    // With every level done, the road goes on to the stories.
    const beyond = !fieldMode && !saved && next.finished && afterStories(progress, game);
    const suggested = saved || next;
    const rule = fieldMode ? 'שני את הדגם, בחרי משוואה וגלי איזה מספר פותר אותה.' :
      beyond ? 'פתרת את כל השלבים כאן. אפשר לחזור לכל שלב עם מספרים חדשים.' :
      open < game.levels.length - 1 ? 'פתרי בעצמך שתיים מתוך שלוש משימות כדי לפתוח את השלב הבא. מכירה את הנושא? נסי אתגר קפיצה.' :
      'כל השלבים פתוחים לך. נסי לגלות איפה עוד פוגשים את הרעיון בחידות מהחיים.';
    return expedition(game, {
      screen:'levels', small:fieldMode ? 'חידות מהחיים' : 'הדרך ל־5 יחידות', title:game.title,
      text:fieldMode ? 'בכל תחנה מחכות לך שתי חידות מהחיים.' : previews[game.id], rule,
      start:beyond ? {...beyond, tip:'הצעד הבא'} : {href:suggested.href, label:suggested.title,
        tip:saved ? 'להמשיך מהמקום ששמרת' : suggested.finished ? 'לשחק שוב' : 'כדאי להתחיל כאן'},
      heading:fieldMode ? 'בחרי חידה' : 'בחרי שלב', stations, current:!beyond && suggested, apart:Boolean(beyond),
      foot:link(backToMap(game), '→ לכל ששת המשחקים') +
        link(gameHref(game.id) + (fieldMode ? '' : '/stories'), fieldMode ? 'בחזרה לשלבי המשחק' : 'לחידות מהחיים ←','fr-free'),
    });
  }

  function jumpView(game, level) {
    const draft = progress.drafts[fiveTaskKey(game.id, level - 1, 'placement')];
    const stations = stationsOf(game, false);
    return expedition(game, {
      screen:'jump', small:game.title, title:'קפיצה לשלב ' + (level + 1), text:game.levels[level].title,
      rule:'כבר פגשת את הנושא ״' + game.levels[level - 1].title + '״? פתרי בו שלוש משימות. שתי תשובות עצמאיות נכונות יפתחו את שלב ' +
        (level + 1) + ' ואת הדרך אליו. כל מה שהשגת נשמר.',
      start:{href:fiveTaskHref(game.id, level - 1, 'placement'), tip:draft ? 'להמשיך מהמקום ששמרת' : 'שלוש משימות', label:'לאתגר הקפיצה'},
      heading:'או בחרי שלב אחר', stations, current:stations[level], apart:true,
      foot:link(gameHref(game.id), '→ לבחירת שלב'),
    });
  }

  async function openGame(route, again = false) {
    inGame = true;
    root.innerHTML = '<div class="fr-loading" role="status">טוענות את המשחק…</div>';
    const {game, level, mode} = route;
    try {
      if (route.screen === 'transfer') {
        const {mountFiveTransfer} = await import('./five-transfer.js');
        if (disposed) return;
        root.replaceChildren();
        gameDispose = mountFiveTransfer(root, api, {gameId:game.id, level, after:() => afterStories(readFive(), game),
          onExit:() => {if (!disposed) location.hash = gameHref(game.id);}});
        return;
      }
      const {mountFiveGame} = await import('./five-player.js');
      if (disposed) return;
      // Loading the player can take time; a profile sync might have arrived meanwhile.
      progress = readFive();
      if (mode === 'practice' && level > highestFiveLevel(progress, game.id)) {
        location.replace(gameHref(game.id)); return;
      }
      const draft = progress.drafts[fiveTaskKey(game.id, level, mode)];
      const attempt = draft?.attemptId || newFiveAttempt();
      const saveDraft = fiveDraftWriter(game.id,level,mode,attempt);
      const sameAccount = () => owner === (window.AstroAccounts?.scope() || 'guest');
      let finished = false, tail = Promise.resolve();
      function enqueue(write) {
        tail = tail.then(() => sameAccount() ? write() : undefined);
        return tail;
      }
      function onFinish(result) {
        if (disposed || finished || !sameAccount()) return tail;
        finished = true;
        const passed = result?.total === 3 && Number.isInteger(result.correct) && result.correct >= 2 && result.correct <= 3;
        return enqueue(() => finishFive(game.id, level, mode, attempt, passed));
      }
      function onSave(snapshot) {
        if (!snapshot || disposed || finished || !sameAccount()) return tail;
        // Stage before yielding: pagehide may be the last synchronous turn.
        tail = saveDraft(snapshot);
        return tail;
      }
      root.replaceChildren();
      const familiar=progress.completed[game.id]?.includes(level) || (progress.placement[game.id] || 0)>level;
      // Leave a finished round only after its result has been written, because
      // the next screen decides what is open from the saved progress.
      const leave = go => async () => {await tail; if (!disposed && sameAccount()) go();};
      gameDispose = mountFiveGame(root, api, {gameId:game.id, level, mode, draft, familiar, again, onSave, onFinish,
        onExit:leave(() => {location.hash = gameHref(game.id);}),
        onNext:leave(() => {location.hash = fiveTaskHref(game.id, level + 1, 'practice');}),
        onAgain:leave(() => {gameDispose?.(); gameDispose = null; openGame(route, true);})});
    } catch (error) {
      if (disposed || await recoverModule() || disposed) return;
      console.error('Could not open five-unit game', error);
      root.innerHTML = '<div class="fr-loading"><p>המשחק לא נטען.</p>' +
        '<button type="button" data-fr-retry>נסי שוב</button>' + link(gameHref(game.id), 'לבחירת שלב') + '</div>';
    }
  }

  function render() {
    if (disposed || inGame) return;
    const route = fiveRoute(path, progress);
    // The next tap opens a lab. Fetch it while she is still choosing one.
    clearTimeout(warming);
    if (route.screen !== 'game' && !navigator.connection?.saveData)
      warming = setTimeout(() => import('./five-player.js').catch(() => {}), 900);
    if (route.screen === 'game' || route.screen === 'transfer') {
      // Publish the specific location before checkout so reload/back use the same task.
      if (path[0] === 'resume') {
        location.replace(fiveTaskHref(route.game.id, route.level, route.mode)); return;
      }
      openGame(route);
      return;
    }
    disposeTrail?.();
    if (route.screen === 'map') {
      const chapters = fiveTrailState(progress);
      const chapter = route.selected || (path[0] === 'map' ? fiveGames[route.page * 3] : null);
      disposeTrail = mountFiveTrail(root, chapters, chapter, api.setNarration, practiceDue());
      speak('five-road-trail');
      return;
    }
    root.innerHTML = route.screen === 'levels' ? levelsView(route.game) : jumpView(route.game, route.level);
    const guide = path[1] === 'stories' ? 'five-road-stories' : 'five-levels';
    speak(route.screen === 'levels' ? guide : route.screen === 'jump' ? 'five-jump' : 'five-road');
  }
  function onClick(event) {
    if (event.target.closest('[data-fr-retry]')) {inGame=false;render();return;}
  }
  root.addEventListener('click', onClick);
  render();
  function dispose() {
    clearTimeout(warming);
    // A departing lab flushes the last slider or text edit before being marked inactive.
    disposeTrail?.();
    gameDispose?.();
    disposed = true;
    root.removeEventListener('click', onClick);
  }
  dispose.refreshProgress = () => {
    const next = readFive();
    if (JSON.stringify(next) === JSON.stringify(progress)) return;
    progress = next;
    if (!inGame) render();
  };
  return dispose;
}
