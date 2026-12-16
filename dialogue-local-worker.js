// No microphone in this worker. It receives only an explicitly finished
// attempt, after all downloads are over. Never send speech or text off-device.
importScripts('./assets/vendor/whisper/local.js');
const checksum = '818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7';
const file = 'models/whisper-tiny-q5_1.' + checksum.slice(0,12) + '.bin';
const source = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  ? new URL('./'+file,location.href).href
  : 'https://raw.githubusercontent.com/QuestoM/astromatika/main/'+file;
let model;
async function load() {
  let cache, bytes;
  try { cache = await caches.open('mishchok-local-speech-v1'); } catch {}
  const cached = await cache?.match(source).catch(()=>null);
  const response = cached || await fetch(source,{referrerPolicy:'no-referrer',credentials:'omit',redirect:'error'});
  if (!response.ok) throw Error();
  bytes = await response.arrayBuffer();
  const sha = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(sha,byte=>byte.toString(16).padStart(2,'0')).join('')!==checksum) {
    await cache?.delete(source);
    throw Error();
  }
  if (!cached) await cache?.put(source,new Response(bytes)).catch(()=>{});
  // Load explicitly so servers with generic WASM content types work too.
  const wasmBinary = await (await fetch('./assets/vendor/whisper/local.wasm')).arrayBuffer();
  const core = await ReaderASR({wasmBinary,print:()=>{},printErr:()=>{}});
  const ptr = core._malloc(bytes.byteLength);
  if (!ptr) throw Error();
  core.HEAPU8.set(new Uint8Array(bytes),ptr);
  const ok = core._prepare(ptr,bytes.byteLength);
  core._free(ptr);
  if (!ok) throw Error();
  return core;
}
self.onmessage = async ({data})=>{
  try {
    if (data.type === 'load') {
      model = await load();
      self.postMessage({type:'ready'});
      return;
    }
    const {samples,lang} = data;
    if (!model || !(samples instanceof Float32Array) || samples.length > 160000) throw Error();
    // Add room before and after a short word for the voice model.
    const length = Math.max(24000,samples.length+12000);
    const ptr = model._malloc(length*4);
    if (!ptr) throw Error();
    try {
      const start = ptr>>2;
      model.HEAPF32.fill(0,start,start+length);
      model.HEAPF32.set(samples,start+3200);
      const text = model.UTF8ToString(model._recognize(ptr,length,lang==='it'?1:0));
      self.postMessage({type:'result',text});
    } finally {
      model.HEAPF32.fill(0,ptr>>2,(ptr>>2)+length);
      samples.fill(0);
      model._free(ptr);
    }
  } catch {
    self.postMessage({type:'unavailable'});
  }
};
