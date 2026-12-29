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

// Both the map and the standalone math page may be open in the same browser,
// and a browser hands a stored change to its other tabs a moment after it was
// written. The tab that takes the lock next can still read the record as it
// was, and would write it back without the discovery that was just added.
//
// Two things keep a discovery in place. The tab that adds one says so through
// a lock that carries its name, and the lock manager shows that name to the
// other tabs at once. And a tab that sees the record come back without
// something it added, as a tab from before this release can still write it,
// adds it again.
const currentScope = () => window.AstroAccounts?.scope() || 'guest';
const manager = () => globalThis.navigator?.locks;
const turn = (scope) => secretKey + ':' + scope;
const news = (scope) => turn(scope) + ':found:';
const newsFor = 5000; // Far longer than a stored change takes to reach another tab.
const added = new Map(); // profile → what this page added to it
const telling = new Set();

async function heard(scope) {
  try {
    const { held = [] } = await manager().query();
    const mine = added.get(scope);
    return held
      .filter((lock) => lock.name.startsWith(news(scope)))
      .map((lock) => lock.name.slice(news(scope).length))
      .filter((id) => !mine?.has(id));
  } catch {
    return [];
  }
}
// Resolves once the other tabs can read the name.
function tell(scope, id) {
  return new Promise((told) => {
    const keep = () =>
      new Promise((end) => {
        told();
        telling.add(end);
        setTimeout(() => {
          telling.delete(end);
          end();
        }, newsFor);
      });
    try {
      manager().request(news(scope) + id, { mode: 'shared' }, keep).then(told, told);
    } catch {
      told();
    }
  });
}
// Adds the ids that the record of this profile still lacks, and resolves to them.
async function add(scope, wanted) {
  const locks = manager();
  const others = locks ? await heard(scope) : [];
  if (currentScope() !== scope) return [];
  const record = load(secretKey),
    known = foundIds(record, { found: others }),
    fresh = wanted().filter((id) => !known.includes(id));
  if (!fresh.length) return [];
  save(secretKey, { ...record, found: foundIds({ found: known }, { found: fresh }) });
  const mine = added.get(scope) || new Set();
  added.set(scope, mine);
  for (const id of fresh) mine.add(id);
  if (locks) await Promise.all(fresh.map((id) => tell(scope, id)));
  return fresh;
}
const inTurn = (scope, work) => (manager() ? manager().request(turn(scope), work) : work());

function restore() {
  const scope = currentScope();
  const lost = () => {
    const found = loadFound();
    return [...(added.get(scope) || [])].filter((id) => !found.has(id));
  };
  if (lost().length) Promise.resolve(inTurn(scope, () => add(scope, lost))).catch(() => {});
}
let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener('academy-progress-updated', (event) => {
    if (event.detail?.keys?.includes(secretKey)) restore();
  });
  window.addEventListener('storage', (event) => {
    // A record that was cleared on purpose stays cleared.
    if (event.key === null || (event.key === secretKey && event.newValue === null)) added.delete('guest');
    else if (event.key === secretKey) restore();
  });
  // What a profile holds is decided again at each sign-in, sign-out and deletion.
  window.addEventListener('academy-account-changing', () => {
    added.clear();
    for (const end of [...telling]) end();
    telling.clear();
  });
}

export async function rememberSecret(id) {
  if (typeof id !== 'string' || !id) return false;
  const scope = currentScope();
  listen();
  return (await inTurn(scope, () => add(scope, () => [id]))).includes(id);
}
