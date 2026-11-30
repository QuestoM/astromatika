import { tracks } from './catalog.js';
import { load, save, hasStorage } from './storage.js';
import { icon } from './icons.js';
import { home, areaView, logbook, gamePath, lastKey } from './views.js';

const main = document.querySelector('#content');
const styles = new Map();
let current = '',
  dispose,
  generation = 0;
document.querySelectorAll('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});
function updateNote() {
  document.querySelector('#save-note').innerHTML =
    icon('save') +
    (hasStorage() ? 'ההתקדמות נשמרת בדפדפן הזה' : 'האחסון חסום. ההתקדמות זמינה עד היציאה מהדף.');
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
    link.href = './' + id + '.css';
    styles.set(id, ready);
    document.head.append(link);
  }
  return styles.get(id);
}
function sectionFocus(target) {
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'start' });
}
async function render() {
  const serial = ++generation;
  const hash = location.hash.slice(1) || 'home';
  const id = hash.split('/')[0];
  const track = Object.hasOwn(tracks, id) && tracks[id].loader ? tracks[id] : null;
  const moving = !!current && current !== hash;
  if (dispose) {
    dispose();
    dispose = undefined;
  }
  current = hash;
  const area = id === 'area' ? areaView(hash.split('/')) : null;
  const title = track?.title || area?.title || (id === 'log' ? 'יומן הטיסה' : 'מפת האקדמיה');
  document.title = 'אסטרו־מתיקה · ' + title;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === (id === 'log' ? 'log' : 'home'))
      a.setAttribute('aria-current', id === 'home' || id === 'log' ? 'page' : 'location');
    else a.removeAttribute('aria-current');
  });
  main.removeAttribute('aria-busy');
  if (track) {
    save(lastKey, { track: id });
    main.innerHTML = gamePath(id);
    const panel = document.createElement('div');
    main.append(panel);
    main.setAttribute('aria-busy', 'true');
    try {
      const [mount] = await Promise.all([track.loader(), styleFor(id)]);
      if (serial !== generation) return;
      dispose = mount(panel, {
        load: () => load(track.storage),
        save: (v) => save(track.storage, v),
        home: () => {
          location.hash = 'home';
        },
      });
    } catch (e) {
      if (serial !== generation) return;
      console.error('Station module failed to load', e);
      panel.innerHTML =
        '<div class="st-loading"><h2>המשחק לא נטען</h2><p>בדקי את החיבור ונסי שוב.</p><button type="button" data-retry>טעינה מחדש</button></div>';
    }
    main.removeAttribute('aria-busy');
  } else if (id === 'log') main.innerHTML = logbook();
  else if (area) main.innerHTML = area.body;
  else if (['home', 'map', 'content'].includes(id)) main.innerHTML = home();
  else
    main.innerHTML =
      '<div class="st-empty"><h1>הכתובת הזאת לא נמצאה במפה</h1><a href="#home">בחזרה למפת האקדמיה</a></div>';
  if (moving) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  if (id === 'map') sectionFocus(document.querySelector('#map-title'));
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (a?.matches('[data-scroll],.skip-link')) {
    e.preventDefault();
    sectionFocus(a.matches('.skip-link') ? main : document.querySelector('#map-title'));
    return;
  }
  if (a?.dataset.track && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey))
    save(lastKey, { track: a.dataset.track });
  if (e.target.closest('[data-retry]')) location.reload();
});
window.addEventListener('hashchange', render);
window.addEventListener('stationstorageerror', updateNote);
function refreshOverview() {
  if (!Object.hasOwn(tracks, current)) render();
}
window.addEventListener('storage', refreshOverview);
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refreshOverview();
});
updateNote();
render();
