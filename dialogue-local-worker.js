// No microphone in this worker. It receives only an explicitly finished
// attempt, after all downloads are over. Never send speech or text off-device.
importScripts('./assets/vendor/whisper/local.js');
let model, loading;
async function load() {
  const {loadSpeech} = await import('./dialogue-local-cache.js');
  const {modelBytes, wasmBinary, cached, persisted} = await loadSpeech((loaded,total) => {
    self.postMessage({type:'progress',loaded,total});
  });
  const core = await ReaderASR({wasmBinary, print:()=>{}, printErr:()=>{}});
  const ptr = core._malloc(modelBytes.byteLength);
  if (!ptr) throw Error();
  try {
    core.HEAPU8.set(modelBytes,ptr);
    if (!core._prepare(ptr,modelBytes.byteLength)) throw Error();
  } finally {
    core._free(ptr);
  }
  model = core;
  return {type:'ready',cached,persisted};
}
self.onmessage = async ({data})=>{
  try {
    if (data.type === 'load') {
      loading ||= load().catch(error => { loading = null; throw error; });
      self.postMessage(await loading);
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
      model._free(ptr);
    }
  } catch {
    self.postMessage({type:'unavailable'});
  } finally {
    if (data?.samples instanceof Float32Array) data.samples.fill(0);
  }
};
