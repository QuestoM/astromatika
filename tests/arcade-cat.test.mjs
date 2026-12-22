import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../arcade-cat.js';

function runner(options = {}) {
  const sounds = [];
  // Easy preserves the original route for the frame-by-frame replays.
  const game = createGame({ difficulty: 'easy', random: () => .5, sound: name => sounds.push(name), ...options });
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

test('normal is the default and only introductory roofs have safety nets', () => {
  assert.equal(createGame().speedLabel, '×1.5');
  for (const [difficulty, start, springs] of [['easy', '×1.0', 3], ['normal', '×1.5', 1], ['hard', '×2.1', 0]]) {
    const { game, sounds, step } = runner({ difficulty });
    assert.equal(game.speedLabel, start);
    assert.equal(game.damageReason, '');
    for (let i = 0; i < 800 && game.lives === 3; i++) step(1);
    assert.equal(sounds.filter(name => name === 'bounce').length, springs);
    assert.equal(game.lives, 2);
    assert.match(game.damageReason, /נפלה בין הגגות/);
    const reason = game.damageReason;
    const score = game.score;
    step(35);
    assert.equal(game.damageReason, reason);
    assert.equal(game.score, score);
    step(900);
    assert.equal(game.over, true);
    assert.equal(sounds.filter(name => name === 'crash').length, 3);
    assert.equal(game.level, 1, 'missing a landing does not award a level');
  }
});

test('on hard, holding up does not jump repeatedly and single taps miss a double', () => {
  const held = runner({ difficulty: 'hard' });
  held.step(480, { up: true });
  assert.ok(held.game.over);
  assert.equal(held.sounds.filter(sound => sound === 'jump').length, 1);
  assert.ok(!held.sounds.includes('boost'));

  // A short gap, a long gap, then a short one. The second tap belongs
  // near the peak of the second jump, not immediately after takeoff.
  for (const secondPress of [false, true]) {
    const { game, step, sounds } = runner({ difficulty: 'hard' });
    for (let frame = 0; frame < 265; frame++) {
      if (frame === 57) assert.equal(game.note, 'קפצי עכשיו!');
      if (frame === 135) assert.equal(game.note, 'קפיצה כפולה');
      if (frame === 177) assert.equal(game.note, 'קפצי שוב!');
      step(1, { up: frame === 57 || frame === 153 || (secondPress && frame === 177) });
    }
    assert.equal(sounds.includes('boost'), secondPress);
    assert.equal(game.lives, secondPress ? 3 : 2);
    assert.ok(!sounds.includes('bounce'));
  }
});

test('preview taps clear varied roofs through top speed in all difficulties, even steering', () => {
  for (const [difficulty, cap] of [['easy','×1.7'], ['normal','×2.6'], ['hard','×3.2']]) {
    for (const steering of [{}, {left:true}, {right:true}]) {
      let seed = 761;
      const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
      const { game, sounds, step } = runner({ difficulty, random });
      for (let i = 0; i < 60 * 100; i++) {
        step(1, { ...game.demoInput(), ...steering });
        if (i === 251) assert.ok(sounds.includes('jump'), 'the 4.2s demo includes a jump');
      }
      assert.equal(game.lives, 3, difficulty);
      assert.ok(game.level >= 8);
      assert.ok(sounds.includes('boost'));
      assert.ok(game.score > 1000);
      if (!steering.left && !steering.right) assert.equal(game.speedLabel, cap);
    }
  }
});

test('a fall leads to advice about the way she took that gap', () => {
  const fall = (play, difficulty = 'hard') => {
    const { game } = runner({ difficulty });
    assert.equal(game.lesson, '');
    for (let i = 0; game.lives === 3; i++) game.update(1 / 60, play(i, game));
    return game.lesson;
  };
  // Running off the edge: the recorded advice about the bright edge fits.
  assert.equal(fall(() => ({})), '');
  assert.match(fall(() => ({ up: true })), /לחיצה חדשה/);
  assert.match(fall((i, game) => game.demoInput().up ? { up: true } : { down: true }), /חץ הנחיתה/);
  assert.match(fall(i => ({ up: i % 40 < 6 })), /התחילה מוקדם מדי/);
  assert.match(fall(i => ({ up: i % 8 < 4 })), /הלחיצה השנייה באה מוקדם/);
  // One jump across a gap that is marked with a double arrow.
  let presses = 0;
  assert.match(fall((i, game) => {
    const press = game.demoInput().up && game.note !== 'קפצי שוב!';
    presses += press;
    return { up: press };
  }), /הפער הזה היה רחב/);
  assert.ok(presses);
});

test('a touch anywhere on the stage is a jump', () => {
  const { game, sounds, step } = runner();
  step(1, game.follow(.2, .8));
  assert.deepEqual(sounds, ['jump']);
});
