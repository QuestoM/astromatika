import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame, jellyContact} from '../arcade-reef.js';

// Replay held arrows against the default 980 × 500 reef at 60 Hz.
// Use a constant random source to exercise placement on crowded levels.
function replay(reduced=false,difficulty='normal') {
  const sounds = [];
  const game = createGame({reduced, difficulty, random:()=>.5, sound:name=>sounds.push(name)});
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

test('the illustrated dome, moving arm tips and shield have separate boundaries', () => {
  assert.equal(jellyContact(0,0,0),'bell');
  // The head faces towards the pink dome, then away at the same position.
  assert.equal(jellyContact(62,0,0,{face:-1}),'bell');
  assert.equal(jellyContact(62,0,0,{face:1}),null);
  // An extended tentacle brushes the head, then contracts clear of it.
  assert.equal(jellyContact(-22,68,0),'arm');
  assert.equal(jellyContact(-22,68,Math.PI),null);
  // The ring catches the arm before it can reach the shell.
  assert.equal(jellyContact(0,85,0),null);
  assert.equal(jellyContact(0,85,0,{},true),'arm');
  assert.equal(jellyContact(0,105,0,{},true),null);
});

test('the first touch explains the lost heart and gives a protected escape window', () => {
  for (const difficulty of ['easy','normal','hard']) {
    const {game,hold,sounds} = replay(false,difficulty);
    assert.equal(game.damageReason,'');
    for (let i=0;i<480 && game.lives===3;i++) hold(1,'down');
    assert.equal(game.lives,2);
    assert.match(game.damageReason,/זרוע של מדוזה/);
    const reason = game.damageReason;
    assert.match(game.note,/הטבעת הזהובה/);
    hold(75);
    assert.match(game.note,/הטבעת הזהובה/);
    assert.equal(game.lives,2);
    assert.equal(game.damageReason,reason);
    assert.deepEqual(sounds,['crash']);
  }
});

test('hard opens fast, telegraphs its first dash and rewards sidestepping it', () => {
  const {game,hold} = replay(false,'hard');
  hold(78);
  assert.match(game.note,/הקו הוורוד/);
  hold(90,'left');
  assert.equal(game.lives,3);
  assert.equal(game.damageReason,'');
  assert.equal(game.score,0);
});

test('the star route is playable at each pace and reduced motion keeps the same outcomes', () => {
  const openings = [];
  for (const difficulty of ['easy','normal','hard']) {
    const results = [true,false].map(reduced=>{
      const {game,sounds} = replay(reduced,difficulty);
      const speed = ()=>Number(game.speedLabel.slice(1));
      const initial = speed();
      if (!reduced) openings.push(initial);
      for (let i=0;i<240;i++) game.update(1/60,game.demoInput());
      assert.equal(sounds[0],'boost');
      assert.ok(sounds.includes('bounce'));
      assert.equal(game.lives,3);
      assert.equal(game.damageReason,'');
      assert.ok(game.level>=2);
      assert.ok(speed()>initial);
      return [game.level,game.score,game.meter,sounds];
    });
    assert.deepEqual(results[0],results[1]);
  }
  const [easy,normal,hard] = openings;
  assert.ok(easy<1 && normal>1 && hard>=normal*2);
});

test('star protection counts down, then expires and allows hits again', () => {
  const {game,hold} = replay();
  hold(28,'up');
  hold(300);
  assert.match(game.note,/המגן עומד להיעלם/);
  hold(60);
  assert.match(game.note,/כוכב ים חדש/);
  assert.equal(game.lives,3);
  hold(420,'right');
  assert.ok(game.lives<3);
  assert.match(game.damageReason,/בלי מגן/);
});

test('a star picked up during recovery repels immediately without costing another heart', () => {
  const {game,hold,sounds} = replay();
  for (let i=0;i<300 && game.lives===3;i++) hold(1);
  assert.equal(game.lives,2);
  const reason = game.damageReason;
  hold(36,'up');
  assert.match(game.note,/מגן/);
  hold(50,'down');
  assert.deepEqual(sounds.slice(0,3),['crash','boost','bounce']);
  assert.equal(game.lives,2);
  assert.equal(game.damageReason,reason);
});

test('the turtle swims straight to a finger, slows down there and stays', () => {
  const {game,hold} = replay(false,'easy');
  const swim = (frames,x,y) => {for (let i=0; i<frames; i++) game.update(1/60,game.follow(x,y));};
  const start = game.follow(.5,.5).heading;
  assert.ok(start.x>.9 && Math.abs(start.y)<.2);
  swim(100,.6,.5);
  assert.equal(game.streak,3,'the pearls on the way are collected');
  const near = game.follow(.6,.5);
  assert.deepEqual(near.heading,{x:0,y:0});
  assert.deepEqual([near.left,near.right,near.up,near.down],[false,false,false,false]);
  const up = game.follow(.6,.1);
  assert.deepEqual([up.up,up.down,up.left,up.right],[true,false,false,false]);
  // The arrows still work after the finger is lifted.
  hold(20,'left');
  assert.ok(game.follow(.6,.5).heading.x>.3);
});

test('a touch leads to advice about that very jelly', () => {
  const touch = (difficulty,direction,lives=2) => {
    const {game,hold} = replay(false,difficulty);
    assert.equal(game.lesson,'');
    while (game.lives>lives) hold(1,direction);
    return game.lesson;
  };
  // Waiting without a shield while a star is out: Roni's recorded advice fits.
  assert.equal(touch('easy'),'');
  assert.match(touch('easy','down'),/מתחת למדוזה/);
  assert.match(touch('easy','up'),/תמיד שוחה אחרייך/);
  assert.match(touch('hard','up',1),/הקו הוורוד/);
});
