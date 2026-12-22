// One local recognizer per open practice sheet. Only a completed take is
// transferred, and only after the recognizer has finished loading.
import { assetUrl } from './asset-url.js';
import { speechReady, speechBytes } from './dialogue-local-cache.js';
import { compareWords } from './dialogue-match.js';

export const packSize = Math.round(speechBytes / 1e6);

export function wordCheck(lang, target, update, signal) {
  const preference = 'dialogue-words.' + window.AstroAccounts.scope();
  let worker, timer, pending, changed = false;
  const state = {phase:'idle', cached:false, enabled:false, result:null};
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = pending = null;
    if (!state.cached) state.enabled = false;
    state.phase = 'idle';
    state.result = null;
  }
  function fail() {
    stop();
    state.enabled = false;
    state.phase = 'failed';
    update();
  }
  function watchdog(ms) {
    clearTimeout(timer);
    timer = setTimeout(fail,ms);
  }

  function process() {
    if (!pending) return update();
    state.phase = 'checking';
    const samples = pending.slice();
    pending = null;
    watchdog(45000);
    worker.postMessage({samples,lang},[samples.buffer]);
    update();
  }
  function launch() {
    state.phase = 'loading';
    state.loaded = 0;
    state.total = speechBytes;
    update();
    try {
      const current = worker = new Worker(assetUrl('dialogue-local-worker.js'));
      watchdog(45000);
      current.onerror = () => { if (current === worker) fail(); };
      current.onmessage = ({data}) => {
        if (current !== worker || signal.aborted) return;
        if (data.type === 'progress') {
          watchdog(45000);
          state.loaded = data.loaded;
          state.total = data.total;
          const repairing = state.cached;
          state.cached = false;
          update(!repairing);
        } else if (data.type === 'ready') {
          clearTimeout(timer);
          state.cached = data.persisted;
          state.phase = 'ready';
          process();
        } else if (data.type === 'result') {
          clearTimeout(timer);
          state.phase = 'ready';
          state.result = compareWords(lang,target,data.text);
          update();
        } else fail();
      };
      current.postMessage({type:'load'});
    } catch { fail(); }
  }

  signal.addEventListener('abort',stop,{once:true});
  // Reading and hearing a page never fetches a recognition pack. Even when
  // already installed we wait for an explicit recording before loading it.
  speechReady().then(found => {
    if (changed || signal.aborted || !found) return;
    state.cached = true;
    try { state.enabled = sessionStorage.getItem(preference) !== 'off'; }
    catch { state.enabled = true; }
    update();
  });
  return {
    state, stop,
    toggle(samples) {
      changed = true;
      state.enabled = !state.enabled;
      try { sessionStorage.setItem(preference, state.enabled ? 'on' : 'off'); } catch {}
      if (!state.enabled) { stop(); return update(); }
      pending = samples;
      launch();
    },
    check(samples) {
      changed = true;
      if (!state.enabled || !samples) return update();
      pending = samples;
      if (state.phase === 'ready') return process();
      launch();
    },
  };
}
