import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyLines, names, sectionsOfBody, tourPairs } from '../body-prompts.js';
import { tours } from '../body-tours.js';
import { motion } from '../body-motion.js';
import { senses } from '../body-senses.js';
import { care } from '../body-care.js';
import { daily } from '../body-daily.js';

test('the organ picker and the subject directory each cover every tour exactly once in spoken order',()=>{
  const expected=tours.map(t=>t.id).sort();
  const pairs=Object.keys(names).flatMap(tourPairs);
  for(const [groups,limit] of [
    [pairs,2],
    [sectionsOfBody.map(({cue,rows})=>({id:cue,choices:rows})),6],
  ]){
    assert.deepEqual(groups.flatMap(({choices})=>choices.map(t=>t.id)).sort(),expected);
    for(const {id,choices} of groups){
      assert.ok(choices.length>0 && choices.length<=limit,id);
      let spoken=bodyLines[id];
      for(const t of choices){
        const line=limit===2?t.question:t.title;
        const pos=spoken.indexOf(line);
        assert.notEqual(pos,-1,id+' '+t.id);
        spoken=spoken.slice(pos+line.length);
      }
    }
  }
});

test('each lesson has a labelled, changing illustration at each stop and a distinct answer',()=>{
  const scenes={...motion,...senses,...care,...daily};
  for(const t of tours){
    const render=scenes[t.id];
    assert.equal(typeof render,'function',t.id);
    assert.equal(t.steps.length,3);
    assert.equal(new Set(t.quiz.choices).size,3);
    assert.ok(t.quiz.choices[t.quiz.answer]);
    const frames=[0,.5,1].map((time,i)=>render(time,i));
    for(const frame of frames){
      assert.match(frame,/<svg[^>]+aria-label="[^"]+"/,t.id);
      assert.doesNotMatch(frame,/NaN|Infinity|undefined/,t.id);
    }
    assert.equal(new Set(frames).size,3,t.id);
  }
});

const words=svg=>/<desc>(.*?)<\/desc>/.exec(svg)[1];

test('the ear drawing bends the hairs towards the fluid that stays behind',()=>{
  // Each hair is drawn from its root to its tip, on the lower wall of the canal.
  const look=t=>{
    const svg=senses.balance(t,1);
    const hairs=[...svg.matchAll(/d="M([-\d.]+) [-\d.]+Q[-\d.]+ [-\d.]+ ([-\d.]+) [-\d.]+"[^>]*stroke-width="2.6"/g)];
    assert.equal(hairs.length,20);
    return {turn:Number(/rotate\(([-\d.]+) 143 163\)/.exec(svg)[1]),lean:hairs.map(([,root,tip])=>tip-root)};
  };
  const still=look(0);
  assert.equal(still.turn,0);
  assert.ok(still.lean.every(x=>x===0));
  let before=still;
  for(const t of [.4,.7,1]){
    const now=look(t);
    // Clockwise on the page carries the lower wall to the left.
    assert.ok(now.turn>before.turn);
    now.lean.forEach((x,i)=>assert.ok(x>before.lean[i],`${t}`));
    before=now;
  }
});

test('the hiccup is told in the order it is drawn',()=>{
  const told=[0,.45,1].map(t=>words(motion.hiccup(t,1)));
  assert.match(told[0],/הסרעפת.*רפויה.*פתוח/);
  assert.match(told[1],/הסרעפת התכווצה.*פתוח/);
  assert.match(told[2],/נסגרו/);
});
