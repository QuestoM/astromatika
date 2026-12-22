import assert from 'node:assert/strict';
import { science } from '../science-tracks.js';
import { scenario } from '../science-engine.js';

export async function checkPhysicsUnlock(a, b, base) {
  const key = 'astromatika.physics.v1';
  const record = (page, id) => page.evaluate(([key,id]) => AstroAccounts.load(key).scenes?.[id], [key,id]);
  const action = (page, name) => page.locator('[data-sc="' + name + '"]:visible').first();
  const phase = (page, name) => page.locator('.sc-app[data-phase="' + name + '"]');
  const direct = base + '/#physics/free-fall/mission';
  await a.emulateMedia({ reducedMotion:'reduce' });
  await a.goto(base + '/#physics');
  await a.locator('[data-seals="0"]').waitFor();
  await a.locator('[data-journey-stations][href="#physics/map/1/stations"]').click();
  await a.locator('[data-station="inertia"]').waitFor();
  const initial = await a.locator('[data-station]').evaluateAll(nodes => nodes.map(node => node.dataset.station));
  assert.deepEqual(initial, ['inertia', 'lever-balance', 'wave-rope', 'thermal-particles', 'electric-loop']);
  assert.equal(await a.locator('[data-station].sc-locked').count(),0);
  await a.goBack();
  await a.locator('[data-chapter="2"]').click();
  await a.locator('[data-journey-stations][href="#physics/map/2/stations"]').click();
  const locked = a.locator('[data-station=free-fall][aria-disabled=true]');
  await locked.waitFor();
  assert.equal(await locked.getAttribute('href'), null);
  await a.goto(base + '/#physics/free-fall');
  await phase(a, 'locked').waitFor();
  await b.goto(direct);
  await phase(b, 'locked').waitFor();
  assert.ok(await a.locator('.sc-gate a[href="#physics/inertia/mission"]').isVisible());
  assert.equal(await record(a,'free-fall'), undefined);
  await a.locator('.sc-gate a[href="#physics/inertia/mission"]').click();
  const scene = (await science.physics.load()).find(s => s.id === 'inertia');
  for (let i = 0; i < 3; i++) {
    await action(a,'play').click();
    const run = (await record(a, 'inertia')).run;
    const { b: target, changed, challenge } = scenario(scene, run);
    if (run.phase === 'tune') {
      for (const c of changed) {
        const input = a.locator('.sc-visible [data-param="' + c.id + '"]' +
          (c.options ? '[value="' + target[c.id] + '"]' : ''));
        if (c.options) await input.check();
        else await input.fill(String(target[c.id]));
      }
      await action(a, 'predict').click();
    }
    await a.locator('[data-sc=answer][data-choice="' + challenge.answer + '"]:visible').click();
    await phase(a, 'result').waitFor();
    assert.equal((await record(a, 'inertia')).mastered, i === 2);
    if (i < 2) await action(a, 'next').click();
  }
  assert.equal((await record(a,'inertia')).run.openedLevelAt,1);
  const receipt = a.locator('.sc-unlock-receipt');
  assert.equal(await receipt.getAttribute('href'), '#physics/map/2');
  assert.equal(await receipt.getAttribute('data-new-unlock'), '');
  assert.equal(await receipt.locator('span').evaluate(el => getComputedStyle(el).animationName), 'none');
  await a.reload();
  await receipt.waitFor();
  assert.equal(await receipt.getAttribute('data-new-unlock'), null);
  await a.evaluate(() => AstroAccounts.sync());
  await b.evaluate(() => AstroAccounts.sync());
  await phase(b, 'lesson-intro').waitFor();
  await b.reload();
  await phase(b, 'lesson-intro').waitFor();
  assert.equal((await record(b,'inertia')).mastered,true);
  await b.goto(base + '/#physics');
  await b.locator('[data-seals="1"]').waitFor();
  await b.locator('[data-chapter="2"]').click();
  await b.locator('[data-journey-stations][href="#physics/map/2/stations"]').click();
  await b.locator('[data-station=free-fall]:not(.sc-locked)').waitFor();
  await b.goto(base + '/#physics/collision');
  await phase(b, 'locked').waitFor();
  assert.equal(await record(b,'collision'),undefined);
  // Visiting, reloading or adding a route suffix cannot turn an old checkpoint into an unlock.
  const oldScene = (await science.physics.load()).find(s => s.id === 'collision');
  const params = scenario(oldScene, {index:0}).a;
  await b.evaluate(([key, params]) => {
    const doc = AstroAccounts.load(key);
    AstroAccounts.save(key, { ...doc, scenes:{...doc.scenes, collision:{free:{params,t:1}}} });
  }, [key,params]);
  for (const suffix of ['', '/mission', '/mission/next']) {
    await b.goto(base + '/#physics/collision' + suffix);
    await b.reload();
    await phase(b, 'locked').waitFor();
    assert.equal(await b.locator('.sc-instrument').count(), 0);
    assert.equal((await record(b,'collision')).free.t, 1);
  }
  await b.goto(base + '/#physics/photons');
  await phase(b, 'locked').waitFor();

}
