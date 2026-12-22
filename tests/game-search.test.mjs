import assert from 'node:assert/strict';
import test from 'node:test';
import { directory, searchEntries } from '../game-directory.js';
import { findGames, fold, searchGames, searchIndex, stem } from '../game-search.js';
import { gameSearchText, ideas } from '../flight-library.js';

// The games as the search page lists them: one from each shelf in turn, read as its tiles are.
const read = () => ({});
const turns = new Map();
const games = directory(read).flatMap(group => searchEntries(group, read)).map(game => {
  const turn = turns.get(game.subject) || 0;
  turns.set(game.subject, turn + 1);
  return {game, turn};
}).sort((a, b) => a.turn - b.turn).map(entry => entry.game);
const indexes = games.map(game => searchIndex(gameSearchText(game)));
const look = query => {
  const found = searchGames(query, indexes);
  return {...found, ids:found.games.map(i => games[i].id), read:found.guess ? [...new Set([...found.guess.values()].flat())] : []};
};
const find = query => look(query).ids;

// What has to come back for one search:
//   first  the game at the top               has   games that must be there      not  games that must not
//   only   exactly these games               none  nothing at all                all  every game: the words name no subject
//   order  the first of the pair stands before the second
//   guess  found only as a guess, and read as this word. Without it the answer must not be a guess.
//   keys   found only through the other keyboard, and read as this text. Without it, never.
function check(query, want) {
  const found = look(query), ids = found.ids, where = '"' + query + '" → ' + (ids.slice(0, 7).join(' | ') || 'nothing');
  if (want.none) assert.deepEqual(ids, [], where);
  if (want.all) assert.equal(ids.length, games.length, where);
  if (want.first) assert.equal(ids[0], want.first, where);
  for (const id of want.has || []) assert.ok(ids.includes(id), where + ', without ' + id);
  for (const id of want.not || []) assert.ok(!ids.includes(id), where + ', with ' + id);
  if (want.only) assert.deepEqual([...ids].sort(), [...want.only].sort(), where);
  if (want.order) assert.ok(ids.includes(want.order[0]) && ids.indexOf(want.order[0]) < ids.indexOf(want.order[1]), where);
  if (want.guess) assert.ok(found.read.includes(want.guess), where + ', read as ' + (found.read.join(' / ') || 'a sure answer'));
  else assert.equal(found.guess, null, where + ' is a guess: ' + found.read.join(' / '));
  assert.equal(found.layout ? found.meant : undefined, want.keys, where + ' through the other keyboard');
}
const arcade = ['sky', 'cat', 'reef'], planets = ['sequences', 'operators', 'machines', 'routes'];
const english = ['en', 'english-vocabulary', 'english-words', 'english-radio'];
const rooms = ['מרוץ התעריפים', 'מאזני התעלומה', 'מפת השליחויות', 'סטודיו לדגמים', 'מעבדת ההגרלות', 'סדנת האריחים'];

// Every search that a review found going wrong, by what was wrong with it.
const reviewed = {
  '"משחקי" and "תרגילי" say that she wants a game, and not which one': [
    ['תרגילי כפל', {first:'times', has:['operators']}],
    ['משחקי חלל', {first:'astronomy', has:['sky']}],
    ['משחקי פיצה', {only:['market']}],
    ['משחקי מתמטיקה', {has:['times', 'five', 'quant'], not:arcade}],
    ['משחקי חשבון', {first:'times', not:arcade}],
    ['משחקי אנגלית', {only:english}],
    ['משחקי חשיבה', {first:'mind', not:arcade}],
    ['משחקי מילים', {has:['analogies', 'context', 'english-words'], not:arcade}],
    ['משחקי זיכרון', {none:true}], ['משחקי כדורגל', {none:true}], ['משחקי צביעה', {none:true}], ['משחקי בישול', {none:true}],
    ['משחקי אקשן', {only:arcade}],
  ],
  'her class, her age and "for girls" do not choose the game': [
    ['לכיתה ג', {all:true}], ['לכיתה ד׳', {all:true}], ['משחקים לכיתה ד', {all:true}], ['כיתה ג', {all:true}], ['כיתות ג-ד', {all:true}],
    ['משחקים לבנות', {all:true}], ['משחקים לילדות', {all:true}], ['לגיל 8', {all:true}], ['גיל 10', {all:true}],
    ['חשבון לכיתה ב', {first:'times', not:['rover']}],
    ['אנגלית לכיתה ו', {only:english}],
    ['הגוף שלי', {only:['body']}],
    // "לומה" is a name. It is not "מה" behind two letters.
    ['לומה', {first:'market', not:['times']}],
    // A number is part of a name where no class or age stands beside it.
    ['5 יחידות', {first:'five'}],
  ],
  'a word that no game is about finds nothing': [
    ...['עיגול', 'משולש', 'שירים', 'בדיחות', 'לצייר', 'עוגה', 'משפחה', 'חתונה', 'שביט', 'הורים', 'דף להורים', 'לבשל', 'רעידת אדמה', 'ללאתוצאה']
      .map(word => [word, {none:true}]),
    ['כח המשיכה', {first:'physics', not:['sequences', 'en', 'it']}],
    ['כוח המשיכה', {first:'physics'}],
  ],
  'a real misspelling is still caught, and is named as a guess': [
    ...['מתמטיקא', 'מטמטיקה', 'מתמתיקה', 'מתימטיקה', 'מתמאטיקה'].map(word => [word, {guess:'מתמטיקה', has:['daily', 'times', 'five', 'quant']}]),
    ...['אנגליט', 'אינגלית', 'ענגלית'].map(word => [word, {guess:'אנגלית', only:english}]),
    ['אלגרבה', {guess:'אלגברה', only:['five']}],
    ['רוובט', {guess:'רובוט', first:'rover'}], ['רובות', {guess:'רובוט', first:'rover'}], ['רובוטט', {guess:'רובוט', first:'rover'}],
    ['אסטרנומיה', {guess:'אסטרונומיה', only:['astronomy']}],
    ['כפלל', {guess:'כפל', first:'times'}],
    ['קומיקש', {guess:'קומיקס', has:['comics', 'en', 'it']}], ['קומקס', {guess:'קומיקס', has:['comics', 'en', 'it']}],
    ['שאון', {guess:'שעון', first:'class-clock'}],
    ['פיצא', {guess:'פיצה', only:['market']}],
    ['פזיקה', {guess:'פיזיקה', only:['physics']}], ['פיזקה', {guess:'פיזיקה', only:['physics']}], ['פיסיקא', {guess:'פיסיקה', only:['physics']}],
    ['מורסס', {guess:'מורס', only:['morse']}],
    ['כוחבים', {guess:'כוכבים', first:'astronomy'}],
    // One wrong letter in a long word. The first letter is hers.
    ['מתמטיקב', {guess:'מתמטיקה', has:['times']}], ['אסטרונוניה', {guess:'אסטרונומיה', only:['astronomy']}],
    // A word that some game knows is never bent into another word.
    ['ריח', {only:['body']}], ['ירח', {first:'astronomy'}], ['קוד', {has:['rover', 'morse']}],
  ],
  'a small word on the front of a word': [
    ['הלב', {only:['body']}], ['בלב', {only:['body']}], ['היד', {only:['body']}], ['הדם', {only:['body']}],
    ['איך עובד הלב', {only:['body']}],
    ['מפות', {only:['routes']}],
    ['לשון', {only:['analogies', 'context']}],
    ['בחלל', {first:'astronomy', has:['knowledge', 'rover']}], ['מהחלל', {first:'astronomy'}], ['לחלל', {first:'astronomy'}],
    ['לאנגלית', {only:english}], ['באנגלית', {only:english}],
    ['הירח', {first:'astronomy'}], ['לירח', {first:'astronomy'}], ['בשעון', {first:'class-clock'}],
    ['במשוואות', {first:'five'}], ['בחשבון', {first:'times'}],
    // "מספרים" is its own word, and not "ספרים" behind a letter.
    ['מספרים', {has:planets, not:['comics']}], ['ספרים', {first:'comics'}],
  ],
  'who is there': [
    ['לומה', {has:['market', 'class-clock', 'class-measure', 'feelings'], not:['middot']}],
    ['רוני', {has:['rover', 'typing', 'morse', 'middot', ...arcade], not:['feelings']}],
    ['קפלר', {has:['times', 'mind', 'knowledge', 'comics'], not:['feelings', 'middot']}],
  ],
  'stars, sums and maths': [
    ['כוכבים', {first:'astronomy', has:planets}], ['כוכב', {first:'astronomy', has:planets}],
    ['כוכב הסדרות', {only:['sequences']}], ['כוכב המכונות', {only:['machines']}],
    ['חשבון', {first:'times', has:planets, order:['quant', 'sequences']}],
    ['arithmetic', {first:'operators', has:planets}],
    ['math', {first:'times', has:['five', 'quant', 'daily']}], ['maths', {first:'times', has:['five', 'quant', 'daily']}],
  ],
  'stories and reading in Hebrew': [
    ['סיפורים', {first:'comics', has:['middot', 'knowledge'], order:['middot', 'en']}],
    ['סיפור', {first:'comics', order:['middot', 'it']}],
    ['עברית', {has:['analogies', 'context', 'comics'], order:['context', 'en']}],
    ['לקרוא', {first:'comics', order:['comics', 'class-clock']}],
    ['ללמוד לקרוא', {first:'comics', order:['comics', 'class-clock']}],
    ['לקרוא שעון', {only:['class-clock']}],
  ],
  'names she sees on the screen': [
    ['תחנת הקשר', {only:['morse']}], ['תא הטייס', {only:['typing']}],
    ...rooms.map(name => [name, {only:['five']}]),
  ],
  'the other keyboard': [
    ['fpk', {keys:'כפל', first:'times'}], ['kuj vfpk', {keys:'לוח הכפל', only:['times']}], ['tbdkh,', {keys:'אנגלית', only:english}],
    ['eunhex', {keys:'קומיקס', has:['comics']}], ['צשאי', {keys:'math', first:'times'}], ['קמעךןדי', {keys:'english', only:english}],
    // Her own word comes first. A reading through the other keyboard is only tried when it finds nothing.
    ['english', {only:english}], ['כפל', {first:'times'}],
    // "w" is not a Hebrew letter key, and three chance letters are not a word.
    ['worth', {none:true}], ['zzz', {none:true}], ['אבג', {none:true}],
  ],
  'plain words for what is in the games': [
    ['שעה', {only:['class-clock']}], ['דקה', {only:['class-clock']}], ['מדוזה', {only:['reef']}], ['מדוזות', {only:['reef']}],
    ['פלוס', {only:['operators']}], ['מינוס', {only:['operators']}],
    ['נפטון', {only:['astronomy']}], ['אורנוס', {only:['astronomy']}], ['פלנטה', {only:['astronomy']}],
    ['כח', {first:'physics'}], ['תוכנה', {only:['rover']}], ['איך כותבים תוכנה', {only:['rover']}],
    ['ענן', {only:['sky']}], ['גג', {only:['cat']}], ['גאומטריה', {first:'five', has:['quant', 'mind']}],
  ],
};
for (const [what, rows] of Object.entries(reviewed)) test(what, () => { for (const [query, want] of rows) check(query, want); });

test('the words a girl or a parent would type bring the right game first', () => {
  const expected = {
    times:['כפל', 'לוח הכפל', 'לוח כפל', 'הכפלות', 'multiplication', 'לוח הכפל עד 10', 'לומדים כפל', 'חשבון'],
    operators:['חיבור', 'חיסור', 'חילוק', 'סימנים'],
    sequences:['סדרות', 'סדרה', 'דפוסים'], machines:['פונקציות', 'מכונות'], routes:['מסלולים', 'מסלול', 'חצים'],
    five:['אלגברה', 'משוואות', 'משוואה', 'במשוואות', 'נעלם', 'גיאומטריה', 'גאומטריה', 'הסתברות', 'סיכויים', 'גרפים', 'בגרות', '5 יחידות', 'תיכון'],
    quant:['בעיות מילוליות', 'ממוצע', 'שארית'], daily:['האתגר היומי', 'חידה יומית'],
    mind:['קיפולי נייר', 'קוביות', 'סימטריה', 'צורות', 'כספת', 'puzzle'],
    logic:['היגיון', 'הגיון', 'לוגיקה', 'בלשית'],
    market:['קניות', 'עודף', 'פיצה', 'שברים', 'שברים בפיצה', 'מבצעים', 'fractions'],
    'class-clock':['שעון', 'שעונים', 'לקרוא שעון', 'איך קוראים שעון', 'clock'],
    'class-measure':['סנטימטר', 'מדידה', 'ליטרים', 'קילוגרם', 'המרת יחידות'],
    rover:['רובוט', 'הרובוט', 'לתכנת', 'לולאות', 'coding', 'robot'], typing:['הקלדה', 'מקלדת'], morse:['מורס', 'שידור', 'morse'],
    en:['קומיקס באנגלית', 'אנגלית'], it:['איטלקית', 'italian'], 'english-words':['מילים באנגלית'],
    physics:['פיזיקה', 'פיסיקה', 'חשמל', 'מגנטים', 'חיכוך', 'אנרגיה', 'ניסויים'],
    astronomy:['חלל', 'מאדים', 'כוכבי לכת', 'הירח', 'ירח', 'שמש', 'אסטרונומיה', 'space'],
    body:['גוף האדם', 'לב', 'מוח', 'עצמות', 'שלד', 'שרירים', 'עיניים', 'שיניים', 'אנטומיה'],
    knowledge:['ידע כללי', 'היסטוריה', 'המצאות', 'חיות'], comics:['ספריית הקומיקס', 'ספרים'],
    feelings:['רגשות', 'רגש'], middot:['אדיבות', 'כבוד', 'עזרה'],
    sky:['מרוץ', 'מירוץ', 'טיסה'], cat:['חתול', 'חתולה'], reef:['דגים', 'צלילה', 'מדוזות'],
  };
  for (const [id, queries] of Object.entries(expected)) for (const query of queries) check(query, {first:id});
  // Two games are mazes, and both stand on the first page.
  check('מבוך', {only:['routes', 'rover']});
  assert.deepEqual(new Set(Object.keys(expected)).difference(new Set(games.map(game => game.id))), new Set(), 'every expected game exists');
});

test('the name of a game finds that game first', () => {
  for (const game of games) check(game.title, {first:game.id});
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
  assert.deepEqual(findGames('אלגברה', indexes), searchGames('אלגברה', indexes).games);
});

test('results narrow while she types and survive a slip', () => {
  for (const word of ['משוואות', 'שברים', 'אסטרונומיה', 'הקלדה', 'הירח', 'באנגלית']) {
    const goal = find(word)[0];
    for (let n = 2; n <= word.length; n++) assert.ok(find(word.slice(0, n)).includes(goal), word.slice(0, n));
  }
  for (const [slip, id] of [['מתמטיקא','daily'], ['אנגלת','en'], ['אלגרבה','five'], ['רוובט','rover'], ['אסטרנומיה','astronomy']])
    assert.equal(find(slip)[0], id, slip);
  for (const id of ['market', 'quant']) assert.ok(find('שברים פשוטים').includes(id), 'an extra word does not hide the games');
});

test('a word is half typed only while it can still grow', () => {
  // A final letter ends a word, and so does the word after it.
  assert.ok(find('ש').length && find('שב').includes('market'));
  assert.deepEqual(find('דף'), [], 'דף is not the beginning of דפוסים');
  assert.ok(find('דפ').includes('sequences'));
  assert.deepEqual(find('אי בי סי'), [], 'three short words are not three beginnings');
  assert.deepEqual(find('שברים בפיצ'), ['market'], 'the last word may still be growing');
  assert.deepEqual(find('לוח הכפ'), ['times']);
});

test('a guess says which word it read, for each game it shows', () => {
  const one = searchGames('חיבור וחיסר', indexes);
  assert.ok(one.games.length && one.guess, 'one sure word and one slip is still a guess');
  for (const game of one.games) assert.deepEqual(one.guess.get(game), ['חיסור']);
  assert.equal(searchGames('חיבור וחיסור', indexes).guess, null);
  const two = searchGames('אנגליט', indexes);
  assert.deepEqual(two.games.map(i => games[i].id).sort(), [...english].sort());
  // The word is shown as the game writes it, with its final letter.
  assert.deepEqual(searchGames('כוחבים', indexes).guess.get(games.findIndex(game => game.id === 'astronomy')), ['כוכבים']);
  assert.equal(searchGames('שברים בפיצה', indexes).partial, false);
  assert.equal(searchGames('שברים וטרקטורים', indexes).partial, true, 'some of the words');
  assert.equal(searchGames('משחקים', indexes).all, true);
});

test('niqqud, quotes, final letters and endings are read as the same word', () => {
  assert.equal(fold('לוּחַ ״הַכֶּפֶל״'), 'לוח הכפל');
  assert.equal(fold('ס״מ'), 'סמ');
  assert.equal(stem(fold('שברים')), stem(fold('שבר')));
  assert.equal(stem(fold('משוואות')), stem(fold('משוואה')));
  assert.equal(stem(fold('כוכבי')), stem(fold('כוכבים')));
  assert.equal(stem(fold('דם')), 'דמ');
  check('לוּחַ ״הַכֶּפֶל״', {only:['times']});
  check('ENGLISH', {only:english});
});

test('every idea offered after an empty search has games waiting', () => {
  for (const idea of ideas) check(idea, {has:find(idea).slice(0, 2)});
  for (const idea of ideas) assert.ok(find(idea).length > 1, idea);
});
