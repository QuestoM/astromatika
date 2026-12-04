import { secretSlot } from './secrets-catalog.js';
import { typingVoice } from './station-narration.js';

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
    messages: [
      'כח חכ כח',
      'חח ככ חח',
      'ככח חכח ככ',
      'חכח כחכ חח',
      'כחכ חכח כח',
      'חכ ככח חכ',
    ],
    checks: ['כח חכח ככח חחכ', 'חחכ כחכ חכ ככח', 'ככח חחכ כחכ חכח', 'חכח ככח חכ כחכ'],
  },
  {
    name: 'שורת הבית',
    letters: 'שדגעליךף',
    tip: 'השאירי את האצבעות המורות על כ ועל ח. שלוש האצבעות האחרות בשמאל נחות על ג, ד, ש ובימין על ל, ך, ף. המורות נשלחות גם אל ע ו־י וחוזרות לעוגנים.',
    words: 'שיש שלג דג ילד לחש יד גיל כד שייך כיף עף',
    messages: [
      'גיל דג דג',
      'גלש על שלג',
      'יש דג על שיש',
      'יש לך דף',
      'גיל לחש לשי',
      'שלג על גג',
    ],
    checks: ['גיל של ילד', 'דג עף שלג', 'יד על כד', 'דף של גיל', 'לחש של ילד', 'שייך לך'],
  },
  {
    name: 'למעלה ביד שמאל',
    letters: 'קרא',
    tip: 'מעל שורת הבית מחכים ק, ר ו־א. האמה מגיעה אל ק, והאצבע המורה אל ר ואל א. אחרי כל הקשה חזרי לשורת הבית.',
    words: 'קרא ארג רקע אש קרח ראש דלק אדיר קרקע קיר',
    messages: [
      'רק גיל קרא',
      'יש קרח על גג',
      'קרא שיר לגיל',
      'איש שר שיר',
      'שיר על קרח',
      'רגע של אש',
    ],
    checks: ['קיר של קרח', 'ראש רגיל', 'גיל קרא שיר', 'איש על קרקע', 'קרח על קיר'],
  },
  {
    name: 'למעלה ביד ימין',
    letters: 'טוןםפ',
    tip: 'המורה הימנית מגיעה אל ט ואל ו. האמה עולה אל ן, הקמיצה אל ם והזרת אל פ. בסוף כל מילה מצאי שוב את הבליטה על ח.',
    words: 'אור עולם טיל חלון דופן אופק קטן יום פן שלום',
    messages: [
      'יש אור רחוק',
      'טיל חלף ליד ירח',
      'רוח ליד חלון',
      'שיר על טיל',
      'פיל ליד קיר',
      'אור ירוק',
    ],
    checks: ['טיל קטן עף', 'אור על חלון', 'אור על קרח', 'ים שקט וקר', 'פיל ליד חלון', 'אופק רחוק'],
  },
  {
    name: 'למטה ביד שמאל',
    letters: 'זסבהנ',
    tip: 'רדי משורת הבית אל ז עם הזרת, אל ס עם הקמיצה ואל ב עם האמה. המורה נעה אל ה ואל נ. השאירי את שאר האצבעות קרוב לעוגנים.',
    words: 'זהב סהר נוגה בניין נבון סבון בסיס ברק זוהר',
    messages: [
      'זהב בהר',
      'הסהר נראה היטב',
      'הנה סוס לבן',
      'חלון בהיר באופק',
      'ענן קטן עבר',
      'ברק זהר לרגע',
    ],
    checks: ['סהר זוהר בשחור', 'נוגה עברה באופק', 'ענן זהב נראה', 'זה הרגע להביט', 'בסיס על הירח'],
  },
  {
    name: 'למטה ביד ימין',
    letters: 'מצתץ',
    tip: 'המורה הימנית יורדת אל מ ואל צ. האמה פוגשת את ת והקמיצה את ץ. הרימי את המבט מן הידיים ומצאי את האות הבאה על המסך.',
    words: 'מסלול צומת תצפית חמצן ניצוץ ארץ חללית מצפן תחנה מכתש',
    messages: [
      'מצפן מצביע צפונה',
      'מי מצא ניצוץ',
      'הצוות חצה גשר',
      'מצלמה צילמה כוכב',
      'צאי אל המרפסת',
      'מפת הירח מוכנה',
    ],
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
    messages: [
      'המפה נפתחה, הדרך קצרה.',
      'כנף כסופה, ענף זהוב.',
      'הכוכב נצנץ, המסך נדלק.',
      'הענן חלף, השמים בהירים.',
      'הצוות התכונן, המנוע שקט.',
      'המגדל הבהב, השער נפתח.',
    ],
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
const shortCues = [
  'הרגישי את הבליטות על כ ועל ח.',
  'הניחי ארבע אצבעות בכל צד של שורת הבית.',
  'עלי ביד שמאל וחזרי אל כ.',
  'עלי ביד ימין וחזרי אל ח.',
  'רדי ביד שמאל וחזרי אל כ.',
  'רדי ביד ימין וחזרי אל ח.',
  'חפשי גם סופיות וסימני פיסוק.',
  'הביטי בשורה והקלידי כל תו.',
];
const finalPractice = [
  'מן החלון נשקף כוכב לבן. האור חזר מן הקרח והאיר את לוח הבקרה.',
  'הגענו לתחנה עם בוקר. צוות המחקר פתח את הדלת והזמין אותנו פנימה.',
  'מעל ההר ריחף ענן של אבק. שלחנו גשושית לבדוק אותו וחיכינו לתשובה.',
  'בתוך שקית הדגימות נצנץ גרגר כחול. הנחנו אותו תחת העדשה וציירנו מה ראינו.',
  'ליד הגשר מצאנו עקבות קטנות באבק. הן הובילו עד לגלגלי הרובוט שלנו.',
  'קיבלנו הודעה מהצוות שעל ההר. סימנו על המפה את המקום שבו ניפגש.',
  'כשהאור בתא כבה, ראינו יותר כוכבים בחלון. ספרנו אותם יחד עד שהירח עלה.',
  'מצאנו למי שייכת הכפפה הצהובה. הטכנאית חייכה וחזרה לתקן את האנטנה.',
  'בכיס החליפה חיכה זרע זעיר. טמנו אותו בחממה וסימנו את היום ביומן.',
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
export { stages as typingStages };

export function chooseLines(stage, mode, weak, previous = []) {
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
  if (stage === 7) return shuffled(finalPractice).slice(0, 3);
  const letters = shuffled([...lesson.letters]);
  const tricky = Object.keys(weak)
    .filter((l) => l !== ' ' && stages.slice(0, stage + 1).some((s) => s.letters.includes(l)))
    .sort((a, b) => weak[b] - weak[a])
    .slice(0, 2);
  const warmup = [...letters, ...tricky].join(' ');
  // Revisit a difficult key in a word, then in a message. Shuffle tied items for replay.
  const containsTricky = (text) => tricky.some((letter) => text.includes(letter));
  const practiceItems = (list) =>
    shuffled(list).sort((a, b) => Number(containsTricky(b)) - Number(containsTricky(a)));
  const words = practiceItems(lesson.words.split(' ')).slice(0, 4);
  return [warmup, words.join(' '), practiceItems(lesson.messages)[0]];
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
  const previousCompleted = integer(stored.completed) ? Math.min(stages.length, stored.completed) : 0;
  const previousPractice = Array.isArray(stored.practiced) ? stored.practiced : [];
  const practiced = [...new Set([...passed, ...previousPractice.filter((n) => integer(n) && n < stages.length)])];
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
  const nextPractice = () => stages.findIndex((_, i) => !practiced.includes(i));
  let selected =
    run?.stage ??
    (integer(stored.selected) && stages[stored.selected] ? stored.selected : nextStation());
  let screen = run ? 'paused' : 'ready';
  let encounter = 0;
  let lastTick = null,
    result = null,
    notice = '',
    flashTimer = 0;
  let hints = stored.hints !== false;
  let page = 'flight',
    stationPage = Math.floor(selected / 4),
    guidePage = 0;
  const guide = [
    [
      'מקשי העוגן',
      'מצאי את הבליטות על כ ועל ח במישוש. האצבעות המורות נחות עליהן, ושני האגודלים קרובים למקש הרווח.',
    ],
    [
      'מבט על הטקסט',
      'הביטי בשידור, לא בידיים. המפה מראה את המקש הבא ואת האצבע שמגיעה אליו. עם הזמן תוכלי להסתיר אותה.',
    ],
    [
      'בחירת מקלדת',
      'במקלדת פיזית המשחק מזהה את מיקום המקשים גם כשהמחשב באנגלית. בטלפון בחרי במקלדת עברית. הקלדת מסך זמינה לתרגול.',
    ],
    [
      'דיוק לפני מהירות',
      'הקשה שגויה משאירה את הסמן במקום ונספרת בחישוב הדיוק. הקצב מחושב לפי חמש הקשות נכונות למילה, בניכוי הפסקות.',
    ],
    [
      'שידור עצמאי',
      'להשלמת תחנה, הקלידי טקסט חדש במקלדת פיזית בלי מפה. יעד הדיוק הוא 90%, וביומן הטיסה האחרון 95%.',
    ],
  ];
  root.classList.add('ty-host');
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const q = (s) => root.querySelector(s);
  function save() {
    api.save({
      version: 1,
      completed: Math.max(previousCompleted, passed.length),
      level: nextStation() + 1,
      passed,
      practiced,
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
    page = 'flight';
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
          ? 'נסי שוב באותו מקום.'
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
    if (!practiced.includes(selected)) practiced.push(selected);
    practiced.sort((a, b) => a - b);
    if (success && !passed.includes(selected)) passed.push(selected);
    if (success) best = Math.max(best, wpm);
    result = { accuracy, wpm, check, success, hardware, errors: run.errors, size };
    run = null;
    lastTick = null;
    screen = 'result';
    encounter++;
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
      let nextAction = button('check', 'שידור עצמאי', true, 'flag');
      if (!r.hardware) {
        nextAction = nextPractice() >= 0
          ? button('next-practice', 'לאימון הבא', true, 'arrow')
          : button('stations', 'למפת התחנות', true, 'flag');
      } else if (r.success) {
        nextAction = passed.length < stages.length
          ? button('next', 'לתחנה הבאה', true, 'arrow')
          : button('stations', 'למפת התחנות', true, 'flag');
      }
      const message = r.success
        ? 'השידור הגיע.'
        : !r.check
          ? 'האימון נרשם במפת התחנות.'
          : !r.hardware
            ? 'תרגול המסך נרשם. את מבחן התחנה משלימים במקלדת פיזית.'
            : 'היעד הוא ' + threshold(selected) + '% דיוק. ננסה שוב.';
      return (
        '<div class="ty-result"><span class="ty-result-icon">' +
        icon(r.success ? 'flag' : 'aim') +
        '</span><h2 class="ty-result-title" tabindex="-1">' +
        title +
        '</h2><p>' +
        message +
        '</p><div class="ty-scores"><div><b>' +
        r.accuracy +
        '%</b><span>דיוק</span></div></div><div class="ty-controls">' +
        nextAction +
        (r.success || !r.check ? '<middot-invitation data-mid-slot="skills" data-mid-context="' + (r.check ? 'after-round' : 'after-help') + '" data-mid-return="#typing"></middot-invitation>' : '') +
        '</div></div>'
      );
    }
    if (screen === 'paused') {
      return (
        '<div class="ty-pause-card"><div class="ty-result-icon">' +
        icon('pause') +
        '</div><h2>הטיסה בהפסקה</h2><p>המקום שלך שמור.</p><div class="ty-controls">' +
        button('resume', 'חזרה להקלדה', true) +
        '</div></div>'
      );
    }
    if (screen === 'active') {
      return (
        '<div class="ty-session-head"><div><span class="ty-sectionlabel">' +
        (run.mode === 'check' ? 'שידור עצמאי' : stage.name) +
        '</span><h2>' +
        'הקלידי את השורה' +
        '</h2></div>' +
        button('pause', 'הפסקה', false, 'pause') +
        '</div><div class="ty-meter"><span></span></div><div class="ty-live-meta"><span class="ty-line-count"></span><span class="ty-keycount ty-sr"></span></div><div class="ty-reader" dir="rtl" aria-hidden="true"></div><div class="ty-capture"><label class="ty-sr" for="ty-capture">שדה ההקלדה</label><input id="ty-capture" class="ty-input" type="text" inputmode="text" lang="he" dir="rtl" autocorrect="off" autocapitalize="off" spellcheck="false" autocomplete="off" placeholder="הקלידי כאן" aria-describedby="ty-readout"></div><div class="ty-sr" id="ty-readout" aria-live="polite"></div><div class="ty-feedback" role="status"></div>'
      );
    }
    return (
      '<div class="ty-session-head"><div><span class="ty-sectionlabel">תחנה ' +
      (selected + 1) +
      '</span><h2>' +
      stage.name +
      '</h2></div><span class="ty-symbol">' +
      icon('keyboard') +
      '</span></div><p class="ty-tip">' +
      shortCues[selected] +
      '</p><div class="ty-ready-letters" aria-label="המקשים בתחנה">' +
      (stage.letters
        ? [...stage.letters].map((c) => '<b>' + c + '</b>').join('')
        : '<span>שלושה קטעים חדשים · יעד דיוק 95%</span>') +
      '</div><div class="ty-ready-preview">' +
      keyboardMarkup() +
      '</div><div class="ty-controls">' +
      button('practice', 'מתחילות להקליד', true, 'keyboard') +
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
  function topBar() {
    const actions =
      page !== 'flight'
        ? button('back', 'חזרה', false, 'arrow')
        : run?.mode === 'check' && screen === 'active'
          ? ''
          : button('tools', 'כלים', false, 'aim');
    return (
      '<header class="ty-head"><div class="ty-heading">' +
      (page === 'flight' && screen === 'ready' ? secretSlot('beacon-beat') : '<span class="ty-emblem">' + icon('keyboard') + '</span>') +
      '<h1>הקלדה עיוורת</h1></div><div class="ty-tools">' +
      actions +
      '</div></header>'
    );
  }
  function flightArt() {
    if (
      page === 'flight' &&
      (screen === 'ready' || (screen === 'result' && (result.success || !result.check)))
    )
      return '<aside class="ty-art ty-meeting"><div data-ty-crew></div></aside>';
    return '<aside class="ty-art"><div class="ty-static-crew"><img data-voice-speaker="roni" src="./assets/crew-roni.webp" alt=""><span><b>רוני</b><small>אלחוטנית התחנה</small></span></div></aside>';
  }
  function mapPanel() {
    return (
      '<section class="ty-board"><div class="ty-board-head"><h3>' +
      button('map', 'מפת המקשים', false, 'keyboard') +
      '</h3></div>' +
      (hints ? keyboardMarkup() : '<div class="ty-board-rest"></div>') +
      '<p class="ty-hint">' +
      (hints ? '' : 'הביטי בשורה.') +
      '</p></section>'
    );
  }
  function toolsPanel() {
    const check = run?.mode === 'check',
      idle = screen === 'ready' || screen === 'result';
    const commands = [
      ...(idle
        ? [button('stations', 'תחנות', false, 'flag'), button('check', 'שידור עצמאי', false, 'aim')]
        : []),
      ...(!check ? [button('guide', 'הדרכה', false, 'eye')] : []),
      ...(run?.mode === 'practice'
        ? [button('hints', hints ? 'הסתרת המפה' : 'הצגת המפה', false, 'keyboard')]
        : []),
      ...(screen === 'paused' ? [button('restart', 'חזרה לתדריך')] : []),
      ...(result
        ? [button('details', 'נתוני הטיסה'), button('practice', 'תרגול נוסף', false, 'keyboard')]
        : []),
    ];
    return (
      '<div class="ty-room ty-page"><section class="ty-console"><h2 class="ty-page-title" tabindex="-1">כלי הטיסה</h2><div class="ty-palette">' +
      commands.join('') +
      '</div></section>' +
      flightArt() +
      '</div>'
    );
  }
  function detailsPanel() {
    return (
      '<div class="ty-room ty-page"><section class="ty-console"><h2 class="ty-page-title" tabindex="-1">נתוני הטיסה</h2><div class="ty-scores"><div><b>' +
      result.accuracy +
      '%</b><span>דיוק</span></div><div><b>' +
      result.wpm +
      '</b><span>מילים לדקה</span></div><div><b>' +
      result.errors +
      '</b><span>הקשות לתיקון</span></div></div></section>' +
      flightArt() +
      '</div>'
    );
  }
  function pager(previous, next, index, count, noun) {
    return `<div class="ty-pager">
      <button type="button" class="ty-btn" data-ty="${previous}" ${index === 0 ? 'disabled' : ''}>הקודם</button>
      <span>${noun} ${index + 1} מתוך ${count}</span>
      <button type="button" class="ty-btn" data-ty="${next}" ${index === count - 1 ? 'disabled' : ''}>הבא</button></div>`;
  }
  function stationsPage() {
    const start = stationPage * 4;
    const list = stages
      .slice(start, start + 4)
      .map((stage, j) => {
        const i = start + j,
          complete = passed.includes(i);
        return `<button type="button" data-stage="${i}" class="ty-station" ${selected === i ? 'aria-current="step"' : ''}>
        <b class="ty-station-index">${complete ? icon('check') : String(i + 1).padStart(2, '0')}</b>
        <span><strong>${stage.name}</strong><small>${complete ? 'הושלמה' : practiced.includes(i) ? 'התאמנת כאן' : selected === i ? 'התחנה הנוכחית' : 'לתדריך התחנה'}</small></span>
        ${icon('arrow')}</button>`;
      })
      .join('');
    return `<div class="ty-room ty-page"><section class="ty-console"><div class="ty-sectionlabel">בחירת משימה</div>
      <h2 class="ty-page-title" tabindex="-1">מסלול הטיסה</h2><div class="ty-stations">${list}</div>
      ${pager('stations-prev', 'stations-next', stationPage, 2, 'עמוד')}</section>${flightArt()}</div>`;
  }
  function guidePanel() {
    const [title, copy] =
      guidePage === 0 ? [stages[selected].name, stages[selected].tip] : guide[guidePage - 1];
    return `<div class="ty-room ty-page"><section class="ty-console"><span class="ty-sectionlabel">מדריך הטייסת</span>
      <h2 class="ty-page-title" tabindex="-1">${title}</h2><p class="ty-tip">${copy}</p>
      ${pager('guide-prev', 'guide-next', guidePage, guide.length + 1, 'כרטיס')}</section>${flightArt()}</div>`;
  }
  function render() {
    const guided = screen === 'active' && run?.mode === 'practice';
    const fullMap = () => {
      const target = run?.lines[run.line]?.[run.pos];
      const key = byLetter.get(target);
      return `<section class="ty-map-page"><h2 class="ty-page-title" tabindex="-1">מפת המקלדת</h2>
        ${keyboardMarkup()}<p>${key ? (target === ' ' ? 'רווח' : target) + ' · ' + fingers[key.finger] : 'חפשי את הבליטות על כ ועל ח.'}</p></section>`;
    };
    const room =
      page === 'tools'
        ? toolsPanel()
        : page === 'details'
          ? detailsPanel()
          : page === 'stations'
            ? stationsPage()
            : page === 'guide'
              ? guidePanel()
              : page === 'map'
                ? fullMap()
                : `<div class="ty-room ty-${screen}${guided ? ' ty-guided' : screen === 'active' ? ' ty-independent' : ''}"><section class="ty-console">${sessionMarkup()}</section>
         ${guided ? mapPanel() : screen === 'active' ? '' : flightArt()}</div>`;
    root.innerHTML = `<section class="ty-lab" lang="he" dir="rtl"><div class="ty-frame">${topBar()}${room}</div></section>`;
    refreshCrew();
    if (page === 'guide' && guidePage > 0) {
      api.setNarration?.({ id: 'typing-guide-' + guidePage, text: guide[guidePage - 1][1], speaker: 'roni', auto: false });
    } else {
      api.setNarration?.(typingVoice({ page, screen, stage: selected, mode: run?.mode }));
    }
    const commands = [
      ['tools', 'כלי ההקלדה'],
      ['pause', 'הפסקה ושמירת המקום'],
      ['resume', 'המשיכי בהקלדה'],
      ['stations', 'תחנות ההקלדה'],
      ['guide', 'מדריך ההקלדה'],
      ['back', 'חזרה לתא הטייס'],
    ];
    const available = commands.flatMap(([action, label]) => {
      const control = q('[data-ty="' + action + '"]');
      return control ? [{ label, run: () => control.click() }] : [];
    });
    api.setHeaderActions?.(available);
    if (page === 'flight' && screen === 'active') refresh();
    if (page === 'flight' && screen === 'ready') {
      for (const letter of stages[selected].letters) {
        q('.ty-ready-preview [data-key="' + byLetter.get(letter).code + '"]')?.classList.add(
          'ty-target',
        );
      }
    }
    if (page === 'map' && run) {
      const key = byLetter.get(run.lines[run.line][run.pos]);
      q('[data-key="' + key.code + '"]')?.classList.add('ty-target');
    }
  }
  function refreshCrew() {
    const crew = q('[data-ty-crew]');
    if (crew)
      api.showCrew?.(
        crew,
        screen === 'result' ? 'complete' : 'welcome',
        'typing-' + screen + '-' + selected + '-' + encounter,
      );
  }
  function refresh() {
    const line = run.lines[run.line],
      pos = run.pos,
      char = line[pos],
      key = byLetter.get(char);
    const reader = q('.ty-reader');
    reader.replaceChildren();
    // Advance the reading window at word boundaries so long passages fit the cockpit.
    const maxChars = root.clientHeight <= 75
      ? Math.max(5, Math.min(12, Math.floor(reader.clientWidth / 18)))
      : reader.clientWidth < 460 ? 22 : 36;
    let from = 0,
      end = 0;
    while (end < line.length) {
      end = Math.min(line.length, from + maxChars);
      if (end < line.length) {
        const gap = line.lastIndexOf(' ', end - 1);
        if (gap >= from) end = gap + 1;
      }
      if (pos < end) break;
      from = end;
    }
    let index = from;
    for (const [i, word] of line.slice(from, end).split(' ').entries()) {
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
    const phase = run.mode === 'practice' && run.stage < 7 && run.lines.length === 3
      ? ['חימום', 'מילים', run.stage ? 'מברק לרוני' : 'קוד ההמראה'][run.line]
      : 'קטע';
    q('.ty-line-count').textContent = phase + ' · ' + (run.line + 1) + ' מתוך ' + run.lines.length;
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
      const bars =
        key.finger === 8
          ? ''
          : '<span class="ty-fingers" aria-hidden="true">' +
            fingers
              .slice(0, 8)
              .map((_, i) => '<i class="' + (i === key.finger ? 'ty-lit' : '') + '"></i>')
              .join('') +
            '</span>';
      q('.ty-hint').innerHTML =
        '<span class="ty-current-cue"><span class="ty-cue-letter">' +
        (char === ' ' ? '␣' : char) +
        '</span>' +
        bars +
        '<span>' +
        (char === ' ' ? 'אגודל · רווח' : fingers[key.finger]) +
        '</span></span>';
    }
  }
  function handleKey(e) {
    if (page !== 'flight' && e.key === 'Escape') {
      e.preventDefault();
      q('[data-ty="back"]').click();
      return;
    }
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
        encounter++;
        page = 'flight';
        screen = 'ready';
        result = null;
        save();
        render();
        q('[data-ty="practice"]').focus({ preventScroll: true });
        return;
      }
      const b = e.target.closest('[data-ty]');
      const action = b?.dataset.ty;
      if (['tools', 'details', 'stations', 'guide', 'map'].includes(action)) {
        if (run?.mode === 'check' && !(action === 'tools' && screen === 'paused')) return;
        if (screen === 'active') pause(false);
        page = action;
        stationPage = Math.floor(selected / 4);
        guidePage = 0;
        render();
        q('.ty-page-title').focus({ preventScroll: true });
      } else if (action === 'back') {
        const previous = page;
        page = 'flight';
        render();
        (q('[data-ty="resume"]') || q('[data-ty="' + previous + '"]') || q('[data-ty="tools"]'))?.focus({
          preventScroll: true,
        });
      } else if (['stations-next', 'stations-prev', 'guide-next', 'guide-prev'].includes(action)) {
        const delta = action.endsWith('-next') ? 1 : -1;
        if (page === 'stations') stationPage = Math.max(0, Math.min(1, stationPage + delta));
        else guidePage = Math.max(0, Math.min(guide.length, guidePage + delta));
        render();
        q('.ty-page-title').focus({ preventScroll: true });
      } else if (action === 'practice' || action === 'check') start(action);
      else if (action === 'pause') pause();
      else if (action === 'resume') {
        screen = 'active';
        lastTick = null;
        notice = '';
        render();
        q('.ty-input').focus({ preventScroll: true });
      } else if (action === 'restart' || action === 'next' || action === 'next-practice') {
        if (action === 'next') selected = nextStation();
        if (action === 'next-practice') {
          const next = nextPractice();
          if (next < 0) return;
          selected = next;
        }
        page = 'flight';
        encounter++;
        run = null;
        screen = 'ready';
        save();
        render();
        q('[data-ty="practice"]').focus({ preventScroll: true });
      } else if (action === 'hints') {
        hints = !hints;
        page = 'flight';
        save();
        render();
        (q('.ty-input') || q('[data-ty="resume"]'))?.focus({ preventScroll: true });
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
  window.addEventListener('academy-crew-quiet', refreshCrew, options);
  window.addEventListener('blur', () => pause(), options);
  window.addEventListener('pagehide', () => pause(false), options);
  const observer = new ResizeObserver(() => {
    if (page === 'flight' && screen === 'active') refresh();
  });
  observer.observe(root);
  render();
  return () => {
    observer.disconnect();
    api.setHeaderActions?.([]);
    root.classList.remove('ty-host');
    abort.abort();
    clearTimeout(flashTimer);
    pause(false);
  };
}
