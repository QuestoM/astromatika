import test from 'node:test';
import assert from 'node:assert/strict';
import {startCapture} from '../dialogue-capture.js';

function install(t, key, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, {value, configurable:true});
  t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
}

const flush = () => new Promise(resolve => setImmediate(resolve));

function fixture(t, rate = 48000) {
  t.mock.timers.enable({apis:['setTimeout']});
  const grant = Promise.withResolvers(), render = Promise.withResolvers();
  const events = [], commands = [];
  const track = new EventTarget();
  track.stop = t.mock.fn();
  const stream = {getTracks:() => [track]};
  const request = t.mock.fn(() => grant.promise);
  const close = t.mock.fn(async () => {});
  const port = {postMessage:cmd => commands.push(cmd), close:t.mock.fn()};
  const send = data => port.onmessage?.({data});
  class Node {connect() {} disconnect() {}}
  class AudioContext {
    sampleRate = rate;
    close = close;
    async resume() {}
    audioWorklet = {addModule:async url => assert.match(url.pathname, /dialogue-mic-worklet\.js$/)};
    createMediaStreamSource(input) {
      assert.equal(input, stream);
      return new Node();
    }
  }
  const rendered = new Float32Array(16000).fill(.1);
  class OfflineAudioContext {
    constructor(channels, size, sampleRate) {
      assert.deepEqual([channels, size, sampleRate], [1, 16000, 16000]);
      assert.equal(track.stop.mock.callCount(), 1);
    }
    createBuffer() {return {getChannelData:() => new Float32Array(rate)};}
    createBufferSource() {return new class extends Node {start() {}}();}
    async startRendering() {
      await render.promise;
      return {getChannelData:() => rendered};
    }
  }
  install(t, 'AudioContext', AudioContext);
  install(t, 'OfflineAudioContext', OfflineAudioContext);
  install(t, 'AudioWorkletNode', class extends Node {port = port;});
  install(t, 'navigator', {mediaDevices:{getUserMedia:request}});
  const handle = startCapture({
    onStart:() => events.push('started'),
    onFinish:pcm => events.push(pcm),
    onFailure:reason => events.push(reason),
  });
  t.after(handle.cancel);
  const allow = async () => {
    grant.resolve(stream);
    await flush();
    send('started');
  };
  return {grant, allow, render, rendered, track, port, close, send, events, commands, ...handle};
}

test('release hardware on manual finish, resample once and deliver mono PCM', async t => {
  const c = fixture(t);
  assert.deepEqual(c.events, []);
  await c.allow();
  c.finish();
  c.finish();
  assert.deepEqual(c.commands, ['finish']);
  assert.equal(c.track.stop.mock.callCount(), 1);
  const captured = new Float32Array(48000).fill(.6);
  const completion = c.send(captured);
  assert.deepEqual(c.events, ['started']);
  assert.equal(c.close.mock.callCount(), 1);
  c.render.resolve();
  await completion;
  assert.equal(c.events.length, 2);
  assert.deepEqual(c.events[1], new Float32Array(16000).fill(.1));
  assert.ok(!captured.some(Boolean) && !c.rendered.some(Boolean));
});

test('cancel before permission stops late tracks without callbacks', async t => {
  const c = fixture(t);
  c.cancel();
  await c.allow();
  t.mock.timers.tick(40000);
  assert.equal(c.track.stop.mock.callCount(), 1);
  assert.equal(c.close.mock.callCount(), 1);
  assert.deepEqual(c.events, []);
});

test('cancel during a take disconnects the port and suppresses late events', async t => {
  const c = fixture(t);
  await c.allow();
  c.cancel();
  c.finish();
  c.send(new Float32Array(100));
  t.mock.timers.tick(40000);
  assert.deepEqual(c.events, ['started']);
  assert.equal(c.port.close.mock.callCount(), 1);
  assert.equal(c.track.stop.mock.callCount(), 1);
});

test('cancel during offline rendering discards its result', async t => {
  const c = fixture(t);
  await c.allow();
  const completion = c.send(new Float32Array(48000));
  c.cancel();
  c.render.resolve();
  await completion;
  assert.deepEqual(c.events, ['started']);
  assert.ok(!c.rendered.some(Boolean));
});

test('permission rejection and timeout both release the audio context', async t => {
  const c = fixture(t);
  c.grant.reject(new DOMException('Denied', 'NotAllowedError'));
  await flush();
  t.mock.timers.tick(40000);
  assert.deepEqual(c.events, ['permission']);
  assert.equal(c.close.mock.callCount(), 1);
});

test('permission granted after timeout is never used', async t => {
  const c = fixture(t);
  t.mock.timers.tick(35000);
  await c.allow();
  assert.deepEqual(c.events, ['permission']);
  assert.equal(c.track.stop.mock.callCount(), 1);
});

test('the main thread ends capture after eight seconds even if the worklet stalls', async t => {
  const c = fixture(t);
  await c.allow();
  t.mock.timers.tick(8000);
  assert.equal(c.track.stop.mock.callCount(), 1);
  assert.deepEqual(c.commands, ['finish']);
  t.mock.timers.tick(1500);
  assert.deepEqual(c.events, ['started', 'error']);
});

test('hardware removal terminates a take and reports one error', async t => {
  const c = fixture(t);
  await c.allow();
  c.track.dispatchEvent(new Event('ended'));
  t.mock.timers.tick(12000);
  assert.deepEqual(c.events, ['started', 'error']);
  assert.equal(c.close.mock.callCount(), 1);
});

test('unsupported environments never request the microphone', async t => {
  install(t, 'AudioContext', undefined);
  install(t, 'webkitAudioContext', undefined);
  const request = t.mock.fn();
  install(t, 'navigator', {mediaDevices:{getUserMedia:request}});
  const failure = t.mock.fn();
  startCapture({onFailure:failure});
  await flush();
  assert.deepEqual(failure.mock.calls.map(c => c.arguments), [['unsupported']]);
  assert.equal(request.mock.callCount(), 0);
});

test('the worklet posts a bounded take once and keeps its output silent', async t => {
  const received = [];
  let Mic;
  install(t, 'sampleRate', 16000);
  install(t, 'registerProcessor', (_, Class) => { Mic = Class; });
  install(t, 'AudioWorkletProcessor', class {
    port = {postMessage:(value, transfer) => received.push(structuredClone(value, {transfer}))};
  });
  await import('../dialogue-mic-worklet.js');
  const node = new Mic({processorOptions:{seconds:8}});
  assert.equal(node.process([[]]), true);
  assert.deepEqual(received, []);
  const block = new Float32Array(256).fill(.25);
  const output = new Float32Array(256);
  for (let i = 0; i < 500; i++) node.process([[block]], [[output]]);
  assert.equal(node.process([[block]]), false);
  node.port.onmessage({data:'finish'});
  assert.deepEqual(received, ['started', new Float32Array(128000).fill(.25)]);
  assert.ok(!output.some(Boolean));

  // Trigger automatic stop only after sustained speech and a full pause.
  received.length = 0;
  const live = new Mic({processorOptions:{seconds:8,autoStop:true}});
  const quiet = new Float32Array(320).fill(.07); // DC is not speech
  const voiced = quiet.map((v,i)=>v+.06*Math.sin(i*.11));
  const send = (block,n) => {
    for (let i=0;i<n;i++) assert.equal(live.process([[block]]),true);
  };
  send(quiet,70);
  send(voiced,1);
  send(quiet,55);
  send(voiced,25);
  send(quiet,35); // a short hesitation
  send(voiced,25);
  send(quiet,51);
  assert.equal(live.process([[quiet]]),false);
  assert.equal(live.process([[voiced]]),false);
  live.port.onmessage({data:'finish'});
  assert.equal(received.filter(item=>item instanceof Float32Array).length,1);
  assert.equal(received.at(-1).length,320*263);
  assert.ok(received.some(item=>typeof item==='number' && item>.4 && item<=1));
});
