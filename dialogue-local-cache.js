// Version 1 already holds the model on devices that used the original reader.
// Only public, checksummed files belong here. No audio or reading history.
const cacheName = 'mishchok-local-speech-v1';
const modelHash = '818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7';
const modelFile = 'models/whisper-tiny-q5_1.' + modelHash.slice(0,12) + '.bin';
const here = new URL(import.meta.url);
const files = [
  {
    url: new URL('./assets/vendor/whisper/local.wasm', here).href,
    size: 976481,
    hash: 'aabc5609e5955671e619feccd18413c36469b1f83b6cf42f315deae786473afb',
  },
  {
    url: /^(localhost|127\.0\.0\.1|\[::1\])$/.test(here.hostname)
      ? new URL('./' + modelFile, here).href
      : 'https://raw.githubusercontent.com/QuestoM/astromatika/main/' + modelFile,
    size: 32152673,
    hash: modelHash,
  },
];

export const speechBytes = files.reduce((sum, file) => sum + file.size, 0);

// The reader needs a label, not 33 MB of data. Check keys without opening
// either response body or making a network request. The worker checks hashes.
// Retain the window’s cache handle. In ephemeral WebKit sessions the worker's
// cache can otherwise disappear when that worker terminates.
let readerCache;
export async function speechReady() {
  try {
    readerCache = await caches.open(cacheName);
    const keys = await readerCache.keys();
    return files.every(file => keys.some(key => key.url === file.url));
  } catch { return false; }
}

async function verified(response, file, progress) {
  if (!response.ok || !response.body) throw Error('Unavailable speech file');
  const reader = response.body.getReader();
  const bytes = new Uint8Array(file.size);
  let offset = 0;
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      if (offset + value.length > file.size) throw Error('Oversized speech file');
      bytes.set(value, offset);
      offset += value.length;
      progress?.(offset);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  if (offset !== file.size) throw Error('Truncated speech file');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('') !== file.hash)
    throw Error('Invalid speech file');
  return bytes;
}

export async function loadSpeech(progress) {
  let cache, cached = true, persisted = true, complete = 0, last = 0;
  try { cache = await caches.open(cacheName); } catch {}
  const assets = [];
  for (const file of files) {
    let bytes;
    const saved = await cache?.match(file.url).catch(() => null);
    if (saved) {
      try { bytes = await verified(saved, file); }
      catch { await cache.delete(file.url).catch(() => {}); }
    }
    if (!bytes) {
      cached = false;
      progress(complete, speechBytes);
      // A retry must not return a broken response from the HTTP cache.
      const response = await fetch(file.url, {
        referrerPolicy:'no-referrer', credentials:'omit', redirect:'error', cache:'no-store',
      });
      bytes = await verified(response, file, count => {
        const loaded = complete + count;
        if (count < file.size && loaded - last >= 128 * 1024) {
          last = loaded;
          progress(loaded, speechBytes);
        }
      });
      // Private browsing and storage pressure may block writes. A verified
      // download remains usable in memory for this practice session.
      if (cache) {
        try { await cache.put(file.url, new Response(bytes)); }
        catch { persisted = false; }
      } else persisted = false;
    }
    assets.push(bytes);
    complete += file.size;
    last = complete;
    if (!cached) progress(complete, speechBytes);
  }
  return {wasmBinary:assets[0], modelBytes:assets[1], cached, persisted};
}
