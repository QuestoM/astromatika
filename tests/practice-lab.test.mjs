import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { skills, practiceCues } from '../practice-content.js';
import { practiceLab } from '../practice-lab.js';
import { changeAnswer } from '../practice-room.js';

test('the optional workshop models use the solved data and always have a reachable goal', () => {
  const questions=new Set(), models=new Map();
  let drawings=0;
  for(const skill of skills) {
    for(let context=0;context<6;context++) for(let variant=0;variant<12;variant++) {
      const item={skill:skill.id,context,variant};
      const q=skill.make(context,variant);
      questions.add(q.question);
      for(const phase of [0,1,2]) {
        assert.doesNotMatch(q.art(phase),/NaN|undefined|Infinity/,q.question);
        drawings++;
      }
      const lab=practiceLab(item,q);
      if(!lab) continue;
      models.set(item.skill,1+(models.get(item.skill)||0));
      if(item.skill==='a-meet'){
        assert.equal(lab.at(1).amount,['שנייה אחת','סיבוב אחד','דקה אחת','שבוע אחד','דקה אחת','סבב אחד'][context]);
        assert.equal(lab.at(2).amount,'2 '+q.unit);
      }
      const original=JSON.stringify(q);
      assert.ok(lab.min<=lab.start && lab.start<=lab.max);
      assert.notEqual(lab.min,lab.max);
      const answers=[], areas=[];
      for(let n=lab.min;n<=lab.max;n++) {
        const state=lab.at(n);
        assert.ok(state.art && state.note && state.amount && state.equation);
        assert.doesNotMatch(JSON.stringify(state),/NaN|undefined|Infinity/);
        if(state.ok) answers.push(n);
        if(item.skill==='s-rectangle'){
          const longUnit=context>=1 && context<=3;
          assert.ok(state.amount.endsWith(longUnit?'מ׳':'ס״מ'));
          assert.ok(state.note.includes(longUnit?'מ״ר':'סמ״ר'));
          areas.push(n*(lab.max+1-n));
        }
      }
      assert.ok(answers.length>0 && answers.length<=2,q.question);
      if(item.skill==='s-rectangle'){
        assert.deepEqual(answers,areas.flatMap((a,i)=>a===Math.max(...areas)?[i+1]:[]));
      } else if(item.skill==='n-part') {
        assert.deepEqual(answers,[q.lab.a]);
        assert.equal(lab.max,q.lab.b);
      } else {
        // Some original puzzles ask for a missing data point. The new task
        // always asks for the average of the entire (now completed) sample.
        const result=item.skill==='d-mean'? q.lab.values.reduce((a,b)=>a+b)/q.lab.values.length : q.answer;
        assert.deepEqual(answers,[result],q.question);
        assert.match(lab.at(result).equation,/ = /);
      }
      assert.equal(JSON.stringify(q),original);
    }
  }
  assert.equal(questions.size,skills.length*72);
  assert.equal(drawings,questions.size*3);
  for(const key of ['n-part','s-rectangle','a-meet','d-mean']) assert.equal(models.get(key),72);
});

test('the workshop keypad supports fractional and signed values while rejecting invalid keys',()=>{
  const type=s=>[...s].reduce(changeAnswer,'');
  assert.equal(type('−.075'),'-0.07');
  assert.equal(type('007.1.0'),'7.10');
  assert.equal(type('123456'),'12345');
  assert.equal(type('e$8−−'),'8');
  assert.equal(changeAnswer('-0.8','erase'),'-0.');
  assert.equal(changeAnswer('','erase'),'');
  for(const skill of skills) for(let i=0;i<72;i++){
    const {answer}=skill.make(i%6,Math.floor(i/6));
    assert.equal(Number(type(String(answer).replace('-','−'))),answer,skill.id);
  }
});

const window={};
vm.runInNewContext(readFileSync(new URL('../voice-lines.js',import.meta.url),'utf8'),{window});
test('every recorded workshop cue matches the live demonstration, explanation or instruction',()=>{
  for(const cue of practiceCues()){
    const row=window.AstroVoiceLines[cue.id];
    assert.equal(row?.text,cue.text,cue.id);
    assert.equal(row.speaker,cue.speaker);
    assert.match(row.src,/\.mp3$/);
  }
});
test('spoken ordinal onsets match the number and sequence of options',()=>{
  const names=['ראשונה','שנייה','שלישית','רביעית','חמישית','שישית','שביעית','שמינית','תשיעית','עשירית'];
  let synced=0;
  for(const [id,row] of Object.entries(window.AstroVoiceLines)){
    if(!row.marks)continue;
    const choices=Array.from(row.text.matchAll(/אפשרות ([א-ת]+)\./gu),m=>m[1]).filter(n=>names.includes(n));
    assert.deepEqual(choices,names.slice(0,row.marks.length),id);
    assert.ok(row.marks.length>1 && row.marks.every((t,i)=> Number.isFinite(t) && t>=0 && (!i || t>row.marks[i-1])),id);
    synced++;
  }
  assert.ok(synced>0);
});
