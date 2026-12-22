import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { secrets } from '../secrets-catalog.js';
import { secretKey } from '../secret-progress.js';

const defaultScreen = { width: 1280, height: 800 };

async function activate(control, touch) {
  if (touch) await control.tap();
  else await control.press('Enter');
}

// A control can be "visible" to Playwright while clipped by a non-scrolling
// parent or covered by art. Check the actual hit target before the driver acts.
async function reachable(control, message) {
  await control.page().evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await control.waitFor();
  const hit = await control.evaluate(el => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return {
      inside: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      target: el.contains(hit),
      interceptedBy: el.contains(hit) ? null : hit?.outerHTML.slice(0, 115),
      width: Math.round(r.width),
      height: Math.round(r.height),
    };
  });
  assert.ok(hit.inside && hit.target, message + ': ' + JSON.stringify(hit));
  return hit;
}

async function checkCourseReplacement(page, base) {
  await page.goto(base + 'math.html?world=0');
  const picker = page.locator('dialog[open] .ap-route-picker');
  await picker.locator('[value="field"]').check();
  const selections = await picker.evaluate(async el => {
    const outgoing = el.closest('dialog');
    const example = outgoing.querySelector('details');
    const toggled = () => new Promise(resolve => example.addEventListener('toggle', resolve, { once: true }));
    const opened = toggled();
    example.open = true;
    await opened;
    // Replace a world while its native details-toggle and dialog-close tasks are still queued.
    const closed = toggled();
    example.open = false;
    outgoing.close();
    document.querySelector('[data-world="1"]').click();
    const incoming = document.querySelector('dialog[open]');
    await closed;
    return [el.querySelector('input:checked')?.value, incoming.querySelector('input:checked')?.value];
  });
  assert.deepEqual(selections, ['field', 'classic'], 'replacing a course picker preserves each world’s own selection');
}

async function courses(page, base, touch, landscape) {
  await page.goto(base + 'math.html');
  const entrance = page.locator('[data-world="1"]');
  await reachable(entrance, 'target planet on the map');
  await activate(entrance, touch);
  const panel = page.locator('.astro-panel[open]');
  const card = value => panel.locator('.ap-course-card').filter({ has: page.locator('[data-course][value="' + value + '"]') });
  const radio = value => panel.locator('[data-course][value="' + value + '"]');
  const stages = panel.locator('[data-level]');
  const chapters = panel.locator('[data-all-stages]');
  const back = panel.locator('[data-change-route]');
  async function checkBoth() {
    await panel.getByRole('radio').first().waitFor();
    assert.equal(await panel.getByRole('radio').count(), 2);
    for (const [value, title] of [['classic', 'חידות הכוכב'], ['field', 'משימת שטח']]) {
      const bounds = await reachable(card(value), 'visible route card: ' + value);
      assert.ok(bounds.height >= 44 && bounds.width >= 44, 'room for a finger on ' + value);
      assert.ok((await card(value).innerText()).includes(title), 'visible route title ' + value);
    }
  }
  await checkBoth();
  assert.ok(await radio('classic').isChecked());
  assert.equal(await panel.locator('[data-level]:visible').count(), 1, 'one ready-to-play chapter follows the route choice');
  const classicPreview = await panel.locator('[data-recommended]').innerText();
  if (touch) {
    await card('field').tap();
  } else {
    await radio('classic').focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await radio('field').evaluate(el => el === document.activeElement), true);
  }
  assert.ok(await radio('field').isChecked());
  assert.notEqual(await panel.locator('[data-recommended]').innerText(), classicPreview);
  await activate(chapters, touch);
  assert.equal(await panel.locator('[data-level]:visible').count(), 3, 'each chapter remains directly playable');
  assert.ok(await panel.locator('#course-stages-title').evaluate(el => document.activeElement === el));
  await activate(panel.locator('.ap-example summary'), touch);
  const example = panel.locator('[data-example]');
  assert.ok((await example.innerText()).trim().length > 4);
  // The example can have its own return action on a short screen.
  if (await panel.locator('details.ap-example[open]').isVisible()) {
    await activate(panel.locator('.ap-example summary'), touch);
  }
  await activate(panel.locator('[data-band="1"]'), touch);
  assert.deepEqual(await stages.evaluateAll(levels => levels.map(level => level.dataset.level)), ['3','4','5']);
  await activate(panel.locator('.ap-example summary'), touch);
  await activate(panel.locator('[data-demo="5"]'), touch);
  assert.ok((await example.innerText()).includes('62'));
  await activate(panel.locator('.ap-example summary'), touch);
  if (landscape) {
    const portrait = page.viewportSize();
    await page.setViewportSize(landscape);
    await reachable(stages.last(), 'last stage after rotation');
    await activate(back, touch);
    await checkBoth();
    await page.setViewportSize(portrait);
  } else {
    await activate(back, touch);
  }
  await checkBoth();
  assert.ok(await radio('field').evaluate(el => document.activeElement === el), 'return focus to the route that was chosen');
  if (!touch) {
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'detached' });
    assert.ok(await entrance.evaluate(el => document.activeElement === el), 'return to originating planet');
    await activate(entrance, false);
    await radio('field').focus();
    await page.keyboard.press('Space');
  }
  await activate(chapters, touch);
  await activate(panel.locator('[data-band="1"]'), touch);
  await activate(stages.last(), touch);
  const choice = page.locator('.flight-dialog [data-choice="1"]');
  await activate(choice, touch);
  await page.goto(base + 'math.html?world=1');
  await checkBoth();
  assert.ok(await radio('field').isChecked(), 'remember the route with the latest draft');
  assert.equal(await panel.locator('[data-recommended]').getAttribute('data-level'), '5', 'continue the chosen advanced stage');
  await activate(panel.locator('[data-recommended]'), touch);
  assert.equal(await choice.getAttribute('aria-pressed'), 'true', 'resume the right stage and selected answer');
}

async function toys(page, base, touch, landscape) {
  const routes = [
    ['fire-fly', '#area/english'],
    ['echo-dial', '#area/skills'],
    ['moon-stone', '#area/classroom'],
    ['queens-crown', '#astronomy'],
    ['two-suns', '#physics'],
    ['mirror-comet', 'math.html'],
  ];
  const dialog = page.locator('.ss-dialog[open]');
  const action = name => dialog.locator('[data-ss-action="' + name + '"]');
  const found = [];
  const portrait = page.viewportSize();
  await page.goto(base + '#passport/pocket');
  await page.locator('.st-grid').waitFor();
  assert.equal(await page.locator('[data-secret-replay]').count(), 0, 'new learner has no revealed shelf items');
  async function play(control) {
    await reachable(control, 'reachable toy control');
    await activate(control, touch);
  }
  async function solve(secret) {
    switch (secret.toy) {
      case 'words':
        await play(dialog.getByRole('button', { name: secret.distractor, exact: true }));
        assert.ok((await dialog.getByRole('status').innerText()).trim(), 'feedback on an incorrect word');
        for (const part of secret.parts) await play(dialog.getByRole('button', { name: part, exact: true }));
        break;
      case 'echo':
        await play(action('listen'));
        for (const tone of secret.sequence) await play(dialog.locator('[data-tone="' + tone + '"]'));
        break;
      case 'weigh':
        await play(dialog.locator('[data-grams="1"]'));
        await play(action('undo'));
        for (const grams of [5, 2, 1]) await play(dialog.locator('[data-grams="' + grams + '"]'));
        break;
      case 'stars':
        await play(dialog.locator('[data-star="2"]'));
        assert.equal(await dialog.locator('.ss-charted').count(), 0);
        for (let i = 0; i < secret.points.length; i++) await play(dialog.locator('[data-star="' + i + '"]'));
        break;
      case 'light':
        await play(dialog.locator('[data-channel="red"]'));
        await play(action('check'));
        assert.ok((await dialog.getByRole('status').innerText()).trim(), 'feedback on a single lamp');
        await play(dialog.locator('[data-channel="green"]'));
        await play(action('check'));
        break;
      case 'mirror':
        for (const [row, bits] of secret.pattern.entries()) {
          for (const [offset, mask] of [1, 2].entries()) {
            if (bits & mask) await play(dialog.locator('[data-cell="' + (row * 2 + offset) + '"]'));
          }
        }
        await play(action('check'));
    }
    await page.locator('.ss-dialog[data-secret-stage="discovery"]').waitFor();
    assert.ok((await dialog.innerText()).includes(secret.discovery));
    await reachable(action('replay'), 'replay has an unobstructed target');
    assert.equal(await action('shelf').count(), 0, 'a discovery adds no trip to a collection');
  }
  for (const [id, route] of routes) {
    const secret = secrets.find(item => item.id === id);
    await page.goto(base + route);
    const clue = page.locator('button[data-secret-clue="' + id + '"]');
    const bounds = await reachable(clue, 'discoverable clue on ' + route);
    assert.ok(bounds.width >= 44 && bounds.height >= 44, 'tap area for ' + id);
    const label = await clue.getAttribute('aria-label');
    assert.ok(label && label !== secret.title, 'accessible clue preserves the surprise');
    assert.equal((await page.locator('main').innerText()).includes(secret.title), false);
    assert.equal(await clue.evaluate(el => el.getAnimations({ subtree: true }).some(
      animation => animation.effect.getTiming().iterations === Infinity
    )), false, 'clue respects reduced motion');
    await activate(clue, touch);
    await dialog.getByRole('heading', { name: secret.title }).waitFor();
    assert.equal(await dialog.getAttribute('data-secret-id'), id);
    assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
    if (landscape && found.length % 2 === 1) await page.setViewportSize(landscape);
    if (!touch) await page.emulateMedia({reducedMotion:'no-preference'});
    await solve(secret);
    if (secret.toy === 'stars') {
      const path = dialog.locator('.ss-chart svg polyline');
      assert.equal(await path.count(), secret.points.length - 1, 'one segment connects each actual pair of stars');
      assert.equal(await path.last().getAttribute('points'), secret.points.slice(-2).map(point => point.join(',')).join(' '));
    }
    if (!touch) await page.emulateMedia({reducedMotion:'reduce'});
    found.push(id);
    if (id === 'fire-fly') {
      await play(action('replay'));
      assert.equal(await dialog.getAttribute('data-secret-stage'), 'play');
      assert.equal(await dialog.locator('[data-piece][aria-pressed="true"]').count(), 0);
      await solve(secret);
    }
    if (touch) await play(action('close'));
    else await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.ok(await clue.evaluate(el => document.activeElement === el), 'focus returns to ' + id);
    if (landscape) await page.setViewportSize(portrait);
    const stored = await page.evaluate(key => window.AstroAccounts.load(key)?.found, secretKey);
    assert.deepEqual(stored ?? [], [], 'hidden play never adds a tally or awards stars');
  }
  // Existing learners can still replay the objects saved by older releases.
  await page.evaluate(async () => (await import('./secret-progress.js')).rememberSecret('fire-fly'));
  await page.goto(base + '#passport/pocket');
  const oldToy = page.locator('[data-secret-replay="fire-fly"]');
  await activate(oldToy, touch);
  await dialog.getByRole('heading', { name: secrets.find(item => item.id === 'fire-fly').title }).waitFor();
  await play(action('close'));
  await dialog.waitFor({ state: 'detached' });
  assert.ok(await oldToy.evaluate(el => document.activeElement === el));
  assert.equal(await page.locator('[data-secret-replay]').count(), 1, 'replay an old memory on its original URL');
}

async function libraryHistory(page, base) {
  await page.goto(base + '#games');
  const next = page.locator('[data-turn="1"]');
  await next.tap();
  const visible = page.locator('.st-card:visible');
  async function hrefs() { return visible.evaluateAll(cards => cards.map(card => card.getAttribute('href'))); }
  const secondPage = await hrefs();
  const status = page.locator('.st-pager [aria-live]');
  assert.match(await status.innerText(), /^2\s*\//);
  await visible.first().tap();
  await page.waitForURL(url => url.hash !== '#games');
  await page.goBack();
  await page.locator('[data-library-area]').waitFor();
  assert.deepEqual(await hrefs(), secondPage, 'browser Back returns to the same games');
  await page.reload();
  await page.locator('[data-library-area]').waitFor();
  assert.deepEqual(await hrefs(), secondPage, 'reload retains the library page');
  const portrait = page.viewportSize();
  const selected = visible.last();
  const chosen = await selected.getAttribute('href');
  await selected.tap();
  await page.waitForURL(url => url.hash !== '#games');
  await page.setViewportSize({ width: portrait.height, height: portrait.width });
  await page.goBack();
  await page.locator('[data-library-area]').waitFor();
  await page.locator('.st-card[href="' + chosen + '"]:visible').waitFor();
  await page.setViewportSize(portrait);
  await page.waitForFunction(expected => {
    const cards = Array.from(document.querySelectorAll('.st-card:not([hidden])'), card => card.getAttribute('href'));
    return cards.length === expected.length && cards.every((card, index) => card === expected[index]);
  }, secondPage);
}

async function otherHidingPlaces(page, base, touch) {
  const covers = [
    ['#area/thinking', 'folded-fox'], ['#typing', 'beacon-beat'],
    ['#class-clock', 'tin-whale'], ['#english-words', 'book-worm'],
  ];
  const dialog = page.locator('.ss-dialog[open]');
  async function openAndClose(id) {
    const clue = page.locator('[data-secret-clue="' + id + '"]');
    await reachable(clue, 'reach ' + id);
    await activate(clue, touch);
    await dialog.getByRole('heading', { name: secrets.find(item => item.id === id).title }).waitFor();
    await activate(dialog.locator('[data-ss-action="close"]'), touch);
    await dialog.waitFor({ state: 'detached' });
    assert.ok(await clue.evaluate(el => el === document.activeElement), 'return to the same cover or lab');
  }
  for (const [route, id] of covers) {
    await page.goto(base + route);
    await openAndClose(id);
  }
  for (const [route, param, id] of [
    ['#physics/electric-loop', 'closed', 'orchid-lamp'],
    ['#astronomy/lunar-phases', 'phase', 'lions-sickle'],
  ]) {
    await page.goto(base + route);
    await activate(page.locator('[data-sc="lesson-skip"]:visible').first(), touch);
    const switchAt = value => page.locator('[data-param="closed"][value="' + value + '"]');
    const control = param === 'closed' ? switchAt(1) : page.locator('[data-param="' + param + '"]');
    const clue = page.locator('[data-secret-clue="' + id + '"]');
    for (let i = 0; i < 6 && !(await control.isVisible()); i++) {
      await activate(page.locator('[data-sc="read-next"]:visible').first(), touch);
    }
    await reachable(control, 'exploration control on ' + route);
    if (param === 'closed') {
      const choose = value => touch ? switchAt(value).tap() : switchAt(value).check();
      await choose(0);
      await clue.waitFor({ state: 'hidden' });
      await choose(1);
      assert.ok(await switchAt(1).isChecked());
    } else {
      await clue.waitFor({ state: 'hidden' });
      if (touch) {
        const { width, height } = await control.boundingBox();
        await control.tap({ position: { x: 8 + (width - 16) * 4 / 7, y: height / 2 } });
      } else {
        await control.focus();
        await page.keyboard.press('Home');
        for (let step = 0; step < 4; step++) await page.keyboard.press('ArrowRight');
      }
      assert.equal(await control.inputValue(), '4', 'full moon aligns the engraving');
    }
    await openAndClose(id);
    assert.ok(await control.isVisible(), 'the laboratory stays on its current page');
  }
}

export async function checkDiscoveries(browser, base, profile = {}, landscape) {
  const page = await newSignedInPage(browser, base, {
    viewport: defaultScreen, ...profile, locale: 'he-IL', reducedMotion: 'reduce',
  });
  try {
    const errors = [];
    page.on('pageerror', error => {
      const trace = page.url() + '\n' + (error.stack || error.message);
      errors.push(trace);
      console.error(trace);
    });
    await page.bringToFront();
    await checkCourseReplacement(page, base);
    await courses(page, base, profile.hasTouch, landscape);
    await toys(page, base, profile.hasTouch, landscape);
    await otherHidingPlaces(page, base, profile.hasTouch);
    if (profile.hasTouch) await libraryHistory(page, base);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
