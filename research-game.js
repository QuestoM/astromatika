import { spokenChoices } from './spoken-choices.js';
import { clockFace, mountClockDial } from './clock-dial.js';
import { replyBefore } from './answer-voices.js';
import { secretSlot } from './secrets-catalog.js';
import { createInquiry } from './research-inquiry.js';
import { researchRecordings, narrateResearch, stableOrder, recordedExplanation, recordedOrder, recordedQuestion, researchTopicRecordings, researchWorkshopRecordings } from './research-narration.js';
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
import { paginateBlocks } from './page-fragments.js';

const escape = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const cleanHebrew = (text) => text.replace(/[\u0591-\u05c7]/g, '');
function ink(text, q = {}) {
  // Isolate a whole English message. Splitting at commas or contractions would
  // reverse the order of the phrases in a Hebrew paragraph.
  if (text && /^[a-z]/i.test(text) && !/[א-ת]/.test(text))
    return '<bdi lang="en" dir="ltr">' + escape(text) + '</bdi>';
  return String(text ?? '')
    .split(/([א-ת\u0591-\u05c7]+|[A-Za-z]+(?:[ ’'-][A-Za-z]+)*[.?!]?|\d+(?:[.,:/]\d+)*(?:%|٪)?)/u)
    .map((part) => {
      const bare = cleanHebrew(part),
        word = cleanHebrew(q?.word || '');
      if (
        word &&
        (bare === word || (bare.endsWith(word) && /^[ובהכלמש]{1,2}$/.test(bare.slice(0, -word.length))))
      )
        return '<mark>' + escape(part) + '</mark>';
      if (/^[A-Za-z]/.test(part)) return '<bdi lang="en" dir="ltr">' + escape(part) + '</bdi>';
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
  if (q.domain === 'context' && q.clue) return para(q.clue, q, 'rq-clue') + para(q.hint, q, 'rq-coach');
  return fractionStrip(q) + para(q.hint, q, 'rq-coach');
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
const para = (value, q, cls = '') => (value ? '<p class="' + cls + '">' + ink(value, q) + '</p>' : '');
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
  return '<p class="rq-context">' + caption(sourceLabel(q)) + content + '</p>' +
    (quote ? '<blockquote class="rq-evidence">' + caption(q.label ? 'ציטוט מההודעה' : 'ציטוט מתוך המברק') + '״' + ink(quote,q) + '״' + '</blockquote>' : '');
}
function ask(q) {
  if (q.pair) return 'באיזה זוג אחר הקשר בין המילים זהה ובאותו כיוון?';
  if (q.domain === 'context' && q.word) return 'באיזה משפט המילה המסומנת שומרת על אותה משמעות כמו במברק?';
  return q.prompt;
}
function feedbackBlocks(q, choice) {
  const right = choice === q.answer;
  const row = (cls, label, pos) => '<p class="' + cls + '">' + label + ' · ' + ink(q.choices[pos], q) + '</p>';
  return (!right ? row('rq-miss', 'בחרת', choice) : '') +
    row('rq-correct', right ? 'בחרת' : 'התשובה הנכונה', q.answer) +
    '<p class="rq-reason">' + caption('למה?') + ink(q.explanation || q.why, q) + '</p>' +
    (!right ? para(q.choiceHints?.[choice], q, 'rq-coach') : '');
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
  let topicPage = 0, scaleChanges = Promise.resolve();
  let primaryVoice,
    choicePage = 0,
    pane = 'prompt',
    disposed = false,
    changing = false;
  const qsel = (s) => root.querySelector(s);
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
  function progressHeader(domain, title, counter, ratio = 0) {
    const steps =
      run && view === 'flight' && !tool && Array.isArray(run.results)
        ? '<div class="rq-steps" aria-label="מפת הסיבוב"><span class="rq-rail"></span>' +
          Array.from({ length: run.size }, (_, i) => {
            const result = run.results[i];
            const status = result
              ? result.correct
                ? 'clean'
                : 'practice'
              : i === run.index
                ? 'now'
                : 'ahead';
            return '<i aria-hidden="true" data-step="' + status + '"></i>';
          }).join('') +
          '</div>'
        : '';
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
          (steps || '<progress max="1" value="' + ratio + '" aria-label="התקדמות בסיבוב"></progress>') +
          '</div>'
        : '') +
      (workshop && state.units?.open ? button('unit-close', 'חזרה לסדנה') :
        run?.current?.inquiry ? button('inquiry-close', 'חזרה לסיבוב') : '') +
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
  function question(q, order) {
    return (
      '<div class="rq-play" ' + (q.instruction ? 'data-instruction="' + escape(q.instruction) + '" ' : '') + 'data-domain="' +
      q.domain +
      '"><article class="rq-source">' +
      sheet(promptBlocks(q)) +
      '<div class="rq-split-action">' +
      button('choices', 'לבחירת תשובה ←', 'rq-primary') +
      '</div></article><section class="rq-answers" aria-label="בחירת תשובה">' +
      '<div class="rq-split-back">' +
      button('prompt', '→ בחזרה לחידה') + para(q.pair ? q.prompt : ask(q), q, 'rq-reminder') +
      '</div>' +
      '<div class="rq-answer-space"><div class="rq-answer-grid">' +
      order
        .map(
          (value, i) =>
            '<button type="button" class="rq-choice" data-choice="' +
            value +
            '" aria-keyshortcuts="' +
            (i + 1) +
            '"><kbd aria-hidden="true">' +
            (i + 1) +
            '</kbd>' +
            answerText(q, value) +
            '</button>',
        )
        .join('') +
      '</div></div><div class="rq-choice-pages" hidden>' +
      button('choices-prev', '→ הקודמות') +
      '<span></span>' +
      button('choices-next', 'הבאות ←') +
      '</div></section></div>'
    );
  }
  function documentView(domain, title, blocks, actions, kind = '', question = null) {
    const heading = '<h2 tabindex="-1">' + escape(title) + '</h2>';
    const titleRow = question ? '<div class="rq-heading">' + heading +
      button('recall', 'להציץ בחידה') + '</div>' : heading;
    const copy = '<div class="rq-document-copy">' + titleRow + sheet(blocks) +
      '<div class="rq-actions">' + actions + '</div></div>';
    const doc = '<div class="rq-document ' + kind + '">' + copy;
    if (!question) return doc + '<div class="rq-window" aria-hidden="true" style="--cover:url(' +
      art(domain) + ')"></div></div>';

    // Keep the evidence where it was when choosing an answer. Each side
    // remembers its own page. Looking back never submits a second choice.
    return '<div class="rq-check" data-domain="' + domain + '">' + doc + '</div>' +
      '<aside class="rq-source rq-recall" aria-label="החידה">' +
        sheet(promptBlocks(question, !!kind)) +
        button('reply', kind ? 'בחזרה להסבר' : 'בחזרה לרמז', 'rq-primary') +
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
          'רמה ' + level + (earned ? ' · הושלמו ' + earned + ' מתוך 3' : '')};
      })
    ];
    const pages = Math.ceil(routes.length / 3);
    const cards = routes.slice(topicPage * 3, topicPage * 3 + 3).map(route =>
      '<button type="button" class="rq-topic" ' + (route.spotlight ? 'data-spotlight ' : '') + 'data-rq="' + (route.action || 'start') + '"' +
      (route.action ? '' : ' data-route="' + escape(route.value) + '"') + '><span><strong>' + escape(route.title) +
      '</strong><small>' + escape(route.detail) + '</small></span>' + levels(route.counts) + '<b aria-hidden="true">←</b></button>'
    ).join('');
    const pager = pages > 1 ? '<nav class="rq-topic-pager" aria-label="דפדוף בנושאים">' +
      '<button type="button" data-rq="topics-prev" aria-label="לעמוד הקודם"' + (topicPage === 0 ? ' disabled' : '') + '>→</button>' +
      '<span aria-live="polite"><bdi>' + (topicPage + 1) + '/' + pages + '</bdi></span>' +
      '<button type="button" data-rq="topics-next" aria-label="לעמוד הבא"' + (topicPage === pages-1 ? ' disabled' : '') + '>←</button></nav>' : '';
    return '<section class="rq-topic-screen" style="--cover:url(' + art(mode) + ')"><div class="rq-topic-book"><h2 tabindex="-1">' +
      chooseLabel + '</h2><div class="rq-topic-list">' + cards + '</div><footer>' +
      button('topics-back', '→ חזרה') + pager + '</footer></div></section>';
  }
  function workshopView() {
    const { unitStage, unitLessons, unitVoice } = workshop;
    const stage = unitStage(state.units);
    if (!stage) {
      const cards = Object.entries(unitLessons).map(([id, lesson]) => {
        const done = Object.keys(state.units?.topics?.[id]?.proofs || {}).length;
        return '<p>' + button('unit-open-' + id, lesson.title + (done ? ' · ' + done + '/3' : '')) + '</p>';
      }).join('');
      return { body: documentView(mode, 'מה מעניין אותך למדוד?', cards, '') };
    }
    const { topic, lesson, phase, task, sample, record } = stage;
    if (topic === 'kilo' && phase === 'intro') {
      const bags = Math.max(0, Math.min(4, Number(record.bags) || 0));
      const full = bags === 4;
      const pieces = Array.from({length:4}, (_, i) =>
        '<i class="' + (i < bags ? 'rq-bag' : 'rq-bag-space') + '">' + (i < bags ? '250' : '') + '</i>').join('');
      return {body: '<section class="rq-scale"><div class="rq-scale-copy"><h2 tabindex="-1">כמה שקיות ימלאו קילוגרם?</h2>' +
        '<p>' + (full ? 'קילו פירושו אלף. גם בקילומטר אחד יש אלף מטרים.' : 'בכל שקית יש 250 גרם. הניחי שקיות על המאזניים.') +
        '</p></div><div class="rq-scale-model"><div class="rq-scale-pan" aria-hidden="true">' + pieces + '</div>' +
        '<output aria-live="polite">' + (full ? '<bdi dir="ltr">4 × 250 = 1,000</bdi> גרם · קילוגרם אחד' : '<bdi>' + bags * 250 + '</bdi> גרם') +
        '</output></div><div class="rq-scale-actions">' + button(full ? 'unit-empty' : 'unit-bag',
          full ? 'רוקני את הכף' : 'הניחי שקית · 250 גרם', full ? '' : 'rq-primary') +
        button('unit-next','ננסה יחד',full ? 'rq-primary' : '') + button('unit-map','ליחידות נוספות','rq-other-units') +
        '</div></section>', line:researchWorkshopRecordings[full ? 1 : 0]};
    }
    const choice = Number.isInteger(record.choice) ? record.choice : null;
    let blocks, action;
    if (phase === 'intro') {
      const scale = '<div class="rq-unit-model" aria-hidden="true">' +
        lesson.model.map(piece => '<span>' + escape(piece) + '</span>').join('') + '</div>';
      blocks = para(lesson.intro) + scale + para(lesson.caption);
      action = button('unit-next', 'ננסה יחד', 'rq-primary');
    } else if (phase === 'guide' || phase === 'try') {
      blocks = para(task.prompt, {}, 'rq-prompt') +
        task.choices.map((label, i) => '<p>' + button('unit-answer-' + i, label) + '</p>').join('');
      action = '';
    } else {
      blocks = feedbackBlocks(task, choice);
      const next = phase === 'guide-result' && choice !== task.answer ? 'ננסה שוב יחד' : 'למקרה חדש';
      action = button('unit-next', next, 'rq-primary');
      if (phase === 'result' && choice === task.answer)
        action += '<middot-invitation data-mid-slot="classroom" data-mid-context="explore" data-mid-return="#class-measure"></middot-invitation>';
    }
    const phaseNames = { intro: 'הדגמה', guide: 'ניסיון יחד', 'guide-result': 'מה ראינו?', try: 'עכשיו בעצמך', result: 'מה גילינו?' };
    const done = phase.endsWith('result'), right = done && choice === task.answer;
    return {
      body: documentView(mode, done ? verdict(right) + ' · ' + phaseNames[phase] : phaseNames[phase] + ' · ' + lesson.title, blocks,
        action + button('unit-map', 'ליחידות נוספות'), done ? outcome(right) : ''),
      line: unitVoice(topic, phase, sample),
    };
  }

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
    if (!tool && view === 'flight' && run.current.phase === 'question') {
      for (const [name, label] of [['hint', hintTitle], ['example', 'דוגמה פתורה']])
        actions.push({ label, run: () => change((s, r) => {
          revealHint(r);
          tool = name;
        }) });
    }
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
      head = progressHeader(mode, 'מעבדת היחידות');
      const page = workshopView();
      body = page.body;
      recording = page.line;
    } else if (tool === 'review' && last) {
      const entry = last.results[reviewAt],
        q = presented(index, entry);
      head = progressHeader(
        mode,
        'מחברת הפתרונות',
        reviewAt + 1 + ' / ' + last.results.length,
        (reviewAt + 1) / last.results.length,
      );
      body = documentView(
        q?.domain || mode,
        'חידה ' + (reviewAt + 1) + (q ? ' · ' + verdict(entry.correct) : ''),
        q
          ? promptBlocks(q) +
              feedbackBlocks(q, entry.choice) +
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
      );
    } else if (tool === 'example' && current) {
      const guide = current.lesson || banks[domain].guides[current.family];
      head = progressHeader(domain, 'דוגמה פתורה');
      body = documentView(domain, guide.title,
        para(guide.example, null, 'rq-example') + para(guide.match, null, 'rq-example') + para(guide.explanation),
        button('close', 'חזרה לחידה', 'rq-primary'));
    } else if (tool === 'hint' && current) {
      head = progressHeader(domain, meta.title);
      body = documentView(
        domain,
        hintTitle,
        guideClue(current),
        button('close', 'חזרה לחידה', 'rq-primary'),
        '', current,
      );
    } else if (tool === 'topics') {
      head = progressHeader(mode, meta.title);
      body = topicView();
      const guide = mode === 'expedition' ? 'research-expedition-routes' :
        'research-topics-' + (meta.area === 'english' ? 'pip' : meta.area === 'classroom' ? 'luma' : 'kepler');
      recording = researchTopicRecordings.find(line => line.id === guide);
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
      const right = correctCount(last);
      head = progressHeader(mode, meta.title);
      body =
        '<section class="rq-launch rq-finish" style="--cover:url(' +
        art(mode) +
        ')"><div class="rq-launch-copy"><h2>' +
        (right === last.results.length ? 'פתרת את כל החידות!' : 'המסע הושלם!') + '</h2><p>' +
        right +
        ' מתוך ' +
        last.results.length +
        ' תשובות נכונות' +
        (right > 0 && last.clean === last.results.length ? ' · כולן בכוחות עצמך' : '') +
        '</p><div class="rq-actions">' +
        button('start', 'לסיבוב חדש', 'rq-primary') +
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
        } else if (Number.isInteger(record.choice)) {
          if (c.inquiry === 'transfer') recording = recordedExplanation(bonus);
          const right = record.choice === bonus.answer;
          body = documentView(domain, verdict(right), feedbackBlocks(bonus, record.choice),
            button('inquiry-choose', 'לכיוון חקירה אחר', 'rq-primary'), outcome(right), bonus);
        } else {
          // Give the method check its own stable order. Reusing the main
          // question's permutation can place both solutions on the same key.
          const order = recordedOrder(bonus) || stableOrder({ ...bonus, id: current.id + '-reason' });
          body = question(bonus, order);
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
      if (c.phase === 'feedback') {
        recording = recordedExplanation(current);
        const eventTitle = verdict(c.correct) + (c.correct && (c.hinted || c.guided) ? ' פתרנו יחד.' : '');
        const blocks = feedbackBlocks(current, c.choice) +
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
            (workshop ? button('unit-open-' + workshop.unitTopicFor(current.family), 'לחקור את יחידת המידה') : ''),
          outcome(c.correct), current,
        );
      } else {
        body = question(current, c.order);
        recording = recordedQuestion(current, c.order);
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
    const narration = recording && (localWorkshop || tool === 'topics') ? recording :
      narrateResearch(root, mode, view, localWorkshop ? 'unit-map' : tool || c?.inquiry || c?.phase, current?.id);
    const outcomePanel = qsel('.rq-document:is(.rq-good,.rq-again)');
    if (tool === 'topics' && recording && !localWorkshop) {
      const labels = Array.from(root.querySelectorAll('.rq-topic strong'), el => el.textContent);
      const spokenAfter = spokenChoices(labels, mode === 'expedition' ? 'בחרי מסלול' : 'בחרי נושא בעמוד הזה');
      primaryVoice = { ...recording, id: recording.id + '/' + mode + '/' + topicPage, recordingId: recording.id, spokenAfter };
    } else if (recording && outcomePanel) {
      const result = outcomePanel.classList.contains('rq-good') ? 'right' : 'miss';
      const cue = replyBefore(recording.speaker, result, recording);
      primaryVoice = { ...cue, id: narration.id + '/' + result, recordingId: cue.id };
    } else primaryVoice = { ...narration, ...(recording ? { recordingId: recording.id } : {}) };
    api.setNarration?.(primaryVoice);
    if (focus) {
      const target = [
        qsel('.rq-scale h2'),
        qsel('.rq-topic-book h2'),
        qsel('.rq-document h2'),
        qsel('.rq-launch :is(h1,h2)'),
        qsel('.rq-visible'),
        qsel('.rq-choice:not([hidden])'),
        qsel('.rq-head h1'),
      ].find((el) => el?.getClientRects().length);
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
  }
  function layoutReader(reader = qsel('.rq-reader'), delta = 0) {
    if (!reader) return 0;
    const measure = reader.querySelector('.rq-measure'),
      target = reader.querySelector('.rq-visible'),
      nav = reader.querySelector('.rq-pages');
    if (!measure.clientHeight || !measure.clientWidth) return 0;
    nav.hidden = true;
    let pages = paginateBlocks(measure, reader.querySelector('template').content.children);
    if (pages.length > 1) {
      nav.hidden = false;
      pages = paginateBlocks(measure, reader.querySelector('template').content.children);
    }
    const readPage = Math.max(0, Math.min(Number(reader.dataset.page || 0) + delta, pages.length - 1));
    reader.dataset.page = String(readPage);
    target.replaceChildren(...(pages[readPage] || []).map((el) => el.cloneNode(true)));
    nav.querySelector('span').textContent = readPage + 1 + ' / ' + pages.length;
    nav.firstElementChild.disabled = readPage === 0;
    nav.lastElementChild.disabled = readPage >= pages.length - 1;
    const next = pages[readPage + 1] || [];
    nav.lastElementChild.textContent = next.some(block => block.matches('.rq-reason')) ? 'להסבר ←' :
      next.some(block => block.matches('.rq-prompt')) ? 'לשאלה ←' : 'הבא ←';
    return pages.length;
  }
  function layoutChoices() {
    const space = qsel('.rq-answer-space');
    if (!space?.clientHeight) return 0;
    const nav = qsel('.rq-choice-pages'),
      grid = qsel('.rq-answer-grid'),
      buttons = [...grid.children];
    let capacity = 4;
    nav.hidden = true;
    function display(n, p) {
      buttons.forEach((b, i) => {
        b.hidden = Math.floor(i / n) !== p;
      });
    }
    for (const n of [4, 2, 1]) {
      capacity = n;
      nav.hidden = n === 4;
      let allFit = true;
      for (let p = 0; p < Math.ceil(buttons.length / n); p++) {
        display(n, p);
        if (grid.scrollHeight > space.clientHeight + 1) {
          allFit = false;
          break;
        }
      }
      if (allFit) break;
    }
    choicePage = Math.max(0, Math.min(choicePage, Math.ceil(buttons.length / capacity) - 1));
    display(capacity, choicePage);
    nav.querySelector('span').textContent =
      choicePage + 1 + ' / ' + Math.ceil(buttons.length / capacity);
    nav.firstElementChild.disabled = choicePage === 0;
    nav.lastElementChild.disabled = (choicePage + 1) * capacity >= buttons.length;
    return capacity;
  }
  function layout(togglePane = false) {
    if (disposed) return;
    const play = qsel('.rq-play');
    if (!play) {
      layoutReader();
      layoutReader(qsel('.rq-recall .rq-reader'));
      return;
    }
    const narrow = play.clientWidth < 650;
    play.dataset.pane = pane;
    // Rotation can pass through a half-height layout while the browser bars
    // settle. Only reuse a split if the reader explicitly switches panes.
    if (togglePane === true && play.dataset.layout === 'split') {
      layoutReader();
      layoutChoices();
      return;
    }
    play.style.removeProperty('grid-template-rows');
    play.dataset.layout = narrow ? 'stacked' : 'wide';
    let count = layoutReader(), cap = layoutChoices();
    if (!narrow || (count === 1 && cap === 4)) return;
    // A long source with short answers (or the reverse) can still fit on
    // one screen. Reserve only the space the four actual buttons need.
    if (qsel('.rq-answers').clientWidth > play.clientWidth * .8) {
      const grid = qsel('.rq-answer-grid');
      for (const option of grid.children) option.hidden = false;
      const height = grid.scrollHeight + 3;
      if (height < play.clientHeight - 120) {
        play.style.gridTemplateRows = 'minmax(0,1fr) ' + height + 'px';
        count = layoutReader();
        cap = layoutChoices();
        if (count === 1 && cap === 4) return;
        play.style.removeProperty('grid-template-rows');
      }
    }
    play.dataset.layout = 'split';
    layoutReader();
    layoutChoices();
  }
  function resetPanels() {
    choicePage = 0;
    pane = 'prompt';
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
        change((s, r) => {
          if (!r) return;
          const choice = Number(b.dataset.choice);
          if (r.current.inquiry) {
            const record = r.results[r.index].explorations?.[r.current.inquiry];
            if (record && !Number.isInteger(record.choice)) record.choice = choice;
          } else answerQuestion(s, r, index, choice);
        });
        return;
      }
      if (workshop && b.dataset.rq?.startsWith('unit-')) {
        const [, action, arg] = b.dataset.rq.split('-');
        const update = () => change(s => workshop.unitAction(s, action, action === 'answer' ? Number(arg) : arg));
        if (qsel('.rq-scale')) {
          // A second tap on the pan may arrive while the shared notebook is acquiring its write lock.
          const applyOnScale = async () => {
            if (disposed || !qsel('.rq-scale')) return;
            await update();
            if (action === 'bag' || action === 'empty') qsel('.rq-scale-actions button')?.focus({preventScroll:true});
          };
          scaleChanges = scaleChanges.then(applyOnScale, applyOnScale);
        } else update();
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
          render();
          qsel('.rq-topic')?.focus({preventScroll:true});
          break;
        case 'start':
          change((s) => {
            startFlight(s, mode, index, Math.random, b.dataset.route || '');
            tool = '';
            view = 'flight';
          });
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
        case 'review-prev':
        case 'review-next':
          reviewAt += b.dataset.rq === 'review-next' ? 1 : -1;
          openTool('review');
          break;
        case 'choices':
        case 'prompt':
          pane = b.dataset.rq === 'choices' ? 'choices' : 'prompt';
          layout(true);
          (pane === 'choices' ? qsel('.rq-choice:not([hidden])') : qsel('[data-rq="choices"]'))?.focus();
          break;
        case 'recall':
        case 'reply': {
          const back = b.dataset.rq === 'recall';
          const source = qsel('.rq-recall');
          qsel('.rq-check').classList.toggle('rq-reading', back);
          layout();
          qsel(back ? '[data-rq=reply]' : '[data-rq=recall]').focus({preventScroll:true});
          api.setNarration?.(back ? { ...narrateResearch(source, mode, view, 'recall', run.current.key), exactOnly: true } : primaryVoice);
          break;
        }
        case 'page-prev':
        case 'page-next':
          layoutReader(b.closest('.rq-reader'), b.dataset.rq === 'page-next' ? 1 : -1);
          break;
        case 'choices-prev':
        case 'choices-next':
          choicePage += b.dataset.rq === 'choices-next' ? 1 : -1;
          layoutChoices();
          break;
      }
    },
    options,
  );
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
      if (b && !b.hidden && b.getClientRects().length) {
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
