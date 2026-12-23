// Pictures of a solved question. A bank item describes the picture with the same
// numbers that produced its answer, so the drawing and the explanation agree.
const escape = value => String(value ?? '').replace(/[&<>"]/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ltr = value => '<bdi dir="ltr">' + escape(value) + '</bdi>';
export const clockTime = minutes => [Math.floor(minutes / 60), minutes % 60]
  .map(part => String(part).padStart(2, '0')).join(':');
const figure = (kind, label, body) =>
  '<figure class="rq-drawing" data-drawing="' + kind + '" role="img" aria-label="' + escape(label) + '" data-keep-together>' +
  '<div aria-hidden="true">' + body + '</div></figure>';

// Counting on from a full hour is the method in the explanations.
export function hopsBetween(start, end) {
  const at = [start];
  for (let hour = (Math.floor(start / 60) + 1) * 60; hour < end; hour += 60) at.push(hour);
  return [...at, end];
}
function hops({ at, notes = [] }) {
  const steps = at.slice(1).map((end, i) => end - at[i]);
  const label = 'ציר זמן. מתחילים ב־' + clockTime(at[0]) + '. ' + steps.map((n, i) =>
    (notes[i] ? notes[i] + ', ' : '') + n + ' דקות עד ' + clockTime(at[i + 1])).join('. ') + '.';
  return figure('hops', label, at.map((moment, i) => (i ? '<i style="flex-grow:' + steps[i - 1] + '"><b>' +
    ltr(steps[i - 1]) + ' דק׳</b>' + (notes[i - 1] ? '<small>' + escape(notes[i - 1]) + '</small>' : '') + '</i>' : '') +
    '<span>' + clockTime(moment) + '</span>').join(''));
}
function lanes({ people, common }) {
  const from = Math.min(...people.map(p => p.from)), to = Math.max(...people.map(p => p.to));
  const place = (a, b) => 'left:' + 100 * (a - from) / (to - from) + '%;width:' + 100 * (b - a) / (to - from) + '%';
  const label = people.map(p => p.name + ' מ־' + clockTime(p.from) + ' עד ' + clockTime(p.to)).join('. ') +
    '. הזמן המשותף הוא מ־' + clockTime(common[0]) + ' עד ' + clockTime(common[1]) + '.';
  return figure('lanes', label, people.map(p => '<p><strong>' + escape(p.name) + '</strong><span><i style="' + place(p.from, p.to) +
    '"></i><i class="hit" style="' + place(...common) + '"></i></span></p>').join('') +
    '<p><strong>יחד</strong><span><em style="' + place(...common) + '">' + ltr(clockTime(common[0]) + '–' + clockTime(common[1])) + '</em></span></p>');
}
function ruler({ from, to, before }) {
  const end = to + 2, x = cm => 8 + cm * 10, width = x(end) + 8;
  const ticks = Array.from({ length: end + 1 }, (_, cm) =>
    '<path d="M' + x(cm) + ' 30v' + (cm % 5 ? 5 : 9) + '"/>').join('');
  // A long ruler is scaled down on a phone, so its numbers grow to stay at 12px or more.
  const size = Math.max(11, width / 22), numbers = [];
  function print(cm, side = 0) {
    const wide = String(cm).length * size * 0.6, middle = x(cm) + side * (wide / 2 - 2);
    if (numbers.every(other => Math.abs(other.middle - middle) >= (other.wide + wide) / 2 + 2)) numbers.push({ cm, side, wide, middle });
  }
  // The ends of the object come first. Two that are a centimetre apart stand on the
  // outer sides of their lines, and a round number is printed only where it does not touch another.
  const marks = [...new Set([from, to, ...(before || [])])];
  for (const cm of marks) print(cm, marks.includes(cm + 1) ? -1 : marks.includes(cm - 1) ? 1 : 0);
  for (const step of [10, 5]) for (let cm = 0; cm <= end; cm += step) if (!marks.includes(cm)) print(cm);
  const labels = numbers.sort((a, b) => a.cm - b.cm).map(({ cm, side }) => '<text x="' + (x(cm) - side * 2) + '" y="47" dy=".35em"' +
    (side ? ' style="text-anchor:' + (side < 0 ? 'end' : 'start') + '"' : '') + (cm === from || cm === to ? ' class="hit"' : '') + '>' + cm + '</text>').join('');
  const object = (a, b, y, cls) => '<rect class="' + cls + '" x="' + x(a) + '" y="' + y + '" width="' + (b - a) * 10 + '" height="9" rx="2"/>';
  return figure('ruler', 'סרגל. החפץ מונח מ־' + from + ' עד ' + to + ' ס״מ, ואורכו ' + (to - from) + ' ס״מ.',
    '<svg viewBox="0 0 ' + width + ' 58" direction="ltr" style="--number:' + size.toFixed(1) + 'px">' + (before ? object(...before, 4, 'before') : '') + object(from, to, 17, 'object') +
    '<rect class="body" x="2" y="28" width="' + (width - 4) + '" height="28" rx="3"/><g>' + ticks + '</g>' + labels + '</svg>');
}
function blocks({ parts, total }) {
  const label = parts.map(p => (p.kind === 'gone' ? 'יצאו ' : p.label ? p.label + ': ' : '') + (p.text || p.n) + ' ' + p.unit).join(', ') + '.' + (total ? ' ' + total + '.' : '');
  return figure('blocks', label, '<div>' + parts.map(p => '<span data-part="' + p.kind + '" style="flex-grow:' + p.n + '">' + ltr(p.text || p.n) +
    (p.label ? '<small>' + escape(p.label) + '</small>' : '') + '</span>').join('') + '</div>' + (total ? '<p>' + escape(total) + '</p>' : ''));
}
function chips({ items, arrow }) {
  return figure('chips', items.map(item => item.text + (item.out ? ' נפסל' : '')).join(arrow ? ', ואחר כך ' : ', ') + '.',
    items.map((item, i) => (arrow && i ? '<i>←</i>' : '') + '<span' + (item.out ? ' class="out"' : item.hit ? ' class="hit"' : '') + '>' +
      escape(item.text) + '</span>').join(''));
}
const kinds = { hops, lanes, ruler, blocks, chips };
export const solutionDrawing = q => kinds[q?.drawing?.type]?.(q.drawing) || '';
