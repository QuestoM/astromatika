import { instrumentData } from './physics-instrument-data.js';
import { instrumentTours } from './physics-instrument-tours.js';
import { benchModels } from './physics-bench-models.js';
import { benchDrawings } from './physics-bench-drawings.js';
import { sky, text } from './space-art.js';

const fmt = (n) => String(Number(n.toFixed(2)));
const duration = 4;
const sourceLabel = 'OpenStax · College Physics';
const controlsFor = (data) =>
  data.dials.map(([id, label, values, unit, initial]) => ({
    id,
    label,
    min: values[0],
    max: values.at(-1),
    step: Math.min(values[1] - values[0], values[2] - values[1]),
    value: initial ?? values[1],
    options: values.map((value) => ({ value, label: (fmt(value) + ' ' + unit).trim() })),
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
    const numeric = i === 2 || i === 4;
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
      predict: i === 4 ? data.transferQuestion : meterQuestion,
      ...(i === 4 ? {choiceOrder: data.transferOrder} : {}),
      choices,
      answer,
      hint: i === 4 ? data.transferHint : data.idea,
      why:
        data.idea +
        ' בהרצה הראשונה התקבלה הקריאה ' +
        formatted(a) +
        ' ובשנייה ' +
        formatted(b) +
        '.',
    };
  });
  const mysteryHint = 'השווי את המדידה הסופית למדידת הייחוס. ' + data.idea;
  for (const [answer, o] of primary.options.entries()) {
    const target = { [primary.id]: o.value },
      setup = { ...setupDefaults };
    challenges.push({
      kind: 'mystery',
      setup,
      target,
      referenceLabel: primary.label + ' · ' + mid.label,
      task: 'קחי מדידת ייחוס במכשיר. אחריה תגלי איך כיוונו אותו במדידה המסתורית.',
      predict: 'איזו הגדרה של ״' + primary.label + '״ מתאימה למדידה?',
      observation: label + ' ' + formatted(measure({ ...setup, ...target })),
      choices: primary.options.map((item) => item.label),
      answer,
      hint: mysteryHint,
      why: 'ההגדרה הייתה ' + o.label + '. ' + data.idea,
    });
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
    ...(id === 'echo-ranging' ? { audioArrival: (p) => 4 * model(p, 0).delay } : {}),
    draw(ctx, p, t) {
      sky(ctx, '#152b43', '#183745');
      const v = model(p, t);
      benchDrawings[id](ctx, p, t, v);
      text(ctx, mainReading(v), 400, 324, '#ffe09b', 24);
      text(ctx, secondary(id, v).replace(/^ · /, '') || data.detail, 400, 365, '#c8e9e3', 17);
    },
  };
}
export const physicsInstruments = Object.entries(instrumentData).map(([id, data]) =>
  instrument(id, data),
);
