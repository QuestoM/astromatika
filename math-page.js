// The map of the four planets. It loads the learner's saved flights, offers one
// next step, and is the only place that writes math progress.
import { activeFlight, flightTitle, launchMission, planetArt, routeName, worldNames } from './math-flight.js';
import { icon } from './math-drawing.js';
import { showBadges, showExam, showPilot, showWorld } from './math-panels.js';
import { replaySeed } from './math-puzzles.js';
import { afterStage, allStages, blank, dailyState, dateKey, draftKey, draftMarker, mostRecentDraft, nextMission, normalizeStats,
  questionNumber, routeProgress, stageNames, stagesDone, storeKey } from './math-progress.js';

const descriptions = ['גלי איזה מספר מגיע בתור.', 'פענחי את שפת הסימנים.', 'חשפי את החוק שמסתתר במכונה.', 'עקבי אחרי החצים בין המספרים.'];
const fieldDescriptions = ['שחזרי שידור שנקטע.', 'הפעילי פקודות וגלי מה יופיע על הצג.', 'חשבי כמה דגימות יֵצאו מהמכונה.', 'נווטי את רכב הירח בין התחנות.'];

let initialized = false;
function startWhenVerified() {
  if (initialized || !window.AstroAccounts?.readyToPlay()) return;
  initialized = true;
  initializeMath();
}
window.addEventListener('academy-access-changed', startWhenVerified);
startWhenVerified();

function initializeMath() {
  const $ = id => document.getElementById(id);
  window.AstroVoice.setNarration({ id: 'math-map', speaker: 'kepler' });
  for (const element of document.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon, 22);

  // ---- Saved progress ----------------------------------------------------
  const newId = () => globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random();
  function accountStore() {
    const api = window.AstroAccounts;
    return location.protocol !== 'file:' && typeof api?.load === 'function' &&
      typeof api.save === 'function' && typeof api.scope === 'function' ? api : null;
  }
  const scope = () => accountStore()?.scope() || 'guest';
  let visibleScope = scope(), scopeEpoch = 0, switching = false, flight = null;
  let temporary = false, sessionStats = blank(), deferredEntry = null;
  const restoring = () => accountStore()?.status?.().restoring === true;
  const notice = $('math-save-notice');
  function tell(message) {
    notice.textContent = message;
    notice.hidden = false;
  }
  function waitingForProfile(action) {
    if (!window.AstroAccounts?.readyToPlay()) return true;
    if (!restoring()) return false;
    if (action) deferredEntry = action;
    tell('ההתקדמות שלך נטענת מהחשבון.');
    return true;
  }
  const temporaryNotice = () => tell('ההתקדמות נשמרת זמנית בעמוד הזה.');
  function storageUnavailable() {
    temporary = true;
    temporaryNotice();
  }
  function loadStats() {
    if (temporary) return sessionStats;
    const api = accountStore();
    let raw;
    try {
      raw = api ? api.load(storeKey) : localStorage.getItem(storeKey);
      if (api?.available?.() === false && visibleScope === 'guest') temporaryNotice();
    } catch {
      storageUnavailable();
      return sessionStats;
    }
    try {
      sessionStats = normalizeStats(api ? raw : JSON.parse(raw));
    } catch {
      sessionStats = blank();
    }
    return sessionStats;
  }
  let stats = loadStats();
  function save() {
    sessionStats = stats;
    if (temporary) return;
    try {
      const api = accountStore();
      if (api) api.save(storeKey, stats);
      else localStorage.setItem(storeKey, JSON.stringify(stats));
    } catch {
      storageUnavailable();
    }
  }
  function rememberMathTrack() {
    if (temporary) return;
    const key = 'astromatika.station.v1', api = accountStore();
    try {
      const prior = (api ? api.load(key) : JSON.parse(localStorage.getItem(key))) || {};
      if (prior.track === 'math') return;
      const next = { ...prior, track: 'math' };
      if (api) api.save(key, next);
      else localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // The current flight checkpoint remains usable if the optional home shortcut cannot be stored.
    }
  }

  // ---- Flights -----------------------------------------------------------
  function dismissFlight(binding) {
    if (flight !== binding) return;
    flight = null;
    const dialog = activeFlight();
    if (dialog?.open) dialog.close();
    else if (dialog) queueMicrotask(() => { if (dialog.open) dialog.close(); });
    if (!temporary && !switching && visibleScope === scope()) tell('המשימה עודכנה. ההתקדמות האחרונה מופיעה במפה.');
  }
  function start(world = 0, level = 0, mode = 'practice', field = false, previousSeed) {
    if (switching || waitingForProfile(() => start(world, level, mode, field, previousSeed))) return;
    if (visibleScope !== scope()) { changedScope(); return; }
    if (activeFlight()?.open) { activeFlight().focus(); return; }
    if (!temporary) notice.hidden = true;
    stats = loadStats();
    const day = dateKey();
    const key = draftKey(world, level, mode, field);
    const savedDraft = stats.drafts[key];
    const draft = mode === 'daily' && savedDraft?.day !== day ? null : savedDraft;
    const candidate = mode === 'daily' ? Number(day.replaceAll('-', '')) : Math.floor(Math.random() * 2147483647);
    const seed = draft?.seed ?? (previousSeed == null ? candidate : replaySeed(world, level, field, previousSeed, candidate));
    const id = draft?.id || newId();
    const binding = { scope: visibleScope, epoch: scopeEpoch, key, marker: draftMarker(savedDraft), finished: false };
    flight = binding;
    const current = () => binding.scope === scope() && binding.epoch === scopeEpoch;
    let entranceRecorded = false;
    function unchanged() {
      if (switching || restoring() || flight !== binding || binding.epoch !== scopeEpoch) return false;
      if (binding.scope !== scope()) { changedScope(); return false; }
      stats = loadStats();
      if (stats.awards[id] || draftMarker(stats.drafts[key]) !== binding.marker) {
        dismissFlight(binding);
        refresh();
        return false;
      }
      return true;
    }
    launchMission({ world, level, mode, field, seed, draft, sound: stats.sound,
      firstCompletion: !stats.completed[key],
      replay() {
        if (current()) start(world, level, mode, field, seed);
      },
      onward() {
        const stage = afterStage(stats, { world, level, field });
        return stage && { ...stage, start() { if (current()) start(stage.world, stage.level, 'practice', stage.field); } };
      },
      onCheckpoint(snapshot) {
        if (!unchanged()) return false;
        if (!entranceRecorded) { entranceRecorded = true; rememberMathTrack(); }
        const next = { id, seed, day: draft?.day || day, ...snapshot };
        const marker = draftMarker(next);
        if (marker === binding.marker) return true;
        next.updatedAt = Date.now();
        stats.drafts[key] = next;
        stats.lastMission = key;
        binding.marker = marker;
        save();
        return true;
      },
      onFinish(result) {
        if (!unchanged() || stats.drafts[key]?.id !== id) return false;
        const awardPostcard = window.AstroPostcards?.watchPostcards('thinking', storeKey);
        binding.finished = true;
        stats.awards[id] = { score: result.score, mode, day, ...(mode === 'practice' ? { levelKey: key } : {}) };
        delete stats.drafts[key];
        stats.lastMission = mostRecentDraft(stats);
        stats.xp += result.score;
        stats.missions++;
        if (mode === 'practice') stats.completed[key] = true;
        if (mode === 'exam') stats.exams++;
        if (mode === 'daily') stats.dailyDate = day;
        if (awardPostcard) awardPostcard(stats, save);
        else save();
        refresh();
        return true;
      },
      onExit() {
        if (flight === binding) flight = null;
        if (!switching && visibleScope === scope()) { stats = loadStats(); refresh(); }
      },
    });
  }
  const examQuestion = () => stats.drafts.exam ? questionNumber(stats.drafts.exam, 'exam') : 0;
  const openExam = () => showExam(() => start(0, 0, 'exam'), examQuestion());
  function playNext() {
    if (waitingForProfile(playNext)) return;
    stats = loadStats();
    const next = nextMission(stats);
    if (next.kind === 'exam') openExam();
    else start(next.world, next.level, next.mode, next.field);
  }
  function openWorld(world) {
    if (waitingForProfile(() => openWorld(world))) return;
    showWorld(world, stats, (level, field) => start(world, level, 'practice', field));
  }
  function toggleSound() {
    if (switching || waitingForProfile()) return stats.sound;
    if (visibleScope !== scope()) { changedScope(); return stats.sound; }
    stats = loadStats();
    stats.sound = !stats.sound;
    save();
    return stats.sound;
  }
  const openPilot = () => showPilot(stats, toggleSound, temporary ? 'ההתקדמות נשמרת זמנית בעמוד הזה.' :
    visibleScope === 'guest' ? 'ההתקדמות שלך נשמרת בדפדפן הזה.' : 'ההתקדמות שלך נשמרת בחשבון שלך, ותופיע גם במכשיר אחר.');

  // ---- The map -------------------------------------------------------------
  function heroText(next) {
    if (next.kind === 'exam') return { tag: 'כל השלבים הושלמו', title: 'טיסת מבחן', line: 'שמונה חידות מכל הכוכבים, בלי רמזים.', action: 'לטיסת המבחן' };
    const title = flightTitle(next);
    const stage = next.mode === 'practice' ? routeName(next.field) + ', שלב ' + (next.level + 1) + ': ' + stageNames[next.level] + '. ' : '';
    if (next.kind === 'resume') return { tag: 'עצרת באמצע', title, line: stage + 'מחכה לך חידה ' + next.question + ' מתוך ' + (next.mode === 'exam' ? 8 : 5) + '.', action: 'המשיכי מחידה ' + next.question };
    return { tag: next.kind === 'first' ? 'מתחילות כאן' : 'המשימה הבאה', title: next.field ? title : worldNames[next.world],
      line: stage + (next.field ? fieldDescriptions : descriptions)[next.world], action: next.kind === 'first' ? 'לחידה הראשונה' : 'לשחק' };
  }
  const route = (name, progress) => {
    const done = progress.filter(Boolean).length;
    return `<span class="world-route${done === progress.length ? ' is-full' : ''}"><span>${name}</span><i aria-hidden="true">${progress.map(stage => `<b class="${stage ? 'is-done' : ''}"></b>`).join('')}</i></span>`;
  };
  function refresh() {
    waitingForProfile();
    const next = nextMission(stats), hero = heroText(next);
    $('hero-tag').textContent = hero.tag;
    $('hero-title').textContent = hero.title;
    $('hero-line').textContent = hero.line;
    $('launch-label').textContent = hero.action;
    $('worlds').innerHTML = worldNames.map((name, i) => {
      const classic = routeProgress(stats, i, false), field = routeProgress(stats, i, true);
      const count = progress => progress.filter(Boolean).length + ' מתוך ' + progress.length + ' שלבים הושלמו';
      const here = next.mode === 'practice' && next.world === i ? next.kind === 'resume' ? 'עצרת כאן' : 'הבא בתור' : '';
      return `<button type="button" class="world" data-world="${i}" ${here ? 'data-here' : ''}
        aria-label="${name}${here ? ', ' + here : ''}, חידות הכוכב ${count(classic)}, משימת שטח ${count(field)}">
        <img src="${planetArt[i]}" alt="" width="720" height="360">
        ${here ? `<span class="world-here">${here}</span>` : ''}
        <span class="world-copy"><strong class="world-name">${name}</strong><span class="world-desc">${descriptions[i]}</span>
          <span class="world-routes">${route('חידות', classic)}${route('שטח', field)}</span></span></button>`;
    }).join('');
    const done = stagesDone(stats), total = allStages().length;
    $('world-progress').textContent = done + ' מתוך ' + total + ' שלבים';
    $('world-meter').value = done;
    $('world-meter').max = total;
    $('xp').textContent = stats.xp.toLocaleString('he-IL') + ' XP';
    const daily = dailyState(stats);
    $('daily-status').textContent = daily.kind === 'open' ? 'עצרת בחידה ' + daily.question : daily.kind === 'done' ? 'פתרת היום. מחר יש חדשות' : '5 חידות חדשות להיום';
    document.querySelector('[data-go="daily"]').dataset.state = daily.kind;
    $('exam-status').textContent = examQuestion() ? 'עצרת בחידה ' + examQuestion() : '8 חידות בלי רמזים';
    $('daily').title = daily.kind === 'done' ? 'הושלם היום. אפשר לשחק שוב' : 'חמש חידות חדשות בכל יום';
  }

  const playDaily = () => start(0, 0, 'daily');
  for (const element of document.querySelectorAll('[data-pilot]')) element.addEventListener('click', openPilot);
  $('badges').addEventListener('click', () => showBadges(stats));
  $('exam').addEventListener('click', openExam);
  $('daily').addEventListener('click', playDaily);
  $('launch').addEventListener('click', playNext);
  document.querySelector('[data-go="daily"]').addEventListener('click', playDaily);
  document.querySelector('[data-go="exam"]').addEventListener('click', openExam);
  $('worlds').addEventListener('click', event => {
    const button = event.target.closest('[data-world]');
    if (button) openWorld(Number(button.dataset.world));
  });

  // ---- Accounts and other tabs -------------------------------------------
  function closeMathViews() {
    flight = null;
    for (const dialog of document.querySelectorAll('dialog.flight-dialog[open], dialog.astro-panel[open]')) dialog.close();
  }
  function changedScope() {
    scopeEpoch++;
    closeMathViews();
    visibleScope = scope();
    switching = false;
    temporary = false;
    sessionStats = blank();
    notice.hidden = true;
    if (!window.AstroAccounts.readyToPlay()) return;
    stats = loadStats();
    refresh();
    if (!restoring() && deferredEntry) {
      const enter = deferredEntry;
      deferredEntry = null;
      enter();
    }
  }
  function refreshFromStore() {
    if (switching || !window.AstroAccounts.readyToPlay()) return;
    if (scope() !== visibleScope) { changedScope(); return; }
    stats = loadStats();
    if (flight && !flight.finished && draftMarker(stats.drafts[flight.key]) !== flight.marker) dismissFlight(flight);
    refresh();
  }
  // A cached page can start before the account adapter has finished initializing.
  if (location.protocol !== 'file:') {
    window.addEventListener('academy-account-changing', () => {
      deferredEntry = null;
      switching = true;
      scopeEpoch++;
      closeMathViews();
    });
    window.addEventListener('academy-account-changed', () => {
      if (switching || visibleScope !== scope()) changedScope();
    });
    window.addEventListener('academy-progress-updated', event => {
      if (event.detail?.keys && !event.detail.keys.includes(storeKey)) return;
      refreshFromStore();
    });
  }
  window.addEventListener('storage', event => {
    if (event.key === storeKey || event.key === null) refreshFromStore();
  });
  window.addEventListener('stationstorageerror', () => {
    if (visibleScope === 'guest') temporaryNotice();
  });
  window.addEventListener('pageshow', refreshFromStore);
  refresh();

  function enterRequested() {
    const query = new URLSearchParams(location.search), world = query.get('world');
    if (world !== null && /^[0-3]$/.test(world)) { openWorld(Number(world)); return; }
    switch (query.get('mode')) {
      case 'daily': playDaily(); break;
      case 'resume': playNext(); break;
      case 'exam': openExam(); break;
      case 'badges': showBadges(stats); break;
      case 'pilot': openPilot(); break;
    }
  }
  enterRequested();
  window.addEventListener('academy-access-changed', () => {
    if (window.AstroAccounts.readyToPlay()) {
      changedScope();
      enterRequested();
    } else {
      closeMathViews();
      $('worlds').replaceChildren();
    }
  });
}
