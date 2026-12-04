import { fiveGames } from './five-curriculum.js';
import { fiveRoadGuides } from './five-road-lines.js';
import { fiveLevelCount, fiveTaskKey, finishFive, newFiveAttempt, readFive, fiveDraftWriter, recoverFiveRuns } from './five-progress.js';

const games = new Map(fiveGames.map(game => [game.id, game]));
const images = {
  linear:'mechanics-bench', balance:'physics-lab', graph:'research-voyage',
  scale:'knowledge/invention', chance:'supply-depot', growth:'knowledge/patterns',
};
const previews = {
  linear:'מתי הרכב המהיר ידביק את מי שיצא לפניו?', balance:'כמה שוקלת קופסה סגורה?',
  graph:'איך מוצאים כתובת בעזרת שני מספרים?', scale:'אם מכפילים אורך של דגם, מה קורה לשטח?',
  chance:'איך משנים את הסיכוי לשלוף כוכב מהשק?', growth:'כמה אריחים נצטרך לדגם הבא?',
};
const art = game => './assets/' + images[game.id] + '.webp';
const link = (href, copy, cls = 'fr-link') => '<a class="' + cls + '" href="' + href + '">' + copy + '</a>';
const gameHref = id => '#five/' + id;

export function highestFiveLevel(state, gameId) {
  const completed = state.completed[gameId] || [];
  return Math.min((games.get(gameId)?.levels.length || 1) - 1, Math.max(0, state.placement[gameId] || 0, ...completed.map(n => n + 1)));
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
  if (action === 'transfer' && open) return {screen:'transfer', game, level};
  if (action === 'play' && open) return {screen:'game', game, mode:'practice', level};
  if (action === 'placement' && !open) return {screen:'game', game, mode:'placement', level:level - 1};
  if (['jump','play','transfer'].includes(action) && !open) return {screen:'jump', game, level};
  return {screen:'levels', game};
}

export function mountFiveRoad(root, api) {
  let progress = readFive();
  recoverFiveRuns().catch(() => {});
  const path = api.path || [];
  const compact = window.matchMedia('(max-width: 570px), (max-height: 490px)');
  let page = fiveRoute(path, progress).page || 0;
  let disposed = false, gameDispose, inGame = false;
  const owner = window.AstroAccounts?.scope() || 'guest';

  function speak(id) {
    const line = fiveRoadGuides.find(guide => guide.id === id);
    api.setNarration({id:line.id, speaker:line.character, text:line.text, auto:false});
  }

  function mapView() {
    const shown = compact.matches ? fiveGames.slice(page * 3, page * 3 + 3) : fiveGames;
    const total = Object.values(progress.completed).reduce((n, levels) => n + levels.length, 0);
    const cards = shown.map(game => {
      const count = progress.completed[game.id]?.length || 0;
      const level = highestFiveLevel(progress, game.id);
      const stateLabel = count ? count + ' מתוך ' + game.levels.length + ' הושלמו' : level ? 'פתוח עד שלב ' + (level + 1) : 'שלב 1 פתוח';
      return '<a class="fr-card" href="' + gameHref(game.id) + '" data-fr-game="' + game.id + '">' +
        '<img src="' + art(game) + '" alt=""><span class="fr-card-copy"><strong>' + game.title + '</strong>' +
        '<span>' + previews[game.id] + '</span><small>' + stateLabel + '</small></span><b aria-hidden="true">←</b></a>';
    }).join('');
    const pages = compact.matches ? '<div class="fr-pages" aria-label="עמודי המשחקים">' +
      '<button type="button" data-fr-page aria-controls="fr-list">' + (page ? 'לשלושה הקודמים →' : 'לשלושה הבאים ←') + '</button>' +
      '<small aria-label="עמוד ' + (page + 1) + ' מתוך 2" aria-live="polite"><bdi>' + (page + 1) + '/2</bdi></small></div>' : '';
    const summary = total ? '<span class="fr-total">' + total + ' מתוך ' + fiveLevelCount + ' שלבים הושלמו</span>' : '';
    const resume = progress.last ? link('#five/resume','המשיכי במשימה השמורה','fr-primary') : '';
    return '<div class="fr-road fr-map" data-fr-screen="map"><header class="fr-map-head"><div>' +
      '<h1 tabindex="-1">הדרך ל־5 יחידות</h1><p>בחרי שאלה שמסקרנת אותך. קפלר ידגים, ואז תקבלי חידה משלך.</p></div>' +
      '<div class="fr-map-tools">' + resume + summary + '</div></header>' +
      '<div class="fr-map-list" id="fr-list">' + cards + '</div><footer class="fr-bottom">' +
      link('./math.html','→ לכוכבי החידות') + pages + '</footer></div>';
  }

  function levelsView(game) {
    const open = highestFiveLevel(progress, game.id);
    const done = progress.completed[game.id] || [];
    const rows = game.levels.map((level, i) => {
      const locked = i > open;
      const mode = locked ? 'jump' : 'play';
      const practice = progress.drafts[fiveTaskKey(game.id, i, 'practice')];
      const jumpDraft = locked && progress.drafts[fiveTaskKey(game.id, i - 1, 'placement')];
      const status = locked ? (jumpDraft ? 'המשיכי באתגר הקפיצה' : 'אתגר קפיצה לפתיחה') :
        practice ? 'המשיכי מהשמירה' : done.includes(i) ? 'הושלם · שחקי שוב' :
        i > 0 && (progress.placement[game.id] || 0) >= i ? 'פתוח בזכות קפיצה' : 'דוגמה עם קפלר ואז תורך';
      return '<a class="fr-level" data-fr-level="' + (i + 1) + '" data-open="' + !locked + '" href="' +
        gameHref(game.id) + '/' + mode + '/' + (i + 1) + '"><span class="fr-number" aria-label="שלב ' +
        (i + 1) + '">' + (i + 1) + '</span><span><strong>' + level.title + '</strong><small>' + status +
        '</small></span><b aria-hidden="true">←</b></a>';
    }).join('');
    return '<div class="fr-road fr-detail" data-fr-screen="levels"><header class="fr-game-head" style="--fr-art:url(' +
      art(game) + ')"><div><h1 tabindex="-1">' + game.title + '</h1><p>' + previews[game.id] +
      '</p></div></header><section class="fr-detail-body"><div class="fr-section-head"><h2>בחרי שלב</h2>' +
      link(gameHref(game.id) + '/free','התנסות חופשית','fr-free') + '</div><div class="fr-levels">' + rows +
      '</div><p class="fr-rule">שתי תשובות נכונות מתוך שלוש פותחות את השלב הבא. אפשר גם לקפוץ לשלב מתקדם.</p></section>' +
      '<footer class="fr-bottom">' + link(backToMap(game), '→ לכל ששת המשחקים') + '</footer></div>';
  }

  function backToMap(game) {
    return compact.matches && fiveGames.indexOf(game) >= 3 ? '#five/map/2' : '#five';
  }

  function jumpView(game, level) {
    const draft = progress.drafts[fiveTaskKey(game.id, level - 1, 'placement')];
    return '<div class="fr-road fr-jump" data-fr-screen="jump"><header class="fr-game-head" style="--fr-art:url(' +
      art(game) + ')"><div><small>' + game.title + '</small><h1 tabindex="-1">קפיצה לשלב ' + (level + 1) +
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
    speak(route.screen === 'levels' ? 'five-levels' : route.screen === 'jump' ? 'five-jump' : 'five-road');
  }
  function onClick(event) {
    if (event.target.closest('[data-fr-retry]')) {inGame=false;render();return;}
    if (!event.target.closest('[data-fr-page]')) return;
    page = 1 - page;
    root.innerHTML = mapView();
    root.querySelector('[data-fr-game]')?.focus({preventScroll:true});
  }
  root.addEventListener('click', onClick);
  compact.addEventListener('change', render);
  render();
  function dispose() {
    // A departing lab flushes the last slider or text edit before being marked inactive.
    gameDispose?.();
    disposed = true;
    compact.removeEventListener('change', render);
    root.removeEventListener('click', onClick);
  }
  dispose.refreshProgress = () => { progress = readFive(); if (!inGame) render(); };
  return dispose;
}
