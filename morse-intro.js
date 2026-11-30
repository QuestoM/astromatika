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
const instructions = {
  short: ['שלחי אור קצר', 'איתות קצר נקרא נקודה. לחצי ושחררי מיד, כמו נקישה בדלת.'],
  long: ['שלחי אור ארוך', 'איתות ארוך נקרא קו. החזיקי רגע ורק אז שחררי.'],
  durations: ['מה הגיע מרוני?', 'הקשיבי לצליל או הביטי באור. בחרי מה הרגשת.'],
  'mixed-key': ['מה רוני מבקשת?', 'הפעם הבקשה מתחלפת. קראי אותה ושלחי.'],
  'letters-key': ['כתבי בלי לדבר', 'ו היא לחיצה קצרה. ת היא לחיצה ארוכה.'],
  echo: ['החזירי לרוני הד', 'שמעי או ראי שתי לחיצות, ואז חזרי עליהן באותו סדר.'],
  'alef-key': ['שלחי את האות א', 'לאות א יש שתי לחיצות קרובות. הראשונה קצרה והשנייה ארוכה.'],
  spacing: [
    'אות אחת או שתיים?',
    'הקשיבי לרווח. שתי לחיצות קרובות יוצרות א. הפסקה ארוכה מפרידה בין ו לבין ת.',
  ],
  'letters-rx': ['איזו אות רוני שלחה?', 'הקשיבי לשידור או הביטי בנורה ובחרי את האות.'],
};
const variants = ['שלחי', 'שדרי', 'רוני מבקשת'];
const unitOptions = [180, 215, 245];
const threshold = 375;
const glyph = (c) => (c === '.' ? 'קצר' : c === '-' ? 'ארוך' : 'הפסקה');
const sayWire = (wire) => [...wire].map(glyph).join(' · ');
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
  for (const k of Object.keys(evidence))
    if (range(v.evidence?.[k], 0, 1e7)) evidence[k] = v.evidence[k];
  const modelled = Array.isArray(v.modelled)
    ? p.patterns.filter((k) => v.modelled.includes(k))
    : [];
  return { counts, evidence, modelled };
}
function initialRecord(v) {
  const replay = v.completed === true && v.finished !== false;
  const source = replay ? {} : v;
  const history = Object.fromEntries(
    foundationPhases.map((p) => [p.id, progressFor(source.history, p)]),
  );
  const step = foundationPhases.findIndex((p) =>
    p.patterns.some((k) => history[p.id].counts[k] < p.goal),
  );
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
const modelFirst = (id) =>
  ['short', 'long', 'letters-key', 'echo', 'alef-key', 'spacing'].includes(id);
function nextTarget(p, counts, last, switchPattern = false) {
  const remaining = p.patterns.filter((k) => counts[k] < p.goal);
  const other = remaining.filter((k) => k !== last);
  const pool = switchPattern && other.length ? other : remaining;
  // Sample remaining practice debt. Repeated targets are possible, so alternating guesses cannot pass.
  const weighted = pool.flatMap((k) => Array(p.goal - counts[k]).fill(k));
  return weighted[Math.floor(Math.random() * weighted.length)];
}
const lampIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 0 1 18 0M6 11a6 6 0 0 1 12 0M9 11a3 3 0 0 1 6 0M12 14v7m-4 0h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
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
function stylesheet() {
  const url = new URL('./morse-intro.css', import.meta.url).href;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((link) => link.href === url))
    return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = url;
  document.head.append(link);
}

export function mountMorseIntro(root, api) {
  stylesheet();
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
    if (!state.sound) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio ??= new Context();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch {}
  }
  function ping(on) {
    silence();
    if (!on || !state.sound || !audio || audio.state !== 'running') return;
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
  function light(on, label = '') {
    const lamp = q('.mi-lamp');
    if (lamp) lamp.dataset.on = on ? 'true' : 'false';
    const caption = q('.mi-signal-caption');
    if (caption) caption.textContent = label || '';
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
  function currentPrompt() {
    const p = phase(),
      m = target();
    if (p.id === 'mixed-key') return variants[state.variant % 3] + ' איתות ' + m.label + '.';
    if (p.id === 'letters-key')
      return state.coach
        ? 'האות ' + m.label + ' נשלחת באיתות ' + glyph(m.wire) + '. עכשיו ננסה יחד.'
        : 'שלחי לרוני את האות ' + m.label + ' מהזיכרון.';
    if (p.id === 'echo')
      return state.coach
        ? 'נסי יחד איתי: ' + sayWire(m.wire) + '.'
        : 'חזרי על שתי הלחיצות ששידרתי, באותו סדר.';
    if (p.id === 'alef-key' && !state.coach) return 'כתבי לרוני את האות א מהזיכרון.';
    if (p.id === 'spacing' && !state.coach) return 'האם שמעת אות אחת, או הפסקה שבין שתי אותיות?';
    return instructions[p.id][1];
  }
  function picture() {
    return (
      '<aside class="mi-sky"><div class="mi-planet-label">' +
      lampIcon +
      ' תחנת הירח של רוני</div>' +
      '<div class="mi-receiver"><div class="mi-lamp" data-on="false"><i></i></div><span class="mi-signal-caption"></span></div></aside>'
    );
  }
  function header() {
    const sound = symbolButton(
      'sound',
      state.sound ? 'צליל ואור' : 'אור בלבד',
      'mi-quiet',
      'aria-label="החלפת מצב האיתות, כרגע ' +
        (state.sound ? 'צליל ואור' : 'אור בלבד') +
        '" aria-pressed="' +
        state.sound +
        '"',
    );
    return (
      '<header class="mi-top"><strong>' +
      lampIcon +
      ' הקשר הראשון שלי</strong><div>' +
      sound +
      symbolButton('exit', 'למפת התחנה', 'mi-quiet') +
      '</div></header>'
    );
  }
  function title(text, kicker) {
    return (
      '<div class="mi-kicker">' +
      kicker +
      '</div><h1 class="mi-title" tabindex="-1">' +
      text +
      '</h1>'
    );
  }
  function taskBody() {
    const p = phase(),
      m = target(),
      rx = p.kind === 'receive',
      echo = p.kind === 'echo';
    let action = '';
    if (mode === 'error') action = symbolButton('coach', 'נסי איתי שוב', 'mi-primary');
    else if (mode === 'playing')
      action = '<span class="mi-playing" role="status">שידור בדרך אלייך…</span>';
    else if (!heard && (rx || echo || state.coach))
      action = symbolButton(
        'listen',
        state.coach ? 'ראי ושמעי דוגמה' : 'קבלי את השידור',
        'mi-primary',
      );
    else if (rx) {
      const labels =
        p.id === 'durations'
          ? ['short', 'long']
          : p.id === 'spacing'
            ? ['alef', 'vav-tav']
            : ['vav', 'tav', 'alef'];
      action =
        '<div class="mi-answers">' +
        labels
          .map((k) => {
            const label =
              p.id === 'spacing'
                ? k === 'alef'
                  ? 'א · אות אחת'
                  : 'ו ואז ת · שתי אותיות'
                : messages[k].label;
            return symbolButton('answer', label, 'mi-choice', 'data-value="' + k + '"');
          })
          .join('') +
        '</div>';
    } else {
      const wire = m.wire.replaceAll(' ', '');
      const slots =
        wire.length > 1
          ? '<div class="mi-slot-row" aria-label="לחיצות שנקלטו">' +
            [...wire]
              .map(
                (c, i) =>
                  '<span class="' +
                  (i < marks.length ? 'mi-filled' : '') +
                  '">' +
                  (i < marks.length ? glyph(marks[i]) : String(i + 1)) +
                  '</span>',
              )
              .join('') +
            '</div>'
          : '';
      const keyLabel =
        p.id === 'short' ? 'לחצי לרגע' : p.id === 'long' ? 'החזיקי ושחררי' : 'לחצי לשידור';
      action =
        slots +
        (state.method === 'key'
          ? '<button type="button" data-mi="key" class="mi-key" aria-label="' +
            keyLabel +
            ' על הכפתור או על מקש הרווח"><i></i>' +
            keyLabel +
            ' <small>כאן או ב־<kbd>רווח</kbd></small></button>'
          : '<div class="mi-answers">' +
            symbolButton('mark', 'איתות קצר', 'mi-choice', 'data-mark="."') +
            symbolButton('mark', 'איתות ארוך', 'mi-choice', 'data-mark="-"') +
            '</div>');
    }
    const tools = [];
    if (mode !== 'error' && mode !== 'playing') {
      if (mode === 'answer' && (heard || (!rx && !echo)))
        tools.push(symbolButton('listen', rx || echo ? 'שידור חוזר' : 'הדגימי לי', 'mi-text'));
      if (!rx)
        tools.push(
          symbolButton(
            'method',
            state.method === 'key' ? 'שימוש בכפתורים נפרדים' : 'שימוש במקש הרווח',
            'mi-text',
          ),
        );
      if ((rx || echo) && heard && !state.coach)
        tools.push(symbolButton('reveal', 'רמז', 'mi-text'));
    }
    const lead = mode === 'error' ? message : currentPrompt();
    return (
      title(
        instructions[p.id][0],
        'תרגיל ' +
          (state.step + 1) +
          ' מתוך ' +
          foundationPhases.length +
          ' · ' +
          (state.coach ? 'יחד עם רוני' : 'נסי בעצמך'),
      ) +
      '<p class="mi-instruction">' +
      lead +
      '</p><div class="mi-actions">' +
      action +
      '</div>' +
      '<div class="mi-feedback" role="status">' +
      (mode === 'error' ? '' : message) +
      '</div>' +
      '<div class="mi-tools">' +
      tools.join('') +
      '</div>' +
      '<div class="mi-progress"><span>הצלחות עצמאיות בתרגיל</span><bdi dir="ltr">' +
      count() +
      ' / ' +
      roundCount(p) +
      '</bdi><i><b style="width:' +
      (100 * count()) / roundCount(p) +
      '%"></b></i></div>'
    );
  }
  function render(focus = false) {
    let body;
    if (screen === 'welcome')
      body =
        title('שלחי לרוני אור', 'הודעה מהירח') +
        '<p class="mi-instruction">רוני על הירח. במורס כותבים אותיות באיתותים קצרים וארוכים. אפשר לשמוע את המסר בצליל או לראות אותו באור.</p>' +
        '<div class="mi-actions">' +
        symbolButton('start', 'ראי איך רוני מהבהבת', 'mi-primary') +
        '</div>';
    else if (screen === 'checkpoint') {
      const previous = foundationPhases[state.step - 1];
      body =
        title('רוני קלטה אותך!', 'השלמת את התרגיל ״' + previous.name + '״') +
        '<p class="mi-instruction">הצלחת ' +
        roundCount(previous) +
        ' פעמים בכוחות עצמך. כשתהיי מוכנה, תוכלי לעבור לתרגיל ״' +
        phase().name +
        '״.</p>' +
        '<div class="mi-actions">' +
        symbolButton('phase-start', 'התחילי את התרגיל הבא', 'mi-primary') +
        '</div>';
    } else if (screen === 'finished')
      body =
        title('רוני קלטה אותך!', 'הקשר נוצר') +
        '<p class="mi-instruction">זיהית את ו, ת ו־א בשידורים חדשים, והבדלת בין אות אחת לשתי אותיות. בתחנת הקשר מחכות לך עוד אותיות.</p>' +
        '<div class="mi-actions">' +
        symbolButton('done', 'למשימה בתחנת הקשר', 'mi-primary') +
        '</div>';
    else body = taskBody();
    root.innerHTML =
      '<section class="mi-shell" lang="he" dir="rtl">' +
      header() +
      '<div class="mi-layout"><div class="mi-console">' +
      body +
      '</div>' +
      picture() +
      '</div></section>';
    const prompt = q('.mi-instruction');
    const context = q('.mi-kicker');
    if (prompt && context) {
      prompt.id = 'mi-current-instruction';
      context.id = 'mi-current-context';
      for (const control of root.querySelectorAll('.mi-actions button')) {
        control.setAttribute('aria-describedby', context.id + ' ' + prompt.id);
      }
    }
    if (focus) (q('.mi-actions button') || q('.mi-title'))?.focus({ preventScroll: true });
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
    cancel();
    unlock();
    heard = false;
    marks = [];
    mode = 'playing';
    audioAvailable = false;
    if (reveal) state.coach = true;
    if (reveal) message = 'בדוגמה הזאת נעבוד יחד. אחריה יגיע ניסיון חדש.';
    else message = '';
    render();
    save();
    const id = generation,
      wire = target().wire,
      { out, end } = demoParts(wire);
    for (const [i, mark] of out.entries()) {
      schedule(() => light(true, reveal ? glyph(mark.c) : 'השידור דולק'), mark.at, id);
      schedule(
        () => light(false, reveal ? (i + 1 < out.length ? 'רווח' : '') : ' '),
        mark.at + mark.duration,
        id,
      );
    }
    schedule(
      () => {
        heard = true;
        heardChannel = audioAvailable ? 'soundAndLight' : 'light';
        mode = 'answer';
        if (reveal) {
          const p = phase(),
            m = target();
          message =
            p.id === 'spacing'
              ? state.target === 'alef'
                ? 'הרווח קצר. זאת א, אות אחת.'
                : 'הרווח ארוך. אלה ו ואז ת.'
              : p.kind === 'receive'
                ? 'הפעם הגיע ' + m.label + '.'
                : 'עכשיו תורך. ' + sayWire(m.wire) + '.';
        } else message = '';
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
    mode = 'error';
    message = why;
    state.coach = true;
    record().evidence.errors++;
    // One earlier confirmation of this exact pattern must now be verified again.
    record().counts[state.target] = Math.max(0, record().counts[state.target] - 1);
    save();
    render(true);
  }
  function accept(channel) {
    const p = phase(),
      r = record(),
      last = state.target,
      coached = state.coach;
    if (coached) {
      r.evidence.coached++;
      if (!r.modelled.includes(last)) r.modelled.push(last);
    } else {
      r.counts[last]++;
      r.evidence[channel]++;
    }
    const complete = p.patterns.every((k) => r.counts[k] >= p.goal);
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
      message = coached ? 'זה הצליח יחד. עכשיו נסי לבד.' : 'נקלט! הנה בקשה חדשה.';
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
          ? 'הקשיבי למשך השקט שבין הלחיצות. נשווה אותו שוב.'
          : phase().id === 'durations'
            ? 'משך האור היה ' + m.label + '. נקשיב שוב וננסה שידור חדש.'
            : 'זאת האות ' + m.label + '. נשמע אותה שוב ונחזור אליה בשידור חדש.',
      );
    } else accept(heardChannel);
  }
  function mark(c, channel) {
    if (
      screen !== 'task' ||
      mode !== 'answer' ||
      phase().kind === 'receive' ||
      !['.', '-'].includes(c)
    )
      return;
    const wire = target().wire;
    const idx = marks.length;
    if (c !== wire[idx]) {
      const prefix = wire.length > 1 ? 'בלחיצה ' + (idx === 0 ? 'הראשונה' : 'השנייה') + ' ' : '';
      retry(
        channel === 'symbols'
          ? 'בחרת בכפתור ״איתות ' +
              glyph(c) +
              '״. כאן צריך איתות ' +
              glyph(wire[idx]) +
              '. נשמע ונראה אותו יחד.'
          : prefix +
              (wire[idx] === '.'
                ? 'האור נשאר דולק יותר מדי. נסי לשחרר מהר יותר.'
                : 'האור כבה מוקדם. בפעם הבאה החזיקי רגע נוסף.'),
      );
      return;
    }
    marks.push(c);
    if (marks.length === wire.length) accept(channel);
    else {
      lastRelease = performance.now();
      message = 'הלחיצה הראשונה נקלטה. הוסיפי את השנייה.';
      render(true);
    }
  }
  function down(token) {
    if (held !== null || mode !== 'answer' || state.method !== 'key') return;
    if (phase().kind === 'echo' && lastRelease !== null && performance.now() - lastRelease > 1600) {
      retry('ההפסקה חילקה את הרצף לשניים. נסי לחבר את שתי הלחיצות קרוב יותר.');
      return;
    }
    unlock();
    held = token;
    heldSince = performance.now();
    q('.mi-key')?.setAttribute('data-held', 'true');
    light(true, 'האור שלך');
    pulseTimer = setTimeout(() => {
      if (held !== null && state.coach) {
        const cap = q('.mi-signal-caption');
        if (cap) cap.textContent = 'עכשיו זה אור ארוך';
      }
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
    marks = [];
    heard = false;
    message = 'אפשר להמשיך מאותו ניסיון.';
    mode = 'waiting';
    if (screen === 'task') beginTrial(false);
  }
  root.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-mi]');
      if (!b) return;
      const a = b.dataset.mi;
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
        else render();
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
      const b = e.target.closest('[data-mi="key"]');
      if (!b || e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      b.focus({ preventScroll: true });
      b.setPointerCapture(e.pointerId);
      down(e.pointerId);
    },
    opt,
  );
  root.addEventListener('pointerup', (e) => up(e.pointerId), opt);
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
