import { instrumentData } from './physics-instrument-data.js';
import { instrumentTours } from './physics-instrument-tours.js';
import { benchModels } from './physics-bench-models.js';
import { benchDrawings } from './physics-bench-drawings.js';
import { sky, text } from './space-art.js';

const fmt = (n) => String(Number(n.toFixed(2)));
const duration = 4;
const sourceLabel = 'OpenStax · College Physics';
// Two pure tones with the graph's frequencies and relative amplitudes form
// the physical beat. A short fade avoids adding a click to either endpoint.
function hearTuningForks(context, parameters, onEnd) {
  const start = context.currentTime;
  const stop = start + 2;
  const output = context.createGain();
  output.gain.setValueAtTime(0, start);
  output.gain.linearRampToValueAtTime(0.075, start + 0.025);
  output.gain.setValueAtTime(0.075, stop - 0.025);
  output.gain.linearRampToValueAtTime(0, stop);
  output.connect(context.destination);
  const forks = [[440, 1], [440 + parameters.difference, parameters.amplitude]].map(([frequency, gain]) => {
    const oscillator = context.createOscillator(), level = context.createGain();
    oscillator.frequency.value = frequency;
    level.gain.value = gain;
    oscillator.connect(level).connect(output);
    oscillator.start(start);
    oscillator.stop(stop);
    return { oscillator, level };
  });
  forks[1].oscillator.onended = onEnd;
  return () => {
    for (const { oscillator, level } of forks) {
      oscillator.onended = null;
      oscillator.stop();
      oscillator.disconnect();
      level.disconnect();
    }
    output.disconnect();
  };
}
const controlsFor = (data) =>
  data.dials.map(([id, label, values, unit, initial]) => ({
    id,
    label,
    min: values[0],
    max: values.at(-1),
    step: Math.min(values[1] - values[0], values[2] - values[1]),
    value: initial ?? values[1],
    options: values.map((value, index) => ({ value, label: data.optionLabels?.[id]?.[index] ?? (fmt(value) + ' ' + unit).trim() })),
  }));
function secondary(id, value) {
  if (id === 'parallel-branches')
    return ' · זרם תחתון ' + fmt(value.lower) + ' · סך הכול ' + fmt(value.total) + ' אמפר';
  if (id === 'tuning-beats') return ' · משרעת מזערית ' + fmt(value.minimum);
  if (id === 'pulley-lift') return ' · חבל שנמשך ' + fmt(value.rope) + ' מטר';
  if (id === 'friction-brake') return ' · מהירות כעת ' + fmt(value.speed) + ' מ׳ לשנייה';
  if (id === 'gas-piston') return ' · נפח כעת ' + fmt(value.current) + ' ליטר';
  if (id === 'capacitor-charge') return ' · קבוע זמן ' + fmt(value.tau) + ' שניות';
  return '';
}
function instrument(id, data) {
  const controls = controlsFor(data);
  const [primary, secondaryDial] = controls,
    [quantity, label, unit] = data.output;
  const model = benchModels[id];
  const setupDefaults = Object.fromEntries(controls.map((c) => [c.id, c.value]));
  const measure = (p) => model(p, duration)[quantity];
  const formatted = (n) => fmt(n) + ' ' + unit;
  const mainReading = (value) => {
    if (id === 'mixing-cups' && value.mixed === 0) return 'הכלי המרכזי עדיין ריק';
    if (id === 'echo-ranging' && !value.returned)
      return 'ממתינות להד · ' + fmt(value.elapsed) + ' שניות';
    return label + ' ' + formatted(value[quantity]);
  };
  const reading = (p, t) => {
    const value = model(p, t);
    return mainReading(value) + secondary(id, value);
  };
  const [low, mid, high] = primary.options;
  const changes = [
    [primary, mid, high],
    [secondaryDial, secondaryDial.options[0], secondaryDial.options[2]],
    [primary, high, low],
    [secondaryDial, secondaryDial.options[2], secondaryDial.options[1]],
    [primary, low, mid],
  ];
  const challenges = changes.map(([dial, from, to], i) => {
    const setup = { ...setupDefaults, [dial.id]: from.value };
    const target = { [dial.id]: to.value };
    // Later flights transfer the same idea to a different setting of the other dial.
    if (i === 3) setup[primary.id] = low.value;
    if (i === 4) setup[secondaryDial.id] = secondaryDial.options[2].value;
    const a = measure(setup),
      b = measure({ ...setup, ...target });
    const prediction = data.predictions?.[i];
    const numeric = prediction?.type !== 'comparison' && (i === 2 || i === 4);
    const choices = numeric
      ? primary.options.map((o) => formatted(measure({ ...setup, [primary.id]: o.value })))
      : ['גבוהה יותר', 'נמוכה יותר', 'אותה קריאה'];
    const answer = numeric ? choices.indexOf(formatted(b)) : b > a ? 0 : b < a ? 1 : 2;
    const task =
      i === 0
        ? instrumentTours[id].change
        : 'כווני את הבורר ״' + dial.label + '״ לערך ' + to.label + '.';
    const meterQuestion = numeric
      ? 'איזו קריאה תתקבל בסוף ההרצה במד ״' + label + '״?'
      : 'בהשוואה להרצה הראשונה, איזו קריאה תתקבל בסוף במד ״' + label + '״?';
    return {
      setup,
      target,
      task,
      predict: prediction?.predict ?? (i === 4 ? data.transferQuestion : meterQuestion),
      ...(i === 4 ? {kind: 'transfer', choiceOrder: data.transferOrder} : {}),
      choices: prediction?.choices ?? choices,
      answer: prediction?.answer ?? answer,
      hint: prediction?.hint ?? (i === 4 ? data.transferHint : data.idea),
      why: prediction?.why ?? (data.idea +
        ' בהרצה הראשונה התקבלה הקריאה ' +
        formatted(a) +
        ' ובשנייה ' +
        formatted(b) +
        '.'),
    };
  });
  const mysteryHint = data.mysteryHint ?? 'השווי את המדידה הסופית למדידת הייחוס. ' + data.idea;
  for (const [answer, o] of primary.options.entries()) {
    const target = { [primary.id]: o.value },
      setup = { ...setupDefaults };
    challenges.push({
      kind: 'mystery',
      setup,
      target,
      referenceLabel: primary.label + ' · ' + mid.label,
      task: 'קחי מדידת ייחוס במכשיר. אחריה תגלי איך כיוונו אותו במדידה המסתורית.',
      predict: data.mysteryQuestion ?? 'איזו הגדרה של ״' + primary.label + '״ מתאימה למדידה?',
      observation: label + ' ' + formatted(measure({ ...setup, ...target })),
      choices: primary.options.map((item) => item.label),
      answer,
      hint: mysteryHint,
      why: 'ההגדרה הייתה ' + o.label + '. ' + data.idea,
    });
  }
  // A first reading can show just the instrument. The same state drives the
  // regular numeric summary on all the other experiment screens.
  function drawObservation(ctx, p, t) {
    const value = model(p, t);
    sky(ctx, '#152b43', '#183745');
    benchDrawings[id](ctx, p, t, value);
    return value;
  }
  return {
    id,
    title: data.title,
    concept: data.concept,
    intro: instrumentTours[id].question,
    controls,
    duration,
    modelNote: data.note,
    fact: { text: data.fact, source: sourceLabel, url: data.url },
    challenges,
    readout: reading,
    drawObservation,
    ...(id === 'echo-ranging' ? { audioArrival: (p) => 4 * model(p, 0).delay } : {}),
    ...(id === 'tuning-beats' ? { audition: { label: 'להאזנה לקולנים', play: hearTuningForks } } : {}),
    draw(ctx, p, t) {
      const v = drawObservation(ctx, p, t);
      text(ctx, mainReading(v), 400, 324, '#ffe09b', 24);
      text(ctx, secondary(id, v).replace(/^ · /, '') || data.detail, 400, 365, '#c8e9e3', 17);
    },
  };
}
export const physicsInstruments = Object.entries(instrumentData).map(([id, data]) =>
  instrument(id, data),
);
