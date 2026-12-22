import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arrange,between,planBoard} from '../mind-board.js';
import {spatial} from '../mind-spatial.js';
import {rules} from '../mind-rules.js';

// What is left for the drawing and the answers under the question.
const rooms = {
  phone:{width:352,height:455,upright:true},
  smallPhone:{width:288,height:225,upright:true},
  sideways:{width:500,height:215,upright:false},
  laptop:{width:760,height:385,upright:false},
  desktop:{width:850,height:600,upright:false},
};
const games = [...spatial,...rules];
function each(check) {
  for (const game of games) for (let level=1;level<=12;level++) for (let seed=0;seed<6;seed++)
    check(game.make(level,seed),game.id+'/'+level+'/'+seed);
}

test('every puzzle and its answers fit in the room they get',()=>{
  for (const [name,room] of Object.entries(rooms)) each((puzzle,where)=>{
    const {parts,solutionParts=parts,steps} = puzzle, apart = between(steps,room.width);
    const plan = planBoard({...puzzle,question:parts,...room});
    // Beside the answers the drawing has a narrower column of its own.
    const split = plan.form==='split';
    const width = room.width-(split ? plan.side+14 : 0), height = room.height-(split ? 0 : plan.answers);
    // The solution takes the place of the question, so nothing else moves.
    for (const view of [plan,arrange(solutionParts,width,plan.tall,apart,room.upright)]) {
      const shown = view===plan ? parts : solutionParts;
      const wide = view.stacked ? Math.max(...shown.map(p=>p[2]))*view.scale :
        shown.reduce((sum,p)=>sum+p[2],0)*view.scale+apart*(shown.length-1);
      assert.ok(wide<=width+.5,name+' '+where);
      assert.ok(view.tall<=height+.5,name+' '+where);
      assert.ok(view.scale>.4,name+' '+where+' '+view.scale);
    }
    assert.ok(plan.answers<=room.height+.5,name+' '+where);
    assert.ok(plan.option>.5,name+' '+where+' '+plan.option);
  });
});

test('a phone shows every drawing larger than a letterboxed board would',()=>{
  // The whole board is 500 units wide and its answers 140. On a phone the
  // board used to be as wide as the screen, with a third of it per answer.
  const {width} = rooms.phone;
  const gains = {};
  each((puzzle,where)=>{
    const plan = planBoard({...puzzle,question:puzzle.parts,...rooms.phone});
    assert.ok(plan.scale>=width/500-.01,where+' '+plan.scale);
    assert.ok(plan.option>=.8,where+' '+plan.option);
    const id = where.split('/')[0];
    gains[id] = Math.min(gains[id] ?? 9,plan.scale/(width/500));
  });
  for (const id of ['fold','tower','turn','nets']) assert.ok(gains[id]>1.1,id+' '+gains[id]);
});

test('a storyboard is stacked on an upright screen and reads across on a wide one',()=>{
  const {parts,frame,steps} = spatial[0].make(12,2);
  assert.equal(parts.length,3);
  assert.equal(steps,true);
  assert.equal(planBoard({question:parts,frame,steps,...rooms.phone}).stacked,true);
  assert.equal(planBoard({question:parts,frame,steps,...rooms.desktop}).stacked,false);
});

test('answers leave their usual line only on an upright screen and only when both grow',()=>{
  const codes = rules.find(g=>g.id==='safe').make(12,2);
  assert.equal(planBoard({...codes,question:codes.parts,...rooms.phone}).form,'rows');
  assert.equal(planBoard({...codes,question:codes.parts,...rooms.smallPhone}).form,'pairs');
  const story = spatial[0].make(12,2);
  assert.equal(planBoard({...story,question:story.parts,...rooms.phone}).form,'split');
  each(puzzle=>{
    for (const room of [rooms.sideways,rooms.laptop,rooms.desktop])
      assert.equal(planBoard({...puzzle,question:puzzle.parts,...room}).form,'line');
    if (!puzzle.strips && !puzzle.steps) assert.equal(planBoard({...puzzle,question:puzzle.parts,...rooms.phone}).form,'line');
  });
});

test('the parts stay inside the drawing they come from',()=>{
  each(({parts,solutionParts=parts,frame,art,options},where)=>{
    assert.match(art,/viewBox="0 0 500 220"/);
    for (const [x,y,w,h] of [...parts,...solutionParts]) {
      assert.ok(w>20 && h>20 && x>-6 && y>-6 && x+w<506 && y+h<226,where+' '+[x,y,w,h]);
    }
    const [x,y,w,h] = frame;
    assert.ok(w>20 && h>20 && x>-6 && y>-6 && x+w<146 && y+h<86,where+' '+frame);
    assert.equal(options.length,3);
  });
});

test('a small example keeps one low line for its two answers',()=>{
  const question = [[0,0,460,190]];
  for (const room of Object.values(rooms)) {
    const plan = planBoard({question,...room});
    assert.equal(plan.form,'line');
    assert.ok(plan.answers>=52 && plan.answers<=78);
    assert.ok(plan.answers+plan.tall<=room.height);
  }
});
