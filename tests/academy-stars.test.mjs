import assert from 'node:assert/strict';
import test from 'node:test';
import { academyStars, constellations } from '../academy-stars.js';
import { advanceKnowledge, knowledgeKey, knowledgeSummary, readKnowledge, recordKnowledge } from '../knowledge-progress.js';
import { mergeProgressKey, importGuestProgress } from '../progress-merge.js';

const read = docs => key => docs[key.split('.')[1]] || {};
const scores = docs => academyStars(read(docs));
const groupScores = result => Object.fromEntries(result.areas.map(group => [group.id, group.stars]));
const merge = (b,l,r) => mergeProgressKey(knowledgeKey, b,l,r);
const card = 'fact-a';

test('skips, opened games, unrelated documents and retries leave the star chart untouched', () => {
  const doc = advanceKnowledge({}, card, {resume:{ id:card, stage:'skipped' }, favorite:true}, 1);
  const result = scores({
    knowledge:doc, station:{track:'physics'}, progress:{missions:20,xp:0,awards:{run:{mode:'exam',score:0}}},
    research:{runs:{context:{id:'unused',results:[]}}}, morse:{foundation:{started:true}},
    astronomy:{scenes:{'lunar-phases':{lesson:{phase:'skipped'}}}}, vocabulary:{words:{'word-red':{seen:7,stage:0,lastProofDay:-1}}}
  });
  assert.equal(result.stars, 0);
  assert.deepEqual(result.unlocked, []);
  assert.equal(result.next.at, 1);
  assert.equal(result.goal.href, '#physics');
  const marks = advanceKnowledge(doc, card, {explored:true}, 2);
  const solved = advanceKnowledge(marks, card, {solved:true}, 3);
  const bonus = advanceKnowledge(solved, 'case-a', {proof:'case'}, 4);
  const replay = advanceKnowledge(bonus, 'case-a', {proof:'case'}, 5);
  assert.equal(scores({knowledge:marks}).stars, 1);
  assert.equal(scores({knowledge:solved}).stars, 3);
  assert.equal(scores({knowledge:replay}).stars, 6);
  assert.equal(scores({knowledge:replay}).unlocked.length, 2);
  assert.deepEqual(bonus, replay);
  const otherCompletion = advanceKnowledge(replay, 'case-a', {proof:'replay'}, 6);
  assert.equal(scores({knowledge:otherCompletion}).stars, 6, 'one challenge gives its enrichment reward once');
});

test('validated old game achievements count retroactively in every play domain and repeated results do not stack', () => {
  const docs = {
    progress:{completed:{'0-0':true,'0-0-field':true,invalid:true,'2-6':true},awards:{
      a:{mode:'practice',score:50,levelKey:'0-0'},b:{mode:'exam',score:20},c:{mode:'exam',score:10}}},
    typing:{completed:3,practiced:[1,1],passed:[1,1]}, morse:{completed:[0,0,1,22],foundation:{completed:true},
      evidence:{א:{send:{clean:2}, receive:{clean:3}}}},
    astronomy:{scenes:{'lunar-phases':{guidedDone:true}}}, physics:{scenes:{inertia:{mastered:true,discoveries:9},invalid:{mastered:true}}},
    research:{skills:{direction:{clean:8},time:{clean:1},duration:{attempts:9,clean:0}}, last:{analogies:{results:Array(5).fill({correct:true,assisted:true})}},stats:{analogies:{best:3,rounds:9}},
      runs:{analogies:{results:Array(5).fill({correct:true})}},units:{topics:{kilo:{proofs:{0:true,7:true}}}}},
    vocabulary:{words:{'word-red':{lastProofDay:0,stage:0},'word-tall':{stage:1},'custom-a':{seen:5,lastProofDay:-1}}},
    secrets:{found:['folded-fox','folded-fox','fake']}, station:{track:'typing'}
  };
  assert.deepEqual(groupScores(scores(docs)), {
    knowledge:0, feelings:0, mind:0, body:0, rover:0, market:0, five:0, times:0, progress:9, typing:9, morse:11, astronomy:1, physics:4, research:11, vocabulary:2, secrets:2
  });
  assert.equal(scores({progress:{xp:40,missions:3}}).stars, 1);
  assert.equal(scores({progress:{dailyDate:'2024-02-29'}}).stars, 3);
  assert.equal(scores({progress:{dailyDate:'2025-02-29',exams:3}}).stars, 0);
  assert.equal(scores({progress:{dailyDate:'2024-02-29',awards:{d:{mode:'daily',score:50}}}}).stars, 3);
  assert.equal(scores({typing:mergeProgressKey('astromatika.typing.v1',{}, {completed:3}, {passed:[1]})}).stars, 9);
  const afterRetry = structuredClone(docs);
  afterRetry.research.stats.analogies.rounds++;
  afterRetry.progress.awards.replay = afterRetry.progress.awards.a;
  assert.equal(scores(afterRetry).stars, scores(docs).stars);
  assert.deepEqual([...new Set(constellations.map(item=>item.at))].sort((a,b)=>a-b),constellations.map(item=>item.at));
});

test('independent, duplicate and conflicting offline evidence merges symmetrically across clients and guest imports', () => {
  const base = advanceKnowledge({}, card, {explored:true,favorite:true,resume:{id:card,phase:'asked'}},20);
  const a = advanceKnowledge(base, card, {solved:true,favorite:false,resume:{id:card,phase:'done'}},21);
  const b = advanceKnowledge(base, 'fact-b', {explored:true,solved:true,favorite:true,resume:{id:'fact-b',phase:'reveal'}},22);
  const merged=merge(base,a,b);
  assert.deepEqual(merge(base,b,a),merged);
  assert.deepEqual(merge(base,merged,b),merged);
  assert.deepEqual(importGuestProgress({[knowledgeKey]:base},{[knowledgeKey]:merged})[knowledgeKey],merged);
  assert.deepEqual(knowledgeSummary(merged), {explored:[card,'fact-b'],solved:[card,'fact-b'],proofs:{},
    favorites:['fact-b'],resume:{id:'fact-b',phase:'reveal'}});
  assert.equal(scores({knowledge:merged}).stars, 6);

  const x=advanceKnowledge(a,'case-a',{proof:'case',resume:{id:'case-a'}},30);
  const y=advanceKnowledge(b,'case-a',{proof:'case',resume:{id:'case-b'}},30);
  assert.deepEqual(merge(base,x,y),merge(base,y,x));
  assert.equal(scores({knowledge:merge(base,x,y)}).stars,9);
  const cleared=advanceKnowledge(merged,card,{resume:null},31);
  assert.equal(knowledgeSummary(merge(base,merged,cleared)).resume,null);
});

test('the shelf starts with the discovery she saved last, on whichever device', () => {
  let phone = advanceKnowledge({}, 'fact-c', {favorite:true}, 10);
  const laptop = advanceKnowledge(phone, 'fact-b', {favorite:true}, 30);
  phone = advanceKnowledge(phone, 'fact-d', {favorite:true}, 20);
  const shelf = knowledgeSummary(merge({}, phone, laptop)).favorites;
  assert.deepEqual(shelf, ['fact-b', 'fact-d', 'fact-c']);
  assert.deepEqual(knowledgeSummary(merge({}, laptop, phone)).favorites, shelf);
  const again = advanceKnowledge(advanceKnowledge(laptop, 'fact-c', {favorite:false}, 40), 'fact-c', {favorite:true}, 41);
  assert.deepEqual(knowledgeSummary(again).favorites, ['fact-c', 'fact-b'], 'a discovery put back is the newest one');
});

test('recording an activity reports only its fresh stars and scope switches isolate profiles', async () => {
  const records = new Map();
  let scope = 'guest';
  globalThis.window = {AstroAccounts:{scope:()=>scope,load:()=>records.get(scope)||{},save:(_,v)=>records.set(scope,v)}};
  assert.equal((await recordKnowledge(card,{resume:{id:card,phase:'skip'}})).awarded,0);
  assert.equal((await recordKnowledge(card,{explored:true})).awarded,1);
  assert.equal((await recordKnowledge(card,{explored:true,solved:true})).awarded,2);
  assert.equal((await recordKnowledge(card,{solved:true})).awarded,0);
  assert.equal((await recordKnowledge('time-a',{proof:'timeline'})).awarded,3);
  assert.equal((await recordKnowledge('time-a',{proof:'timeline'})).awarded,0);
  await recordKnowledge(card,{favorite:true});
  assert.deepEqual(readKnowledge().favorites,[card]);
  scope='second';
  assert.deepEqual(readKnowledge().explored,[]);
  assert.equal(readKnowledge().resume,null);
  scope='guest';
  assert.deepEqual(readKnowledge().proofs,{'time-a':['timeline']});
});
