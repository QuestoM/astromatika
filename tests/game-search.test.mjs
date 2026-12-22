import assert from 'node:assert/strict';
import test from 'node:test';
import { directory, searchEntries } from '../game-directory.js';
import { findGames, fold, searchIndex, searchText, stem } from '../game-search.js';
import { ideas } from '../flight-library.js';

const games = directory(() => ({})).flatMap(group => searchEntries(group, () => ({})));
const indexes = games.map(game => searchIndex(searchText([game.title, [game.keywords, game.id, game.track].join(' '), [game.subject, game.stories].join(' '), game.description])));
const find = query => findGames(query, indexes).map(i => games[i].id);

test('the words a girl or a parent would type bring the right game first', () => {
  const expected = {
    times:['כפל', 'לוח הכפל', 'לוח כפל', 'הכפלות', 'multiplication', 'לוח הכפל עד 10', 'לומדים כפל'],
    operators:['חיבור', 'חיסור', 'חילוק', 'סימנים'],
    sequences:['סדרות', 'סדרה', 'דפוסים'], machines:['פונקציות', 'מכונות'], routes:['מבוך', 'מסלולים'],
    five:['אלגברה', 'משוואות', 'משוואה', 'במשוואות', 'נעלם', 'גיאומטריה', 'גאומטריה', 'הסתברות', 'סיכויים', 'גרפים', 'בגרות', '5 יחידות', 'תיכון'],
    quant:['בעיות מילוליות', 'ממוצע', 'שארית'], daily:['האתגר היומי', 'חידה יומית'],
    mind:['קיפולי נייר', 'קוביות', 'סימטריה', 'צורות', 'כספת'],
    logic:['היגיון', 'הגיון', 'לוגיקה', 'בלשית'],
    market:['קניות', 'עודף', 'פיצה', 'שברים בפיצה', 'מבצעים', 'fractions'],
    'class-clock':['שעון', 'שעונים', 'לקרוא שעון', 'איך קוראים שעון'],
    'class-measure':['סנטימטר', 'מדידה', 'ליטרים', 'קילוגרם', 'המרת יחידות'],
    rover:['רובוט', 'הרובוט', 'לתכנת', 'לולאות', 'coding'], typing:['הקלדה', 'מקלדת'], morse:['מורס', 'שידור', 'morse'],
    en:['קומיקס באנגלית', 'אנגלית'], it:['איטלקית', 'italian'], 'english-words':['מילים באנגלית'],
    physics:['פיזיקה', 'פיסיקה', 'פזיקה', 'חשמל', 'מגנטים', 'חיכוך', 'אנרגיה', 'ניסויים'],
    astronomy:['חלל', 'מאדים', 'כוכבי לכת', 'הירח', 'שמש', 'אסטרונומיה', 'space'],
    body:['גוף האדם', 'לב', 'מוח', 'עצמות', 'שלד', 'שרירים', 'עיניים', 'שיניים', 'אנטומיה'],
    knowledge:['ידע כללי', 'היסטוריה', 'המצאות', 'חיות'], comics:['ספריית הקומיקס', 'ספרים'],
    feelings:['רגשות', 'רגש'], middot:['אדיבות', 'כבוד', 'עזרה'],
    sky:['מרוץ', 'מירוץ', 'טיסה'], cat:['חתול', 'חתולה'], reef:['דגים', 'צלילה', 'מדוזות'],
  };
  for (const [id, queries] of Object.entries(expected)) for (const query of queries)
    assert.equal(find(query)[0], id, query + ' → ' + find(query).slice(0, 4));
  assert.deepEqual(new Set(Object.keys(expected)).difference(new Set(games.map(game => game.id))), new Set(), 'every expected game exists');
});

test('a word finds only games it belongs to', () => {
  assert.deepEqual(find('ים').sort(), ['knowledge', 'reef']);
  assert.deepEqual(find('מדוזות'), ['reef']);
  assert.deepEqual(find('איטלקית'), ['it']);
  assert.deepEqual(find('אלגברה'), ['five']);
  assert.ok(!find('english').includes('it'));
  assert.deepEqual(find('ללאתוצאה'), []);
  assert.deepEqual(find('כיתה ד').length, games.length, 'a class is not a subject');
  assert.deepEqual(find('  ').length, games.length);
});

test('results narrow while she types and survive a slip', () => {
  for (const word of ['משוואות', 'שברים', 'אסטרונומיה', 'הקלדה']) {
    const goal = find(word)[0];
    for (let n = 2; n <= word.length; n++) assert.ok(find(word.slice(0, n)).includes(goal), word.slice(0, n));
  }
  for (const [slip, id] of [['מתמטיקא','daily'], ['אנגלת','en'], ['אלגרבה','five'], ['רוובט','rover'], ['אסטרנומיה','astronomy']])
    assert.equal(find(slip)[0], id, slip);
  assert.equal(find('שברים פשוטים')[0], 'quant', 'an extra word does not hide the games');
});

test('niqqud, quotes, final letters and endings are read as the same word', () => {
  assert.equal(fold('לוּחַ ״הַכֶּפֶל״'), 'לוח הכפל');
  assert.equal(fold('ס״מ'), 'סמ');
  assert.equal(stem(fold('שברים')), stem(fold('שבר')));
  assert.equal(stem(fold('משוואות')), stem(fold('משוואה')));
  assert.equal(stem(fold('דם')), 'דמ');
});

test('every idea offered after an empty search has games waiting', () => {
  for (const idea of ideas) assert.ok(find(idea).length > 1, idea);
});
