import test from 'node:test';
import assert from 'node:assert/strict';
import { fiveGames } from '../five-curriculum.js';
import { fiveTrailState, fiveRoute } from '../five-road.js';
import { fiveSummary } from '../five-progress.js';

const stops = state => fiveTrailState(state).flatMap(chapter => chapter.stops);

test('a single numbered trail covers every level and every locked preview leads to the correct gate', () => {
  const state = fiveSummary({});
  const route = stops(state);
  assert.deepEqual(route.map(stop => stop.title), fiveGames.flatMap(game => game.levels.map(level => level.title)));
  assert.equal(route.length, 18);
  assert.deepEqual(route.filter(stop => stop.recommended).map(stop => stop.number), [1]);
  for (const [i, stop] of route.entries()) {
    assert.equal(stop.number, i + 1);
    assert.equal(stop.locked, stop.level > 0);
    const target = fiveRoute(stop.href.slice(6).split('/'), state);
    assert.equal(target.screen, stop.locked ? 'jump' : 'game');
    assert.equal(target.game, stop.game);
    assert.equal(target.level, stop.level);
  }
});

test('placement moves the trail forward without adding completed stops or bypassing the next game', () => {
  const state = fiveSummary({placement:{growth:2},completed:{balance:[0,1,2],chance:[0,1,2]}});
  const route = stops(state);
  assert.equal(route.find(stop => stop.recommended).number, 18);
  assert.deepEqual(route.filter(stop => stop.done).map(stop => stop.number), [4,5,6,13,14,15]);
  assert.equal(route.at(-1).href, '#five/growth/play/3');
  assert.equal(route[7].locked, true);
  for (const [index, chapter] of fiveTrailState(state).entries()) {
    const page = String(1 + Math.floor(index / 3));
    assert.equal(fiveRoute(['map',page,chapter.game.id],state).selected, chapter.game);
  }
  assert.deepEqual(fiveRoute(['map','2'],state),{screen:'map',page:1});
  assert.deepEqual(fiveRoute(['map','1','growth'],state),{screen:'map',page:0});
});

test('checkpoints point to the practiced level, or the target of a placement challenge', () => {
  const state = fiveSummary({completed:{scale:[0]}});
  for (const [key, number] of [['scale/1/practice',11],['scale/1/placement',12],['scale/1/transfer',11],['scale/0/free',10]]) {
    const snap = {...state, last:key, drafts:{[key]:{}}};
    const [current] = stops(snap).filter(stop => stop.recommended);
    assert.equal(current.number, number);
    assert.equal(current.resume, true);
    assert.equal(current.href, '#five/resume');
    assert.equal(fiveRoute(['resume'],snap).mode,current.mode);
    assert.equal(current.locked, current.mode === 'placement');
  }
  const old = 'scale/0/placement', next = 'growth/0/practice';
  const route = stops({...state,last:old,drafts:{[old]:{},[next]:{}}});
  assert.equal(route.find(stop => stop.recommended).number,16);
  assert.equal(route[10].resume,false);
});
