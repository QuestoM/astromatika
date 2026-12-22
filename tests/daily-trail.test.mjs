import assert from 'node:assert/strict';
import test from 'node:test';
import { directory, parentOf } from '../game-directory.js';
import { interrupted, localDay, planTrail, readTrail, startOfDay, swapStop, trailGames, trailLevels, trailProgress, trailSize } from '../daily-trail.js';
import { mergeProgressKey } from '../progress-merge.js';
import { validStationDocument } from '../api/src/station-document.js';

const day = '2026-12-10', now = +new Date(2026, 11, 10, 16);
const key = id => 'astromatika.' + id + '.v1';
const reader = docs => name => docs[name] || {};
const ids = trail => trail.stops.map(stop => stop.id);
const topics = trail => new Set(ids(trail).map(id => parentOf(id).id));
const puzzle = (seed, solved, at = 5) => ({seed, at, assisted:false, solved, proofs:solved ? [[seed, 'a'.repeat(64)]] : []});

test('a first visit offers three new games from three subjects at every level, and the server accepts the plan', () => {
  const nothing = reader({});
  for (const level of [undefined, ...trailLevels.map(item => item.id)]) {
    for (let date = 1; date <= 28; date++) {
      const today = '2026-12-' + String(date).padStart(2, '0');
      const trail = planTrail({day:today, now:startOfDay(today) + 1000, read:nothing, level});
      assert.equal(trail.stops.length, trailSize);
      assert.equal(topics(trail).size, trailSize, ids(trail).join());
      assert.ok(trail.stops.every(stop => stop.kind === 'discover' && stop.from === 0));
      assert.equal(readTrail({trail}, today), trail);
      assert.equal(validStationDocument({track:'mind', trail, ...(level ? {level} : {})}), true);
    }
  }
});

test('an open mission comes first, a game that needs another look second and a new one last', () => {
  const docs = {
    [key('times')]:{version:1, facts:{}, sessions:{}, prefs:{}},
    [key('research')]:{version:1, due:{'logic/order':{level:1, group:'g', after:0}}, stats:{logic:{rounds:2, best:3}}, runs:{}},
    [key('mind')]:{slots:{'fold/1':puzzle(3, false)}},
  };
  const trail = planTrail({day, now, read:reader(docs), level:2, recent:'mind'});
  assert.deepEqual(trail.stops[0], {id:'mind', kind:'continue', from:2});
  // Logic shares a subject with the puzzle club. Another subject is preferred.
  assert.notEqual(trail.stops[1].id, 'logic');
  assert.equal(trail.stops[2].kind, 'discover');
  assert.equal(topics(trail).size, 3);
  delete docs[key('mind')];
  const next = planTrail({day, now, read:reader(docs), level:2});
  assert.deepEqual(next.stops[0], {id:'logic', kind:'strengthen', from:2});
});

test('a stop is finished only by new work inside its own game', () => {
  const docs = {[key('mind')]:{slots:{'fold/1':puzzle(3, false)}}};
  const trail = {day, at:now, stops:[
    {id:'mind', kind:'continue', from:2}, {id:'physics', kind:'discover', from:0}, {id:'times', kind:'discover', from:0}]};
  const done = () => trailProgress(trail, reader(docs), now).map(stop => stop.done);
  assert.deepEqual(done(), [false, false, false]);
  docs[key('mind')] = {slots:{'fold/1':puzzle(3, true)}};
  assert.equal(trailProgress(trail, reader(docs))[0].gained, 1);
  docs[key('mind')] = {slots:{'fold/1':puzzle(4, true)}};
  assert.deepEqual(done(), [true, false, false]);
  docs[key('physics')] = {scenes:{inertia:{attempts:1, discoveries:1}}};
  // A closed round from yesterday can't tick off today's stop.
  const run = at => ({['9'.repeat(16)]:{at, closed:true}});
  docs[key('times')] = {sessions:run(startOfDay(day) - 1)};
  assert.deepEqual(done(), [true, true, false]);
  // Nor can a round that a wrong clock dated later than this moment.
  docs[key('times')] = {sessions:run(now + 180000)};
  assert.deepEqual(done(), [true, true, false]);
  docs[key('times')] = {sessions:run(startOfDay(day) + 1)};
  assert.deepEqual(done(), [true, true, true]);
});

test('replacing a stop walks through other subjects and never touches the rest of the trail', () => {
  const read = reader({});
  let trail = planTrail({day, now, read, level:2});
  const others = trail.stops.slice(1), seen = [];
  for (let i = 0; i < 9; i++) {
    const previous = trail.stops[0].id;
    trail = swapStop({trail, id:previous, now, read, level:2});
    assert.notEqual(trail.stops[0].id, previous);
    assert.deepEqual(trail.stops.slice(1), others);
    assert.equal(topics(trail).size, 3);
    assert.ok(readTrail({trail}, day));
    seen.push(trail.stops[0].id);
  }
  assert.equal(new Set(seen).size, seen.length, 'nothing is offered twice while other games are waiting');
  assert.equal(swapStop({trail, id:'comics', now, read}), trail);
});

test('changing the level keeps a stop that was already started', () => {
  const read = reader({}), first = planTrail({day, now, read, level:1});
  const keep = [null, first.stops[1], null];
  const trail = planTrail({day, now, read, level:3, keep});
  assert.equal(trail.stops[1], first.stops[1]);
  assert.equal(topics(trail).size, 3);
});

test('a player who has tried everything still gets a full trail', () => {
  const books = Object.fromEntries(['frame','runway','midnight','scoop','radio','balloon'].flatMap(id =>
    ['en','it'].map(lang => [lang + '-' + id, {page:1, at:1, seen:Array.from({length:id === 'radio' || id === 'balloon' ? 48 : 18}, (_, i) => i + 1), marks:{}}])));
  const docs = {
    [key('dialogue')]:{books}, [key('typing')]:{passed:[0,1,2,3,4,5,6,7], practiced:[0,1,2,3,4,5,6,7]},
    [key('mind')]:{slots:{'fold/1':puzzle(9, true)}}, [key('market')]:{slots:{1:{...puzzle(9, true), draft:[]}}},
    [key('rover')]:{slots:{1:{...puzzle(9, true), draft:[]}}}, [key('progress')]:{missions:4, xp:10},
    [key('body')]:{tours:{itch:4}}, [key('knowledge')]:{explored:['gecko'], solved:['gecko'], proofs:{}, marks:{}},
    [key('physics')]:{scenes:{inertia:{discoveries:3}}}, [key('astronomy')]:{scenes:{moon:{discoveries:3}}},
    [key('research')]:{stats:Object.fromEntries(['quant','analogies','context','logic','class-clock','class-measure','english-words','english-radio'].map(id => [id, {rounds:2}]))},
    [key('vocabulary')]:{version:1, stats:{rounds:3}}, [key('morse')]:{foundation:{completed:true}, completed:[0]},
    [key('five')]:{slots:{'cups/0/practice':{id:'a', at:2, closed:true}}, completed:{}}, [key('times')]:{facts:{'1x1':{recent:[[5,'a',3]]}}, sessions:{}},
  };
  for (let date = 1; date <= 20; date++) {
    const today = '2026-12-' + String(date).padStart(2, '0');
    const trail = planTrail({day:today, now:startOfDay(today) + 5, read:reader(docs), level:2});
    assert.ok(readTrail({trail}, today));
    assert.equal(topics(trail).size, 3);
    assert.ok(trail.stops.every(stop => stop.kind !== 'discover'), ids(trail).join());
    assert.ok(!ids(trail).some(id => ['en','it','typing'].includes(id)), 'a finished collection cannot be a stop');
  }
});

test('a new day brings other games than the last trail, and only work she left halfway may wait there again', () => {
  const played = {
    [key('mind')]:{slots:{'fold/1':puzzle(9, true)}}, [key('market')]:{slots:{1:{...puzzle(9, true), draft:[]}}}, [key('rover')]:{slots:{1:{...puzzle(9, true), draft:[]}}},
    [key('body')]:{tours:{itch:4}}, [key('physics')]:{scenes:{inertia:{discoveries:3}}}, [key('astronomy')]:{scenes:{moon:{discoveries:3}}},
    [key('research')]:{stats:Object.fromEntries(['quant','logic','class-clock','class-measure','english-words','english-radio'].map(id => [id, {rounds:2}]))},
    [key('dialogue')]:{books:{'en-frame':{page:3, at:5, seen:[1,2,3], marks:{}}}},
  };
  // Sixty evenings of a girl who finishes every trail, before her first game and after many.
  for (const docs of [{}, played]) for (const level of [undefined, ...trailLevels.map(item => item.id)]) {
    let previous;
    for (let date = 1; date <= 60; date++) {
      const today = localDay(+new Date(2026, 11, date, 12));
      const trail = planTrail({day:today, now:startOfDay(today) + 5, read:reader(docs), level, previous});
      assert.equal(topics(trail).size, trailSize);
      assert.ok(!previous?.some(stop => ids(trail).includes(stop.id)), 'level ' + level + ', day ' + date + ': ' + ids(trail).join());
      previous = trail.stops.map(stop => ({...stop, done:true}));
    }
  }
  // The comic is open. It waits again on the morning after an evening she did not read, not after one she did.
  const next = done => planTrail({day, now, read:reader(played), level:2, previous:[{id:'en', kind:'continue', from:3, ...(done ? {done} : {})}, {id:'mind', kind:'again', from:9}, {id:'body', kind:'again', from:1}]});
  assert.deepEqual(next(false).stops[0], {id:'en', kind:'continue', from:3});
  assert.ok(!ids(next(true)).includes('en'));
  for (const done of [true, false]) assert.ok(!ids(next(done)).some(id => ['mind', 'body'].includes(id)), 'a finished puzzle or tour is not work she left halfway');
});

test('a saved plan is ignored on another day or when any part of it is unknown', () => {
  const trail = planTrail({day, now, read:reader({})});
  assert.equal(readTrail({trail}, '2026-12-11'), null);
  for (const broken of [{...trail, stops:trail.stops.slice(1)}, {...trail, stops:[trail.stops[0], trail.stops[0], trail.stops[1]]},
    {...trail, stops:[{...trail.stops[0], id:'middot'}, ...trail.stops.slice(1)]}, {...trail, stops:[{...trail.stops[0], kind:'bonus'}, ...trail.stops.slice(1)]}]) {
    assert.equal(readTrail({trail:broken}, day), null);
    assert.equal(validStationDocument({trail:broken}), false);
  }
  for (const extra of [{level:4}, {trail:{...trail, streak:3}}, {trail:{...trail, day:'today'}}])
    assert.equal(validStationDocument({track:'math', ...extra}), false);
  assert.equal(validStationDocument({track:'math', updatedAt:5}), true, 'records from earlier versions stay valid');
  assert.equal(localDay(startOfDay(day)), day);
  assert.ok(!trailGames.some(id => ['feelings','middot','comics','sky','cat','reef'].includes(id)),
    'private stories and arcade play are never assigned');
});

test('only a puzzle she left before solving counts as interrupted', () => {
  const read = slot => reader({[key('mind')]:{slots:{'fold/1':slot}}});
  const game = {id:'mind', resumeHref:'#mind/fold/1'};
  assert.equal(interrupted(game, read(puzzle(3, false))), true);
  assert.equal(interrupted(game, read(puzzle(3, true))), false);
  assert.equal(interrupted({id:'mind', resumeHref:''}, read(puzzle(3, false))), false);
  assert.equal(interrupted({id:'comics', resumeHref:'#comics/kepler/3'}, reader({})), true);
});

const suggestion = (date, at, id, more = {}) => ({day:date, at,
  stops:[{id, kind:'discover', from:0}, {id:'body', kind:'discover', from:0}, {id:'market', kind:'again', from:3}], ...more});
const mergeStations = (...sides) => mergeProgressKey(key('station'), ...sides);

test('two devices agree on one whole trail and navigation never erases it', () => {
  const plan = suggestion, merge = mergeStations;
  const base = {track:'mind', level:1, trail:plan('2026-12-09', 90, 'mind')};
  const left = {track:'rover', level:1, trail:plan(day, 100, 'rover')}, right = {track:'mind', level:3, trail:plan(day, 120, 'physics')};
  const both = merge(base, left, right);
  // Each device suggested a trail for the same day. The first suggestion stays.
  assert.deepEqual(both, {track:'rover', level:3, trail:left.trail});
  assert.deepEqual(merge(base, right, left), both);
  assert.deepEqual(merge(both, both, both), both);
  assert.deepEqual(merge(base, {...base, track:'body'}, left).trail, left.trail);
  // An older open tab writes the whole document and knows only about the track.
  assert.deepEqual(merge(base, {track:'typing'}, base).trail, base.trail);
});

test('a trail she changed or played in is not replaced by a later suggestion from another device', () => {
  const merge = (left, right) => mergeStations({}, {track:'mind', trail:left}, {track:'mind', trail:right}).trail;
  const hers = suggestion(day, 100, 'rover', {kept:true}), late = suggestion(day, 900, 'physics');
  assert.deepEqual(merge(hers, late), hers);
  assert.deepEqual(merge(late, hers), hers);
  // She changed the trail on both devices: the later change stands.
  const again = suggestion(day, 500, 'en', {kept:true});
  assert.deepEqual(merge(hers, again), again);
  assert.deepEqual(merge(again, hers), again);
  // A new day replaces the day before, whatever happened in it.
  const tomorrow = suggestion('2026-12-11', 50, 'logic');
  assert.deepEqual(merge(again, tomorrow), tomorrow);
  assert.deepEqual(merge(tomorrow, again), tomorrow);
  for (const trail of [hers, late, again, tomorrow]) {
    assert.equal(readTrail({trail}, trail.day), trail);
    assert.equal(validStationDocument({track:'mind', trail}), true);
  }
  for (const kept of [false, 1, 'yes', null])
    assert.equal(validStationDocument({track:'mind', trail:{...late, kept}}), false, 'the mark is either there or not: ' + kept);
});

test('a stop that carries the mark of a finished stop stays finished whatever its game saves next', () => {
  const at = startOfDay(day) + 3600000;
  const closed = {id:'0001797933600000-trailtrail', at, closed:true};
  // She pressed "again" in the same training: the receipt of the finished round is replaced by a new draft.
  const reopened = {id:'0001797933700000-trailagain', at:at + 60000, rev:1, draft:{index:0, answers:[]}};
  const docs = {[key('five')]:{completed:{}, placement:{}, transfers:[], slots:{'cups/0/practice':closed}}};
  const stops = [{id:'five', kind:'discover', from:0}, {id:'physics', kind:'discover', from:0}, {id:'mind', kind:'discover', from:0}];
  const trail = {day, at:now, stops};
  assert.equal(trailProgress(trail, reader(docs))[0].done, true);
  docs[key('five')].slots['cups/0/practice'] = reopened;
  assert.equal(trailProgress(trail, reader(docs))[0].done, false, 'the count alone forgets');
  const marked = {...trail, kept:true, stops:[{...stops[0], done:true}, ...stops.slice(1)]};
  assert.deepEqual(trailProgress(marked, reader(docs)).map(stop => [stop.done, stop.gained]), [[true, 1], [false, 0], [false, 0]]);
  assert.equal(readTrail({trail:marked}, day), marked);
  assert.equal(validStationDocument({track:'five', trail:marked}), true);
  for (const done of [false, 1, 'yes', null])
    assert.equal(validStationDocument({track:'five', trail:{...trail, stops:[{...stops[0], done}, ...stops.slice(1)]}}), false, String(done));
  assert.equal(validStationDocument({track:'five', trail:{...trail, stops:[{...stops[0], days:3}, ...stops.slice(1)]}}), false);
});

test('finished stops survive a merge of two devices', () => {
  const stop = (id, done) => ({id, kind:'again', from:1, ...(done ? {done:true} : {})});
  const trail = (at, stops, kept = true) => ({day, at, stops, ...(kept ? {kept:true} : {})});
  const merge = (left, right) => mergeStations({}, {track:'mind', trail:left}, {track:'mind', trail:right}).trail;
  // The same trail on both devices, a different stop finished on each.
  const phone = trail(100, [stop('mind', true), stop('body'), stop('market')]);
  const tablet = trail(100, [stop('mind'), stop('body', true), stop('market')]);
  const both = trail(100, [stop('mind', true), stop('body', true), stop('market')]);
  assert.deepEqual(merge(phone, tablet), both);
  assert.deepEqual(merge(tablet, phone), both);
  assert.deepEqual(merge(both, both), both);
  // Two different trails, each with a finished stop. The later change stands, and the stop
  // she finished on the other device takes the place of one she has not played.
  const other = trail(500, [stop('en'), stop('rover', true), stop('physics')]);
  const joined = trail(500, [stop('en'), stop('rover', true), stop('mind', true)]);
  assert.deepEqual(merge(phone, other), joined);
  assert.deepEqual(merge(other, phone), joined);
  assert.equal(validStationDocument({track:'mind', trail:joined}), true);
  // A stop both trails share is marked, never repeated.
  const shared = trail(500, [stop('mind'), stop('rover', true), stop('physics')]);
  assert.deepEqual(merge(phone, shared).stops, [stop('mind', true), stop('rover', true), stop('physics')]);
  // Nothing is carried over when every place is already finished, or from the day before.
  const full = trail(900, [stop('en', true), stop('rover', true), stop('physics', true)]);
  assert.deepEqual(merge(phone, full), full);
  const next = {...trail(50, [stop('logic'), stop('typing'), stop('it')], false), day:'2026-12-11'};
  assert.deepEqual(merge(both, next), next);
  assert.deepEqual(merge(next, both), next);
});

test('level 0 means a bit of everything on every page: it plans like no level and survives a merge', () => {
  const read = reader({});
  assert.deepEqual(planTrail({day, now, read, level:0}), planTrail({day, now, read}));
  const merge = (...sides) => mergeProgressKey(key('station'), ...sides);
  assert.equal(merge({track:'mind', level:3}, {track:'mind', level:0}, {track:'rover', level:3}).level, 0);
  assert.equal(merge({track:'mind', level:0}, {track:'mind', level:0}, {track:'rover', level:2}).level, 2);
  assert.equal(validStationDocument({track:'mind', level:0, trail:planTrail({day, now, read, level:0})}), true);
});

test('cases solved in the units workshop count as work in the measures game', () => {
  const docs = {[key('research')]:{units:{topics:{kilo:{sample:2, proofs:{0:true, 1:true}}, litre:{sample:0, proofs:{}}}}}};
  const trail = {day, at:now, stops:[
    {id:'class-measure', kind:'discover', from:0}, {id:'physics', kind:'discover', from:0}, {id:'times', kind:'discover', from:0}]};
  assert.equal(trailProgress(trail, reader(docs))[0].done, true);
  assert.equal(trailProgress({...trail, stops:[{...trail.stops[0], from:2}, ...trail.stops.slice(1)]}, reader(docs))[0].done, false);
  assert.equal(planTrail({day, now, read:reader(docs)}).stops.length, trailSize);
});

test('the home map opens whatever shape a saved document has', () => {
  const fields = ['slots','sessions','facts','practice','stats','units','books','words','scenes','tours','oxygen','explored','solved',
    'practiced','passed','completed','deliveries','foundation','missions','last','runs','due','skills','topics','run','draft'];
  const odd = [null, 0, 7.5, true, 'text', [], [null], ['a', 3], {a:null}, {a:'x'}, {a:5}, {a:[]}, {a:{b:null}},
    {topics:{a:{proofs:[true]}, b:{proofs:'x'}, c:null}}, {skills:{a:{last:null}, b:{last:{at:'x', next:{}}}}}, {quant:{rounds:-3}}, {a:{seen:5}}];
  const storages = [...new Set(trailGames.map(id => id === 'en' || id === 'it' ? key('dialogue') : parentOf(id) && key(id)))];
  for (const value of odd) {
    const doc = Object.fromEntries(fields.map(field => [field, value]));
    const read = name => name.startsWith('astromatika.') && name !== 'astromatika.station.v1' ? doc : {};
    assert.ok(storages.length > 10);
    const trail = planTrail({day, now, read});
    assert.equal(trail.stops.length, trailSize, JSON.stringify(value));
    assert.equal(validStationDocument({track:'mind', trail}), true, JSON.stringify(value));
    assert.equal(trailProgress(trail, read).length, trailSize);
    assert.equal(swapStop({trail, id:trail.stops[1].id, now:now + 5, read}).stops.length, trailSize);
  }
});

// What the games themselves write, so that a stop counts what she really did.
const { advanceKnowledge } = await import('../knowledge-progress.js');
const { stageState, updateStage } = await import('../workshop-progress.js');
const { missionAt } = await import('../rover-model.js');
const { orderFor } = await import('../market-model.js');
const { pizzaOrder } = await import('../pizza-orders.js');
const others = [{id:'class-clock', kind:'discover', from:0}, {id:'english-radio', kind:'discover', from:0}];

test('a discovery she read and then solved is one discovery, not two', () => {
  const bookmark = (id, stage) => ({resume:{mode:id.startsWith('time-') ? 'time' : id.startsWith('case-') ? 'case' : 'cards', filter:'all', seed:7, id, stage, picks:[], misses:0}});
  let doc = {};
  const trail = {day, at:now, stops:[{id:'knowledge', kind:'discover', from:0}, ...others]};
  const stop = () => trailProgress(trail, reader({[key('knowledge')]:doc}), now)[0];
  doc = advanceKnowledge(doc, 'nat-gecko-feet', {explored:true, ...bookmark('nat-gecko-feet', 'read')}, now);
  assert.deepEqual([stop().gained, stop().done], [1, false]);
  doc = advanceKnowledge(doc, 'nat-gecko-feet', {solved:true, ...bookmark('nat-gecko-feet', 'correct')}, now + 1);
  assert.deepEqual([stop().gained, stop().done], [1, false], 'reading it and answering its question is still one discovery');
  // What she keeps for herself in the feelings room is not counted.
  doc = advanceKnowledge(doc, 'feel-first-day', {proof:'reflection'}, now + 2);
  assert.deepEqual([stop().gained, stop().done], [1, false]);
  // A journey in the time machine or a solved case is a discovery of its own.
  const second = advanceKnowledge(doc, 'time-moon-journeys', {proof:'timeline', ...bookmark('time-moon-journeys', 'finish')}, now + 3);
  const third = advanceKnowledge(doc, 'case-shade', {proof:'case', ...bookmark('case-shade', 'finish')}, now + 3);
  const fourth = advanceKnowledge(doc, 'inv-moon-tracks', {explored:true, ...bookmark('inv-moon-tracks', 'read')}, now + 3);
  for (doc of [second, third, fourth]) assert.deepEqual([stop().gained, stop().done], [2, true]);
  // A stop that is planned after one discovery starts from one.
  doc = advanceKnowledge(advanceKnowledge({}, 'nat-gecko-feet', {explored:true}, now), 'nat-gecko-feet', {solved:true}, now);
  const planned = planTrail({day, now, read:reader({[key('knowledge')]:{...doc, checkpoint:{value:bookmark('nat-gecko-feet', 'quiz').resume, at:now}}}), recent:'knowledge'});
  assert.deepEqual(planned.stops[0], {id:'knowledge', kind:'continue', from:1});
});

// A stage of the market or of the rover, played by the rules of its room.
const proofOf = {
  rover:(stage, seed) => missionAt(stage, seed).variant,
  market:(stage, seed) => (stage > 12 ? pizzaOrder : orderFor)(stage, seed).proof,
};
function workshop(game, docs = {}) {
  const api = {workshop:game, load:() => docs[key(game)] || {}, save:doc => { docs[key(game)] = doc; }};
  const at = stage => {
    const seed = () => stageState(api.load(), stage).seed;
    const solve = alone => {
      if (!alone) updateStage(api, stage, 'wrong');
      updateStage(api, stage, 'correct', undefined, proofOf[game](stage, seed()));
    };
    const next = () => updateStage(api, stage, 'next', undefined, proofOf[game](stage, seed() + 1));
    return {seed, solve, next, state:() => stageState(api.load(), stage)};
  };
  return {api, docs, at};
}

test('a puzzle the room jumps over is not counted as a solved one', () => {
  // "Next" passes over the puzzle that already gave the only star proof of a stage.
  for (const game of ['rover', 'market']) for (let stage = 1; stage <= 24; stage++) {
    const {api, docs, at} = workshop(game), {seed, solve, next} = at(stage);
    updateStage(api, stage, 'enter');
    solve(false); next();   // the first puzzle of a stage is the example
    solve(true); next();    // one on her own: the only star proof
    let jumps = 0;
    // She solves one puzzle after a mistake, again and again, and looks at the trail each time.
    for (let turn = 0; turn < 12 || jumps < 2; turn++) {
      assert.ok(turn < 400, game + ' ' + stage + ' never came back to the first puzzle');
      const trail = planTrail({day, now, read:reader(docs), recent:game});
      assert.deepEqual([trail.stops[0].id, trail.stops[0].kind], [game, 'continue']);
      const gained = () => trailProgress(trail, reader(docs), now)[0].gained;
      solve(false);
      assert.equal(gained(), 1, game + ' ' + stage + ' after one solved puzzle');
      const before = seed();
      next();
      jumps += seed() - before - 1;
      assert.equal(gained(), 1, game + ' ' + stage + ' after moving on from seed ' + before + ' to ' + seed());
      assert.equal(stageState(api.load(), stage).hits, 1);
    }
  }
});

// Every game the trail can lead to with these saved documents: by "something else", and by the plans of four weeks.
function offered(docs, level) {
  const read = reader(docs), seen = new Set();
  let trail = {day, at:now, stops:[{id:'quant', kind:'again', from:0}, {id:'physics', kind:'again', from:0}, {id:'english-radio', kind:'again', from:0}]};
  for (let press = 0; press < 40; press++) {
    trail = swapStop({trail, id:trail.stops[0].id, now:now + press, read, level});
    seen.add(trail.stops[0].id);
  }
  for (let date = 1; date <= 28; date++)
    for (const stop of planTrail({day:'2026-12-' + String(date).padStart(2, '0'), now, read, level}).stops) seen.add(stop.id);
  return seen;
}
const stopOf = (id, docs, from = 0) => trailProgress({day, at:now, stops:[{id, kind:'again', from}, ...others]}, reader(docs), now)[0];

test('the typing stop asks for a station she has not practised, and is not offered when none is left', () => {
  // What typing.js saves after a practice in the first station.
  const saved = practiced => ({version:1, completed:0, level:1, passed:[], practiced, selected:practiced.at(-1) ?? 0, best:0, weak:{}, checks:[], hints:true, run:null});
  assert.equal(stopOf('typing', {}).goal, 'תרגול בתחנה אחת');
  const docs = {[key('typing')]:saved([0])};
  assert.equal(stopOf('typing', docs, 1).goal, 'תרגול בתחנה חדשה', 'a second practice in the same station saves nothing new');
  assert.equal(stopOf('typing', docs, 1).done, false);
  assert.equal(stopOf('typing', {[key('typing')]:saved([0, 1])}, 1).done, true);
  assert.ok(offered({[key('typing')]:saved([0, 1, 2, 3, 4, 5, 6])}).has('typing'));
  assert.ok(!offered({[key('typing')]:saved([0, 1, 2, 3, 4, 5, 6, 7])}).has('typing'), 'every station was practised: nothing she types there can finish a stop');
});

test('the market stop leads to a stage where orders are saved, and is not offered when two cannot be', () => {
  const {api, docs, at} = workshop('market');
  const star = stage => {
    const {solve, next, state} = at(stage);
    updateStage(api, stage, 'enter');
    solve(false); next(); solve(true); next(); solve(true);
    assert.equal(state().done, true, 'stage ' + stage);
  };
  assert.deepEqual([stopOf('market', {}).goal, stopOf('market', {}).href], ['שתי הזמנות', '']);
  star(1);
  // After a star the market offers only practice that is not saved. The stop leads on to the next stage.
  assert.deepEqual([stopOf('market', docs, 9).goal, stopOf('market', docs, 9).href], ['שתי הזמנות בדרך לכוכב', '#market/2']);
  updateStage(api, 5, 'enter');
  assert.equal(stopOf('market', docs, 9).href, '#market/5', 'the stage she opened last and has no star in');
  for (let stage = 2; stage <= 23; stage++) star(stage);
  assert.equal(stopOf('market', docs, 9).href, '#market/24');
  assert.ok(offered(docs, 1).has('market'));
  // One order on her own in the last stage: one more would earn the star and nothing after it is saved.
  const last = at(24);
  updateStage(api, 24, 'enter');
  last.solve(false); last.next(); last.solve(true);
  assert.equal(last.state().hits, 1);
  assert.ok(!offered(docs, 1).has('market'), 'two more orders cannot be saved');
  last.next(); last.solve(true);
  assert.ok(!offered(docs, 1).has('market'));
});

test('the body stop asks for a tour she has not finished or for a delivery, and is not offered when all are done', async () => {
  const { bodyIds } = await import('../body-progress.js');
  assert.equal(stopOf('body', {}).goal, 'סיור אחד בגוף');
  // One tour finished. Walking through it again saves nothing.
  const one = {[key('body')]:{tours:{itch:4}, last:{id:'itch', at:now}}};
  assert.deepEqual([stopOf('body', one, 1).goal, stopOf('body', one, 1).done], ['סיור חדש אחד בגוף', false]);
  assert.equal(stopOf('body', {[key('body')]:{tours:{itch:4, sweat:4}, last:{id:'sweat', at:now + 1}}}, 1).done, true);
  // The delivery game is what she left open: the stop names it and leads to it.
  const route = {[key('body')]:{tours:{itch:4}, last:{id:'itch', at:now}, oxygen:{cleared:2, variant:0, trail:[], help:false, at:now + 5}}};
  assert.deepEqual([stopOf('body', route, 3).goal, stopOf('body', route, 3).href], ['משלוח אחד בשליחות החמצן', '#body/oxygen']);
  const tours = Object.fromEntries(bodyIds.map(id => [id, 4]));
  const noTours = {[key('body')]:{tours, last:{id:'itch', at:now}}};
  assert.deepEqual([stopOf('body', noTours, 42).goal, stopOf('body', noTours, 42).href], ['משלוח אחד בשליחות החמצן', '#body/oxygen']);
  assert.ok(offered(noTours).has('body'));
  const all = {[key('body')]:{tours, last:{id:'itch', at:now}, oxygen:{cleared:10, variant:0, trail:[], help:false, at:now + 5}}};
  assert.ok(!offered(all).has('body'), 'nothing in the body journey is left to finish');
});

test('a story stop asks for pages she has not seen and leads to them', () => {
  const pages = (from, to) => Array.from({length:to - from + 1}, (_, i) => from + i);
  const book = (page, at, seen) => ({page, at, seen, marks:{}});
  assert.deepEqual([stopOf('en', {}).goal, stopOf('en', {}).href], ['חמישה עמודים בסיפור שתבחרי', '']);
  // She reads a finished story again, and another one waits at page 7.
  let docs = {[key('dialogue')]:{books:{'en-frame':book(5, 900, pages(1, 18)), 'en-runway':book(7, 500, pages(1, 7)), 'it-frame':book(3, 950, pages(1, 3))}}};
  assert.deepEqual([stopOf('en', docs, 25).goal, stopOf('en', docs, 25).href], ['חמישה עמודים חדשים בסיפור שתבחרי', '#dialogue/en/runway/7']);
  assert.equal(stopOf('it', docs, 3).href, '#dialogue/it/frame/3');
  // Her bookmark is on a later page: the stop opens the first page she has not seen.
  docs = {[key('dialogue')]:{books:{'en-runway':book(12, 500, [...pages(1, 7), ...pages(10, 12)])}}};
  assert.equal(stopOf('en', docs, 10).href, '#dialogue/en/runway/8');
  // Every story she opened is read to the end: the shelf, where she chooses another one.
  docs = {[key('dialogue')]:{books:{'en-frame':book(18, 900, pages(1, 18))}}};
  assert.equal(stopOf('en', docs, 18).href, '#dialogue/en');
  // Reading five new pages finishes the stop. Pages she has seen do not.
  docs = {[key('dialogue')]:{books:{'en-frame':book(3, 990, pages(1, 18)), 'en-runway':book(12, 995, pages(1, 12))}}};
  assert.deepEqual([stopOf('en', docs, 25).gained, stopOf('en', docs, 25).done], [5, true]);
});

// The game as the home map lists it, with these saved documents.
const listed = (id, docs) => directory(reader(docs)).flatMap(subject => subject.games).find(game => game.id === id);
const waits = (id, docs) => interrupted(listed(id, docs), reader(docs));
// What science-engine.js saves for one station: the tour with the host and one comparison.
const station = (lesson, run, more = {}) => ({revision:now, reference:null, lesson:lesson && {id:'first-visit', phase:lesson, t:0, params:{push:2}},
  attempts:0, discoveries:0, clean:[], guidedDone:false, needsCoach:false, mastered:false, history:[], free:null,
  run:run && {id:'run-1', index:0, phase:run, guided:true, helped:false, params:{push:2}, t:0, answer:run === 'result' ? 1 : null, scored:run === 'result'}, ...more});
const compared = {attempts:1, discoveries:1, clean:[0], guidedDone:true, history:[{id:'run-1', sequence:1, index:0, correct:true, assisted:true}]};

test('a science station waits only with a tour or a comparison that is not finished, and its stop leads to the experiment', () => {
  for (const [id, scene] of [['physics', 'inertia'], ['astronomy', 'lunar-phases']]) {
    const saved = (record, lastMode = 'mission') => ({[key(id)]:{version:1, scenes:{[scene]:record}, last:scene, lastMode}});
    assert.equal(waits(id, saved(station('observe', null))), true, 'the tour with the host is not finished');
    assert.equal(waits(id, saved(station('done', 'tune'))), true, 'a comparison waits for her prediction');
    // One comparison done and nothing else begun: there is a way back, and nothing left halfway.
    const done = saved(station('done', 'result', compared));
    assert.ok(listed(id, done).resumeHref);
    assert.equal(waits(id, done), false);
    assert.equal(waits(id, saved(station('skipped', null))), false);
    assert.equal(stopOf(id, done, 2).href, '#' + id + '/' + scene + '/mission/next');
    // The target game and free play never count. The stop still leads to an experiment.
    const target = saved({...station('done', 'result', compared), target:{best:3}}, 'target');
    assert.equal(listed(id, target).resumeHref, '#' + id + '/' + scene + '/target');
    assert.equal(stopOf(id, target, 2).href, '#' + id + '/' + scene + '/mission/next');
    assert.equal(stopOf(id, saved(station('done', 'result', compared), 'free'), 2).href, '#' + id + '/' + scene + '/mission/next');
    assert.equal(stopOf(id, {}).href, '');
    for (let date = 1; date <= 28; date++) {
      const today = '2026-12-' + String(date).padStart(2, '0');
      const [first] = planTrail({day:today, now:startOfDay(today) + 5, read:reader(done), recent:id}).stops;
      assert.notDeepEqual([first.id, first.kind], [id, 'continue'], today);
    }
  }
  // A station of a chapter that is still locked is not a place to go back to, with or without a saved tour.
  const locked = {[key('physics')]:{version:1, scenes:{collision:station('observe', null)}, last:'collision', lastMode:'mission'}};
  assert.equal(listed('physics', locked).resumeHref, '');
  assert.deepEqual([waits('physics', locked), stopOf('physics', locked).href], [false, '']);
});

test('the house of curiosity waits only with a card, a journey or a case she began and did not finish', () => {
  const at = (mode, id, stage, more = {}) => ({checkpoint:{value:{mode, filter:'all', seed:7, id, stage, picks:[], misses:0, ...more}, at:now}});
  const card = stage => ({explored:['nat-gecko-feet'], solved:stage === 'correct' ? ['nat-gecko-feet'] : [], proofs:{}, marks:{}, ...at('cards', 'nat-gecko-feet', stage)});
  const saved = doc => ({[key('knowledge')]:doc});
  assert.equal(waits('knowledge', saved(card('read'))), true);
  assert.equal(waits('knowledge', saved(card('quiz'))), true);
  for (const stage of ['correct', 'learn']) {
    assert.ok(listed('knowledge', saved(card(stage))).resumeHref);
    assert.equal(waits('knowledge', saved(card(stage))), false, stage);
  }
  // The next card was dealt and she has not opened it.
  assert.equal(waits('knowledge', saved({explored:['nat-gecko-feet'], solved:[], proofs:{}, marks:{}, ...at('cards', 'inv-moon-tracks', 'intro')})), false);
  assert.equal(waits('knowledge', saved({explored:[], solved:[], proofs:{}, marks:{}, ...at('time', 'time-moon-journeys', 'order')})), false);
  assert.equal(waits('knowledge', saved({explored:[], solved:[], proofs:{}, marks:{}, ...at('time', 'time-moon-journeys', 'order', {picks:[0]})})), true);
  assert.equal(waits('knowledge', saved({explored:[], solved:[], proofs:{}, marks:{}, ...at('case', 'case-shade', 'investigate')})), false);
  assert.equal(waits('knowledge', saved({explored:[], solved:[], proofs:{}, marks:{}, ...at('case', 'case-shade', 'investigate', {misses:1, picks:[2]})})), true);
  assert.equal(waits('knowledge', saved({explored:[], solved:[], proofs:{}, marks:{}, ...at('case', 'case-shade', 'interpret')})), true);
  assert.equal(waits('knowledge', saved({explored:[], solved:[], proofs:{'case-shade':['case']}, marks:{}, ...at('case', 'case-shade', 'finish')})), false);
  const solved = saved(card('correct'));
  for (let date = 1; date <= 28; date++) {
    const today = '2026-12-' + String(date).padStart(2, '0');
    const [first] = planTrail({day:today, now:startOfDay(today) + 5, read:reader(solved), recent:'knowledge'}).stops;
    assert.notDeepEqual([first.id, first.kind], ['knowledge', 'continue'], today);
  }
});

test('the body journey, the stories, typing and the clock wait only with work she left unfinished', async () => {
  const { boardFor } = await import('../body-oxygen.js');
  const body = doc => ({[key('body')]:doc});
  const oxygen = trail => ({cleared:2, variant:0, trail, help:false, at:now + 5});
  const start = boardFor(2, 0).stops[0];
  // Two deliveries arrived and the third was only opened: the game has a way back, and nothing is half done.
  const opened = body({tours:{itch:4}, last:{id:'itch', at:now}, oxygen:oxygen([start])});
  assert.equal(listed('body', opened).resumeHref, '#body/oxygen');
  assert.equal(waits('body', opened), false);
  assert.equal(waits('body', body({tours:{itch:4}, last:{id:'itch', at:now}, oxygen:oxygen([])})), false);
  assert.equal(waits('body', body({tours:{itch:0}, last:{id:'itch', at:now}})), false, 'a tour she only opened');
  assert.equal(waits('body', body({tours:{itch:2}, last:{id:'itch', at:now}})), true, 'a tour she left at its second step');
  assert.equal(stopOf('body', body({tours:{itch:2}, last:{id:'itch', at:now}})).href, '');
  assert.equal(listed('body', body({tours:{itch:2}, last:{id:'itch', at:now}})).resumeHref, '#body/itch');

  const pages = (from, to) => Array.from({length:to - from + 1}, (_, i) => from + i);
  const books = record => ({[key('dialogue')]:{books:record}});
  const reread = books({'en-frame':{page:5, at:900, seen:pages(1, 18), marks:{}}});
  assert.equal(listed('en', reread).resumeHref, '#dialogue/en/frame/5');
  assert.equal(waits('en', reread), false, 'a story she finished and opened again');
  assert.equal(waits('en', books({'en-runway':{page:7, at:500, seen:pages(1, 7), marks:{}}})), true);

  const typing = (practiced, run) => ({[key('typing')]:{version:1, completed:0, level:1, passed:[], practiced, selected:run.stage, best:0, weak:{}, checks:[], hints:true, run}});
  const run = stage => ({stage, mode:'practice', lines:['כח כח', 'חך חך'], line:0, pos:2, errors:0, ms:4000, touchCount:0});
  assert.equal(waits('typing', typing([0], run(1))), true);
  assert.ok(listed('typing', typing([0], run(0))).resumeHref);
  assert.equal(waits('typing', typing([0], run(0))), false, 'finishing a practice in a station she already practised saves nothing new');

  const clock = doc => ({[key('research')]:doc});
  const dial = clock({clockDial:{at:now, finished:false}});
  assert.equal(listed('class-clock', dial).resumeHref, '#class-clock/dial');
  assert.equal(waits('class-clock', dial), false, 'moving the hands is not a round of questions');
  assert.equal(stopOf('class-clock', dial).href, '#class-clock');
  assert.equal(waits('class-clock', clock({runs:{'class-clock':{id:'r1', mode:'class-clock', size:5, index:1, order:[], focus:[], results:[{}], current:null}}})), true);
});

// The stop as the planner records it now: "something else" pressed until this game came up.
function planned(id, docs, level = 2) {
  let trail = {day, at:now, stops:[{id:'quant', kind:'again', from:0}, ...others]};
  for (let press = 0; press < 30 && trail.stops[0].id !== id; press++) trail = swapStop({trail, id:trail.stops[0].id, now:now + press, read:reader(docs), level});
  assert.equal(trail.stops[0].id, id);
  return () => trailProgress(trail, reader(docs), now)[0];
}
// The first lesson as morse-intro.js saves it after every answer.
function morseLesson(phases) {
  const empty = () => Object.fromEntries(phases.map(phase => [phase.id, {counts:Object.fromEntries(phase.patterns.map(pattern => [pattern, 0])),
    evidence:{timed:0, symbols:0, soundAndLight:0, light:0, coached:0, errors:0, replays:0}, modelled:[]}]));
  let state = {version:1, started:true, step:0, completed:false, finished:false, history:empty()};
  return {
    saved:() => state,
    // Learning the basics again keeps the completion, archives the history and starts a new one.
    again() { state = {...state, step:0, finished:false, lastCompleted:state.history, history:empty()}; return state; },
    miss() { state.history[phases[state.step].id].evidence.errors++; },
    // One accepted answer: together with Roni, or alone on the key or by reading the lamp.
    succeed(coached = false) {
      const phase = phases[state.step], record = state.history[phase.id];
      if (coached) return void record.evidence.coached++;
      record.counts[phase.patterns.find(pattern => record.counts[pattern] < phase.goal)]++;
      record.evidence[phase.kind === 'receive' ? 'light' : 'timed']++;
      if (!phase.patterns.every(pattern => record.counts[pattern] >= phase.goal)) return;
      if (state.step === phases.length - 1) Object.assign(state, {finished:true, completed:true, lastCompleted:state.history});
      else state.step++;
    },
  };
}
// A round of a station as morse.js saves it: begin() keeps the plan, advanceModel() and next() take a step off it.
function morseRound(doc, queue, course, shortExchange = false) {
  doc.run = {planVersion:2, shortExchange, course, queue, total:queue.length, done:0, mistakes:0, rx:0, tx:0, channel:'both', speed:8};
}
function morseStep(doc, earned = true) {
  const run = doc.run, step = run.queue.shift();
  const letter = step.target.length === 1 ? (doc.evidence[step.target] ||= {models:0, copies:0, mixed:0, choices:0, errors:0, receive:{attempts:0, clean:0}, send:{attempts:0, clean:0}}) : null;
  if (step.kind === 'model') { if (letter) letter.models++; if (!step.remedial) run.done++; }
  else if (run.course === 6) { if (earned) run[step.kind]++; else run.mistakes++; run.done++; }
  else {
    if (letter && !step.remedial) {
      if (!earned) letter.errors++;
      if (step.kind === 'rx' || step.kind === 'tx') { const way = letter[step.kind === 'rx' ? 'receive' : 'send']; way.attempts++; if (earned) way.clean++; }
      else if (earned) letter[{mix:'mixed', echo:'copies', choice:'choices'}[step.kind]]++;
    }
    if (earned) {
      if (!step.remedial) run.done++;
      if (step.kind === 'tx' && Number.isInteger(step.scene) && !doc.deliveries.includes(run.course + '-' + step.scene)) doc.deliveries.push(run.course + '-' + step.scene);
      if (step.kind === 'rx' || step.kind === 'tx') run[step.kind]++;
    } else {
      run.mistakes++;
      if (step.remedial || step.kind === 'echo') run.queue.unshift(step);
      else run.queue.unshift({kind:'model', target:step.target, remedial:true}, {kind:'echo', target:step.target, method:'symbols', remedial:true}, {kind:'mix', target:step.peer, method:'symbols', remedial:true}, step);
    }
  }
  if (run.queue.length) return;
  if (run.course === 6) doc.certified ||= run.rx === 2 && run.tx === 2;
  else if (!doc.completed.includes(run.course)) doc.completed.push(run.course);
  doc.run = null;
}

test('the morse stop asks for eight short exercises, and each one she completes counts once', async () => {
  const { makeStationQueue } = await import('../morse.js');
  const { foundationPhases } = await import('../morse-intro.js');
  const lesson = morseLesson(foundationPhases);
  const doc = {completed:[], deliveries:[], evidence:{}, certified:false, run:null, foundation:lesson.saved()}, docs = {[key('morse')]:doc};
  assert.deepEqual([stopOf('morse', {}).goal, stopOf('morse', {}).need], ['שמונה תרגילים קצרים עם רוני', 8]);

  // The first lesson: an answer that Roni accepts is one exercise, with her or alone. A miss is none.
  let stop = planned('morse', docs);
  lesson.succeed(true);
  assert.equal(stop().gained, 1);
  lesson.miss();
  assert.equal(stop().gained, 1);
  for (let done = 2; done <= 8; done++) {
    assert.equal(stop().done, false);
    lesson.succeed();
    assert.equal(stop().gained, done);
  }
  assert.equal(stop().done, true);
  // To the end of the lesson every answer is one more. The last one finishes the lesson and the stop.
  while (!doc.foundation.completed) {
    const one = planned('morse', docs);
    lesson.succeed();
    assert.deepEqual([one().gained, one().done], doc.foundation.completed ? [8, true] : [1, false]);
  }
  // Learning the basics again is practice too.
  stop = planned('morse', docs);
  doc.foundation = lesson.again();
  assert.equal(stop().gained, 0);
  for (let done = 1; done <= 8; done++) {
    lesson.succeed();
    assert.equal(stop().gained, done);
  }

  // A first round of every station, one step at a time: each step is one exercise, the last one too.
  for (let course = 0; course < 6; course++) {
    morseRound(doc, makeStationQueue(course, doc.evidence, doc.deliveries), course);
    const whole = planned('morse', docs);
    for (let step = 1; doc.run; step++) {
      const one = planned('morse', docs), kind = doc.run.queue[0].kind;
      if (course === 0 && (step === 2 || step === 9)) {
        // A wrong answer is not an exercise she completed, and the practice the station adds after it does not replace one.
        morseStep(doc, false);
        assert.deepEqual([kind, one().gained], [step === 2 ? 'echo' : 'mix', 0]);
        while (doc.run.queue[0].remedial) morseStep(doc);
      }
      const before = one().gained;
      morseStep(doc);
      assert.equal(one().gained - before, 1, 'station ' + (course + 1) + ', step ' + step + ' (' + kind + ')');
      assert.equal(whole().gained, Math.min(step, 8));
    }
    assert.deepEqual([doc.completed.includes(course), doc.deliveries.length, whole().done], [true, course + 1, true]);
  }

  // Rounds she plays again. Every stop that was planned on the way keeps what it has gained.
  const again = (queue, course, short) => {
    morseRound(doc, queue, course, short);
    const watched = [];
    let counted = 0;
    while (doc.run) {
      const one = planned('morse', docs);
      morseStep(doc);
      counted += one().gained;
      watched.push({stop:one, gained:0});
      for (const item of watched) {
        assert.ok(item.stop().gained >= item.gained, 'a stop lost what it had gained');
        item.gained = item.stop().gained;
      }
    }
    return counted;
  };
  for (const messages of [2, 3, 3]) {
    // The letters count again, and so do the two steps of a message that has not arrived before.
    const queue = makeStationQueue(0, doc.evidence, doc.deliveries), letters = queue.filter(step => step.target.length === 1).length;
    const arrived = doc.deliveries.filter(id => id.startsWith('0-')).length;
    assert.equal(again(queue, 0), letters + (arrived < 3 ? 2 : 0));
    assert.equal(doc.deliveries.filter(id => id.startsWith('0-')).length, messages);
  }
  // A short telegram from a station she finished: two steps.
  assert.equal(again(makeStationQueue(1, doc.evidence, doc.deliveries).slice(-2), 1, true), 2);
  assert.equal(doc.deliveries.filter(id => id.startsWith('1-')).length, 2);

  // The exam is four telegrams. Passing it finishes the stop.
  stop = planned('morse', docs);
  morseRound(doc, [{kind:'rx', target:'אור קטן'}, {kind:'tx', target:'קול צלול'}, {kind:'rx', target:'גשם כבד'}, {kind:'tx', target:'יש קשר'}], 6);
  while (doc.run) morseStep(doc);
  assert.deepEqual([doc.certified, stop().done], [true, true]);

  // With every station, message and the certificate behind her, a round of practice still counts, so the stop is still offered.
  doc.deliveries = [0, 1, 2, 3, 4, 5].flatMap(course => [0, 1, 2].map(scene => course + '-' + scene));
  assert.ok(offered(docs, 2).has('morse'));
  stop = planned('morse', docs);
  morseRound(doc, makeStationQueue(3, doc.evidence, doc.deliveries), 3);
  for (let done = 1; done <= 8; done++) {
    morseStep(doc);
    assert.equal(stop().gained, done);
  }
});
