import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';

// Safari 15 knows no container queries. Here a browser forgets them as well:
// its stylesheets arrive with that syntax spoiled, and only a script that asks
// for the text of a stylesheet still receives it whole.
async function forgetContainers(page) {
  await page.addInitScript(() => {
    const asked = CSS.supports.bind(CSS);
    CSS.supports = (...question) => question[0] !== 'container-type' && asked(...question);
  });
  await page.route(/\.css(\?|$)/, async route => {
    if (route.request().resourceType() !== 'stylesheet') return route.fallback();
    const response = await route.fetch(), css = await response.text();
    await route.fulfill({response, body:css.replace(/@container/g, '@forgotten').replace(/container(-type)?:/g, 'forgotten:')
      .replace(/([\d.])cq(w|h|i|b|min|max)\b/g, '$1forgotten')});
  });
}

const boxes = () => [...document.querySelectorAll('#content *')].filter(el => !el.closest('svg')).map(el => {
  const {x, y, width, height} = el.getBoundingClientRect(), {fontSize, display} = getComputedStyle(el);
  // A box that is not drawn has no letters to measure. Inside a hidden branch WebKit
  // answers a container query from the window, so the size it reports there means nothing.
  return {name:el.tagName + ' ' + el.className, display, at:[x, y, width, height, width || height ? parseFloat(fontSize) : 0]};
});

// The same screens, box by box, in a browser of today and in the older one.
export async function checkOlderBrowser(browser, base, device = {}) {
  const pages = [];
  try {
    for (const older of [false, true]) {
      const page = await newSignedInPage(browser, base, {...device, viewport:{width:390,height:844}, reducedMotion:'reduce'});
      pages.push(page);
      if (older) await forgetContainers(page);
      await page.goto(base + '#dialogue/en');
      await page.locator('.dt-library').waitFor();
      await page.evaluate(() => { if (!AstroVoice.muted) document.querySelector('academy-header .av-mute').click(); });
    }
    assert.deepEqual(await Promise.all(pages.map(page => page.evaluate(() =>
      getComputedStyle(document.querySelector('#content')).containerType))), ['size', 'normal']);
    for (const [route, ready] of [['dialogue/en', '.dt-library'], ['dialogue/en/frame/2', '.df-page'],
      ['dialogue/en/express/scoop', '.dx-window'], ['english-vocabulary', '.vw-atlas']]) {
      for (const page of pages) {
        await page.goto(base + '#' + route);
        await page.locator(ready).waitFor();
      }
      for (const viewport of [{width:844,height:390}, {width:390,height:844}]) {
        for (const page of pages) await page.setViewportSize(viewport);
        let apart;
        for (let look = 0; look < 40; look++) {
          const [now, older] = await Promise.all(pages.map(page => page.evaluate(boxes)));
          apart = now.length === older.length ? now.flatMap((box, i) => {
            const same = box.name === older[i].name && box.display === older[i].display &&
              box.at.every((value, side) => Math.abs(value - older[i].at[side]) <= 1.5);
            return same ? [] : [box, older[i]];
          }) : [now.length, older.length];
          if (!apart.length) break;
          await pages[1].waitForTimeout(100);
        }
        assert.deepEqual(apart.slice(0, 4), [], route + ' ' + viewport.width + 'x' + viewport.height);
      }
    }
  } finally { for (const page of pages) await page.close(); }
}
