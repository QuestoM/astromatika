import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const root = new URL('../', import.meta.url);
const types = {
  html: 'text/html',
  js: 'application/javascript',
  css: 'text/css',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
};
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  try {
    if (!/^(?:assets\/)?[\w.-]+$/.test(path)) throw Error();
    const content = await readFile(new URL(path, root));
    res.writeHead(200, { 'Content-Type': types[path.split('.').pop()] || 'text/plain' }).end(content);
  } catch {
    res.writeHead(404).end();
  }
});
let browser;
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = process.env.ACADEMY_URL || 'http://127.0.0.1:' + server.address().port + '/';
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const viewports = [
    [1440, 900],
    [1280, 650],
    [768, 1024],
    [390, 844],
    [390, 700],
    [320, 568],
    [320, 480],
    [700, 360],
    [568, 320],
  ];
  const routes = [
    ['#home', '.st-grid'],
    ['#area/skills', '.st-grid'],
    ['#area/classroom', '.st-coming'],
    ['#area/english', '.st-coming'],
    ['#log', '.st-grid'],
    ['math.html', '#worlds'],
    ['#morse', '[data-m]'],
    ['#typing', '[data-ty]'],
    ['brand.html#screen', '#book-page > *'],
  ];
  async function settled() {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    for (const [path, selector] of routes) {
      await page.goto(base + path);
      await page.locator(selector).first().waitFor({ state: 'attached' });
      await settled();
      const result = await page.evaluate(() => {
        const doc = document.documentElement;
        const controls = [
          ...document.querySelectorAll('main a, main button, main select, main input'),
        ].filter(
          (e) =>
            e.getClientRects().length &&
            !e.disabled &&
            !e.closest('[inert]') &&
            getComputedStyle(e).visibility === 'visible',
        );
        const outside = controls.filter((e) => {
          const r = e.getBoundingClientRect();
          if (r.x < -1 || r.y < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
            return true;
          for (
            let ancestor = e.parentElement;
            ancestor && ancestor !== document.body;
            ancestor = ancestor.parentElement
          ) {
            const bounds = ancestor.getBoundingClientRect(),
              style = getComputedStyle(ancestor);
            if (
              ['clip', 'hidden'].includes(style.overflowY) &&
              (r.top < bounds.top - 2 || r.bottom > bounds.bottom + 2)
            )
              return true;
            if (
              ['clip', 'hidden'].includes(style.overflowX) &&
              (r.left < bounds.left - 2 || r.right > bounds.right + 2)
            )
              return true;
          }
          return false;
        });
        window.scrollTo(0, doc.scrollHeight);
        return {
          x: doc.scrollWidth - innerWidth,
          y: doc.scrollHeight - innerHeight,
          scroll: scrollY,
          outside: outside.map((e) => e.textContent.trim()),
        };
      });
      assert.deepEqual(
        result,
        { x: 0, y: 0, scroll: 0, outside: [] },
        width + 'x' + height + ' ' + path + ' ' + JSON.stringify(result),
      );
      if (path === '#home') {
        const shown = new Set();
        for (let i = 0; i < 12; i++) {
          for (const href of await page
            .locator('.st-card:visible')
            .evaluateAll((els) => els.map((e) => e.getAttribute('href'))))
            shown.add(href);
          const next = page.locator('[data-turn="1"]');
          if (!(await next.isVisible()) || (await next.getAttribute('aria-disabled')) === 'true') break;
          await next.click();
        }
        assert.equal(shown.size, await page.locator('.st-card').count());
        assert.ok(shown.has('./math.html'));
      }
    }
    console.log('Verified single-screen routes at ' + width + ' × ' + height);
  }
  for (const alias of ['#area/thinking', '#area/thinking/math', '#area/thinking/math/reasoning']) {
    await page.goto(base + alias);
    await page.waitForURL((url) => url.pathname.endsWith('/math.html'));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
