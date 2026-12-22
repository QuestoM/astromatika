import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { stories, chapterEnd, experience, nextRead, routeFor, textRun } from '../comic-shelf.js';
import { comicLines } from '../scripts/comic-voices.mjs';
import descriptions from '../comic-alt.js';
import { diagram } from '../comic-diagrams.js';

const featured = Object.keys(stories);
const path = name => new URL('../assets/comic/'+name+'.webp', import.meta.url);
test('every episode has an illustration, accessible text, two real choices and a route back to play', async () => {
  assert.equal(featured.length,6);
  const alternatives = new Set();
  async function image(name) {
    const bytes=await readFile(path(name));
    assert.equal(bytes.toString('ascii',8,12),'WEBP',name);
  }
  for(const [id,{book,echo}] of Object.entries(stories)){
    await image(id+'-relic');
    await image(id+'-step-0');
    await image(id+'-step-1');
    assert.equal(book.pages.length,50);
    assert.equal(book.chapters.length,10);
    assert.equal(echo.length,10);
    assert.equal(descriptions[id].length,50);
    for(let i=0;i<50;i++){
      const n=i+1,chapter=Math.ceil(n/5),page=book.pages[i];
      assert.equal(page.length,7);
      assert.ok(page.every(s=>s.trim() && !/[<>]/.test(s)),id+n);
      assert.notEqual(page[3],page[5]);
      assert.notEqual(page[4],page[6]);
      const alt=descriptions[id][i];
      assert.ok(alt.length>=15 && !/["<>]/.test(alt),id+n);
      alternatives.add(alt);
      const svg=diagram(id,n);
      if(svg) assert.match(svg,/role="img" aria-label="[^"]+"/);
      await image(id+'-'+['scene-','','p3-','p4-','p5-'][i%5]+chapter);
      if(i%5!==0) continue;
      const [href,goal]=experience(id,chapter);
      assert.match(href,/^#[a-z-]+(\/[a-z-]+)*$/);
      assert.ok(goal.trim());
      assert.notEqual(echo[chapter-1][0],echo[chapter-1][1]);
      for(const v of [0,1]) await image(id+'-end'+v+'-'+chapter);
    }
  }
  assert.equal(alternatives.size,300);
});

test('all books open at once, bookmarks preserve rereads, and a chapter responds to all 32 sequences of five choices',()=>{
  for(const id of featured) {
    assert.deepEqual(nextRead(id,{choices:{}}),{page:1,started:false});
    const legacy={choices:{[id+'-1']:1,[id+'-2']:0}};
    assert.deepEqual(nextRead(id,legacy),{page:3,started:true});
    assert.deepEqual(nextRead(id,{...legacy,bookmarks:{[id]:1}}),{page:1,started:true});
    for(let n=1;n<=50;n++) {
      assert.deepEqual(routeFor([id,String(n)]),{id,page:n});
      assert.deepEqual(nextRead(id,{choices:{},bookmarks:{[id]:n}}),{page:n,started:true});
    }
    for(const invalid of ['0','-1','2.5','NaN','51','+2','1e1','09'])
      assert.ok(routeFor([id,invalid]).invalid);
    for(let ch=1;ch<=10;ch++) {
      const choices={};
      for(let bits=0;bits<32;bits++){
        for(let i=0;i<5;i++) choices[id+'-'+(ch*5-i)]=(bits>>i)&1;
        const side=bits.toString(2).split('1').length>3?1:0;
        assert.deepEqual(chapterEnd(id,ch,{choices}),{variant:side,text:stories[id].echo[ch-1][side]});
        for(const key of Object.keys(choices)) {
          const saved=choices[key];
          delete choices[key];
          assert.equal(chapterEnd(id,ch,{choices}),null);
          choices[key]=saved;
        }
      }
    }
  }
  assert.deepEqual(routeFor(['constructor','1']),{});
  assert.match(textRun('נפתור 2x + 3 = 15 ביחד'),/<bdi dir="ltr">2x \+ 3 = 15<\/bdi>/);
  // A closing gershayim stays with the mark before it and cannot open a line of its own.
  assert.equal(textRun('״לא הוגן!״ תמר ספרה.'),'״לא הוגן!\u2060״ תמר ספרה.');
  assert.equal(textRun('״כלים״ ועוד'),'״כלים״ ועוד');
  // An English phrase reads from left to right together with its own marks.
  assert.equal(textRun('״Fly with me?״'),'״<bdi dir="ltr">Fly with me?</bdi>\u2060״');
  assert.equal(textRun('״Yes, please. רק'),'״<bdi dir="ltr">Yes, please</bdi>. רק');
  assert.equal(textRun('כתוב Push, לדחוף'),'כתוב <bdi dir="ltr">Push</bdi>, לדחוף');
});

test('comic clips use the exact current text and speaker including both branches and map prompts',async()=>{
  const window={};
  runInNewContext(await readFile(new URL('../voice-lines.js',import.meta.url),'utf8'),{window});
  const lines=comicLines();
  assert.equal(new Set(lines.map(c=>c.id)).size,1334);
  for(const {id,speaker,text} of lines){
    const clip=window.AstroVoiceLines[id];
    assert.equal(clip?.speaker,speaker,id);
    assert.equal(clip.text,text,id);
  }
});
