const cache = new Map();
let available = true;
export function hasStorage() {
  return available;
}
function fallback() {
  if (available) {
    available = false;
    window.dispatchEvent(new Event('stationstorageerror'));
  }
}
export function load(key) {
  if (available) {
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch {
      fallback();
    }
    if (available) {
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return {};
      }
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        cache.set(key, data);
        return data;
      }
      return {};
    }
  }
  return cache.get(key) || {};
}
export function save(key, data) {
  cache.set(key, data);
  if (available) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      fallback();
    }
  }
}
