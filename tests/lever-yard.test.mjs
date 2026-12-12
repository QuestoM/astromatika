import assert from 'node:assert/strict';
import test from 'node:test';
import { leverCamera } from '../physics-lever-yard.js';
import { mechanicsModels, mechanicsScenes } from '../physics-mechanics.js';

const lever = mechanicsScenes.find(scene => scene.id === 'lever-balance');

test('both camera projections snap the touched socket to its true arm length even after release', () => {
  const view = lever.createView();
  for (let i = 0; i < 2; i++) {
    const project = leverCamera(view.side);
    for (const mass of [1, 2, 3]) {
      for (const oldArm of [10, 30, 60]) {
        const params = { mass, arm: oldArm };
        for (const time of [0, .18, lever.duration]) {
          const { angle } = mechanicsModels.leverSample(mass, oldArm / 100, time);
          for (const socket of [10, 20, 30, 40, 50, 60]) {
            const p = project([socket * Math.cos(angle), -socket * Math.sin(angle), 0]);
            assert.deepEqual(lever.gesture(p.x / 800, p.y / 400, params, view, time), {arm:socket});
          }
        }
      }
    }
    assert.deepEqual(lever.gesture(.08, .06, {mass:1, arm:30}, view), {});
    view.rotate();
  }
});

test('all eighteen loading combinations agree with the released model, while a held beam gives no answer', () => {
  const solutions = [];
  for (let mass = 1; mass <= 3; mass++) {
    for (let arm = 10; arm <= 60; arm += 10) {
      const params = {mass, arm};
      const {angle, balanced} = mechanicsModels.leverSample(mass, arm / 100, lever.duration);
      const state = balanced ? 'level' : angle > 0 ? 'right' : 'left';
      const response = lever.freeTrial.feedback(params, true);
      assert.equal(lever.freeTrial.feedback(params, false).id, 'lever-yard-ready');
      assert.equal(response.id, 'lever-yard-' + state);
      assert.equal(response.auto, false);
      if (balanced) solutions.push([mass, arm]);
    }
  }
  assert.deepEqual(solutions, [[1, 60], [2, 30], [3, 20]]);
});
