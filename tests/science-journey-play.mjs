// Follow real chapter and topic links and return to an unfinished experiment.
import assert from 'node:assert/strict';
import { physicsLevels } from '../physics-progression.js';
import { science } from '../science-tracks.js';
import { newSignedInPage } from './signed-in-fixture.mjs';

export async function checkScienceJourneys(browser, base, device = {}) {
  const page = await newSignedInPage(browser, base, {
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
    ...device,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const atlas = page.locator('.sc-map');
  const launch = atlas.locator('[data-journey-launch]');
  const chapters = atlas.locator('[data-chapter]');
  const station = (id) => atlas.locator('[data-station="' + id + '"]');
  async function follow(control) {
    await control.waitFor({ state: 'visible' });
    if (device.hasTouch) await control.tap();
    else await control.press('Enter');
  }
  async function followLink(control, hash) {
    await control.waitFor();
    assert.equal(await control.getAttribute('href'), hash);
    const previousMap = await atlas.elementHandle();
    try {
      await follow(control);
      await page.waitForURL((url) => url.hash === hash);
      // The first chapter and its parent can show the same selected pin.
      // Read the new map only after the outgoing screen has been replaced.
      await page.waitForFunction((map) => !map.isConnected, previousMap);
    } finally {
      await previousMap.dispose();
    }
  }
  async function openMap(area) {
    await page.goto(base + '#' + area + '/map');
    await atlas.locator('[data-chapter][href="#' + area + '/map/1"]').waitFor();
    await launch.waitFor();
  }
  async function afterLayout() {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }
  async function visibleLaunch() {
    const primary = atlas.locator('[data-journey-launch], [data-journey-unlock]');
    await primary.waitFor();
    await afterLayout();
    assert.equal(await primary.count(), 1);
    const layout = await primary.evaluate((el) => {
      const r = el.getBoundingClientRect(),
        viewport = window.visualViewport;
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const map = el.closest('.sc-map');
      const secret = map.querySelector('[data-secret-clue]').getBoundingClientRect();
      const stations = map.querySelector('[data-journey-stations]').getBoundingClientRect();
      return {
        box: [r.x, r.y, r.right, r.bottom],
        viewport: [viewport.width, viewport.height],
        hit: el.contains(hit),
        label: el.textContent.trim(),
        secretOverStations:
          secret.left < stations.right &&
          secret.right > stations.left &&
          secret.top < stations.bottom &&
          secret.bottom > stations.top,
      };
    });
    const [x, y, right, bottom] = layout.box;
    assert.ok(
      x >= -1 &&
        y >= -1 &&
        right <= layout.viewport[0] + 1 &&
        bottom <= layout.viewport[1] + 1 &&
        layout.hit &&
        !layout.secretOverStations &&
        layout.label,
      JSON.stringify(layout),
    );
  }
  async function readStationList(expected) {
    await station(expected[0]).waitFor();
    await afterLayout();
    const ids = [],
      next = atlas.locator('[data-sc="map-next"]');
    for (let i = 0; i < expected.length; i++) {
      const visible = await atlas
        .locator('[data-station]:visible')
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.station));
      assert.ok(
        visible.length && !ids.includes(visible[0]),
        'The station pager advances. Previously seen ' +
          ids.join(',') +
          ' then ' +
          visible.join(','),
      );
      ids.push(...visible);
      if (!(await next.isVisible()) || !(await next.isEnabled())) break;
      await follow(next);
      await station(visible[0]).waitFor({ state: 'hidden' });
    }
    assert.deepEqual(
      ids,
      expected,
      'Every station can be reached on the visible pages, in chapter order',
    );
  }
  async function inspectChapter(area, number, expected) {
    await followLink(
      atlas.locator('[data-chapter="' + number + '"]'),
      '#' + area + '/map/' + number,
    );
    await atlas.locator('[data-chapter="' + number + '"][aria-current=step]').waitFor();
    await visibleLaunch();
    const selected = atlas.locator('[data-chapter][aria-current=step]');
    assert.equal(await selected.getAttribute('data-chapter'), String(number));
    if ((await selected.getAttribute('data-open')) === 'false') {
      assert.equal(await launch.count(), 0, 'A preview never launches a locked experiment');
      assert.equal(await atlas.locator('[data-journey-unlock]').getAttribute('href'), '#physics/map/1');
    } else {
      const featured = await launch.getAttribute('data-station-id');
      assert.ok(expected.includes(featured), 'The suggested experiment belongs to this open chapter');
    }
    await followLink(
      atlas.locator('[data-journey-stations]'),
      '#' + area + '/map/' + number + '/stations',
    );
    await readStationList(expected);
  }
  try {
    for (const area of ['physics', 'astronomy']) {
      const meta = science[area],
        groups = area === 'physics' ? physicsLevels : meta.groups;
      await openMap(area);
      await visibleLaunch();
      const artwork = await atlas.locator('.voy-terrain').evaluate(async (terrain, area) => {
        const url = new URL('./assets/journeys/' + area + '-atlas.webp', location.href).href;
        const image = new Image();
        image.src = url;
        await image.decode();
        return getComputedStyle(terrain).backgroundImage.includes(url) && image.naturalWidth > 0;
      }, area);
      assert.ok(artwork, 'The illustrated ' + area + ' map loads from its normal entry point');
      assert.equal(await launch.getAttribute('data-station-id'), meta.first);
      const chapterLinks = await chapters.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('href')),
      );
      assert.deepEqual(
        [...new Set(chapterLinks)].sort(),
        groups.map((_, i) => '#' + area + '/map/' + (i + 1)).sort(),
      );
      // The concise entrance still brings the full catalogue within reach.
      if (!device.hasTouch) {
        for (const [index, group] of groups.entries()) {
          if (index === 1) continue;
          await inspectChapter(area, index + 1, group.ids);
          await openMap(area);
        }
      }
      await inspectChapter(area, 2, groups[1].ids);
      await page.reload();
      const first = station(groups[1].ids[0]);
      if (area === 'physics') {
        assert.equal(await first.getAttribute('aria-disabled'), 'true');
        assert.equal(await first.getAttribute('href'), null);
        await page.goto(base + '#physics/' + groups[1].ids[0]);
        await page.locator('.sc-app[data-phase=locked]').waitFor();
        assert.equal(
          await page.evaluate(
            () => window.AstroAccounts.load('astromatika.physics.v1')?.scenes?.['free-fall'],
          ),
          undefined,
        );
      } else {
        await follow(first);
        await page.locator('.sc-app[data-phase=lesson-intro]').waitFor();
        await follow(page.locator('[data-sc=lesson-start]:visible'));
        await page.locator('.sc-app[data-phase=lesson-landmark]').waitFor();
        await openMap(area);
        assert.equal(await launch.getAttribute('data-station-id'), groups[1].ids[0]);
        await follow(launch);
        await page.locator('.sc-app[data-phase=lesson-landmark]').waitFor();
      }
      await openMap(area);
      await followLink(atlas.locator('a[href="#' + area + '/topics"]'), '#' + area + '/topics');
      const topic = atlas.locator('[data-journey-topic="1"]');
      await followLink(topic, '#' + area + '/topics/1');
      await readStationList(meta.groups[0].ids);
      await page.goBack();
      await topic.waitFor();
      await page.goBack();
      await visibleLaunch();
    }
    // The long road shows one stop in focus, its invitation and a way to the
    // next one. No sign covers a stop, an arrow or the way in.
    const usual = page.viewportSize();
    for (const [width, height] of device.hasTouch ? [[390, 844], [320, 568], [844, 390], [568, 320]] : [[1440, 900], [1280, 650]]) {
      await page.setViewportSize({ width, height });
      await page.goto(base + '#physics/map');
      await page.goto(base + '#physics/map/trail');
      const trail = page.locator('.tr-map');
      const place = trail.locator('.tr-steps bdi');
      await trail.locator('.tr-cta [data-journey-launch]').waitFor();
      const covered = () => trail.evaluate((map) => {
        const road = map.querySelector('.tr-window').getBoundingClientRect();
        return [...map.querySelectorAll('.tr-pin, .tr-steps button, .tr-cta > *, .tr-home, .tr-chapters button')].filter((el) => {
          const r = el.getBoundingClientRect();
          if (!r.width || el.matches('.tr-pin') && (r.left < road.left || r.right > road.right)) return false;
          return [[.5, .5], [.15, .5], [.85, .5], [.5, .12], [.5, .88]].some(([x, y]) =>
            !el.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)));
        }).map((el) => el.className + ' ' + el.textContent.trim());
      });
      await afterLayout();
      assert.deepEqual(await covered(), [], width + 'x' + height);
      assert.equal(await place.innerText(), '1 / 30');
      const forward = trail.locator('[data-stop-shift="1"]');
      for (let stop = 2; stop <= physicsLevels[0].ids.length + 1; stop++) await follow(forward);
      const closed = physicsLevels[1].ids[0];
      await trail.locator('[data-stop="' + closed + '"][aria-pressed=true]').waitFor();
      await afterLayout();
      assert.deepEqual(await covered(), [], width + 'x' + height + ' a locked stop');
      assert.equal(await trail.locator('[data-journey-launch]').count(), 0, 'a locked stop offers no way in');
      await follow(trail.locator('.tr-cta [data-go-home]'));
      await trail.locator('.tr-cta [data-journey-launch][data-station-id="' + science.physics.first + '"]').waitFor();
      assert.equal(await place.innerText(), '1 / 30');
    }
    await page.setViewportSize(usual);
    // Exercise the same hash router, keyboard/touch controls and map layout a larger release uses.
    await openMap('physics');
    await page.evaluate(async () => {
      const {physicsLevels} = await import('./physics-progression.js');
      const {science} = await import('./science-tracks.js');
      const originals = await science.physics.load();
      const extra = [];
      for (let n = physicsLevels.length + 1; n <= 37; n++) {
        const id = 'fixture-' + n;
        physicsLevels.push({title:'פרק ' + n, seals:25, ids:[id]});
        extra.push({...originals[0], id});
      }
      science.physics.load = async () => [...originals, ...extra];
      location.hash = '#physics/map/6';
    });
    const lastSpread = atlas.locator('.voy-spread-nav a[rel=next]');
    for (const chapter of [7,13,19,25,31,37]) {
      await followLink(lastSpread, '#physics/map/' + chapter);
      await visibleLaunch();
      assert.ok(await chapters.count() <= 6);
    }
    assert.equal(await lastSpread.count(), 0);
    await followLink(atlas.locator('.voy-spread-nav a[rel=prev]'), '#physics/map/31');
    await atlas.locator('[data-chapter="31"][aria-current=step]').waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
