import test from 'node:test';
import assert from 'node:assert/strict';
import {balanceAlgebraView, balanceLesson, balanceModelVoice, balanceVoiceLines} from '../five-balance.js';
import {balanceOrientation, balanceFirstVoiceLines} from '../five-balance-orientation.js';
import {makeFiveProblem, readFive} from '../five-model.js';
import {fiveAlgebra} from '../five-algebra.js';
import {drawFive} from '../five-art.js';

const counts = r => [r.lb, r.lu, r.rb, r.ru];
const massSum = items => items.reduce((a,b)=>a+b,0);
const example = makeFiveProblem('balance',0,2792764217);

test('the photographed example actually transforms 3x + 4 = 31 into 3x = 27, three nines, then the original substitution', () => {
  const frames = balanceLesson(example);
  assert.deepEqual(frames.map(f=>f.id), ['start','remove-units','groups','one-group','verify']);
  assert.deepEqual(frames.map(f=>counts(f.view.result)), [[3,4,0,31],[3,0,0,27],[3,0,0,27],[1,0,0,9],[3,4,0,31]]);
  assert.deepEqual(frames[0].view.result.knownRight,[4,27]);
  assert.deepEqual(frames[1].view.result.knownRight,[27]);
  assert.deepEqual(frames[2].view.result.knownRight,[9,9,9]);
  assert.deepEqual(frames.map(f=>f.equation), ['3x + 4 = 31','3x = 27','3x ÷ 3 = 27 ÷ 3','x = 9','3 × 9 + 4 = 31']);
  assert.equal(frames[0].view.result.substituted,false);
  assert.equal(frames.at(-1).view.result.substituted,true);
  const guided = readFive(example,example.solution);
  assert.match(guided.explanation,/31 בשמאל ו־31 בימין/);
});

test('both pans, all items and group boundaries agree for every walkthrough stage in 1,200 generated tasks', () => {
  const voices = new Set([...balanceVoiceLines,...balanceFirstVoiceLines].map(line=>line.id));
  const gaps = new Set();
  for(let level=0;level<3;level++)for(let seed=0;seed<400;seed++) {
    const p=makeFiveProblem('balance',level,seed), g=p.g;
    const stages=balanceLesson(p), byId=Object.fromEntries(stages.map(s=>[s.id,s]));
    const n=g.leftBoxes-g.rightBoxes, remaining=g.rightUnits-g.leftUnits;
    gaps.add(n);
    for(const [i,frame] of stages.entries()) {
      const r=frame.view.result;
      assert.equal(r.stage,frame.id);
      assert.ok(voices.has(frame.voiceId));
      assert.ok(frame.title && frame.instruction && frame.view.reading && frame.view.description);
      assert.equal(Boolean(frame.action),i!==stages.length-1);
      assert.equal(r.l,r.lb*g.mass+r.lu);
      assert.equal(r.r,r.rb*g.mass+r.ru);
      assert.equal(r.l,r.r);
      assert.equal(massSum(r.knownLeft),r.lu);
      assert.equal(massSum(r.knownRight),r.ru);
    }
    assert.deepEqual(counts(byId.start.view.result),[g.leftBoxes,g.leftUnits,g.rightBoxes,g.rightUnits]);
    assert.equal(Boolean(byId['remove-boxes']),g.rightBoxes>0);
    if(g.rightBoxes) assert.deepEqual(counts(byId['remove-boxes'].view.result),[n,g.leftUnits,0,g.rightUnits]);
    assert.deepEqual(counts(byId['remove-units'].view.result),[n,0,0,remaining]);
    assert.equal(Boolean(byId.groups),n>1);
    if(n>1) {
      assert.equal(byId.groups.view.result.groups,n);
      assert.deepEqual(byId.groups.view.result.knownRight,Array(n).fill(g.mass));
      assert.deepEqual(counts(byId['one-group'].view.result),[1,0,0,g.mass]);
    }
    assert.deepEqual(counts(byId.verify.view.result),counts(byId.start.view.result));
    assert.equal(byId.verify.view.result.showTotals,true);
    assert.equal(fiveAlgebra(p).verify,byId.verify.equation);
    const value = balanceAlgebraView(p,'value').result;
    assert.deepEqual(counts(value),[n,0,0,remaining]);
    assert.deepEqual(value.knownRight,[remaining]);
    assert.equal(value.substituted,false);
    assert.equal(value.groups,0);
  }
  assert.deepEqual([...gaps].sort(),[1,2,3]);
});

test('live balance responds to a hypothesis or symmetric removals and never opens a parcel', () => {
  for(let level=0;level<3;level++)for(let seed=0;seed<80;seed++) {
    const p=makeFiveProblem('balance',level,seed), g=p.g;
    if(level<2) for(let mass=1;mass<=12;mass++) {
      const r=readFive(p,{mass}).result;
      assert.equal(Math.sign(r.l-r.r),Math.sign(mass-g.mass));
      assert.equal(r.substituted,false);
      assert.equal(r.showTotals,true);
    } else for(let boxes=0;boxes<=g.rightBoxes;boxes++)for(let units=0;units<=g.leftUnits;units++) {
      const view=readFive(p,{boxes,units}), r=view.result;
      assert.equal(r.l,r.r);
      assert.deepEqual(counts(r),[g.leftBoxes-boxes,g.leftUnits-units,g.rightBoxes-boxes,g.rightUnits-units]);
      assert.equal(view.correct,boxes===g.rightBoxes && units===g.leftUnits);
      assert.equal(r.showTotals,false);
    }
    assert.ok(balanceVoiceLines.some(c=>c.id===balanceModelVoice(p)));
  }
});

function testCanvas(width,height) {
  const texts=[],strokes=[];
  const ctx=new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),
    measureText(s){return {width:String(s).length*parseFloat(this.font.split(' ')[1])*.55};},
    fillText(s,x,y){texts.push({s,x,y,font:this.font});},
    stroke(){strokes.push(this.strokeStyle);}
  },{get:(object,key)=>key in object?object[key]:(()=>{})});
  return {texts,strokes,canvas:{clientWidth:width,clientHeight:height,dataset:{},getContext:()=>ctx,setAttribute(){}}};
}
test('painted labels and accessible counts follow every physical transition at phone and desktop sizes', () => {
  const old=globalThis.devicePixelRatio;
  globalThis.devicePixelRatio=2;
  try{
    for(const [width,height] of [[206,78],[291,116],[540,300],[1060,410]])for(const frame of balanceLesson(example)) {
      const {texts,canvas}=testCanvas(width,height),r=frame.view.result;
      drawFive(canvas,example,frame.view);
      const seen=texts.map(t=>t.s);
      assert.ok(seen.includes('כף שמאל') && seen.includes('כף ימין') && seen.includes('='));
      assert.equal(seen.filter(s=>s==='x').length,r.substituted?0:r.lb+r.rb);
      assert.deepEqual(seen.filter(s=>/^\d+$/.test(s)).map(Number).sort((a,b)=>a-b),
        [...r.knownLeft,...r.knownRight,...(r.substituted?Array(r.lb+r.rb).fill(r.m):[])].sort((a,b)=>a-b));
      assert.equal(canvas.dataset.balanceStage,frame.id);
      assert.ok(texts.every(t=>t.x>=0 && t.x<=width && t.y>=0 && t.y<=height));
    }
  }finally{if(old===undefined)delete globalThis.devicePixelRatio;else globalThis.devicePixelRatio=old;}
});

test('the four concrete discoveries enact the predicted changes and show known units before introducing algebra',()=>{
  const cues=new Map(balanceFirstVoiceLines.map(({id,text})=>[id,text]));
  const cases=[
    {level:0,before:[2,0,0,8],after:[2,0,0,10],right:[8,2],tilt:-1},
    {level:1,before:[3,0,1,6],after:[2,0,0,6],right:[6],tilt:0},
    {level:2,before:[3,2,1,10],after:[3,0,1,12],right:[10,2],tilt:-1},
    {level:0,variant:'free',before:[2,0,1,3],after:[2,0,1,3],right:[3],tilt:1},
  ];
  const old=globalThis.devicePixelRatio;
  globalThis.devicePixelRatio=1;
  try{
    for(const item of cases){
      const intro=balanceOrientation(item.level,item.variant);
      const {before,after}=intro;
      assert.deepEqual(counts(before.result),item.before);
      assert.deepEqual(counts(after.result),item.after);
      assert.deepEqual(after.result.knownRight,item.right);
      assert.equal(Math.sign(before.result.l-before.result.r),0);
      assert.equal(Math.sign(after.result.l-after.result.r),item.tilt);
      assert.deepEqual(intro.legend.map(({mark})=>mark),['box','weight','beam']);
      for(const {mark,view,voiceId} of intro.legend){
        assert.ok(cues.has(voiceId));
        assert.deepEqual(counts(view.result),counts(before.result));
        assert.equal(view.result.highlight,mark);
        const {strokes,canvas}=testCanvas(292,120);
        drawFive(canvas,intro.problem,view);
        const n=mark==='box'?view.result.lb+view.result.rb:mark==='weight'?view.result.knownLeft.length+view.result.knownRight.length:1;
        assert.equal(strokes.filter(s=>s==='#f2edac').length,4*n,'four visible brackets per real '+mark);
        assert.equal(canvas.dataset.balanceHighlight,mark);
        assert.ok(view.description.includes(view.reading));
      }
      assert.match(intro.question,/\?/);assert.ok(intro.goal.length>30);
      assert.equal(intro.choices.length,2);assert.equal(intro.feedback.length,2);
      assert.ok([0,1].includes(intro.correct));
      for(const voiceId of [intro.voice.mission,intro.voice.legend,intro.voice.try,...intro.voice.feedback]){
        assert.ok(cues.get(voiceId));
      }
      if(item.variant==='free'){
        assert.equal(after.result.addedDisk,true);
        assert.equal(after.result.l-before.result.l,after.result.lb);
        assert.equal(after.result.r-before.result.r,after.result.rb);
        assert.match(after.description,/דיסקית/);
      }
      for(const view of [before,after])for(const [w,h] of [[200,74],[320,148],[1200,448]]){
        const {texts,canvas}=testCanvas(w,h);
        drawFive(canvas,intro.problem,view);
        assert.equal(view.equation,undefined);
        assert.doesNotMatch(view.description+' '+view.reading,/[x=<>]/);
        assert.ok(texts.every(({s})=>!/[x=<>]/.test(s)));
        assert.equal(texts.filter(({s})=>s==='?').length,view.result.lb+view.result.rb);
        assert.deepEqual(texts.filter(({s})=>/^\d+$/.test(s)).map(({s})=>Number(s)).sort((a,b)=>a-b),
          [...view.result.knownLeft,...view.result.knownRight].sort((a,b)=>a-b));
      }
    }
    assert.equal(cues.size,cases.length*7+1);
    assert.equal(balanceLesson(example)[0].voiceId,'five-first-balance-to-x');
    assert.match(cues.get('five-first-balance-to-x'),/במקום סימן השאלה/);
  }finally{if(old===undefined)delete globalThis.devicePixelRatio;else globalThis.devicePixelRatio=old;}
});
