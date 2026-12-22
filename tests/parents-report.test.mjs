import assert from 'node:assert/strict';
import test from 'node:test';
import { parentsReport } from '../parents-report.js';
import { advanceTimes } from '../times-engine.js';
import { subjects } from '../game-directory.js';
import { fiveGames } from '../five-curriculum.js';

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
  assert.match(entry(helped, 'mind').practising, /ברמז/);
  assert.equal(entry(helped, 'market').alone, '');
  // Five correct answers after hints are still zero answers without help.
  assert.match(entry(helped, 'quant').alone, /בלי עזרה על 0 מתוך 5/);
  assert.match(entry(helped, 'quant').practising, /תרגול נוסף/);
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
