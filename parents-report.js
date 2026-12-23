// What a parent can learn from the academy's own records: what she does without
// help, what is being practised now, and one thing to talk about. The figures
// come from the same rules that give stars, so both pages always agree.
//
// The row of what she does alone holds only what the saved record proves was done
// without a hint and without a second try. Where a game does not save that
// difference, its sentence belongs to the row of what she works on now.
import { directory } from './game-directory.js';
import { academyStars } from './academy-stars.js';
import { timesSummary } from './times-engine.js';
import { fiveLevelCount } from './five-progress.js';
import { mindTotal } from './mind-progress.js';
import { bodyCount } from './body-progress.js';
import { knowledgeTotal } from './knowledge-meta.js';
import { tracks } from './catalog.js';

const count = (n, one, many) => n === 1 ? one : n + ' ' + many;
// A prefix letter joins a word, and a maqaf joins it to digits: בנושא אחד, ב־2 נושאים.
const within = (prefix, n, one, many) => prefix + (n === 1 ? one : '־' + n + ' ' + many);
const sentence = parts => parts.filter(Boolean).join(' ');
const values = map => Object.values(map || {});
// An exercise keeps its order and stays on one line inside a Hebrew sentence.
const exercise = cell => '\u2066' + cell.a + '\u00a0×\u00a0' + cell.b + '\u2069';
const storage = name => 'astromatika.' + name + '.v1';

const questions = {
  analogies:'אפשר לומר ״מפתח ומנעול״ ולבקש ממנה עוד זוג שמתחבר באותה דרך.',
  context:'אפשר לבחור מילה נדירה מתוך ספר, ולבקש ממנה לנחש את הפירוש לפי המשפט.',
  quant:'איזה נתון בסיפור האחרון היה מיותר, ואיך היא ידעה?',
  logic:'מה אפשר לדעת בוודאות ומה רק נראה נכון? אפשר לשאול אותה על החידה האחרונה.',
  expedition:'מה היה קשה יותר במסע המשולב, המילים או המספרים?',
  'class-clock':'לפני שיוצאים מהבית אפשר לשאול אותה כמה זמן נשאר.',
  'class-measure':'אפשר לבקש ממנה להעריך כמה כוסות נכנסות בבקבוק, ואז לבדוק יחד במטבח.',
  'english-words':'אפשר לבקש ממנה לארוז תיק ולומר באנגלית מה נכנס אליו.',
  'english-radio':'אפשר לבקש ממנה משהו באנגלית ולראות מה היא עונה.',
  math:'אפשר לבקש ממנה להמציא סדרת מספרים, ולנסות לגלות את החוק.',
  five:'אפשר לבקש ממנה לצייר את הסיפור שמסתתר מאחורי משוואה אחת.',
  mind:'אפשר לקפל דף לשניים, לגזור פינה ולבקש ממנה לנחש מה ייראה כשפותחים אותו.',
  market:'בקופה אפשר לבקש ממנה לחשב כמה עודף מגיע.',
  rover:'איפה בתוכנית שלה פקודות חוזרות על עצמן, ואיך היא קיצרה אותן?',
  morse:'אפשר לבקש ממנה לשדר שם של מישהו מהבית בדפיקות על השולחן.',
  typing:'אפשר להכתיב לה משפט קצר, ולראות אם היא מקלידה בלי להביט במקלדת.',
  'english-vocabulary':'איזו מילה חדשה באנגלית היא הכי אוהבת, ומתי משתמשים בה?',
  en:'אפשר לקרוא איתה עמוד אחד באנגלית ולחלק ביניכם את הדמויות.',
  it:'אפשר לבקש ממנה ללמד אתכם משפט אחד באיטלקית.',
  physics:'מה היא שינתה בניסוי האחרון, ומה קרה בעקבות זה?',
  astronomy:'איך היא מסבירה למה הירח נראה אחרת בכל שבוע?',
  body:'למה הלב פועם מהר אחרי ריצה? אפשר לבקש ממנה להסביר.',
  knowledge:'איזו תגלית הפתיעה אותה, ואיך יודעים שהיא נכונה?',
};

export function parentsReport(read, now = Date.now()) {
  const cache = new Map();
  const load = key => { if (!cache.has(key)) cache.set(key, read(key) || {}); return cache.get(key); };
  const earned = Object.fromEntries(academyStars(load).areas.map(area => [area.id, area.rules.map(rule => rule.earned)]));
  const games = new Map(directory(load).flatMap(subject => subject.games.map(game => [game.id, game])));
  const entries = [];
  const add = (id, alone, practising = '', ask = questions[id]) => {
    if (!alone && !practising) return;
    const {title, cover, subject} = games.get(id);
    entries.push({id, title, cover, subject, alone, practising, ask});
  };
  const helped = name => values(load(storage(name)).slots).filter(slot => slot?.assisted && slot.seed > 1 && !slot.proofs?.length).length;
  // A slot is marked both after a hint and after a wrong answer, so the sentence names both.
  const again = n => n ? within('ב', n, 'שלב אחד', 'שלבים') + ' פתרה אחרי רמז או ניסיון נוסף, ותפגוש שם חידה חדשה.' : '';

  const [known, , retained] = earned.times;
  const grid = values(timesSummary(load(storage('times')), now).cells);
  const shaky = grid.filter(cell => cell.reinforce && cell.stage < 4).sort((a, b) => b.lastAt - a.lastAt).slice(0, 3);
  add('times', sentence([known && 'פתרה בלי עזרה ' + known + ' מתוך 100 התרגילים בלוח הכפל.',
    retained && count(retained, 'תרגיל אחד', 'תרגילים') + ' היא זכרה גם אחרי הפסקה של כמה ימים.']),
  shaky.length ? 'חוזרת עכשיו על ' + shaky.map(exercise).join(', ') + '.' : '',
  shaky.length ? 'איזה תרגיל קל עוזר לה להגיע אל ' + exercise(shaky[0]) + '?' : 'איזה תרגיל כפל היה לה פעם קשה, ואיך היא זוכרת אותו היום?');

  // A mission also counts when she asked for hints in it.
  add('math', '', earned.progress[1] ? 'השלימה ' + earned.progress[1] + ' מתוך 48 שלבים של חידות מספרים.' : earned.progress[0] ? 'סיימה טיסה ראשונה בחידות מספרים.' : '');
  const [algebra, transfers, topics] = earned.five;
  add('five', sentence([algebra && 'ב־' + algebra + ' מתוך ' + fiveLevelCount + ' שלבים פתרה נכון כבר בניסיון הראשון לפחות שתיים משלוש משימות.',
    transfers && 'השתמשה ברעיון גם ' + within('ב', transfers, 'סיפור חדש אחד', 'סיפורים חדשים') + '.',
    topics && within('ב', topics, 'נושא אחד', 'נושאים') + ' הצליחה לבד בכמה סיפורים ובימים שונים.']));

  const research = load(storage('research'));
  for (const id of Object.keys(tracks).filter(id => tracks[id].storage === storage('research'))) {
    const stats = research.stats?.[id], rounds = stats?.rounds || 0, total = id === 'expedition' ? 20 : 5;
    const due = Object.keys(research.due || {}).filter(skill => skill.startsWith(id + '/')).length;
    if (!rounds) continue;
    // A round without one unaided answer says nothing about what she does alone.
    add(id, stats.best > 0 ? 'בסיבוב הטוב ביותר ענתה בלי עזרה על ' + stats.best + ' מתוך ' + total + ' שאלות.' : '',
      sentence(['סיימה ' + count(rounds, 'סיבוב אחד', 'סיבובים') + '.',
        due ? count(due, 'סוג אחד של שאלות יחזור', 'סוגים של שאלות יחזרו') + ' אליה לתרגול נוסף.' : '']));
  }
  const [stars] = earned.mind;
  add('mind', stars ? 'פתרה לבד, בלי רמז, ' + stars + ' מתוך ' + mindTotal + ' שלבים.' : '', again(helped('mind')));
  add('market', earned.market[0] ? 'סיימה לבד, בלי רמז, ' + earned.market[0] + ' מתוך 24 שלבים של קניות וחישוב.' : '', again(helped('market')));
  add('rover', earned.rover[0] ? 'תכנתה לבד, בלי רמז, ' + earned.rover[0] + ' מתוך 24 מסלולים.' : '', again(helped('rover')));

  const radio = load(storage('morse'));
  const letters = values(radio.evidence).filter(letter => letter?.receive?.clean > 0 || letter?.send?.clean > 0).length;
  add('morse', letters ? 'מזהה או משדרת לבד ' + count(letters, 'אות אחת', 'אותיות') + ' בקוד מורס.' : earned.morse[1] ? 'סיימה את יסודות המורס.' : '');
  const [practised, passed] = earned.typing;
  add('typing', passed ? 'עברה ' + passed + ' מתוך 8 מבחני הקלדה.' : '',
    practised > passed ? 'התאמנה ' + within('ב', practised, 'תחנה אחת', 'תחנות') + ' של הקלדה בלי להביט במקלדת.' : '');

  const [recalled] = earned.vocabulary, words = load(storage('vocabulary')).words;
  const waiting = values(words).filter(word => word?.seen && word.due <= now).length;
  add('english-vocabulary', recalled ? 'זיהתה או אייתה לבד ' + count(recalled, 'מילה אחת', 'מילים') + ' באנגלית.' : '',
    waiting ? count(waiting, 'מילה אחת מחכה', 'מילים מחכות') + ' לחזרה.' : '');
  const books = Object.entries(load(storage('dialogue')).books || {});
  for (const [id, language] of [['en','באנגלית'], ['it','באיטלקית']]) {
    const pages = books.filter(([key]) => key.startsWith(id + '-')).reduce((n, [, book]) => n + (book?.seen?.length || 0), 0);
    // Only the pages she opened are saved, not whether she listened to them.
    add(id, '', pages ? 'פתחה ' + count(pages, 'עמוד אחד', 'עמודים') + ' בקומיקס ' + language + '.' : '');
  }
  for (const [id, noun, one] of [['physics','ניסויים','ניסוי אחד'], ['astronomy','תצפיות','תצפית אחת']]) {
    const [seen, proven] = earned[id];
    add(id, proven ? within('ב', proven, one, noun) + ' חזתה לבד מה יקרה, בשני מצבים שונים.' : '',
      seen ? (id === 'physics' ? 'ערכה ' : 'השלימה ') + count(seen, one, noun) + '.' : '');
  }
  // In a tour and in a discovery she may try a question again, and the record keeps only that she got there.
  add('body', '', earned.body[0] ? 'סיימה ' + earned.body[0] + ' מתוך ' + bodyCount + ' סיורים בגוף האדם, כולל שאלת הגילוי.' : '');
  const [read_, solved] = earned.knowledge;
  add('knowledge', '', sentence([read_ && 'קראה ' + read_ + ' מתוך ' + knowledgeTotal + ' תגליות.',
    solved && 'ענתה על השאלות ' + within('ב', solved, 'תגלית אחת', 'תגליות') + '.']));

  // The last game played opens the list. The order of the academy map follows.
  const last = load(storage('station')).track;
  const place = [...games.keys()];
  entries.sort((a, b) => Number(b.id === last) - Number(a.id === last) || place.indexOf(a.id) - place.indexOf(b.id));
  // A subject waits only while nothing of hers is saved in it: no line above, no game she is in the middle of and no bookmark.
  const subjects = directory(load);
  const visited = new Set(entries.map(entry => entry.subject));
  for (const subject of subjects)
    if (subject.games.some(game => game.note || game.resumeHref || game.id === last)) visited.add(subject.title);
  const waitingSubjects = subjects.filter(subject => subject.id !== 'arcade' && !visited.has(subject.title)).map(subject => subject.title);
  return {entries, waiting:waitingSubjects};
}
