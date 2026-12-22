import { spokenChoices } from './spoken-choices.js';
import { clockFace, mountClockDial } from './clock-dial.js';
import { secretSlot } from './secrets-catalog.js';
import { createInquiry } from './research-inquiry.js';
import {
  researchRecordings, narrateResearch, researchFeedback, stableOrder, recordedExplanation,
  recordedOrder, recordedQuestion, researchTopicRecordings, researchWorkshopRecordings,
} from './research-narration.js';
import { replyBefore } from './answer-voices.js';
import { solutionDrawing } from './research-drawings.js';
import { layoutCheck, layoutDocument, layoutPlay, pageChoices, topicCapacity, turnPage } from './research-layout.js';
import { benchAction, benchStart, benchView, rulerReading } from './research-bench.js';
import { correctCount } from './research-score.js';
import { research } from './research-tracks.js';
import {
  presented,
  questionIndex,
  readResearch,
  startFlight,
  revealHint,
  answerQuestion,
  nextQuestion,
} from './research-engine.js';

const escape = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const cleanHebrew = (text) => text.replace(/[\u0591-\u05c7]/g, '');
export function ink(text, q = {}) {
  // Isolate a whole English message. Splitting at commas or contractions would
  // reverse the order of the phrases in a Hebrew paragraph.
  if (text && /^[a-z]/i.test(text) && !/[א-ת]/.test(text))
    return '<bdi lang="en" dir="ltr">' + escape(text) + '</bdi>';
  // An English sentence keeps its own closing mark. After a word or a phrase in small
  // letters, such as the tripod, the mark belongs to the Hebrew sentence around it.
  // A calculation arrives between isolation marks and stays in one piece.
  return String(text ?? '')
    .split(/([א-ת\u0591-\u05c7]+|\u2066[^\u2069]*\u2069|[A-Z][A-Za-z]*(?:,?[ ’'-][A-Za-z]+)+[.?!]?|[A-Za-z]+(?:,?[ ’'-][A-Za-z]+)*|\d+(?:[.,:/]\d+)*(?:%|٪)?)/u)
    .map((part) => {
      const bare = cleanHebrew(part),
        word = cleanHebrew(q?.word || '');
      if (
        word &&
        (bare === word || (bare.endsWith(word) && /^[ובהכלמש]{1,2}$/.test(bare.slice(0, -word.length))))
      )
        return '<mark>' + escape(part) + '</mark>';
      if (part[0] === '\u2066') return '<bdi dir="ltr" class="rq-sum">' + escape(part.slice(1, -1)) + '</bdi>';
      if (/^[A-Za-z]/.test(part))
        return '<bdi lang="en" dir="ltr"' + (/ .*[.?!]$/.test(part) ? ' class="rq-said"' : '') + '>' + escape(part) + '</bdi>';
      return /^\d/.test(part) ? '<bdi dir="ltr">' + escape(part) + '</bdi>' : escape(part);
    })
    .join('');
}
function fractionStrip(q) {
  const v = q.visual;
  if (v?.type === 'timeline')
    return (
      '<figure class="rq-timeline"><div><bdi dir="ltr">' +
      escape(v.start) +
      '</bdi><i aria-hidden="true"></i><bdi dir="ltr">' +
      escape(v.end) +
      '</bdi></div><figcaption>' +
      escape(v.label) +
      '</figcaption></figure>'
    );
  if (
    v?.type !== 'fraction' ||
    !Number.isInteger(v.total) ||
    v.total < 2 ||
    v.total > 24 ||
    v.part < 1 ||
    v.part >= v.total
  )
    return '';
  return (
    '<figure class="rq-fraction" aria-label="' +
    escape(v.label) +
    ' ' +
    v.part +
    ' מתוך ' +
    v.total +
    '"><div aria-hidden="true">' +
    Array.from(
      { length: v.total },
      (_, i) => '<i' + (i < v.part ? ' class="filled"' : '') + '></i>',
    ).join('') +
    '</div><figcaption>' +
    escape(v.label) +
    ' · <bdi dir="ltr">' +
    v.part +
    '/' +
    v.total +
    '</bdi></figcaption></figure>'
  );
}
function guideClue(q) {
  if (q.domain === 'context' && q.clue) return '<p><span class="rq-clue">״' + ink(q.clue, q) + '״</span></p>' + para(q.hint, q);
  return fractionStrip(q) + para(q.hint, q);
}
function answerText(q, pos) {
  if (q.pair) {
    const words = q.choices[pos].split(/\s+[—–]\s+/);
    if (words.length === 2)
      return (
        '<span class="rq-choice-pair"><span>' +
        escape(words[0]) +
        '</span><i aria-hidden="true">←</i><span>' +
        escape(words[1]) +
        '</span></span>'
      );
  }
  return '<span>' + ink(q.choices[pos], q) + '</span>';
}
const button = (act, label, style = '', route = '') =>
  '<button type="button" class="' + style + '" data-rq="' + act + '"' + (route ? ' data-route="' + escape(route) + '"' : '') + '>' + escape(label) + '</button>';
const para = (value, q, cls = '') => (value ? '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + ink(value, q) + '</p>' : '');
const speaker = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L13 19V5L7.6 9.5Z"/><path d="M16 9a4.2 4.2 0 0 1 0 6M18.4 6.4a8 8 0 0 1 0 11.2"/></svg>';
const sayLabel = word => 'להשמיע את ' + word + ' באנגלית';
const sayButton = word => '<button type="button" class="rq-say" data-rq="say" data-say="' + escape(word) +
  '" aria-label="' + escape(sayLabel(word)) + '">' + speaker + '</button>';
const introductions = {
  ...Object.fromEntries(['analogies','context','quant'].map(mode=>[
    mode, researchRecordings.find(clip=>clip.id==='research-'+mode+'-welcome').text,
  ])),
  'class-measure': 'איך משווים כמויות ביחידות שונות? נסי עם לומה, או בחרי נושא לחמש חידות מדידה.',
};
function sourceLabel(q) {
  if (q.label) return q.label;
  if (q.domain === 'english-radio' && !/[א-ת]/.test(q.context))
    return q.family === 'conversation' ? 'הודעה מחברה' : 'מה שקלטנו';
  if (q.domain === 'english-words')
    return ['התווית', 'הרשימה', 'הסיפור'][q.level - 1] || 'הסיפור';
  return {
    analogies: 'שני הזוגות', context: 'המברק', logic: 'הרמזים', quant: 'הנתונים',
    'class-clock': 'לוח הזמנים', 'class-measure': 'הנתונים',
  }[q.domain] || 'הסיפור';
}
const caption = text => '<strong class="rq-caption">' + escape(text) + '</strong> ';
function evidence(q, review = false) {
  // Only the follow-up supplies this exact excerpt. Never extract or mark
  // the clue in the independent reading task.
  const [story, quote] = q.domain === 'context' ? q.context.split(' הרמז שנבדוק: ') : [q.context];
  const cue = review && q.domain === 'context' && q.clue && story.includes(q.clue);
  const content = cue ? story.split(q.clue).map(part => ink(part,q)).join('<em class="rq-trace">' + ink(q.clue,q) + '</em>') :
    q.domain === 'logic' || q.family === 'intent'
      ? story.split(/(״[^״]+״)/u).map((part,i) => i % 2 ? '<em>' + ink(part,q) + '</em>' : ink(part,q)).join('')
      : ink(story, q);
  // A word that is already printed on the screen may also be heard.
  return '<p class="rq-context">' + caption(sourceLabel(q)) + content + (q.say && q.context.includes(q.say) ? sayButton(q.say) : '') + '</p>' +
    (quote ? '<blockquote class="rq-evidence">' + caption(q.label ? 'ציטוט מההודעה' : 'ציטוט מתוך המברק') + '״' + ink(quote.replace(/^״|״\.?$/gu, ''),q) + '״</blockquote>' : '');
}
function ask(q) {
  if (q.pair) return 'באיזה זוג אחר הקשר בין המילים זהה ובאותו כיוון?';
  if (q.domain === 'context' && q.word) return 'באיזה משפט המילה המסומנת שומרת על אותה משמעות כמו במברק?';
  return q.prompt;
}
function feedbackBlocks(q, choice) {
  const right = choice === q.answer;
  const say = q.say && !q.context.includes(q.say) ? sayButton(q.say) : '';
  return (right ? '' : '<p class="rq-miss">בחרת · ' + ink(q.choices[choice], q) +
      (q.choiceHints?.[choice] ? ' <span class="rq-miss-why">' + ink(q.choiceHints[choice], q) + '</span>' : '') + '</p>') +
    '<p class="rq-correct">' + (right ? 'בחרת' : 'התשובה הנכונה') + ' · ' + ink(q.choices[q.answer], q) + say + '</p>' +
    '<p class="rq-reason">' + caption('למה?') + ink(q.explanation || q.why, q) + '</p>' + solutionDrawing(q);
}
// The note above the answers points at something to check. It never names the answer.
function noteHTML(q, missed) {
  const wrong = missed.at(-1);
  const body = missed.length
    ? '<p><strong>עוד לא.</strong> ' + ink(q.choiceHints?.[wrong] || q.hint, q) + '</p>'
    : '<strong>רמז</strong>' + guideClue(q);
  return '<div class="rq-note" data-kind="' + (missed.length ? 'again' : 'hint') + '" role="status" tabindex="-1"><div>' + body + '</div>' +
    (missed.length ? button('reveal', 'להראות את הפתרון') : '') + '</div>';
}
const verdict = right => right ? 'תשובה נכונה!' : 'התשובה לא נכונה';
const outcome = right => right ? 'rq-good' : 'rq-again';
const pairHTML = (pair) =>
  '<div class="rq-pair" aria-label="' +
  escape(pair.join(', ואחר כך ')) +
  '"><b>' +
  escape(pair[0]) +
  '</b><span aria-hidden="true">←</span><b>' +
  escape(pair[1]) +
  '</b></div>';
const stamp = (r) => (r ? [r.id, r.index, r.current?.key, r.current?.phase, r.current?.inquiry, r.results?.[r.index]?.explorations?.[r.current?.inquiry]?.choice].join(':') : '');
const art = (name) => './assets/' + research[name].art;
const sheet = (blocks) =>
  '<div class="rq-reader"><div class="rq-paper"><div class="rq-sheet rq-visible"></div><div class="rq-sheet rq-measure" aria-hidden="true" inert></div></div><div class="rq-pages" hidden>' +
  button('page-prev', '→ הקודם') +
  '<span aria-live="polite"></span>' +
  button('page-next', 'הבא ←') +
  '</div><template>' +
  blocks +
  '</template></div>';

// What a puzzle is called when the round is over. In a round on one topic the
// title would be the same five times, so there the puzzles are numbered.
export const receiptLabel = (q, guide, number) => q.pair ? q.pair.join(' ← ') : q.word || q.say ||
  (number ? 'חידה ' + number : (q.lesson || guide).title);
export function mountResearch(root, api, mode, banks) {
  if (mode === 'class-clock' && api.path?.[0] === 'dial') return mountClockDial(root, api);
  const index = questionIndex(banks),
    meta = research[mode];
  const workshop = banks[mode]?.workshop;
  const hintTitle = meta.area === 'english' ? 'רמז מפיפ' : meta.area === 'classroom' ? 'רמז מלומה' : 'רמז מקפלר';
  const abort = new AbortController(),
    options = { signal: abort.signal };
  let state = readResearch(api.load()),
    run = state.runs[mode],
    view = run ? 'flight' : 'welcome',
    tool = '',
    reviewAt = 0;
  let topicPage = 0, topicCards = [], topicSize = 1, benchChanges = Promise.resolve();
  // What she does on the bench, and a second try, belong to this visit only.
  // The first answer is saved at once and stays the one that counts.
  let bench = null, attempt = null;
  let primaryVoice,
    choicePage = 0,
    pane = 'prompt',
    disposed = false,
    changing = false;
  const qsel = (s) => root.querySelector(s);
  // The answer on the screen that a second try belongs to.
  const place = (s, r) => workshop && s.units?.open ? s.units.open + JSON.stringify(s.units.topics?.[s.units.open]) : stamp(r);
  const secondTry = () => attempt?.at === place(state, run) ? attempt : null;
  const retrying = () => !!secondTry() && !attempt.closed;
  // New versions may retire a bank item. Preserve achievements and offer a fresh flight.
  if (
    run &&
    (!index.byId.has(run.current?.key) ||
      !Array.isArray(run.current?.order) ||
      !Array.isArray(run.results) ||
      !Array.isArray(run.order) ||
      run.index < 0 ||
      run.index >= run.size)
  ) {
    delete state.runs[mode];
    api.save(state);
    run = null;
    view = 'welcome';
  }
  if (workshop && location.hash.startsWith('#class-measure/units/')) {
    const requested = location.hash.split('/')[2];
    if (Object.hasOwn(workshop.unitLessons, requested)) {
      workshop.unitAction(state, 'open', requested);
      api.save(state);
      history.replaceState(history.state, '', '#class-measure');
    }
  }
  root.classList.add('rq-host');
  function progressHeader(domain, title, counter, ratio = 0, steps = null) {
    const inFlight = run && view === 'flight' && !tool && Array.isArray(run.results);
    if (!steps && inFlight) steps = Array.from({ length: run.size }, (_, i) => {
      const result = i === run.index && retrying() ? null : run.results[i];
      return result ? (result.correct ? 'clean' : 'practice') : i === run.index ? 'now' : 'ahead';
    });
    const map = steps && '<div class="rq-steps" aria-hidden="true"><span class="rq-rail"></span>' +
      steps.map(status => '<i data-step="' + status + '"></i>').join('') + '</div>';
    const c = inFlight && !state.units?.open && !run.current?.inquiry && (run.current.phase === 'question' || retrying()) && run.current;
    const lesson = c && presented(index, c)?.lesson;
    // Next to the question there is one kind of help: first a hint, then a worked
    // example. The example of a new word is its translation, so not in a second try.
    const help = !c ? '' : c.phase === 'question' && !c.hinted ? button('hint', 'רמז', 'rq-help') :
      lesson && retrying() ? '' : button('example', 'דוגמה', 'rq-help');
    return (
      '<header class="rq-head"><span class="rq-insignia" aria-hidden="true">' +
      (research[domain].symbol || { analogies: '⟷', context: '✧', quant: '▥', expedition: '✦' }[domain]) +
      '</span><h1>' +
      escape(title) +
      '</h1>' +
      (counter
        ? '<div class="rq-travel"><span>' +
          escape(counter) +
          '</span>' +
          (map || '<progress max="1" value="' + ratio + '" aria-label="התקדמות בסיבוב"></progress>') +
          '</div>'
        : '') +
      (workshop && state.units?.open ? button('unit-close', 'חזרה לסדנה', 'rq-help') :
        run?.current?.inquiry && !tool ? button('inquiry-close', 'חזרה לסיבוב', 'rq-help') : help) +
      '</header>'
    );
  }
  function promptBlocks(q, review = false) {
    const prompt = '<p class="rq-prompt">' + caption('השאלה') + ink(ask(q), q) + '</p>';
    if (q.visual?.type === 'bars') {
      const { intro, entries } = q.visual;
      const highest = Math.max(...entries.map(([, votes]) => votes));
      const bars = entries.map(([name, votes]) =>
        '<p class="rq-bar"><span>' + escape(name) + ' · ' + votes + ' קולות</span>' +
        '<i aria-hidden="true" style="width:' + (100 * votes / highest) + '%"></i></p>'
      ).join('');
      return para(intro, q) + bars + prompt;
    }
    if (q.pair) return pairHTML(q.pair) + prompt;
    return evidence(q, review) + clockFace(q.dial) + (review ? fractionStrip(q) : '') + prompt;
  }
  const optionButton = (label, i, attributes, missed = false) =>
    '<button type="button" class="rq-choice" ' + attributes + ' aria-keyshortcuts="' + (i + 1) + '"' +
    (missed ? ' data-missed disabled' : '') + '><kbd aria-hidden="true">' + (missed ? '×' : i + 1) + '</kbd>' + label +
    (missed ? '<span class="rq-sr">, כבר ניסית</span>' : '') + '</button>';
  function answerPanel({ domain, instruction, blocks, reminder, options, long, note = '', kind = '' }) {
    return (
      '<div class="rq-play" ' + (instruction ? 'data-instruction="' + escape(instruction) + '" ' : '') + kind + ' data-domain="' +
      domain +
      '"><article class="rq-source">' +
      sheet(blocks) +
      '<div class="rq-split-action">' +
      button('choices', 'לבחירת תשובה ←', 'rq-primary') +
      '</div></article><section class="rq-answers" aria-label="בחירת תשובה">' +
      '<div class="rq-split-back">' +
      button('prompt', '→ בחזרה לחידה') + reminder +
      '</div>' + note +
      '<div class="rq-answer-space"><div class="rq-answer-grid' + (kind ? ' rq-visible' : '') + '"' + (long ? ' data-long' : '') + '>' +
      options.join('') +
      '</div></div><div class="rq-choice-pages" hidden>' +
      button('choices-prev', '→ הקודמות') +
      '<span></span>' +
      button('choices-next', 'הבאות ←') +
      '</div></section></div>'
    );
  }
  function question(q, order, { missed = [], hinted = false } = {}) {
    return answerPanel({
      domain: q.domain, instruction: q.instruction, blocks: promptBlocks(q),
      reminder: para(q.pair ? q.prompt : ask(q), q, 'rq-reminder'),
      // Short answers sit two in a row. Sentences and pairs of words need the full width.
      long: q.pair || q.choices.some(text => text.length > 19),
      note: missed.length || hinted ? noteHTML(q, missed) : '',
      options: order.map((value, i) =>
        optionButton(answerText(q, value), i, 'data-choice="' + value + '"', missed.includes(value))),
    });
  }
  function documentView(domain, title, blocks, actions, kind = '', source = null) {
    const heading = '<h2 tabindex="-1">' + escape(title) + '</h2>';
    const titleRow = source ? '<div class="rq-heading">' + heading +
      button('recall', 'להציץ בחידה') + '</div>' : heading;
    const copy = '<div class="rq-document-copy">' + titleRow + sheet(blocks) +
      '<div class="rq-actions">' + actions + '</div></div>';
    const doc = '<div class="rq-document ' + kind + '">' + copy;
    if (!source) return doc + '<div class="rq-window" aria-hidden="true" style="--cover:url(' +
      art(domain) + ')"></div></div>';

    // Keep the evidence where it was when choosing an answer. Each side
    // remembers its own page. Looking back never submits a second choice.
    return '<div class="rq-check" data-domain="' + domain + '">' + doc + '</div>' +
      '<aside class="rq-source rq-recall" aria-label="החידה">' +
        sheet(source) +
        button('reply', 'בחזרה להסבר', 'rq-primary') +
      '</aside></div>';
  }
  function openTool(name) {
    tool = name;
    choicePage = 0;
    render(true);
  }
  const chooseLabel = mode === 'expedition' ? 'בחירת מסלול' : 'בחירת נושא';
  const featured = {
    'english-words': ['schoolbag', 'לארוז תיק לבית הספר'],
    'english-radio': ['conversation', 'לענות לחברה'],
    'class-clock': ['overlap', 'מתי ניפגש?'],
    'class-measure': ['fill', 'למזוג לכוסות'],
  }[mode] || (banks[mode]?.featured && [banks[mode].featured]);
  function welcomeAction() {
    if (meta.area === 'english' && featured)
      return button('start', featured[1], 'rq-primary', mode + '/' + featured[0]);
    if (mode === 'class-clock' && !state.clockDial?.finished)
      return button('open-dial', state.clockDial ? 'המשיכי להזיז את המחוגים' : 'הזיזי את המחוגים', 'rq-primary');
    if (workshop) {
      const topics = Object.keys(workshop.unitLessons);
      const incomplete = id => Object.keys(state.units?.topics?.[id]?.proofs || {}).length < workshop.unitLessons[id].cases.length;
      const id = topics.find(id => state.units?.topics?.[id]?.phase && incomplete(id)) || topics.find(incomplete);
      if (id) {
        const firstScale = id === 'kilo' && !state.units?.topics?.kilo?.phase;
        return button('unit-open-' + id, firstScale ? 'שקלי שקיות עם לומה' : 'שחקי · ' + workshop.unitLessons[id].title, 'rq-primary');
      }
    }
    return button('start', mode === 'expedition' ? 'למסע · 20 חידות' : 'שחקי · 5 חידות', 'rq-primary');
  }
  function levels(counts) {
    if (!counts) return '';
    return '<span class="rq-levels" aria-hidden="true">' + [1, 2, 3].map(level => {
      const score = Math.min(counts[level] || 0, 2);
      return '<i data-proof="' + score + '">' + (score === 2 ? '✓' : level) + '</i>';
    }).join('') + '</span>';
  }
  function topicView() {
    const routes = mode === 'expedition' ? [
      {title:'בקצב שלי', detail:'הקושי משתנה לפי מה שכבר פיצחת', value:''},
      {title:'אתגר בשלוש רמות', detail:'החידות מתקדמות במהלך המסע', value:'challenge'}
    ] : [
      ...(workshop ? [{title:'מעבדת היחידות', detail:'ניסוי עם לומה', action:'unit-map'}] : []),
      ...(mode === 'class-clock' ? [{title:'השעון של לומה', detail:'הזזת המחוגים', action:'open-dial'}] : []),
      {title:'סיבוב מעורב', detail:'חמש חידות בנושאים מתחלפים', value:''},
      ...Object.entries(banks[mode].guides)
        .sort(([a],[b]) => Number(b === featured?.[0]) - Number(a === featured?.[0]))
        .map(([id, guide]) => {
        const value = mode + '/' + id;
        const counts = state.skills[value]?.counts || {};
        const earned = [1, 2, 3].filter(level => counts[level] >= 2).length;
        const level = [1, 2, 3].find(level => !(counts[level] >= 2)) || 3;
        return {value, title:guide.title, counts, spotlight:id === banks[mode].featured, detail:earned === 3 ? 'כל שלוש הרמות הושלמו' :
          'רמה ' + level + (earned ? ' · ' + ['הושלמו', earned, 'מתוך', 3].join('\u00a0') : '')};
      })
    ];
    // The number of cards on a page depends on the room, so layout() deals them out.
    topicCards = routes.map(route => {
      const card = document.createElement('template');
      card.innerHTML = '<button type="button" class="rq-topic" ' + (route.spotlight ? 'data-spotlight ' : '') + 'data-rq="' + (route.action || 'start') + '"' +
        (route.action ? '' : ' data-route="' + escape(route.value) + '"') + '><span><strong>' + escape(route.title) +
        '</strong><small>' + escape(route.detail) + '</small></span>' + levels(route.counts) + '<b aria-hidden="true">←</b></button>';
      return card.content.firstElementChild;
    });
    return '<section class="rq-topic-screen" style="--cover:url(' + art(mode) + ')"><div class="rq-topic-book"><h2 tabindex="-1">' +
      chooseLabel + '</h2><div class="rq-topic-list"' + (routes.length < 10 ? ' data-few' : '') + '></div><footer>' +
      button('topics-back', '→ חזרה') + '<nav class="rq-topic-pager" aria-label="דפדוף בנושאים" hidden>' +
      '<button type="button" data-rq="topics-prev" aria-label="לעמוד הקודם">→</button><span aria-live="polite"></span>' +
      '<button type="button" data-rq="topics-next" aria-label="לעמוד הבא">←</button></nav></footer></div></section>';
  }
  function layoutTopics(list) {
    const first = topicPage * topicSize;
    topicSize = topicCapacity(list, topicCards);
    const pages = Math.ceil(topicCards.length / topicSize);
    // After rotation stay with the topic that was first on the page.
    topicPage = Math.min(pages - 1, Math.floor(first / topicSize));
    list.replaceChildren(...topicCards.slice(topicPage * topicSize, (topicPage + 1) * topicSize));
    const pager = qsel('.rq-topic-pager');
    pager.hidden = pages < 2;
    pager.querySelector('span').textContent = topicPage + 1 + ' מתוך ' + pages;
    pager.firstElementChild.disabled = topicPage === 0;
    pager.lastElementChild.disabled = topicPage === pages - 1;
  }
  function workshopView() {
    const { unitStage, unitLessons, unitVoice } = workshop;
    const stage = unitStage(state.units);
    if (!stage) {
      const cards = Object.entries(unitLessons).map(([id, lesson]) => {
        const proofs = state.units?.topics?.[id]?.proofs || {};
        return '<button type="button" class="rq-topic" data-rq="unit-open-' + id + '"><span><strong>' + escape(lesson.title) +
          '</strong><small>' + escape(lesson.measures) + '</small></span><span class="rq-proofs" role="img" aria-label="' +
          Object.keys(proofs).length + ' מתוך ' + lesson.cases.length + ' מקרים">' +
          lesson.cases.map((_, i) => '<i' + (proofs[i] ? ' data-done' : '') + '></i>').join('') + '</span></button>';
      }).join('');
      return { head: progressHeader(mode, 'מעבדת היחידות'),
        body: '<section class="rq-unit-map"><h2 tabindex="-1">מה מעניין אותך למדוד?</h2><div class="rq-topic-list rq-visible">' + cards + '</div></section>' };
    }
    const { topic, lesson, phase, task, sample, record } = stage;
    const other = button('unit-map', 'ליחידות נוספות', 'rq-other-units');
    const guided = phase.startsWith('guide');
    // The bench has its own heading, so the bar above it names the place.
    const head = progressHeader(mode, phase === 'intro' ? 'מעבדת היחידות' : lesson.title,
      phase === 'intro' ? 'הדגמה' : guided ? 'ניסיון יחד' : 'מקרה ' + (sample + 1) + ' מתוך ' + lesson.cases.length, 0,
      lesson.cases.map((_, i) => record.proofs?.[i] ? 'clean' : phase !== 'intro' && !guided && i === sample ? 'now' : 'ahead'));
    if (phase === 'intro') {
      if (topic !== 'kilo' && bench?.topic !== topic) bench = benchStart(topic);
      const { body, done } = benchView(topic, topic === 'kilo' ? { bags: record.bags } : bench,
        button('unit-next', 'ננסה יחד', 'rq-next') + other);
      return { head, body, line: topic === 'kilo' ? researchWorkshopRecordings[done ? 1 : 0] : unitVoice(topic, phase) };
    }
    const blocks = '<p class="rq-prompt">' + caption(guided ? 'השאלה · פותרות יחד' : 'השאלה · עכשיו בעצמך') + ink(task.prompt) + '</p>';
    const missed = retrying() ? attempt.missed : [];
    if (phase === 'guide' || phase === 'try' || missed.length) return { head, line: unitVoice(topic, phase, sample),
      body: answerPanel({ domain: mode, kind: 'data-unit', blocks, reminder: para(task.prompt, {}, 'rq-reminder'), long: true,
        note: missed.length ? noteHTML(task, missed) : '',
        options: task.choices.map((label, i) =>
          optionButton('<span>' + ink(label) + '</span>', i, 'data-rq="unit-answer-' + i + '"', missed.includes(i))) }) };
    const again = secondTry();
    const choice = again?.second ?? (Number.isInteger(record.choice) ? record.choice : task.answer);
    const right = choice === task.answer;
    let action = button('unit-next', phase === 'guide-result' && !right ? 'ננסה שוב יחד' : 'למקרה חדש', 'rq-primary') + other;
    if (phase === 'result' && right && !again)
      action += '<middot-invitation data-mid-slot="classroom" data-mid-context="explore" data-mid-return="#class-measure"></middot-invitation>';
    return { head, line: unitVoice(topic, phase, sample),
      body: documentView(mode, verdict(right) + ' · ' + (guided ? 'מה ראינו?' : 'מה גילינו?'),
        feedbackBlocks({ context: '', ...task }, choice) +
          (again?.solved ? para('הצלחת בניסיון השני. המקרה הזה יחזור בהמשך.', null, 'rq-progress-note') : ''),
        action, outcome(right), blocks) };
  }

  const showHint = () => change((s, r) => { revealHint(r); });
  const showExample = () => change((s, r) => {
    revealHint(r);
    tool = 'example';
  });
  function headerTools() {
    const actions = [];
    if (mode === 'class-clock') actions.push({
      label: 'השעון של לומה', run: () => { location.hash = 'class-clock/dial'; }
    });
    if (workshop && state.units?.open) { api.setHeaderActions?.([]); return; }
    if (workshop && !tool) actions.push({
      label: 'להכיר את יחידות המידה',
      run: () => change((s, r) => {
        if (r?.current.phase === 'question') revealHint(r);
        const q = r && presented(index, r.current);
        workshop.unitAction(s, q ? 'open' : 'map', q && workshop.unitTopicFor(q.family));
      }),
    });
    if (!tool && view === 'flight' && run.current.phase === 'question')
      actions.push({ label: hintTitle, run: showHint }, { label: 'דוגמה פתורה', run: showExample });
    if (!tool && view === 'welcome' && state.last[mode])
      actions.push({
        label: 'מחברת הסיבוב האחרון',
        run: () => {
          reviewAt = 0;
          openTool('review');
        },
      });
    if (!tool && view === 'result')
      actions.push({
        label: 'מחברת הפתרונות',
        run: () => {
          reviewAt = 0;
          openTool('review');
        },
      });
    api.setHeaderActions?.(actions);
  }
  // A round on one chosen topic is named after it and continues with it.
  const chosenTopic = last => mode !== 'expedition' && last.focus?.length === 1 ? last.focus[0] : '';
  const receiptStatus = entry => !entry.correct ? ['again', 'נתרגל שוב'] : entry.assisted ? ['help', 'בעזרת רמז'] : ['own', 'בעצמך'];
  // Each puzzle opens at its solution, so the round can be read again from any point.
  function receipts(last) {
    const topic = chosenTopic(last);
    if (mode !== 'expedition') return '<ul class="rq-receipts" aria-label="החידות בסיבוב">' + last.results.map((entry, i) => {
      const q = presented(index, entry);
      if (!q) return '';
      const [status, label] = receiptStatus(entry);
      return '<li><button type="button" class="rq-receipt" data-rq="review-at" data-at="' + i + '" data-status="' + status + '"><span>' +
        ink(receiptLabel(q, banks[q.domain].guides[q.family], topic && i + 1)) + '</span><small>' + label + '</small></button></li>';
    }).join('') + '</ul>';
    const byDomain = new Map();
    for (const entry of last.results) {
      const q = presented(index, entry);
      if (q) byDomain.set(q.domain, [...(byDomain.get(q.domain) || []), entry]);
    }
    return '<ul class="rq-receipts" aria-label="התחנות במסע">' + [...byDomain].map(([domain, entries]) =>
      '<li class="rq-receipt"><span>' + escape(research[domain].subject) + '</span><small>' +
      entries.filter(entry => entry.correct).length + ' מתוך ' + entries.length + '</small></li>').join('') + '</ul>';
  }
  const coverClue = secretSlot({ 'class-clock': 'tin-whale', 'english-words': 'book-worm' }[mode]);
  function render(focus = false) {
    if (disposed) return;
    const c = run?.current,
      current = c && presented(index, c),
      last = state.last[mode];
    let recording = null;
    let body = '',
      head = '',
      domain = current?.domain || mode;
    if (workshop && state.units?.open) {
      const page = workshopView();
      head = page.head;
      body = page.body;
      recording = page.line;
    } else if (tool === 'review' && last) {
      const entry = last.results[reviewAt],
        q = presented(index, entry);
      recording = recordedExplanation(q);
      head = progressHeader(
        mode,
        'מחברת הפתרונות',
        reviewAt + 1 + ' מתוך ' + last.results.length,
        (reviewAt + 1) / last.results.length,
      );
      body = documentView(
        q?.domain || mode,
        'חידה ' + (reviewAt + 1) + (q ? ' · ' + verdict(entry.correct) : ''),
        q
          ? feedbackBlocks(q, entry.choice) +
              Object.entries(entry.explorations || {}).map(([path, record]) => {
                if (!Number.isInteger(record.choice)) return '';
                const follow = createInquiry(index, q, banks[q.domain].guides[q.family], path, record);
                if (!follow) return '';
                return para(path === 'reason' ? 'חקירת המשך · בדיקת הרעיון' : 'חקירת המשך · מקרה חדש') +
                  promptBlocks(follow) + para(verdict(record.choice === follow.answer)) + feedbackBlocks(follow, record.choice);
              }).join('')
          : para('החידה הזאת עודכנה. התוצאה נשמרה.'),
        (reviewAt ? button('review-prev', '→ הקודמת') : '') +
          (reviewAt < last.results.length - 1
            ? button('review-next', 'החידה הבאה ←', 'rq-primary')
            : button('close', 'לסיום', 'rq-primary')),
        q ? outcome(entry.correct) : '', q && promptBlocks(q, true),
      );
    } else if (tool === 'example' && current) {
      const guide = current.lesson || banks[domain].guides[current.family];
      head = progressHeader(domain, 'דוגמה פתורה');
      body = documentView(domain, guide.title,
        para(guide.example, null, 'rq-example') + para(guide.match, null, 'rq-example') + para(guide.explanation),
        button('close', 'חזרה לחידה', 'rq-primary'));
    } else if (tool === 'topics') {
      head = progressHeader(mode, meta.title);
      body = topicView();
    } else if (view === 'welcome' || (!run && !last)) {
      body =
        '<section class="rq-launch" style="--cover:url(' +
        art(mode) +
        ')"><div class="rq-launch-copy"><h1>' +
        escape(meta.title) +
        '</h1>' +
        para(introductions[mode] || meta.intro) + '<div class="rq-landing-actions">' + welcomeAction() + button('topics',chooseLabel,'rq-more') + '</div>' +
        '</div><div class="rq-welcome-crew"></div>' + coverClue + '</section>';
    } else if (view === 'result' && last) {
      const right = correctCount(last), topic = chosenTopic(last);
      const score = [topic && banks[mode].guides[topic.split('/')[1]].title,
        right + ' מתוך ' + last.results.length + ' תשובות נכונות',
        right > 0 && last.clean === last.results.length && 'כולן בכוחות עצמך'];
      head = progressHeader(mode, meta.title);
      body =
        '<section class="rq-launch rq-finish" style="--cover:url(' +
        art(mode) +
        ')"><div class="rq-launch-copy"><h2>' +
        (right === last.results.length ? 'פתרת את כל החידות!' : 'המסע הושלם!') + '</h2><p>' +
        score.filter(Boolean).map(part => '<span>' + escape(part) + '</span>').join(' · ') +
        '</p>' + receipts(last) + '<div class="rq-actions">' +
        button('start', topic ? 'עוד סיבוב בנושא' : 'לסיבוב חדש', 'rq-primary', topic) +
        button('topics', chooseLabel) + button('review', 'מחברת הפתרונות') +
        '<middot-invitation data-mid-slot="' + meta.area + '" data-mid-context="' + (last.results.some(receipt=>receipt.assisted) ? 'after-help' : 'after-round') + '" data-mid-return="#' + mode + '"></middot-invitation>' +
        '</div></div><div class="rq-welcome-crew"></div>' + coverClue + '</section>';
    } else if (c?.phase === 'feedback' && c.inquiry) {
      const guide = banks[domain].guides[current.family];
      const entry = run.results[run.index];
      const record = entry.explorations?.[c.inquiry];
      head = progressHeader(domain, guide.title);
      if (c.inquiry === 'choose' || !record) {
        body = documentView(domain, 'מה עוד מעניין אותך?',
          para('אפשר לבדוק למה הפתרון עובד, או לנסות את אותה השיטה במקרה אחר. הניקוד בסיבוב לא ישתנה.'),
          button('inquiry-reason', 'לבדוק את הרעיון', 'rq-primary') + button('inquiry-transfer', 'לנסות מקרה חדש'));
      } else {
        const bonus = createInquiry(index, current, guide, c.inquiry, record);
        if (!bonus) {
          body = documentView(domain, 'המקרה הזה עודכן', para('החידה הראשית והניקוד שלך שמורים.'),
            button('inquiry-choose', 'לכיוון חקירה אחר'));
        } else if (Number.isInteger(record.choice) && !retrying()) {
          if (c.inquiry === 'transfer') recording = recordedExplanation(bonus);
          const choice = secondTry()?.second ?? record.choice, right = choice === bonus.answer;
          body = documentView(domain, verdict(right), feedbackBlocks(bonus, choice),
            button('inquiry-choose', 'לכיוון חקירה אחר', 'rq-primary'), outcome(right), promptBlocks(bonus, true));
        } else {
          // Give the method check its own stable order. Reusing the main
          // question's permutation can place both solutions on the same key.
          const order = recordedOrder(bonus) || stableOrder({ ...bonus, id: current.id + '-reason' });
          body = question(bonus, order, { missed: retrying() ? attempt.missed : [] });
          if (c.inquiry === 'transfer') recording = recordedQuestion(bonus, order);
        }
      }
    } else if (run && current) {
      const g = current.lesson || banks[domain].guides[current.family];
      head = progressHeader(
        domain,
        current.instruction ? g.title + ' · רמה ' + current.level : mode === 'expedition' ? research[domain].subject : meta.title,
        'חידה ' +
          (run.index + 1) +
          ' מתוך ' +
          run.size,
        (run.index + Number(c.phase === 'feedback')) / run.size,
      );
      if (c.phase === 'feedback' && !retrying()) {
        recording = recordedExplanation(current);
        const again = secondTry();
        const right = c.correct || !!again?.solved;
        const eventTitle = verdict(right) + (c.correct && (c.hinted || c.guided) ? ' פתרנו יחד.' : '');
        const blocks = feedbackBlocks(current, again?.second ?? c.choice) +
          (again?.solved ? para('הצלחת בניסיון השני. נחזור לנושא הזה בהמשך.', null, 'rq-progress-note') : '') +
          (c.correct && !c.guided && !c.hinted
            ? para(g.title + ' · רמה ' + current.level + ' · ' +
                (state.skills[current.skill]?.counts[current.level] >= 2
                  ? 'השלמת את הרמה בשתי חידות שונות!'
                  : 'עוד חידה אחת בעצמך להשלמת הרמה.'), null, 'rq-progress-note')
            : '');
        body = documentView(
          domain,
          eventTitle,
          blocks,
          button('next', run.index + 1 === run.size ? 'לתוצאות' : 'לחידה הבאה ←', 'rq-primary') +
            button('inquiry-choose', 'לחקור עוד') +
            (workshop ? button('unit-open-' + workshop.unitTopicFor(current.family), 'ליחידות המידה', 'rq-extra') : ''),
          outcome(right), promptBlocks(current, true),
        );
      } else {
        body = question(current, c.order, { missed: retrying() ? attempt.missed : [], hinted: c.hinted });
        if (c.phase === 'question' && !c.hinted) recording = recordedQuestion(current, c.order);
      }
    }
    root.innerHTML =
      '<section class="rq-app" data-kind="' +
      domain +
      '" style="--accent:' +
      research[domain].color +
      ';--station-art:url(' +
      art(domain) +
      ')">' +
      head +
      body +
      '</section>';
    const character = qsel('.rq-welcome-crew');
    if (character)
      api.showCrew?.(
        character,
        view === 'result' ? 'complete' : 'welcome',
        'research-' + mode + '-' + (last?.id || 'first') + '-' + view,
      );
    headerTools();
    layout();
    const localWorkshop = workshop && state.units?.open;
    const narration = recording && localWorkshop ? recording :
      narrateResearch(root, mode, view, localWorkshop ? 'unit-map' : tool || c?.inquiry || c?.phase, current?.id);
    const outcomePanel = tool !== 'review' && qsel('.rq-document:is(.rq-good,.rq-again)');
    const note = qsel('.rq-note');
    if (tool === 'topics' && !localWorkshop) voiceTopics();
    else if (note) {
      // Say what to check and read only the answers that are still open.
      const again = note.dataset.kind === 'again';
      const open = Array.from(root.querySelectorAll('.rq-choice:not([data-missed]) > span:not(.rq-sr)'), el => el.textContent.replaceAll('←', ', ואז '));
      const text = Array.from(note.firstElementChild.children, el => el.textContent.replace(/([^.!?])$/, '$1.')).join(' ') + ' ' +
        spokenChoices(open, again ? 'בחרי תשובה אחרת' : 'בחרי תשובה');
      const reply = again && replyBefore(narration.speaker, 'again');
      primaryVoice = { id: narration.id + (again ? '/again' : '/hint'), speaker: narration.speaker, text: reply ? reply.text : text,
        ...(reply ? { recordingId: reply.id, deviceText: text } : {}), exactOnly: true };
    } else if (outcomePanel) {
      const explanation = recording && window.AstroVoiceLines?.[recording.id]?.src ? recording : null;
      primaryVoice = researchFeedback(narration, outcomePanel.classList.contains('rq-good'), explanation);
    } else primaryVoice = { ...narration, ...(recording ? { recordingId: recording.id } : {}) };
    api.setNarration?.(primaryVoice);
    if (focus) {
      const target = [
        qsel('.rq-bench h2'),
        qsel('.rq-topic-book h2'),
        qsel('.rq-unit-map h2'),
        qsel('.rq-document h2'),
        qsel('.rq-launch :is(h1,h2)'),
        qsel('.rq-note'),
        qsel('.rq-visible'),
        qsel('.rq-choice:not([hidden]):not(:disabled)'),
        qsel('.rq-head h1'),
      ].find((el) => el?.getClientRects().length);
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
  }
  function voiceTopics() {
    const guide = mode === 'expedition' ? 'research-expedition-routes' :
      'research-topics-' + (meta.area === 'english' ? 'pip' : meta.area === 'classroom' ? 'luma' : 'kepler');
    const recording = researchTopicRecordings.find(line => line.id === guide);
    const labels = Array.from(root.querySelectorAll('.rq-topic strong'), el => el.textContent);
    const spokenAfter = spokenChoices(labels, mode === 'expedition' ? 'בחרי מסלול' : 'בחרי נושא בעמוד הזה');
    primaryVoice = { ...recording, id: recording.id + '/' + mode + '/' + topicPage, recordingId: recording.id, spokenAfter };
    api.setNarration?.(primaryVoice);
  }
  function layout() {
    if (disposed) return;
    const play = qsel('.rq-play'), check = qsel('.rq-check'), topics = qsel('.rq-topic-book .rq-topic-list');
    if (play) choicePage = layoutPlay(play, { pane, page: choicePage }).page;
    else if (check) layoutCheck(check);
    else if (topics) layoutTopics(topics);
    else layoutDocument(root);
  }
  // Another try needs something to check. Without it the explanation comes at once.
  function offerRetry(q, choice, s, r) {
    if (choice !== q.answer && (q.choiceHints?.[choice] || q.hint)) attempt = { at: place(s, r), missed: [choice] };
  }
  function resetPanels() {
    choicePage = 0;
    pane = retrying() ? 'choices' : 'prompt';
  }
  // The first answer is already saved. A second one only changes what she sees.
  function answerAgain(choice) {
    const unit = workshop && state.units?.open && workshop.unitStage(state.units);
    attempt.closed = true;
    if (Number.isInteger(choice)) {
      attempt.second = choice;
      attempt.solved = choice === (unit ? unit.task : asked()).answer;
    }
    if (attempt.solved && unit?.phase === 'guide-result') {
      // The guided step is there to be solved together, so she goes on from it.
      change(s => { workshop.unitAction(s, 'next'); workshop.unitAction(s, 'answer', choice); });
      return;
    }
    resetPanels();
    render(true);
  }
  // The puzzle on the screen, or the follow-up she opened from it.
  function asked(r = run) {
    const q = presented(index, r.current), path = r.current.inquiry;
    return path ? createInquiry(index, q, banks[q.domain].guides[q.family], path, r.results[r.index].explorations?.[path]) : q;
  }
  async function sayWord(pressed) {
    const word = pressed.dataset.say, played = await api.playEnglish?.(word);
    if (disposed || !pressed.isConnected) return;
    const silent = played ? '' : window.AstroVoice?.muted ? 'הצלילים כבויים' : 'השמע אינו זמין כרגע';
    if (silent === (pressed.dataset.silent || '')) return;
    // Pages are dealt out from the templates, so the note is written there and
    // the text is measured again with it.
    for (const { content } of root.querySelectorAll('template')) for (const b of content.querySelectorAll('[data-say]')) {
      if (silent) b.dataset.silent = silent;
      else delete b.dataset.silent;
      b.setAttribute('aria-label', silent ? silent + ' · ' + b.dataset.say : sayLabel(b.dataset.say));
    }
    layout();
    qsel('.rq-visible [data-rq=say]')?.focus({ preventScroll: true });
  }
  async function change(operation) {
    if (changing || disposed) return;
    const checkpoint = (r, s) => stamp(r) + (workshop ? JSON.stringify(s.units || {}) : '');
    const expected = checkpoint(run, state);
    changing = true;
    const apply = () => {
      const fresh = readResearch(api.load()),
        live = fresh.runs[mode];
      if (checkpoint(live, fresh) === expected) {
        operation(fresh, live);
        api.save(fresh);
      } else {
        tool = '';
        view = live ? 'flight' : fresh.last[mode] ? 'result' : 'welcome';
      }
      if (disposed) return;
      state = fresh;
      run = state.runs[mode];
      resetPanels();
      render(true);
    };
    try {
      if (navigator.locks?.request) await navigator.locks.request('astromatika-research-save', apply);
      else apply();
    } finally {
      changing = false;
    }
  }
  root.addEventListener(
    'click',
    (event) => {
      const b = event.target.closest('button');
      if (!b || !root.contains(b) || b.disabled) return;
      if (b.dataset.rq === 'open-dial') { location.hash = 'class-clock/dial'; return; }
      if (b.dataset.choice !== undefined) {
        const choice = Number(b.dataset.choice);
        if (retrying()) { answerAgain(choice); return; }
        change((s, r) => {
          if (!r) return;
          const q = asked(r);
          if (r.current.inquiry) {
            const record = r.results[r.index].explorations?.[r.current.inquiry];
            if (!record || Number.isInteger(record.choice)) return;
            record.choice = choice;
          } else if (!answerQuestion(s, r, index, choice)) return;
          offerRetry(q, choice, s, r);
        });
        return;
      }
      if (workshop && b.dataset.rq?.startsWith('unit-')) {
        const [, action, arg] = b.dataset.rq.split('-');
        if (action === 'answer' && retrying()) { answerAgain(Number(arg)); return; }
        const update = () => change((s, r) => {
          const task = action === 'answer' && workshop.unitStage(s.units)?.task;
          workshop.unitAction(s, action, action === 'answer' ? Number(arg) : arg);
          if (task) offerRetry(task, Number(arg), s, r);
        });
        if (qsel('.rq-bench')) {
          // A second tap on the pan may arrive while the shared notebook is acquiring its write lock.
          const applyOnBench = async () => {
            if (disposed || !qsel('.rq-bench')) return;
            await update();
            if (action === 'bag' || action === 'empty') qsel('.rq-bench-actions button')?.focus({preventScroll:true});
          };
          benchChanges = benchChanges.then(applyOnBench, applyOnBench);
        } else update();
        return;
      }
      if (b.dataset.bench) {
        const act = b.dataset.bench;
        bench = benchAction(bench, act);
        render();
        (qsel('[data-bench="' + act + '"]:not(:disabled)') || qsel('.rq-bench-actions button:not(:disabled)'))?.focus({preventScroll:true});
        return;
      }
      switch (b.dataset.rq) {
        case 'topics':
          topicPage = 0;
          openTool('topics');
          break;
        case 'topics-back':
          openTool('');
          qsel('[data-rq=topics]')?.focus({preventScroll:true});
          break;
        case 'topics-prev':
        case 'topics-next':
          topicPage += b.dataset.rq === 'topics-next' ? 1 : -1;
          layout();
          voiceTopics();
          qsel('.rq-topic')?.focus({preventScroll:true});
          break;
        case 'start':
          change((s) => {
            startFlight(s, mode, index, Math.random, b.dataset.route || '');
            tool = '';
            view = 'flight';
          });
          break;
        case 'hint':
          showHint();
          break;
        case 'example':
          showExample();
          break;
        case 'reveal':
          if (retrying()) answerAgain();
          break;
        case 'say':
          sayWord(b);
          break;
        case 'inquiry-choose':
        case 'inquiry-reason':
        case 'inquiry-transfer':
        case 'inquiry-close':
          change((s, r) => {
            if (r?.current.phase !== 'feedback') return;
            const path = b.dataset.rq.slice('inquiry-'.length);
            if (path === 'close') {
              delete r.current.inquiry;
              return;
            }
            r.current.inquiry = path;
            if (path === 'choose') return;
            const entry = r.results[r.index];
            entry.explorations ||= {};
            const q = presented(index, r.current);
            const guide = banks[q.domain].guides[q.family];
            entry.explorations[path] ||= { key: createInquiry(index, q, guide, path).key };
          });
          break;
        case 'next':
          change((s, r) => {
            nextQuestion(s, r, index);
            if (!s.runs[mode]) view = 'result';
          });
          break;
        case 'close':
          openTool('');
          break;
        case 'review':
          reviewAt = 0;
          openTool('review');
          break;
        case 'review-at':
          reviewAt = Number(b.dataset.at);
          openTool('review');
          break;
        case 'review-prev':
        case 'review-next':
          reviewAt += b.dataset.rq === 'review-next' ? 1 : -1;
          openTool('review');
          break;
        case 'choices':
        case 'prompt':
          pane = b.dataset.rq === 'choices' ? 'choices' : 'prompt';
          layout();
          (pane === 'choices' ? qsel('.rq-choice:not([hidden]):not(:disabled)') : qsel('[data-rq="choices"]'))?.focus();
          break;
        case 'recall':
        case 'reply': {
          const back = b.dataset.rq === 'recall';
          const source = qsel('.rq-recall');
          qsel('.rq-check').classList.toggle('rq-reading', back);
          layout();
          qsel(back ? '[data-rq=reply]' : '[data-rq=recall]').focus({preventScroll:true});
          api.setNarration?.(back ? { ...narrateResearch(source, mode, view, 'recall', run?.current?.key || String(reviewAt)), exactOnly: true } : primaryVoice);
          break;
        }
        case 'page-prev':
        case 'page-next':
          turnPage(b.closest('.rq-reader'), b.dataset.rq === 'page-next' ? 1 : -1);
          break;
        case 'choices-prev':
        case 'choices-next':
          choicePage = pageChoices(qsel('.rq-play'), choicePage + (b.dataset.rq === 'choices-next' ? 1 : -1)).page;
          qsel('.rq-choice:not([hidden]):not(:disabled)')?.focus({preventScroll:true});
          break;
      }
    },
    options,
  );
  // Dragging must not rebuild the ruler under her finger.
  root.addEventListener('input', event => {
    if (!event.target.matches('[data-bench-range]')) return;
    bench = { ...bench, mm: Number(event.target.value), moved: true };
    qsel('.rq-mm .strip').setAttribute('width', bench.mm * 10);
    qsel('.rq-bench output').innerHTML = rulerReading(bench.mm);
  }, options);
  root.addEventListener('change', event => {
    if (!event.target.matches('[data-bench-range]')) return;
    render();
    qsel('[data-bench-range]')?.focus({ preventScroll: true });
  }, options);
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        e.target.closest('academy-header,input,select,textarea')
      )
        return;
      if (e.key === 'Escape' && qsel('.rq-reading [data-rq=reply]')?.getClientRects().length) {
        e.preventDefault();
        qsel('[data-rq=reply]').click();
        return;
      }
      if (workshop && state.units?.open && e.key === 'Escape') {
        e.preventDefault();
        change(s => workshop.unitAction(s, 'close'));
        return;
      }
      if (e.key === 'Escape' && tool) {
        e.preventDefault();
        if (tool === 'topics') qsel('[data-rq=topics-back]')?.click();
        else openTool('');
        return;
      }
      if (e.key === 'Escape' && run?.current.inquiry) {
        e.preventDefault();
        qsel('[data-rq="inquiry-close"]')?.click();
        return;
      }
      if (!/^[1-4]$/.test(e.key) || tool || !qsel('.rq-play')) return;
      const b = qsel('.rq-choice[aria-keyshortcuts="' + e.key + '"]');
      if (b && !b.disabled && !b.hidden && b.getClientRects().length) {
        e.preventDefault();
        b.click();
      }
    },
    options,
  );
  // The host has size containment. Measure both panes before paint on rotation,
  // so stale hidden-answer flags cannot survive for an extra frame.
  const observer = new ResizeObserver(layout);
  observer.observe(root);
  document.fonts.ready.then(() => {
    if (!disposed) layout();
  });
  render();
  return () => {
    disposed = true;
    abort.abort();
    observer.disconnect();
    api.setHeaderActions?.([]);
    root.classList.remove('rq-host');
  };
}
