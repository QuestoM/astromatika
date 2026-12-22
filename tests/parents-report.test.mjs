import assert from 'node:assert/strict';
import test from 'node:test';
import { parentsReport } from '../parents-report.js';
import { advanceTimes } from '../times-engine.js';
import { subjects } from '../game-directory.js';
import { fiveGames } from '../five-curriculum.js';
import { updateStage } from '../workshop-progress.js';

const key = id => 'astromatika.' + id + '.v1';
const now = Date.UTC(2026, 11, 10, 12), hour = 3600000;
const report = docs => parentsReport(name => docs[key(name.split('.')[1])] || {}, now);
const entry = (docs, id) => report(docs).entries.find(item => item.id === id);

test('a new account has an empty report and every learning subject is still waiting', () => {
  const {entries, waiting} = report({});
  assert.deepEqual(entries, []);
  assert.deepEqual(waiting, subjects.filter(subject => subject.id !== 'arcade').map(subject => subject.title));
});

test('multiplication separates what she solved alone, what lasted and what is returning now', () => {
  let doc = {};
  const answer = (id, value, at, elapsedMs = 1500) => { doc = advanceTimes(doc, {id, answer:value, at, attemptId:'a' + at + id, elapsedMs, extraMs:0}); };
  answer('2x2', 4, now - 90 * hour); answer('2x2', 4, now - 60 * hour); answer('2x2', 4, now - 30 * hour);
  answer('7x8', 54, now - 5 * hour);
  const times = entry({[key('times')]:doc}, 'times');
  assert.match(times.alone, /בלי עזרה 1 מתוך 100/);
  assert.match(times.practising, /7\s×\s8/);
  assert.doesNotMatch(times.practising, /2\s×\s2/);
  assert.match(times.ask, /7\s×\s8/);
});

test('help never appears as independent success', () => {
  const slot = (assisted, proofs) => ({seed:4, at:5, assisted, solved:true, proofs, draft:[]});
  const helped = {[key('mind')]:{slots:{'fold/1':slot(true, [])}}, [key('market')]:{slots:{1:slot(true, [])}},
    [key('research')]:{stats:{quant:{rounds:1, best:0, bestCorrect:5}}, due:{'quant/rate':{level:1, group:'g', after:1}}}};
  assert.equal(entry(helped, 'mind').alone, '');
  assert.match(entry(helped, 'mind').practising, /^בשלב אחד פתרה אחרי רמז או ניסיון נוסף/);
  assert.equal(entry(helped, 'market').alone, '');
  // Five correct answers after hints are still zero answers without help, and a zero is not held up to her.
  assert.equal(entry(helped, 'quant').alone, '');
  assert.match(entry(helped, 'quant').practising, /^סיימה סיבוב אחד\. .*תרגול נוסף\.$/);
  assert.doesNotMatch(JSON.stringify(report(helped)), /0 מתוך/);
  const alone = {[key('mind')]:{slots:{'fold/1':slot(false, [[2,'a'.repeat(64)], [4,'b'.repeat(64)]])}}};
  assert.match(entry(alone, 'mind').alone, /לבד, בלי רמז, 1 מתוך 120/);
});

test('private stories never reach the page, and a visited subject is no longer waiting', () => {
  const docs = {[key('knowledge')]:{explored:['gecko-feet'], solved:[], proofs:{'feel-bus':['reflection']}, marks:{}},
    [key('comics')]:{choices:{'kepler-10':1}, bookmarks:{kepler:12}, lastBook:'kepler'}, [key('station')]:{track:'knowledge'}};
  const {entries, waiting} = report(docs);
  assert.deepEqual(entries.map(item => item.id), ['knowledge']);
  assert.doesNotMatch(JSON.stringify(entries), /feel|bus|kepler|קומיקס|חברות/);
  assert.ok(!waiting.includes('סקרנות וסיפורים'));
});

test('the last game opens the list and every line ends as a sentence', () => {
  const docs = {[key('station')]:{track:'body'}, [key('body')]:{tours:{itch:4, sweat:4}}, [key('progress')]:{missions:3, xp:30, completed:{'0-0':true}},
    [key('typing')]:{practiced:[0,1,2], passed:[0]}, [key('morse')]:{foundation:{completed:true}, evidence:{א:{receive:{attempts:3, clean:2}}}},
    [key('vocabulary')]:{version:1, words:{'word-map':{stage:2, seen:3, due:now - 1, proofDays:[5]}}}, [key('dialogue')]:{books:{'en-frame':{page:4, at:9, seen:[1,2,3,4], marks:{}}}},
    [key('physics')]:{scenes:{inertia:{discoveries:2, mastered:true}}}, [key('five')]:{completed:{}, slots:{}, transfers:[fiveGames[0].id + '/0/0']}};
  const {entries} = report(docs);
  assert.equal(entries[0].id, 'body');
  assert.deepEqual(entries.map(item => item.id).sort(), ['body','en','english-vocabulary','five','math','morse','physics','typing']);
  for (const item of entries) for (const text of [item.alone, item.practising, item.ask].filter(Boolean)) {
    assert.match(text, /[.?]$/, item.id + ': ' + text);
    assert.doesNotMatch(text, /undefined|NaN|null| {2}/, item.id);
  }
});

test('the row of what she does alone holds only what the record proves', () => {
  // A mission counts after hints, and a tour or a discovery after a second try.
  const docs = {[key('progress')]:{missions:3, xp:30, completed:{'0-0':true}}, [key('body')]:{tours:{itch:4, sweat:4}},
    [key('knowledge')]:{explored:['gecko-feet','tardigrades'], solved:['gecko-feet'], proofs:{}, marks:{}},
    [key('dialogue')]:{books:{'en-frame':{page:4, at:9, seen:[1,2,3,4], marks:{}}}},
    [key('research')]:{stats:{logic:{rounds:2, best:4, bestCorrect:5}}}};
  for (const id of ['math','body','knowledge','en']) assert.equal(entry(docs, id).alone, '', id);
  assert.match(entry(docs, 'body').practising, /^סיימה 2 מתוך \d+ סיורים/);
  assert.match(entry(docs, 'knowledge').practising, /^קראה 2 מתוך \d+ תגליות\. ענתה על השאלות בתגלית אחת\.$/);
  assert.equal(entry(docs, 'en').practising, 'פתחה 4 עמודים בקומיקס באנגלית.');
  assert.equal(entry(docs, 'logic').alone, 'בסיבוב הטוב ביותר ענתה בלי עזרה על 4 מתוך 5 שאלות.');
  assert.equal(entry(docs, 'logic').practising, 'סיימה 2 סיבובים.');
  assert.doesNotMatch(JSON.stringify(report(docs)), /האזינה|ענתה לבד/);
});

test('a number takes a maqaf after a prefix letter, and one item needs none', () => {
  const typing = practiced => entry({[key('typing')]:{practiced, passed:[]}}, 'typing').practising;
  assert.match(typing([0]), /^התאמנה בתחנה אחת של/);
  assert.match(typing([0,1]), /^התאמנה ב־2 תחנות של/);
  assert.match(typing([0,1,2,3,4]), /^התאמנה ב־5 תחנות של/);
  const five = n => entry({[key('five')]:{completed:{}, slots:{}, transfers:fiveGames.slice(0, n).map(game => game.id + '/0/0')}}, 'five').alone;
  assert.match(five(1), /גם בסיפור חדש אחד\./);
  assert.match(five(2), /גם ב־2 סיפורים חדשים\./);
  const slots = n => Object.fromEntries(Array.from({length:n}, (_, i) => ['fold/' + (i + 1), {seed:4, at:5, assisted:true, solved:true, proofs:[], draft:[]}]));
  assert.match(entry({[key('mind')]:{slots:slots(2)}}, 'mind').practising, /^ב־2 שלבים פתרה/);
  const all = report({[key('typing')]:{practiced:[0,1,2], passed:[0]}, [key('mind')]:{slots:slots(3)},
    [key('knowledge')]:{explored:['gecko-feet','tardigrades'], solved:['gecko-feet','tardigrades'], proofs:{}, marks:{}},
    [key('physics')]:{scenes:{inertia:{discoveries:2, mastered:true}, drag:{discoveries:2, mastered:true}}},
    [key('vocabulary')]:{version:1, words:{'word-map':{stage:2, seen:3, due:now - 1, proofDays:[5]}}}});
  const text = JSON.stringify(all.entries);
  // No Hebrew letter may touch a digit: the reader would meet ב2 in the middle of a sentence.
  assert.doesNotMatch(text, /[א-ת]\d/);
  assert.match(text, /ב־2 תגליות/);
  assert.match(text, /אייתה/);
  assert.doesNotMatch(text, /איייתה/);
});

test('a subject with saved work is not listed as waiting, also before the first star', () => {
  // Saved the way the workshops save: one mission solved at the first try in each of two stages.
  const docs = {[key('comics')]:{choices:{}, bookmarks:{kepler:12}, lastBook:'kepler'}, [key('body')]:{tours:{itch:2}, last:{id:'itch', at:1}},
    [key('typing')]:{practiced:[0], passed:[0]}};
  for (const workshop of ['rover', 'market']) {
    const api = {workshop, load:() => docs[key(workshop)], save:doc => { docs[key(workshop)] = doc; }};
    for (const stage of [1, 2]) { updateStage(api, stage, 'enter'); updateStage(api, stage, 'correct', undefined, 0); }
  }
  const {entries, waiting} = report(docs);
  assert.deepEqual(entries.map(item => item.id), ['typing']);
  for (const title of ['חיי היום־יום', 'תכנות ותקשורת', 'גוף האדם', 'סקרנות וסיפורים']) assert.ok(!waiting.includes(title), title);
  assert.ok(waiting.includes('פיזיקה') && waiting.includes('שפות'));
});

test('a saved document that cannot be read hides only what cannot be read', () => {
  const docs = {[key('knowledge')]:{explored:['gecko-feet'], solved:[], proofs:null, marks:{}}, [key('typing')]:{practiced:[0,1,2], passed:[0,1,2]},
    [key('times')]:'not a record', [key('research')]:{stats:{logic:{rounds:1, best:5, bestCorrect:5}}}};
  // The discovery she read is still known. Only the record of the private stories was unreadable.
  assert.deepEqual(report(docs).entries.map(item => item.id).sort(), ['knowledge', 'logic', 'typing']);
});
