// Local comparison of two short mono recordings, sampled at the same rate.
// No transcript, speaker identity or language model. A similar sound alone
// cannot confirm a word or distinguish two homophones.
const barCount = 38;

function inspect(samples, hop) {
  const levels = [];
  const lag = Math.max(1, Math.round(hop / 160));
  let power = 0, differences = 0, clipped = 0;
  for (let i = 0; i < samples.length; i += hop) {
    const end = Math.min(samples.length, i + hop), count = end - i;
    let sum = 0, squares = 0;
    for (let j = i; j < end; j++) {
      const x = samples[j];
      sum += x;
      squares += x * x;
      if (Math.abs(x) >= .995) clipped++;
      if (j >= i + lag) differences += (x - samples[j - lag]) ** 2;
    }
    // 10 ms RMS with DC removed. A constant mic offset is silence.
    const energy = Math.max(0, squares - sum * sum / count);
    power += energy;
    levels.push(Math.sqrt(energy / count));
  }
  const sorted = [...levels].sort((a, b) => a - b);
  const floor = sorted[Math.floor(.1 * levels.length)] || 0;
  // Short utterances may occupy less than 8% of a recording. Require at
  // least 60 ms near the peak so isolated taps do not raise their gate.
  const sustainedPeak = sorted.at(-6) >= .001 ? sorted.at(-6) : sorted.at(-2) || 0;
  const loud = Math.max(sorted[Math.floor(.92 * levels.length)] || 0, .28 * sustainedPeak);
  const gate = Math.max(.001, .06 * loud, Math.min(.34 * loud, floor * 2.4));
  // A tap at either end of a recording shouldn't count as a long pause.
  const audible = value => value >= gate;
  const sustained = (value, i) => audible(value) && audible(levels[i + 1]) && audible(levels[i + 2]);
  const start = levels.findIndex(sustained);
  const span = start < 0 ? [] : levels.slice(start, levels.findLastIndex(sustained) + 3);
  const active = span.filter(audible).length;
  const noisy = differences > power * (floor > loud * .37 ? .5 : 1.5);
  const quality = !Number.isFinite(power) || !active || loud < .001 ? 'silence'
    : active < 8 ? 'short'
    : clipped > active * hop * .01 ? 'clipped'
    : noisy ? 'noisy'
    : 'ok';
  const bars = Array.from({length:barCount}, (_, i) => {
    const first = Math.floor(i * span.length / barCount);
    const end = Math.ceil((i + 1) * span.length / barCount);
    let peak = 0;
    for (let j = first; j < end; j++) peak = Math.max(peak, span[j]);
    return quality === 'silence' ? 0 : Math.min(1, Math.sqrt(peak / loud));
  });
  return {start, length:span.length, quality, loud, bars};
}

// Broad overlapping bands emphasize speech patterns over exact vocal pitch.
const centers = [210,365,540,750,985,1235,1520,1850,2210,2630,3100,3640,4260,4990,5840,6740];
function spectrum(samples, {start, length, loud}, hop, rate) {
  const frames = Array.from({length}, () => new Float32Array(centers.length));
  for (const [k, hz] of centers.entries()) {
    // Two cascaded constant-peak bandpass biquads, Q = 3.2.
    const angle = 2 * Math.PI * hz / rate;
    const alpha = Math.sin(angle) / (2 * 3.2);
    const c = alpha / (1 + alpha), a = 2 * Math.cos(angle) / (1 + alpha), b = (1 - alpha) / (1 + alpha);
    let y1 = 0, y2 = 0, z1 = 0, z2 = 0;
    for (let f = 0; f < length; f++) {
      const base = (start + f) * hop;
      let energy = 0;
      for (let i = base; i < base + hop; i++) {
        const y = c * ((samples[i] || 0) - (samples[i - 2] || 0)) + a * y1 - b * y2;
        const z = c * (y - y2) + a * z1 - b * z2;
        y2 = y1;
        y1 = y;
        z2 = z1;
        z1 = z;
        energy += z * z;
      }
      frames[f][k] = energy;
    }
  }
  // Smooth over 30 ms. Remove frame volume and reduce the effect of a
  // persistent difference in tone, e.g. between microphones.
  const mean = new Float32Array(centers.length);
  const vectors = frames.map((frame, i) => {
    const previous = frames[i - 1] || frame, next = frames[i + 1] || frame;
    const vector = new Float32Array(centers.length);
    let sum = 0;
    for (let k = 0; k < vector.length; k++) {
      const energy = (previous[k] + frame[k] * 2 + next[k]) / (4 * hop * loud * loud);
      vector[k] = Math.log(energy + 1e-6);
      sum += vector[k];
    }
    for (let k = 0; k < vector.length; k++) {
      vector[k] -= sum / vector.length;
      mean[k] += vector[k] / length;
    }
    return vector;
  });
  for (const vector of vectors) {
    let norm = 1;
    for (let k = 0; k < vector.length; k++) {
      vector[k] -= .65 * mean[k];
      norm += vector[k] ** 2;
    }
    norm = Math.sqrt(norm);
    for (let k = 0; k < vector.length; k++) vector[k] /= norm;
  }
  return vectors;
}

// Bounded dynamic time warping aligns moderately stretched syllables in
// sequence. A detour costs extra, and only two rows need to be kept.
function distance(a, b) {
  const n = b.length;
  let prev = new Float64Array(n + 1).fill(Infinity), row = new Float64Array(n + 1);
  prev[0] = 0;
  for (let i = 1; i <= a.length; i++) {
    row.fill(Infinity);
    const lo = Math.max(1, Math.floor((i / a.length - .2) * n));
    const hi = Math.min(n, Math.ceil((i / a.length + .2) * n));
    for (let j = lo; j <= hi; j++) {
      let diff = 0;
      for (let k = 0; k < centers.length; k++) diff += (a[i - 1][k] - b[j - 1][k]) ** 2;
      row[j] = Math.min(prev[j - 1] + 2 * diff, Math.min(prev[j], row[j - 1]) + diff + .08);
    }
    [prev, row] = [row, prev];
  }
  return prev[n] / (a.length + n);
}

// Ratio is elapsed attempt time / model time, including pauses between
// words. Suppress comparison for very short, noisy or absent audio.
export function compareVoice(reference, attempt, rate = 16000) {
  if (!Number.isFinite(rate) || rate < 8000 || rate > 192000) throw RangeError('Invalid sample rate');
  const hop = Math.round(rate / 100);
  const ref = inspect(reference, hop), mic = inspect(attempt, hop);
  const result = {
    quality:mic.quality, speed:'similar', ratio:1, match:'uncertain',
    referenceBars:ref.bars, attemptBars:mic.bars,
    // Keep 150 ms for softer consonants, but remove the long waits for
    // the microphone to open and the automatic stop to trigger.
    from:Math.max(0, mic.start - 15) * hop,
    to:Math.min(attempt.length, (mic.start + mic.length + 15) * hop),
  };
  if (ref.quality !== 'ok' || mic.quality !== 'ok') return result;
  result.ratio = mic.length / ref.length;
  if (Math.abs(ref.length - mic.length) >= 10)
    result.speed = result.ratio < .76 ? 'faster' : result.ratio > 1.32 ? 'slower' : 'similar';
  // Avoid confident feedback on tiny snippets, very different durations
  // and sample rates too low for the upper bands. Cap work at 6 seconds.
  if (rate < 16000 || Math.min(ref.length, mic.length) < 24 || Math.max(ref.length, mic.length) > 600 ||
      result.ratio < .65 || result.ratio > 1.55) return result;
  const d = distance(spectrum(reference, ref, hop, rate), spectrum(attempt, mic, hop, rate));
  // Intentionally conservative. Other readings of the same word frequently
  // fall outside this range, so 'uncertain' cannot be treated as an error.
  if (d < .34) result.match = 'close';
  return result;
}
