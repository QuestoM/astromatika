import { fiveGames } from './five-curriculum.js';
import { transferProblems } from './math-transfer-lines.js';
import { fiveRoadGuides } from './five-road-lines.js';
import { fiveLevelCount, fiveTaskKey, finishFive, newFiveAttempt, readFive, fiveDraftWriter, recoverFiveRuns } from './five-progress.js';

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

export function highestFiveLevel(state, gameId) {
  const completed = state.completed[gameId] || [];
  return Math.min((games.get(gameId)?.levels.length || 1) - 1, Math.max(0, state.placement[gameId] || 0, ...completed.map(n => n + 1)));
}

// Resume the most recent playable draft, including a checkpoint continued on another device.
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
    fiveGames.find(hasNext) || fiveGames[0];
  const level = suggestedChapter(state, game);
  return {game, level, mode:'practice', href:fiveTaskHref(game.id, level, 'practice'), resume:false};
}

function suggestedChapter(state, game) {
  const open = highestFiveLevel(state, game.id);
  const done = state.completed[game.id] || [];
  if (!done.includes(open)) return open;
  return Math.max(0, game.levels.findIndex((_, level) => level <= open && !done.includes(level)));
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
  if (id === 'map' && action === '2') return { screen:'map', page:1 };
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

export function mountFiveRoad(root, api) {
  let progress = readFive();
  recoverFiveRuns().catch(() => {});
  const path = api.path || [];
  let page = fiveRoute(path, progress).page || 0;
  let disposed = false, gameDispose, inGame = false;
  const owner = window.AstroAccounts?.scope() || 'guest';

  function speak(id) {
    const line = fiveRoadGuides.find(guide => guide.id === id);
    api.setNarration({id:line.id, speaker:line.character, text:line.text, auto:false});
  }

  function mapView() {
    const shown = fiveGames.slice(page * 3, page * 3 + 3);
    const next = nextFiveTask(progress);
    const total = Object.values(progress.completed).reduce((n, levels) => n + levels.length, 0);
    const cards = shown.map(game => {
      const count = progress.completed[game.id]?.length || 0;
      const level = highestFiveLevel(progress, game.id);
      const stateLabel = count ? count + ' מתוך ' + game.levels.length + ' הושלמו' : level ? 'פתוח עד שלב ' + (level + 1) : '';
      return '<a class="fr-card" href="' + gameHref(game.id) + '" data-fr-game="' + game.id + '">' +
        '<img src="' + art(game) + '" alt=""><span class="fr-card-copy"><strong>' + game.title + '</strong>' +
        '<span>' + previews[game.id] + '</span>' + (stateLabel ? '<small>' + stateLabel + '</small>' : '') +
        '</span><b aria-hidden="true">←</b></a>';
    }).join('');
    const pages = '<div class="fr-pages" aria-label="עמודי המשחקים">' +
      '<button type="button" data-fr-page aria-controls="fr-list">' + (page ? 'לשלושה הקודמים →' : 'לשלושה הבאים ←') + '</button>' +
      '<small aria-label="עמוד ' + (page + 1) + ' מתוך 2" aria-live="polite"><bdi>' + (page + 1) + '/2</bdi></small></div>';
    const summary = total ? '<span class="fr-total">' + total + ' מתוך ' + fiveLevelCount + ' שלבים הושלמו</span>' : '';
    const action = next.resume ? 'המשיכי' : total === fiveLevelCount ? 'שחקי שוב' : 'שחקי';
    const detail = next.mode === 'free' ? 'התנסות חופשית' :
      next.mode === 'placement' ? 'אתגר קפיצה' : next.screen === 'transfer' ? 'משימה מהחיים' : next.game.levels[next.level].title;
    const play = '<a class="fr-primary fr-play" data-fr-play href="' + next.href + '">' +
      '<b aria-hidden="true"><i class="fr-play-icon"></i></b><span><strong>' + action + ' · ' + next.game.title + '</strong><small>' + detail + '</small></span></a>';
    return '<div class="fr-road fr-map" data-fr-screen="map"><header class="fr-map-head" style="' + heroArt(next.game) + '"><div>' +
      '<h1 tabindex="-1">הדרך ל־5 יחידות</h1><p>' + previews[next.game.id] + '</p></div>' +
      '<div class="fr-map-tools">' + play + summary + '</div></header>' +
      '<section class="fr-destinations" aria-labelledby="fr-routes"><div class="fr-section-head"><h2 id="fr-routes">בחרי משחק</h2>' + pages +
      '</div><div class="fr-map-list" id="fr-list">' + cards + '</div></section><footer class="fr-bottom">' +
      link('./math.html','→ לכוכבי החידות') + '</footer></div>';
  }

  function levelsView(game) {
    const fieldMode = path[1] === 'stories';
    const open = highestFiveLevel(progress, game.id);
    const done = progress.completed[game.id] || [];
    const taskMode = fieldMode ? 'transfer' : 'practice';
    const stations = game.levels.map((level, i) => {
      const locked = i > open;
      const practice = progress.drafts[fiveTaskKey(game.id, i, taskMode)];
      const stories = fieldMode ? transferProblems.filter(story => story.game === game.id && story.level === i) : [];
      const unsolved = stories.filter(story => !progress.transfers.includes([game.id, i, story.index].join('/')));
      const first = stories[practice?.index] || unsolved[0] || stories[0];
      const jumpDraft = locked && progress.drafts[fiveTaskKey(game.id, i - 1, 'placement')];
      const finished = fieldMode ? !unsolved.length : done.includes(i);
      const status = locked ? (jumpDraft ? 'המשיכי באתגר הקפיצה' : 'אתגר קפיצה לפתיחה') :
        practice ? 'המשיכי מהשמירה' : finished ? 'הושלם · שחקי שוב' :
        fieldMode ? (unsolved.length === 1 ? 'נשארה עוד חידה אחת' : 'שתי חידות מהחיים') :
        (i > 0 && progress.placement[game.id] >= i) ? 'פתוח בזכות קפיצה' : 'דוגמה עם קפלר ואז תורך';
      const href = locked ? gameHref(game.id) + '/jump/' + (i + 1) : fiveTaskHref(game.id, i, taskMode);
      return {title:first?.title || level.title, locked, practice, finished, status, href};
    });
    const playable = stations.slice(0, open + 1);
    const saved = playable.find(stop => stop.practice);
    const next = fieldMode ? playable.find(stop => !stop.finished) || playable[0] :
      stations[suggestedChapter(progress, game)];
    const suggested = saved || next;
    const rows = stations.map(({title, locked, finished, status, href}, i) => {
      const current = stations[i] === suggested;
      return '<a class="fr-level"' + (current ? ' data-fr-recommended' : '') + ' data-fr-level="' + (i + 1) +
        '" data-open="' + !locked + '" data-finished="' + finished + '" href="' + href +
        '"><span class="fr-number" aria-label="שלב ' + (i + 1) + '">' + (i + 1) +
        '</span><span><strong>' + title + '</strong><small>' + status +
        '</small></span><b aria-hidden="true">' + (current ? '<i class="fr-play-icon"></i>' : locked ? '<i class="fr-lock"></i>' : finished ? '✓' : '←') + '</b></a>';
    }).join('');
    const trace = '<svg class="fr-track" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">' +
      '<path d="M50 0 C50 27 0 23 0 50 S50 73 50 100"/><path d="M50 0 C50 27 0 23 0 50 S50 73 50 100"/></svg>';
    const rule = fieldMode ? 'שני את הדגם, בחרי משוואה וגלי איזה מספר פותר אותה.' :
      open < game.levels.length - 1 ? 'פתרי בעצמך שתיים מתוך שלוש משימות כדי לפתוח את השלב הבא. מכירה את הנושא? נסי אתגר קפיצה.' :
      'כל השלבים פתוחים לך. נסי לגלות איפה עוד פוגשים את הרעיון בחידות מהחיים.';
    const tip = saved ? 'להמשיך מהמקום ששמרת' : suggested.finished ? 'לשחק שוב' : 'כדאי להתחיל כאן';
    const prompt = fieldMode ? 'בכל תחנה מחכות לך שתי חידות מהחיים.' : previews[game.id];
    return '<div class="fr-road fr-detail" data-fr-screen="levels"><div class="fr-expedition" style="' +
      heroArt(game) + '"><header class="fr-game-head"><div><small>' + (fieldMode ? 'חידות מהחיים' : 'הדרך ל־5 יחידות') +
      '</small><h1 tabindex="-1">' + game.title + '</h1><p>' + prompt + '</p></div>' +
      '<div class="fr-start"><p class="fr-rule">' + rule + '</p><a class="fr-primary fr-play" href="' + suggested.href +
      '"><b aria-hidden="true"><i class="fr-play-icon"></i></b><span><small>' + tip + '</small><strong>' + suggested.title + '</strong></span></a></div>' +
      '</header><section class="fr-detail-body"><div class="fr-section-head"><h2>בחרי שלב</h2>' +
      link(gameHref(game.id) + '/free','התנסות חופשית','fr-free') + '</div><nav class="fr-levels" aria-label="שלבי המשחק">' + trace + rows +
      '</nav></section></div><footer class="fr-bottom">' + link(backToMap(game), '→ לכל ששת המשחקים') +
      link(gameHref(game.id) + (fieldMode ? '' : '/stories'), fieldMode ? 'בחזרה לשלבי המשחק' : 'לחידות מהחיים ←','fr-free') + '</footer></div>';
  }

  function backToMap(game) {
    return fiveGames.indexOf(game) >= 3 ? '#five/map/2' : '#five';
  }

  function jumpView(game, level) {
    const draft = progress.drafts[fiveTaskKey(game.id, level - 1, 'placement')];
    return '<div class="fr-road fr-jump" data-fr-screen="jump"><header class="fr-game-head" style="' +
      heroArt(game) + '"><div><small>' + game.title + '</small><h1 tabindex="-1">קפיצה לשלב ' + (level + 1) +
      '</h1><p>' + game.levels[level].title + '</p></div></header><section class="fr-jump-body"><h2>כבר פגשת את הרעיון?</h2>' +
      '<p>נסי שלוש משימות בנושא ״' + game.levels[level - 1].title + '״. שתי תשובות עצמאיות נכונות יפתחו לך את שלב ' +
      (level + 1) + ' ואת הדרך אליו.</p><p>כל השלבים והכוכבים שכבר השגת נשמרים, ואפשר לנסות שוב.</p>' +
      link(fiveTaskHref(game.id, level - 1, 'placement'),draft?'המשיכי באתגר השמור':'לאתגר הקפיצה','fr-primary') +
      '</section><footer class="fr-bottom">' + link(gameHref(game.id), '→ לבחירת שלב') + '</footer></div>';
  }

  async function openGame(route) {
    inGame = true;
    root.innerHTML = '<div class="fr-loading" role="status">טוענות את המשחק…</div>';
    const {game, level, mode} = route;
    try {
      if (route.screen === 'transfer') {
        const {mountFiveTransfer} = await import('./five-transfer.js');
        if (disposed) return;
        root.replaceChildren();
        gameDispose = mountFiveTransfer(root, api, {gameId:game.id, level, onExit:() => {
          if (!disposed) location.hash = gameHref(game.id);
        }});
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
      gameDispose = mountFiveGame(root, api, {gameId:game.id, level, mode, draft, familiar, onSave, onFinish,
        onExit:async () => {await tail; if (!disposed && sameAccount()) location.hash = gameHref(game.id);}});
    } catch (error) {
      if (disposed) return;
      console.error('Could not open five-unit game', error);
      root.innerHTML = '<div class="fr-loading"><p>המשחק לא נטען.</p>' +
        '<button type="button" data-fr-retry>נסי שוב</button>' + link(gameHref(game.id), 'לבחירת שלב') + '</div>';
    }
  }

  function render() {
    if (disposed || inGame) return;
    const route = fiveRoute(path, progress);
    if (route.screen === 'game' || route.screen === 'transfer') {
      // Publish the specific location before checkout so reload/back use the same task.
      if (path[0] === 'resume') {
        location.replace(fiveTaskHref(route.game.id, route.level, route.mode)); return;
      }
      openGame(route);
      return;
    }
    root.innerHTML = route.screen === 'levels' ? levelsView(route.game) :
      route.screen === 'jump' ? jumpView(route.game, route.level) : mapView();
    const guide = path[1] === 'stories' ? 'five-road-stories' : 'five-levels';
    speak(route.screen === 'levels' ? guide : route.screen === 'jump' ? 'five-jump' : 'five-road');
  }
  function onClick(event) {
    if (event.target.closest('[data-fr-retry]')) {inGame=false;render();return;}
    if (!event.target.closest('[data-fr-page]')) return;
    page = 1 - page;
    root.innerHTML = mapView();
    root.querySelector('[data-fr-game]')?.focus({preventScroll:true});
  }
  root.addEventListener('click', onClick);
  render();
  function dispose() {
    // A departing lab flushes the last slider or text edit before being marked inactive.
    gameDispose?.();
    disposed = true;
    root.removeEventListener('click', onClick);
  }
  dispose.refreshProgress = () => { progress = readFive(); if (!inGame) render(); };
  return dispose;
}
