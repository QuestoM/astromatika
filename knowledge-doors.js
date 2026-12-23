import { knowledgeTrack } from './knowledge-track.js';

// Nothing is fetched ahead on a metered or very slow connection.
export const thrifty = () => {
  const link = globalThis.navigator?.connection;
  return link?.saveData === true || /(^|-)2g$/.test(link?.effectiveType || '');
};

// Reaching for the door of another room starts to open it. These rooms weigh less
// than one picture, so they also come by themselves once she stays where she is.
export function prepareDoors(root, doors) {
  const prepare = door => { if (!thrifty()) knowledgeTrack.loader(door.hash).catch(() => {}); };
  const reach = event => {
    const door = event.target.closest(doors);
    if (door) prepare(door);
  };
  const settled = setTimeout(() => root.querySelectorAll(doors).forEach(prepare), 1500);
  for (const type of ['pointerover', 'focusin']) root.addEventListener(type, reach);
  return () => {
    clearTimeout(settled);
    for (const type of ['pointerover', 'focusin']) root.removeEventListener(type, reach);
  };
}
