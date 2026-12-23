// How much room a puzzle gets. The question's own drawing decides whether its
// parts stand side by side or one above the other, so a phone held upright
// does not shrink a wide drawing into a strip.
const clamp = (low, n, high) => Math.max(low, Math.min(high, n));

// Two parts stand apart. Two frames of a storyboard leave room for an arrow.
export const between = (steps, width) => steps ? clamp(26, width * .045, 40) : 14;

// Parts are [x, y, width, height] in the units of the drawing. Rooms and the
// space between two parts are in pixels.
export function arrange(parts, width, height, apart = 14, upright = false) {
  const sum = i => parts.reduce((total, part) => total + part[i], 0);
  const most = i => Math.max(...parts.map(part => part[i]));
  const gaps = apart * (parts.length - 1);
  const row = Math.min((width - gaps) / sum(2), height / most(3));
  const column = Math.min(width / most(2), (height - gaps) / sum(3));
  // Hebrew reads across, so a wide room stacks only for a real gain.
  const stacked = parts.length > 1 && column > row * (upright ? 1 : 1.3);
  const scale = clamp(.05, stacked ? column : row, upright ? 2.1 : 2.6);
  return {stacked, scale, tall: stacked ? sum(3) * scale + gaps : most(3) * scale};
}

// Past a comfortable size a larger answer adds nothing. A regular place does.
const usual = {line: 1.1, rows: 1.2, pairs: 1, split: 1};
const worth = plan => plan.scale * Math.min(plan.option, 1.25) * usual[plan.form];

// The drawing and its three answers share the room. Answers stay in one line,
// as the keys 1, 2 and 3 do. On an upright screen, strips of symbols may take a
// line each or two lines, and the answers to a storyboard may stand beside it.
export function planBoard({question: parts, frame, steps, strips, width, height, upright, gap = 10, pad = 7}) {
  const apart = between(steps, width);
  const above = answers => arrange(parts, width, height - answers, apart, upright);
  // A small example is answered in words, so its answers need one low line.
  if (!frame) {
    const answers = clamp(52, height * .2, 78);
    return {form: 'line', answers, ...above(answers)};
  }
  const [, , wide, high] = frame;
  const card = across => (across - 2 * pad) * high / wide + 2 * pad;
  const option = (across, tall) => Math.min((across - 2 * pad) / wide, (tall - 2 * pad) / high);
  const third = (width - 2 * gap) / 3, half = (width - gap) / 2;
  // The drawing has more to read than an answer, so it keeps most of the height.
  const share = upright ? .42 : height < 300 ? .38 : .34;
  const line = clamp(Math.min(64, height * .4), card(third), Math.min(height * share, upright ? 150 : height));
  const plans = [{form: 'line', answers: line, option: option(third, line), ...above(line)}];
  if (upright && strips) {
    for (const [form, across, lines] of [['rows', width, 3], ['pairs', half, 2]]) {
      const each = clamp(44, Math.min(card(across), (height * .5 - (lines - 1) * gap) / lines), 86);
      const answers = lines * each + (lines - 1) * gap;
      plans.push({form, answers, option: option(across, each), ...above(answers)});
    }
  }
  if (upright && steps) {
    const side = (width - 14) * .47, each = Math.min(card(side), (height - 2 * gap) / 3);
    plans.push({form: 'split', side, answers: 3 * each + 2 * gap, option: option(side, each),
      ...arrange(parts, width - 14 - side, height, apart, upright)});
  }
  const best = plans.reduce((a, b) => worth(b) > worth(a) ? b : a);
  // A short drawing leaves room over. Let the answers grow into part of it.
  if (best.form === 'line')
    best.answers = Math.min(Math.max(card(third), line), line + (height - line - best.tall) * .5, line * 1.4);
  return best;
}
