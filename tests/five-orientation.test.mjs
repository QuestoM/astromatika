import test from 'node:test';
import assert from 'node:assert/strict';
import { fiveOrientation, orientationVoiceLines } from '../five-orientation.js';
import { orientationContent } from '../five-orientation-content.js';
import { cleanSettings, readFive } from '../five-model.js';

const kinds = ['linear','graph','scale','chance','growth'];
const cases = kinds.flatMap(game => [0,1,2].map(level => [game,level,'default'])
  .concat([[game,0,'free']], game==='linear' ? [[game,0,'race']] : []));

test('every beginner sees an attainable goal, a pictured guide, and a two-outcome observation for their instrument', () => {
  const scripts = new Map(orientationVoiceLines.map(v=>[v.id,v]));
  assert.equal(scripts.size,orientationVoiceLines.length);
  assert.equal(Object.keys(orientationContent).length,20);
  const used = new Set(), answers = new Set();
  for (const [game,level,mode] of cases) {
    const primer = fiveOrientation(game,level,mode);
    const {before,after,problem,legend,question,goal,choices,correct,feedback,tryQuestion,voice} = primer;
    assert.ok(question.endsWith('?'));
    assert.ok(goal.length>20);
    assert.equal(problem.id,game);
    assert.ok(legend.length>=2 && legend.length<=3);
    assert.ok(legend.every(term=>term.name && term.meaning && term.mark));
    assert.ok(tryQuestion.endsWith('?'));
    assert.equal(choices.length,2);
    assert.notEqual(choices[0],choices[1]);
    assert.equal(feedback.length,2);
    assert.notEqual(feedback[0],feedback[1]);
    assert.ok(feedback.every(text=>text.length>30));
    assert.ok(Number.isInteger(correct) && correct>=0 && correct<=1);
    answers.add(correct);
    for (const view of [before,after]) {
      assert.deepEqual(view.s,cleanSettings(problem,view.s));
      assert.deepEqual(view.result,readFive(problem,view.s).result);
      assert.equal(view.reading,view.description);
      assert.ok(view.description.length>=20);
    }
    assert.notDeepEqual(before.result,after.result);
    assert.notEqual(before.description,after.description);
    assert.equal(scripts.get(voice.mission)?.text,question+' '+goal);
    assert.equal(voice.legend,legend[0].voiceId);
    for (const item of legend) assert.equal(scripts.get(item.voiceId)?.text,item.name+'. '+item.meaning);
    assert.ok(scripts.get(voice.try).text.startsWith(tryQuestion));
    assert.deepEqual(voice.feedback.map(id=>scripts.get(id)?.text),feedback);
    for (const id of [voice.mission,...legend.map(item=>item.voiceId),voice.try,...voice.feedback]) {
      assert.equal(scripts.get(id).character,'kepler');
      used.add(id);
    }
  }
  assert.equal(used.size,140);
  assert.deepEqual([...answers].sort(),[0,1]);
});

test('the literal outcomes promised to children match both snapshots of all fifteen tier experiments', () => {
  const observation = {
    linear:[
      r=>[r.d,r.value],
      r=>[r.d,r.value,r.other],
      r=>[r.f,r.r,r.first,r.second],
    ],
    graph:Array(3).fill(r=>[r.x,r.y]),
    scale:Array(3).fill(r=>[r.w,r.h,r.area,r.perimeter]),
    chance:Array(3).fill(r=>[r.star,r.total,r.good,r.all]),
    growth:Array(3).fill(r=>[r.n,r.total,r.added]),
  };
  const expected = {
    linear:[
      [[0,4],[1,6]], [[0,0,6],[1,4,8]], [[0,2,4,10],[3,2,7,13]],
    ],
    graph:[
      [[0,0],[1,0]], [[-2,0],[0,0]], [[-2,-2],[0,0]],
    ],
    scale:[
      [[2,3,6,10],[4,3,12,14]], [[3,2,6,10],[4,2,8,12]], [[2,2,4,8],[2,3,6,10]],
    ],
    chance:[
      [[1,4,1,4],[2,4,2,4]], [[1,3,1,3],[2,4,2,4]], [[0,3,0,9],[1,3,1,9]],
    ],
    growth:[
      [[1,3,2],[2,5,2]], [[1,4,3],[2,9,5]], [[1,2,2],[2,6,4]],
    ],
  };
  for (const game of kinds) for (const lv of [0,1,2]) {
    const scene = fiveOrientation(game,lv);
    assert.deepEqual([scene.before,scene.after].map(v=>observation[game][lv](v.result)),expected[game][lv],game+'/'+lv);
  }
});

test('free-play first experiments address the actual free-play controls', () => {
  const free = (game,mode='free')=>fiveOrientation(game,0,mode);
  const race = free('linear','race');
  assert.equal(race.problem.g.race,true);
  assert.deepEqual([race.before,race.after].map(s=>[s.s.dist,s.result.value,s.result.other]),[[0,0,2],[0,0,6]]);
  const price=free('linear');
  assert.deepEqual([price.before,price.after].map(s=>[s.result.f,s.result.r,s.result.other]),[[4,2,32],[7,2,32]]);
  const size=free('scale');
  assert.deepEqual([size.before,size.after].map(s=>[s.result.area,s.result.perimeter]),[[4,8],[6,10]]);
  const bag=free('chance');
  assert.deepEqual([bag.before,bag.after].map(s=>[s.result.star,s.result.total]),[[1,4],[3,4]]);
  const floor=free('growth');
  assert.deepEqual([floor.before,floor.after].map(s=>[s.s.n,s.s.extra,s.result.total]),[[2,1,6],[2,2,8]]);
  assert.equal(free('graph').problem.free,true);
});
