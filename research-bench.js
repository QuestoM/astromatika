// Things to try before the first units question. Every drawing and readout comes
// from the same state, and nothing here is scored or saved.
const num = value => '<bdi dir="ltr">' + value.toLocaleString('en-US') + '</bdi>';
// The box is 20 × 10 × 10 cm, so its length and its volume agree.
const box = { length: 20, mass: 300, volume: 2000 };
// A cup of dry sand weighs about 160 grams, a cup of loose cotton about 5.
const cups = { cotton: { name: 'כותנה', mass: 5 }, sand: { name: 'חול יבש', mass: 160 } };

export function benchStart(topic) {
  return { topic, ...({ small: { mm: 4, moved: false }, litre: { cups: 0 }, tools: { tool: '', seen: [] },
    density: { cup: '', seen: [] } }[topic]) };
}
const add = (list, value) => list.includes(value) ? list : [...list, value];
export function benchAction(state, action) {
  const [verb, value] = action.split('-');
  if (verb === 'mm') {
    const mm = value === 'start' ? 0 : state.mm + Number(value);
    return { ...state, mm: Math.max(0, Math.min(30, mm)), moved: true };
  }
  if (verb === 'pour') return { ...state, cups: Math.min(4, state.cups + 1) };
  if (verb === 'empty') return { ...state, cups: 0 };
  if (verb === 'tool') return { ...state, tool: value, seen: add(state.seen, value) };
  if (verb === 'weigh') return { ...state, cup: value, seen: add(state.seen, value) };
  return state;
}
export function rulerReading(mm) {
  const whole = Math.floor(mm / 10), rest = mm % 10;
  const parts = [whole && num(whole) + ' ס״מ', rest && num(rest) + ' מ״מ'].filter(Boolean);
  return num(mm) + ' מ״מ' + (whole ? ' = ' + parts.join(' ועוד ') : '');
}
// The view box hugs the drawing, so on a phone the drawing takes the whole width of the bench.
const svg = (width, height, body, x = 0, y = 0) => '<svg viewBox="' + [x, y, width, height].join(' ') + '" aria-hidden="true" direction="ltr">' + body + '</svg>';

const models = {
  kilo({ bags = 0 }) {
    const n = Math.max(0, Math.min(4, Number(bags) || 0)), full = n === 4;
    return {
      done: full, title: 'כמה שקיות ימלאו קילוגרם?',
      text: full ? 'קילו פירושו אלף. גם בקילומטר אחד יש אלף מטרים.' : 'בכל שקית יש 250 גרם. הניחי שקיות על המאזניים.',
      picture: '<div class="rq-scale-pan" aria-hidden="true">' + Array.from({ length: 4 }, (_, i) =>
        '<i class="' + (i < n ? 'rq-bag' : 'rq-bag-space') + '">' + (i < n ? '250' : '') + '</i>').join('') + '</div>',
      reading: full ? '<bdi dir="ltr">4 × 250 = 1,000</bdi> גרם · קילוגרם אחד' : num(n * 250) + ' גרם',
      actions: full ? [['unit-empty', 'רוקני את הכף']] : [['unit-bag', 'הניחי שקית · 250 גרם']], attribute: 'data-rq',
    };
  },
  small({ mm, moved }) {
    const ticks = Array.from({ length: 31 }, (_, i) =>
      '<path d="M' + (10 + i * 10) + ' 46v' + (i % 10 ? i % 5 ? 13 : 19 : 27) + '"/>').join('');
    return {
      done: moved, title: 'מה מסתתר בין המספרים בסרגל?',
      text: 'גררי את הקצה של הפס, או השתמשי בכפתורים. מה קורה אחרי עשרה מילימטרים?',
      picture: '<div class="rq-mm" style="--mm:' + mm + '">' + svg(320, 96,
        '<rect class="strip" x="10" y="14" width="' + mm * 10 + '" height="26" rx="3"/>' +
        '<rect class="wood" x="2" y="44" width="316" height="50" rx="6"/><g>' + ticks + '</g>' +
        [0, 1, 2, 3].map(cm => '<text x="' + (10 + cm * 100) + '" y="88">' + cm + '</text>').join('')) +
        '<input type="range" min="0" max="30" step="1" value="' + mm + '" data-bench-range dir="ltr" aria-label="אורך הפס במילימטרים"></div>',
      reading: rulerReading(mm),
      actions: [['mm-1', 'עוד מילימטר', mm >= 30], ['mm-10', 'עוד סנטימטר', mm > 20], ['mm-start', 'מההתחלה', mm === 0]],
    };
  },
  litre({ cups: n }) {
    const full = n === 4, y = 118 - n * 24;
    return {
      done: full, title: 'איך כוסות קטנות ממלאות ליטר?',
      text: full ? 'ארבע כוסות של 250 מ״ל מילאו ליטר אחד.' : 'בכל כוס יש 250 מ״ל מים. מזגי אותן לכלי, אחת אחרי השנייה.',
      picture: svg(242, 124, '<path class="water" d="M149 ' + y + 'h86v' + (118 - y) + 'h-86z"/>' +
        '<path class="glass" d="M145 10h94l-4 110h-86z"/>' + [1, 2, 3, 4].map(i =>
          '<path class="mark" d="M149 ' + (118 - i * 24) + 'h16"/><text x="169" y="' + (122 - i * 24) + '">' + (i * 250).toLocaleString('en-US') + '</text>').join('') +
        [0, 1, 2, 3].map(i => { const x = 3 + (i % 2) * 64, top = 8 + Math.floor(i / 2) * 60;
          return (i < 4 - n ? '<path class="water" d="M' + (x + 4) + ' ' + (top + 14) + 'h46l-3 34h-40z"/>' : '') +
            '<path class="glass" d="M' + x + ' ' + top + 'h54l-6 50h-42z"/>'; }).join('')),
      reading: full ? '<bdi dir="ltr">4 × 250 = 1,000</bdi> מ״ל · ליטר אחד' : num(n * 250) + ' מ״ל',
      actions: full ? [['empty', 'רוקני את הכלי']] : [['pour', 'מזגי כוס · 250 מ״ל']],
    };
  },
  tools({ tool, seen }) {
    const at = { ruler: ['אורך', num(box.length) + ' ס״מ'], scale: ['מסה', num(box.mass) + ' גרם'], cup: ['נפח', num(box.volume) + ' מ״ל'] }[tool];
    const lift = tool === 'scale' ? -14 : 0;
    const parcel = '<g transform="translate(0 ' + lift + ')"><path class="side" d="M80 46l18-16h142l-18 16z"/><path class="side dark" d="M222 46l18-16v52l-18 16z"/><path class="front" d="M80 46h142v52h-142z"/></g>';
    return {
      done: seen.length === 3, title: 'מה רוצות למדוד?',
      text: 'לפנייך קופסה ריקה אחת. בחרי כלי וגלי מה הוא מודד בה.',
      picture: svg(272, 114, parcel +
        (tool === 'ruler' ? '<rect class="wood" x="72" y="104" width="160" height="20" rx="3"/>' + Array.from({ length: 21 }, (_, i) =>
          '<path d="M' + (80 + i * 7.1) + ' 104v' + (i % 5 ? 5 : 10) + '"/>').join('') + '<text x="80" y="122">0</text><text x="222" y="122">20</text>' :
        tool === 'scale' ? '<path class="metal" d="M62 86h178v9h-178zM92 95h118l12 30h-142z"/><rect class="screen" x="118" y="101" width="66" height="19" rx="3"/><text class="light" x="151" y="115">300</text>' :
        tool === 'cup' ? '<path class="water" d="M81 60h140v37h-140z"/><path class="water" d="M254 42h34l-2 54h-30z"/><path class="glass" d="M250 32h42l-4 66h-34z"/>' : ''), 24, 13),
      reading: at ? 'כאן מדדנו ' + at[0] + ': ' + at[1] : 'איזה כלי ננסה?',
      actions: [['tool-ruler', 'סרגל'], ['tool-scale', 'מאזניים'], ['tool-cup', 'כוס מדידה']], pressed: 'tool-' + tool, seen: seen.map(name => 'tool-' + name),
    };
  },
  density({ cup, seen }) {
    const glass = (kind, x) => {
      // A cup comes down on its scales together with the reading.
      const weighed = seen.includes(kind);
      return '<g transform="translate(' + x + ' ' + (weighed ? 6 : -4) + ')"><path class="' + kind + '" d="M7 24h66l-5 46h-56z"/>' +
        '<path class="glass" d="M4 8h72l-7 64h-58z"/><path class="mark" d="M6 24h14"/><text x="40" y="20">100</text></g>' +
        '<path class="metal" d="M' + (x - 8) + ' 80h96v7h-96zM' + (x + 6) + ' 87h68l8 30h-84z"/><rect class="screen" x="' + (x + 10) + '" y="93" width="60" height="19" rx="3"/>' +
        '<text class="light" x="' + (x + 40) + '" y="107">' + (weighed ? cups[kind].mass : '') + '</text>';
    };
    const both = seen.length === 2;
    return {
      done: both, title: 'האם כוס מלאה תמיד שוקלת אותו דבר?',
      text: 'שתי הכוסות מלאות עד קו 100 מ״ל, והמאזניים אופסו עם כוס ריקה. מה יראו המאזניים?',
      picture: svg(224, 122, glass('sand', 12) + glass('cotton', 132)),
      reading: both ? 'אותו נפח: <span>חול ' + num(cups.sand.mass) + ' גרם,</span> <span>כותנה ' + num(cups.cotton.mass) + ' גרם</span>' : cup ? cups[cup].name + ': 100 מ״ל, ' + num(cups[cup].mass) + ' גרם' : 'אותו נפח בשתי הכוסות',
      actions: [['weigh-sand', 'שקלי את החול'], ['weigh-cotton', 'שקלי את הכותנה']], pressed: 'weigh-' + cup, seen: seen.map(name => 'weigh-' + name),
    };
  },
};
export function benchView(topic, state, exits) {
  const { done, title, text, picture, reading, actions, attribute = 'data-bench', pressed, seen } = models[topic](state);
  // Everything on the bench may be tried in any order. One button stands out as the next step.
  const next = !done && actions.find(([act]) => !seen?.includes(act))[0];
  const choices = actions.map(([act, label, off]) => '<button type="button" ' + attribute + '="' + act + '" class="' +
    (act === next ? 'rq-primary' : '') + '"' + (off ? ' disabled' : '') +
    (seen ? ' aria-pressed="' + (pressed === act) + '"' : '') + '>' + label + '</button>').join('');
  return { done, body: '<section class="rq-bench" data-topic="' + topic + '"><div class="rq-bench-copy"><h2 tabindex="-1">' + title + '</h2><p>' + text +
    '</p></div><div class="rq-bench-model">' + picture + '<output aria-live="polite">' + reading + '</output></div><div class="rq-bench-actions">' +
    choices + (done ? exits.replace('rq-next', 'rq-primary') : exits) + '</div></section>' };
}
