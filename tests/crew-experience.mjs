import assert from 'node:assert/strict';

export async function checkCrew(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
  });
  try {
    await page.goto(base + '#home');
    const hostPortraits = page.locator('.st-card .st-cast-portrait');
    await hostPortraits.first().waitFor();
    const sources = await hostPortraits.evaluateAll(async (portraits) => {
      await Promise.all(portraits.map((img) => img.decode()));
      return portraits.map((img) => new URL(img.src).pathname.split('/').pop());
    });
    assert.deepEqual(
      new Set(sources),
      new Set([
        'crew-kepler.webp',
        'crew-roni.webp',
        'crew-luma.webp',
        'crew-pip.webp',
        'crew-nitza.webp',
        'crew-lyra.webp',
      ]),
    );
    // Each map portrait greets once on focus or hover. At rest the crew takes no motion budget.
    await page.emulateMedia({reducedMotion: 'no-preference'});
    const greetings = new Set();
    for (const host of await hostPortraits.all()) {
      await host.hover();
      const style = await host.evaluate(img => {
        const css = getComputedStyle(img);
        return {name: css.animationName, times: css.animationIterationCount, pose: css.getPropertyValue('--lean')};
      });
      assert.equal(style.name, 'crew-hello');
      assert.equal(style.times, '1');
      greetings.add(style.pose);
    }
    assert.equal(greetings.size, 6);
    await page.mouse.move(0, 0);
    await page.emulateMedia({reducedMotion: 'reduce'});
    const meet = async (area) => {
      await page.goto(base + '#area/' + area);
      const character = page.locator('[data-area-host="' + area + '"] .crew-appearance');
      await character.waitFor();
      await character.locator('.crew-face').evaluate((img) => img.decode());
      return character;
    };
    for (const [area, speaker] of [
      ['skills', 'roni'],
      ['classroom', 'luma'],
      ['english', 'pip'],
    ]) {
      const first = await meet(area);
      assert.equal(await first.getAttribute('data-speaker'), speaker);
      assert.equal(await first.getAttribute('data-visit'), 'host');
      assert.equal(
        await first.locator('.crew-face').evaluate((img) => getComputedStyle(img).animationName),
        'none',
      );
    }
    assert.equal(await (await meet('skills')).getAttribute('data-visit'), 'host');
    const visit = await meet('classroom');
    assert.equal(await visit.getAttribute('data-visit'), 'guest');
    assert.equal(await visit.locator('.crew-home-face').count(), 1);
    const guestName = await visit.locator('.crew-copy b').innerText();
    await page.reload();
    await page.locator('.crew-appearance[data-visit=guest]').waitFor();
    assert.equal(await page.locator('.crew-copy b').innerText(), guestName);
    await page.goto(base + '#home');
    await page.locator('.ac-trigger').click();
    const preference = page.getByRole('switch', { name: 'בדיחות וביקורי אורחים' });
    await preference.click();
    await page.locator('.ac-trigger').click();
    assert.equal(await preference.getAttribute('aria-checked'), 'false');
    await page.reload();
    await page.emulateMedia({reducedMotion: 'no-preference'});
    const quiet = await meet('skills');
    assert.equal(await quiet.locator('.crew-face').evaluate(img => getComputedStyle(img).animationName), 'none');
    assert.equal(await quiet.getAttribute('data-visit'), 'host');
    assert.equal(await quiet.locator('.crew-copy span').count(), 0);
    await page.goto(base + 'brand.html#crew');
    await page.waitForFunction(() => document.querySelector('#book-index')?.value === 'crew');
    assert.equal(
      await page
        .locator('template[data-chapter="crew"]')
        .evaluate((t) => t.content.querySelectorAll('img[src*="crew-"]').length),
      6,
    );
  } finally {
    await page.close();
  }
}
