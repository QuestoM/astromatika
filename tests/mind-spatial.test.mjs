import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spatial} from '../mind-spatial.js';
import {foldModel,towerModel,turnModel,cogsModel,netsModel} from '../mind-spatial-models.js';

const seq = n=>Array.from({length:n},(_,i)=>i);

function sample(model,check) {
  for (let level=1;level<=12;level++) {
    for(const seed of [...seq(128),65537,0xffffffff]) {
      const m=model(level,seed);
      assert.equal(new Set(m.choices.map(v=>JSON.stringify(v))).size,3);
      check(m,level);
    }
  }
}

test('each spatial station supplies distinct, described questions, worked diagrams and answers',()=>{
  for(const {make,id,hook,intro,title} of spatial) {
    assert.ok(title.length<=20 && hook.length<=55 && intro.length<=100);
    for(let level=1;level<=12;level++) {
      const seen=new Set();
      for(const seed of seq(16)) {
        const q=make(level,seed);
        assert.deepEqual(q,make(level,seed));
        assert.ok(q.ask.length<=58 && q.hint.length<=105 && q.why.length<=105);
        for(const field of ['ask','hint','why','alt','solutionAlt']) assert.ok(q[field].trim());
        assert.ok(q.art!==q.solutionArt);
        assert.equal(q.answer,0); // The shared room shuffles after generation.
        assert.equal(q.options.length,3);
        assert.equal(new Set(q.options.map(o=>o.art)).size,3);
        assert.equal(new Set(q.options.map(o=>o.label)).size,3);
        assert.equal(q.options[0].retry,undefined);
        assert.notEqual(q.options[1].retry,q.options[2].retry);
        for(const {retry} of q.options.slice(1)) assert.ok(retry.trim() && retry.length<=90);
        for(const svg of [q.art,q.solutionArt]) assert.match(svg,/^<svg.+viewBox="0 0 500 220".+<\/svg>$/);
        for(const {art,label} of q.options) {
          assert.match(art,/^<svg.+viewBox="0 0 140 80".+<\/svg>$/);
          assert.ok(label.trim());
        }
        assert.doesNotMatch(JSON.stringify(q),/undefined|NaN|Infinity|<script| on\w+=| id=/i);
        seen.add(q.art);
      }
      assert.equal(seen.size,16,`${id} ${level}`);
    }
  }
});

test('paper holes match a forward simulation of every folded layer',()=>{
  sample(foldModel,({w,h,steps,held,punches,choices,trace})=>{
    // Fold each half of an array of cell IDs onto the other half, merging
    // stacks. This is independent of the generator’s reverse reflections.
    const foldList=(row,keepFirst)=>{
      const a=row.slice(0,row.length/2), b=row.slice(row.length/2).reverse();
      const merged=a.map((piece,i)=>piece.concat(b[i]));
      return keepFirst ? merged : merged.reverse();
    };
    const transpose=grid=>grid[0].map((_,i)=>grid.map(row=>row[i]));
    let sheet=seq(h).map(y=>seq(w).map(x=>[y*w+x]));
    for(const {dir} of steps) {
      if(dir==='U'||dir==='D') sheet=transpose(transpose(sheet).map(row=>foldList(row,dir==='U')));
      else sheet=sheet.map(row=>foldList(row,dir==='L'));
    }
    assert.equal(sheet.length,held.height);
    assert.equal(sheet[0].length,held.width);
    const opened=punches.flatMap(i=>sheet[Math.floor(i/w)-held.y][i%w-held.x]);
    assert.deepEqual(choices[0],opened.sort((a,b)=>a-b));
    assert.deepEqual(trace.map(row=>row.length),seq(steps.length+1).map(i=>punches.length*2**i));
    for(const points of choices) {
      assert.ok(points.every(i=>Number.isInteger(i)&&i>=0&&i<w*h));
      assert.equal(new Set(points).size,points.length);
    }
  });
});

test('a camera at any of four edges sees the skyline of the whole grid',()=>{
  const sides=new Set();
  sample(towerModel,({w,h,blocks,limit,side,choices})=>{
    sides.add(side);
    assert.ok(blocks.length===w*h&&Array.from(blocks).every(n=>n>=1&&n<=limit));
    let grid=seq(h).map(i=>blocks.slice(i*w,(i+1)*w));
    const count=['bottom','left','top','right'].indexOf(side);
    for(let i=0;i<count;i++) grid=grid[0].map((_,j)=>grid.map(row=>row.at(-1-j)));
    const skyline=grid[0].map((_,j)=>Math.max(...grid.map(row=>row[j])));
    assert.ok(new Set(skyline).size>1);
    assert.deepEqual(choices[0],skyline);
    for(const answer of choices) assert.equal(answer.length,skyline.length);
  });
  assert.equal(sides.size,4);
});

test('quarter-turns preserve the circular order and exclude the reflected stamp',()=>{
  sample(turnModel,({input,arrows,choices,offset})=>{
    const marks=[...input];
    assert.equal(new Set(marks).size,4);
    for(const direction of arrows) {
      if(direction===1) marks.unshift(marks.pop());
      else marks.push(marks.shift());
    }
    assert.deepEqual(choices[0],marks);
    assert.equal(marks[offset],input[0]);
    assert.ok(!input.concat(input).join('|').includes(choices[2].join('|')));
  });
});

test('turns and direction agree with transmission across every adjacent pair',()=>{
  sample(cogsModel,({sizes,start,clockwise,choices})=>{
    let turns=clockwise ? start : -start;
    for(let i=1;i<sizes.length;i++) turns=-turns*sizes[i-1]/sizes[i];
    assert.ok(Number.isInteger(turns) && turns!==0);
    assert.deepEqual(choices[0],{turns:Math.abs(turns),cw:turns>0});
  });
});

test('the worked gear diagram turns each rim by the specified angular travel',()=>{
  const game=spatial.find(g=>g.id==='cogs');
  for(const level of seq(12).map(i=>i+1)) for(const seed of seq(24)) {
    const {sizes,start,clockwise}=cogsModel(level,seed);
    const {art,solutionArt}=game.make(level,seed);
    assert.doesNotMatch(art,/ms-gear/);
    const rotations=[...solutionArt.matchAll(/--ms-a:(-?\d+)deg;--ms-duration:(\d+)ms/g)];
    assert.equal(rotations.length,sizes.length);
    const travel=start*sizes[0]*(clockwise?1:-1);
    for(const [i,[,from,time]] of rotations.entries()) {
      assert.equal(-Number(from)*sizes[i]/360,travel*(-1)**i);
      assert.equal(time,rotations[0][2]);
      assert.ok(Number(time)<=4600);
    }
  }
});

test('in each of 32 net orientations exactly one face closes the cube opposite the star',()=>{
  const layouts=new Set(),distances=new Set();
  sample(netsModel,({cells,faces,top,path,choices})=>{
    assert.equal(faces[top],'כוכב');
    assert.equal(new Set(faces).size,6);
    const matches=[];
    // From the lid, cross one wall, optionally move along its strip of
    // neighbours, then cross the opposite edge of a wall to reach the base.
    const walk=(trail,directions)=>{
      const [x,y]=cells[trail.at(-1)];
      for (const [i,[xx,yy]] of cells.entries()) {
        if(Math.abs(xx-x)+Math.abs(yy-y)!==1 || trail.includes(i)) continue;
        const step=xx-x+2*(yy-y);
        const middle=directions.slice(1);
        if(step===directions[0] && middle.every(d=>d===middle[0]&&Math.abs(d)!==Math.abs(step)))
          matches.push([...trail.slice(1),i]);
        walk([...trail,i],[...directions,step]);
      }
    };
    walk([top],[]);
    assert.deepEqual(matches,[path]);
    assert.equal(choices[0],faces[path.at(-1)]);
    layouts.add(cells.join());
    distances.add(path.length);
  });
  assert.equal(layouts.size,32);
  assert.deepEqual([...distances].sort(),[2,3,4,5]);
});

test('feedback about a stamp says only what the drawing shows',()=>{
  const {make}=spatial.find(g=>g.id==='turn');
  const places=['למעלה','מימין','למטה','משמאל'];
  for(let level=1;level<=12;level++) for(const seed of seq(48)) {
    const {input,arrows,choices,offset}=turnModel(level,seed);
    const {options,why}=make(level,seed);
    const [first,second]=input, [right,late,mirror]=choices;
    const [,wrongPlace,mirrored]=options.map(o=>o.retry);
    // The mirrored stamp sometimes keeps the first symbol in its place.
    const kept=mirror.indexOf(first)===right.indexOf(first);
    assert.equal(mirrored.includes('ה'+first+' במקום הנכון'),kept,level+'/'+seed);
    assert.ok(mirrored.includes('חפשי את ה'+second+' מיד אחרי ה'+first+' בכיוון השעון'));
    assert.equal(right[(right.indexOf(first)+1)%4],second);
    assert.notEqual(mirror[(mirror.indexOf(first)+1)%4],second);
    assert.ok(wrongPlace.includes('שבה ה'+first+' '+places[late.indexOf(first)]));
    // Four turns the same way complete a circle. Only a true sum of zero cancels.
    const net=arrows.reduce((sum,d)=>sum+d,0);
    assert.equal(why.startsWith('החצים מבטלים'),net===0,level+'/'+seed);
    assert.equal(why.startsWith('מתקבל סיבוב שלם'),net!==0&&offset===0,level+'/'+seed);
    assert.equal(((net%4)+4)%4,offset);
  }
});
