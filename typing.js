// Physical positions on the Israeli Hebrew keyboard (SI 1452).
// See https://gitlab.freedesktop.org/xkeyboard-config/xkeyboard-config/-/blob/master/symbols/il
const rows = [
  [
    ['KeyQ', '/'],
    ['KeyW', "'"],
    ['KeyE', 'ק'],
    ['KeyR', 'ר'],
    ['KeyT', 'א'],
    ['KeyY', 'ט'],
    ['KeyU', 'ו'],
    ['KeyI', 'ן'],
    ['KeyO', 'ם'],
    ['KeyP', 'פ'],
  ],
  [
    ['KeyA', 'ש'],
    ['KeyS', 'ד'],
    ['KeyD', 'ג'],
    ['KeyF', 'כ'],
    ['KeyG', 'ע'],
    ['KeyH', 'י'],
    ['KeyJ', 'ח'],
    ['KeyK', 'ל'],
    ['KeyL', 'ך'],
    ['Semicolon', 'ף'],
    ['Quote', ','],
  ],
  [
    ['KeyZ', 'ז'],
    ['KeyX', 'ס'],
    ['KeyC', 'ב'],
    ['KeyV', 'ה'],
    ['KeyB', 'נ'],
    ['KeyN', 'מ'],
    ['KeyM', 'צ'],
    ['Comma', 'ת'],
    ['Period', 'ץ'],
    ['Slash', '.'],
  ],
];
const fingers = [
  'זרת שמאל',
  'קמיצה שמאל',
  'אמה שמאל',
  'אצבע מורה שמאל',
  'אצבע מורה ימין',
  'אמה ימין',
  'קמיצה ימין',
  'זרת ימין',
  'אגודל',
];
const fingerColumns = [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7];
const keys = new Map(
  rows.flatMap((row) =>
    row.map(([code, letter], column) => [code, { letter, finger: fingerColumns[column] }]),
  ),
);
keys.set('Space', { letter: ' ', finger: 8 });
const byLetter = new Map([...keys].map(([code, key]) => [key.letter, { ...key, code }]));
const homeKeys = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'];
const stages = [
  {
    name: 'שני מקשי העוגן',
    letters: 'כח',
    tip: 'מצאי במישוש את הבליטות על כ ועל ח (F ו־J). הניחי עליהן את האצבעות המורות, שמאל על כ וימין על ח. השאירי את האגודלים מעל הרווח.',
    words: 'כח חכ ככ חח כחכ חכח ככח חחכ',
    checks: ['כח חכח ככח חחכ', 'חחכ כחכ חכ ככח', 'ככח חחכ כחכ חכח', 'חכח ככח חכ כחכ'],
  },
  {
    name: 'שורת הבית',
    letters: 'שדגעליךף',
    tip: 'השאירי את האצבעות המורות על כ ועל ח. שלוש האצבעות האחרות בשמאל נחות על ג, ד, ש ובימין על ל, ך, ף. המורות נשלחות גם אל ע ו־י וחוזרות לעוגנים.',
    words: 'שיש שלג דג ילד לחש יד גיל כד שייך כיף עף',
    checks: ['גיל של ילד', 'דג עף שלג', 'יד על כד', 'דף של גיל', 'לחש של ילד', 'שייך לך'],
  },
  {
    name: 'למעלה ביד שמאל',
    letters: 'קרא',
    tip: 'מעל שורת הבית מחכים ק, ר ו־א. האמה מגיעה אל ק, והאצבע המורה אל ר ואל א. אחרי כל הקשה חזרי לשורת הבית.',
    words: 'קרא ארג רקע אש קרח ראש דלק אדיר קרקע קיר',
    checks: ['קיר של קרח', 'ראש רגיל', 'גיל קרא שיר', 'איש על קרקע', 'קרח על קיר'],
  },
  {
    name: 'למעלה ביד ימין',
    letters: 'טוןםפ',
    tip: 'המורה הימנית מגיעה אל ט ואל ו. האמה עולה אל ן, הקמיצה אל ם והזרת אל פ. בסוף כל מילה מצאי שוב את הבליטה על ח.',
    words: 'אור עולם טיל חלון דופן אופק קטן יום פן שלום',
    checks: ['טיל קטן עף', 'אור על חלון', 'אור על קרח', 'ים שקט וקר', 'פיל ליד חלון', 'אופק רחוק'],
  },
  {
    name: 'למטה ביד שמאל',
    letters: 'זסבהנ',
    tip: 'רדי משורת הבית אל ז עם הזרת, אל ס עם הקמיצה ואל ב עם האמה. המורה נעה אל ה ואל נ. השאירי את שאר האצבעות קרוב לעוגנים.',
    words: 'זהב סהר נוגה בניין נבון סבון בסיס ברק זוהר',
    checks: ['סהר זוהר בשחור', 'נוגה עברה באופק', 'ענן זהב נראה', 'זה הרגע להביט', 'בסיס על הירח'],
  },
  {
    name: 'למטה ביד ימין',
    letters: 'מצתץ',
    tip: 'המורה הימנית יורדת אל מ ואל צ. האמה פוגשת את ת והקמיצה את ץ. הרימי את המבט מן הידיים ומצאי את האות הבאה על המסך.',
    words: 'מסלול צומת תצפית חמצן ניצוץ ארץ חללית מצפן תחנה מכתש',
    checks: [
      'ניצוץ כתום מעל הארץ',
      'מצפן קטן בתוך תא',
      'מסלול קצר אל התחנה',
      'חמצן מחכה בחללית',
      'צוות התצפית ממריא',
    ],
  },
  {
    name: 'סופיות וסימני פיסוק',
    letters: 'ךםןףץ,.',
    tip: 'הקלידי מילים שבהן כ הופכת ל־ך ומ הופכת ל־ם בסוף המילה. פסיק נמצא מימין ל־ף ונקודה מימין ל־ץ. הקישי על שניהם בזרת ימין.',
    words: 'כוכב כוכביך מים שמים מגן ענן כנף מדף קצה קץ',
    checks: [
      'המסך דלק, והצוות חייך.',
      'בקצה הענף, עלה מנצנץ.',
      'מעל הים, ענן לבן עף.',
      'בתוך המדף, מצפן קטן.',
      'כולם כאן, ואפשר לצאת.',
    ],
  },
  {
    name: 'יומן טיסה עצמאי',
    letters: '',
    tip: 'העתיקי שלושה קטעים מיומן הטיסה בלי מפת מקשים ובלי רמזי אצבעות. הביטי בטקסט ושמרי על קצב נוח. יעד הדיוק הוא 95%.',
    words: 'תחנת המחקר שוב קלטה אות מן החללית. הלילה בהיר ואפשר לראות היטב את פני הירח.',
    checks: [
      'לפני הזריחה פתחנו את חלון התא. באופק הופיע כוכב כחול, ובמרכזו פס דק של אור.',
      'הטייסת סגרה את הדלת והביטה במפה. המסלול עבר בין שני ירחים והסתיים ליד תחנת מחקר.',
      'ניצוץ ירוק חלף ליד החלון. דנה שלפה מחברת, ציירה את מסלולו וכתבה את שעת התצפית.',
      'על אדמת הירח גילינו סלע קטן. כשהרמנו אותו, גרגרי אבק נחו על קצות הכפפות.',
      'המצפן חזר לפעול עם שחר. הצוות כיוון את האנטנה אל הארץ ושלח ברכה קצרה הביתה.',
      'באמצע הדרך עצרנו ליד טבעת של קרח. פנס אחד האיר את השביל, ופנס שני נשאר בתא.',
      'בקצה המדף חיכתה מפה מקופלת. הקווים הובילו אל מצוק, ומעבר לו השתרע מישור כסוף.',
      'בלילה האחרון ישבנו ליד החלון. ראינו שלוש נקודות אור ורשמנו אותן ביומן הטיסה.',
    ],
  },
];
const finalPractice = [
  'מן החלון נשקף כוכב לבן. האור חזר מן הקרח והאיר את לוח הבקרה.',
  'הגענו לתחנה עם בוקר. צוות המחקר פתח את הדלת והזמין אותנו פנימה.',
  'מעל ההר ריחף ענן של אבק. שלחנו גשושית לבדוק אותו וחיכינו לתשובה.',
];
const symbols = {
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1M8 15h8"/>',
  flag: '<path d="M5 21V4m0 1c5-4 9 4 15 0v10c-5 4-10-4-15 0"/>',
  aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  arrow: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="2.5"/>',
  pause: '<path d="M8 5v14m8-14v14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
const icon = (key) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  symbols[key] +
  '</svg>';
const integer = (n) => Number.isSafeInteger(n) && n >= 0;
const shuffled = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function chooseLines(stage, mode, weak, previous = []) {
  const lesson = stages[stage];
  if (mode === 'check') {
    const candidates = shuffled(lesson.checks);
    const fresh = [
      ...candidates.filter((s) => !previous.includes(s)),
      ...candidates.filter((s) => previous.includes(s)),
    ];
    if (stage === 7) return fresh.slice(0, 3);
    const selected = fresh.slice(0, 2);
    // Cover every newly introduced position even when a randomized word sample omits it.
    const missing = [...lesson.letters].filter((letter) => !selected.join('').includes(letter));
    if (missing.length) selected.unshift(shuffled(missing).join(' '));
    return selected;
  }
  if (stage === 7) return shuffled(finalPractice);
  const letters = shuffled([...lesson.letters]);
  const tricky = Object.keys(weak)
    .filter((l) => l !== ' ' && stages.slice(0, stage + 1).some((s) => s.letters.includes(l)))
    .sort((a, b) => weak[b] - weak[a])
    .slice(0, 2);
  const warmup = [...letters, ...tricky].join(' ');
  const words = shuffled(lesson.words.split(' '));
  return [warmup, words.slice(0, 4).join(' '), words.slice(4, 8).join(' ')];
}
function validRun(run) {
  if (!run || !integer(run.stage) || !stages[run.stage] || !['check', 'practice'].includes(run.mode))
    return false;
  if (
    !Array.isArray(run.lines) ||
    run.lines.length < 1 ||
    run.lines.length > 4 ||
    !run.lines.every(
      (l) =>
        typeof l === 'string' && l.length && l.length <= 180 && [...l].every((c) => byLetter.has(c)),
    )
  )
    return false;
  return (
    integer(run.line) &&
    run.line < run.lines.length &&
    integer(run.pos) &&
    run.pos < run.lines[run.line].length &&
    integer(run.errors) &&
    Number.isFinite(run.ms) &&
    run.ms >= 0 &&
    integer(run.touchCount)
  );
}
function keyboardMarkup() {
  return (
    '<div class="ty-kb" role="img" aria-label="מפת המקלדת העברית במבט מלמעלה">' +
    rows
      .map(
        (row, i) =>
          '<div class="ty-row ty-r' +
          i +
          '">' +
          row
            .map(
              ([code, char]) =>
                '<span class="ty-key' +
                (homeKeys.includes(code) ? ' ty-homekey' : '') +
                '" data-key="' +
                code +
                '"><small>' +
                ({ Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' }[code] ||
                  code.slice(-1)) +
                '</small><b>' +
                char +
                '</b>' +
                (['KeyF', 'KeyJ'].includes(code) ? '<i></i>' : '') +
                '</span>',
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '<div class="ty-row"><span class="ty-space ty-key" data-key="Space">רווח</span></div></div>'
  );
}
const pressedSoFar = (run) =>
  run.lines.slice(0, run.line).reduce((sum, s) => sum + s.length, 0) + run.pos;
const totalChars = (run) => run.lines.reduce((sum, s) => sum + s.length, 0);
const threshold = (stage) => (stage === 7 ? 95 : 90);

export function mountTyping(root, api) {
  const stored = api.load() || {};
  const passed = Array.isArray(stored.passed)
    ? [...new Set(stored.passed.filter((n) => integer(n) && n < stages.length))]
    : [];
  const weak = Object.fromEntries(
    Object.entries(stored.weak || {}).filter(([k, v]) => byLetter.has(k) && integer(v) && v > 0),
  );
  const checks = Array.isArray(stored.checks)
    ? stored.checks
        .slice(0, stages.length)
        .map((v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string') : []))
    : [];
  let best = Number.isFinite(stored.best) && stored.best > 0 ? Math.round(stored.best) : 0;
  let run = validRun(stored.run) ? stored.run : null;
  const nextStation = () => {
    const n = stages.findIndex((_, i) => !passed.includes(i));
    return n < 0 ? 7 : n;
  };
  let selected =
    run?.stage ??
    (integer(stored.selected) && stages[stored.selected] ? stored.selected : nextStation());
  let screen = run ? 'paused' : 'ready';
  let lastTick = null,
    result = null,
    notice = '',
    flashTimer = 0;
  let hints = stored.hints !== false;
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const q = (s) => root.querySelector(s);
  function save() {
    api.save({
      version: 1,
      completed: passed.length,
      level: nextStation() + 1,
      passed,
      selected,
      best,
      weak,
      checks,
      hints,
      run,
    });
  }
  function accountTime() {
    if (lastTick === null || !run) return;
    const now = performance.now();
    run.ms += now - lastTick;
    lastTick = now;
  }
  function pause(renderNow = true) {
    if (screen !== 'active') return;
    accountTime();
    lastTick = null;
    screen = 'paused';
    save();
    if (renderNow) {
      render();
      q('[data-ty="resume"]')?.focus({ preventScroll: true });
    }
  }
  function start(mode) {
    const lines = chooseLines(selected, mode, weak, checks[selected] || []);
    if (mode === 'check') checks[selected] = lines;
    run = { stage: selected, mode, lines, line: 0, pos: 0, errors: 0, ms: 0, touchCount: 0 };
    result = null;
    screen = 'active';
    lastTick = null;
    notice = '';
    save();
    render();
    q('.ty-input').focus({ preventScroll: true });
  }
  function advance(char, virtual) {
    if (!run || screen !== 'active') return;
    if (lastTick === null) lastTick = performance.now();
    accountTime();
    const expected = run.lines[run.line][run.pos];
    if (virtual) run.touchCount++;
    if (char !== expected) {
      run.errors++;
      weak[expected] = Math.min(999, (weak[expected] || 0) + 2);
      notice =
        run.mode === 'check'
          ? 'התו שונה מהתו המסומן. נסי שוב באותו מקום.'
          : 'נסי שוב את ' + (expected === ' ' ? 'מקש הרווח' : 'האות ' + expected) + '.';
      q('.ty-reader').classList.add('ty-miss');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => q('.ty-reader')?.classList.remove('ty-miss'), 200);
    } else {
      if (weak[expected]) {
        weak[expected]--;
        if (!weak[expected]) delete weak[expected];
      }
      run.pos++;
      notice = '';
      if (run.pos === run.lines[run.line].length) {
        run.pos = 0;
        run.line++;
      }
      if (run.line === run.lines.length) {
        finish();
        return;
      }
    }
    save();
    refresh();
  }
  function finish() {
    accountTime();
    const size = totalChars(run);
    const accuracy = Math.round((size * 1000) / (size + run.errors)) / 10;
    const wpm = Math.round(size / 5 / (Math.max(1000, run.ms) / 60000));
    const check = run.mode === 'check';
    const hardware = run.touchCount === 0;
    const success = check && hardware && (size * 100) / (size + run.errors) >= threshold(selected);
    if (success && !passed.includes(selected)) passed.push(selected);
    if (success) best = Math.max(best, wpm);
    result = { accuracy, wpm, check, success, hardware, errors: run.errors, size };
    run = null;
    lastTick = null;
    screen = 'result';
    save();
    render();
    q('.ty-result-title').focus({ preventScroll: true });
  }
  function sessionMarkup() {
    const stage = stages[selected];
    if (screen === 'result') {
      const r = result;
      const title = r.success
        ? selected === 7
          ? 'יומן הטיסה הושלם'
          : 'התחנה הושלמה!'
        : r.check
          ? 'דוח טיסת מבחן'
          : 'האימון הושלם!';
      const message = r.success
        ? selected === 7
          ? 'הקלדת שלושה קטעים חדשים במקלדת, ללא מפת מקשים.'
          : 'הצלחת להקליד את השידור העצמאי.'
        : !r.check
          ? 'עכשיו תוכלי לנסות שידור חדש בלי מפת מקשים.'
          : !r.hardware
            ? 'סיימת את הקטע בהקלדת מסך. להשלמת התחנה, בצעי את השידור העצמאי במקלדת פיזית.'
            : 'יעד הדיוק לתחנה הוא ' +
              threshold(selected) +
              '%. חזרי על המקשים שהיו מאתגרים ונסי טקסט אחר.';
      return (
        '<div class="ty-result"><span class="ty-result-icon">' +
        icon(r.success ? 'flag' : 'aim') +
        '</span><h2 class="ty-result-title" tabindex="-1">' +
        title +
        '</h2><p>' +
        message +
        '</p><div class="ty-scores"><div><b>' +
        r.accuracy +
        '%</b><span>דיוק</span></div><div><b>' +
        r.wpm +
        '</b><span>מילים לדקה</span></div><div><b>' +
        r.errors +
        '</b><span>הקשות לתיקון</span></div></div><div class="ty-controls">' +
        (r.success && passed.length < 8
          ? button('next', 'לתחנה הבאה', true)
          : button('check', 'שידור עצמאי חדש', true)) +
        button('practice', 'אימון נוסף') +
        '</div></div>'
      );
    }
    if (screen === 'paused') {
      return (
        '<div class="ty-pause-card"><div class="ty-result-icon">' +
        icon('pause') +
        '</div><h2>הטיסה בהפסקה</h2><p>כשתחזרי, תמשיכי מהתו שבו עצרת.</p><div class="ty-controls">' +
        button('resume', 'חזרה להקלדה', true) +
        button('restart', 'חזרה לתדריך') +
        '</div></div>'
      );
    }
    if (screen === 'active') {
      return (
        '<div class="ty-session-head"><div><span class="ty-sectionlabel">' +
        (run.mode === 'check' ? 'שידור עצמאי' : 'אימון מודרך') +
        '</span><h2>' +
        stage.name +
        '</h2></div>' +
        button('pause', 'הפסקה', false, 'pause') +
        '</div><div class="ty-meter"><span></span></div><div class="ty-live-meta"><span class="ty-line-count"></span><span class="ty-keycount"></span></div><div class="ty-reader" dir="rtl" aria-hidden="true"></div><div class="ty-capture"><label for="ty-capture">שדה ההקלדה</label><input id="ty-capture" class="ty-input" type="text" inputmode="text" lang="he" dir="rtl" autocorrect="off" autocapitalize="off" spellcheck="false" autocomplete="off" placeholder="הקלידי כאן" aria-describedby="ty-readout"></div><div class="ty-sr" id="ty-readout" aria-live="polite"></div><div class="ty-feedback" role="status"></div>'
      );
    }
    return (
      '<div class="ty-session-head"><div><span class="ty-sectionlabel">תדריך טיסה · תחנה ' +
      (selected + 1) +
      '</span><h2>' +
      stage.name +
      '</h2></div><span class="ty-symbol">' +
      icon('keyboard') +
      '</span></div><p class="ty-tip">' +
      stage.tip +
      '</p><div class="ty-ready-letters" aria-label="המקשים בתחנה">' +
      (stage.letters
        ? [...stage.letters].map((c) => '<b>' + c + '</b>').join('')
        : '<span>שלושה קטעים חדשים · יעד דיוק 95%</span>') +
      '</div><div class="ty-controls">' +
      button('practice', 'לתרגול מודרך', true, 'arrow') +
      button('check', 'לשידור עצמאי', false, 'flag') +
      '</div>'
    );
  }
  function button(action, label, primary = false, svg = '') {
    return (
      '<button type="button" data-ty="' +
      action +
      '" class="ty-btn' +
      (primary ? ' ty-primary' : '') +
      '">' +
      (svg ? icon(svg) : '') +
      label +
      '</button>'
    );
  }
  function render() {
    const showBoard = screen === 'ready' || (screen === 'active' && run?.mode === 'practice');
    root.innerHTML =
      '<section class="ty-lab" lang="he" dir="rtl"><header class="ty-head"><div><h1>תא הטייס</h1><p>כאן תלמדי הקלדה עיוורת בעברית, מהמקשים הראשונים ועד ליומן טיסה שלם.</p></div><div class="ty-flight-progress"><span>' +
      icon('flag') +
      ' תחנות שהושלמו</span><b><bdi>' +
      passed.length +
      ' / 8</bdi></b></div></header><div class="ty-layout"><div class="ty-main"><section class="ty-console">' +
      sessionMarkup() +
      '</section>' +
      (showBoard
        ? '<section class="ty-board"><div class="ty-board-head"><h3>' +
          icon('keyboard') +
          ' מפת המקלדת</h3>' +
          (screen === 'active'
            ? button('hints', hints ? 'הסתרת המפה' : 'הצגת המפה', false, 'eye')
            : '') +
          '</div>' +
          (screen === 'ready' || hints ? keyboardMarkup() : '') +
          '<p class="ty-hint">' +
          (screen === 'ready'
            ? 'שורת הבית מסומנת בסגול. המשחק מזהה את מיקום המקשים גם כשהמחשב באנגלית.'
            : hints
              ? ''
              : 'השאירי את המבט על שורת הטקסט.') +
          '</p></section>'
        : '') +
      '</div><aside class="ty-route"><h2>' +
      icon('flag') +
      ' מסלול הטיסה</h2><ol>' +
      stages
        .map(
          (s, i) =>
            '<li><button type="button" data-stage="' +
            i +
            '" ' +
            (selected === i ? 'aria-current="step" ' : '') +
            (screen === 'active' || screen === 'paused' ? 'disabled ' : '') +
            '><span class="ty-stop' +
            (passed.includes(i) ? ' ty-passed' : '') +
            '">' +
            (passed.includes(i) ? icon('check') : String(i + 1)) +
            '</span><span>' +
            s.name +
            '</span></button></li>',
        )
        .join('') +
      '</ol><div class="ty-route-note">שידור עצמאי עובר בדיוק של 90%. ביומן הטיסה היעד עולה ל־95%.</div></aside></div><details class="ty-guide"><summary>איך תתאמני ותעקבי אחרי ההתקדמות שלך?</summary><p>שבי בנוחות, הניחי את האצבעות על שורת הבית והביטי במסך. במקלדת פיזית המשחק קורא את מיקום המקשים בפריסה העברית גם כששפת המחשב אנגלית. האגודל מקיש רווח.</p><p>באימון מופיעה האצבע המתאימה לתו הבא. בשידור עצמאי המפה נעלמת ומופיע טקסט חדש. הקשה שגויה משאירה את הסמן במקום. הקישי על האות הנכונה והמשיכי. כל טעות נכללת בחישוב הדיוק. לתרגול בטלפון בחרי עברית במקלדת המכשיר.</p><p>הקצב מחושב לפי חמש הקשות נכונות למילה, מרגע ההקשה הראשונה ובניכוי הפסקות. שידור עצמאי במקלדת פיזית מסמן תחנה כהושלמה. אפשר לחזור לכל תחנה לפי הצורך.</p></details></section>';
    if (screen === 'active') refresh();
  }
  function refresh() {
    const line = run.lines[run.line],
      pos = run.pos,
      char = line[pos],
      key = byLetter.get(char);
    const reader = q('.ty-reader');
    reader.replaceChildren();
    let index = 0;
    for (const [i, word] of line.split(' ').entries()) {
      if (i) {
        appendChar(reader, ' ', index++);
      }
      const group = document.createElement('span');
      group.className = 'ty-word';
      reader.append(group);
      for (const c of word) appendChar(group, c, index++);
    }
    function appendChar(parent, c, n) {
      const span = document.createElement('span');
      span.textContent = c === ' ' ? (n === pos ? '·' : '\u00a0') : c;
      span.className =
        'ty-char' +
        (c === ' ' ? ' ty-gap' : '') +
        (n === pos ? ' ty-current' : n < pos ? ' ty-correct' : '');
      parent.append(span);
    }
    q('.ty-meter span').style.width = (pressedSoFar(run) / totalChars(run)) * 100 + '%';
    q('.ty-line-count').textContent = 'קטע ' + (run.line + 1) + ' מתוך ' + run.lines.length;
    q('.ty-keycount').innerHTML =
      '<bdi dir="ltr">' + pressedSoFar(run) + ' / ' + totalChars(run) + '</bdi> הקשות';
    const spoken = 'הטקסט להקלדה: ' + line;
    if (q('#ty-readout').textContent !== spoken) q('#ty-readout').textContent = spoken;
    const feedback = q('.ty-feedback');
    const msg = notice || (char === ' ' ? 'רווח בין המילים' : '');
    if (feedback.textContent !== msg) feedback.textContent = msg;
    root.querySelectorAll('.ty-key.ty-target').forEach((k) => k.classList.remove('ty-target'));
    if (run.mode === 'practice' && hints) {
      q('[data-key="' + key.code + '"]')?.classList.add('ty-target');
      q('.ty-hint').textContent =
        char === ' ' ? 'מקש הרווח · אגודל' : char + ' · ' + fingers[key.finger];
    }
  }
  function handleKey(e) {
    if (
      screen !== 'active' ||
      !e.target.matches('.ty-input') ||
      e.isComposing ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey
    )
      return;
    if (e.key === 'Escape') {
      e.preventDefault();
      pause();
      return;
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      return;
    }
    if (e.key === 'Tab' || e.key === 'Enter') return;
    const physical = keys.get(e.code);
    if (e.repeat) {
      e.preventDefault();
      return;
    }
    if (physical && !e.shiftKey) {
      e.preventDefault();
      advance(physical.letter, false);
    } else if (e.code && e.code !== 'Unidentified' && e.key.length === 1) {
      e.preventDefault();
      advance(e.key, false);
    }
  }
  root.addEventListener('keydown', handleKey, options);
  root.addEventListener(
    'paste',
    (e) => {
      if (e.target.matches('.ty-input')) {
        e.preventDefault();
        q('.ty-feedback').textContent = 'הקלידי כל תו בנפרד.';
      }
    },
    options,
  );
  root.addEventListener(
    'drop',
    (e) => {
      if (e.target.matches('.ty-input')) e.preventDefault();
    },
    options,
  );
  root.addEventListener(
    'input',
    (e) => {
      if (!e.target.matches('.ty-input') || screen !== 'active' || e.isComposing) return;
      const text = e.target.value;
      e.target.value = '';
      if ([...text].length === 1) advance(text, true);
    },
    options,
  );
  root.addEventListener(
    'click',
    (e) => {
      const step = e.target.closest('[data-stage]');
      if (step && screen !== 'active' && screen !== 'paused') {
        selected = Number(step.dataset.stage);
        screen = 'ready';
        result = null;
        save();
        render();
        q('[data-ty="practice"]').focus({ preventScroll: true });
        return;
      }
      const b = e.target.closest('[data-ty]');
      const action = b?.dataset.ty;
      if (action === 'practice' || action === 'check') start(action);
      else if (action === 'pause') pause();
      else if (action === 'resume') {
        screen = 'active';
        lastTick = null;
        notice = '';
        render();
        q('.ty-input').focus({ preventScroll: true });
      } else if (action === 'restart' || action === 'next') {
        if (action === 'next') selected = nextStation();
        run = null;
        screen = 'ready';
        save();
        render();
        q('[data-ty="practice"]').focus({ preventScroll: true });
      } else if (action === 'hints') {
        hints = !hints;
        save();
        render();
        q('.ty-input').focus({ preventScroll: true });
      } else if (screen === 'active' && e.target.closest('.ty-reader,.ty-kb'))
        q('.ty-input').focus({ preventScroll: true });
    },
    options,
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    options,
  );
  window.addEventListener('blur', () => pause(), options);
  window.addEventListener('pagehide', () => pause(false), options);
  render();
  return () => {
    abort.abort();
    clearTimeout(flashTimer);
    pause(false);
  };
}
