import assert from 'node:assert/strict';
import test from 'node:test';

// The trail is saved through the shared save interface. This stand-in is the account of one
// girl on one page: her local copies, the time of the last answer from the account, and a
// sync that the test completes by hand.
const docs = {}, saves = [], heard = [], listeners = {};
let answered = 0, waiting = [];
globalThis.window = {
  AstroAccounts:{
    scope:() => 'girl', available:() => true,
    status:() => ({user:{id:'girl', name:'נועה'}, cloud:true, at:answered}),
    load:key => structuredClone(docs[key] || {}),
    save:(key, value) => { docs[key] = structuredClone(value); saves.push(key); },
    sync:() => new Promise((resolve, reject) => waiting.push({resolve, reject})),
  },
  addEventListener(type, listener) { (listeners[type] ||= []).push(listener); },
  dispatchEvent(event) { heard.push(event.type); return true; },
};
const { localDay, startOfDay, stationKey } = await import('../daily-trail.js');
const { chooseLevel, keepTodaysTrail, markTodaysStops, swapTodaysStop, todaysTrail } = await import('../trail-store.js');

const now = +new Date(2026, 11, 10, 16), day = localDay(now), yesterday = localDay(now - 86400000);
const key = id => 'astromatika.' + id + '.v1';
const ids = trail => trail.stops.map(stop => stop.id);
const stationSaves = () => saves.filter(name => name === stationKey).length;
const puzzle = (seed, solved) => ({seed, at:5, assisted:false, solved, proofs:solved ? [[seed, 'a'.repeat(64)]] : []});
const plan = (date, at, names, more = {}) => ({day:date, at, stops:names.map(id => ({id, kind:'again', from:0})), ...more});
// A new page of one girl. `away` is how long ago the account last answered this page.
let pages = 0;
function start(saved = {}, away = 1000) {
  for (const name of Object.keys(docs)) delete docs[name];
  Object.assign(docs, structuredClone(saved));
  saves.length = heard.length = 0;
  waiting = [];
  answered = Date.now() - away;
  // Every test is another girl, so that nothing one page remembers reaches the next.
  const id = 'girl-' + (++pages);
  window.AstroAccounts.scope = () => id;
}
const moment = () => new Promise(resolve => setImmediate(resolve));
// The account answers: what other devices saved arrives in the local copies first.
async function answer(arrived = {}, reported = () => {}) {
  await moment();
  Object.assign(docs, structuredClone(arrived));
  answered = Date.now() + 1;
  // The account announces its new state before the request of this page returns.
  reported();
  for (const request of waiting.splice(0)) request.resolve();
  await moment();
}
async function noAnswer() {
  await moment();
  for (const request of waiting.splice(0)) request.reject(new Error('offline'));
  await moment();
}

test('a bit of everything is a choice that is written down', () => {
  start();
  chooseLevel(3, undefined, now);
  assert.equal(docs[stationKey].level, 3);
  assert.equal(todaysTrail(undefined, now + 1000).level, 3);
  chooseLevel(undefined, undefined, now + 2000);
  assert.equal(docs[stationKey].level, 0, 'a missing level would mean "this page knows no level"');
  assert.ok(!todaysTrail(undefined, now + 3000).level);
  assert.equal(todaysTrail(undefined, now + 3000).stops.length, 3);
});

test('a page the account has just answered plans and saves at once', async () => {
  start();
  const trail = todaysTrail(undefined, now);
  assert.equal(trail.stops.length, 3);
  assert.equal(docs[stationKey].trail.day, day);
  assert.equal(stationSaves(), 1);
  assert.deepEqual(ids(todaysTrail(undefined, now + 5000)), ids(trail));
  assert.equal(stationSaves(), 1);
  await moment();
  assert.equal(waiting.length, 0, 'nothing more to ask');
});

test('the trail of a new day starts from other games than the one that is still saved from yesterday', async () => {
  const names = ['mind','physics','times'], old = {...plan(yesterday, now - 86400000, names), stops:names.map(id => ({id, kind:'discover', from:0, done:true}))};
  // At once, on a page the account has just answered, and also as a suggestion while the account is asked.
  for (const away of [1000, 20 * 3600000]) {
    start({[stationKey]:{track:'mind', level:2, trail:old}}, away);
    const shown = ids(todaysTrail(undefined, now));
    assert.ok(!shown.some(id => names.includes(id)), shown.join());
    await answer();
    assert.equal(docs[stationKey].trail.day, day);
    assert.deepEqual(ids(docs[stationKey].trail), shown);
  }
});

test('a map left open overnight asks the account first and takes the trail she already has today', async () => {
  // The tablet still holds yesterday. On the phone she replaced a stop this morning and played.
  const old = plan(yesterday, now - 86400000, ['mind','body','market']);
  start({[stationKey]:{track:'mind', trail:old}}, 20 * 3600000);
  const shown = todaysTrail(undefined, now);
  assert.equal(shown.stops.length, 3);
  assert.equal(docs[stationKey].trail.day, yesterday, 'nothing is saved before the account answers');
  assert.equal(stationSaves(), 0);
  await moment();
  assert.equal(waiting.length, 1, 'the account is asked');
  assert.deepEqual(ids(todaysTrail(undefined, now + 50)), ids(shown), 'the same suggestion while waiting');
  await moment();
  assert.equal(waiting.length, 1, 'one question is enough');
  const hers = plan(day, now - 8 * 3600000, ['en','physics','rover'], {kept:true});
  await answer({[stationKey]:{track:'en', trail:hers}});
  assert.deepEqual(ids(todaysTrail(undefined, now + 100)), ['en','physics','rover']);
  assert.equal(stationSaves(), 0, 'her trail is taken as it is');
  assert.deepEqual(docs[stationKey].trail, hers);
  assert.ok(heard.includes('academy-trail-updated'), 'the open map is told to draw the trail again');
});

test('work that arrives from another device is where the new trail starts, not progress in it', async () => {
  const old = plan(yesterday, now - 2 * 86400000, ['mind','body','market']);
  start({[stationKey]:{track:'mind', trail:old}}, 44 * 3600000);
  const shown = todaysTrail(undefined, now);
  assert.equal(stationSaves(), 0);
  // Yesterday she played on the phone. None of it has reached this page yet.
  await answer({
    [key('mind')]:{slots:{'fold/1':puzzle(3, true), 'fold/2':puzzle(3, true)}},
    [key('body')]:{tours:{itch:4, sweat:4}, last:{id:'sweat', at:now - 86400000}},
    [key('market')]:{slots:{1:{...puzzle(4, true), draft:[]}}},
  }, () => {
    // That is not the moment to mark stops: the suggestion still counts from the old copies.
    markTodaysStops(now + 50);
    assert.equal(stationSaves(), 0);
  });
  const trail = todaysTrail(undefined, now + 100);
  assert.equal(stationSaves(), 1, 'the plan is saved once, after the answer');
  assert.equal(docs[stationKey].trail.day, day);
  assert.deepEqual(trail.stops.map(stop => stop.gained), [0, 0, 0]);
  assert.ok(trail.stops.every(stop => !stop.done), ids(trail).join());
  assert.equal(shown.stops.length, 3);
});

test('without an answer the suggestion waits unsaved, and her first step on the map keeps it', async () => {
  const old = plan(yesterday, now - 86400000, ['mind','body','market']);
  start({[stationKey]:{track:'mind', trail:old}}, 20 * 3600000);
  const shown = todaysTrail(undefined, now);
  await noAnswer();
  assert.deepEqual(ids(todaysTrail(undefined, now + 100)), ids(shown));
  assert.equal(stationSaves(), 0);
  // She presses the play button of a stop.
  keepTodaysTrail();
  assert.equal(stationSaves(), 1);
  assert.deepEqual(ids(docs[stationKey].trail), ids(shown));
  assert.equal(docs[stationKey].trail.kept, undefined, 'opening a game is not yet work');
  keepTodaysTrail();
  assert.equal(stationSaves(), 1);
});

test('replacing a stop or choosing a level works on a waiting suggestion and marks the trail as hers', async () => {
  const old = plan(yesterday, now - 86400000, ['mind','body','market']);
  start({[stationKey]:{track:'mind', trail:old}}, 20 * 3600000);
  const shown = todaysTrail(undefined, now);
  const next = swapTodaysStop(shown.stops[0].id, now + 10);
  assert.ok(next && next !== shown.stops[0].id);
  assert.equal(docs[stationKey].trail.kept, true);
  assert.deepEqual(ids(docs[stationKey].trail).slice(1), ids(shown).slice(1));
  // The account answers later with nothing for today. Her trail stays.
  await answer();
  assert.deepEqual(ids(todaysTrail(undefined, now + 100)), ids(docs[stationKey].trail));
  assert.equal(stationSaves(), 1);

  start({[stationKey]:{track:'mind', trail:old}}, 20 * 3600000);
  todaysTrail(undefined, now);
  chooseLevel(3, undefined, now + 10);
  assert.equal(docs[stationKey].trail.kept, true);
  assert.equal(docs[stationKey].trail.day, day);
});

test('the first work in a stop marks the trail as hers', () => {
  start({[key('mind')]:{slots:{'fold/1':puzzle(3, false)}}});
  const trail = todaysTrail('mind', now);
  assert.equal(trail.stops[0].id, 'mind');
  assert.equal(docs[stationKey].trail.kept, undefined);
  docs[key('mind')] = {slots:{'fold/1':puzzle(3, true)}};
  assert.equal(todaysTrail('mind', now + 1000).stops[0].gained, 1);
  assert.equal(docs[stationKey].trail.kept, true);
  assert.equal(stationSaves(), 2);
  todaysTrail('mind', now + 2000);
  assert.equal(stationSaves(), 2, 'written once');
});

test('a trail of another day that keeps arriving from a device with another clock is never answered with a new plan', () => {
  start();
  const hers = todaysTrail(undefined, now);
  assert.equal(stationSaves(), 1);
  // The tablet's clock shows tomorrow, and after it yesterday. With every poll its trail is back in the document.
  for (const other of [localDay(now + 86400000), yesterday, '2031-01-05']) {
    for (let poll = 0; poll < 4; poll++) {
      docs[stationKey] = {...docs[stationKey], trail:plan(other, now + poll, ['en','physics','rover'])};
      assert.deepEqual(ids(todaysTrail(undefined, now + 1000 + poll)), ids(hers), 'she keeps seeing the trail of her own day');
      assert.equal(docs[stationKey].trail.day, other, 'and the document is left alone');
    }
  }
  assert.equal(stationSaves(), 1, 'a poll never causes a plan and a save');
  // What she does is still saved, once.
  assert.equal(hers.stops[0].id, 'mind');
  docs[key('mind')] = {slots:{'fold/1':puzzle(2, false)}};
  assert.equal(todaysTrail(undefined, now + 5000).stops[0].gained, 1);
  assert.equal(stationSaves(), 2);
  assert.equal(docs[stationKey].trail.day, day);
  docs[stationKey] = {...docs[stationKey], trail:plan(localDay(now + 86400000), now + 9, ['en','physics','rover'])};
  assert.equal(todaysTrail(undefined, now + 6000).stops[0].gained, 1);
  assert.equal(stationSaves(), 2);
});

test('a stop she finished stays finished when she plays the same training again', () => {
  const at = startOfDay(day) + 3600000;
  const five = slot => ({completed:{}, placement:{}, transfers:[], slots:{'cups/0/practice':slot}});
  start({[stationKey]:{track:'five', trail:{day, at:now, stops:[
    {id:'five', kind:'discover', from:0}, {id:'physics', kind:'discover', from:0}, {id:'mind', kind:'discover', from:0}]}}});
  assert.equal(todaysTrail('five', now).stops[0].done, false);
  docs[key('five')] = five({id:'0001797933600000-trailtrail', at, closed:true});
  assert.equal(todaysTrail('five', now + 1000).stops[0].done, true);
  assert.deepEqual(docs[stationKey].trail.stops[0], {id:'five', kind:'discover', from:0, done:true});
  assert.equal(docs[stationKey].trail.kept, true);
  // "Again" replaces the receipt of the finished round with a new draft.
  docs[key('five')] = five({id:'0001797933700000-trailagain', at:at + 60000, rev:1, draft:{index:0, answers:[]}});
  const after = todaysTrail('five', now + 2000);
  assert.deepEqual([after.stops[0].done, after.stops[0].gained], [true, 1]);
  assert.equal(stationSaves(), 1, 'the mark is written once');
});

test('the mark is written when the game saves, also when she never returns to the map', () => {
  const at = startOfDay(day) + 3600000;
  start({[stationKey]:{track:'five', trail:{day, at:now, stops:[
    {id:'five', kind:'discover', from:0}, {id:'physics', kind:'discover', from:0}, {id:'mind', kind:'discover', from:0}]}}});
  assert.equal(listeners['academy-account-status']?.length, 1, 'the store listens to the account');
  markTodaysStops(now);
  assert.equal(stationSaves(), 0, 'nothing to write before she plays');
  docs[key('five')] = {completed:{}, placement:{}, transfers:[], slots:{'cups/0/practice':{id:'0001797933600000-trailtrail', at, closed:true}}};
  markTodaysStops(now + 1000);
  assert.equal(docs[stationKey].trail.stops[0].done, true);
  markTodaysStops(now + 2000);
  assert.equal(stationSaves(), 1);
  // On a day without a trail the listener plans nothing.
  start({[stationKey]:{track:'five', trail:plan(yesterday, now - 86400000, ['mind','body','market'])}});
  markTodaysStops(now);
  assert.equal(stationSaves(), 0);
  assert.equal(docs[stationKey].trail.day, yesterday);
});

// The algebra road, driven through the modules of the game itself.
const five = await import('../five-progress.js');
const { startPractice, practiceAction } = await import('../practice-memory.js');
window.AstroAccounts.canPlay = () => true;
// She presses "something else" until the stop she wants is on the trail.
function bring(id, at) {
  for (let press = 0; press < 90; press++) {
    const trail = todaysTrail(undefined, at + press);
    const index = trail.stops.findIndex(stop => stop.id === id);
    if (index >= 0) return index;
    swapTodaysStop(trail.stops[press % 3].id, at + press);
  }
  throw new Error(id + ' never came up');
}
const round = async (level = 0) => {
  const attempt = five.newFiveAttempt();
  await five.fiveDraftWriter('balance', level, 'practice', attempt)({index:1});
  await five.finishFive('balance', level, 'practice', attempt, true);
};
const cards = async (run, count) => {
  for (let card = 0; card < count; card++) {
    run = await practiceAction(run, 'answer', {answer:5, correct:true});
    run = await practiceAction(run, 'next');
  }
  return run;
};
const skills = ['n-fractions','n-percent','s-area','d-mean','a-solve'];

test('one whole round in the training ground finishes the algebra stop', async () => {
  start();
  const at = Date.now();
  chooseLevel(3, undefined, at);
  const place = bring('five', at);
  const stop = () => todaysTrail(undefined, Date.now()).stops[place];
  assert.deepEqual([stop().done, stop().gained], [false, 0]);
  let run = await startPractice(skills);
  assert.equal(run.items.length, 4);
  run = await cards(run, 3);
  assert.equal(stop().done, false, 'three cards are not yet a round');
  await cards(run, 1);
  assert.equal(stop().done, true, 'the first whole round, on one topic, is one training');
});

test('a round she left in the training ground is finished by the cards that remain', async () => {
  start();
  const at = Date.now();
  let run = await startPractice(skills, 'n-percent');
  run = await cards(run, 2);
  chooseLevel(3, undefined, at + 5000);
  const place = bring('five', at + 5000);
  const stop = () => todaysTrail(undefined, Date.now() + 9000).stops[place];
  assert.equal(stop().done, false, 'what she did before the stop was offered is where it starts');
  await cards(run, 2);
  assert.equal(stop().done, true);
});

test('repeating a level she already finished today counts as a training', async () => {
  start();
  const at = Date.now();
  await round();
  chooseLevel(3, undefined, at + 5000);
  const place = bring('five', at + 5000);
  const stop = () => todaysTrail(undefined, Date.now() + 9000).stops[place];
  assert.equal(stop().done, false, 'the round of this morning is where the stop starts');
  const attempt = five.newFiveAttempt();
  await five.fiveDraftWriter('balance', 0, 'practice', attempt)({index:1});
  assert.equal(stop().done, false, 'an opened round is not yet a finished one');
  await five.finishFive('balance', 0, 'practice', attempt, true);
  assert.equal(stop().done, true, 'the same level again, three tasks, is new work');
});

// The multiplication lab, with the writer the game itself uses. It keeps the twelve newest rounds.
const times = await import('../times-progress.js');
async function timesRound() {
  const id = times.newTimesAttempt(), answers = [], started = Date.now(), tail = id.slice(-8);
  const facts = ['2x3','4x5','6x7','3x8','9x2','5x5'];
  const draft = (phase, k) => ({mode:'daily', row:0, current:facts[k], promptId:'p' + k + '-' + tail, phase, answers:[...answers], helped:false, startedAt:started + k});
  await times.saveTimesDraft(id, draft('question', 0));
  for (let k = 0; k < 6; k++) {
    const [a, b] = facts[k].split('x').map(Number);
    answers.push({id:facts[k], correct:true, fast:true, assisted:false});
    await times.recordTimesAnswer(id, {id:facts[k], attemptId:'p' + k + '-' + tail, at:started + k, answer:String(a * b), elapsedMs:900}, draft('feedback', k));
    if (k < 5) await times.saveTimesDraft(id, draft('question', k + 1));
  }
}
const closedRounds = () => Object.values(docs[key('times')]?.sessions || {}).filter(run => run.closed).length;
// The clock of this device, moved for a while.
async function withClock(shift, play) {
  const real = Date.now;
  Date.now = () => real() + shift;
  try { await play(); } finally { Date.now = real; }
}

test('after twelve rounds in one day another round still finishes the multiplication stop', async () => {
  start();
  for (let count = 0; count < 12; count++) await timesRound();
  assert.equal(closedRounds(), 12);
  const at = Date.now();
  const place = bring('times', at);
  const stop = () => todaysTrail(undefined, Date.now()).stops[place];
  assert.deepEqual([stop().done, stop().gained], [false, 0], 'what she played before the stop was offered is where it starts');
  await timesRound();
  assert.equal(closedRounds(), 12, 'the lab keeps twelve rounds, so the number of rounds does not grow');
  assert.equal(stop().done, true);
});

test('rounds dated next year by a wrong clock neither finish the multiplication stop nor block it', async () => {
  start();
  await withClock(366 * 86400000, async () => { for (let count = 0; count < 12; count++) await timesRound(); });
  const at = Date.now();
  const place = bring('times', at);
  const stop = () => todaysTrail(undefined, Date.now()).stops[place];
  assert.deepEqual([stop().done, stop().gained], [false, 0], 'a round dated next year is not work of today');
  await timesRound();
  assert.equal(stop().done, true, 'a round with the right clock counts');
});

test('a multiplication round she left open is finished by the answers that remain', async () => {
  start();
  const id = times.newTimesAttempt(), started = Date.now(), tail = id.slice(-8);
  const facts = ['2x3','4x5','6x7','3x8','9x2','5x5'], answers = [];
  const draft = (phase, k) => ({mode:'daily', row:0, current:facts[k], promptId:'p' + k + '-' + tail, phase, answers:[...answers], helped:false, startedAt:started + k});
  const reply = async k => {
    answers.push({id:facts[k], correct:true, fast:true, assisted:false});
    await times.recordTimesAnswer(id, {id:facts[k], attemptId:'p' + k + '-' + tail, at:started + k, answer:'0', elapsedMs:900}, draft('feedback', k));
    if (k < 5) await times.saveTimesDraft(id, draft('question', k + 1));
  };
  await times.saveTimesDraft(id, draft('question', 0));
  for (let k = 0; k < 3; k++) await reply(k);
  const at = Date.now() + 5;
  const trail = todaysTrail('times', at);
  assert.deepEqual(trail.stops.map(stop => [stop.id, stop.kind])[0], ['times', 'continue']);
  for (let k = 3; k < 6; k++) await reply(k);
  assert.equal(todaysTrail('times', Date.now() + 9).stops[0].done, true);
});

test('free play in the algebra road is not a round she left open', async () => {
  start();
  // The lab she plays in freely is saved as a draft that never closes.
  await five.fiveDraftWriter('balance', 0, 'free', five.newFiveAttempt())({index:1});
  const at = Date.now() + 5;
  chooseLevel(3, 'five', at);
  let stop = todaysTrail('five', at).stops.find(item => item.id === 'five');
  assert.ok(!stop || stop.kind !== 'continue', 'nothing in free play can finish a stop');
  const place = bring('five', at);
  stop = todaysTrail('five', at + 200).stops[place];
  assert.deepEqual([stop.kind, stop.href], ['again', '#five']);
  // A level she began is a round she can finish.
  await five.fiveDraftWriter('balance', 0, 'practice', five.newFiveAttempt())({index:1});
  swapTodaysStop(stop.id, at + 300);
  const again = bring('five', at + 400);
  stop = todaysTrail('five', Date.now() + 500).stops[again];
  assert.deepEqual([stop.kind, stop.href], ['continue', '#five/resume']);
});
