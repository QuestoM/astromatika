import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { areas, tracks } from '../catalog.js';
import { collections, passportProgress, passportRoute } from '../passport.js';
import { science } from '../science-tracks.js';
import { tours } from '../body-tours.js';

const docs = values => key => values[key] || {};
test('every area has two distinct postcards and reachable destinations', () => {
  assert.deepEqual(Object.keys(collections).sort(), areas.map(a => a.id).sort());
  for (const [id, set] of Object.entries(collections)) {
    assert.equal(passportProgress(id, docs({})), 0);
    assert.equal(set.cards.length, 2);
    assert.equal(new Set(set.cards.map(c => c.title)).size, 2);
    for (const {link} of set.cards) {
      if (link.startsWith('./math')) assert.match(link,/^\.\/math\.html\?world=[0-3]$/);
      else {
        const [game, scene] = link.slice(1).split('/');
        assert.ok(tracks[game]);
        if (game === 'body') assert.ok(tours.some(t => t.id === scene));
        else if (scene) assert.ok(science[game].groups.some(g => g.ids.includes(scene)));
      }
    }
  }
});
test('each passport has four different illustrations and its own two role covers', () => {
  const roleImages = new Set();
  for (const [id, collection] of Object.entries(collections)) {
    assert.deepEqual(collection.covers,{resume:'passport/'+id+'-resume.webp',explore:'passport/'+id+'-explore.webp'});
    const images=[...collection.cards.map(card => card.art),...Object.values(collection.covers)];
    const digests=images.map(name => {
      const bytes=readFileSync(new URL('../assets/'+name,import.meta.url));
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
      return createHash('sha256').update(bytes).digest('hex');
    });
    assert.equal(new Set(digests).size,4);
    digests.slice(2).forEach(key => roleImages.add(key));
  }
  assert.equal(roleImages.size, Object.keys(collections).length*2);
});
test('completed rounds count on the result screen and remain counted once after filing', () => {
  const id = 'english-words', key = tracks[id].storage;
  const last = {id:'r3', results:Array(5).fill({correct:true})};
  assert.equal(passportProgress('english', docs({[key]: {stats:{[id]:{rounds:2}},runs:{[id]:last}}})), 3);
  assert.equal(passportProgress('english', docs({[key]: {stats:{[id]:{rounds:3}},last:{[id]:last},runs:{[id]:last}}})), 3);
  assert.equal(passportProgress('classroom', docs({[key]: {last:{[id]:last}}})), 0);
});
test('English postcards combine intact atlas and mission rounds; the journal surfaces personal lists and the latest score', () => {
  const atlas = tracks['english-vocabulary'], research = tracks['english-words'];
  const flight = {stats:{'english-words':{rounds:1}}};
  const snapshot = {stats:{rounds:2},last:{id:'round-a',tried:5,right:4},words:{'word-sky':{stage:1,due:1}}};
  const read = docs({[atlas.storage]:snapshot,[research.storage]:flight});
  assert.equal(passportProgress('english',read),3);
  assert.equal(passportProgress('english',docs({[atlas.storage]:{run:{id:'new'}}})),0);
  assert.equal(passportProgress('english',docs({[atlas.storage]:{last:snapshot.last}})),1);
  assert.equal(atlas.summary({lists:{one:{name:'שלי',entries:[]}}}).started,true);
  assert.match(atlas.summary(snapshot).journal,/4 מתוך 5/);
  assert.match(passportRoute('english',read).title,/חזרת מילים/);
  const active=docs({[atlas.storage]:{...snapshot,run:{id:'resume'}}});
  assert.equal(passportRoute('english',active).href,'#english-vocabulary/resume');
});

test('skill and science rewards count distinct stages and recognize recorded practice and older profiles', () => {
  const read = docs({
    [tracks.typing.storage]: {practiced:[2,2,4], passed:[2], completed:1},
    [tracks.morse.storage]: {foundation:{completed:true}},
    [tracks.physics.storage]: {scenes:{inertia:{discoveries:4,mastered:true}, 'free-fall':{guidedDone:true}, unknown:{mastered:true}}},
    [tracks.math.storage]: {completed:{'0-0':true,'3-2-field':true}},
  });
  assert.equal(passportProgress('skills', read), 3);
  assert.equal(passportProgress('physics', read), 2);
  assert.equal(passportProgress('thinking', read), 2);
  assert.equal(passportProgress('astronomy', read), 0);
});
test('interest choices offer coached science, saved work and targeted recovery when evidence exists', () => {
  assert.equal(passportRoute('physics', docs({[tracks.physics.storage]:{scenes:{inertia:{needsCoach:true}}}})).href,'#physics/inertia/mission');
  assert.equal(passportRoute('thinking', docs({[tracks.math.storage]:{lastMission:'1-0-field'}}), 'math').href,'./math.html?mode=resume');
  assert.equal(passportRoute('classroom', docs({[tracks['class-clock'].storage]:{last:{'class-measure':{results:[{correct:false}]}}}})).href, '#class-measure');
  assert.equal(passportRoute('skills', docs({[tracks.typing.storage]:{weak:{'ע':2}}})).href, '#typing');
});

test('a coaching invitation in the passport respects the current physics chapter gates', () => {
  const pending = { last:'free-fall', lastMode:'mission', scenes:{'free-fall':{needsCoach:true}} };
  const state = snapshot => docs({[tracks.physics.storage]:snapshot});
  assert.equal(passportRoute('physics',state(pending)).href,'#physics');
  const stillLearning = {...pending, scenes:{...pending.scenes, 'wave-rope':{needsCoach:true}}};
  assert.equal(passportRoute('physics',state(stillLearning)).href,'#physics/wave-rope/mission');
  const open = {...pending, scenes:{...pending.scenes, inertia:{mastered:true}}};
  assert.equal(passportRoute('physics',state(open)).href,'#physics/free-fall/mission');
});

test('postcard invitations belong to the learner who crossed a milestone and survive reload', async () => {
  const profiles = new Map(), stash = new Map();
  let actor = 'guest';
  globalThis.window = {
    AstroAccounts: {scope: () => actor, status: () => ({}), load: key => profiles.get(actor)?.[key] || {}},
    addEventListener() {},
  };
  globalThis.location = {pathname:'/index.html'};
  globalThis.document = {querySelector: () => null, createElement: () => ({dataset:{}})};
  globalThis.sessionStorage = {
    getItem: k => stash.get(k) ?? null, setItem: (k,v) => stash.set(k,v), removeItem: k => stash.delete(k),
  };
  const {watchPostcards, resultPostcard, openPostcard} = await import('../passport-cue.js');
  const key = tracks.math.storage;
  function save(watch, missions) {
    const next = {missions};
    watch(next, () => profiles.set(actor, {[key]:next}));
  }
  const watch = watchPostcards('thinking', key);
  save(watch, 1);
  assert.match(resultPostcard('thinking','flight-a').href, /thinking\/first$/);
  assert.equal(resultPostcard('thinking','flight-b'), null);
  actor = 'second-pilot';
  profiles.set(actor,{[key]:{missions:8}});
  const old = watchPostcards('thinking',key);
  save(old,9);
  assert.equal(resultPostcard('thinking','other'), null);
  actor = 'guest';
  const restored = await import('../passport-cue.js?reload');
  assert.match(restored.resultPostcard('thinking','flight-a').href,/thinking\/first$/);
  openPostcard('thinking','first');
  assert.equal(restored.resultPostcard('thinking','flight-a'),null);
  save(watch,2);
  assert.equal(resultPostcard('thinking','flight-b'),null);
  save(watch,3);
  assert.match(resultPostcard('thinking','flight-c').href,/thinking\/second$/);
});

test('Kepler rewards mastered five-unit levels and unique finished museum challenges without counting navigation or optional reflection', () => {
  const five='astromatika.five.v1', knowledge='astromatika.knowledge.v1';
  assert.equal(passportProgress('thinking',docs({[five]:{placement:{graph:2}},
    [knowledge]:{explored:['a','b'],proofs:{'feel-a':['reflection']}}})),0);
  assert.equal(passportProgress('thinking',docs({[five]:{completed:{graph:[0,0,2],invalid:[0]}},
    [knowledge]:{solved:['fact-a','fact-a'],proofs:{'case-a':['case','case'],'time-a':['timeline'],'feel-a':['reflection']}}})),5);
});
