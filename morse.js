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
const glyphs = (text) => text.replace(/\./g, '·').replace(/-/g, '━');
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
    generation = 0,
    gone = false;
  let playing = false,
    labText = 'שלום ירח',
    labMode = 'receive';
  let tool = '',
    atlasIndex = 0,
    transcriptIndex = 0,
    rxDraft = '',
    labWire = '',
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
  const code = (value) => '<bdi dir="ltr" class="ms-code">' + glyphs(value) + '</bdi>';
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
    root.querySelectorAll('.ms-led').forEach((el) => el.classList.toggle('ms-on', on && signalChannel() !== 'audio'));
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
    status('השידור החל');
    timer(
      () => {
        playing = false;
        if (marksQuestion) {
          played = true;
          const replay = $('[data-m="play"]');
          if (replay) {
            replay.className = 'ms-btn ms-sound';
            replay.textContent = '▷ שוב';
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
            ? 'עכשיו תורך לחקות את המקצב.'
            : marksQuestion
              ? 'סוף שידור. מה התקבל בתחנה?'
              : 'סוף שידור',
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
    labWire = '';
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
      const { mountMorseIntro } = await import('./morse-intro.js?v=7');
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
  function readout(text = 'ממתין לשידור') {
    return (
      '<div class="ms-screen"><div class="ms-screen-top"><span><i class="ms-led" aria-hidden="true"></i> ' +
      text +
      '</span>' +
      (page === 'lab' ? '<bdi>615 Hz</bdi>' : '') +
      '</div><div aria-hidden="true" class="ms-wave">' +
      [
        2, 2, 2, 5, 11, 23, 10, 3, 2, 2, 8, 15, 30, 15, 6, 2, 2, 2, 4, 10, 24, 11, 4, 2, 2, 6, 17, 38,
        18, 5, 2, 2, 2, 7, 15, 8, 3, 2, 2, 2,
      ]
        .map((h) => '<i style="--h:' + h + 'px"></i>')
        .join('') +
      '</div></div>'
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
            '<strong>' + c + '</strong>' + code(MORSE[c]) + '<small aria-hidden="true">▷</small>',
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
  function artwork(label) {
    return (
      '<div class="ms-art"><div class="ms-orbit" aria-hidden="true"><i></i></div>' +
      '<div class="ms-meter">' +
      readout(label) +
      '</div>' +
      notice() +
      '</div>'
    );
  }
  function stage(title, tag, content, artLabel) {
    return (
      '<div class="ms-stage">' +
      (!tool && ((page === 'intro' && !quietBriefing) || (page === 'result' && result.pass))
        ? '<div class="ms-art ms-meeting"><div class="ms-crew-slot" data-ms-crew></div>' +
          notice() +
          '</div>'
        : artwork(artLabel)) +
      '<section class="ms-sheet">' +
      heading(title, tag) +
      content.replace(notice(), '') +
      '</section></div>'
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
        : '<span class="ms-call"><i class="ms-led"></i>נורת קשר</span>';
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
      '</div><div class="ms-hero-radio">' +
      readout('מקלט התחנה') +
      button('demo', '▷ שידור לדוגמה · האות א', 'ms-demo') +
      '</div>' +
      notice() +
      '</section>' +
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
              (state.completed.includes(i) ? '✓' : two(i + 1)) +
              '</b>',
            'ms-station',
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
    return stage('אטלס האותיות', '22 אותיות בעברית', text + '<middot-invitation data-mid-slot="skills" data-mid-context="explore" data-mid-return="#morse"></middot-invitation>', 'מקלט האטלס');
  }
  function utility() {
    if (tool === 'alphabet') return atlas();
    if (tool === 'menu') {
      const hint =
        page === 'task' && !exam() && !feedback && ['mix', 'rx', 'tx'].includes(current()?.kind)
          ? button('tool', 'רמז למשימה', 'ms-secondary', 'data-tool="hint"')
          : '';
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
        'עזרה',
      );
    }
    if (tool === 'settings')
      return stage(
        'קצב וצליל',
        'הגדרות התחנה',
        settings() +
          (page === 'task' && !exam()
            ? '<label class="ms-access">דרך השידור <select data-ms-setting="accessMethod">' +
              [
                ['auto', 'לפי התרגיל'],
                ['symbols', 'כפתורי קצר וארוך'],
                ['key', 'מפתח מתוזמן'],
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
              '</select></label>'
            : '<p>בערוץ אור בלבד עוקבים אחרי הנורה.</p>') +
          button('close-tool', 'חזרה לפעילות ←', 'ms-primary'),
        'מערכת קשר',
      );
    if (tool === 'guide')
      return stage(
        'איך נשמע הקצב?',
        'מדריך המורס',
        '<div class="ms-rules"><strong>נקודה • פעימה אחת</strong><strong>קו ━ שלוש פעימות</strong></div>' +
          '<p>ההפסקה בין סימנים באותה אות אורכת פעימה, בין אותיות שלוש ובין מילים שבע. ך, ם, ן, ף ו־ץ משודרות כמו אותיות הבסיס.</p>' +
          button('demo', '▷ הדגמת נקודה וקו', 'ms-secondary') +
          (page === 'task' ? '' : button('tool', 'לשמוע אות במורס', 'ms-secondary', 'data-tool="alphabet"')) +
          notice(),
        'דוגמת שידור',
      );
    if (tool === 'hint')
      return stage(
        'רמז למשימה',
        'עזרי התחנה',
        '<p>המסר הוא <strong>' +
          current().target +
          '</strong></p>' +
          code(wire(current().target)) +
          '<p>המשימה תחזור בהמשך לניסיון עצמאי.</p>' +
          button('close-tool', 'חזרה למשימה ←', 'ms-primary'),
        'פענוח',
      );
    const symbols = labWire.split(' '),
      size = 5;
    return stage(
      'פס השידור',
      'קו פתוח',
      code(symbols.slice(transcriptIndex * size, (transcriptIndex + 1) * size).join(' ')) +
        pager(transcriptIndex, Math.ceil(symbols.length / size), 'tape-step'),
      'פס השידור',
    );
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
      'מפגש עם רוני',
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
      '<div class="ms-method" aria-label="דרך שידור">' +
      ['key', 'symbols']
        .map((m, i) =>
          button(
            'method',
            i ? 'בונה סימנים' : 'מפתח מתוזמן',
            keyMethod() === m ? 'ms-active' : '',
            'data-method="' + m + '" aria-pressed="' + (keyMethod() === m) + '"',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function composer() {
    const timed = keyMethod() === 'key',
      word = page === 'lab' || current().target.includes(' ');
    const one = page === 'task' && current().target.length === 1;
    const guided = page === 'task' && state.run?.planVersion === 2 && !exam();
    const selector = page === 'task' && (exam() || guided) ? '' : conductor();
    const keys = timed
      ? '<button class="ms-key" data-m="key" type="button"><i></i>מפתח איתות <kbd>רווח</kbd></button>'
      : '<div class="ms-symbols">' +
        button('dot', '· קצר') +
        button('dash', '━ ארוך') +
        (one ? '' : button('letter-gap', 'סוף אות')) +
        (word ? button('word-gap', 'סוף מילה') : '') +
        '</div>';
    return (
      '<div class="ms-composer">' +
      selector +
      '<p class="ms-note">' +
      (timed
        ? 'רווח קצר = נקודה. רווח ארוך = קו.'
        : one
          ? 'בחרי לפי הסדר.'
          : 'השאירי רווחים בין האותיות והמילים.') +
      '</p>' +
      '<div class="ms-telegraph">' +
      keys +
      '<div class="ms-tape" dir="ltr" aria-label="האותות ששידרת"><bdi class="ms-draft"></bdi></div></div>' +
      '<div class="ms-actions">' +
      button('submit', page === 'lab' ? 'פענוח השידור' : 'בדיקת השידור', 'ms-primary') +
      button('erase', 'מחיקה', 'ms-secondary') +
      '</div></div>'
    );
  }
  function pulseWords(pattern) {
    return [...pattern.replace(/\s*\/\s*/g, '/')]
      .map((s) => (s === '.' ? 'קצר' : s === '-' ? 'ארוך' : s === '/' ? 'הפסקת מילה' : 'הפסקת אות'))
      .join(' · ');
  }
  function motif(target) {
    let at = 0;
    return (
      '<div class="ms-motif" aria-label="' +
      html(pulseWords(wire(target))) +
      '">' +
      target
        .trim()
        .split(/\s+/)
        .map(
          (word) =>
            '<div class="ms-motif-word">' +
            [...word]
              .map(
                (letter) =>
                  '<div class="ms-motif-letter"><b>' +
                  letter +
                  '</b><span dir="ltr">' +
                  [...MORSE[normalize(letter)]]
                    .map(
                      (sign) =>
                        '<i aria-hidden="true" data-show-index="' +
                        at++ +
                        '" class="' +
                        (sign === '.' ? 'ms-dit' : 'ms-dah') +
                        '"></i>',
                    )
                    .join('') +
                  '</span></div>',
              )
              .join('') +
            '</div>',
        )
        .join('<b class="ms-word-stop" aria-hidden="true">⋮</b>') +
      '</div>'
    );
  }
  function stepCaption(q) {
    return (
      (q.remedial ? 'חיזוק ממוקד · ' : '') +
      stationName(selected) +
      ' · ' +
      Math.min(state.run.done + 1, state.run.total) +
      ' מתוך ' +
      state.run.total
    );
  }
  function teaching(q) {
    const tag = stepCaption(q),
      spacing = q.focus === 'spacing' || q.target.length > 1;
    if (q.kind === 'model') {
      const description = spacing
        ? 'פעימה בין סימנים · שלוש בין אותיות · שבע בין מילים.'
        : pulseWords(MORSE[q.target]);
      return stage(
        spacing ? 'לשמוע את ההפסקות' : 'מכירות את ' + q.target,
        tag,
        motif(q.target) +
          '<p>' +
          description +
          '</p><div class="ms-actions">' +
          button('play', played ? '▷ שוב' : '▷ הדגמה', played ? 'ms-sound' : 'ms-primary') +
          button('model-next', 'לתורי ←', 'ms-primary', played ? '' : 'hidden disabled') +
          '</div>' +
          notice(),
        'הדגמת מקצב',
      );
    }
    if (q.kind === 'choice') {
      return stage(
        'איזו אות שמעת?',
        tag,
        button('play', played ? '▷ שוב' : '▷ הפעלי אות', played ? 'ms-sound' : 'ms-primary') +
          '<div class="ms-pair" ' +
          (played ? '' : 'hidden') +
          '>' +
          [...visiblePair(q)]
            .map((l) =>
              button('pick', l, 'ms-pick', 'data-letter="' + l + '" ' + (played ? '' : 'disabled')),
            )
            .join('') +
          '</div>' +
          notice(),
        'זיהוי בין שתי אותיות',
      );
    }
    if (q.kind === 'echo') {
      const explanation = q.method === 'key' ? 'חקי את הקצב.' : 'בני את הרצף.';
      return stage(
        spacing ? 'שידור עם הפסקות' : 'חיקוי האות ' + q.target,
        tag,
        motif(q.target) +
          '<div class="ms-echo-prompt"><span>' +
          explanation +
          '</span>' +
          button('replay-model', '▷ הדגמה', 'ms-mini') +
          '</div>' +
          composer() +
          notice(),
        'תרגול מודרך',
      );
    }
    return stage('שדרי ' + q.target, tag, composer() + notice(), 'בנייה מהזיכרון');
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
    const q = current(),
      rx = q.kind === 'rx',
      seq = Math.min(state.run.done + 1, state.run.total);
    const prompt = rx ? 'מה שידרה התחנה?' : 'לשדר ' + q.target;
    const exchange = courses[selected]?.exchanges[q.scene];
    const title = exchange?.label || (rx ? 'קליטת שידור' : 'שידור לתחנה');
    const content =
      '<div class="ms-task-caption">' +
      title +
      ' · ' +
      seq +
      ' מתוך ' +
      state.run.total +
      '</div>' +
      (rx
        ? button('play', played ? '▷ שוב' : '▷ הפעלי אות', played ? 'ms-sound' : 'ms-primary') +
          '<form class="ms-answer-form" ' +
          (played ? '' : 'hidden') +
          '><label for="ms-answer">מה שמעת?</label><div><input id="ms-answer" lang="he" autocomplete="off" spellcheck="false" maxlength="40" value="' +
          html(rxDraft) +
          '"><button type="submit" class="ms-btn ms-primary">בדיקה</button></div></form>'
        : composer()) +
      notice();
    return stage(
      prompt,
      exam() ? 'מבחן קשר עצמאי' : stationName(selected),
      content,
      rx ? 'ערוץ קליטה' : 'ערוץ שידור',
    );
  }
  function review() {
    const earned = feedback.correct && !assisted,
      q = current();
    const delivery = q.kind === 'tx' && courses[selected]?.exchanges[q.scene]?.outcome;
    return (
      '<div class="ms-feedback">' +
      stage(
        earned
          ? q.kind === 'echo'
            ? 'החיקוי הצליח!'
            : 'המסר נקלט!'
          : feedback.correct
            ? 'המסר פוענח בעזרת רמז'
            : 'כדאי לכוון שוב',
        stationName(selected),
        (earned
          ? (delivery ? '<p>' + delivery + '</p>' : '<span class="ms-ok-mark" aria-hidden="true">✓</span>')
          : '<p>' + html(state.run.pending?.explanation || '') + '</p>') +
          (!feedback.correct && !exam() ? '<p>' + q.target + ' ' + code(wire(q.target)) + '</p>' : '') +
          button(
            'next',
            state.run.queue.length === 1 && (earned || exam())
              ? 'לתוצאות ←'
              : !earned && !exam()
                ? q.kind === 'echo' || q.remedial
                  ? 'לנסות שוב ←'
                  : 'לחיזוק ממוקד ←'
                : 'המשך ←',
            'ms-primary',
          ),
        earned ? 'אישור קליטה' : 'משוב מהתחנה',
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
        '</p><div class="ms-actions">' +
        next +
        button('stations', 'למפת התחנות', 'ms-secondary') +
        (result.pass ? '<middot-invitation data-mid-slot="skills" data-mid-context="after-round" data-mid-return="#morse"></middot-invitation>' : '') +
        '</div>',
      'סיכום קשר',
    );
  }
  function lab() {
    const rx = labMode === 'receive',
      other = rx ? 'send' : 'receive';
    const switcher = button(
      'lab-mode',
      rx ? 'מעבר לשידור במפתח' : 'מעבר להאזנה לטקסט',
      'ms-mini ms-switch',
      'data-mode="' + other + '"',
    );
    const active = rx
      ? '<form class="ms-lab-form ms-answer-form"><label for="ms-lab-text">מברק בעברית · עד 24 תווים</label><div><input id="ms-lab-text" dir="rtl" lang="he" value="' +
        html(labText) +
        '" autocomplete="off" maxlength="24"><button type="submit" class="ms-btn ms-primary">▷ השמעה</button></div></form>'
      : composer();
    return stage(
      rx ? 'איך נשמע המברק שלך?' : 'מה יקרא הממסר?',
      'קו פתוח',
      switcher + active + '<div class="ms-lab-output" aria-live="polite"></div>' + notice(),
      rx ? 'ערוץ קליטה' : 'ערוץ שידור',
    );
  }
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
      labWire = '';
      $('.ms-lab-output').textContent = '';
      status('אפשר לשדר כאן אותיות עבריות ורווחים.');
      return;
    }
    labWire = wire(cleaned);
    transcriptIndex = 0;
    $('.ms-lab-output').innerHTML = button('tool', 'פס השידור ←', 'ms-mini', 'data-tool="tape"');
    play(cleaned);
  }
  function labDecode() {
    if (!entry.trim() || downAt !== null) {
      status('לפני הפענוח כדאי לשדר מילה במפתח.');
      return;
    }
    const decoded = displayWords(decode(entry));
    labRead = decoded;
    $('.ms-lab-output').innerHTML =
      '<strong>הממסר קלט</strong><span>' +
      html(decoded) +
      '</span>' +
      (decoded.includes('□') ? '<small>ריבוע מציין רצף שאינו משויך לאות בעברית.</small>' : '');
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
    if (!tool && page === 'lab' && labMode === 'receive' && labWire)
      $('.ms-lab-output').innerHTML = button('tool', 'פס השידור ←', 'ms-mini', 'data-tool="tape"');
    if (!tool && page === 'lab' && labMode === 'send' && labRead)
      $('.ms-lab-output').textContent = 'הממסר קלט ' + labRead;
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
  function refreshDraft() {
    const out = $('.ms-draft');
    if (out) {
      out.textContent = entry
        ? glyphs(entry)
            .replace(/ \/ /g, ' / ')
            .replace(/ (?=[·━])/g, '  ')
        : 'השידור שלך';
      out.classList.toggle('ms-empty', !entry);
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
  }
  function endPress(source) {
    if (downAt === null || heldBy !== source) return;
    const now = performance.now(),
      len = (now - downAt) / unit();
    previousUp = now;
    downAt = null;
    heldBy = '';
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
  function showFeedback(correct, explanation, restoring = false) {
    hardStop();
    cancelPress();
    feedback = { correct, assisted };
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
  function difference(expected, actual) {
    let i = 0;
    while (i < Math.min(expected.length, actual.length) && actual[i] === expected[i]) i++;
    const number = i + 1;
    if (expected[i] === ' ' || expected[i] === '/' || actual[i] === ' ' || actual[i] === '/')
      return 'בדקי את ההפסקה: שלוש פעימות בין אותיות ושבע בין מילים.';
    if (actual[i] == null) return 'חסר סימן במקום ' + number + '.';
    if (expected[i] == null) return 'נוסף סימן אחרי סוף הרצף.';
    return (
      'בסימן ' +
      number +
      ' שידרת ' +
      (actual[i] === '.' ? 'קצר' : 'ארוך') +
      ' במקום ' +
      (expected[i] === '.' ? 'קצר' : 'ארוך') +
      '.'
    );
  }
  function submit(picked = '') {
    if (page !== 'task' || feedback || downAt !== null) return;
    const q = current(),
      rx = q.kind === 'rx' || q.kind === 'choice';
    if (rx && !played) {
      status(
        playing ? 'השידור עדיין באוויר. כדאי להקשיב עד הסוף.' : 'הפעילי את השידור והאזיני עד הסוף.',
      );
      return;
    }
    if (q.kind === 'model' || (q.kind === 'choice' && !picked)) return;
    const answer = rx ? normalize(picked || $('#ms-answer').value) : entry.trim();
    if (!answer) {
      status(rx ? 'צריך לכתוב את מה שהתקבל.' : 'כדאי לשדר סימן לפני הבדיקה.');
      return;
    }
    const matches = rx ? normalize(q.target) === answer : wire(q.target) === answer;
    const timing = !rx && keyMethod() === 'key' ? rhythmError() : '';
    const ok = matches && !timing;
    showFeedback(
      ok,
      ok
        ? assisted
          ? 'המשימה תחזור בהמשך כדי לנסות שוב מהזיכרון.'
          : rx
            ? 'פענחת את השידור במדויק.'
            : 'התחנה קיבלה את השידור שלך.'
        : rx
          ? 'ענית ' + answer + '. התחנה שידרה ' + q.target + '.'
          : 'התחנה פענחה ' +
            (displayWords(decode(answer)) || 'רצף ריק') +
            '. ' +
            (matches ? timing : difference(wire(q.target), answer)),
    );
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
    if (a === 'hear') play(btn.dataset.letter);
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
    if (a === 'erase' && uiKey()) {
      cancelPress();
      entry = '';
      pulses = [];
      refreshDraft();
      labRead = '';
      if ($('.ms-lab-output')) $('.ms-lab-output').textContent = '';
      ($('.ms-key') || $('.ms-view-title'))?.focus({ preventScroll: true });
      status('השידור נמחק');
    }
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
  root.addEventListener(
    'pointercancel',
    (e) => {
      if (heldBy === e.pointerId) {
        cancelPress();
        entry = '';
        pulses = [];
        refreshDraft();
        status('הלחיצה נקטעה. אפשר לשדר מחדש.');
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
        !root.contains(e.target) ||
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
      if (e.code === 'Enter' && !e.repeat && !e.target.closest('button')) {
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
      status('השידור נקטע. אפשר לשדר אותו מחדש.');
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
