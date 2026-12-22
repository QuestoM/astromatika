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
      'חכ חח כח',
      'ככ חכח ככ',
      'חכח חכ ככח',
      'כחח חכ ככ',
      'חכח חכח כח',
      'ככ כח כחח',
      'חחכ חחכ כח',
      'חכ חכח ככ',
    ],
    checks: [
      'כח חכח ככח חחכ', 'חחכ כחכ חכ ככח', 'ככח חחכ כחכ חכח', 'חכח ככח חכ כחכ',
      'ככח כחכ חכ חח',
      'חכ ככ חכח כח',
      'כח חחכ חכ ככח',
      'חכח ככ כחכ חח',
      'חח ככ כח ככח',
      'ככ כחכ חכ ככח',
    ],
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
      'יש לי דג',
      'יש לי דף',
      'דג על דף',
      'לשי יש כד',
      'לך יש דג',
      'גל על גל',
      'יש לי כד',
      'גיל גלש',
      'שלג על שיש',
      'גל של שלג',
    ],
    checks: [
      'גיל של ילד', 'דג של גיל', 'יד על כד', 'דף של גיל', 'לחש של ילד', 'שייך לך',
      'על יד דג',
      'דף ליד כד',
      'גג על גג',
      'יש לך שלג',
      'ילד לחש לשי',
      'כד של ילד',
    ],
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
      'קרא לי',
      'אש על קרש',
      'דג ליד קרח',
      'לשי יש קרש',
      'גיל קרא לדג',
      'קרש על קרש',
      'ראש של איש',
      'שיר של דג',
      'ילד על קרש',
      'איש שקד על שיר',
    ],
    checks: [
      'קיר של קרח', 'דג על קרש', 'גיל קרא שיר', 'איש על גג', 'קרח על קיר',
      'על גג של קרח',
      'ילד קרא לגיל',
      'שיר של גל',
      'רק קיר אחד',
      'איש ליד אש',
      'דגל ליד שער',
    ],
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
      'יום של כיף',
      'רוח על חוף',
      'שלום לך גיל',
      'קול של דולפין',
      'גשם על חלון',
      'ים של פרחים',
      'ילד שר שיר',
      'פרפרים על קיר',
      'דף עף לו',
      'קטיף של שקד',
    ],
    checks: [
      'טיל קטן עף', 'אור על חלון', 'אור על קרח', 'ים שקט וקר', 'פיל ליד חלון', 'אופק רחוק',
      'פיל אפור קטן',
      'דג טורף גדול',
      'אור ירוק דולק',
      'גשם קל על גג',
      'חלון של קרח',
      'חוף עם חול דק',
    ],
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
      'הכדור עבר',
      'הפסקה בגן',
      'החול הזהוב',
      'הגשם פסק',
      'הנה נהר',
      'סוס עלה בהר',
      'זברה בספר',
      'הכלב עבר בשער',
      'הזיזי כדור',
      'שיר חדש ברדיו',
    ],
    checks: [
      'סהר זוהר בשחור', 'נוגה עברה באופק', 'ענן זהב נראה', 'זה הרגע להביט', 'בסיס על הירח',
      'נשאר דף לבן',
      'אור נדלק בערב',
      'הנה שועל קטן',
      'כדור זהב בגן',
      'אור בחדר הסגור',
      'רכבי על סוס לבן',
    ],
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
      'ניפגש ליד השער',
      'מצאתי מפתח כחול',
      'מי באה לשחק',
      'כל הכיתה בחצר',
      'התור מתחיל כאן',
      'הספר החדש הגיע',
      'התיק שלי בספרייה',
      'מתי יוצא האוטובוס',
      'הגיע תורך לגלוש',
      'המשחק עוד מעט מתחיל',
      'בכיכר פונים ימינה',
      'הכדור מאחורי העץ',
    ],
    checks: [
      'ניצוץ כתום מעל הארץ',
      'מצפן קטן בתוך תא',
      'מסלול קצר אל התחנה',
      'חמצן מחכה בחללית',
      'צוות התצפית ממריא',
      'כתבתי לך מכתב',
      'מי מצאה את המחברת',
      'נפגשנו בשביל העץ',
      'מיץ תפוזים קר',
      'עברנו דרך השוק',
      'מתי מתחילה ההצגה',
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
      'היום חוג, מחר טיול.',
      'תודה על הספר, רון.',
      'על המדף, בקצה.',
      'יש מקום, בואי.',
      'הגשם פסק, נצא לחצר.',
      'בדרך הביתה, ראיתי קשת.',
      'נועה, השארתי לך מים.',
      'יוצאים לדרך, כולם כאן.',
      'הכנף נפתחה, העפיפון עלה.',
      'נדבר אחר כך, אני בכיתה.',
      'הכובע שלך כאן, על העץ.',
      'היי שחר, נתראה בחוף.',
    ],
    checks: [
      'המסך דלק, והצוות חייך.',
      'בקצה הענף, עלה מנצנץ.',
      'מעל הים, ענן לבן עף.',
      'בתוך המדף, מצפן קטן.',
      'כולם כאן, ואפשר לצאת.',
      'אתמול גשם, היום שמש.',
      'מיץ קר, בדיוק בזמן.',
      'מכתב קטן, בסוף הספר.',
      'סוף הקיץ, החוף מתרוקן.',
      'העץ פרח, האביב הגיע.',
      'המפתח כאן, בתוך התיק.',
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
      'התחנה הבאה נמצאת ליד הספרייה. הילדה שליד הדלת קיפלה את המפה, ואני צלצלתי בפעמון.',
      'המורה הרימה לוח קטן עם שם הקבוצה. סימנו לה ביד ועברנו אל השולחן ליד החלון.',
      'בכניסה לגינה מישהי ציירה חץ בגיר. הלכנו בעקבותיו וגילינו על הספסל מכתב קטן.',
      'בבוקר ראינו בחול שורה של עקבות זעירות. עקבנו אחריה עד לשיח שממנו הציץ קיפוד.',
      'שני התיקים נראו בדיוק אותו דבר. רק על אחד מהם מצאתי את סרט הבד הירוק שלי.',
      'כתבנו תחזית לעיתון של הכיתה. הגשם התחיל בדיוק כשהדבקנו את הדף ליד השער.',
    ],
  },
];
const shortCues = [
  'הניחי את האצבעות על הבליטות. שמאל על כ וימין על ח.',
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
  'הודעה לחברות בחוג. החזרה עברה לאולם שליד הגינה, והכניסה היא מהשער הכחול.',
  'חיפשתי את הספר בכל הבית. לבסוף מצאתי אותו בתוך התיק, ליד פתק ההחזרה.',
  'תזכורת לטיול מחר. בתיק הקטן כדאי להשאיר מקום לבקבוק מים ולכובע.',
  'רציתי לכתוב שיש לי שיעור, אבל כתבתי שיש לי שיער. מזל שקראתי שוב לפני ששלחתי.',
  'במגרש נשארה קופסת אוכל כחולה. על המכסה יש ציור קטן של שועל עם משקפיים.',
  'תחנת הרדיו של הכיתה יוצאת לשידור. מי שרוצה להציע שיר יכולה להשאיר פתק בתיבה.',
  'ביקשתי מכמה חברות לצייר מפה של החצר. בכל מפה היה עץ גדול במקום קצת אחר.',
  'ברשימה כתוב לקנות פלפל אחד. הגעתי למדף וגיליתי שיש לו לפחות ארבעה צבעים.',
  'שלחנו לסבתא תמונה של השתיל החדש. היא ענתה בתמונה של העץ ששתלה כשהייתה ילדה.',
  'בדף האחרון של המחברת מצאתי התחלה של סיפור. פתחתי מחברת חדשה וכתבתי את ההמשך.',
  'בדרך לחוג עברתי ליד חנות עם שעונים משונים. רק השעון שעל היד שלי הראה את השעה הנכונה.',
  'בפעם הראשונה ששמענו את ההקלטה, חשבנו שזאת סערה. בפעם השנייה זיהינו את המזגן של הכיתה.',
];
const symbols = {
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1M8 15h8"/>',
  flag: '<path d="M5 21V4m0 1c5-4 9 4 15 0v10c-5 4-10-4-15 0"/>',
  aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  onward: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  back: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="2.5"/>',
  pause: '<path d="M8 5v14m8-14v14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  again: '<path d="M19 12a7 7 0 1 1-2-5m2-3v4h-4"/>',
  chart: '<path d="M4 20h16M7 16v-4m5 4V8m5 8V4"/>',
};
const icon = (key) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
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
// Keep the same three steps for a short repair. The target comes from the
// just-finished run, even if later correct presses have cleared its weak score.
export function keyPractice(stage, target) {
  const messages = stages.slice(0, Math.min(stage + 1, 7)).flatMap(s => s.messages);
  const candidates = messages.filter(text => text.includes(target));
  const words = [...new Set(messages.flatMap(line => line.split(' ')))];
  const matches = target === ' ' ? words : words.filter(word => word.includes(target));
  const pair = shuffled(matches).slice(0, 2);
  const warmup = target === ' ' ? 'כ ח כ' : [target, target, target].join(' ');
  return [warmup, pair.join(' '), shuffled(candidates)[0]];
}

const keyName = letter => ({' ':'רווח', ',':'פסיק', '.':'נקודה'}[letter] || letter);
const fingerName = letter => fingers[byLetter.get(letter).finger].replace(/ (שמאל|ימין)$/, ' ביד $1');
const homeOf = finger => homeKeys[finger] || 'Space';

// The way from the key she hit to the one she wanted, when it is close enough to follow by touch.
function direction(pressed, expected) {
  const spot = letter => rows.reduce((found, row, r) => {
    const column = row.findIndex(([, char]) => char === letter);
    return column < 0 ? found : [r, column];
  }, null);
  const from = spot(pressed), to = spot(expected);
  if (!from || !to) return '';
  const across = to[1] - from[1], down = to[0] - from[0];
  if (!down && Math.abs(across) <= 2)
    return (Math.abs(across) === 1 ? 'מקש אחד ' : 'שני מקשים ') + (across > 0 ? 'ימינה' : 'שמאלה');
  if (!across && Math.abs(down) === 1) return 'שורה אחת ' + (down > 0 ? 'למטה' : 'למעלה');
  return '';
}
// A mistake names the key she hit. Practice also says where the right one is; an independent flight does not.
export function slipText(pressed, expected, { guided = false, virtual = false, shift = false } = {}) {
  const wanted = keyName(expected);
  if (virtual && /^[a-z]$/i.test(pressed)) return 'המקלדת באנגלית. עברי לעברית והקישי ' + wanted + '.';
  const hit = shift ? 'החזקת גם את Shift' : byLetter.has(pressed) ? 'הקשת ' + keyName(pressed) : 'הקשת על מקש אחר';
  const where = guided && (direction(pressed, expected) || (virtual ? '' : 'ב' + fingerName(expected)));
  return hit + '. עכשיו ' + wanted + (where ? ', ' + where : '') + '.';
}
// Phone keyboards hold a word open and hand over all of it again with every letter.
// Only what was added since the last look is a new press.
export const typedSince = (seen, value) => [...value.slice(seen.length)];
// Rows of a passage end between words, so no word breaks while it is being typed.
export function readingRows(line, max) {
  const result = [];
  let from = 0;
  while (from < line.length) {
    let end = Math.min(line.length, from + max);
    if (end < line.length) {
      const gap = line[end] === ' ' ? end : line.lastIndexOf(' ', end - 1);
      if (gap >= from) end = gap + 1;
    }
    result.push([from, end]);
    from = end;
  }
  return result;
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
              ([code, char], column) =>
                '<span class="ty-key' +
                (homeKeys.includes(code) ? ' ty-homekey' : '') +
                '" data-key="' +
                code +
                '" data-finger="' +
                fingerColumns[column] +
                '"><b>' +
                char +
                '</b>' +
                (['KeyF', 'KeyJ'].includes(code) ? '<i></i>' : '') +
                '</span>',
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '<div class="ty-row"><span class="ty-space ty-key" data-key="Space" data-finger="8">רווח</span></div></div>'
  );
}
// Two gloves under the map. Every fingertip stands below its own key of the home row.
const reach = [
  [75, 98, 156, 262, 44],
  [160, 52, 200, 250, 50],
  [245, 30, 250, 246, 52],
  [330, 50, 302, 250, 52],
  [430, 158, 326, 286, 54],
];
const handsMarkup = () => {
  const palm = 'M160 280L300 266L332 300L312 420H190Z',
    mirrored = palm.replace(/([ML])(\d+)|H(\d+)/g, (_, letter, x, h) => (letter || 'H') + (915 - (x || h)));
  // Drawn twice: a wider shape underneath leaves an outline around the whole hand.
  const layer = (name, extra) =>
    '<g class="' + name + '">' +
    [palm, mirrored].map((d) => '<path class="ty-palm" d="' + d + '" stroke-width="' + (44 + extra) + '"/>').join('') +
    reach.flatMap(([x, y, baseX, baseY, width], i) => [[x, baseX, i], [915 - x, 915 - baseX, 7 - i]].map(([tip, base, finger]) =>
      '<path data-finger="' + (i === 4 ? 8 : finger) + '" d="M' + tip + ' ' + y + 'L' + base + ' ' + baseY + '" stroke-width="' + (width + extra) + '"/>')).join('') +
    '</g>';
  return '<svg class="ty-hands" viewBox="0 0 1000 310" preserveAspectRatio="xMidYMin slice" aria-hidden="true">' +
    layer('ty-hand-edge', 9) + layer('ty-hand', 0) + '</svg>';
};
const mapMarkup = () => '<div class="ty-map">' + keyboardMarkup() + handsMarkup() + '</div>';
const pressedSoFar = (run) =>
  run.lines.slice(0, run.line).reduce((sum, s) => sum + s.length, 0) + run.pos;
const totalChars = (run) => run.lines.reduce((sum, s) => sum + s.length, 0);
const threshold = (stage) => (stage === 7 ? 95 : 90);
const stepNames = (run) =>
  run.focusKey
    ? ['מקש', 'מילים', 'שורה חדשה']
    : run.mode === 'practice' && run.stage < 7 && run.lines.length === 3
      ? ['חימום', 'מילים', run.stage ? 'מברק לרוני' : 'קוד ההמראה']
      : run.lines.map((_, i) => 'קטע ' + (i + 1));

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
  if (run) {
    run.misses = Object.fromEntries(
      Object.entries(run.misses || {}).filter(([k,v]) => byLetter.has(k) && integer(v) && v > 0),
    );
    if (!byLetter.has(run.focusKey)) delete run.focusKey;
  }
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
    notice = null,
    seen = '',
    composing = false,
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
  const guided = () => run?.mode === 'practice';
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
  function start(mode, focusKey) {
    page = 'flight';
    const lines = focusKey
      ? keyPractice(selected, focusKey)
      : chooseLines(selected, mode, weak, checks[selected] || []);
    if (mode === 'check') checks[selected] = lines;
    run = { stage: selected, mode, lines, line: 0, pos: 0, errors: 0, ms: 0, touchCount: 0 };
    if (focusKey) run.focusKey = focusKey;
    result = null;
    screen = 'active';
    lastTick = null;
    notice = null;
    save();
    render();
    q('.ty-input').focus({ preventScroll: true });
  }
  function say(text, tone = '') {
    notice = { text, tone };
    refresh();
  }
  function advance(char, virtual, shift = false) {
    if (!run || screen !== 'active') return;
    const expected = run.lines[run.line][run.pos];
    // Latin letters from a screen keyboard mean its language is off. No key was missed.
    if (virtual && /^[a-z]$/i.test(char)) {
      say(slipText(char, expected, { virtual }), 'slip');
      return;
    }
    if (lastTick === null) lastTick = performance.now();
    accountTime();
    if (virtual) run.touchCount++;
    if (char !== expected) {
      run.errors++;
      run.misses ||= {};
      run.misses[expected] = (run.misses[expected] || 0) + 1;
      weak[expected] = Math.min(999, (weak[expected] || 0) + 2);
      notice = { text: slipText(char, expected, { guided: guided(), virtual, shift }), tone: 'slip', key: byLetter.get(char)?.code };
      const line = q('.ty-line');
      line.classList.add('ty-miss');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => line.classList.remove('ty-miss'), 220);
    } else {
      if (weak[expected]) {
        weak[expected]--;
        if (!weak[expected]) delete weak[expected];
      }
      run.pos++;
      notice = null;
      if (run.pos === run.lines[run.line].length) {
        run.pos = 0;
        run.line++;
      }
      if (run.line === run.lines.length) {
        finish();
        return;
      }
      if (!run.pos) notice = { text: 'השורה הושלמה. עכשיו ' + stepNames(run)[run.line] + '.', tone: 'good' };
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
    const missed = Object.entries(run.misses || {}).sort((a, b) => b[1] - a[1]);
    const focusKey = missed.map(([letter]) => letter)
      .find(letter => (letter === ' ' || stages.slice(0,selected+1).some(s => s.letters.includes(letter))) &&
        run.lines.some(line => line.includes(letter)));
    result = { accuracy, wpm, check, success, hardware, errors: run.errors, size, focusKey, missed };
    run = null;
    lastTick = null;
    screen = 'result';
    encounter++;
    save();
    render();
    q('.ty-result-title').focus({ preventScroll: true });
  }
  function resultPlan() {
    const r = result;
    const target = threshold(selected);
    const improve = r.focusKey && r.accuracy < target;
    const repair = r.focusKey ? button('repair', 'אימון קצר על ' + keyName(r.focusKey)) : '';
    const assess = button('check', r.check ? 'ניסיון נוסף' : 'שידור עצמאי', !improve, 'aim');
    if (!r.hardware) {
      const next = nextPractice();
      return {
        title:'אימון המסך נשמר',
        text:'להשלמת התחנה עוברים למקלדת פיזית. כאן אפשר להמשיך להתאמן.',
        primary:next >= 0 ? button('next-practice','לאימון הבא',true,'onward') : button('stations','למפת התחנות',true,'flag'),
        secondary:repair, voice:'typing-on-screen',
      };
    }
    if (r.success) {
      const done = passed.length === stages.length;
      return {
        title:done ? 'כל התחנות הושלמו!' : 'התחנה הושלמה!',
        text:done ? 'השלמת את כל שמונת השידורים העצמאיים. בחרי תחנה לעוד סיבוב.' :
          'השידור נקלט. התחנה הבאה שלך היא ״' + stages[nextStation()].name + '״.',
        primary:done ? button('stations','למפת התחנות',true,'flag') : button('next','לתחנה הבאה',true,'onward'),
        secondary:button('check','שידור חדש'), voice:done ? 'typing-complete' : 'typing-passed',
      };
    }
    if (improve) return {
      title:r.check ? 'לקראת שידור חוזר' : 'האימון הסתיים',
      text:'נסי את המקש לבד, במילים ובשורה. בשידור עצמאי מקלידים בלי מפה ומכוונים ל־' + target + '% דיוק.',
      primary:button('repair','אימון קצר על ' + keyName(r.focusKey),true,'keyboard'),
      secondary:assess, voice:'typing-focus',
    };
    return {
      title:r.check ? 'לקראת שידור חוזר' : 'האימון הושלם!',
      text:'להשלמת התחנה הקלידי בלי מפה במקלדת פיזית. היעד הוא ' + target + '% דיוק.',
      primary:assess, secondary:repair || button('practice','עוד אימון'), voice:'typing-independent',
    };
  }
  // The keys that slipped, most often first, and the finger that belongs to the first of them.
  function missedKeys() {
    const { missed, focusKey } = result;
    if (!focusKey) return '';
    return '<div class="ty-refine"><ul aria-label="הקשות לתיקון לפי מקש">' + missed.slice(0, 4).map(([letter, times]) =>
      '<li><kbd>' + keyName(letter) + '</kbd><span aria-hidden="true">×' + times + '</span><span class="ty-sr">' + times + '</span></li>').join('') +
      '</ul><span>' + keyName(focusKey) + ' מקלידים ב<b>' + fingerName(focusKey) + '</b></span></div>';
  }
  function resultMarkup() {
    const r = result, plan = resultPlan();
    const invite = r.success || (!r.check && r.accuracy >= threshold(selected));
    return '<div class="ty-report"' + (r.success ? ' data-passed' : '') + '>' +
      '<span class="ty-sectionlabel">תחנה ' + (selected+1) + ' מתוך ' + stages.length + ' · ' + stages[selected].name + '</span>' +
      '<h2 class="ty-result-title" tabindex="-1">' + plan.title + '</h2>' +
      '<div class="ty-tally"><strong><bdi dir="ltr">' + r.accuracy + '%</bdi> דיוק</strong>' +
      '<span>' + r.size + ' מתוך ' + (r.size + r.errors) + ' הקשות נכונות</span></div>' +
      (r.success ? '' : missedKeys()) + '<p>' + plan.text + '</p><div class="ty-controls">' + plan.primary + plan.secondary + '</div>' +
      (invite ? '<middot-invitation data-mid-slot="skills" data-mid-context="keyboard" data-mid-return="#typing"></middot-invitation>' : '') +
      '</div>';
  }
  function sessionMarkup() {
    const stage = stages[selected];
    if (screen === 'result') return resultMarkup();
    if (screen === 'paused') {
      return (
        '<div class="ty-pause-card"><span class="ty-symbol">' +
        icon('pause') +
        '</span><span class="ty-sectionlabel">תחנה ' + (selected + 1) + ' · ' + stage.name + '</span>' +
        '<h2>הטיסה בהפסקה</h2><p>המקום שלך שמור: ' + stepNames(run)[run.line] + ', שורה ' + (run.line + 1) + ' מתוך ' + run.lines.length + '.</p><div class="ty-controls">' +
        button('resume', 'חזרה להקלדה', true, 'keyboard') +
        button('restart', 'חזרה לתדריך') +
        '</div></div>'
      );
    }
    if (screen === 'active') {
      return (
        '<p class="ty-ask">הקלידי את השורה</p>' +
        // The line itself is the text field: a tap on it opens a phone keyboard.
        '<div class="ty-line"><div class="ty-reader" dir="rtl" aria-hidden="true"></div>' +
        '<label class="ty-sr" for="ty-capture">שדה ההקלדה</label><input id="ty-capture" class="ty-input" type="text" inputmode="text" lang="he" dir="rtl" autocorrect="off" autocapitalize="off" spellcheck="false" autocomplete="off" aria-describedby="ty-readout">' +
        '<span class="ty-wake" aria-hidden="true">הקישי כאן כדי להקליד</span></div>' +
        '<div class="ty-sr" id="ty-readout" aria-live="polite"></div><div class="ty-feedback" role="status"></div>' +
        (run.mode === 'check' ? '<p class="ty-goal">בקצב שלך. היעד הוא ' + threshold(run.stage) + '% דיוק.</p>' : '')
      );
    }
    return (
      '<span class="ty-sectionlabel">תחנה ' + (selected + 1) + ' מתוך ' + stages.length + '</span><h2>' +
      stage.name +
      '</h2><p class="ty-tip">' +
      shortCues[selected] +
      '</p><div class="ty-ready-letters" aria-label="המקשים בתחנה">' +
      (stage.letters
        ? [...stage.letters].map((c) => '<b>' + c + '</b>').join('')
        : '<span>שלושה קטעים חדשים · יעד דיוק 95%</span>') +
      '</div><div class="ty-ready-preview">' +
      mapMarkup() +
      '</div><div class="ty-controls">' +
      button('practice', 'מתחילות להקליד', true, 'keyboard') +
      (practiced.includes(selected) && !passed.includes(selected) ? button('check', 'שידור עצמאי', false, 'aim') : '') +
      button('stations','מפת התחנות',false,'flag') +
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
  // While she types, the title gives its place to the station, the way through it and the break.
  function flightBar() {
    const stage = stages[run.stage];
    return (
      '<header class="ty-head ty-flight-bar"><div class="ty-heading"><h1 class="ty-sr">הקלדה עיוורת</h1><div>' +
      '<span class="ty-sectionlabel">תחנה ' + (run.stage + 1) + (run.mode === 'check' || run.focusKey ? '<span> · ' + stage.name + '</span>' : '') + '</span>' +
      '<h2>' + (run.mode === 'check' ? 'שידור עצמאי' : run.focusKey ? 'אימון קצר על ' + keyName(run.focusKey) : stage.name) + '</h2></div></div>' +
      '<div class="ty-steps" role="progressbar" aria-label="ההתקדמות בהקלדה" aria-valuemin="0" aria-valuemax="' + totalChars(run) + '">' +
      stepNames(run).map((name) => '<span class="ty-step"><b>' + name + '</b><i></i></span>').join('') +
      '</div><div class="ty-tools">' + button('pause', 'הפסקה', false, 'pause') + '</div></header>'
    );
  }
  function topBar() {
    if (page === 'flight' && screen === 'active') return flightBar();
    return (
      '<header class="ty-head"><div class="ty-heading">' +
      (page === 'flight' && screen === 'ready' ? secretSlot('beacon-beat') : '<span class="ty-emblem">' + icon('keyboard') + '</span>') +
      '<h1>הקלדה עיוורת</h1></div><div class="ty-tools">' +
      (page === 'flight' ? button('tools', 'כלים', false, 'aim') : button('back', 'חזרה', false, 'back')) +
      '</div></header>'
    );
  }
  function stationPath() {
    const positions = [[87,81],[63,87],[36,78],[12,83],[19,43],[42,28],[67,38],[87,14]];
    const progress = passed.length ? 'השלמת ' + passed.length + ' מתוך ' + stages.length :
      practiced.length === 1 ? 'האימון נשמר' :
      practiced.length ? 'תרגלת ב־' + practiced.length + ' תחנות' : stages.length + ' תחנות';
    const mapAction = screen === 'result' && passed.length < stages.length &&
      (result.hardware || nextPractice() >= 0);
    const current = result?.success && passed.length < stages.length ? nextStation() : selected;
    const nodes = stages.map((stage, i) => {
      const done = passed.includes(i), trained = practiced.includes(i);
      const state = done ? 'הושלמה' : trained ? 'אימון נשמר' : 'לתדריך';
      const label = 'תחנה ' + (i+1) + ', ' + stage.name + ', ' + state;
      const [x,y] = positions[i];
      return '<button type="button" class="ty-stop" data-stage="' + i + '" data-effort="' +
        (done ? 'passed' : trained ? 'trained' : 'open') + '" style="left:' + x + '%;top:' + y +
        '%" aria-label="' + label + '" title="' + label + '"' + (current === i ? ' aria-current="step"' : '') +
        '><span>' + (i+1) + '</span>' + (done ? icon('check') : '') + '</button>';
    }).join('');
    return '<nav class="ty-trail" aria-label="מפת תחנות ההקלדה">' +
      '<div class="ty-trail-head">' + (mapAction ? button('stations','מפת התחנות',false,'flag') :
        '<strong>מסלול ההקלדה</strong>') +
      '<span>' + progress + '</span></div>' +
      '<div class="ty-trail-route"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M87 81 Q74 91 63 87 T36 78 C27 75 21 90 12 83 S6 49 19 43 S32 24 42 28 S56 42 67 38 S79 19 87 14"/>' +
      '</svg>' + nodes + '</div></nav>';
  }
  function flightArt() {
    if (page === 'flight' && (screen === 'ready' || screen === 'result')) {
      const crew = !result?.check || result.success ? '<div data-ty-crew></div>' : '';
      return '<aside class="ty-art ty-meeting ty-route-art">' + stationPath() + crew + '</aside>';
    }
    return '<aside class="ty-art"><div class="ty-static-crew"><img data-voice-speaker="roni" src="./assets/crew-roni.webp" alt=""><span><b>רוני</b><small>אלחוטנית התחנה</small></span></div></aside>';
  }
  function mapPanel() {
    return (
      '<section class="ty-board' + (hints ? '' : ' ty-unmapped') + '">' +
      (hints ? mapMarkup() : '') +
      '<div class="ty-board-foot"><p class="ty-hint"></p>' +
      button('hints', hints ? 'הסתרת המפה' : 'הצגת המפה', false, 'eye') +
      button('map', 'מפת המקשים', false, 'keyboard') +
      '</div></section>'
    );
  }
  function toolsPanel() {
    const check = run?.mode === 'check',
      idle = screen === 'ready' || screen === 'result';
    const tool = (action, label, about, svg) =>
      '<button type="button" class="ty-tool" data-ty="' + action + '">' + icon(svg) + '<span><strong>' + label + '</strong><small>' + about + '</small></span></button>';
    const commands = [
      ...(idle
        ? [
            tool('stations', 'תחנות', 'בחירת תחנה לתרגול', 'flag'),
            tool('check', 'שידור עצמאי', 'טקסט חדש, בלי מפת המקשים', 'aim'),
          ]
        : []),
      ...(!check
        ? [
            tool('guide', 'הדרכה', 'איך להניח את האצבעות', 'eye'),
            tool('map', 'מפת המקשים', 'איפה נמצא כל מקש', 'keyboard'),
          ]
        : []),
      ...(guided()
        ? [tool('hints', hints ? 'הסתרת המפה' : 'הצגת המפה', hints ? 'להקליד בלי לראות את המקשים' : 'המקש הבא והאצבע יסומנו', 'eye')]
        : []),
      ...(screen === 'paused' ? [tool('restart', 'חזרה לתדריך', 'להתחיל שורה חדשה', 'again')] : []),
      ...(result
        ? [
            tool('details', 'נתוני הטיסה', 'דיוק, קצב והקשות לתיקון', 'chart'),
            tool('practice', 'תרגול נוסף', 'מילים חדשות באותה תחנה', 'again'),
          ]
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
      '<div class="ty-room ty-page"><section class="ty-console"><h2 class="ty-page-title" tabindex="-1">נתוני הטיסה</h2><dl class="ty-scores"><div><dt>דיוק</dt><dd><bdi dir="ltr">' +
      result.accuracy +
      '%</bdi><small>' + result.size + ' מתוך ' + (result.size + result.errors) + ' הקשות נכונות</small></dd></div><div><dt>קצב</dt><dd>' +
      result.wpm +
      '<small>מילים לדקה. כל חמש הקשות נכונות הן מילה.</small></dd></div><div><dt>הקשות לתיקון</dt><dd>' +
      result.errors +
      '<small>' + (result.errors ? result.missed.slice(0, 4).map(([letter, times]) => keyName(letter) + ' ×' + times).join(' · ') : 'כל ההקשות פגעו במקש הנכון') + '</small></dd></div></dl></section>' +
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
  // All eight stations share a page. Where they cannot fit, the styles show one half at a time.
  function stationsPage() {
    const list = stages
      .map((stage, i) => {
        const complete = passed.includes(i);
        return `<button type="button" data-stage="${i}" data-half="${Math.floor(i / 4)}" class="ty-station" ${selected === i ? 'aria-current="step"' : ''}>
        <b class="ty-station-index" ${complete ? 'data-passed' : ''}>${complete ? icon('check') : i + 1}</b>
        <span><strong>${stage.name}</strong><small>${complete ? 'הושלמה' : practiced.includes(i) ? 'התאמנת כאן' : stage.letters ? [...stage.letters].join(' ') : 'שלושה קטעים'}</small></span></button>`;
      })
      .join('');
    return `<div class="ty-room ty-page ty-stations-page"><section class="ty-console">
      <h2 class="ty-page-title" tabindex="-1">בחירת תחנה</h2><div class="ty-stations" data-show="${stationPage}">${list}</div>
      ${pager('stations-prev', 'stations-next', stationPage, 2, 'עמוד')}</section>${flightArt()}</div>`;
  }
  function guidePanel() {
    const [title, copy] =
      guidePage === 0 ? [stages[selected].name, stages[selected].tip] : guide[guidePage - 1];
    const mapped = guidePage === 1 || (guidePage === 0 && stages[selected].letters);
    return `<div class="ty-room ty-page"><section class="ty-console"><span class="ty-sectionlabel">מדריך הטייסת</span>
      <h2 class="ty-page-title" tabindex="-1">${title}</h2><p class="ty-tip">${copy}</p>
      ${pager('guide-prev', 'guide-next', guidePage, guide.length + 1, 'כרטיס')}</section>${
        mapped ? '<section class="ty-board">' + mapMarkup() + '</section>' : flightArt()}</div>`;
  }
  // Light the keys and the fingers that reach them.
  function light(letters) {
    root.querySelectorAll('.ty-target,.ty-rest,.ty-lit').forEach((k) => k.classList.remove('ty-target', 'ty-rest', 'ty-lit'));
    for (const letter of letters) {
      const { code, finger } = byLetter.get(letter);
      q('[data-key="' + code + '"]')?.classList.add('ty-target');
      // The finger starts from its own key on the home row and returns to it.
      if (letters.length === 1 && homeOf(finger) !== code) q('[data-key="' + homeOf(finger) + '"]')?.classList.add('ty-rest');
      root.querySelectorAll('.ty-hands [data-finger="' + finger + '"]').forEach((f) => f.classList.add('ty-lit'));
    }
  }
  function render() {
    const typing = screen === 'active' && page === 'flight';
    const fullMap = () => {
      const target = run?.lines[run.line]?.[run.pos];
      return `<section class="ty-map-page"><h2 class="ty-page-title" tabindex="-1">מפת המקלדת</h2>
        ${mapMarkup()}<p>${target ? '<b>' + keyName(target) + '</b> · ' + fingerName(target) : 'חפשי את הבליטות על כ ועל ח.'}</p></section>`;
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
                : `<div class="ty-room ty-${screen}${typing ? (guided() ? ' ty-guided' : ' ty-independent') : ''}"><section class="ty-console">${sessionMarkup()}</section>
         ${typing ? (guided() ? mapPanel() : '') : flightArt()}</div>`;
    seen = '';
    composing = false;
    root.innerHTML = `<section class="ty-lab" lang="he" dir="rtl"><div class="ty-frame">${topBar()}${room}</div></section>`;
    refreshCrew();
    const newCue = page === 'details' ? 'typing-details' :
      page === 'flight' && screen === 'result' ? resultPlan().voice :
      page === 'flight' && screen === 'active' && run.focusKey ? 'typing-repair' : null;
    if (newCue && window.AstroVoiceLines?.[newCue]) {
      api.setNarration?.({ id:newCue, text:window.AstroVoiceLines[newCue].text, speaker:'roni', auto:screen !== 'active' || page !== 'flight' });
    } else if (page === 'guide' && guidePage > 0) {
      api.setNarration?.({ id: 'typing-guide-' + guidePage, text: guide[guidePage - 1][1], speaker: 'roni' });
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
    if (typing) refresh();
    else if (page === 'guide') light(guidePage === 1 ? 'כח ' : stages[selected].letters);
    else if (page === 'flight' && screen === 'ready') light(stages[selected].letters);
    else if (page === 'map') light(run ? run.lines[run.line][run.pos] : 'כח');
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
  function showLine(line, pos) {
    const reader = q('.ty-reader'),
      style = getComputedStyle(reader),
      width = reader.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
      // 0.65em is the average letter of the widest row in the texts, its space included.
      parts = readingRows(line, Math.max(5, Math.min(46, Math.floor(width / (parseFloat(style.fontSize) * 0.65))))),
      now = parts.findIndex(([, end]) => pos < end),
      first = Math.max(0, Math.min(now, parts.length - 2));
    reader.replaceChildren(
      // One more row lets her read ahead of her fingers.
      ...parts.slice(first, first + 2).map(([from, end], i) => {
        const row = document.createElement('div');
        row.className = 'ty-textrow';
        if (first + i === now) row.dataset.now = '';
        let word = null;
        for (let n = from; n < end; n++) {
          const c = line[n],
            span = document.createElement('span');
          span.textContent = c === ' ' ? (n === pos ? '·' : '\u00a0') : c;
          span.className =
            'ty-char' + (c === ' ' ? ' ty-gap' : '') + (n === pos ? ' ty-current' : n < pos ? ' ty-correct' : '');
          if (c === ' ') {
            word = null;
            row.append(span);
          } else {
            if (!word) {
              word = document.createElement('span');
              word.className = 'ty-word';
              row.append(word);
            }
            word.append(span);
          }
        }
        return row;
      }),
    );
  }
  function refresh() {
    const line = run.lines[run.line],
      pos = run.pos,
      char = line[pos];
    showLine(line, pos);
    const names = stepNames(run),
      steps = q('.ty-steps');
    [...steps.children].forEach((step, i) => {
      step.classList.toggle('ty-step-now', i === run.line);
      step.classList.toggle('ty-step-done', i < run.line);
      step.querySelector('i').style.setProperty('--done', (i < run.line ? 100 : i === run.line ? (pos / line.length) * 100 : 0) + '%');
    });
    steps.setAttribute('aria-valuenow', pressedSoFar(run));
    steps.setAttribute('aria-valuetext', names[run.line] + ', שורה ' + (run.line + 1) + ' מתוך ' + names.length);
    const spoken = 'הטקסט להקלדה: ' + line;
    if (q('#ty-readout').textContent !== spoken) q('#ty-readout').textContent = spoken;
    const feedback = q('.ty-feedback'),
      text = notice?.text || '';
    if (feedback.textContent !== text) {
      // Single letters stand out from the words around them. The text holds only our own words and known keys.
      feedback.innerHTML = text.replace(/(^| )([א-ת])(?=[., ]|$)/g, '$1<b>$2</b>');
    }
    feedback.dataset.tone = notice?.tone || '';
    q('.ty-line').classList.toggle('ty-slipped', notice?.tone === 'slip');
    root.querySelectorAll('.ty-slip').forEach((k) => k.classList.remove('ty-slip'));
    if (!guided()) return;
    if (hints) {
      light(char);
      if (notice?.key) q('[data-key="' + notice.key + '"]')?.classList.add('ty-slip');
      q('.ty-hint').innerHTML = '<b>' + keyName(char) + '</b><span>' + fingerName(char) + '</span>';
    } else q('.ty-hint').textContent = 'הביטי בשורה והקלידי בלי המפה.';
  }
  function handleKey(e) {
    if (page !== 'flight' && e.key === 'Escape' && root.contains(e.target)) {
      e.preventDefault();
      q('[data-ty="back"]').click();
      return;
    }
    if (page !== 'flight' || screen !== 'active' || e.isComposing || e.metaKey || e.altKey || e.ctrlKey) return;
    const field = q('.ty-input');
    if (e.target !== field) {
      // After a click beside the line the keys still belong to it. Controls keep their own keys.
      if (!root.contains(e.target) && !e.target.contains(root)) return;
      if (e.target.closest('button,a,input,select,textarea,summary') || document.querySelector('dialog[open]')) return;
      if (e.key.length !== 1 && !['Escape', 'Backspace'].includes(e.key)) return;
      field.focus({ preventScroll: true });
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      pause();
      return;
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      // A phone keyboard may still hold a word open here. Let it finish on its own.
      if (field.value) return;
      e.preventDefault();
      if (!e.repeat) say('אין צורך למחוק. הסמן נשאר על ' + keyName(run.lines[run.line][run.pos]) + '.');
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
      advance(e.key, false, e.shiftKey && Boolean(physical));
    }
  }
  window.addEventListener('keydown', handleKey, options);
  root.addEventListener(
    'paste',
    (e) => {
      if (e.target.matches('.ty-input')) {
        e.preventDefault();
        if (screen === 'active') say('הקלידי כל תו בנפרד.');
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
  root.addEventListener('compositionstart', () => { composing = true; }, options);
  root.addEventListener(
    'compositionend',
    (e) => {
      composing = false;
      const field = e.target;
      // Emptying the field while a word is still open makes some keyboards write it twice.
      setTimeout(() => {
        if (composing || !field.isConnected) return;
        field.value = '';
        seen = '';
      });
    },
    options,
  );
  root.addEventListener(
    'input',
    (e) => {
      const field = e.target;
      if (!field.matches('.ty-input') || screen !== 'active') return;
      const added = typedSince(seen, field.value);
      seen = field.value;
      // Safari takes the finished word out and puts it back. Nothing new was pressed.
      if (['deleteCompositionText', 'insertFromComposition'].includes(e.inputType)) return;
      if (!e.isComposing) {
        field.value = '';
        seen = '';
      }
      if (added.length === 1) advance(added[0], true);
      else if (added.length) say('אות אחרי אות, בלי השלמת מילים.');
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
      else if (action === 'repair' && result?.focusKey) start('practice',result.focusKey);
      else if (action === 'pause') pause();
      else if (action === 'resume') {
        screen = 'active';
        lastTick = null;
        notice = null;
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
        result = null;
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
      } else if (screen === 'active' && e.target.closest('.ty-kb'))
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
