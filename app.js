import { watchPostcards, resultPostcard, openPostcard } from './passport-cue.js';
import './viewport.js';
import { assetUrl } from './asset-url.js';
import { loadingScreen } from './loading-screen.js';
import { recoverModule } from './module-recovery.js';
import { warmLater, warmOnIntent } from './warm-up.js';
import { mapSelection, rememberReading } from './game-map.js';
import './middot-context.js';
import { areas, tracks, catalogRoute } from './catalog.js';
import { load, save, hasStorage } from './storage.js';
import { icon } from './icons.js';
import { knowledgeKey } from './knowledge-progress.js';
import { fiveKey } from './five-progress.js';
import { timesKey } from './times-progress.js';
import { secretKey } from './secret-progress.js';
import { rememberTrack } from './trail-store.js';
import { localDay } from './daily-trail.js';
import { library as dialogueStories } from './dialogue-catalog.js';
import { home, areaView, library, journalEntries, logbook, passportView, gamePath, lastKey, fitDeck } from './views.js';

let welcomedScope;
let mapDay = '';
const arcadeCards = {
  sky:{title:'מרוץ העננים', art:'arcade-sky.webp'},
  cat:{title:'חתולה על הגגות', art:'arcade-cat.webp'},
  reef:{title:'סודות השונית', art:'arcade-reef.webp'},
};
const main = document.querySelector('#content');
const styles = new Map();
let current = '',
  dispose,
  generation = 0;
let discardOutgoing = false;
document.querySelectorAll('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});
function updateNote() {
  document.body.classList.toggle('temporary-store', !hasStorage());
  const account = window.AstroAccounts?.status();
  const cloudMessage = {
    checking: 'בודקת את החשבון',
    pending: 'נשמר במכשיר · ממתין לסנכרון',
    saving: 'מסנכרנת לחשבון…',
    saved: 'ההתקדמות מסונכרנת לחשבון',
    partial: 'חלק מההתקדמות ממתין לסנכרון במכשיר הזה',
    offline: 'נשמר במכשיר · הסנכרון יתחדש בחיבור',
    reauth: 'נדרשת כניסה מחדש לסנכרון',
  };
  let note = account?.user
    ? cloudMessage[account.sync] || 'החשבון מחובר'
    : 'נדרשת כניסה לחשבון';
  if (!hasStorage()) {
    note = 'האחסון חסום. ההתקדמות זמינה עד היציאה מהדף.';
    if (account?.user) {
      note =
        account.sync === 'saved'
          ? 'ההתקדמות מסונכרנת לחשבון. האחסון במכשיר חסום.'
          : 'האחסון במכשיר חסום. שינויים שטרם סונכרנו זמינים בעמוד הזה בלבד.';
    }
  }
  document.querySelector('#save-note').innerHTML = icon('save') + note;
}
function styleFor(id) {
  if (!styles.has(id)) {
    const link = document.createElement('link');
    const ready = new Promise((resolve, reject) => {
      link.onload = resolve;
      link.onerror = () => {
        styles.delete(id);
        link.remove();
        reject(new Error('stylesheet'));
      };
    });
    link.rel = 'stylesheet';
    link.href = assetUrl(id + '.css');
    styles.set(id, ready);
    document.head.append(link);
  }
  return styles.get(id);
}
function sectionFocus(target) {
  target?.focus({ preventScroll: true });
}
async function render() {
  const serial = ++generation;
  if (!window.AstroAccounts?.readyToPlay()) {
    clearMounted(true);
    current = '';
    main.replaceChildren();
    document.body.classList.remove('playing', 'flight-deck');
    return;
  }
  const hash = location.hash.slice(1) || 'home';
  const id = hash.split('/')[0];
  const arcade = id === 'arcade';
  const game = arcade && hash.split('/')[1];
  if (arcade && !['sky','cat','reef'].includes(game)) {
    location.replace('#home/arcade');
    return;
  }
  const reading = id === 'comics' || id === 'dialogue';
  const track = Object.hasOwn(tracks, id) && tracks[id].loader ? tracks[id] : null;
  const moving = !!current && current !== hash;
  if (dispose) {
    dispose();
    dispose = undefined;
  }
  current = hash;
  const area = id === 'area' ? catalogRoute(hash.split('/')) : null;
  if (area?.destination) {
    location.replace(area.destination);
    return;
  }
  main.dataset.view = arcade ? 'arcade' : track ? 'game' : 'map';
  document.body.classList.toggle('flight-deck', ['home', 'map', 'content', 'games', 'area', 'log', 'parents', 'passport'].includes(id));
  main.classList.toggle('fr-main', id === 'five');
  main.classList.toggle('kn-main', id === 'knowledge');
  main.classList.toggle('sc-main', track?.style === 'science');
  document.body.classList.toggle('playing', !!track || arcade);
  const atlasRoute = id === 'log' && hash.split('/')[1] === 'atlas';
  const title = atlasRoute ? 'אטלס המסעות שלי' : track?.title || area?.node.title || (id === 'passport' ? 'דרכון התגליות' : id === 'log' ? 'יומן הטיסה' : id === 'parents' ? 'דף להורים' : id === 'games' ? 'חיפוש משחק' : 'מפת האקדמיה');
  document.title = 'משחוק · ' + title;
  const headerContext = area ? hash.split('/')[1] : id;
  const lastTrack = load(lastKey).track;
  const saved = Object.hasOwn(tracks, lastTrack) ? tracks[lastTrack] : null;
  const savedState = saved ? load(saved.storage) : {};
  const resume = saved?.summary(savedState).resume
    ? {
        label: 'המשיכי במשימה השמורה · ' + saved.title,
        href:
          lastTrack === 'math'
            ? './math.html?mode=resume'
            : saved.resumeHref?.(savedState) || saved.href,
        track: lastTrack,
      }
    : null;
  document.querySelector('academy-header').setContext(headerContext, resume);
  const areaId = area?.area.id || track?.area || (['morse','typing'].includes(id) ? 'skills' : null);
  const map = ['home', 'map', 'content'].includes(id) ? mapSelection(hash.split('/').slice(1,3)) : null;
  // On a return to the map, describe the visible game. The original welcome
  // is useful just once per player, and never overrides a direct preview.
  // It invites her to choose a game, so the end of the daily trail has its own line.
  const scope = window.AstroAccounts?.scope();
  const preview = map && (hash.includes('/') || (scope && welcomedScope === scope));
  const entranceVoice = preview || map?.game.id === 'rest' ? map.game.cue : map?.game.resumeHref ? 'home-resume' : 'home';
  if (map) {
    mapDay = localDay();
    welcomedScope = scope;
    map.refresh = focus => { render(); main.querySelector(focus)?.focus({ preventScroll: true }); };
  }
  const lobbyVoices = {home:entranceVoice, map:entranceVoice, content:entranceVoice, games:'find-game'};
  const guideId = arcade ? 'arcade-' + game : atlasRoute ? 'flight-orbital-atlas' : areaId ? 'area-' + areaId : lobbyVoices[id] || id;
  const voice = window.AstroVoice;
  const guide = window.AstroVoiceLines?.[guideId];
  voice.setNarration({
    id: area?.subject ? hash : guideId,
    recordingId: area?.subject ? 'journey-' + area.subject.id : undefined,
    speaker: guide?.speaker || voice.speakerFor(areaId),
    guideId,
    text: area?.subject ? [area.node.title, area.node.description].filter(Boolean).join('. ') : guide?.text,
    auto: !track && !reading && !arcade && id !== 'parents',
  });
  main.removeAttribute('aria-busy');
  if (track && window.AstroAccounts?.status().restoring) {
    main.innerHTML = '<div class="st-loading" role="status">מחכות לחיבור כדי לטעון את המשחק השמור בחשבון…</div>';
    return;
  }
  if (reading || track || arcade) rememberReading(hash);
  if (track) {
    if (!(id === 'knowledge' && hash.split('/')[1] === 'middot')) rememberTrack(id);
    main.innerHTML = gamePath(id);
    const panel = document.createElement('div');
    panel.className = 'station-module';
    // A room inside a track names itself, so the wait shows what she chose and not its building.
    panel.innerHTML = loadingScreen(track.opening?.(hash) || track);
    main.append(panel);
    main.setAttribute('aria-busy', 'true');
    try {
      const [mount] = await Promise.all([track.loader(), styleFor(track.style || id), window.AstroVoiceGrace]);
      if (serial !== generation) return;
      panel.replaceChildren();
      const owner = window.AstroAccounts?.scope();
      const region = track.area || 'skills';
      const saveActivity = watchPostcards(region, track.storage);
      dispose = mount(panel, {
        path: hash.split('/').slice(1),
        setNarration: (context) => {
          if (serial === generation) voice.setNarration({ guideId, ...context });
        },
        playEnglish: (...args) => serial === generation ? voice.playEnglish(...args) : Promise.resolve(false),
        stopNarration: () => { if (serial === generation) voice.stop(); },
        setHeaderActions: (actions) => {
          if (serial === generation)
            document.querySelector('academy-header').setGameActions(actions);
        },
        postcardForResult: eventKey => resultPostcard(region, id + '-' + eventKey),
        showCrew: (slot, moment, eventKey) => {
          if (serial !== generation) return;
          globalThis.AstroCrew.show(slot, region, moment, eventKey);
          if (moment === 'complete') {
            const copy = slot.querySelector('.crew-copy');
            const link = resultPostcard(region, id + '-' + eventKey);
            if (copy && link) {
              link.setAttribute('aria-label', link.textContent);
              link.textContent = 'גלויה חדשה ✉';
              copy.querySelector('span')?.remove();
              copy.querySelector('.ac-postcard')?.remove();
              copy.append(link);
            }
          }
        },
        load: () => load(track.storage),
        save: (v) => {
          if (!discardOutgoing && window.AstroAccounts?.scope() === owner) saveActivity(v, () => save(track.storage, v));
        },
        home: () => {
          location.hash = 'home';
        },
      });
    } catch (e) {
      if (serial !== generation || await recoverModule() || serial !== generation) return;
      console.error('Station module failed to load', e);
      panel.innerHTML =
        '<div class="st-loading"><h2>המשחק לא נטען</h2><p>בדקי את החיבור ונסי שוב.</p><button type="button" data-retry>טעינה מחדש</button></div>';
    }
    main.removeAttribute('aria-busy');
  } else if (arcade) {
    main.setAttribute('aria-busy','true');
    main.innerHTML = loadingScreen(arcadeCards[game]);
    try {
      const [room] = await Promise.all([import('./arcade-room.js'),styleFor('arcade'),window.AstroVoiceGrace]);
      if (serial !== generation) return;
      const {createGame} = await room.games[game].load();
      if (serial !== generation) return;
      document.title = 'משחוק · ' + room.games[game].title;
      dispose = room.mountArcade(main,game,createGame);
    } catch (error) {
      if (serial !== generation || await recoverModule() || serial !== generation) return;
      console.error('Arcade failed to load',error);
      main.innerHTML = '<div class="st-loading"><h1>המשחק לא נטען</h1><button type="button" data-retry>ניסיון נוסף</button><a href="#home/arcade">למפת המשחקים</a></div>';
    }
    main.removeAttribute('aria-busy');
  } else if (reading) {
    main.setAttribute('aria-busy','true');
    const [, language, chosen] = hash.split('/'), story = id === 'dialogue' && dialogueStories.find(book => book.id === chosen);
    main.innerHTML = loadingScreen(id === 'comics' ? {title:'ספריית הקומיקס', art:'comic/kepler-1.webp'}
      : story ? {title:story.he, art:'dialogue/' + story.id + '/' + String(story.cover).padStart(2, '0') + '.webp'}
      : chosen === 'express' ? {title:'דואר הקומיקס', art:'crew-pip.webp'}
      : language === 'it' ? {title:'הקומיקס באיטלקית', art:'dialogue/runway/03.webp'}
      : {title:'הקומיקס באנגלית', art:'dialogue/frame/03.webp'});
    try {
      const [{ mountComics }] = await Promise.all(id === 'dialogue'
        ? [import('./dialogue-room.js'),styleFor('dialogue'),window.AstroVoiceGrace]
        : [import('./comic-room.js'),styleFor('comic'),styleFor('comic-lab'),window.AstroVoiceGrace]);
      if (serial !== generation) return;
      main.replaceChildren();
      dispose = mountComics(main, hash.split('/').slice(1));
    } catch (error) {
      if (serial !== generation || await recoverModule() || serial !== generation) return;
      console.error('Could not load comics', error);
      main.innerHTML = '<div class="st-loading"><h1>הספרייה לא נטענה</h1><button data-retry>לנסות שוב</button><a href="#home">למפה</a></div>';
    }
    main.removeAttribute('aria-busy');
  } else if (atlasRoute) {
    main.setAttribute('aria-busy', 'true');
    try {
      const { flightAtlas } = await import('./flight-atlas.js');
      if (serial !== generation) return;
      main.innerHTML = flightAtlas(areas, journalEntries(), lastTrack);
    } catch {
      if (serial !== generation || await recoverModule() || serial !== generation) return;
      main.innerHTML = '<div class="st-loading"><h1>האטלס לא נטען</h1><button type="button" data-retry>לטעון שוב</button><a href="#log">ליומן הטיסה</a></div>';
    }
    main.removeAttribute('aria-busy');
  } else if (id === 'parents') {
    main.setAttribute('aria-busy', 'true');
    try {
      const [{ parentsView, mountParents, parentsNarration }] = await Promise.all([import('./parents-page.js'), styleFor('parents')]);
      if (serial !== generation) return;
      main.innerHTML = parentsView(hash.split('/')[1]);
      mountParents(main);
      // Written for an adult and never read out on its own. The listen button offers the device's voice
      // a fixed description of the page, without her name or her record.
      voice.setNarration({ id, speaker: 'kepler', auto: false, text: parentsNarration(hash.split('/')[1]) });
    } catch {
      if (serial !== generation || await recoverModule() || serial !== generation) return;
      main.innerHTML = '<div class="st-loading"><h1>הדף לא נטען</h1><button type="button" data-retry>ניסיון נוסף</button><a href="#home">למפה</a></div>';
    }
    main.removeAttribute('aria-busy');
  } else if (id === 'log') main.innerHTML = logbook(...hash.split('/').slice(1));
  else if (id === 'passport') main.innerHTML = passportView(hash.split('/').slice(1));
  else if (id === 'games') main.innerHTML = library(...hash.split('/').slice(1,3));
  else if (area) main.innerHTML = areaView(area);
  else if (map) {
    main.innerHTML = home(map);
    warmLater(map.game.resumeHref || map.game.href);
  }
  else
    main.innerHTML =
      '<div class="st-empty"><h1>הכתובת הזאת לא נמצאה במפה</h1><a href="#home">בחזרה למפת האקדמיה</a></div>';
  if (!track && !reading && !arcade) {
    const passportId = main.querySelector('[data-passport-voice]')?.dataset.passportVoice;
    if (passportId) {
      if (passportId === 'academy-stars') document.title = 'משחוק · יומן הכוכבים שלי';
      if (passportId === 'secret-pocket') document.title = 'משחוק · מגירת המציאות';
      const [, area, stamp] = hash.split('/');
      openPostcard(area, stamp);
      const speaker = voice.speakerFor(hash.split('/')[1]);
      voice.setNarration({ id: passportId, speaker: window.AstroVoiceLines?.[passportId]?.speaker || speaker,
        text: main.querySelector('.pp-letter')?.innerText, guideId: 'passport' });
    }
    dispose = fitDeck(main,map);
    const crewSlot = main.querySelector('[data-area-host]');
    if (crewSlot) globalThis.AstroCrew.show(crewSlot, crewSlot.dataset.areaHost, crewSlot.hasAttribute('data-passport-crew') ? 'complete' : 'welcome', hash);
  }
  if (moving) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (a?.matches('.skip-link')) {
    e.preventDefault();
    sectionFocus(main);
    return;
  }
  if (a?.dataset.track==='math' && !e.ctrlKey && !e.metaKey) rememberReading('math');
  if (a?.dataset.track && !/^#knowledge\/middot(?:\/|$)/.test(a.hash) && window.AstroAccounts?.readyToPlay() && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey))
    rememberTrack(a.dataset.track);
  if (e.target.closest('[data-retry]')) location.reload();
});
warmOnIntent(main);
main.addEventListener('change', (event) => {
  if (event.target.matches('[data-star-destination]')) location.hash = event.target.value;
});
window.addEventListener('academy-access-changed', render);
window.addEventListener('hashchange', render);
// A tab can stay open overnight. The map she returns to belongs to the new day.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && /^(?:home|map|content)(?:\/|$)/.test(current) && mapDay !== localDay()) render();
});
window.addEventListener('stationstorageerror', updateNote);
function refreshOverview() {
  if (current.startsWith('arcade/')) return;
  if (!Object.hasOwn(tracks, current.split('/')[0])) render();
}
// For signed-in profiles the account service reports only real progress changes.
// Guests receive native storage events for ordinary games, too.
window.addEventListener('storage', e => {
  if (window.AstroAccounts?.status().user || [secretKey, knowledgeKey, fiveKey, timesKey].includes(e.key)) return;
  if (!e.key || e.key === lastKey || Object.values(tracks).some(t => t.storage === e.key)) refreshOverview();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refreshOverview();
});
window.addEventListener('academy-account-status', updateNote);
function clearMounted(skipSave = false) {
  ++generation;
  window.AstroVoice.stop();
  const old = dispose;
  dispose = undefined;
  discardOutgoing = skipSave;
  try {
    old?.();
  } finally {
    discardOutgoing = false;
  }
}
window.addEventListener('academy-account-changing', () => clearMounted());
window.addEventListener('academy-account-changed', () => {
  updateNote();
});
// A game may bring a style sheet of its own. Without it a screen would open bare, with its
// hint and its solution in plain sight, so a sheet that is gone is treated like a missing screen.
window.addEventListener('error', ({ target }) => {
  if (target instanceof HTMLLinkElement && target.rel === 'stylesheet') recoverModule();
}, true);
window.addEventListener('academy-account-checkpoint', () => {
  if (Object.hasOwn(tracks, current.split('/')[0])) {
    clearMounted();
    render();
  }
});
window.addEventListener('academy-progress-updated', (e) => {
  if (current.split('/')[0] === 'dialogue') {
    if (e.detail.keys.includes('astromatika.dialogue.v1')) dispose?.refreshProgress?.();
    return;
  }
  if (current.split('/')[0] === 'comics') {
    if (e.detail.keys.includes('astromatika.comics.v1')) dispose?.refreshProgress?.();
    return;
  }
  const active = tracks[current.split('/')[0]];
  if (!active) {
    if (e.detail.keys.every(k => k === secretKey) && !['home', 'map', 'content', 'passport', 'passport/pocket', 'log', 'log/stars'].includes(current)) return;
    refreshOverview();
    return;
  }
  // Science instruments refresh individual scene records without interrupting playback.
  if (active.style !== 'science' && e.detail.keys.includes(active.storage)) {
    if (dispose?.refreshProgress) {
      dispose.refreshProgress();
      return;
    }
    clearMounted(true);
    render();
  }
});
updateNote();
render();
