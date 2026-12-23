import { assetUrl } from './asset-url.js';

// A story room brings a stylesheet of its own. The track asks for it beside the
// room's module, so the two arrive together instead of one after the other.
const sheets = new Map();
export function roomStyle(name) {
  if (sheets.has(name)) return sheets.get(name);
  const node = document.createElement('link');
  node.rel = 'stylesheet';
  // On a direct phone visit WebKit may delay the first screen paint while a
  // matching stylesheet arrives. Keep the loading view usable meanwhile.
  node.media = 'print';
  node.href = assetUrl(name + '.css');
  const ready = new Promise(resolve => {
    node.onload = () => {
      node.media = 'all';
      // WebKit applies a changed media query at the next rendering update.
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)));
    };
    node.onerror = () => {
      node.remove();
      sheets.delete(name);
      resolve(false);
    };
  });
  sheets.set(name, ready);
  document.head.append(node);
  return ready;
}

// After a choice, the next screen appears under a pointer that has not moved.
// A hover style there would look like a suggestion, or give away what the
// player before her picked. Hold it back until the pointer moves again.
export function restPointer(root) {
  let at = null;
  const rest = event => {
    at = [event.screenX, event.screenY];
    root.dataset.resting = '';
  };
  const stir = event => {
    if (!at || Math.hypot(event.screenX - at[0], event.screenY - at[1]) < 4) return;
    at = null;
    delete root.dataset.resting;
  };
  root.addEventListener('click', rest, true);
  root.addEventListener('pointermove', stir);
  return () => {
    root.removeEventListener('click', rest, true);
    root.removeEventListener('pointermove', stir);
    delete root.dataset.resting;
  };
}
