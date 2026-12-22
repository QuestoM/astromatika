// Draws a puzzle as tiles, tables and stations. The same markup is used while
// she solves, after she solves and in the notebook, so the picture she reasoned
// about stays in front of her and only the missing number changes.
import { readPuzzle, sequenceJumps } from './math-feedback.js';

const glyphs = {
  back: '<path d="m10 6-6 6 6 6M4 12h16"/>',
  exit: '<path d="M8 4h-4v16h4m5-13 5 5-5 5m-4-5h9"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  light: '<path d="M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8zM9 20h6m-5 2h4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  retry: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  book: '<path d="M3 5.5c3.3-1.1 5.9-.6 9 1.3 3.1-1.9 5.7-2.4 9-1.3v13c-3.1-.9-6.2-.3-9 1.3-2.9-1.6-5.9-2.2-9-1.3zM12 7v12"/>',
  exam: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6m-6 4h4"/>',
  rocket: '<path d="M9 15c-1.1-2.8-.3-5.2 2.2-7.7 2.3-2.3 5.4-3.7 8.3-3.8-.1 3-1.4 6.1-3.8 8.5-2.4 2.4-4.9 3.3-6.7 3zm-1.3-4.6-3.5.5L3 15l5.1-.4m5.5 1.3-.4 4-4.2 1 1-5.1M6.5 17.5l-3 3"/><circle cx="15" cy="8.5" r="1.4"/>',
  trail: '<circle cx="5" cy="16" r="2"/><circle cx="12" cy="10" r="2"/><circle cx="19" cy="7" r="2"/><path d="m7 14.5 3-3m4-2.5 3-1.3"/>',
  spark: '<path d="m12 2 2.4 7.4L22 12l-7.6 2.5L12 22l-2.4-7.5L2 12l7.6-2.6z"/>',
  machine: '<rect x="5" y="6.5" width="14" height="11" rx="2"/><path d="M2 12h3m14 0h3M10 4v2m4-2v2m-4 12v2m4-2v2m-4-6 2-4 2 4"/>',
  route: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h6a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h6"/>',
  pilot: '<path d="M3.5 16V12a8.5 8.5 0 0 1 17 0v4l-3 3.5h-11z"/><rect x="6.5" y="9" width="11" height="6.5" rx="3"/><path d="M8 20v1h8v-1"/>',
  medal: '<path d="m7 14-2 7 4.5-2 2 2.5 2.5-8m2 1 2 6-4.5-2"/><circle cx="12" cy="9" r="6.5"/><path d="m12 6 1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 8.3l2-.3z"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM15 9a5 5 0 0 1 0 6m2.5-9a9 9 0 0 1 0 12"/>',
};
export const icon = (name, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`;

export const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const ltr = html => '<bdi dir="ltr">' + html + '</bdi>';
const hebrew = value => /[֐-׿]/.test(value);
export const textMath = value => hebrew(value) ? '<bdi dir="rtl">' + escape(value) + '</bdi>' : ltr(escape(value));

// Running text keeps every isolated equation on one line and in its own direction.
export const prose = value => escape(value).replace(/\u2066([^\u2069]*)\u2069/g, '<bdi class="fe-inline" dir="ltr">$1</bdi>');

// The missing number: open, tried on for size, or found.
function gap(view) {
  if (view.solved) return '<b class="fe-gap is-solved">' + escape(view.answer) + '</b>';
  if (view.trial != null) return '<b class="fe-gap is-trial">' + escape(view.trial) + '</b>';
  return '<b class="fe-gap">?</b>';
}
const withGap = (text, view) => escape(text).replace('?', gap(view));

// On a clock face every jump goes forward, also past twelve.
const clockJumps = hours => hours.slice(1).map((hour, i) => '+' + ((hour - hours[i] + 12) % 12 || 12));

function sequence(items, view, clock) {
  const marked = items.filter(item => item.marked), repair = marked.length === 1 && !marked[0].gap;
  const cells = items.map(item => {
    const found = repair && item.marked && view.solved;
    const text = found ? '[' + gap(view) + ']' : withGap(item.text, view);
    return `<span class="fe-tile${item.gap ? ' is-gap' : ''}${item.marked && !found ? ' is-marked' : ''}"><span>${text}</span></span>`;
  }).join('');
  // Once the number is in place, the jumps between neighbours show why it fits.
  const values = items.map(item => item.gap || repair && item.marked ? Number(view.answer) : item.value);
  const jumps = view.solved && marked.length < 2 ? clock ? clockJumps(values) : sequenceJumps(values) : null;
  const labels = jumps ? jumps.map((jump, i) => `<i style="grid-column:${i + 1}/span 2">${escape(jump)}</i>`).join('') : '';
  return `<div class="flight-equation is-sequence${items.length > 6 ? ' is-long' : ''}" dir="ltr" style="--tiles:${items.length}">${cells}${labels}</div>`;
}

function chain(items, view) {
  return '<div class="flight-equation is-chain" dir="ltr">' + items.map((item, i) =>
    (i ? '<i aria-hidden="true">→</i>' : '') +
    `<span class="${item.button ? 'fe-button' : 'fe-tile'}${item.gap ? ' is-gap' : ''}">${withGap(item.button ? item.text.replace(/^\((.*)\)$/, '$1') : item.text, view)}</span>`).join('') + '</div>';
}

function rules(puzzle, view) {
  return '<div class="flight-equation is-rules">' +
    `<div class="fe-rules" role="group" aria-label="${puzzle.rules.length > 1 ? 'הכללים' : 'הכלל'}">` + puzzle.rules.map(rule => '<p>' + ltr(escape(rule)) + '</p>').join('') + '</div>' +
    '<p class="fe-ask">' + ltr(withGap(puzzle.ask, view)) + '</p></div>';
}

function words(lines, view) {
  const line = text => {
    if (/^\[/.test(text)) return '<p class="fe-chips" dir="ltr">' + text.split(/\s{2,}/).map(pair => '<span class="fe-tile"><span>' + withGap(pair, view) + '</span></span>').join('') + '</p>';
    if (hebrew(text)) return '<p class="fe-facts">' + text.split(' · ').map(fact => '<span>' + escape(fact) + '</span>').join('') + '</p>';
    return '<p class="fe-ask">' + ltr(withGap(text, view)) + '</p>';
  };
  return '<div class="flight-equation is-text">' + lines.map(line).join('') + '</div>';
}

function pairs(rows, view) {
  const cell = value => `<span class="fp-cell${String(value).includes('?') ? ' is-gap' : ''}">${withGap(value, view)}</span>`;
  return `<div class="flight-pairs" dir="ltr" role="group" aria-label="זוגות קלט ופלט">
    <div class="fp-row fp-key"><span>קלט</span><i aria-hidden="true"></i><span>פלט</span></div>
    ${rows.map(([input, output]) => `<div class="fp-row">${cell(input)}<i aria-hidden="true">→</i>${cell(output)}</div>`).join('')}
  </div>`;
}

function stations({ top, bottom, operationLabel = '' }, view) {
  const unknown = value => String(value).includes('?') ? ' is-gap' : '';
  // She works out an open leg from the two stations beside it. The solved map writes it in.
  const leg = (value, i) => {
    if (value !== '…' || !view.solved) return `<b class="${unknown(value).trim()}">${withGap(value, view)}</b>`;
    const step = bottom[i + 1] - bottom[i];
    return `<b class="is-found">${step < 0 ? '−' : '+'}${Math.abs(step)}</b>`;
  };
  return `<div class="flight-map-wrap"><div class="flight-map" dir="ltr" style="--stops:${bottom.length}">${
    bottom.map((value, i) => `<span class="fm-stop${unknown(value)}" style="grid-column:${2 * i + 1}">${withGap(value, view)}</span>` +
      (i < top.length ? `<span class="fm-leg" style="grid-column:${2 * i + 2}">${leg(top[i], i)}<i aria-hidden="true"></i></span>` : '')).join('')
  }</div>${operationLabel && !(view.solved && /חסר/.test(operationLabel)) ? `<p class="flight-map-key">${textMath(operationLabel)}</p>` : ''}</div>`;
}

// view: { trial } while she is choosing, { solved: true } once the number is found.
export function drawPuzzle(q, view = {}) {
  const shown = { ...view, answer: q.options[q.answer] }, puzzle = readPuzzle(q);
  switch (puzzle.kind) {
    case 'sequence': return sequence(puzzle.items, shown, /^השעות/.test(q.prompt));
    case 'chain': return chain(puzzle.items, shown);
    case 'rules': return rules(puzzle, shown);
    case 'pairs': return pairs(puzzle.pairs, shown);
    case 'map': return stations(puzzle, shown);
    default: return words(puzzle.lines, shown);
  }
}
