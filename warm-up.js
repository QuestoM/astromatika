// Start loading a game when a player shows interest in it, so that choosing it
// opens it. Nothing is fetched ahead on a metered or very slow connection.
import { tracks } from './catalog.js';
import { assetUrl } from './asset-url.js';
const rooms = {
  arcade: [() => import('./arcade-room.js'), 'arcade'],
  comics: [() => import('./comic-room.js'), 'comic', 'comic-lab'],
  dialogue: [() => import('./dialogue-room.js'), 'dialogue'],
};
const warmed = new Set();
const thrifty = () => {
  const link = globalThis.navigator?.connection;
  return link?.saveData === true || /(^|-)2g$/.test(link?.effectiveType || '');
};
export function warmUp(href) {
  const id = /^#([\w-]+)/.exec(href || '')?.[1];
  const own = map => id && Object.hasOwn(map, id) ? map[id] : null;
  const track = own(tracks);
  // A track with rooms of its own picks the room from the whole address, so each room is
  // remembered by its own address: warming the lobby must not count as warming a story.
  const key = track?.opening ? href.split('/').slice(0, 3).join('/') : id;
  const [load, ...styles] = track?.loader ? [() => track.loader(href), track.style || id] : own(rooms) || [];
  if (!load || warmed.has(key) || thrifty()) return false;
  warmed.add(key);
  Promise.resolve().then(load).catch(() => warmed.delete(key));
  for (const style of styles.filter(style => !warmed.has(style + '.css'))) {
    warmed.add(style + '.css');
    fetch(assetUrl(style + '.css'), { priority:'low' }).catch(() => warmed.delete(style + '.css'));
  }
  return true;
}
export function warmOnIntent(target) {
  const notice = event => warmUp(event.target.closest?.('a[href^="#"]')?.hash);
  for (const type of ['pointerover', 'pointerdown', 'focusin']) target.addEventListener(type, notice, { passive:true });
}
let waiting;
export function warmLater(href) {
  clearTimeout(waiting);
  waiting = setTimeout(() => (globalThis.requestIdleCallback || setTimeout)(() => warmUp(href)), 1500);
}
