import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../arcade-reef.js';

// Replay held arrows against the default 980 × 500 reef at 60 Hz.
// Use a constant random source to exercise placement on crowded levels.
function replay(reduced=false) {
  const sounds = [];
  const game = createGame({reduced, random:()=>.5, sound:name=>sounds.push(name)});
  function hold(frames, direction) {
    const keys = direction ? {[direction]:true} : {};
    for (let i=0; i<frames; i++) game.update(1/60,keys);
  }
  return {game, sounds, hold};
}

test('the opening line builds a multiplier and a pause in collecting ends the chain', () => {
  const {game,sounds,hold} = replay();
  assert.deepEqual([game.lives,game.score,game.level,game.over],[3,0,1,false]);
  hold(110,'right');
  assert.equal(game.streak,4);
  assert.equal(game.meter,.5);
  assert.equal(game.score,60);
  assert.deepEqual(sounds,['coin','coin','coin','coin']);
  hold(180);
  assert.equal(game.streak,0);
  assert.equal(game.score,60);
  assert.equal(game.lives,3);
});

test('five quick pearls reveal a secret clam and eight unlock the next reef', () => {
  const {game,sounds,hold} = replay();
  hold(122,'right');
  hold(10,'up');
  assert.match(game.note,/צדפה/);
  assert.equal(game.streak,5);
  hold(22,'up');
  hold(40,'left');
  assert.equal(game.level,2);
  assert.equal(game.meter,0);
  assert.equal(game.streak,8);
  assert.equal(game.lives,3);
  assert.equal(sounds.filter(name=>name==='level').length,1);
  // The unopened clam remains available on the new reef.
  hold(50,'down');
  const before = game.score;
  hold(85,'left');
  assert.match(game.note,/זהב/);
  assert.equal(game.score,before+100);
});

test('the shield repels a jelly and gathers bonus pearls without skipping a level', () => {
  for (const reduced of [true,false]) {
    const {game,sounds,hold} = replay(reduced);
    hold(28,'up');
    assert.match(game.note,/מגן/);
    assert.deepEqual(sounds,['boost']);
    hold(108,'right');
    assert.ok(sounds.includes('bounce'));
    assert.equal(game.lives,3);
    assert.equal(game.level,2);
    hold(42,'down');
    const before = game.meter;
    const chain = game.streak;
    hold(18,'left');
    assert.match(game.note,/זהב/);
    assert.equal(game.streak,chain+6);
    assert.equal(game.meter,before);
    assert.equal(game.level,2);
  }
});

test('there is time to start and recover, and the third hit ends the round', () => {
  const {game,sounds,hold} = replay();
  hold(180);
  assert.equal(game.lives,3);
  hold(90);
  assert.equal(game.lives,2);
  hold(120);
  assert.equal(game.lives,2);
  hold(600);
  assert.equal(game.over,true);
  assert.equal(game.lives,0);
  hold(600,'right');
  assert.deepEqual(sounds,['crash','crash','crash']);
  assert.equal(game.score,0);
  assert.equal(game.lives,0);
});
