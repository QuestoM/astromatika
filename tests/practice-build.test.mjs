import assert from 'node:assert/strict';
import test from 'node:test';
import { build, foldedBox, netLab } from '../practice-build.js';
import { skills, spokenMath } from '../practice-content.js';
import { lookFor } from '../practice-look.js';

test('every worked example has its own prompt for what to look for',()=>{
  assert.equal(Object.keys(lookFor).length,skills.length);
  assert.equal(new Set(Object.values(lookFor)).size,skills.length);
  for(const s of skills)assert.ok(lookFor[s.id]?.length>15,s.id);
  assert.match(spokenMath('10 < 12'),/קטן/);
  assert.match(spokenMath('√25'),/שורש/);
  assert.match(spokenMath('\u206608:30\u2069'),/30 דקות/);
  assert.match(spokenMath('3:2'),/ל־2/);
});

const compute={
  corners:([a,b],reverse)=>reverse?b-a:180-a-b,
  fan:([n],reverse)=>reverse?n+2:n-2,
  route:([n])=>360/n,
  lean:([base,h],reverse)=>reverse?h/base:h*base,
  trapeze:([a,b,h],reverse)=>reverse?2*h/(a+b):h*(a+b)/2,
  shadow:([h,shadow,n],reverse)=>reverse?n*shadow/h:n*h/shadow,
  diagonal:([b,h],reverse)=>reverse?Math.sqrt(h*h-b*b):Math.hypot(b,h),
  cube:([edge],mm)=>6*edge**2/(mm?100:1),
  net:([a,b,c],mm)=>2*(a*b+b*c+a*c)/(mm?100:1)
};
for(const skill of build) test(skill.id+' matches the printed measurements and units including transfer cases',()=>{
  const seen=new Set();
  for(let c=0;c<6;c++)for(let v=0;v<12;v++){
    const q=skill.make(c,v),values=q.question.match(/\d+/g).map(Number);
    const expected=compute[skill.id.slice(2)](values,v>=8);
    assert.equal(q.answer,expected,q.question);
    assert.notEqual(q.trap.value,q.answer,q.question);
    assert.ok(q.work&&q.hint&&q.trap.why);
    assert.ok(q.equation.endsWith(' = '+expected));
    assert.ok(q.art(0)!==q.art(2));
    if(q.lab){
      assert.equal(q.question.includes('מ״מ'),v>=8);
      const lab=netLab(q.lab);
      assert.ok(lab.at(90).equation.endsWith(' = '+expected));
    }
    seen.add(q.question);
  }
  assert.equal(seen.size,72);
});

test('the six faces share edges, remain in view and lie separately on the table when unfolded',()=>{
  for(const [w,d,h] of [[3,2,4],[14,5,6],[5,5,5]]) {
    const views=new Set();
    for(let i=0;i<=90;i++){
      const art=foldedBox(w,d,h,i/90);
      views.add(art);
      const faces=Array.from(art.matchAll(/<polygon points="([^"]+)"/g),m=>m[1].split(' '));
      assert.equal(faces.length,6);
      const vertices=new Set(faces.flat());
      if(i===0)assert.equal(vertices.size,8);
      if(i===90)assert.equal(vertices.size,14);
      const bounds=faces.map(face=>{
        const xs=[],ys=[];
        for(const vertex of face){
          const [x,y]=vertex.split(',').map(Number);
          assert.ok(x>0&&x<320&&y>0&&y<116);
          xs.push(x);ys.push(y);
        }
        return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
      });
      if(i===90)for(const [index,[x,X,y,Y]] of bounds.entries()){
        for(const [u,U,v,V] of bounds.slice(index+1))assert.ok(X<=u||U<=x||Y<=v||V<=y);
      }
    }
    assert.equal(views.size,91);
  }
});
