import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { holds, sizedRules } from '../dialogue-older.js';

const files = ['dialogue','dialogue-express','dialogue-strip','vocabulary'];
const read = name => readFileSync(new URL('../'+name+'.css',import.meta.url),'utf8');
const plain = css => css.replace(/\/\*[^]*?\*\//g,'').replace(/@import[^;]*;/g,'');
const parts = Object.fromEntries(files.map(name => [name,sizedRules(read(name))]));

// Every width and height a window of the academy can have, and then some.
const windows = [];
for (let width = 60; width <= 1700; width += 11) for (let height = 60; height <= 1300; height += 11) windows.push({width,height});

test('an older browser gets every rule in its place, each under a size that is understood',() => {
  for (const name of files) {
    const css = plain(read(name));
    const written = [...css.matchAll(/@container ([\w-]+) ([^{]+)\{/g)].map(([,box,when]) => [box,when.trim()]);
    const sized = parts[name].filter(({when}) => when);
    assert.deepEqual(sized.map(part => [part.name,part.when]),written,name);
    for (const {when} of sized) {
      const seen = new Set(windows.map(size => holds(when,size)));
      assert.deepEqual([...seen].sort(),[false,true],name+' '+when);
    }
    for (const part of parts[name]) {
      assert.doesNotMatch(part.css,/@container|container(-type)?:|\dcq/,name);
      assert.equal(part.css.split('{').length,part.css.split('}').length,name);
    }
  }
});

test('every box a rule asks about is found by its own declaration',() => {
  const boxes = Object.values(parts).flat().flatMap(part => part.boxes);
  assert.deepEqual(boxes.map(({selector,name,tall}) => [selector,name,tall]),[
    ['#content.dt-host','story',true],
    ['.dt-invitation','card',false],
    ['.dt .dt-frame','',true],
    ['.dt-rail','rail',false],
    ['.df-paper','strip',true],
    ['.df-print','',true],
    ['.station-module:has(.vw-app)','wordAtlas',true],
  ]);
  const named = new Set(boxes.map(({name}) => name));
  for (const {name} of Object.values(parts).flat()) assert.ok(named.has(name),name);
});

test('conditions are read with their brackets, on both sides of each limit',() => {
  const size = (width,height) => ({width,height});
  assert.ok(holds('(max-width:560px)',size(560,900)));
  assert.ok(!holds('(max-width:560px)',size(560.5,900)));
  assert.ok(holds('(aspect-ratio < 6/5) and (height > 260px)',size(300,261)));
  assert.ok(!holds('(aspect-ratio < 6/5) and (height > 260px)',size(300,260)));
  assert.ok(holds('(min-aspect-ratio:1/1)',size(500,500)));
  const either = '((min-height:620px) and (min-width:340px)) or ((min-aspect-ratio:1/1) and (min-height:460px))';
  assert.ok(holds(either,size(340,620)));
  assert.ok(holds(either,size(700,460)));
  assert.ok(!holds(either,size(339,620)));
  assert.ok(!holds(either,size(700,459)));
  const both = '(min-aspect-ratio:1/1) and ((max-width:700px) or (max-height:295px))';
  assert.ok(holds(both,size(900,295)));
  assert.ok(!holds(both,size(900,296)));
  assert.ok(!holds(both,size(200,295)));
});

test('a published stylesheet without spaces is cut and measured the same way',() => {
  const [before,low,between,small,after] = sizedRules('.a{container:story/size;color:red}@container story (max-height:275px) and (min-aspect-ratio:1/1){.b{width:.9cqw}@media(hover:hover){.b:hover{top:-2cqmin}}}.c{container-type:inline-size}@container story (aspect-ratio<6/5)and (height>260px){.d{height:min(12cqh,4cqw)}}');
  assert.deepEqual(before,{name:'',when:'',boxes:[{selector:'.a',name:'story',tall:true}],css:'.a{contain:size;color:red}'});
  assert.equal(low.css,'.b{width:calc(var(--cqw)*.9)}@media(hover:hover){.b:hover{top:calc(min(var(--cqw),var(--cqh))*-2)}}');
  assert.deepEqual(between,{name:'',when:'',boxes:[{selector:'.c',name:'',tall:false}],css:'.c{contain:none}'});
  assert.equal(small.css,'.d{height:min(calc(var(--cqh)*12),calc(var(--cqw)*4))}');
  assert.ok(holds(small.when,{width:300,height:261}));
  assert.equal(after.css,'');
});
