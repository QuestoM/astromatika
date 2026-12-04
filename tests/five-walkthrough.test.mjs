import assert from 'node:assert/strict';
import test from 'node:test';
import { makeFiveProblem, cleanSettings, readFive } from '../five-model.js';
import { fiveWalkthrough, fiveLabCue, walkthroughVoiceLines } from '../five-walkthrough.js';

const games = ['linear','graph','scale','chance','growth'];
const voices = new Map(walkthroughVoiceLines.map(item => [item.id,item]));

test('all fifteen non-balance lessons move the real controls and verify the generated goal', () => {
  const used = new Set(), coordinates = new Set();
  for (const id of games) for (const level of [0,1,2]) for (let seed=0; seed<250; seed++) {
    const p = makeFiveProblem(id,level,seed);
    const frames = fiveWalkthrough(p);
    assert.equal(frames[0].id,'start');
    assert.equal(frames.at(-1).id,'verify');
    assert.equal(new Set(frames.map(step => step.id)).size,frames.length);
    let previous;
    for (const [index,step] of frames.entries()) {
      const tag = id + '/' + level + '/' + seed + '/' + step.id;
      assert.deepEqual(step.settings,cleanSettings(p,step.settings),tag);
      const {reading} = readFive(p,step.settings);
      assert.notEqual(reading,previous,tag + ' unchanged instrument reading');
      previous = reading;
      assert.ok(step.title && step.instruction && !/undefined|NaN/.test(step.instruction),tag);
      assert.doesNotMatch([p.prompt, reading, step.instruction].join(' '),/(?<![\d.])1 (?:אריחים|כוכבים|עיגולים|משבצות|שורות|אסימונים)(?![א-ת])/u,tag);
      if (index < frames.length - 1) assert.ok(step.action,tag);
      assert.ok(voices.get(step.voiceId)?.text,tag);
      assert.equal(voices.get(step.voiceId).character,'kepler',tag);
      used.add(step.voiceId);
    }
    assert.equal(readFive(p,frames.at(-1).settings).correct,true);
    for (const phase of ['model','equation','operation','value']) {
      assert.ok(fiveLabCue(p,phase).length>12);
    }
    if (id==='graph' && level===0) coordinates.add(p.g.end[0]===0?'vertical':p.g.end[1]===0?'horizontal':'other');
  }
  assert.equal(voices.size,48);
  assert.equal(used.size,48);
  assert.equal(coordinates.size,3);
});

test('intermediate observations isolate a change before answering', () => {
  for (let seed=0; seed<80; seed++) {
    for (const level of [0,1,2]) {
      const p = makeFiveProblem('scale',level,seed);
      const views = fiveWalkthrough(p).map(step => readFive(p,step.settings).result);
      assert.deepEqual(views.map(v=>v.similar),[true,false,true]);
      assert.equal(views[1].area, views[0].area*p.g.k);
      assert.equal(views[2].area, views[1].area*p.g.k);
      assert.equal(views[2].perimeter, views[0].perimeter*p.g.k);
    }
    const bags = makeFiveProblem('chance',1,seed);
    const [a,b,c] = fiveWalkthrough(bags).map(step=>readFive(bags,step.settings).result);
    assert.ok(b.good*a.all > a.good*b.all);
    assert.equal(a.good*c.all, c.good*a.all);
    const race = makeFiveProblem('linear',1,seed);
    const gaps = fiveWalkthrough(race).map(({settings})=>{
      const {result} = readFive(race,settings);
      return result.other-result.value;
    });
    assert.equal(gaps[0]-gaps[1],race.g.rate-race.g.otherRate);
    assert.equal(gaps[2],0);
    const receipts = makeFiveProblem('linear',2,seed);
    const [guess,rate,solution] = fiveWalkthrough(receipts).map(step=>readFive(receipts,step.settings).result);
    assert.ok(guess.r < rate.r);
    assert.equal(rate.second-rate.first,receipts.g.y2-receipts.g.y1);
    assert.equal(solution.first-rate.first,receipts.g.base);
    assert.equal(solution.second-rate.second,receipts.g.base);
  }
});
