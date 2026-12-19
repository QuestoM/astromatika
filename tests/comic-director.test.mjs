import test from 'node:test';
import assert from 'node:assert/strict';
import { stories, chapterEnd, panelPath, storyEnd } from '../comic-shelf.js';

test('uninterrupted reading uses both takes without submitting any decisions', () => {
  const empty=Object.freeze({choices:Object.freeze({})});
  for (const [id,{book,echo}] of Object.entries(stories)) {
    const paths = new Set();
    for (let page=1;page<=book.pages.length;page++) {
      const path=panelPath(id,page,empty);
      paths.add(path);
      assert.ok(book.pages[page-1][4+path*2].length);
      const own={choices:{[id+'-'+page]:1-path}};
      assert.equal(panelPath(id,page,own),1-path);
      const ch=Math.ceil(page/5);
      assert.equal(chapterEnd(id,ch,own),null);
      assert.deepEqual(storyEnd(id,ch,own),{variant:1-path,text:echo[ch-1][1-path]});
      if (page%5===0)
        assert.deepEqual(storyEnd(id,ch,empty),{variant:path,text:echo[ch-1][path]});
    }
    assert.deepEqual(paths,new Set([0,1]));
  }
  const last=id=>stories[id].book.pages[49][4+2*panelPath(id,50,empty)];
  assert.match(last('roni'),/מיאו/);
  assert.match(last('luma'),/משפחה/);
});

test('a chapter remembers only its own decisions, including a tie or a change of mind', () => {
  const state={choices:{'pip-5':0,'pip-11':0,'roni-10':0,'pip-6':0,'pip-8':1}};
  const end=()=>storyEnd('pip',2,state);
  assert.equal(end().variant,1);
  state.choices['pip-7']=0;
  assert.equal(end().variant,0);
  state.choices['pip-10']=1;
  assert.equal(end().variant,1);
  state.choices['pip-9']=0;
  assert.deepEqual(end(),chapterEnd('pip',2,state));
  assert.equal(end().variant,0);
  state.choices['pip-7']=1;
  assert.equal(end().variant,1);
});
