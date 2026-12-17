import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../arcade-sky.js";

const dt = 1 / 60;

function fly(game, frames, input = {}) {
  for (let i = 0; i < frames; i++) game.update(dt, input);
}

test("sky race opens with a safe ring and ten seconds to try the controls", () => {
  for (const input of [{}, {left: true}, {right: true}, {up: true, left: true}]) {
    const game = createGame({random: () => 0});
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
  const game = createGame({sound: name => sounds.push(name)});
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
  const game = createGame();
  fly(game, 60);
  fly(game, 1, {right: true});
  fly(game, 150);
  assert.equal(game.streak, 3);
  fly(game, 1, {left: true});
  fly(game, 70);
  assert.equal(game.streak, 4);
});

test("turbo burns energy, rings refuel it and braking overrides acceleration", () => {
  const game = createGame();
  const missed = createGame();
  const slow = createGame();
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
  for (const seed of [0, .5, .99]) {
    for (const input of [{left: true}, {}, {right: true}]) {
      const crashes = [];
      let frame = 0;
      const game = createGame({
        random: () => seed,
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

test("a quarter-second steering tap can follow every ring at maximum difficulty", () => {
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
