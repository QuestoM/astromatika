// Short, opt-in practice takes. The microphone is released before resampling.
import { assetUrl } from './asset-url.js';
const seconds = 8;
const outputRate = 16000;
const stopTracks = stream => stream?.getTracks().forEach(track => track.stop());

async function resample(samples, rate) {
  if (rate === outputRate) return samples;
  const Renderer = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const renderer = new Renderer(1, Math.max(1, Math.round(samples.length * outputRate / rate)), outputRate);
  const input = renderer.createBuffer(1, samples.length, rate);
  input.getChannelData(0).set(samples);
  samples.fill(0);
  const source = renderer.createBufferSource();
  try {
    source.buffer = input;
    source.connect(renderer.destination);
    source.start();
    const result = await renderer.startRendering();
    const channel = result.getChannelData(0);
    const pcm = channel.slice();
    channel.fill(0);
    return pcm;
  } finally {
    source.disconnect();
    input.getChannelData(0).fill(0);
  }
}

export function startCapture({onStart, onFinish, onFailure, onLevel}) {
  let state = 'requesting', timer, context, stream, source, mic;
  function deadline(ms, action) {
    clearTimeout(timer);
    timer = setTimeout(action, ms);
  }
  function releaseTracks() {
    if (stream) {
      for (const track of stream.getTracks()) track.removeEventListener('ended', failed);
      stopTracks(stream);
      stream = null;
    }
  }
  function release() {
    clearTimeout(timer);
    releaseTracks();
    source?.disconnect();
    if (mic) {
      mic.onprocessorerror = mic.port.onmessage = null;
      mic.port.postMessage('cancel');
      mic.port.close();
      mic.disconnect();
    }
    context?.close().catch(() => {});
    context = source = mic = null;
  }
  function cancel() {
    state = 'closed';
    release();
  }
  function fail(reason) {
    if (state === 'closed') return;
    cancel();
    onFailure(reason);
  }
  function failed() { fail('error'); }
  function finish() {
    if (state === 'requesting') return failed();
    if (state !== 'recording') return;
    state = 'finishing';
    // Flush even a partial render block. The worklet has an independent
    // frame limit in case the main thread misses the eight-second deadline.
    deadline(1500, failed);
    mic.port.postMessage('finish');
    releaseTracks();
  }
  async function receive({data}) {
    if (typeof data === 'number') {
      if (state === 'recording') onLevel?.(data);
      return;
    }
    if (data === 'started') {
      if (state !== 'requesting') return;
      state = 'recording';
      deadline(seconds * 1000, finish);
      onStart();
      return;
    }
    if (state !== 'recording' && state !== 'finishing') {
      if (data instanceof Float32Array) data.fill(0);
      return;
    }
    const rate = context.sampleRate;
    if (!(data instanceof Float32Array) || !data.length || data.length > seconds * rate) return failed();
    state = 'rendering';
    release();
    deadline(5000, failed);
    let pcm;
    try {
      pcm = await resample(data, rate);
    } catch {
      data.fill(0);
      failed();
      return;
    }
    if (state === 'closed') return pcm.fill(0);
    clearTimeout(timer);
    state = 'closed';
    onFinish(pcm);
  }

  async function open() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    const devices = globalThis.navigator?.mediaDevices;
    if (!Audio || !globalThis.AudioWorkletNode || !devices?.getUserMedia ||
        !(globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext)) throw 'unsupported';
    context = new Audio();
    if (!context.audioWorklet) throw 'unsupported';
    // Resume inside the user's gesture, before waiting for the permission UI.
    deadline(35000, () => fail('permission'));
    await Promise.all([
      context.resume(),
      context.audioWorklet.addModule(assetUrl('dialogue-mic-worklet.js')),
      devices.getUserMedia({
        audio:{channelCount:{ideal:1}, echoCancellation:true, noiseSuppression:true, autoGainControl:true},
        video:false,
      }).then(input => {
        // Browsers can grant permission after the user has left the page.
        if (state === 'closed') return stopTracks(input);
        stream = input;
        deadline(5000, failed);
        for (const track of input.getTracks()) track.addEventListener('ended', failed);
      }),
    ]);
    if (state === 'closed') return;
    source = context.createMediaStreamSource(stream);
    mic = new AudioWorkletNode(context, 'dialogue-mic', {
      channelCount:1, channelCountMode:'explicit', outputChannelCount:[1], processorOptions:{seconds, autoStop:true},
    });
    mic.onprocessorerror = failed;
    mic.port.onmessage = receive;
    source.connect(mic);
    mic.connect(context.destination);
  }
  open().catch(error => {
    if (error === 'unsupported' || error?.name === 'NotSupportedError') fail('unsupported');
    else if (['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error?.name)) fail('permission');
    else failed();
  });
  return {cancel, finish};
}
