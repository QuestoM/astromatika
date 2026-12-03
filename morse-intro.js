import { morseFoundationVoice, quietMorse } from './station-narration.js';
import { hasMastered, recordAttempt } from './mastery.js';

// A trial counts only after an independent correct response. Coaching rehearsals are recorded separately.
export const foundationPhases = [
  { id: 'short', name: 'אור קצר', kind: 'send', patterns: ['short'], goal: 3 },
  { id: 'long', name: 'אור ארוך', kind: 'send', patterns: ['long'], goal: 3 },
  {
    id: 'durations',
    name: 'איזה אור הגיע?',
    kind: 'receive',
    patterns: ['short', 'long'],
    goal: 3,
  },
  { id: 'mixed-key', name: 'קצר או ארוך', kind: 'send', patterns: ['short', 'long'], goal: 3 },
  {
    id: 'letters-key',
    name: 'שתי אותיות ראשונות',
    kind: 'send',
    patterns: ['vav', 'tav'],
    goal: 2,
  },
  { id: 'echo', name: 'הד מהחללית', kind: 'echo', patterns: ['ss', 'll', 'sl', 'ls'], goal: 2 },
  { id: 'alef-key', name: 'שתי לחיצות, אות אחת', kind: 'send', patterns: ['alef'], goal: 3 },
  { id: 'spacing', name: 'הסוד של הרווח', kind: 'receive', patterns: ['alef', 'vav-tav'], goal: 2 },
  {
    id: 'letters-rx',
    name: 'הדואר של רוני',
    kind: 'receive',
    patterns: ['vav', 'tav', 'alef'],
    goal: 2,
  },
];
export const foundationRequired = foundationPhases.reduce(
  (sum, p) => sum + p.goal * p.patterns.length,
  0,
);
const messages = {
  short: { wire: '.', label: 'קצר' },
  long: { wire: '-', label: 'ארוך' },
  vav: { wire: '.', label: 'ו' },
  tav: { wire: '-', label: 'ת' },
  ss: { wire: '..', label: 'קצר ואז קצר' },
  ll: { wire: '--', label: 'ארוך ואז ארוך' },
  sl: { wire: '.-', label: 'קצר ואז ארוך' },
  ls: { wire: '-.', label: 'ארוך ואז קצר' },
  alef: { wire: '.-', label: 'א' },
  'vav-tav': { wire: '. -', label: 'ו ואז ת' },
};
const unitOptions = [180, 215, 245];
const threshold = 375;
const glyph = (c) => (c === '.' ? 'קצר' : c === '-' ? 'ארוך' : 'הפסקה');
const range = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const roundCount = (p) => p.goal * p.patterns.length;
const newStats = () => ({
  timed: 0,
  symbols: 0,
  soundAndLight: 0,
  light: 0,
  coached: 0,
  errors: 0,
  replays: 0,
});
function progressFor(progress, p) {
  const v = progress?.[p.id] || {};
  const counts = Object.fromEntries(
    p.patterns.map((k) => [k, range(v.counts?.[k], 0, p.goal) ? v.counts[k] : 0]),
  );
  const evidence = newStats();
  for (const k of Object.keys(evidence)) if (range(v.evidence?.[k], 0, 1e7)) evidence[k] = v.evidence[k];
  const modelled = Array.isArray(v.modelled) ? p.patterns.filter((k) => v.modelled.includes(k)) : [];
  return { counts, evidence, modelled };
}
function initialRecord(v) {
  const replay = v.completed === true && v.finished !== false;
  const source = replay ? {} : v;
  const history = Object.fromEntries(
    foundationPhases.map((p) => [p.id, progressFor(source.history, p)]),
  );
  const step = foundationPhases.findIndex((p) => !hasMastered(p.patterns, history[p.id].counts, p.goal));
  const idx = step < 0 ? foundationPhases.length - 1 : step,
    p = foundationPhases[idx];
  const target =
    p.patterns.includes(source.target) && history[p.id].counts[source.target] < p.goal
      ? source.target
      : p.patterns[0];
  return {
    version: 1,
    started: source.started === true,
    step: idx,
    completed: v.completed === true,
    finished: step < 0,
    target,
    repeats: range(source.repeats, 1, 10000000) ? source.repeats : 1,
    phaseStart: source.phaseStart === true && idx > 0,
    variant: range(source.variant, 0, 10000000) ? source.variant : 0,
    coach: source.coach !== false,
    sound: v.sound !== false,
    method: v.method === 'symbols' ? 'symbols' : 'key',
    history,
    lastCompleted: replay ? v.history : v.lastCompleted,
  };
}
const modelFirst = (id) => ['short', 'long', 'letters-key', 'echo', 'alef-key', 'spacing'].includes(id);
function nextTarget(p, counts, last, switchPattern = false) {
  const remaining = p.patterns.filter((k) => counts[k] < p.goal);
  const other = remaining.filter((k) => k !== last);
  const pool = switchPattern && other.length ? other : remaining;
  // Sample remaining practice debt. Repeated targets are possible, so alternating guesses cannot pass.
  const weighted = pool.flatMap((k) => Array(p.goal - counts[k]).fill(k));
  return weighted[Math.floor(Math.random() * weighted.length)];
}
const symbolButton = (id, text, cls = '', extra = '') =>
  '<button type="button" class="mi-btn ' +
  cls +
  '" data-mi="' +
  id +
  '" ' +
  extra +
  '>' +
  text +
  '</button>';
export function mountMorseIntro(root, api) {
  const state = initialRecord(api.load() || {});
  let screen = state.started
    ? state.finished
      ? 'finished'
      : state.phaseStart
        ? 'checkpoint'
        : 'task'
    : 'welcome';
  let mode = 'waiting',
    message = '',
    heard = false,
    heardChannel = 'light',
    marks = [],
    lastRelease = null,
    held = null,
    heldSince = null;
  let releasedKey = null;
  let audio = null,
    tone = null,
    pulseTimer = null,
    playTimers = [],
    generation = 0,
    disposed = false,
    audioAvailable = false;
  const abort = new AbortController(),
    opt = { signal: abort.signal },
    q = (s) => root.querySelector(s);
  root.classList.add('mi-host');
  const phase = () => foundationPhases[state.step];
  const target = () => messages[state.target];
  const record = () => state.history[phase().id];
  const save = () => api.save(state);
  const count = () => Object.values(record().counts).reduce((a, b) => a + b, 0);
  function silence() {
    if (tone) {
      try {
        tone.stop();
        tone.disconnect();
      } catch {}
      tone = null;
    }
  }
  function unlock() {
    if (!state.sound || window.AstroVoice?.muted) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio ??= new Context();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch {}
  }
  function ping(on) {
    silence();
    if (!on || !state.sound || window.AstroVoice?.muted || !audio || audio.state !== 'running') return;
    try {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        now = audio.currentTime;
      osc.frequency.value = 550;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.008);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.onended = () => gain.disconnect();
      osc.start();
      tone = osc;
      audioAvailable = true;
    } catch {}
  }
  function light(on) {
    const lamp = q('.mi-lamp');
    if (lamp) lamp.dataset.on = on ? 'true' : 'false';
    ping(on);
  }
  function cancel() {
    generation++;
    playTimers.forEach(clearTimeout);
    playTimers = [];
    clearTimeout(pulseTimer);
    held = null;
    heldSince = null;
    lastRelease = null;
    q('.mi-key')?.removeAttribute('data-held');
    light(false);
  }
  function schedule(fn, delay, id) {
    playTimers.push(
      setTimeout(() => {
        if (!disposed && id === generation) fn();
      }, delay),
    );
  }
  let helpOpen = false,
    learnerTrace = '',
    earned = false;

  function heading(text) {
    return '<h1 class="mi-title" tabindex="-1">' + text + '</h1>';
  }
  function instruction(text) {
    return text ? '<p class="mi-instruction" id="mi-prompt">' + text + '</p>' : '';
  }
  function actionRow(buttons) {
    return '<div class="mi-actions">' + buttons + '</div>';
  }
  function marksView(wire) {
    return [...wire]
      .map((c) =>
        c === ' '
          ? '<i class="mi-letter-gap"></i>'
          : '<i class="mi-stroke ' + (c === '.' ? 'mi-dot' : 'mi-dash') + '"></i>',
      )
      .join('');
  }
  function picture() {
    const onTrial = screen === 'task' && !helpOpen;
    const sample = onTrial && state.coach && heard && mode === 'answer' ? target().wire : '';
    const trace =
      sample ||
      (onTrial &&
      mode !== 'playing' &&
      (mode === 'error' || marks.length || (earned && ['short', 'long'].includes(phase().id)))
        ? learnerTrace
        : '');
    const scene = onTrial
      ? '<div class="mi-receiver"><div class="mi-lamp" data-on="false"><i></i></div>' +
        '<div class="mi-trace" dir="ltr" aria-hidden="true">' +
        marksView(trace) +
        '</div></div>'
      : '<div class="mi-guide-card"><img class="mi-roni" data-voice-speaker="roni" src="./assets/crew-roni.webp" alt="רוני, מהנדסת הקשר"><span>רוני</span></div>';
    return (
      '<aside class="mi-sky" aria-label="' +
      (onTrial ? 'נורת הקשר' : 'רוני בתחנת הירח') +
      '">' +
      scene +
      '</aside>'
    );
  }
  function progress() {
    const p = phase(),
      n = count(),
      total = roundCount(p);
    return (
      '<div class="mi-progress" role="progressbar" aria-label="הצלחות עצמאיות בתרגיל" aria-valuemin="0" aria-valuemax="' +
      total +
      '" aria-valuenow="' +
      n +
      '">' +
      Array.from({ length: total }, (_, i) => '<i class="' + (i < n ? 'mi-lit' : '') + '"></i>').join(
        '',
      ) +
      '<span class="mi-progress-response" aria-hidden="true">' +
      (earned ? '✓' : '') +
      '</span></div>'
    );
  }
  function taskHeading() {
    const p = phase(),
      m = target();
    if (p.id === 'short') return 'איתות קצר';
    if (p.id === 'long') return 'איתות ארוך';
    if (p.id === 'durations') return 'קצר או ארוך?';
    if (p.id === 'mixed-key') return 'שלחי איתות ' + m.label;
    if (p.id === 'letters-key' || p.id === 'alef-key') return 'שלחי את האות ' + m.label;
    if (p.id === 'echo') return 'החזירי את ההד';
    if (p.id === 'spacing') return 'אות אחת או שתיים?';
    return 'איזו אות הגיעה?';
  }
  function shortCue() {
    const p = phase(),
      m = target();
    if (mode === 'error') return message;
    if (marks.length) return '';
    if (!state.coach) return '';
    if (p.id === 'short') return 'לחיצה קצרה נקראת נקודה.';
    if (p.id === 'long') return 'לחיצה ארוכה נקראת קו.';
    if (p.id === 'letters-key') return m.label + ' היא לחיצה ' + (m.wire === '.' ? 'קצרה.' : 'ארוכה.');
    if (p.id === 'alef-key') return 'קצר, ואז ארוך.';
    if (p.id === 'echo') return mode === 'answer' ? m.label + '.' : 'שתי לחיצות, באותו סדר.';
    if (p.id === 'spacing')
      return state.target === 'alef'
        ? 'רווח קצר מחבר את הלחיצות לאות א.'
        : 'רווח ארוך מפריד בין ו לבין ת.';
    if (mode === 'answer' && p.kind === 'receive') return 'הפעם הגיע ' + m.label + '.';
    return '';
  }
  function primaryAction() {
    const p = phase(),
      rx = p.kind === 'receive';
    if (mode === 'error') return symbolButton('coach', 'נסי עם רוני', 'mi-primary');
    if (mode === 'playing') return '<span class="mi-playing"><i></i> רוני משדרת</span>';
    if (!heard && (rx || p.kind === 'echo' || state.coach))
      return symbolButton('listen', state.coach ? 'ראי דוגמה' : 'קבלי שידור', 'mi-primary');
    if (rx) {
      const options =
        p.id === 'durations'
          ? ['short', 'long']
          : p.id === 'spacing'
            ? ['alef', 'vav-tav']
            : ['vav', 'tav', 'alef'];
      return (
        '<div class="mi-answers">' +
        options
          .map((k) => {
            const text = p.id === 'spacing' ? (k === 'alef' ? 'א' : 'ו ואז ת') : messages[k].label;
            return symbolButton('answer', text, 'mi-choice', 'data-value="' + k + '"');
          })
          .join('') +
        '</div>'
      );
    }
    if (state.method === 'symbols')
      return (
        '<div class="mi-answers">' +
        symbolButton('mark', 'קצר', 'mi-choice', 'data-mark="."') +
        symbolButton('mark', 'ארוך', 'mi-choice', 'data-mark="-"') +
        '</div>'
      );
    const verb = p.id === 'short' ? 'לחצי לרגע' : p.id === 'long' ? 'החזיקי ושחררי' : 'לחצי לשידור';
    return (
      '<button type="button" class="mi-key" data-mi="key" aria-label="' +
      verb +
      ' על הכפתור או על מקש הרווח">' +
      '<i aria-hidden="true"></i>' +
      verb +
      ' <kbd aria-hidden="true">רווח</kbd></button>'
    );
  }
  function pulseSlots() {
    if (mode !== 'answer' || phase().kind === 'receive' || target().wire.length !== 2) return '';
    return (
      '<div class="mi-copy-slots" dir="ltr" role="img" aria-label="' +
      marks.length +
      ' מתוך שתי לחיצות נקלטו">' +
      [0, 1].map((i) => '<i class="' + (i < marks.length ? 'mi-slot-done' : '') + '"></i>').join('') +
      '</div>'
    );
  }
  function taskBody() {
    const context = state.coach ? 'ניסיון מודרך עם רוני' : 'ניסיון עצמאי';
    const slots = pulseSlots();
    return (
      progress() +
      heading(taskHeading()) +
      instruction(shortCue()) +
      slots +
      '<span id="mi-context" class="mi-sr">' +
      context +
      '</span>' +
      actionRow(primaryAction()) +
      '<div class="mi-sr" role="status">' +
      (mode === 'error' ? message : earned ? 'השידור נקלט.' : '') +
      '</div>'
    );
  }
  function showHelp() {
    if (disposed || helpOpen) return;
    if (mode === 'playing') {
      cancel();
      heard = false;
      mode = 'waiting';
    } else if (held !== null) {
      cancel();
    }
    lastRelease = null;
    helpOpen = true;
    render(true);
  }
  function hideHelp() {
    helpOpen = false;
    lastRelease = null;
    render(true);
  }
  function helpBody() {
    const p = phase(),
      task = screen === 'task';
    const controls = [];
    if (task && mode === 'answer') {
      controls.push(
        symbolButton('listen', p.kind === 'send' ? 'הדגמה חוזרת' : 'שידור חוזר', 'mi-setting'),
      );
      if (p.kind !== 'send' && !state.coach)
        controls.push(symbolButton('reveal', 'רמז מרוני', 'mi-setting'));
    }
    if (task && p.kind !== 'receive')
      controls.push(
        symbolButton(
          'method',
          state.method === 'key' ? 'כפתורים לקצר ולארוך' : 'שימוש במקש הרווח',
          'mi-setting',
        ),
      );
    controls.push(
      symbolButton('sound', state.sound ? 'מעבר לאור בלבד' : 'הפעלת צליל ואור', 'mi-setting'),
    );
    controls.push(symbolButton('exit', 'למפת התחנה', 'mi-setting'));
    const copy = !task
      ? 'במורס אותו מסר עובר באור או בצליל.'
      : p.kind === 'receive'
        ? 'אפשר להקשיב שוב או לעקוב אחרי האור.'
        : state.method === 'symbols'
          ? 'בחרי כפתור לכל לחיצה.'
          : 'החזיקי ושחררי בכפתור הכתום או במקש הרווח.';
    return (
      heading('עזרה בתרגיל') +
      instruction(copy) +
      '<div class="mi-settings">' +
      controls.join('') +
      '</div>' +
      actionRow(symbolButton('close-help', 'חזרה לתרגיל', 'mi-primary'))
    );
  }
  function render(focus = false) {
    api.setNarration?.(morseFoundationVoice({
      screen, mode, helpOpen, sending: held !== null || marks.length > 0 && mode === 'answer', phase: phase(),
    }));
    let body;
    if (helpOpen) body = helpBody();
    else if (screen === 'welcome')
      body =
        heading('הודעה מרוני') +
        instruction('אני על הירח! במורס נשלח אותיות באור ובצליל.') +
        actionRow(symbolButton('start', 'ראי איך רוני מהבהבת', 'mi-primary'));
    else if (screen === 'checkpoint') {
      body =
        heading('קלטתי!') +
        actionRow(symbolButton('phase-start', 'הלאה · ' + phase().name, 'mi-primary'));
    } else if (screen === 'finished')
      body =
        heading('יש בינינו קשר!') +
        instruction('זיהית את ו, ת ו־א. עוד אותיות מחכות בתחנה.') +
        actionRow(symbolButton('done', 'לתחנת הקשר', 'mi-primary'));
    else body = taskBody();
    const fallback =
      !api.setHeaderActions && !helpOpen ? symbolButton('help', 'עזרה', 'mi-local-help') : '';
    root.innerHTML =
      '<section class="mi-shell" lang="he" dir="rtl"><div class="mi-layout ' +
      (helpOpen ? 'mi-help-layout' : screen === 'task' ? 'mi-active-layout' : 'mi-story-layout') +
      '">' +
      '<div class="mi-console">' +
      fallback +
      body +
      '</div>' +
      picture() +
      '</div></section>';
    if (!helpOpen && screen === 'checkpoint' && api.showCrew) {
      const slot = q('.mi-guide-card');
      if (slot) api.showCrew(slot, 'complete', 'foundation-phase-' + state.step);
    }
    const desc = [q('#mi-context') ? 'mi-context' : '', q('#mi-prompt') ? 'mi-prompt' : '']
      .filter(Boolean)
      .join(' ');
    if (desc)
      for (const el of root.querySelectorAll('.mi-actions button'))
        el.setAttribute('aria-describedby', desc);
    if (focus)
      (helpOpen ? q('.mi-title') : q('.mi-actions button') || q('.mi-title'))?.focus({
        preventScroll: true,
      });
  }
  function demoParts(wire) {
    const u = unitOptions[state.variant % unitOptions.length];
    const out = [];
    let at = 120;
    for (const c of wire) {
      if (c === ' ') {
        at += u * 2;
        continue;
      }
      const duration = c === '.' ? u : u * 3;
      out.push({ c, at, duration });
      at += duration + u;
    }
    return { out, end: at + 15 };
  }
  function play(reveal = false) {
    api.stopNarration?.();
    cancel();
    unlock();
    heard = false;
    marks = [];
    learnerTrace = '';
    earned = false;
    mode = 'playing';
    audioAvailable = false;
    if (reveal) state.coach = true;

    render();
    save();
    const id = generation,
      wire = target().wire,
      { out, end } = demoParts(wire);
    for (const [i, mark] of out.entries()) {
      schedule(
        () => {
          light(true);
          if (reveal) {
            const strip = q('.mi-trace');
            if (strip) {
              if (i > 0 && wire.includes(' ') && i === 1)
                strip.insertAdjacentHTML('beforeend', marksView(' '));
              strip.insertAdjacentHTML('beforeend', marksView(mark.c));
              const stroke = strip.lastElementChild;
              stroke.classList.add('mi-drawing');
              stroke.style.setProperty('--mi-pulse-ms', mark.duration + 'ms');
            }
          }
        },
        mark.at,
        id,
      );
      schedule(() => light(false), mark.at + mark.duration, id);
    }
    schedule(
      () => {
        heard = true;
        heardChannel = audioAvailable ? 'soundAndLight' : 'light';
        mode = 'answer';
        render(true);
      },
      end,
      id,
    );
  }
  function beginTrial(auto = true) {
    cancel();
    heard = false;
    marks = [];
    mode = 'waiting';
    const p = phase(),
      needsSignal = p.kind === 'receive' || p.kind === 'echo';
    render();
    if (auto && (state.coach || needsSignal)) play(state.coach);
    else if (!needsSignal && !state.coach) {
      mode = 'answer';
      render(true);
    } else render(true);
  }
  function start() {
    unlock();
    state.started = true;
    screen = 'task';
    save();
    beginTrial();
  }
  function retry(why) {
    cancel();
    marks = [];
    heard = false;
    earned = false;
    mode = 'error';
    message = why;
    state.coach = true;
    record().evidence.errors++;
    const r = record();
    r.counts = recordAttempt(r.counts, state.target, 'incorrect', phase().goal);
    save();
    render(true);
  }
  function accept(channel) {
    const p = phase(),
      r = record(),
      last = state.target,
      coached = state.coach;
    r.counts = recordAttempt(r.counts, last, coached ? 'guided-correct' : 'independent-correct', p.goal);
    if (coached) {
      r.evidence.coached++;
      if (!r.modelled.includes(last)) r.modelled.push(last);
    } else {
      r.evidence[channel]++;
    }
    earned = true;
    const complete = hasMastered(p.patterns, r.counts, p.goal);
    if (complete && state.step === foundationPhases.length - 1) {
      cancel();
      state.finished = true;
      state.completed = true;
      state.lastCompleted = state.history;
      screen = 'finished';
      save();
      render(true);
      return;
    }
    if (complete) {
      earned = false;
      learnerTrace = '';
      state.step++;
      state.coach = modelFirst(phase().id);
      state.target = state.coach ? phase().patterns[0] : nextTarget(phase(), record().counts, null);
      state.repeats = 1;
      state.phaseStart = true;
      state.variant++;
      screen = 'checkpoint';
      message = '';
      cancel();
      save();
      render(true);
      return;
    } else {
      state.target = nextTarget(p, r.counts, last, coached || state.repeats >= 2);
      state.repeats = state.target === last ? state.repeats + 1 : 1;
      state.coach = modelFirst(p.id) && !r.modelled.includes(state.target);
    }
    state.variant++;
    save();
    beginTrial(false);
  }
  function answer(value) {
    if (mode !== 'answer' || !heard || phase().kind !== 'receive') return;
    if (value !== state.target) {
      const m = target();
      retry(
        phase().id === 'spacing'
          ? 'הקשיבי לרווח שבין הלחיצות.'
          : phase().id === 'durations'
            ? 'משך האור היה ' + m.label + '. ננסה שוב.'
            : 'זאת האות ' + m.label + '. נשמע אותה שוב.',
      );
    } else accept(heardChannel);
  }
  function mark(c, channel) {
    if (screen !== 'task' || mode !== 'answer' || phase().kind === 'receive' || !['.', '-'].includes(c))
      return;
    const wire = target().wire;
    const idx = marks.length;
    learnerTrace = marks.join('') + c;
    if (c !== wire[idx]) {
      const prefix = wire.length > 1 ? 'בלחיצה ' + (idx === 0 ? 'הראשונה' : 'השנייה') + ' ' : '';
      retry(
        channel === 'symbols'
          ? 'בחרת בכפתור ' + glyph(c) + '. נסי ' + glyph(wire[idx]) + '.'
          : prefix + (wire[idx] === '.' ? 'שחררי מהר יותר.' : 'החזיקי רגע נוסף.'),
      );
      return;
    }
    marks.push(c);
    if (marks.length === wire.length) accept(channel);
    else {
      lastRelease = performance.now();
      render(true);
    }
  }
  function down(token) {
    if (held !== null || mode !== 'answer' || state.method !== 'key') return;
    if (phase().kind === 'echo' && lastRelease !== null && performance.now() - lastRelease > 1600) {
      retry('קרבי את שתי הלחיצות, כמו בהדגמה.');
      return;
    }
    api.stopNarration?.();
    api.setNarration?.(quietMorse);
    unlock();
    held = token;
    heldSince = performance.now();
    q('.mi-key')?.setAttribute('data-held', 'true');
    light(true);
    const strip = q('.mi-trace');
    if (strip)
      strip.innerHTML = marksView(marks.join('')) + '<i class="mi-stroke mi-dot mi-measuring"></i>';
    pulseTimer = setTimeout(() => {
      if (held !== null) q('.mi-measuring')?.classList.add('mi-dash');
    }, threshold);
  }
  function up(token) {
    if (held !== token) return;
    const ms = performance.now() - heldSince;
    held = null;
    heldSince = null;
    clearTimeout(pulseTimer);
    q('.mi-key')?.removeAttribute('data-held');
    light(false);
    mark(ms < threshold ? '.' : '-', 'timed');
  }
  function resetUnfinished() {
    cancel();
    if (screen !== 'task' || mode === 'error') return;
    marks = [];
    heard = false;
    learnerTrace = '';
    mode = state.coach || phase().kind !== 'send' ? 'waiting' : 'answer';
    if (!helpOpen) beginTrial(false);
  }
  root.addEventListener(
    'click',
    (e) => {
      // Android can synthesize a click on the *new* button under the released
      // finger. The key's pointerup has already handled this interaction.
      if (
        releasedKey &&
        e.detail > 0 &&
        e.timeStamp >= releasedKey.at &&
        e.timeStamp - releasedKey.at < 700 &&
        Math.abs(e.clientX - releasedKey.x) <= 2 &&
        Math.abs(e.clientY - releasedKey.y) <= 2
      ) {
        releasedKey = null;
        e.preventDefault();
        return;
      }
      const b = e.target.closest('[data-mi]');
      if (!b) return;
      const a = b.dataset.mi;
      if (a === 'help') {
        showHelp();
        return;
      }
      if (a === 'close-help') {
        hideHelp();
        return;
      }
      if (helpOpen && ['listen', 'reveal', 'method'].includes(a)) helpOpen = false;
      if (a === 'start') start();
      else if (a === 'phase-start') {
        state.phaseStart = false;
        screen = 'task';
        save();
        unlock();
        beginTrial();
      } else if (a === 'done') {
        save();
        api.done();
      } else if (a === 'exit') {
        cancel();
        save();
        api.exit();
      } else if (a === 'sound') {
        state.sound = !state.sound;
        if (state.sound) unlock();
        else silence();
        save();
        if (mode === 'playing') play(state.coach);
        else {
          render();
          q('[data-mi="sound"]')?.focus({ preventScroll: true });
        }
      } else if (a === 'method') {
        cancel();
        marks = [];
        state.method = state.method === 'key' ? 'symbols' : 'key';
        save();
        message = '';
        render(true);
      } else if (a === 'listen') {
        if (heard) record().evidence.replays++;
        play(phase().kind === 'send' || state.coach);
      } else if (a === 'reveal' || a === 'coach') play(true);
      else if (a === 'answer') answer(b.dataset.value);
      else if (a === 'mark') mark(b.dataset.mark, 'symbols');
    },
    opt,
  );
  root.addEventListener(
    'pointerdown',
    (e) => {
      releasedKey = null;
      const b = e.target.closest('[data-mi="key"]');
      if (!b || e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      b.focus({ preventScroll: true });
      b.setPointerCapture(e.pointerId);
      down(e.pointerId);
    },
    opt,
  );
  root.addEventListener(
    'pointerup',
    (e) => {
      if (held !== e.pointerId) return;
      releasedKey = { at: e.timeStamp, x: e.clientX, y: e.clientY };
      up(e.pointerId);
    },
    opt,
  );
  root.addEventListener(
    'pointercancel',
    (e) => {
      if (held === e.pointerId) resetUnfinished();
    },
    opt,
  );
  root.addEventListener(
    'keydown',
    (e) => {
      if (
        e.code !== 'Space' ||
        !e.target.closest('[data-mi="key"]') ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) down('space');
    },
    opt,
  );
  root.addEventListener(
    'keyup',
    (e) => {
      if (e.code === 'Space' && held === 'space') {
        e.preventDefault();
        e.stopPropagation();
        up('space');
      }
    },
    opt,
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) resetUnfinished();
    },
    opt,
  );
  window.addEventListener('blur', resetUnfinished, opt);
  window.addEventListener('academy-audio-mute', (event) => {
    if (event.detail.muted) {
      silence();
      audioAvailable = false;
    }
  }, opt);
  root.addEventListener(
    'keydown',
    (e) => {
      if (helpOpen && e.key === 'Escape') {
        e.preventDefault();
        hideHelp();
      }
    },
    opt,
  );
  api.setHeaderActions?.([{ label: 'עזרה בתרגיל', run: showHelp }]);
  render();
  if (screen === 'task') beginTrial(false);
  return () => {
    disposed = true;
    abort.abort();
    cancel();
    audio?.close().catch(() => {});
    root.classList.remove('mi-host');
  };
}
