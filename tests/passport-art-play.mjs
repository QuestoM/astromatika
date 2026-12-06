import assert from 'node:assert/strict';
import { areas, tracks } from '../catalog.js';
import { collections, passportRoute } from '../passport.js';
import { newSignedInPage } from './signed-in-fixture.mjs';

export async function checkPassportArt(browser,base,device={}) {
  const page = await newSignedInPage(browser,base,{viewport:{width:1280,height:740},...device});
  const atlas=page.locator('.pp-map');
  try {
    for (const {id} of areas) {
      await page.goto(base+'#passport/'+id);
      await atlas.waitFor();
      const cards=atlas.locator('.st-card');
      assert.equal(await cards.count(),4);
      const expected = [...collections[id].cards.map(item => item.art),collections[id].covers.resume,collections[id].covers.explore];
      const source = await cards.locator('.st-art > img:first-child').evaluateAll(async images => {
        await Promise.all(images.map(image => image.decode()));
        return images.map(image => ({src:image.getAttribute('src'),width:image.naturalWidth,height:image.naturalHeight}));
      });
      assert.deepEqual(source.map(s => s.src),expected.map(name => './assets/'+name));
      assert.equal(new Set(source.map(s => s.src)).size,4);
      assert.ok(source.every(s => s.width >= 250 && s.height >= 250));
      const empty = () => ({});
      const destinations = ['#passport/'+id+'/first','#passport/'+id+'/second',passportRoute(id,empty).href,'#games/'+id];
      assert.deepEqual(await cards.evaluateAll(items => items.map(item => item.getAttribute('href'))),destinations);
      // Every jacket is visible on its page, including after the long Hebrew captions wrap.
      const seen=new Set();
      const next=atlas.locator('[data-turn="1"]');
      for (let part=0;part<4;part++) {
        const visible=await cards.evaluateAll(items=>items.filter(item=>!item.hidden).map(item=>({
          href:item.getAttribute('href'), coverHeight:item.querySelector('.st-art').clientHeight,
        })));
        for (const {href,coverHeight} of visible) {
          assert.ok(coverHeight>=48, id+' cover too short at '+href+': '+coverHeight);
          seen.add(href);
        }
        if (seen.size===4) break;
        assert.ok(await next.isEnabled());
        await next.click();
      }
      assert.equal(seen.size,4);
    }
    // The same role artwork accompanies the actual saved task on a returning account.
    await page.evaluate(key => AstroAccounts.save(key,{
      last:'inertia',lastMode:'mission',scenes:{inertia:{lesson:{phase:'change',params:{pulse:2}}}},
    }),tracks.physics.storage);
    await page.goto(base+'#passport/physics');
    const resume=atlas.locator('.st-card').nth(2), explore=atlas.locator('.st-card').nth(3);
    async function reveal(card) {
      await atlas.waitFor();
      const next=atlas.locator('[data-turn="1"]');
      for (let i=0; i<4 && !await card.isVisible(); i++) {
        assert.ok(await next.isEnabled());
        await next.click();
      }
      await card.waitFor({state:'visible'});
    }
    await reveal(resume);
    assert.equal(await resume.getAttribute('href'),'#physics/inertia/mission');
    await resume.click();
    await page.locator('.sc-app[data-phase=lesson-change]').waitFor();
    await page.goBack();
    await reveal(explore);
    await explore.click();
    await page.waitForURL(url=>url.hash==='#games/physics');
    await page.locator('.st-library .st-grid').waitFor();
  } finally { await page.close(); }
}
