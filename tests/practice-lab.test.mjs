import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { skills, practiceCues } from '../practice-content.js';
import { practiceLab } from '../practice-lab.js';
import { changeAnswer, mistake } from '../practice-room.js';
import { smallExample } from '../practice-steps.js';
import { pendingRecordings } from '../scripts/pending-recordings.mjs';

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
      } else if(['s-net','s-cube'].includes(item.skill)){
        assert.deepEqual(answers,[90]);
        assert.ok(lab.at(90).equation.endsWith('= '+q.answer));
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
  for(const key of ['n-part','s-rectangle','a-meet','d-mean','n-fill','a-collect','d-elapsed','s-cube','s-net']) assert.equal(models.get(key),72);
});

test('a Hebrew caption with a number or a question mark is drawn from right to left in every topic',()=>{
  const topics=new Set();
  for(const skill of skills) for(let context=0;context<6;context++) for(let variant=0;variant<12;variant++) {
    const q=skill.make(context,variant);
    for(const phase of [0,1,2]) for(const [tag,words] of q.art(phase).matchAll(/<text[^>]*>([^<]*)</g)) {
      if(!/[א-ת]/.test(words) || !/[\d?.:!]/.test(words)) continue;
      assert.match(tag,/direction="rtl"/,skill.id+' '+words);
      topics.add(skill.id[0]);
    }
  }
  assert.deepEqual([...topics].sort(),['d','n','s']);
});
// The narrowest phone draws the 320 units of a picture on 276 pixels.
test('every word and number in a drawing is at least 12px high on the smallest phone',()=>{
  let labels=0;
  const read=(art,where)=>{
    for(const [tag,words] of art.matchAll(/<text[^>]*>([^<]*)</g)){
      const size=Number(tag.match(/font-size="([\d.]+)"/)?.[1]);
      assert.ok(size*276/320>=12,`${where}: ${words} (${size})`);
      labels++;
    }
  };
  for(const skill of skills) for(let context=0;context<6;context++) for(let variant=0;variant<12;variant++){
    const q=skill.make(context,variant), lab=practiceLab({skill:skill.id,context,variant},q);
    for(const phase of [0,1,2]) read(q.art(phase),skill.id);
    for(const step of smallExample(skill.id,q.answer).steps) read(step.art,skill.id+' example');
    if(lab) for(let x=lab.min;x<=lab.max;x++) read(lab.at(x).art,skill.id+' lab');
  }
  assert.ok(labels>10000);
});

test('the answer beside a mistake reads as a Hebrew phrase in every topic',()=>{
  const seen=new Set();
  for(const skill of skills) for(let context=0;context<6;context++) for(let variant=0;variant<12;variant++){
    const q=skill.make(context,variant), html=mistake(q,q.trap?.value ?? q.answer+1);
    const text=html.replace(/<[^>]*>/g,''), number=String(q.answer).replace('-','−');
    assert.equal(html.match(/<bdi dir="ltr">/g).length,2,'Each number keeps its sign on the left');
    if(q.unit==='%') assert.ok(text.endsWith(`הפתרון הוא ${number}%`),text);
    else if(q.unit.startsWith('מספר ')) assert.ok(text.endsWith(`· ${q.unit} הוא ${number}`),text);
    else assert.ok(text.endsWith(`הפתרון הוא ${number}${q.unit?' '+q.unit:' '}`),text);
    seen.add(q.unit==='%'?'%':q.unit.startsWith('מספר ')?'name':'word');
  }
  assert.deepEqual([...seen].sort(),['%','name','word']);
});

test('the sentence at the largest rectangle names the unit that is on the screen',()=>{
  const skill=skills.find(item=>item.id==='s-rectangle');
  const heard=new Set();
  for(let context=0;context<6;context++) for(let variant=0;variant<12;variant++){
    const lab=practiceLab({skill:skill.id,context,variant},skill.make(context,variant));
    const text=practiceCues().find(cue=>cue.id==='practice-'+lab.cue).text;
    const metres=lab.at(lab.start).amount.endsWith('מ׳');
    assert.ok(text.includes(metres?' רק מטר אחד.':' רק סנטימטר אחד.'),`${context}/${variant}`);
    assert.ok(lab.legend.endsWith(metres?' מ׳':' ס״מ'),'The legend and the control use one unit');
    heard.add(lab.cue);
  }
  assert.deepEqual([...heard].sort(),['even-s-rectangle','even-s-rectangle-m']);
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
    // A line without a clip is allowed only while it waits for its recording.
    if(!row.src)assert.ok(Object.hasOwn(pendingRecordings,cue.id),cue.id);
    else assert.match(row.src,/\.mp3$/);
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
