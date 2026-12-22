import { morseCourseVoice, quietMorse } from './station-narration.js';
import { reviewPriority } from './mastery.js';

// The 1937 Hebrew alphabet, in transmission order (first pulse on the left).
// https://www.amutakesher.org.il/_Uploads/dbsAttachedFiles/mors2018.pdf
export const MORSE = Object.freeze({
  א: '.-',
  ב: '-...',
  ג: '--.',
  ד: '-..',
  ה: '---',
  ו: '.',
  ז: '--..',
  ח: '....',
  ט: '..-',
  י: '..',
  כ: '-.-',
  ל: '.-..',
  מ: '--',
  נ: '-.',
  ס: '-.-.',
  ע: '.---',
  פ: '.--.',
  צ: '.--',
  ק: '--.-',
  ר: '.-.',
  ש: '...',
  ת: '-',
});
const finalForms = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const reverse = Object.fromEntries(Object.entries(MORSE).map(([letter, code]) => [code, letter]));
const courses = [
  {
    name: 'ניצוץ ראשון',
    letters: 'ותאנ',
    words: ['את', 'תו', 'תא', 'אות', 'נתון', 'תות', 'אתון', 'נתנו', 'נאות', 'תנו'],
    models: ['תא תא', 'תו תו', 'תנו אות'],
    exchanges: [
      { label: 'בדיקת הממסר', call: 'אות', reply: 'תו', outcome: 'הממסר ענה לאות הבדיקה.' },
      { label: 'בדיקת הנורה', call: 'תא', reply: 'אות', outcome: 'נורת הקשר בתא נדלקה.' },
      { label: 'משלוח לחממה', call: 'תות', reply: 'תא', outcome: 'ארגז התותים בדרך לתא.' },
    ],
  },
  {
    name: 'הד מן הירח',
    letters: 'ימשה',
    words: ['שמש', 'מים', 'יום', 'שנה', 'שמים', 'איש', 'אישה', 'שם', 'שי', 'משוש', 'משי', 'שיש'],
    models: ['מי שם', 'יש מים', 'מה שמי'],
    exchanges: [
      { label: 'דואר החממה', call: 'מים', reply: 'יש מים', outcome: 'רוני פתחה את ברז החממה.' },
      { label: 'תצפית בוקר', call: 'שמש', reply: 'יום', outcome: 'רוני רשמה את התצפית ביומן.' },
      { label: 'תיבת הדואר', call: 'שי', reply: 'תנו שי', outcome: 'חבילת השי בדרך לצוות.' },
    ],
  },
  {
    name: 'חגורת הסלעים',
    letters: 'רדכג',
    words: ['כדור', 'גשר', 'דרך', 'אור', 'גינה', 'דרור', 'גשם', 'רשת', 'מגש', 'כרם', 'גרגר', 'אגם'],
    models: ['אור ירד', 'יש גשר', 'יש אור'],
    exchanges: [
      { label: 'המעבר לגדת הנהר', call: 'גשר', reply: 'יש דרך', outcome: 'הגשושית עברה לגדה השנייה.' },
      { label: 'תחנת מזג האוויר', call: 'גשם', reply: 'יש גשם', outcome: 'רוני רשמה את מצב מזג האוויר.' },
      { label: 'חיפוש מים', call: 'אגם', reply: 'יש מים', outcome: 'הצוות סימן את האגם במפה.' },
    ],
  },
  {
    name: 'טבעת הקרח',
    letters: 'לבחט',
    words: ['חלל', 'טל', 'לבנה', 'שביל', 'כוכב', 'חול', 'חוט', 'חבל', 'לוח', 'טיל', 'ברד', 'ברוש'],
    models: ['יש טל', 'בא טיל', 'יש חול'],
    exchanges: [
      { label: 'תחנת העגינה', call: 'חבל', reply: 'יש חבל', outcome: 'רוני קשרה את סירת המחקר.' },
      { label: 'דרך חזרה', call: 'שביל', reply: 'דרך חול', outcome: 'גלגלי הרכב מתגלגלים בשביל.' },
      { label: 'מצפה הלילה', call: 'כוכב', reply: 'אור בהיר', outcome: 'התצפית נרשמה ביומן הלילה.' },
    ],
  },
  {
    name: 'שובל של שביט',
    letters: 'צעפק',
    words: ['קצב', 'צפון', 'עין', 'קול', 'מצפן', 'ענן', 'קשת', 'קרן', 'צבע', 'פינה', 'עפר', 'עמק'],
    models: ['יש קול', 'יש ענן', 'קול רחוק'],
    exchanges: [
      { label: 'ניווט בשטח', call: 'מצפן', reply: 'צפון', outcome: 'הצוות סובב את המפה צפונה.' },
      { label: 'בדיקת הד', call: 'עמק', reply: 'יש קול', outcome: 'רוני שמעה את ההד חוזר.' },
      { label: 'דואר המצפה', call: 'ענן', reply: 'ענן קטן', outcome: 'הצופות מצאו פתח בין העננים.' },
    ],
  },
  {
    name: 'מעבר לאופק',
    letters: 'סז',
    words: ['זמן', 'זוהר', 'מסע', 'בסיס', 'סלע', 'זהב', 'סוס', 'זכוכית', 'סוללה', 'סרגל', 'סירה', 'זנב'],
    models: ['זמן מסע', 'זה סלע', 'סוד קטן'],
    exchanges: [
      { label: 'מעבדת הסלעים', call: 'זהב', reply: 'סלע זהב', outcome: 'הדגימה סומנה בתיק המחקר.' },
      { label: 'שעון המסע', call: 'זמן', reply: 'זמן לצאת', outcome: 'רוני סגרה את דלת החללית.' },
      { label: 'חזרה לנמל', call: 'סירה', reply: 'נמל קרוב', outcome: 'האורות בנמל הובילו את הסירה הביתה.' },
    ],
  },
];
const examRx = [
  'אור קטן',
  'גשם כבד',
  'פתח כחול',
  'ירח מלא',
  'כוכב רחוק',
  'ענן זז',
  'גשר זהב',
  'מסלול פנוי',
  'רוח קלה',
  'אות חלש',
  'שביל עפר',
  'אור זוהר',
];
const examTx = [
  'קול צלול',
  'יש קשר',
  'ענן אפור',
  'אור לבן',
  'כדור קטן',
  'צפון רחוק',
  'שמש חמה',
  'בסיס קרוב',
  'ברק סגול',
  'רקיע בהיר',
  'חלל עמוק',
  'גשם קל',
];

const speeds = { 6: 200, 8: 150, 10: 120 };
const channels = { both: 'צליל ואור', audio: 'צליל בלבד', light: 'אור בלבד' };
const normalize = (text) =>
  text
    .trim()
    .replace(/[ךםןףץ]/g, (c) => finalForms[c])
    .replace(/\s+/g, ' ');
const wire = (text) =>
  normalize(text)
    .split(' ')
    .map((word) => [...word].map((l) => MORSE[l]).join(' '))
    .join(' / ');
const finalEnding = { כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' };
const displayWords = (text) =>
  text
    .split(' ')
    .map((word) =>
      word.length > 1 && finalEnding[word.at(-1)] ? word.slice(0, -1) + finalEnding[word.at(-1)] : word,
    )
    .join(' ');
const decode = (text) =>
  text
    .trim()
    .split(/\s*\/\s*/)
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((code) => reverse[code] || '□')
        .join(''),
    )
    .join(' ');
const order = (items) => {
  const deck = [...items];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};
const task = (kind, target) => ({ kind, target });
const dotLabel = (code) => [...code].map((s) => (s === '.' ? 'נקודה' : 'קו')).join(', ');
const signName = (s) => (s === '.' ? 'קצר' : 'ארוך');
// "short then long", "long, short and then short": the order in words, because
// signs run left to right inside a Hebrew page.
const inOrder = (code) => {
  const names = [...code].map(signName);
  return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' ואז ' + names.at(-1);
};
const signTokens = (text) => [...text.trim().replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ')];
function signalPlan(target) {
  const plan = [];
  target.trim().split(/\s+/).forEach((word, w) => {
    if (w) plan.push({ token: '/' });
    [...word].forEach((letter, l) => {
      if (l) plan.push({ token: ' ' });
      const code = MORSE[normalize(letter)];
      [...code].forEach((token, at) => plan.push({ token, letter, at, of: code.length }));
    });
  });
  return plan;
}
/**
 * The first place where a sent signal parts from the message, named by its letter and sign.
 * `at`, `groups` and `letters` say which letters to lay side by side: a pause inside a letter makes
 * two groups out of one letter, and a missing pause makes one group out of two. `sign` is the sign
 * to mark in the group she sent, or -1 when no single sign is to blame.
 */
export function firstDifference(target, sent) {
  const plan = signalPlan(target),
    heard = signTokens(sent);
  let i = 0;
  while (i < plan.length && plan[i].token === heard[i]) i++;
  if (i === plan.length && i === heard.length) return null;
  const isSign = (token) => token === '.' || token === '-',
    want = plan[i],
    got = heard[i],
    letter = (want?.letter || plan[i - 1]?.letter) ?? '';
  const before = heard.slice(0, i),
    at = before.filter((token) => !isSign(token)).length,
    inside = before.length - before.join('').search(/[.-]*$/);
  const say = (text, groups = 0, letters = 0, sign = -1) => ({ text, letter, at, groups, letters, sign });
  if (!want)
    return isSign(got)
      ? say('אחרי סוף האות ' + letter + ' נוסף עוד סימן.', 1, 1, inside)
      : say('אחרי האות ' + letter + ' נוספה עוד אות.');
  if (got === undefined)
    return want.letter
      ? say('האות ' + letter + ' נעצרה באמצע: חסר בה סימן.', 1, 1)
      : say('השידור נעצר אחרי האות ' + letter + '. יש עוד אותיות במסר.');
  if (want.letter && isSign(got))
    return say(
      want.of === 1
        ? 'האות ' + letter + ' יצאה ' + (got === '-' ? 'ארוכה במקום קצרה.' : 'קצרה במקום ארוכה.')
        : 'באות ' + letter + ' הסימן ' + ['הראשון', 'השני', 'השלישי', 'הרביעי'][want.at] + ' היה ' +
          signName(got) + ' במקום ' + signName(want.token) + '.',
      1, 1, inside,
    );
  if (want.letter)
    return say('באמצע האות ' + letter + ' הייתה הפסקה, והיא נשמעה כמו סוף אות.', 2, 1);
  if (isSign(got))
    return say('אחרי האות ' + letter + ' חסרה הפסקה, והיא התחברה לאות הבאה.', 1, 2);
  return say(want.token === '/'
    ? 'אחרי האות ' + letter + ' נגמרת מילה. שם צריך הפסקה ארוכה יותר.'
    : 'ההפסקה אחרי האות ' + letter + ' הייתה ארוכה מדי, כמו בסוף מילה.');
}
const html = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const two = (n) => String(n).padStart(2, '0');

function stationExchange(index, delivered) {
  const course = courses[index];
  const indices = order(course.exchanges.map((_, i) => i));
  const scene = indices.find((i) => !delivered.includes(index + '-' + i)) ?? indices[0];
  const { call, reply } = course.exchanges[scene];
  return [
    { kind: 'rx', target: call, peer: course.letters[0], scene },
    { kind: 'tx', target: reply, peer: course.letters[1], scene },
  ];
}

// A station introduces a pair before any recall. The queue itself is the saved lesson plan.
export function makeStationQueue(index, evidence = {}, delivered = []) {
  const course = courses[index];
  if (!course) throw new RangeError('Unknown Morse station');
  const queue = [],
    letters = [...course.letters];
  for (let offset = 0; offset < letters.length; offset += 2) {
    const pair = letters.slice(offset, offset + 2);
    const peerOf = (target) => pair.find((letter) => letter !== target);
    for (const target of pair) {
      queue.push(
        { kind: 'model', target },
        { kind: 'echo', target, method: 'symbols' },
        { kind: 'echo', target, method: 'key' },
      );
    }
    // Start with the earlier letter, after its partner's model and rehearsals.
    // Alternate across both rounds so a clean build cannot just repeat the previous answer.
    for (const method of ['symbols', 'key']) {
      for (const target of pair) queue.push({ kind: 'mix', target, peer: peerOf(target), method });
    }
    const choices = order(pair);
    for (const target of choices)
      queue.push({ kind: 'choice', target, peer: peerOf(target), choices: order(pair).join('') });
    const directions = new Map(pair.map((letter) => [letter, order(['rx', 'tx'])]));
    // Place a different target between a revealed choice and a free response about that same letter.
    for (let round = 0; round < 2; round++) {
      for (const target of choices)
        queue.push({ kind: directions.get(target)[round], target, peer: peerOf(target) });
    }
  }
  if (index > 0) {
    const oldLetters = order(
      courses
        .slice(0, index)
        .map((c) => c.letters)
        .join(''),
    );
    const need = (letter, kind) => reviewPriority(evidence[letter]?.[kind]);
    const oldRx = [...oldLetters].sort((a, b) => need(b, 'receive') - need(a, 'receive'))[0];
    const oldTx = [...oldLetters].sort(
      (a, b) => need(b, 'send') - need(a, 'send') || Number(a === oldRx) - Number(b === oldRx),
    )[0];
    queue.push(
      { kind: 'rx', target: oldRx, peer: letters[0] },
      { kind: 'tx', target: oldTx, peer: letters[1] },
    );
  }
  const exchange = stationExchange(index, delivered);
  const [call, reply] = exchange.map((item) => item.target);
  const example = order(course.models.filter(
    (line) => line !== reply && !line.split(' ').includes(call),
  ))[0];
  for (const kind of ['model', 'echo'])
    queue.push({ kind, target: example, focus: 'spacing', method: 'symbols' });
  // Rehearse real timing between graphemes as well as explicit separator buttons.
  queue.push({ kind: 'echo', target: example, focus: 'spacing', method: 'key' });
  const words = order(
    course.words.filter((word) => word !== call && word !== reply && !example.split(' ').includes(word)),
  );
  queue.push(
    { kind: 'rx', target: words[0], peer: letters[0] },
    { kind: 'tx', target: words[1], peer: letters[1] },
  );
  queue.push(...exchange);
  return queue;
}

// Older saved trials may not have a shuffled order. Use a stable order
// independent of which button is correct for both reading and display.
function visiblePair(q) {
  return q.choices || [q.target,q.peer].sort().join('');
}

export function mountMorse(root, api) {
  root.classList.add('ms-host');
  const raw = api.load() || {};
  const completed = Array.isArray(raw.completed)
    ? [...new Set(raw.completed.filter((i) => Number.isInteger(i) && courses[i]))]
    : [];
  const state = {
    completed,
    deliveries: Array.isArray(raw.deliveries)
      ? [...new Set(raw.deliveries.filter((id) => typeof id === 'string' && /^[0-5]-[0-2]$/.test(id)))]
      : [],
    foundation: raw.foundation || {},
    evidence: raw.evidence || {},
    accessMethod: ['key', 'symbols'].includes(raw.accessMethod) ? raw.accessMethod : 'auto',
    legacyRun: raw.legacyRun || null,
    pausedCourse: raw.pausedCourse || null,
    certified: Boolean(raw.certified),
    credential: raw.credential || '',
    speed: speeds[raw.speed] ? raw.speed : 8,
    channel: channels[raw.channel] ? raw.channel : 'both',
    run: raw.run || null,
    practiceKeys: raw.practiceKeys === 'symbols' ? 'symbols' : 'key',
  };
  const isTask = (item) =>
    item &&
    ['rx', 'tx', 'model', 'echo', 'mix', 'choice'].includes(item.kind) &&
    typeof item.target === 'string' &&
    /^[א-ת ]{1,30}$/.test(item.target);
  if (
    state.run &&
    (!Number.isInteger(state.run.course) ||
      state.run.course < 0 ||
      state.run.course > 6 ||
      !Array.isArray(state.run.queue) ||
      !state.run.queue.length ||
      !state.run.queue.every(isTask) ||
      !Number.isFinite(state.run.total) ||
      !Number.isFinite(state.run.done))
  )
    state.run = null;
  let introCleanup = null,
    introSerial = 0;
  let page = 'lobby',
    selected = state.run?.course ?? courses.findIndex((_, i) => !state.completed.includes(i));
  if (selected < 0) selected = 6;
  let audio = null,
    signalBus = null,
    lampOn = false,
    voice = null,
    played = false,
    assisted = false,
    feedback = null,
    result = null;
  let timers = [],
    nodes = [],
    entry = '',
    pulses = [],
    downAt = null,
    heldBy = '',
    previousUp = null,
    liveSign = '',
    liveTimer = null,
    generation = 0,
    gone = false;
  let playing = false,
    labText = 'שלום ירח',
    labMode = 'receive';
  let tool = '',
    atlasIndex = 0,
    transcriptIndex = 0,
    rxDraft = '',
    labSent = '',
    labRead = '';
  const $ = (selector) => root.querySelector(selector);
  const unit = () => speeds[state.speed];
  const exam = () => state.run?.course === 6;
  const current = () => state.run?.queue?.[0];
  const save = () => {
    state.xp = state.completed.length * 40 + (state.certified ? 100 : 0);
    state.percent = Math.round(((state.completed.length + Number(state.certified)) / 7) * 100);
    api.save(state);
  };
  const button = (action, label, cls = '', extra = '') =>
    '<button type="button" data-m="' +
    action +
    '" class="ms-btn ' +
    cls +
    '" ' +
    extra +
    '>' +
    label +
    '</button>';
  // One letter's signs. With a start index the player lights each sign as it is heard.
  const signs = (value, from = null, missed = -1) =>
    [...value]
      .map(
        (sign, i) =>
          '<i aria-hidden="true" class="ms-sign ' +
          (sign === '.' ? 'ms-dit' : 'ms-dah') +
          (i === missed ? ' ms-missed' : '') +
          '"' +
          (from === null ? '' : ' data-show-index="' + (from + i) + '"') +
          (value.length > 1 ? ' data-n="' + (i + 1) + '"' : '') +
          '></i>',
      )
      .join('');
  const playLabel = (again) =>
    again ? '▷ שוב' : current()?.kind === 'model' ? '▷ ראי הדגמה' : '▷ קבלי שידור';
  const stationName = (i) => courses[i]?.name || 'מבחן קשר';
  function hardStop() {
    lampOn = false;
    generation++;
    playing = false;
    for (const t of timers) clearTimeout(t);
    timers = [];
    for (const n of nodes) {
      try {
        n.stop();
        n.disconnect();
      } catch {}
    }
    nodes = [];
    root.querySelectorAll('.ms-on').forEach((el) => el.classList.remove('ms-on'));
    root.querySelectorAll('[data-playing]').forEach((el) => el.removeAttribute('data-playing'));
  }
  const globallyMuted = () => !!window.AstroVoice?.muted;
  const signalChannel = () => globallyMuted() ? 'light' : state.channel;
  const silenceGuide = () => {
    api.stopNarration?.();
    api.setNarration?.(quietMorse);
  };
  function audioContext() {
    if (signalChannel() === 'light') return null;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      if (!audio) {
        audio = new Audio();
        signalBus = audio.createGain();
        signalBus.gain.value = Number(!globallyMuted());
        signalBus.connect(audio.destination);
      }
      if (audio.state !== 'running') audio.resume().catch(() => {});
      return audio;
    } catch {
      return null;
    }
  }
  function tone(ctx, start, duration) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 615;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.005);
    osc.connect(gain);
    gain.connect(signalBus);
    osc.start(start);
    if (duration !== null) {
      gain.gain.setValueAtTime(0.12, start + duration - 0.006);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      osc.stop(start + duration + 0.003);
    }
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    return { osc, gain };
  }
  function lamp(on) {
    lampOn = on;
    root.querySelectorAll('.ms-led, .ms-lamp').forEach((el) => el.classList.toggle('ms-on', on && signalChannel() !== 'audio'));
  }
  function releaseTone() {
    if (voice) {
      const { osc, gain } = voice;
      voice = null;
      const t = audio.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0, t, 0.002);
      try {
        osc.stop(t + 0.012);
      } catch {}
    }
    lamp(false);
  }
  function cancelPress() {
    downAt = previousUp = null;
    heldBy = '';
    liveSign = '';
    clearTimeout(liveTimer);
    releaseTone();
    $('.ms-key')?.classList.remove('ms-held');
  }
  function clearDraft() {
    cancelPress();
    entry = '';
    pulses = [];
    played = false;
    assisted = false;
    feedback = null;
  }
  const status = (msg) => {
    const notice = $('.ms-status');
    if (notice) notice.textContent = msg;
  };
  async function play(text, marksQuestion = false) {
    hardStop();
    silenceGuide();
    const token = generation,
      ctx = audioContext();
    if (signalChannel() !== 'light' && ctx?.state !== 'running') {
      try {
        if (ctx) await ctx.resume();
      } catch {}
      if (gone || token !== generation) return;
      if (signalChannel() !== 'light' && (!ctx || ctx.state !== 'running')) {
        publishVoice();
        status('אין גישה לשמע. אפשר לאפשר שמע בדפדפן או לבחור בערוץ אור בלבד.');
        return;
      }
    }
    const u = unit(),
      lead = 35,
      origin = ctx?.currentTime || 0;
    let at = 0,
      markIndex = 0;
    playing = true;
    if (marksQuestion) {
      played = false;
      root
        .querySelectorAll('[data-m="model-next"], .ms-pair, .ms-answer-form')
        .forEach((el) => (el.hidden = true));
    }
    root.querySelectorAll('.ms-screen').forEach((el) => el.setAttribute('data-playing', 'true'));
    const words = normalize(text).split(' ');
    const timer = (fn, delay) => timers.push(setTimeout(fn, delay));
    words.forEach((word, w) => {
      [...word].forEach((letter, l) => {
        const symbols = MORSE[letter] || '';
        [...symbols].forEach((symbol, s) => {
          const dur = u * (symbol === '-' ? 3 : 1);
          if (ctx) nodes.push(tone(ctx, origin + (at + lead) / 1000, dur / 1000).osc);
          const mark = root.querySelector('[data-show-index="' + markIndex++ + '"]');
          timer(() => {
            lamp(true);
            mark?.classList.add('ms-on');
          }, lead + at);
          timer(
            () => {
              lamp(false);
              mark?.classList.remove('ms-on');
            },
            lead + at + dur,
          );
          at += dur + (s + 1 < symbols.length ? u : 0);
        });
        if (l + 1 < word.length) at += u * 3;
      });
      if (w + 1 < words.length) at += u * 7;
    });
    status({
      both: 'השידור באוויר. הביטי בנורה והקשיבי.',
      light: 'השידור באוויר. הביטי בנורה.',
      audio: 'השידור באוויר. הקשיבי.',
    }[signalChannel()]);
    timer(
      () => {
        playing = false;
        if (marksQuestion) {
          played = true;
          const replay = $('[data-m="play"]');
          if (replay) {
            replay.className = 'ms-btn ms-sound';
            replay.textContent = playLabel(true);
          }
          root
            .querySelectorAll('[data-m="model-next"], [data-m="pick"], .ms-pair, .ms-answer-form')
            .forEach((el) => {
              el.hidden = false;
              if ('disabled' in el) el.disabled = false;
            });
          if (document.activeElement === replay || document.activeElement?.matches('.ms-view-title'))
            ($('#ms-answer') || $('[data-m="model-next"]') || $('[data-m="pick"]'))?.focus({
              preventScroll: true,
            });
        }
        root.querySelectorAll('[data-playing]').forEach((el) => el.removeAttribute('data-playing'));
        publishVoice(false);
        status(
          marksQuestion && current()?.kind === 'model'
            ? 'סוף ההדגמה. עכשיו תורך.'
            : marksQuestion
              ? 'סוף שידור. עכשיו תורך.'
              : 'סוף שידור.',
        );
      },
      at + lead + 5,
    );
  }
  function resetView() {
    hardStop();
    clearDraft();
  }
  let transition = 0,
    skipNextBriefing = false,
    quietBriefing = false;
  function goto(next) {
    if (next === 'intro' || next === 'result') transition++;
    if (next === 'intro') {
      quietBriefing = skipNextBriefing && selected === 0;
      skipNextBriefing = false;
    }
    introSerial++;
    introCleanup?.();
    introCleanup = null;
    resetView();
    page = next;
    tool = '';
    rxDraft = '';
    labSent = '';
    labRead = '';
    render();
    const anchor = $('.ms-view-title');
    anchor?.focus({ preventScroll: true });
  }
  const hasClassic = () => state.run && state.run.course < 6 && state.run.planVersion !== 2;
  const available = (i) =>
    i === 6
      ? state.completed.length === 6
      : state.completed.includes(i) ||
        state.run?.course === i ||
        courses.slice(0, i).every((_, j) => state.completed.includes(j));
  function selectGuidedRun() {
    if (hasClassic()) {
      state.legacyRun = state.run;
      state.run = state.pausedCourse;
      state.pausedCourse = null;
      save();
    }
    selected = state.run?.course ?? courses.findIndex((_, i) => !state.completed.includes(i));
    if (selected < 0) selected = 6;
    if (state.run) begin();
    else goto('intro');
  }
  async function openFoundation(after) {
    const previous = page;
    if (page === 'task' && !feedback && ['mix', 'choice', 'rx', 'tx'].includes(current()?.kind)) {
      state.run.assisted = true;
      save();
    }
    goto('foundation');
    const serial = introSerial;
    function leave(done) {
      if (gone || serial !== introSerial) return;
      if (done && after === 'guided') {
        skipNextBriefing = true;
        selectGuidedRun();
      } else if (previous === 'task') begin();
      else goto(previous === 'intro' ? 'intro' : 'lobby');
    }
    try {
      const { mountMorseIntro } = await import('./morse-intro.js');
      if (gone || serial !== introSerial) return;
      introCleanup = mountMorseIntro(root, {
        load: () => state.foundation,
        save: (v) => {
          state.foundation = v;
          save();
        },
        showCrew: api.showCrew,
        setNarration: api.setNarration,
        stopNarration: api.stopNarration,
        setHeaderActions: api.setHeaderActions,
        done: () => leave(true),
        exit: () => leave(false),
      });
    } catch (err) {
      if (gone || serial !== introSerial) return;
      console.error('Morse introduction did not load', err);
      root.innerHTML =
        '<div class="ms-app"><section class="ms-sheet">' +
        heading('המבוא לא נטען') +
        button('foundation', 'ניסיון נוסף', 'ms-primary') +
        button('lobby', 'חזרה לתחנה', 'ms-secondary') +
        '</section></div>';
    }
  }
  // With the sound off this lamp is the whole signal, so it is never a small detail.
  function receiver(mark = '') {
    return (
      '<div class="ms-screen" data-result="' +
      mark +
      '"><div class="ms-lamp" aria-hidden="true"><i></i></div><span class="ms-channel">' +
      channels[signalChannel()] +
      '</span></div>'
    );
  }
  function settings() {
    return (
      '<div class="ms-settings"><label>קצב שידור <select data-ms-setting="speed">' +
      Object.keys(speeds)
        .map(
          (s) =>
            '<option value="' +
            s +
            '" ' +
            (Number(s) === Number(state.speed) ? 'selected' : '') +
            '>' +
            s +
            ' מילים בדקה</option>',
        )
        .join('') +
      '</select></label><label>ערוץ קליטה <select data-ms-setting="channel">' +
      Object.entries(channels)
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            (k === state.channel ? 'selected' : '') +
            '>' +
            v +
            '</option>',
        )
        .join('') +
      '</select></label></div>'
    );
  }
  function dictionary(letters) {
    return (
      '<div class="ms-dict">' +
      [...letters]
        .map((c) =>
          button(
            'hear',
            '<strong>' + c + '</strong><span class="ms-code" dir="ltr">' + signs(MORSE[c]) + '</span>',
            'ms-letter',
            'data-letter="' + c + '" aria-label="השמעת ' + c + ', ' + dotLabel(MORSE[c]) + '"',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function heading(title, tag = '') {
    return (
      '<header class="ms-heading">' +
      (tag ? '<span class="ms-eyebrow">' + tag + '</span>' : '') +
      '<h1 class="ms-view-title" tabindex="-1">' +
      title +
      '</h1></header>'
    );
  }
  function notice() {
    return '<div class="ms-status" role="status"></div>';
  }
  /** The picture holds the lamp while a signal can arrive, and Roni on the pages between signals. */
  function stage(title, tag, content, { host = false, mark = '', work = '', demo = '' } = {}) {
    const meeting = !tool && ((page === 'intro' && !quietBriefing) || (page === 'result' && result.pass));
    const art = meeting
      ? '<div class="ms-art ms-meeting"><div class="ms-crew-slot" data-ms-crew></div></div>'
      : host
        ? '<div class="ms-art"><img class="ms-roni" data-voice-speaker="roni" src="./assets/crew-roni.webp" alt=""></div>'
        : '<div class="ms-art">' + receiver(mark) + demo + '</div>';
    return (
      '<div class="ms-stage"' +
      (work ? ' data-work="' + work + '"' : '') +
      '>' +
      art +
      '<section class="ms-sheet">' +
      heading(title, tag) +
      content +
      '</section></div>'
    );
  }
  function journey() {
    const { done, total } = state.run,
      now = Math.min(done + 1, total);
    return (
      '<div class="ms-journey"><span><b>' +
      stationName(selected) +
      ' · </b>' +
      now +
      ' מתוך ' +
      total +
      '</span><div role="progressbar" aria-label="ההתקדמות בתחנה" aria-valuemin="0" aria-valuemax="' +
      total +
      '" aria-valuenow="' +
      Math.min(done, total) +
      '"><i style="width:' +
      Math.round((Math.min(done, total) / total) * 100) +
      '%"></i></div></div>'
    );
  }
  function toolbar() {
    const back = tool
      ? button('close-tool', '→ חזרה', 'ms-mini')
      : page !== 'lobby'
        ? button(
            page === 'intro' ? 'stations' : 'lobby',
            '→ חזרה',
            'ms-mini',
            'aria-label="חזרה לתחנה ושמירת המקום"',
          )
        : '';
    const help =
      !tool && !feedback && !(page === 'task' && exam())
        ? button('tool', '? עזרה', 'ms-mini', 'data-tool="menu"')
        : '';
    const marker =
      page === 'lobby' || page === 'stations'
        ? '<span class="ms-host-character"><img data-voice-speaker="roni" src="./assets/crew-roni.webp" alt="">רוני · קשר</span>'
        : page === 'task' && !tool
          ? journey()
          : '';
    return '<div class="ms-bar">' + back + marker + '<div class="ms-tools">' + help + '</div></div>';
  }
  function lobby() {
    const pending = state.run?.course ?? courses.findIndex((_, i) => !state.completed.includes(i));
    const next = pending < 0 ? 6 : pending;
    return (
      '<div class="ms-landing"><section class="ms-hero"><div class="ms-hero-copy">' +
      heading('תחנת הקשר', 'קוד מורס בעברית') +
      '<p>אות חלש מגיע מקצה מערכת השמש. פענחי אותו באוזן ועני בקצות האצבעות.</p>' +
      button(
        'launch-main',
        !state.foundation.completed && !state.completed.length && !exam()
          ? 'ללימוד מההתחלה ←'
          : hasClassic()
            ? 'להתאמן בהדרגה ←'
            : state.run
              ? 'המשך המשימה ←'
              : state.completed.length
                ? 'למשימה הבאה ←'
                : 'לשידור הראשון ←',
        'ms-primary',
        'data-course="' + next + '"',
      ) +
      (hasClassic() || state.legacyRun
        ? button('legacy', 'המשך המשימה השמורה', 'ms-subtle')
        : state.foundation.completed || state.completed.length
          ? button('foundation', 'חזרה ללימוד היסודות', 'ms-subtle')
          : '') +
      '</div><div class="ms-hero-radio ms-screen"><div class="ms-lamp" aria-hidden="true"><i></i></div>' +
      motif('א') +
      button('demo', '▷ הדגמה', 'ms-demo', 'aria-label="הדגמה של האות א"') +
      '</div></section>' +
      '<nav aria-label="חדרי תחנת הקשר" class="ms-dock">' +
      dock('stations', 'מסלול האיתות', state.completed.length + ' מתוך 6 תחנות', 'violet') +
      dock('atlas', 'אטלס האותיות', '22 אותיות עם צליל', 'mint') +
      dock('lab', 'קו פתוח', 'מעבדת שידור חופשי', 'amber') +
      '</nav></div>'
    );
  }
  function dock(action, label, caption, world) {
    return button(
      action,
      '<img alt="" src="./assets/world-' +
        world +
        '.webp"><span><strong>' +
        label +
        '</strong><small>' +
        caption +
        '</small></span><i aria-hidden="true">←</i>',
      'ms-dock-item',
    );
  }
  function stations() {
    const next = courses.findIndex((_, i) => !state.completed.includes(i));
    const badge = (i) =>
      state.completed.includes(i)
        ? '✓ הושלמה'
        : state.run?.course === i
          ? 'באמצע'
          : i === next
            ? 'הבאה בתור'
            : available(i)
              ? two(i + 1)
              : 'בהמשך';
    return (
      '<section class="ms-section ms-map"><div class="ms-title-bar">' +
      heading('מסלול האיתות') +
      '<span class="ms-count">' +
      state.completed.length +
      ' מתוך 6</span></div><div class="ms-stations">' +
      courses
        .map((c, i) =>
          button(
            'choose',
            '<img src="./assets/world-' +
              ['violet', 'mint', 'amber', 'blue', 'amber', 'violet'][i] +
              '.webp" alt=""><span><strong>' +
              c.name +
              '</strong><small>' +
              [...c.letters].join(' · ') +
              '</small></span><b>' +
              badge(i) +
              '</b>',
            'ms-station' + ((state.run?.course ?? next) === i ? ' ms-here' : ''),
            'data-course="' +
              i +
              '" ' +
              (available(i) ? '' : 'disabled title="נפתחת אחרי התחנות הקודמות"'),
          ),
        )
        .join('') +
      '</div><div class="ms-exam-link">' +
      button(
        'choose',
        'מבחן קשר עצמאי ←',
        'ms-primary',
        'data-course="6" ' + (state.completed.length === 6 ? '' : 'disabled'),
      ) +
      '<span>' +
      (state.certified
        ? html(state.credential)
        : state.completed.length === 6
          ? 'ארבעה מברקים עצמאיים'
          : 'נפתח לאחר שש התחנות') +
      '</span></div></section>'
    );
  }
  function pager(index, total, action) {
    const btn = (delta, label) =>
      button(
        action,
        label,
        'ms-mini',
        'data-step="' + delta + '" ' + (index + delta < 0 || index + delta >= total ? 'disabled' : ''),
      );
    return (
      '<div class="ms-pages">' +
      btn(-1, '→ הקודם') +
      '<bdi>' +
      (index + 1) +
      ' / ' +
      total +
      '</bdi>' +
      btn(1, 'הבא ←') +
      '</div>'
    );
  }
  function atlas() {
    const alphabet = Object.keys(MORSE).join(''),
      size = 6;
    const text =
      '<p>לחצי על אות כדי לשמוע את המקצב. הסימן שמשמאל משודר ראשון.</p>' +
      dictionary(alphabet.slice(atlasIndex * size, (atlasIndex + 1) * size)) +
      pager(atlasIndex, Math.ceil(alphabet.length / size), 'atlas-step') +
      notice();
    return stage('אטלס האותיות', '22 אותיות בעברית', text + '<middot-invitation data-mid-slot="skills" data-mid-context="explore" data-mid-return="#morse"></middot-invitation>');
  }
  function utility() {
    if (tool === 'alphabet') return atlas();
    if (tool === 'menu') {
      const hint = mayHint() ? button('tool', 'רמז למשימה', 'ms-secondary', 'data-tool="hint"') : '';
      const tour =
        page === 'task' && !exam() ? button('foundation', 'איך מתחילים?', 'ms-secondary') : '';
      return stage(
        'מה יעזור לך?',
        '',
        '<div class="ms-help-actions">' +
          hint +
          button('tool', 'קצב וצליל', 'ms-secondary', 'data-tool="settings"') +
          button('tool', 'מדריך הקצב', 'ms-secondary', 'data-tool="guide"') +
          tour +
          '</div>',
        { host: true },
      );
    }
    if (tool === 'settings')
      return stage(
        'קצב וצליל',
        'הגדרות התחנה',
        settings() +
          (page === 'task' && !exam()
            ? '<div class="ms-settings"><label>דרך השידור <select data-ms-setting="accessMethod">' +
              [
                ['auto', 'לפי התרגיל'],
                ['symbols', 'כפתורי קצר וארוך'],
                ['key', 'לחיצה על מפתח'],
              ]
                .map(
                  ([v, t]) =>
                    '<option value="' +
                    v +
                    '" ' +
                    (v === state.accessMethod ? 'selected' : '') +
                    '>' +
                    t +
                    '</option>',
                )
                .join('') +
              '</select></label></div>'
            : '<p>בערוץ אור בלבד עוקבים אחרי הנורה.</p>') +
          button('close-tool', 'חזרה לפעילות ←', 'ms-primary'),
        { host: true },
      );
    if (tool === 'guide') {
      const rule = (name, beats, length, gap = false) =>
        '<li><b>' + name + '</b><span class="ms-beat' + (gap ? ' ms-beat-gap' : '') + '" style="--beats:' + beats +
        '" aria-hidden="true"></span><span>' + length + '</span></li>';
      return stage(
        'איך נשמע הקצב?',
        'מדריך המורס',
        '<ul class="ms-rules">' +
          rule('נקודה', 1, 'פעימה אחת') +
          rule('קו', 3, 'שלוש פעימות') +
          rule('שקט בתוך אות', 1, 'פעימה אחת', true) +
          rule('שקט בין אותיות', 3, 'שלוש פעימות', true) +
          rule('שקט בין מילים', 7, 'שבע פעימות', true) +
          '</ul><p>ך, ם, ן, ף ו־ץ משודרות כמו כ, מ, נ, פ ו־צ.</p><div class="ms-actions">' +
          button('demo', '▷ הדגמת נקודה וקו', 'ms-secondary') +
          (page === 'task' ? '' : button('tool', 'לשמוע אות במורס', 'ms-secondary', 'data-tool="alphabet"')) +
          '</div>' +
          notice(),
      );
    }
    if (tool === 'hint') {
      // A received message stays hers to read: the hint shows the signs that came, not the letters.
      const { kind, target } = current();
      return stage(
        'רמז למשימה',
        '',
        (kind === 'rx'
          ? '<p>אלה הסימנים שהתחנה שלחה. איזו ' + (target.length > 1 ? 'מילה' : 'אות') + ' הם?</p>' + receivedSigns(target)
          : '<p>כך שולחות ' + (target.length > 1 ? 'את המסר' : 'את האות') + '. הסימן שמשמאל ראשון.</p>' + motif(target)) +
          '<p>המשימה תחזור בהמשך לניסיון בלי רמז.</p>' +
          button('close-tool', 'חזרה למשימה ←', 'ms-primary'),
        { host: true },
      );
    }
    const parts = tapeParts(labSent);
    return stage(
      'פס השידור',
      'קו פתוח',
      '<p>כל אות והסימנים שלה. הסימן שמשמאל ראשון.</p>' +
        motif(parts[transcriptIndex] || '') +
        pager(transcriptIndex, parts.length, 'tape-step'),
      { host: true },
    );
  }
  function tapeParts(text) {
    const parts = [''];
    for (const letter of text) {
      if (parts.at(-1).replace(/ /g, '').length === 6) parts.push('');
      parts[parts.length - 1] += letter;
    }
    return parts.map((part) => part.trim()).filter(Boolean);
  }
  function lessonIntro() {
    const assessment = selected === 6,
      resume = state.run?.course === selected;
    const letters = assessment
      ? ''
      : '<div class="ms-intro-letters" aria-label="אותיות התחנה">' +
        [...courses[selected].letters].map((l) => '<b>' + l + '</b>').join('') +
        '</div>';
    const delivered = state.deliveries.filter((id) => id.startsWith(selected + '-')).length;
    const prompt = assessment
      ? 'ארבעה מברקים. שניים לקלוט, שניים לשדר.'
      : state.completed.includes(selected)
        ? 'משלוחים שהגיעו ליעד · ' + delivered + ' מתוך ' + courses[selected].exchanges.length
        : 'נשמע אות, ואז נשדר אותה.';
    return stage(
      stationName(selected),
      assessment ? 'מבחן קשר' : 'תחנה ' + (selected + 1) + ' מתוך 6',
      letters +
        '<p>' +
        prompt +
        '</p>' +
        (state.run && !resume ? '<small>פתיחת התחנה תחליף את המשימה הפעילה.</small>' : '') +
        '<div class="ms-actions">' +
        button('start', resume ? 'המשך ←' : 'מתחילות ←', 'ms-primary') +
        (!state.run && state.completed.includes(selected)
          ? button('exchange', 'משלוח מברק קצר', 'ms-secondary') : '') +
        '</div>',
      { host: true },
    );
  }
  function begin(shortExchange = false) {
    if (state.run?.course !== selected) {
      if (hasClassic()) {
        state.legacyRun = state.run;
        state.run = null;
      }
      let queue = [];
      if (selected === 6) {
        const r = order(examRx),
          t = order(examTx);
        queue = [task('rx', r[0]), task('tx', t[0]), task('rx', r[1]), task('tx', t[1])];
      } else {
        queue = shortExchange
          ? stationExchange(selected, state.deliveries)
          : makeStationQueue(selected, state.evidence, state.deliveries);
      }
      state.run = {
        planVersion: 2,
        shortExchange,
        course: selected,
        queue,
        total: queue.length,
        done: 0,
        mistakes: 0,
        rx: 0,
        tx: 0,
        channel: state.channel,
        speed: state.speed,
      };
      save();
    } else if (exam()) {
      state.channel = state.run.channel;
      state.speed = state.run.speed;
    }
    goto('task');
    assisted = Boolean(state.run.assisted);
    const pending = state.run.pending;
    if (pending) showFeedback(pending.correct, pending.explanation, true);
  }
  function keyMethod() {
    if (page === 'task' && !exam() && state.run?.planVersion === 2)
      return state.accessMethod !== 'auto'
        ? state.accessMethod
        : current()?.method || state.practiceKeys;
    return page !== 'lab' && exam() ? 'key' : state.practiceKeys;
  }
  function conductor() {
    return (
      '<div class="ms-method" role="group" aria-label="דרך השידור">' +
      ['key', 'symbols']
        .map((m, i) =>
          button(
            'method',
            i ? 'כפתורי קצר וארוך' : 'מפתח לחיצה',
            keyMethod() === m ? 'ms-active' : '',
            'data-method="' + m + '" aria-pressed="' + (keyMethod() === m) + '"',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  const mayHint = () =>
    page === 'task' && !exam() && !feedback && !assisted && ['mix', 'rx', 'tx'].includes(current()?.kind);
  const hintButton = () => (mayHint() ? button('tool', 'רמז', 'ms-quiet', 'data-tool="hint"') : '');
  function composer() {
    const timed = keyMethod() === 'key',
      word = page === 'lab' || current().target.includes(' ');
    const one = page === 'task' && current().target.length === 1;
    const guided = page === 'task' && state.run?.planVersion === 2 && !exam();
    const selector = page === 'lab' || exam() || guided ? '' : conductor();
    const keys = timed
      ? '<button class="ms-key" data-m="key" type="button" aria-label="מפתח איתות. לחיצה קצרה לנקודה, לחיצה ארוכה לקו"><i aria-hidden="true"></i>לחצי לשידור <kbd aria-hidden="true">רווח</kbd></button>'
      : '<div class="ms-symbols">' +
        button('dot', signs('.') + 'קצר', 'ms-symbol') +
        button('dash', signs('-') + 'ארוך', 'ms-symbol') +
        (one ? '' : button('letter-gap', 'סוף אות', 'ms-gap-key')) +
        (word ? button('word-gap', 'סוף מילה', 'ms-gap-key') : '') +
        '</div>';
    const note = timed
      ? 'לחיצה קצרה = נקודה. לחיצה ארוכה = קו.'
      : one
        ? ''
        : 'סיימת אות? לחצי ״סוף אות״.' + (word ? ' סיימת מילה? ״סוף מילה״.' : '');
    return (
      '<div class="ms-composer">' +
      selector +
      '<div class="ms-line"><div class="ms-tape"><span class="ms-draft"></span></div>' +
      button('erase', timed ? 'מחיקת הכול' : 'מחיקת סימן', 'ms-quiet') +
      '</div>' +
      keys +
      (note ? '<p class="ms-note">' + note + '</p>' : '') +
      '<div class="ms-actions">' +
      button('submit', page === 'lab' ? 'פענוח השידור' : 'בדיקת השידור', 'ms-primary') +
      hintButton() +
      '</div></div>'
    );
  }
  function pulseWords(pattern) {
    return [...pattern.replace(/\s*\/\s*/g, '/')]
      .map((s) => (s === '.' ? 'קצר' : s === '-' ? 'ארוך' : s === '/' ? 'הפסקת מילה' : 'הפסקת אות'))
      .join(' · ');
  }
  // Letters follow the Hebrew line; the signs inside each letter run left to right. The widths let the
  // page draw every message as large as its own longest word allows.
  function tileRow(words, label, { cls = '', ordered = false } = {}) {
    const beats = (pattern) =>
      [...pattern].reduce((sum, sign) => sum + (sign === '.' ? 1 : 3), 0) + (pattern.length - 1) * 0.55;
    const width = (tiles) => tiles.reduce((sum, t) => sum + beats(t.pattern), 0),
      longest = Math.max(...words.map(width)).toFixed(1),
      count = Math.max(...words.map((tiles) => tiles.length)),
      solo = words.flat().length === 1;
    if (solo) cls += ' ms-solo';
    // Numbers under the signs where their order is the point. One sign has no order to show.
    if ((solo || ordered) && words.flat().some((t) => t.pattern.length > 1)) cls += ' ms-ordered';
    return (
      '<div class="ms-motif' + cls + '" role="img" aria-label="' + html(label) + '" style="--beats:' + longest +
      ';--tiles:' + count + ';--all-beats:' + words.reduce((sum, tiles) => sum + width(tiles), 0).toFixed(1) +
      ';--all-tiles:' + words.flat().length + '">' +
      words
        .map((tiles) =>
          '<div class="ms-motif-word">' +
          tiles
            .map((t) =>
              '<div class="ms-motif-letter">' + (t.letter ? '<b>' + t.letter + '</b>' : '') +
              '<span dir="ltr">' + signs(t.pattern, t.from ?? null, t.missed) + (t.after || '') + '</span></div>')
            .join('') +
          '</div>')
        .join('<b class="ms-word-stop" aria-hidden="true">⋮</b>') +
      '</div>'
    );
  }
  const tilesOf = (word, named = true) =>
    [...word].map((letter) => ({ letter: named ? letter : '', pattern: MORSE[normalize(letter)] || '' }));
  function motif(target) {
    let from = 0;
    const words = target.trim().split(/\s+/).map((word) =>
      tilesOf(word).map((t) => {
        from += t.pattern.length;
        return { ...t, from: from - t.pattern.length };
      }));
    return tileRow(words, target + ': ' + pulseWords(wire(target)));
  }
  const receivedSigns = (target) =>
    tileRow(target.split(' ').map((word) => tilesOf(word, false)), pulseWords(wire(target)), { cls: ' ms-unread', ordered: true });
  // Only the letter where her answer and the message part, so its signs can be read large.
  function comparison(sent, target, yours, theirs) {
    const found = firstDifference(target, sent);
    if (!found?.groups) return '';
    const groups = sent.split(/\s*\/\s*|\s+/).slice(found.at, found.at + found.groups),
      wanted = target.replace(/\s/g, '').slice(found.at, found.at + found.letters);
    const short = found.letters === 1 && found.sign < 0 && found.groups === 1;
    const tiles = groups.map((pattern) => ({
      letter: reverse[pattern] || '?',
      pattern,
      missed: found.sign,
      after: short ? '<i class="ms-sign ms-dit ms-void"></i>' : '',
    }));
    return (
      '<div class="ms-compare"><span>' + yours + '</span>' +
      tileRow([tiles], yours + ': ' + pulseWords(groups.join(' ')), { cls: ' ms-sent', ordered: true }) +
      (theirs
        ? '<span>' + theirs + '</span>' +
          tileRow([tilesOf(wanted)], theirs + ': ' + pulseWords(wire(wanted)), { ordered: true })
        : '') +
      '</div>'
    );
  }
  function stepTag(q) {
    if (q.remedial) return 'תרגול נוסף';
    const exchange = courses[selected]?.exchanges[q.scene];
    if (exchange) return exchange.label;
    if (exam()) return 'מבחן קשר עצמאי';
    return {
      model: q.target.length > 1 ? 'מכירות את ההפסקות' : 'אות חדשה',
      echo: 'לפי הדוגמה',
      mix: 'מהזיכרון',
      choice: 'קליטה',
      rx: 'קליטה',
      tx: 'מהזיכרון',
    }[q.kind];
  }
  function teaching(q) {
    const tag = stepTag(q),
      spacing = q.focus === 'spacing' || q.target.length > 1;
    if (q.kind === 'model') {
      const description = spacing
        ? 'פעימה בין סימנים · שלוש בין אותיות · שבע בין מילים.'
        : q.target + ' היא ' + inOrder(MORSE[q.target]) + '.';
      return stage(
        spacing ? 'לשמוע את ההפסקות' : 'מכירות את ' + q.target,
        tag,
        motif(q.target) +
          '<p>' +
          description +
          '</p>' +
          notice() +
          '<div class="ms-actions">' +
          button('play', playLabel(played), played ? 'ms-sound' : 'ms-primary') +
          button('model-next', 'לתורי ←', 'ms-primary', played ? '' : 'hidden disabled') +
          '</div>',
        { work: 'receive' },
      );
    }
    if (q.kind === 'choice') {
      return stage(
        'איזו אות הגיעה?',
        tag,
        notice() +
          '<div class="ms-pair" ' +
          (played ? '' : 'hidden') +
          '>' +
          [...visiblePair(q)]
            .map((l) =>
              button('pick', l, 'ms-pick', 'data-letter="' + l + '" ' + (played ? '' : 'disabled')),
            )
            .join('') +
          '</div><div class="ms-actions">' +
          button('play', playLabel(played), played ? 'ms-sound' : 'ms-primary') +
          '</div>',
        { work: 'receive' },
      );
    }
    if (q.kind === 'echo') {
      return stage(
        spacing ? 'שידור עם הפסקות' : 'חיקוי האות ' + q.target,
        tag,
        motif(q.target) + composer() + notice(),
        { work: 'send', demo: button('replay-model', '▷ הדגמה', 'ms-demo') },
      );
    }
    return stage('שדרי ' + q.target, tag, composer() + notice(), { work: 'send' });
  }
  function evidenceFor(letter) {
    return (state.evidence[letter] ||= {
      models: 0,
      copies: 0,
      mixed: 0,
      choices: 0,
      errors: 0,
      receive: { attempts: 0, clean: 0 },
      send: { attempts: 0, clean: 0 },
    });
  }
  function advanceModel() {
    if (page !== 'task' || current()?.kind !== 'model' || !played) return;
    const q = state.run.queue.shift();
    if (q.target.length === 1) evidenceFor(q.target).models++;
    if (!q.remedial) state.run.done++;
    save();
    goto('task');
  }
  function question() {
    if (feedback) return review();
    if (['model', 'echo', 'mix', 'choice'].includes(current().kind)) return teaching(current());
    const q = current();
    if (q.kind === 'tx')
      return stage('שדרי ״' + q.target + '״', stepTag(q), composer() + notice(), { work: 'send' });
    return stage(
      'מה שידרה התחנה?',
      stepTag(q),
      notice() +
        '<form class="ms-answer-form" ' +
        (played ? '' : 'hidden') +
        '><label for="ms-answer">כתבי מה הגיע</label><div><input id="ms-answer" lang="he" dir="rtl" autocomplete="off" spellcheck="false" maxlength="40" value="' +
        html(rxDraft) +
        '"><button type="submit" class="ms-btn ms-primary">בדיקה</button></div></form><div class="ms-actions">' +
        button('play', playLabel(played), played ? 'ms-sound' : 'ms-primary') +
        hintButton() +
        '</div>',
      { work: 'receive' },
    );
  }
  function review() {
    const q = current(),
      earned = feedback.correct && !assisted,
      right = feedback.correct;
    const delivery = q.kind === 'tx' && courses[selected]?.exchanges[q.scene]?.outcome;
    const why = html(state.run.pending?.explanation || '');
    // Only the page she answered on still knows the exact signal; after a reload the words carry it.
    const [yours, theirs] =
      q.kind === 'choice' ? ['בחרת', 'שודר'] : q.kind === 'rx' ? ['כתבת', 'שודר'] : ['שלחת', 'המסר'];
    const compared =
      (!right && feedback.sent && comparison(feedback.sent, q.target, yours, exam() ? '' : theirs)) ||
      (right || !exam() ? motif(q.target) : '');
    return (
      '<div class="ms-feedback" data-result="' +
      (right ? 'received' : 'retry') +
      '">' +
      stage(
        earned
          ? q.kind === 'echo'
            ? 'החיקוי הצליח!'
            : 'המסר נקלט!'
          : right
            ? 'המסר פוענח בעזרת רמז'
            : 'כדאי לכוון שוב',
        '',
        '<p class="ms-why" id="ms-why">' +
          (right ? '<span class="ms-ok-mark" aria-hidden="true">✓</span>' : '') +
          (earned && delivery ? delivery : why) +
          '</p>' +
          compared +
          '<div class="ms-actions">' +
          button(
            'next',
            state.run.queue.length === 1 && (earned || exam())
              ? 'לתוצאות ←'
              : !earned && !exam()
                ? q.kind === 'echo' || q.remedial
                  ? 'לנסות שוב ←'
                  : right
                    ? 'המשך ←'
                    : 'לתרגל את זה ←'
                : 'המשך ←',
            'ms-primary',
            'aria-describedby="ms-why"',
          ) +
          '</div>',
        { mark: right ? 'received' : 'retry' },
      ) +
      '</div>'
    );
  }
  function finished() {
    const words =
      selected === 6
        ? 'פענחת ' +
          result.rx +
          ' מתוך 2 מברקים ושידרת ' +
          result.tx +
          ' מתוך 2. ערוץ הקליטה היה ' +
          channels[result.channel] +
          '.'
        : result.shortExchange
          ? 'פענחת את הקריאה מהתחנה ושידרת לה תשובה.'
          : 'פענחת ושידרת את אותיות התחנה ואת מילות התרגול באופן עצמאי.';
    const next =
      selected < 6
        ? button(
            'next-course',
            selected === 5 ? 'למבחן הקשר ←' : 'לתחנה הבאה ←',
            'ms-primary',
            selected === 5 && state.completed.length < 6 ? 'disabled' : '',
          )
        : !result.pass
          ? button('redo', 'למבחן חדש ←', 'ms-primary')
          : '';
    return stage(
      result.pass ? (selected === 6 ? 'הקשר הושלם!' : 'התחנה קלטה אותך!') : 'הקשר כמעט הושלם',
      stationName(selected),
      '<p>' +
        words +
        '</p>' +
        (selected < 6 ? motif(courses[selected].letters) : '') +
        '<div class="ms-actions">' +
        next +
        button('stations', 'למפת התחנות', 'ms-secondary') +
        (result.pass ? '<middot-invitation data-mid-slot="skills" data-mid-context="after-round" data-mid-return="#morse"></middot-invitation>' : '') +
        '</div>',
      { host: true },
    );
  }
  function lab() {
    const rx = labMode === 'receive';
    // One choice of three: hear a telegram, or send one with either kind of key.
    const switcher =
      '<div class="ms-switch" role="group" aria-label="מה עושים במעבדה">' +
      [['receive', '', 'לשמוע מברק'], ['send', 'key', 'לשדר במפתח'], ['send', 'symbols', 'לשדר בכפתורים']]
        .map(([mode, method, label]) => {
          const chosen = mode === labMode && (rx || method === keyMethod());
          return button(
            'lab-mode',
            label,
            chosen ? 'ms-active' : '',
            'data-mode="' + mode + '" data-method="' + method + '" aria-pressed="' + chosen + '"',
          );
        })
        .join('') +
      '</div>';
    const active = rx
      ? '<form class="ms-lab-form ms-answer-form"><label for="ms-lab-text">כתבי מברק בעברית, עד 24 תווים</label><div><input id="ms-lab-text" dir="rtl" lang="he" value="' +
        html(labText) +
        '" autocomplete="off" maxlength="24"><button type="submit" class="ms-btn ms-primary">▷ השמעה</button></div></form>'
      : composer();
    return stage(
      rx ? 'איך נשמע המברק שלך?' : 'מה יקרא הממסר?',
      'קו פתוח',
      switcher + active + '<div class="ms-lab-output" aria-live="polite"></div>' + notice(),
      { work: rx ? 'receive' : 'send' },
    );
  }
  // A short telegram is shown here with all its signs. A long one, or a low window, opens the strip.
  const labTranscript = () =>
    (labSent.replace(/ /g, '').length <= 9 ? motif(labSent) : '') +
    button('tool', 'פס השידור ←', 'ms-quiet ms-strip-link', 'data-tool="tape"');
  function labPlayback() {
    const input = $('#ms-lab-text');
    labText = input.value;
    const cleaned = labText
      .normalize('NFD')
      .replace(/[\u0591-\u05bd\u05bf-\u05c7]/g, '')
      .trim()
      .replace(/\s+/g, ' ');
    if (!cleaned || !/^[א-ת ]+$/.test(cleaned)) {
      hardStop();
      labSent = '';
      $('.ms-lab-output').textContent = '';
      status('אפשר לשדר כאן אותיות עבריות ורווחים.');
      return;
    }
    labSent = cleaned;
    transcriptIndex = 0;
    $('.ms-lab-output').innerHTML = labTranscript();
    play(cleaned);
  }
  function labDecode() {
    if (!entry.trim() || downAt !== null) {
      status('קודם שדרי מילה, ואז אפשר לפענח.');
      return;
    }
    const decoded = displayWords(decode(entry));
    labRead = decoded;
    $('.ms-lab-output').innerHTML =
      '<span>הממסר קלט</span><strong>' +
      html(decoded) +
      '</strong>' +
      (decoded.includes('□') ? '<small>□ הוא רצף שלא שייך לאף אות.</small>' : '');
    status(keyMethod() === 'key' ? rhythmError() : '');
  }
  function publishVoice(auto = true) {
    const task = current();
    const choices = played && task?.kind === 'choice' ? visiblePair(task) : null;
    const line = morseCourseVoice({ page, tool, kind: task?.kind, checking: selected === 6, choices,
      feedback, signal: playing || downAt !== null || (!tool && page === 'task' && !feedback && ((played && !choices) || !!entry)) });
    api.setNarration?.(auto ? line : { ...line, auto: false });
  }
  function render() {
    publishVoice();
    const actions =
      page === 'foundation'
        ? []
        : [
            ...(!tool && !feedback && !(page === 'task' && exam())
              ? [{ label: 'עזרה במורס', run: () => $('[data-tool="menu"]')?.click() }]
              : []),
            ...(page !== 'lobby' || tool ? [{ label: 'חזרה לתחנה', run: () => goto('lobby') }] : []),
          ];
    api.setHeaderActions?.(actions);
    if (page === 'foundation') {
      root.innerHTML = '<div class="ms-loading" role="status">טוענת את שיעור היסודות…</div>';
      return;
    }
    const views = { lobby, stations, atlas, intro: lessonIntro, task: question, lab, result: finished };
    root.innerHTML =
      '<div class="ms-app" dir="rtl" data-view="' +
      (tool || page) +
      '">' +
      toolbar() +
      '<div class="ms-frame">' +
      (tool ? utility() : views[page]()) +
      '</div></div>';
    if (!tool && page === 'lab' && labMode === 'receive' && labSent)
      $('.ms-lab-output').innerHTML = labTranscript();
    if (!tool && page === 'lab' && labMode === 'send' && labRead)
      $('.ms-lab-output').innerHTML = '<span>הממסר קלט</span><strong>' + html(labRead) + '</strong>';
    refreshCrew();
    refreshDraft();
  }
  function refreshCrew() {
    const crew = $('[data-ms-crew]');
    if (crew)
      api.showCrew?.(
        crew,
        page === 'result' ? 'complete' : 'welcome',
        'morse-' + page + '-' + selected + '-' + transition,
      );
  }
  // What the station has heard so far: a box for every letter, an open box after a letter ends.
  function tapeView(sent) {
    const words = sent.split('/');
    return words
      .map((word, w) => {
        const groups = word.trim().split(/\s+/).filter(Boolean)
          .map((pattern) => '<span class="ms-group" dir="ltr">' + signs(pattern) + '</span>');
        if (w === words.length - 1 && /\s$/.test(word)) groups.push('<span class="ms-group"></span>');
        return groups.join('');
      })
      .join('<b class="ms-word-stop" aria-hidden="true">⋮</b>');
  }
  function refreshDraft() {
    const out = $('.ms-draft');
    if (!out) return;
    const shown = entry + liveSign;
    out.innerHTML = shown.trim() ? tapeView(shown) : 'השידור שלך';
    out.classList.toggle('ms-empty', !shown.trim());
    out.parentElement.setAttribute('aria-label', 'האותות ששידרת' + (entry.trim() ? ': ' + pulseWords(entry.trim()) : ''));
    out.closest('.ms-composer').toggleAttribute('data-sent', !!entry.trim());
    for (const action of ['submit', 'erase']) {
      const control = $('[data-m="' + action + '"]');
      if (control) control.hidden = !entry.trim();
    }
    if (page === 'task' && current()?.kind === 'echo') {
      const expected = wire(current().target).replace(/[^.-]/g, ''),
        actual = entry.replace(/[^.-]/g, '');
      const wrong = [...actual].findIndex((mark, i) => mark !== expected[i]);
      root.querySelectorAll('[data-show-index]').forEach((mark, i) => {
        mark.classList.toggle('ms-entered', i < actual.length && (wrong < 0 || i < wrong));
        mark.classList.toggle('ms-missed', i === wrong);
      });
    }
  }
  function uiKey() {
    return (
      !tool &&
      ((page === 'lab' && labMode === 'send') ||
        (page === 'task' && ['tx', 'echo', 'mix'].includes(current()?.kind) && !feedback))
    );
  }
  function startPress(source) {
    if (!uiKey() || keyMethod() !== 'key' || downAt !== null) return;
    hardStop();
    silenceGuide();
    if (pulses.length >= 140) {
      status('השידור מלא. אפשר לבדוק או למחוק ולהתחיל מחדש.');
      return;
    }
    const now = performance.now();
    if (previousUp !== null) {
      const gap = (now - previousUp) / unit();
      if (page !== 'task' || current().target.length > 1)
        entry += gap >= 5 ? ' / ' : gap >= 2 ? ' ' : '';
      pulses.push({ gap });
    }
    downAt = now;
    heldBy = source;
    const ctx = audioContext();
    if (ctx) voice = tone(ctx, ctx.currentTime, null);
    lamp(true);
    $('.ms-key')?.classList.add('ms-held');
    // Practice shows the dot turning into a dash. The final check is by feel alone.
    if (page === 'task' && exam()) return;
    liveSign = '.';
    refreshDraft();
    liveTimer = setTimeout(() => {
      liveSign = '-';
      refreshDraft();
    }, unit() * 2);
  }
  function endPress(source) {
    if (downAt === null || heldBy !== source) return;
    const now = performance.now(),
      len = (now - downAt) / unit();
    previousUp = now;
    downAt = null;
    heldBy = '';
    liveSign = '';
    clearTimeout(liveTimer);
    releaseTone();
    $('.ms-key')?.classList.remove('ms-held');
    entry += len < 2 ? '.' : '-';
    pulses.push({ len });
    refreshDraft();
  }
  function symbol(value) {
    if (!uiKey() || keyMethod() !== 'symbols' || entry.length >= 130) return;
    silenceGuide();
    if (
      page === 'task' &&
      ((value === ' ' && current().target.length === 1) ||
        (value === ' / ' && !current().target.includes(' ')))
    )
      return;
    if (value === ' ' || value === ' / ') {
      if (!entry.trim() || entry.trim().endsWith('/')) return;
      entry = entry.trimEnd() + value;
    } else entry += value;
    refreshDraft();
  }
  function rhythmError() {
    for (const p of pulses) {
      if (
        page === 'task' &&
        exam() &&
        p.len != null &&
        (p.len < 0.4 || (p.len > 1.7 && p.len < 2.15) || p.len > 4.5)
      )
        return 'כדאי לכוון את משך הלחיצות לפעימה אחת לנקודה ולשלוש פעימות לקו.';
      if (
        page === 'task' &&
        exam() &&
        p.gap != null &&
        (p.gap < 0.35 || (p.gap > 1.7 && p.gap < 2.2) || (p.gap > 4.5 && p.gap < 5.5))
      )
        return 'כדאי לדייק בהפסקות. פעימה אחת בתוך אות, שלוש בין אותיות ושבע בין מילים.';
      if (p.len != null && (p.len < 0.25 || p.len > 4.8))
        return p.len < 0.25
          ? 'הנקודה קצרה מדי. כדאי לתת לה פעימה אחת שלמה.'
          : 'הקו ארוך מדי. כדאי לשחרר אחרי שלוש פעימות.';
      if (p.gap != null && p.gap < 0.2) return 'כדאי להפריד בין סימנים בהפסקה של פעימה.';
      if (
        p.gap != null &&
        page === 'task' &&
        current().target.length === 1 &&
        current().kind !== 'echo' &&
        p.gap >= 2
      )
        return 'הסימנים נכונים, אבל באמצע האות הייתה הפסקה שנשמעה כמו סוף אות. השאירי רק פעימה אחת בין הסימנים.';
      if (p.gap != null && p.gap > 11) return 'ההפסקה ארוכה מדי. בין מילים נדרשת הפסקה של שבע פעימות.';
    }
    return '';
  }
  function showFeedback(correct, explanation, restoring = false, sent = '') {
    hardStop();
    cancelPress();
    feedback = { correct, assisted, sent };
    if (!restoring) {
      state.run.pending = {
        correct,
        explanation,
        mode: current().kind === 'rx' ? signalChannel() : keyMethod(),
      };
      save();
    }
    render();
    $('.ms-feedback [data-m="next"]')?.focus({ preventScroll: true });
    status('');
  }
  function submit(picked = '') {
    if (page !== 'task' || feedback || downAt !== null) return;
    const q = current(),
      rx = q.kind === 'rx' || q.kind === 'choice';
    if (rx && !played) {
      status(
        playing ? 'השידור עדיין באוויר. חכי עד הסוף.' : 'קודם קבלי את השידור, עד הסוף.',
      );
      return;
    }
    if (q.kind === 'model' || (q.kind === 'choice' && !picked)) return;
    const answer = rx ? normalize(picked || $('#ms-answer').value) : entry.trim();
    if (!answer) {
      status(rx ? 'קודם כתבי מה הגיע.' : 'קודם שדרי, ואז אפשר לבדוק.');
      return;
    }
    const matches = rx ? normalize(q.target) === answer : wire(q.target) === answer;
    const timing = !rx && keyMethod() === 'key' ? rhythmError() : '';
    const ok = matches && !timing;
    if (ok) {
      showFeedback(true, assisted
        ? 'המשימה תחזור בהמשך כדי לנסות שוב מהזיכרון.'
        : rx ? 'פענחת את השידור במדויק.' : 'התחנה קיבלה את השידור שלך.');
      return;
    }
    if (rx) {
      // One letter is short enough to say in full: which signs she chose and which arrived.
      const named = (text) =>
        displayWords(text) + (!exam() && q.target.length === 1 && MORSE[text] ? ': ' + inOrder(MORSE[text]) : '');
      const letters = answer.replace(/[^א-ת ]/g, '').trim();
      showFeedback(
        false,
        (picked ? 'בחרת ' : 'כתבת ') + named(answer) + '. התחנה שידרה ' + named(q.target) + '.',
        false,
        exam() || !letters ? '' : wire(letters),
      );
      return;
    }
    const read = displayWords(decode(answer)),
      strange = read.includes('□');
    const heard = !read.replace(/[□ ]/g, '')
      ? 'הרצף ששלחת לא שייך לאף אות. '
      : strange
        ? 'חלק מהרצף ששלחת לא שייך לאף אות. '
        : 'התחנה קלטה ' + read + '. ';
    showFeedback(false, heard + (matches ? timing : firstDifference(q.target, answer).text), false, answer);
  }
  function next() {
    if (!feedback) return;
    const run = state.run,
      q = run.queue.shift(),
      earned = feedback.correct && !feedback.assisted;
    const responseMode = run.pending?.mode;
    delete run.pending;
    delete run.assisted;
    if (run.planVersion === 2 && !exam()) {
      const rec = q.target.length === 1 ? evidenceFor(q.target) : null;
      if (rec && !q.remedial) {
        if (!earned) rec.errors++;
        if (q.kind === 'rx' || q.kind === 'tx') {
          const dir = rec[q.kind === 'rx' ? 'receive' : 'send'];
          dir.attempts++;
          if (earned) {
            dir.clean++;
            if (responseMode) dir[responseMode] = (dir[responseMode] || 0) + 1;
          }
        } else if (earned) rec[{ mix: 'mixed', echo: 'copies', choice: 'choices' }[q.kind]]++;
      }
      if (earned) {
        if (!q.remedial) run.done++;
        if (q.kind === 'tx' && Number.isInteger(q.scene) && courses[run.course].exchanges[q.scene]) {
          const deliveryId = run.course + '-' + q.scene;
          if (!state.deliveries.includes(deliveryId)) state.deliveries.push(deliveryId);
        }
        if (q.kind === 'rx' || q.kind === 'tx') run[q.kind]++;
      } else {
        run.mistakes++;
        if (q.remedial && q.kind === 'mix') {
          run.queue.unshift(
            { kind: 'model', target: q.target, remedial: true },
            { kind: 'echo', target: q.target, remedial: true, method: 'symbols' },
          );
        } else if (q.remedial || q.kind === 'echo') run.queue.unshift(q);
        else {
          const peer = q.peer || [...courses[run.course].letters].find((l) => l !== q.target);
          run.queue.unshift(
            { kind: 'model', target: q.target, remedial: true },
            { kind: 'echo', target: q.target, method: 'symbols', remedial: true },
            { kind: 'mix', target: peer, method: 'symbols', remedial: true },
            q,
          );
        }
      }
    } else {
      if (earned) run[q.kind]++;
      else run.mistakes++;
      if (earned || exam()) run.done++;
      else run.queue.push(q);
    }
    if (!run.queue.length) {
      const pass = run.course !== 6 || (run.rx === 2 && run.tx === 2);
      result = { pass, rx: run.rx, tx: run.tx, channel: run.channel, shortExchange: run.shortExchange };
      if (pass && run.course === 6) {
        state.certified = true;
        state.credential = channels[run.channel] + ' · ' + run.speed + ' מילים בדקה';
      } else if (pass && !state.completed.includes(run.course)) state.completed.push(run.course);
      state.run = null;
      save();
      goto('result');
    } else {
      save();
      goto('task');
    }
  }
  function route(e) {
    const btn = e.target.closest('[data-m]');
    if (!btn || !root.contains(btn) || btn.disabled) return;
    const a = btn.dataset.m;
    if (a === 'foundation') {
      openFoundation(page === 'lobby' ? 'guided' : 'return');
      return;
    }
    if (a === 'model-next') {
      advanceModel();
      return;
    }
    if (a === 'replay-model') {
      play(current().target);
      return;
    }
    if (a === 'pick') {
      submit(btn.dataset.letter);
      return;
    }
    if (a === 'legacy') {
      if (!hasClassic() && state.legacyRun) {
        state.pausedCourse = state.run;
        state.run = state.legacyRun;
        state.legacyRun = null;
        save();
      }
      if (hasClassic()) {
        selected = state.run.course;
        begin();
      }
      return;
    }
    if (a === 'tool') {
      if ($('#ms-answer')) rxDraft = $('#ms-answer').value;
      if ($('#ms-lab-text')) labText = $('#ms-lab-text').value;
      hardStop();
      cancelPress();
      tool = btn.dataset.tool;
      if (tool === 'hint') {
        assisted = true;
        state.run.assisted = true;
        save();
      }
      render();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'close-tool') {
      hardStop();
      tool = '';
      render();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'atlas-step' || a === 'tape-step') {
      const delta = Number(btn.dataset.step);
      if (a === 'atlas-step') atlasIndex += delta;
      else transcriptIndex += delta;
      hardStop();
      render();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'stations' || a === 'atlas') goto(a);
    if (a === 'lobby') goto('lobby');
    if (a === 'lab') goto('lab');
    if (a === 'lab-mode') {
      if ($('#ms-lab-text')) labText = $('#ms-lab-text').value;
      labMode = btn.dataset.mode;
      if (btn.dataset.method) {
        state.practiceKeys = btn.dataset.method;
        save();
      }
      goto('lab');
    }
    if (a === 'choose' || a === 'launch-main') {
      selected = Number(btn.dataset.course);
      if (!available(selected)) return;
      if (!state.foundation.completed && !state.completed.length && !exam()) {
        openFoundation('guided');
        return;
      }
      if (a === 'launch-main' && hasClassic()) {
        selectGuidedRun();
        return;
      }
      if (a === 'launch-main' && state.run?.course === selected) begin();
      else goto('intro');
    }
    if (a === 'exchange' && !state.run && state.completed.includes(selected)) begin(true);
    if (a === 'start') {
      if (hasClassic() && state.run.course === selected) {
        selectGuidedRun();
        return;
      }
      begin();
    }
    if (a === 'demo') play('א');
    if (a === 'hear') {
      root.querySelectorAll('.ms-letter').forEach((el) => {
        el.toggleAttribute('data-heard', el === btn);
        el.querySelectorAll('.ms-sign').forEach((mark, i) => {
          if (el === btn) mark.dataset.showIndex = i;
          else delete mark.dataset.showIndex;
        });
      });
      play(btn.dataset.letter);
    }
    if (a === 'play') play(current().target, true);
    if (a === 'method' && uiKey() && (page === 'lab' || !exam())) {
      state.practiceKeys = btn.dataset.method;
      hardStop();
      cancelPress();
      entry = '';
      pulses = [];
      save();
      render();
      refreshDraft();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'dot' || a === 'dash' || a === 'letter-gap' || a === 'word-gap')
      symbol({ dot: '.', dash: '-', 'letter-gap': ' ', 'word-gap': ' / ' }[a]);
    if (a === 'erase') erase();
    if (a === 'submit') {
      if (page === 'lab') labDecode();
      else submit();
    }
    if (a === 'next') next();
    if (a === 'next-course') {
      selected++;
      goto('intro');
    }
    if (a === 'redo') begin();
  }
  function erase() {
    if (!uiKey() || !entry) return;
    cancelPress();
    // A timed rhythm starts over. Signs chosen one by one can be corrected one by one.
    entry = keyMethod() === 'key' ? '' : entry.replace(/(?: \/ | |[.-])$/, '');
    pulses = [];
    refreshDraft();
    labRead = '';
    if ($('.ms-lab-output')) $('.ms-lab-output').textContent = '';
    if (!entry) ($('.ms-key') || $('.ms-symbol') || $('.ms-view-title'))?.focus({ preventScroll: true });
    status(entry ? '' : 'השידור נמחק.');
  }
  const controller = new AbortController(),
    options = { signal: controller.signal };
  root.addEventListener('click', route, options);
  root.addEventListener(
    'submit',
    (e) => {
      if (e.target.matches('.ms-answer-form')) {
        e.preventDefault();
        if (page === 'lab') labPlayback();
        else submit();
      }
    },
    options,
  );
  root.addEventListener(
    'change',
    (e) => {
      const prop = e.target.dataset.msSetting;
      if (!prop || (page === 'task' && exam())) return;
      hardStop();
      cancelPress();
      if (prop === 'speed') state.speed = Number(e.target.value);
      if (prop === 'channel') state.channel = e.target.value;
      if (prop === 'accessMethod') state.accessMethod = e.target.value;
      if (page === 'task' || page === 'lab') {
        if ($('#ms-lab-text')) labText = $('#ms-lab-text').value;
        entry = '';
        pulses = [];
        played = false;
        const wasAssisted = assisted;
        render();
        refreshDraft();
        assisted = wasAssisted;
        $('.ms-view-title')?.focus({ preventScroll: true });
      }
      save();
    },
    options,
  );
  root.addEventListener(
    'pointerdown',
    (e) => {
      const key = e.target.closest('.ms-key');
      if (key && e.button === 0 && e.isPrimary) {
        e.preventDefault();
        key.focus({ preventScroll: true });
        key.setPointerCapture(e.pointerId);
        startPress(e.pointerId);
      }
    },
    options,
  );
  root.addEventListener('pointerup', (e) => endPress(e.pointerId), options);
  // A long press is a dash, not a request for the browser's own menu.
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.ms-key')) e.preventDefault();
  }, options);
  root.addEventListener(
    'pointercancel',
    (e) => {
      if (heldBy === e.pointerId) {
        cancelPress();
        entry = '';
        pulses = [];
        refreshDraft();
        status('הלחיצה נקטעה. שדרי מההתחלה.');
      }
    },
    options,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !uiKey() ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        // After a click beside the controls the focus is on the page around them.
        !(root.contains(e.target) || e.target.contains(root)) ||
        document.querySelector('dialog[open]') ||
        e.target.closest('input,select,textarea,summary,a,[contenteditable="true"]')
      )
        return;
      if (
        e.code === 'Space' &&
        keyMethod() === 'key' &&
        (!e.target.closest('button') || e.target.closest('.ms-key'))
      ) {
        e.preventDefault();
        if (!e.repeat) startPress('space');
      }
      const freely = !e.target.closest('button') || e.target.closest('.ms-symbols,.ms-key');
      if (freely && keyMethod() === 'symbols') {
        const value = { Period: '.', Minus: '-', Slash: ' / ', Space: ' ' }[e.code];
        if (value) {
          e.preventDefault();
          if (!e.repeat) symbol(value);
        }
      }
      if (e.code === 'Backspace' && freely && !e.repeat) {
        e.preventDefault();
        erase();
      }
      // The key itself answers to the space bar, so Enter is free to send the finished signal.
      if (e.code === 'Enter' && !e.repeat && (!e.target.closest('button') || e.target.closest('.ms-key'))) {
        e.preventDefault();
        if (page === 'lab') labDecode();
        else submit();
      }
    },
    options,
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (heldBy === 'space' && e.code === 'Space') {
        e.preventDefault();
        endPress('space');
      }
    },
    options,
  );
  function pause() {
    if (downAt !== null || previousUp !== null) {
      cancelPress();
      entry = '';
      pulses = [];
      refreshDraft();
      status('השידור נקטע. שדרי מההתחלה.');
    }
    hardStop();
  }
  window.addEventListener('academy-audio-mute', (event) => {
    if (signalBus) signalBus.gain.setValueAtTime(Number(!event.detail.muted), audio.currentTime);
    lamp(lampOn);
  }, options);
  window.addEventListener('academy-crew-quiet', refreshCrew, options);
  window.addEventListener('blur', pause, options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    options,
  );
  if (!state.foundation.completed && !state.completed.length && !state.certified && !exam())
    openFoundation('guided');
  else render();
  return () => {
    root.classList.remove('ms-host');
    api.setHeaderActions?.([]);
    gone = true;
    introSerial++;
    introCleanup?.();
    introCleanup = null;
    controller.abort();
    hardStop();
    cancelPress();
    if (audio) audio.close().catch(() => {});
  };
}
