import { deck } from './views.js';
import { flightGameCover } from './flight-library.js';
import { parentsReport } from './parents-report.js';
import { load } from './storage.js';

const facts = [
  ['איך בוחרים מה לשחק?','במסך הראשי מחכות שלוש תחנות ליום. לרוב אחת ממשיכה משהו שהתחילה, אחת מרעננת ואחת חדשה. אפשר להחליף תחנה, לשנות רמה או לבחור כל משחק אחר.'],
  ['מה נחשב הצלחה?','תשובה אחרי רמז נשמרת כתרגול. בשורה ״לבד״ מופיע רק מה שפתרה בלי עזרה, ובמשחקים רבים צריך להצליח גם בחידה נוספת מאותו סוג.'],
  ['מה שמור בחשבון?','הכינוי, ההתקדמות במשחקים, רשימות המילים שהיא כותבת והבחירות שלה בסיפורים. הסיסמה נשמרת כך שגם צוות משחוק לא יכול לקרוא אותה. בהרשמה לא מבקשים שם מלא, כתובת או טלפון. אין פרסומות.'],
  ['מה נשאר פרטי?','בסיפורי החברות אין תשובה נכונה, והבחירות שלה לא מופיעות כאן. הקלטות הדיבור נשארות במכשיר ונמחקות ביציאה מהתרגול.'],
  ['כמה זמן מסך?','למשחקי האקשן יש 15 דקות ביום לכולם יחד. שאר המשחקים מחולקים לסיבובים קצרים, ואפשר לעצור בכל רגע ולהמשיך מאותו מקום.'],
  ['שכחתם סיסמה?','במסך הכניסה בוחרים ״שכחתי שם משתמש או סיסמה״ ומתקשרים לצוות משחוק: <a href="tel:+972522313366"><bdi dir="ltr">052-231-3366</bdi></a>. מחיקת החשבון נמצאת במסך החשבון.'],
];
const tab = (href, label, current) => '<a href="' + href + '"' + (current ? ' aria-current="page"' : '') + '>' + label + '</a>';
const row = (label, text, kind) => text ? '<div class="pr-' + kind + '"><dt>' + label + '</dt><dd>' + text + '</dd></div>' : '';
const list = names => names.length > 1 ? names.slice(0, -1).join(', ') + ' ו' + names.at(-1) : names[0];

export function parentsView(section) {
  const how = section === 'how';
  // A saved document this version cannot read must not close the page to a parent.
  const report = () => { try { return parentsReport(load); } catch { return {entries:[], waiting:[]}; } };
  const {entries, waiting} = how ? {entries:[], waiting:[]} : report();
  const cards = how
    ? facts.map(([title, text]) => '<article class="st-card pr-fact"><h3>' + title + '</h3><p>' + text + '</p></article>')
    : entries.map(entry => '<article class="st-card pr-game"><img src="./assets/' + flightGameCover(entry.id, entry.cover) + '" alt=""><div><h3>' +
      entry.title + '</h3><dl>' + row('לבד', entry.alone, 'alone') + row('עכשיו', entry.practising, 'now') + row('לשיחה', entry.ask, 'ask') + '</dl></div></article>');
  if (!cards.length) cards.push('<article class="st-card pr-fact pr-empty"><h3>הדף יתמלא אחרי המשחק הראשון</h3>' +
    '<p>כאן יופיע מה היא מצליחה לעשות לבד, על מה היא חוזרת ועל מה אפשר לדבר איתה.</p><a class="st-jump" href="#home">למסלול של היום</a></article>');
  const intro = how ? 'מה קורה כאן, מה נשמר ואיך אפשר לעזור.'
    : waiting.length && entries.length ? 'עוד מחכים לה: ' + list(waiting) + '.' : 'מה היא כבר עושה לבד, ועל מה כדאי לדבר.';
  return '<div class="st-library pr-page"><header class="pr-head"><div><h1></h1><p>' + intro + '</p></div>' +
    '<nav aria-label="דף להורים">' + tab('#parents', 'מה היא לומדת', !how) + tab('#parents/how', 'איך זה עובד', how) +
    '<button type="button" data-print>להדפסה</button></nav></header>' +
    deck(how ? 'כדאי לדעת' : 'לפי המשחקים ששיחקה', cards).replace('<div class="st-grid">',
      '<div class="st-grid" data-min-width="330">') + '</div>';
}
// What the listen button may read. The device can pass a text to a voice service on the network,
// so it gets only these fixed words: never her name and never her record.
export const parentsNarration = section => section === 'how'
  ? facts.map(([title, text]) => title + ' ' + text.replace(/<[^>]+>/g, '')).join(' ')
  : 'דף להורים. לכל משחק ששיחקה יש כאן עד שלוש שורות: מה היא כבר עושה לבד, על מה היא עובדת עכשיו, ושאלה אחת לשיחה בבית.';
// A nickname is text written by the child, so it never passes through markup.
export function mountParents(main) {
  const name = window.AstroAccounts?.status().user?.name;
  main.querySelector('.pr-head h1').textContent = name ? 'להורים של ' + name : 'דף להורים';
  main.querySelector('[data-print]').addEventListener('click', () => window.print());
}
