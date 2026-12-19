import test from 'node:test';
import assert from 'node:assert/strict';
import { science, scienceTracks } from '../science-tracks.js';
import { settings, initialScience, sceneRecord } from '../science-engine.js';
import { targetRound, practiceRound, roundLength } from '../science-targets.js';
import { comparison, lookFor } from '../science-target-guide.js';
import { targetVoices } from '../science-target-voice.js';
import { physicsAccess } from '../physics-progression.js';
import { scienceMapView, launchStation } from '../science-voyage-map.js';
import { mergeProgressKey } from '../progress-merge.js';

const domains = await Promise.all(Object.entries(science).map(async ([area, value]) =>
  [area, await value.load()]));
const byId = new Map(domains.flatMap(([, scenes]) => scenes.map(s => [s.id, s])));

test('each flag is reachable using exactly the student controls at the station', () => {
  for (const s of byId.values()) {
    for (let n = 0; n < 3 * roundLength; n++) {
      const r = targetRound(s, n);
      const key = s.id + ' #' + n;
      assert.ok(Number.isFinite(r.goal) && r.low <= r.goal && r.goal <= r.high, key);
      assert.ok(r.high > r.low, key);
      assert.notEqual(r.initial, r.goal, key);
      assert.deepEqual(settings(s, r.start), r.start, key);
      assert.deepEqual(settings(s, r.solution), r.solution, key);
      const attempt = {...r.start};
      for (const c of r.adjustable) {
        assert.ok(c.values.includes(attempt[c.id]) && c.values.includes(r.solution[c.id]), key);
        assert.ok(c.values.some(v => r.result({...r.solution, [c.id]:v}) !== r.goal),
          key + ' dial must affect outcome ' + c.id);
        attempt[c.id] = r.solution[c.id];
      }
      assert.equal(r.result(attempt), r.goal, key);
      if (r.sample) {
        assert.equal(r.sample(attempt, s.duration), r.goal, key);
        for (const portion of [0,.25,.5,.75]) {
          const sample = r.sample(attempt, portion * s.duration);
          assert.ok(r.low <= sample && sample <= r.high, key + ' gauge');
        }
      }
      assert.equal(r.goal, targetRound(s, n).goal, key + ' restore');
      assert.equal(r.forecast, [0,1,3].includes(n % roundLength), key);
      if (n % roundLength < 3) assert.equal(r.adjustable.length, 1, key);
      assert.ok(r.why.length && r.task.length && r.label.length);
    }
  }
});

test('physical targets and readings agree, including alternative working configurations', () => {
  const shuttle = targetRound(byId.get('inertia'), 0);
  assert.equal(shuttle.result({pulse:.5}), 1.9);
  const gas = targetRound(byId.get('thermal-particles'), 2);
  assert.equal(gas.result({temperature:200}), 1116);
  assert.equal(gas.result({temperature:500}), 1765);
  const beam = targetRound(byId.get('lever-balance'), 4);
  assert.equal(beam.result({mass:1,arm:60}), 0);
  assert.equal(beam.result({mass:2,arm:30}), 0);
  assert.equal(beam.result({mass:3,arm:20}), 0);
  const sun = targetRound(byId.get('rotation'), 4);
  assert.equal(sun.result({hour:9}), sun.result({hour:15}));
  const circuit = targetRound(byId.get('electric-loop'), 3);
  assert.equal(circuit.result({closed:0,resistance:3}), 0);
  assert.equal(circuit.result({closed:1,resistance:3}), 2);
});

test('target progress survives lab play, resumes on the correct map and never bypasses physics locks', () => {
  const target = {best:3, settings:{pulse:.5}, updated:45, fromMission:true};
  const rec = sceneRecord({target, lesson:{phase:'intro'}});
  assert.deepEqual(rec.target,target);
  assert.equal(rec.discoveries,0);
  assert.equal(rec.mastered,false);
  const store = initialScience({last:'inertia',lastMode:'target',scenes:{inertia:rec}});
  assert.equal(scienceTracks.physics.resumeHref(store),'#physics/inertia/target');
  assert.equal(launchStation('physics','inertia',store).href,'#physics/inertia/target');
  const access = physicsAccess(store.scenes);
  const map = number => scienceMapView('physics',['map',String(number)],science.physics,byId,store,access).html;
  assert.match(map(1), /class="voy-target" href="#physics\/inertia\/mission"/);
  assert.doesNotMatch(map(2), /\/target"/);
  const locked = initialScience({last:'collision',lastMode:'target',scenes:{collision:rec}});
  assert.equal(scienceTracks.physics.resumeHref(locked),'#physics');
  assert.equal(access.seals,0);
});

test('a later unfinished trial cannot overwrite a completed flag from another device', () => {
  const doc = (best,updated,pulse) => ({version:1,last:'inertia',lastMode:'target',scenes:{
    inertia:{target:{best,updated,settings:{pulse}}}
  }});
  const base = doc(1,1,1);
  const success = doc(2,2,1.25);
  const stale = doc(1,3,.25);
  for (const [left, right] of [[success,stale],[stale,success]]) {
    const merged = mergeProgressKey(scienceTracks.physics.storage,base,left,right);
    assert.deepEqual(merged.scenes.inertia.target,success.scenes.inertia.target);
  }
});

test('each replay cue belongs to the same host as the instrument', () => {
  for (const [area] of domains) {
    for (const part of ['start','again','hidden','twin','low','high','hit','finish','help','try','compare']) {
      const line = targetVoices['target-' + area + '-' + part];
      assert.equal(line.speaker, area === 'physics' ? 'nitza' : 'lyra');
      assert.ok(line.text.length > 20);
    }
  }
});

test('extra practice changes the flag or seesaw load while preserving the exact skill', () => {
  for (const scene of byId.values()) {
    for (let n=0;n<roundLength;n++) {
      const earned=targetRound(scene,n);
      let previous=earned;
      for (let i=0;i<8;i++) {
        const extra=practiceRound(scene,previous);
        const key=scene.id+' #'+n+' rehearsal '+i;
        assert.equal(extra.variant,i+1,key);
        assert.equal(extra.number,n,key);
        assert.equal(extra.forecast,earned.forecast,key);
        assert.deepEqual(extra.adjustable.map(c=>c.id),earned.adjustable.map(c=>c.id),key);
        assert.ok(extra.goal!==previous.goal || extra.fixed!==previous.fixed,key);
        assert.notEqual(extra.result(extra.start),extra.goal,key);
        const attempt={...extra.start};
        for(const c of extra.adjustable) {
          assert.ok(c.values.includes(extra.solution[c.id]),key);
          attempt[c.id]=extra.solution[c.id];
        }
        assert.equal(extra.result(attempt),extra.goal,key);
        previous=extra;
      }
      assert.equal(earned.goal,targetRound(scene,n).goal);
    }
  }
});

test('a new one-dial practice starts from the actual successful setting', () => {
  const scene=byId.get('rotation');
  const trial=targetRound(scene,0);
  const settings={hour:24-trial.solution.hour};
  assert.notEqual(settings.hour,trial.solution.hour);
  assert.equal(trial.result(settings),trial.goal);
  const extra=practiceRound(scene,trial,settings);
  assert.equal(extra.start.hour,settings.hour);
  assert.notEqual(extra.goal,targetRound(scene,1).goal);
});

test('the first-step experiment changes one control in the actual model and never reveals the current answer',()=>{
  for (const scene of byId.values()) {
    assert.ok(lookFor[scene.id]?.length>22,scene.id);
    for(let n=0;n<roundLength*3;n++) {
      const round=targetRound(scene,n);
      for(const task of [round,practiceRound(scene,round)]) {
        const before={...task.start};
        task.adjustable.forEach((dial,i)=>{
          const key=scene.id+' #'+n+' '+dial.id;
          const {pair:[a,b]}=comparison(scene,task,i);
          assert.notEqual(a.result,b.result,key);
          assert.deepEqual(Object.keys(a.params).filter(id=>a.params[id]!==b.params[id]),[dial.id],key);
          for(const measurement of [a,b]) {
            assert.deepEqual(settings(scene,measurement.params),measurement.params,key);
            assert.equal(task.result(measurement.params),measurement.result,key);
            assert.notEqual(measurement.result,task.goal,key);
          }
          assert.deepEqual(task.start,before,key);
        });
      }
    }
  }
});
