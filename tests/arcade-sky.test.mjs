import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../arcade-sky.js";

const dt = 1 / 60;
const beginner = (options = {}) => createGame({ difficulty: "easy", ...options });

function fly(game, frames, input = {}) {
  for (let i = 0; i < frames; i++) game.update(dt, input);
}

test("beginner sky race opens with a safe ring and ten seconds to try the controls", () => {
  for (const input of [{}, {left: true}, {right: true}, {up: true, left: true}]) {
    const game = beginner({random: () => 0});
    assert.equal(game.score, 0);
    assert.equal(game.lives, 3);
    assert.equal(game.meter, 1);
    fly(game, 600, input);
    assert.equal(game.lives, 3);
    assert.equal(game.level, 1);
    assert.ok(game.score > 0);
  }
});

test("steering through the rings increases the bonus and a miss ends the streak", () => {
  const sounds = [];
  const game = beginner({sound: name => sounds.push(name)});
  fly(game, 60);
  assert.equal(game.streak, 1);
  fly(game, 18, {right: true});
  fly(game, 138);
  assert.equal(game.streak, 3);
  assert.deepEqual(sounds, ["coin", "coin", "coin"]);
  assert.ok(game.score > 30 + Math.floor(3.6 * 2));
  fly(game, 72);
  assert.equal(game.streak, 0);
  assert.equal(game.lives, 3);
});

test("short touches change lanes in either direction", () => {
  const game = beginner();
  fly(game, 60);
  fly(game, 1, {right: true});
  fly(game, 150);
  assert.equal(game.streak, 3);
  fly(game, 1, {left: true});
  fly(game, 70);
  assert.equal(game.streak, 4);
});

test("turbo burns energy, rings refuel it and braking overrides acceleration", () => {
  const game = beginner();
  const missed = beginner();
  const slow = beginner();
  fly(game, 51, {up: true});
  fly(missed, 51, {up: true, left: true});
  fly(slow, 51, {up: true, down: true});
  assert.equal(game.note, "טורבו");
  assert.equal(game.streak, 1);
  assert.equal(slow.streak, 0);
  assert.equal(slow.note, "בלימה");
  assert.ok(missed.meter < game.meter && game.meter < 1);
  for (let i = 0; i < 140 && missed.meter; i++) missed.update(dt, {up: true, left: true});
  assert.equal(missed.meter, 0);
  fly(missed, 60);
  assert.ok(missed.meter > 0);
});

test("parking in any lane eventually loses three lives and ends the run", () => {
  for (const difficulty of ["easy", "normal", "hard"]) for (const seed of [0, .5, .99]) {
    for (const input of [{left: true}, {}, {right: true}]) {
      const crashes = [];
      let frame = 0;
      const game = createGame({
        difficulty, random: () => seed,
        sound(name) { if (name === "crash") crashes.push(frame); }
      });
      while (!game.over && frame++ < 60 * 60) game.update(dt, input);
      assert.equal(game.over, true);
      assert.equal(game.lives, 0);
      assert.equal(crashes.length, 3);
      assert.ok(crashes[1] - crashes[0] > 90 && crashes[2] - crashes[1] > 90);
      const final = game.score;
      fly(game, 600, {up: true});
      assert.equal(game.score, final);
      assert.equal(game.lives, 0);
    }
  }
});

test("a quarter-second steering tap can follow every ring at maximum normal speed", () => {
  // Reproducible course for the midpoint random source, expressed as lane
  // targets. Only held arrows and the public collection sound drive the replay.
  const opening = [0, 1, 1, 0, -1, -1, 0, 1, 0, -1];
  const loop = [0, 1, 0, 0, 1, 0, 0, 1];
  const lane = i => opening[i] ?? loop[i % loop.length] ?? 0;
  const scores = [];
  for (const reduced of [false, true]) {
    let frame = 0, lastRing = 0, rings = 0, levels = 0;
    const game = createGame({
      reduced, random: () => .5,
      sound(name) {
        if (name === "coin") {
          lastRing = frame;
          rings++;
        }
        if (name === "level") levels++;
      }
    });
    for (; frame < 240 * 60; frame++) {
      const turn = frame - lastRing <= 15 ? lane(rings) - lane(rings - 1) : 0;
      game.update(dt, {up: true, left: turn < 0, right: turn > 0});
      assert.ok(game.meter >= 0 && game.meter <= 1);
    }
    assert.ok(levels > 10 && rings > 300);
    assert.equal(game.level, levels + 1);
    assert.equal(game.streak, rings);
    assert.equal(game.lives, 3);
    scores.push(game.score);
  }
  assert.equal(scores[0], scores[1]);
});

test("difficulty sets the pace, fair opening and immediate stakes", () => {
  const easy = beginner();
  const normal = createGame();
  const hard = createGame({ difficulty: "hard" });
  assert.deepEqual([easy, normal, hard].map(g => g.speedLabel), ["×1.0", "×1.7", "×2.5"]);
  for (const game of [easy, normal, hard]) {
    assert.equal(game.damageReason, "");
    fly(game, 60);
    assert.equal(game.streak, 1);
    assert.equal(game.lives, 3);
    fly(game, 30);
  }
  assert.equal(hard.lives, 2);
  assert.equal(hard.damageReason, "פגעת במחסום אדום.");
  assert.equal(hard.note, "מגן זמני");
  assert.equal(normal.lives, 3);
  assert.equal(easy.lives, 3);
  fly(normal, 300);
  assert.equal(normal.lives, 2);
  assert.equal(normal.damageReason, hard.damageReason);
  fly(hard, 900);
  assert.ok(hard.over);
  assert.equal(hard.damageReason, "פגעת במחסום אדום.");
});

test("a mid-turn reversal reaches the safe lane, a late dodge cannot skip the barrier", () => {
  for (const [frame, expectedLives] of [[80, 3], [84, 2]]) {
    const game = createGame({ difficulty: "hard" });
    fly(game, 36);
    fly(game, 1, { left: true });
    fly(game, 1, { right: true });
    fly(game, frame - 38);
    game.update(.25, { right: true });
    assert.equal(game.lives, expectedLives);
    assert.equal(game.streak, expectedLives === 3 ? 2 : 0);
  }
});

test("a delayed frame processes every crossed row once, including the last crash", () => {
  for (const difficulty of ["easy", "normal", "hard"]) {
    const play = sliced => {
      const sounds = [];
      const game = createGame({ difficulty, random: () => .5, sound: name => sounds.push(name) });
      if (sliced) fly(game, 3600, { up: true });
      else game.update(60, { up: true });
      assert.equal(game.over, true);
      assert.equal(sounds.filter(name => name === "crash").length, 3);
      return { sounds, score: game.score, level: game.level };
    };
    assert.deepEqual(play(false), play(true));
  }
});

test("each demo demonstrates a turn, acceleration and ring collection with real controls", () => {
  for (const difficulty of ["easy", "normal", "hard"]) {
    const game = createGame({ difficulty });
    const seen = new Set();
    for (let i = 0; i < 252; i++) {
      const input = game.demoInput();
      for (const action of Object.keys(input)) if (input[action]) seen.add(action);
      game.update(dt, input);
    }
    assert.deepEqual(seen, new Set(["left", "right", "up"]));
    assert.ok(game.streak >= 4);
    assert.equal(game.lives, 3);
  }
});

test("hard is navigable at full overdrive with a reaction delay and short taps", () => {
  // Independent replay of the opening then clockwise slalom (random = .5).
  // Wait 183 ms after each ring before attempting the next single-lane turn.
  const opening = [0, 1, 0, -1, 0, 0, 1, 0, -1, -1];
  const lane = n => opening[n] ?? n % 2;
  const results = [];
  for (const reduced of [false, true]) {
    let lastRing = 0, frame = 0, rings = 0;
    const game = createGame({
      difficulty: "hard", reduced, random: () => .5,
      sound(name) {
        if (name === "coin") {
          if (rings > 0) assert.ok(frame - lastRing >= 18);
          lastRing = frame;
          rings++;
        }
      }
    });
    for (; frame < 120 * 60; frame++) {
      const turn = rings && frame - lastRing === 11 ? lane(rings) - lane(rings - 1) : 0;
      game.update(dt, { up: true, left: turn < 0, right: turn > 0 });
      assert.ok(game.meter > 0 && game.meter <= 1);
      if (rings === 5) assert.equal(game.note, "טורבו");
      if (rings >= 6) assert.equal(game.note, "טורבו מוגבר");
    }
    assert.equal(game.speedLabel, "×6.3");
    assert.ok(rings > 340);
    assert.equal(game.streak, rings);
    assert.equal(game.lives, 3);
    results.push(game.score);
  }
  assert.equal(results[0], results[1]);
});

test("a finger on the stage brings the ship to its lane and leaves it there", () => {
  const guided = beginner();
  fly(guided, 60);
  for (let i = 0; i < 156; i++) guided.update(dt, guided.follow(.9));
  assert.equal(guided.streak, 3, "the rings of the right lane");
  assert.deepEqual(guided.follow(.9), {left: false, right: false});
  assert.deepEqual(guided.follow(.5), {left: true, right: false});
  for (let i = 0; i < 60; i++) guided.update(dt, guided.follow(.1));
  assert.deepEqual(guided.follow(.1), {left: false, right: false});
  assert.deepEqual(guided.follow(.5), {left: false, right: true});
  // The middle lane takes the middle of a stage of any shape.
  for (const [w, h] of [[368, 591], [571, 301], [1280, 671]]) {
    const game = beginner();
    game.draw(silent(), w, h);
    assert.deepEqual(game.follow(.5), {left: false, right: false});
    assert.equal(game.follow(.02).left, true);
    assert.equal(game.follow(.98).right, true);
  }
});

test("a crash leads to advice about that very barrier", () => {
  const crash = (difficulty, steer) => {
    const game = createGame({random: () => .4, difficulty});
    assert.equal(game.lesson, "");
    for (let i = 0; game.lives === 3; i++) game.update(dt, steer(i));
    return {frame: game, lesson: game.lesson};
  };
  assert.match(crash("easy", () => ({})).lesson, /הלוח שלמעלה/);
  assert.match(crash("easy", () => ({up: true})).lesson, /הטורבו פעל/);
  // The first single barrier on this course is crossed in frame 934.
  assert.match(crash("easy", i => i > 930 ? {left: true} : {}).lesson, /רק קצת מאוחר/);
  // Braking before a dense row is the general advice, unless she just did.
  assert.equal(crash("hard", () => ({})).lesson, "");
  assert.match(crash("hard", () => ({down: true})).lesson, /הלוח שלמעלה/);
});

// Accepts every drawing call and draws nothing.
function silent() {
  const gradient = {addColorStop() {}};
  const canvas = {ownerDocument: {createElement: () => ({getContext: silent})}};
  return new Proxy({canvas}, {
    get: (target, name) => target[name] ?? (/^create.*Gradient$/.test(name) ? () => gradient
      : name === "getTransform" ? () => ({a: 1}) : () => {}),
    set: (target, name, value) => (target[name] = value, true),
  });
}
