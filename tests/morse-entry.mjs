import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';

const saveKey = 'astromatika.morse.v1';
const read = (page) => page.evaluate((key) => AstroAccounts.load(key), saveKey);

// Drive the learner's actual timed key. The storage reads below only verify what the visible exercise saved.
export async function checkBeginnerEntry(browser, base) {
  const page = await newSignedInPage(browser, base, { viewport: { width: 390, height: 700 }, reducedMotion: 'reduce' });
  try {
    let releaseStyle;
    let requestObserved;
    const pendingStyle = new Promise((resolve) => {
      releaseStyle = resolve;
    });
    const requested = new Promise((resolve) => {
      requestObserved = resolve;
    });
    await page.route('**/morse-intro.css*', async (route) => {
      requestObserved();
      await pendingStyle;
      await route.continue();
    });
    await page.goto(base + '#morse', { waitUntil: 'domcontentloaded' });
    await requested;
    try {
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert.equal(
        await page.locator('[data-mi]').count(),
        0,
        'Beginner controls are shown only once styled',
      );
    } finally {
      releaseStyle();
    }
    const start = page.locator('[data-mi="start"]');
    await start.waitFor();
    const copy = await page.locator('main').innerText();
    assert.match(copy, /מורס/);
    assert.doesNotMatch(copy, /615 Hz|בונה סימנים|מפתח מתוזמן/);
    await start.click();
    const key = page.locator('[data-mi="key"]');
    const press = async (duration) => {
      await key.waitFor();
      await key.focus();
      await page.keyboard.press('Space', { delay: duration });
    };
    await key.waitFor();
    assert.equal(
      await page.locator('.mi-shell button:visible').count(),
      1,
      'One primary input while imitating a short signal',
    );
    assert.equal(
      await page.locator('.mi-shell .crew-appearance').count(),
      0,
      'No interruption while sending',
    );
    await page.locator('.ac-trigger').click();
    await page.getByRole('button', { name: 'עזרה בתרגיל', exact: true }).click();
    assert.ok(await page.locator('[data-mi="method"]').isVisible());
    await page.locator('[data-mi="close-help"]').click();
    await press(640);
    await page.locator('[data-mi="coach"]').waitFor();
    let saved = await read(page);
    assert.equal(saved.foundation.step, 0);
    assert.equal(saved.foundation.history.short.counts.short, 0);
    assert.ok(saved.foundation.history.short.evidence.errors > 0);
    await page.locator('[data-mi="coach"]').click();
    await press(100);
    saved = await read(page);
    assert.ok(saved.foundation.history.short.evidence.coached > 0);
    assert.equal(saved.foundation.history.short.counts.short, 0);
    await press(100);
    assert.equal((await read(page)).foundation.history.short.counts.short, 1);
    await page.reload();
    await key.waitFor();
    assert.equal((await read(page)).foundation.history.short.counts.short, 1);
    await press(100);
    await press(100);
    saved = await read(page);
    assert.equal(saved.foundation.history.short.counts.short, 3);
    assert.equal(saved.foundation.step, 1);
    assert.equal(saved.foundation.completed, false);
    assert.equal(saved.run, null);
    await page.locator('academy-header [data-nav="log"]').click();
    assert.match(await page.locator('.st-card[data-track="morse"]').innerText(), /אימון היסודות/);
  } finally {
    await page.close();
  }

  const returning = await newSignedInPage(browser, base);
  try {
    const run = {
      course: 0,
      queue: [
        { kind: 'tx', target: 'נ' },
        { kind: 'rx', target: 'ת' },
      ],
      total: 10,
      done: 8,
      rx: 4,
      tx: 4,
      mistakes: 1,
      channel: 'both',
      speed: 8,
    };
    await returning.goto(base + '#home');
    await returning.waitForFunction(() => window.AstroAccounts?.status().user && !AstroAccounts.status().restoring);
    await returning.evaluate(
      ({ key, run }) =>
        AstroAccounts.save(key, { completed: [], run, practiceKeys: 'symbols' }),
      { key: saveKey, run },
    );
    await returning.goto(base + '#morse');
    await returning.locator('[data-mi="start"]').waitFor();
    await returning.locator('.ac-trigger').click();
    await returning.getByRole('button', { name: 'עזרה בתרגיל', exact: true }).click();
    await returning.locator('[data-mi="exit"]').click();
    await returning.locator('[data-tool="menu"]').click();
    await returning.locator('[data-tool="guide"]').click();
    const guide = returning.locator('.ms-app[data-view="guide"]');
    assert.equal(await guide.locator('a[href]').count(), 0);
    await guide.locator('[data-tool="alphabet"]').click();
    const atlas = returning.locator('.ms-app[data-view="alphabet"]');
    await atlas.waitFor();
    const letters = new Set();
    for (let i = 0; i < 4; i++) {
      const keys = atlas.locator('[data-m="hear"]');
      for (const key of await keys.evaluateAll(nodes => nodes.map(el => el.dataset.letter))) letters.add(key);
      if (i === 0) {
        await keys.first().click();
        await atlas.locator('.ms-screen[data-playing="true"]').first().waitFor({ state: 'attached' });
      }
      const next = atlas.locator('[data-m="atlas-step"][data-step="1"]');
      if (i === 3) assert.ok(await next.isDisabled());
      else await next.click();
    }
    assert.deepEqual(letters, new Set('אבגדהוזחטיכלמנסעפצקרשת'));
    await atlas.locator('[data-m="close-tool"]').click();
    assert.equal(new URL(returning.url()).hash, '#morse');
    await returning.locator('[data-m="legacy"]').click();
    assert.equal((await read(returning)).run.queue[0].target, 'נ');
    assert.equal((await read(returning)).run.done, 8);
    await returning.locator('[data-tool="menu"]').click();
    await returning.locator('[data-m="foundation"]').waitFor();
    await returning.locator('[data-tool="guide"]').click();
    assert.equal(await returning.locator('[data-tool="alphabet"]').count(), 0,
      'the atlas cannot reveal answers inside a saved exercise');
  } finally {
    await returning.close();
  }
}
