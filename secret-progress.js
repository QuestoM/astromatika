import { load, save } from './storage.js';

export const secretKey = 'astromatika.secrets.v1';

// Discoveries are permanent within a profile. Keep unknown IDs across game updates.
export function foundIds(...records) {
  const ids = new Set();
  for (const record of records) {
    if (!Array.isArray(record?.found)) continue;
    for (const id of record.found)
      if (typeof id === 'string' && id.length > 0) ids.add(id);
  }
  return [...ids].sort();
}

export function loadFound() {
  return new Set(foundIds(load(secretKey)));
}

export async function rememberSecret(id) {
  if (typeof id !== 'string' || !id) return false;
  const currentScope = () => window.AstroAccounts?.scope() || 'guest';
  const scope = currentScope();
  function remember() {
    if (currentScope() !== scope) return false;
    const record = load(secretKey);
    const found = foundIds(record);
    if (found.includes(id)) return false;
    save(secretKey, { ...record, found: [...found, id].sort() });
    return true;
  }
  // Both the map and standalone math page may be open in the same browser.
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(secretKey + ':' + scope, remember) : remember();
}
