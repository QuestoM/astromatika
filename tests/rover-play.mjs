import assert from 'node:assert/strict';
import { missionAt } from '../rover-model.js';

// Use a fresh signed-in profile for each pass. Animations run in real time.
export async function checkRover(page, base) {
  const button = key => page.locator('[data-rv="'+key+'"]');
  const tap = key => button(key).tap();
  const wait = state => page.locator('.rv-base[data-state="'+state+'"]').waitFor({timeout:12000});
  const solve = async (level,seed) => {
    const {code,times} = missionAt(level,seed);
    for(const cmd of code) await tap(cmd);
    for(let i=1; i<times; i++) await tap('loop');
    await tap('run');
    await wait('won');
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
  await tap('next');
  await solve(1,3);
  await progress(1);
  await page.reload();
  await wait('won');
  await progress(1);
  await tap('next');
  await solve(1,4);
  await progress(2);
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
}
