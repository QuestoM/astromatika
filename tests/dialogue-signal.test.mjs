import test from 'node:test';
import assert from 'node:assert/strict';
import {compareVoice} from '../dialogue-signal.js';

// Deterministic bursts let us change timing independently from spectral
// sequence, without shipping recordings or requiring a microphone in CI.
const tones = [240, 910, 2600];
function bursts(duration = .45, notes = tones, pad = .1, rate = 16000) {
  const pcm = new Float32Array(Math.round(rate * (pad * 2 + duration * notes.length)));
  for (const [i, hz] of notes.entries()) {
    const offset = Math.round((pad + duration * i) * rate);
    for (let n = 0; n < duration * rate; n++) {
      const phase = 2 * Math.PI * hz * n / rate;
      pcm[offset + n] = .4 * Math.sin(Math.PI * n / rate / duration) * (Math.sin(phase) + .4 * Math.sin(phase * 2));
    }
  }
  return pcm;
}

const reference = bursts();
const silence = new Float32Array(16000);

test('ignore leading and trailing silence, isolated taps, gain and DC offset', () => {
  const take = bursts(.45, tones, 1.25).map(x => .1 + x * .03);
  take[20] = take[take.length - 12] = .8;
  const original = take.slice();
  const result = compareVoice(reference, take);
  assert.deepEqual(take, original);
  assert.equal(result.quality, 'ok');
  assert.ok(result.from > 16000 && result.to < take.length - 16000);
  assert.equal(result.speed, 'similar');
  assert.ok(Math.abs(result.ratio - 1) < .04);
  assert.equal(result.match, 'close');
  for (const bars of [result.referenceBars, result.attemptBars]) {
    assert.equal(bars.length, 38);
    assert.ok(bars.every(x => x >= 0 && x <= 1));
    assert.equal(Math.max(...bars), 1);
    assert.ok(Math.min(...bars) < .7);
  }
});

test('speed compares elapsed speech spans in the correct direction and counts middle pauses', () => {
  const faster = compareVoice(reference, bursts(.23));
  const slower = compareVoice(reference, bursts(.75));
  assert.equal(faster.speed, 'faster');
  assert.ok(faster.ratio < .6);
  assert.equal(slower.speed, 'slower');
  assert.ok(slower.ratio > 1.5);
  const paused = new Float32Array(2 * reference.length);
  paused.set(reference);
  paused.set(reference, reference.length);
  assert.equal(compareVoice(reference, paused).speed, 'slower');
  // Small absolute differences in single syllables are not worth flagging.
  assert.equal(compareVoice(bursts(.13, [310]), bursts(.19, [310])).speed, 'similar');
});

test('matching requires spectral content in sequence, beyond identical duration', () => {
  assert.equal(compareVoice(reference, bursts(.51)).match, 'close');
  assert.equal(compareVoice(reference, bursts(.45, [1200, 2200, 3300])).match, 'uncertain');
  assert.equal(compareVoice(reference, bursts(.45, [...tones].reverse())).match, 'uncertain');
});

test('low quality takes suppress comparisons and never generate invalid bars', () => {
  let seed = 47;
  const noise = silence.map(() => ((seed = Math.imul(48271, seed) >>> 0) / 4294967296 - .5) * .1);
  const paddedNoise = new Float32Array(32000);
  paddedNoise.set(noise, 8000);
  for (const [pcm, quality] of [
    [silence, 'silence'],
    [new Float32Array(), 'silence'],
    [silence.map(() => .08), 'silence'],
    [reference.map(() => NaN), 'silence'],
    [reference.map(x => x * .0001), 'silence'],
    [bursts(.04, [200]), 'short'],
    [reference.map(x => Math.max(-1, Math.min(1, x * 5))), 'clipped'],
    [noise, 'noisy'],
    [paddedNoise, 'noisy'],
  ]) {
    const result = compareVoice(reference, pcm);
    assert.equal(result.quality, quality);
    assert.equal(result.match, 'uncertain');
    assert.equal(result.ratio, 1);
    assert.ok(result.attemptBars.every(v => v >= 0 && v <= 1));
    if (quality === 'silence') assert.ok(!result.attemptBars.some(Boolean));
  }
});

test('bound comparison length and require adequate sample rates', () => {
  assert.equal(compareVoice(silence, reference).match, 'uncertain');
  for (const pcm of [bursts(.13, [400]), bursts(2.2)]) {
    assert.equal(compareVoice(pcm, pcm).match, 'uncertain');
  }
  const low = bursts(.2, tones, .1, 8000);
  assert.equal(compareVoice(low, low, 8000).match, 'uncertain');
  const high = bursts(.2, tones, .1, 48000);
  assert.equal(compareVoice(high, high, 48000).match, 'close');
  for (const rate of [0, -1, Infinity, NaN]) {
    assert.throws(() => compareVoice(reference, reference, rate), RangeError);
  }
});
