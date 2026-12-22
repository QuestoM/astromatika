import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sizedRules } from '../body-older.js';

const files=['body','body-delivery','body-senses','body-motion','body-care'];
const read=name=>readFileSync(new URL('../'+name+'.css',import.meta.url),'utf8');
const plain=css=>css.replace(/\/\*[^]*?\*\//g,'').replace(/@import[^;]*;/g,'');

test('an older phone gets every rule of the room, each under the size it was written for',()=>{
  for(const name of files){
    const css=plain(read(name));
    const conditions=[...css.matchAll(/@container([^{]+)\{/g)].map(([,condition])=>condition);
    const groups=sizedRules(read(name)),sized=groups.filter(({when})=>when.length);
    assert.equal(sized.length,conditions.length,name);
    for(const [i,condition] of conditions.entries()){
      // Only conditions on the room itself, and only ones that are understood.
      const written=' body '+sized[i].when.map(([side,limit])=>'('+side+'<'+limit+(side==='aspect-ratio'?'':'px')+')').join(' and ');
      assert.equal(condition,written,name);
    }
    for(const {css} of groups){
      assert.doesNotMatch(css,/@container|\dcq/,name);
      assert.equal(css.split('{').length,css.split('}').length,name);
    }
    // Nothing is lost and nothing changes places.
    const back=groups.map(({css})=>css).join('').replace(/calc\(var\(--cq([wh])\)\*([\d.]+)\)/g,'$2cq$1');
    assert.equal(back.replace(/\s/g,''),css.replace(/@container[^{]+\{([^]*?\n)\}/g,'$1').replace(/\s/g,''),name);
  }
});

test('the rules of a published, minified stylesheet are found as well',()=>{
  const [before,low,between,small,after]=sizedRules('.ba{color:red}@container body (height<461px){.a{width:.9cqw}@media(hover:hover){.a:hover{top:0}}}.b{height:min(12cqh,4cqw)}@container body (aspect-ratio<1.1) and (height<640px){.c{left:0}}');
  assert.deepEqual(low,{css:'.a{width:calc(var(--cqw)*.9)}@media(hover:hover){.a:hover{top:0}}',when:[['height',461]]});
  assert.deepEqual(small,{css:'.c{left:0}',when:[['aspect-ratio',1.1],['height',640]]});
  assert.equal(before.css,'.ba{color:red}');
  assert.equal(between.css,'.b{height:min(calc(var(--cqh)*12),calc(var(--cqw)*4))}');
  assert.equal(after.css,'');
});
