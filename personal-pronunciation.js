// Personal words are rendered in memory. The only downloadable resource is this fixed public engine.
const engineURL = new URL('./assets/english/fallback/flite-kal-2.2.wasm', import.meta.url);
const cacheName = 'astromatika-pronunciation-kal-2.2-v1';
let loading;

function initialize(buffer) {
  // Flite gets no filesystem, streams, environment, clock, or network. WASI EBADF rejects stdio.
  const closed = () => 8;
  const wasi = {
    fd_close: closed,
    fd_fdstat_get: closed,
    fd_prestat_get: closed,
    fd_prestat_dir_name: closed,
    fd_read: closed,
    fd_seek: closed,
    fd_write: closed,
    proc_exit() {
      throw new Error('Local English pronunciation stopped');
    },
  };
  return WebAssembly.instantiate(buffer, { wasi_snapshot_preview1: wasi }).then(({ instance }) => {
    instance.exports._initialize();
    return instance.exports;
  });
}

async function loadEngine() {
  let cache;
  try {
    cache = await globalThis.caches?.open(cacheName);
    const saved = await cache?.match(engineURL);
    if (saved) return await initialize(await saved.arrayBuffer());
  } catch {
    /* Browsing modes may restrict cache access. A corrupt cached binary can be replaced. */
  }
  const response = await fetch(engineURL, { cache: 'force-cache', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Local English pronunciation is unavailable');
  const buffer = await response.arrayBuffer();
  const engine = await initialize(buffer);
  try {
    await cache?.put(
      engineURL,
      new Response(buffer, { headers: { 'Content-Type': 'application/wasm' } }),
    );
  } catch {
    /* The in-memory engine still works if browser storage is full. */
  }
  return engine;
}

function makeWave(bytes, rate) {
  const file = new ArrayBuffer(44 + bytes.byteLength),
    header = new DataView(file);
  const fourCC = (at, string) => {
    for (let i = 0; i < string.length; i++) header.setUint8(at + i, string.charCodeAt(i));
  };
  fourCC(0, 'RIFF');
  header.setUint32(4, file.byteLength - 8, true);
  fourCC(8, 'WAVE');
  fourCC(12, 'fmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, rate, true);
  header.setUint32(28, rate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  fourCC(36, 'data');
  header.setUint32(40, bytes.byteLength, true);
  new Uint8Array(file, 44).set(bytes);
  return file;
}

// Render a single personal card (up to 80 characters) to a mono PCM16 WAV ArrayBuffer.
export async function renderPersonalPronunciation(text) {
  if (typeof text !== 'string' || text.trim().length > 80)
    throw new RangeError('Invalid personal word');
  const english = text
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/[’‘]/g, "'")
    .replace(/[^A-Za-z0-9',.?!&]+/g, ' ')
    .trim();
  if (!/[A-Za-z0-9]/.test(english)) throw new RangeError('An English word is required');
  const input = new TextEncoder().encode(english);
  if (input.length > 320) throw new RangeError('Personal word too long');
  loading ??= loadEngine().catch((error) => {
    loading = undefined;
    throw error;
  });
  const engine = await loading;
  try {
    const address = engine.speech_input();
    const target = new Uint8Array(engine.memory.buffer, address, input.length + 1);
    target.set(input);
    target[input.length] = 0;
    const samples = engine.render_speech();
    const n = engine.speech_sample_count(),
      rate = engine.speech_sample_rate();
    if (!samples || n <= 0 || rate <= 0) throw new Error('No local pronunciation');
    return makeWave(new Uint8Array(engine.memory.buffer, samples, n * 2), rate);
  } catch (error) {
    // A trapped WebAssembly instance is disposable; the next personal word can try again.
    loading = undefined;
    throw error;
  } finally {
    engine.release_speech();
    new Uint8Array(engine.memory.buffer, engine.speech_input(), input.length + 1).fill(0);
  }
}
