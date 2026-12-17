import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../arcade-cat.js';

function runner(options = {}) {
  const sounds = [];
  const game = createGame({ random: () => .5, sound: name => sounds.push(name), ...options });
  const step = (frames, input = {}) => {
    for (let i = 0; i < frames; i++) game.update(1 / 60, input);
  };
  return { game, sounds, step };
}

test('cat runs without input, gets three safety bounces, then loses one life per fall', () => {
  const { game, sounds, step } = runner();
  assert.deepEqual([game.score, game.level, game.lives, game.over], [0, 1, 3, false]);
  step(600);
  assert.equal(game.lives, 3);
  assert.ok(game.score > 0);
  assert.equal(sounds.filter(name => name === 'bounce').length, 3);
  step(20);
  assert.equal(game.lives, 2);
  const before = game.score;
  step(22);
  assert.equal(game.score, before, 'safe recovery before the run resumes');
  step(500);
  assert.equal(game.lives, 0);
  assert.equal(game.over, true);
  assert.equal(sounds.filter(name => name === 'crash').length, 3);
  const frozen = [game.score, game.level, game.lives, sounds.length];
  step(120, { up: true, right: true });
  assert.deepEqual([game.score, game.level, game.lives, sounds.length], frozen);
});

test('a new press triggers the second jump, with no third jump before landing', () => {
  const { sounds, step } = runner();
  step(14, { up: true });
  assert.deepEqual(sounds, ['jump']);
  step(1);
  step(6, { up: true });
  step(1);
  step(6, { up: true });
  assert.deepEqual(sounds, ['jump', 'boost']);
  step(22, { down: true });
  step(1, { up: true });
  assert.equal(sounds.at(-1), 'jump', 'a fast drop landed in time for a fresh jump');
});

test('the four arrows affect travel, including holding down through safety bounces', () => {
  const slow = runner(), quick = runner();
  slow.step(16, { left: true });
  quick.step(16, { right: true });
  assert.ok(quick.game.score > slow.game.score);
  const dropping = runner();
  dropping.step(500, { down: true });
  assert.equal(dropping.sounds.filter(name => name === 'bounce').length, 3);
  assert.equal(dropping.game.lives, 3);
  dropping.step(550, { down: true });
  assert.equal(dropping.game.over, true);
});

test('a late takeoff stays available just past the edge', () => {
  const { step, sounds, game } = runner();
  step(100);
  step(1, { up: true });
  step(60);
  assert.equal(sounds.filter(name => name === 'jump').length, 1);
  assert.ok(!sounds.includes('bounce'));
  assert.equal(game.lives, 3);
});

test('a timed route chains lanterns, levels up and uses a double jump for a wide alley', () => {
  // Replay the same inputs through a fixed course in both motion modes.
  // The sixth crossing needs a second press near the top of the arc.
  function replay(reduced, double) {
    const { game, sounds, step } = runner({ reduced });
    const jumps = [85, 255, 420, 580, 698, 820];
    if (double) jumps.push(847);
    for (let frame = 0; frame < 948; frame++) {
      if (frame === 813) assert.equal(game.note, 'קפיצה כפולה');
      step(1, { up: jumps.includes(frame) });
    }
    return { level: game.level, score: game.score, lives: game.lives, streak: game.streak, sounds };
  }
  const clean = replay(false, true);
  assert.equal(clean.level, 2);
  assert.equal(clean.lives, 3);
  assert.ok(clean.streak > 28);
  assert.ok(clean.sounds.includes('level'));
  assert.ok(!clean.sounds.includes('bounce'));
  assert.deepEqual(replay(true, true), clean);
  const short = replay(false, false);
  assert.equal(short.lives, 2);
  assert.ok(short.score < clean.score);
});
