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
  const [load, ...styles] = track?.loader ? [track.loader, track.style || id] : own(rooms) || [];
  if (!load || warmed.has(id) || thrifty()) return false;
  warmed.add(id);
  Promise.resolve().then(load).catch(() => warmed.delete(id));
  for (const style of styles) fetch(assetUrl(style + '.css'), { priority:'low' }).catch(() => {});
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
