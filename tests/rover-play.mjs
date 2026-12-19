import assert from 'node:assert/strict';
import { execute, missionAt } from '../rover-model.js';

// Use a fresh signed-in profile for each pass. Animations run in real time.
export async function checkRover(page, base) {
  const button = key => page.locator('[data-rv="'+key+'"]');
  const tap = key => button(key).tap();
  const wait = state => page.locator('.rv-base[data-state="'+state+'"]').waitFor({timeout:12000});
  const ghost = page.locator('.rv-projection');
  async function planned(board,code,times=1) {
    const end=execute(board,code,times).frames.at(-1);
    assert.equal(await ghost.getAttribute('opacity'),'1');
    assert.equal(await ghost.getAttribute('transform'),`translate(${80*end.x+40} ${74*end.y+37}) rotate(${end.d*90})`);
    assert.equal(await page.locator('.rv-picked').count(),0);
  }
  const solve = async (level,seed) => {
    const board=missionAt(level,seed);
    const {code,times} = board;
    for(const cmd of code) await tap(cmd);
    for(let i=1; i<times; i++) await tap('loop');
    await planned(board,code,times);
    await tap('run');
    await wait('won');
    assert.equal(await ghost.getAttribute('opacity'),'0');
  };
  const progress = async hits => assert.match(await page.locator('.rv-stars').innerText(),new RegExp(hits+' / 2'));
  await page.goto(base+'#rover');
  await wait('edit');
  await tap('F');
  await page.reload();
  await wait('edit');
  assert.equal(await page.locator('[data-op=F][data-index]').count(),1);
  await tap('F');
  await tap('run');
  await wait('won');
  await progress(0); // The initial route is guided.
  await tap('next');
  await tap('F');
  await tap('run');
  await wait('retry');
  assert.match(await page.locator('.rv-copy p').innerText(),/מחוץ לתחנה/);
  await tap('F');
  await tap('F');
  await tap('run');
  await wait('won');
  await progress(0); // Repairing an incomplete program is practice.
  assert.match(await button('next').innerText(),/למסלול הבא/);
  await tap('next');
  // Previewing a self-authored program is still independent work.
  await tap('F');
  await planned(missionAt(1,3),'F');
  const saved = () => page.evaluate(()=>AstroAccounts.load('astromatika.rover.v1').slots[1]);
  const draft=await saved();
  assert.equal(draft.assisted,false);
  await tap('preview');
  assert.equal(await ghost.getAttribute('opacity'),'0');
  await tap('preview');
  assert.deepEqual(await saved(),draft);
  await tap('slot0');
  assert.equal(await ghost.getAttribute('opacity'),'0');
  await solve(1,3);
  await progress(1);
  await page.reload();
  await wait('won');
  await progress(1);
  await tap('next');
  await solve(1,4);
  await progress(2);
  const slot = () => page.evaluate(()=>AstroAccounts.load('astromatika.rover.v1').slots[1]);
  const proofs = (await slot()).proofs;
  for(const seed of [5,6]) {
    assert.match(await button('next').innerText(),/עוד תרגול בשלב 1/);
    const before = await page.locator('.rv-field svg').getAttribute('aria-label');
    await tap('next');
    await wait('edit');
    assert.notEqual(await page.locator('.rv-field svg').getAttribute('aria-label'),before);
    assert.equal((await slot()).seed,seed);
    assert.ok(await page.locator('.rv-exit[href="#rover/2"]').isVisible());
    if(seed===5) {
      await page.reload();
      await wait('edit');
      assert.equal(await page.locator('.rv-base').getAttribute('data-level'),'1');
    }
    await solve(1,seed);
    await progress(2);
    assert.deepEqual((await slot()).proofs,proofs);
    assert.match(await page.locator('.rv-status').innerText(),/הכוכב שמור/);
    assert.doesNotMatch(await page.locator('.rv-copy h2').innerText(),/הכוכב שלך/);
  }
  await page.locator('.rv-go[href="#rover/2"]').tap();
  await wait('edit');
  await tap('levels');
  assert.equal(await page.locator('.rv-level-list > *').count(),12);
  await page.locator('.rv-level-list a[href="#rover/4"]').tap();
  await wait('edit');
  // The original code is intentionally broken. Removing the extra step
  // sends the rover to its destination without resetting the rest.
  await tap('run');
  await wait('retry');
  await tap('slot1');
  await tap('run');
  await wait('won');
  await page.goto(base+'#rover/levels');
  await page.locator('.rv-level-list a[href="#rover/9"]').tap();
  await wait('edit');
  await solve(9,1);
  assert.equal(await page.locator('.rv-picked').count(),missionAt(9,1).gems.length);
  await tap('next');
  await tap('demo');
  await wait('running');
  await tap('stop');
  await page.reload();
  await wait('edit');
  assert.equal(await page.locator('.rv-point').count(),1,'assistance persists after refresh');

  // Open the second half from the same navigator. An unsafe jump explains
  // where it would land. Step backwards through a repair before resuming.
  await tap('levels');
  await tap('part1');
  await page.locator('.rv-level-list a[href="#rover/13"]').tap();
  await wait('edit');
  await tap('J');
  assert.equal(await page.locator('.rv-obstruction').getAttribute('opacity'),'1');
  await tap('run');
  await wait('retry');
  assert.match(await page.locator('.rv-copy p').innerText(),/לנחיתה/);
  await tap('slot0');
  await tap('F');
  await tap('J');
  await tap('run');
  await tap('pause');
  await button('back').waitFor();
  for(let i=0; i<2 && await button('back').isEnabled(); i++) await tap('back');
  await tap('step');
  assert.match(await page.locator('.rv-status').innerText(),/פקודה 1/);
  await tap('back');
  assert.match(await page.locator('.rv-status').innerText(),/נקודת ההתחלה/);
  await tap('pause');
  await wait('won');
  await tap('next');
  await tap('J');
  await page.reload();
  await wait('edit');
  assert.equal(await page.locator('[data-op=J][data-index]').count(),1);
  await tap('F');
  await tap('run');
  await wait('won');
  await progress(1);
}
