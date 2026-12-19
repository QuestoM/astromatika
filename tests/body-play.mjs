import assert from 'node:assert/strict';
import { tours } from '../body-tours.js';

export async function checkBody(page, base, landscape, fits) {
  const portrait = page.viewportSize();
  const room = page.locator('.ba-shell');
  const tap = selector => room.locator(selector).tap();
  const checkFit = stage => fits(page, 'body · ' + stage, '.ba-shell');
  const step = n => room.locator('.ba-progress[aria-label="שלב ' + n + ' מתוך 4"]').waitFor({state:'attached'});
  const stars = () => page.evaluate(async () => {
    const { academyStars } = await import('./academy-stars.js');
    return academyStars(window.AstroAccounts.load).areas.find(area => area.id === 'body').stars;
  });

  await page.goto(base + '#games');
  await page.locator('[data-library-area]').selectOption('body');
  const entry = page.locator('.flight-tile[data-track=body]');
  await entry.waitFor();
  await fits(page, 'body · filtered games', '.flight-library');
  assert.equal(await page.locator('.flight-tile-art img:visible, .flight-spot-picture img:visible').count(), 1);
  await entry.tap();
  const pin = room.locator('[data-pin=belly]');
  await pin.waitFor();
  await checkFit('atlas');
  await tap('[data-oxygen]');
  const field = room.locator('.bo-field');
  await field.waitFor();
  await checkFit('oxygen delivery');
  await tap('[data-course]');
  assert.equal(await room.locator('[data-level]:disabled').count(),9);
  await tap('[data-level="0"]');
  await tap('.bo-lit');
  await field.press('ArrowRight');
  assert.equal(await room.locator('.bo-here').getAttribute('data-site'),'2');
  await tap('[data-bo=undo]');
  assert.equal(await room.locator('.bo-here').getAttribute('data-site'),'1');
  const finishGuided = async () => {
    await field.evaluate(board => {
      for(let i=0;i<20&&board.querySelector('.bo-lit');i++)board.querySelector('.bo-lit').click();
    });
    await room.locator('[data-bo=continue]').waitFor();
  };
  const route = () => field.locator('.bo-site').evaluateAll(sites=>sites.map(site=>site.dataset.site+site.textContent));
  const oxygen = () => page.evaluate(()=>window.AstroAccounts.load('astromatika.body.v1').oxygen);
  const maps = [await route()];
  await finishGuided();
  const unlock = await oxygen();
  assert.equal(unlock.cleared,1);
  await checkFit('optional oxygen practice');
  for(const size of [landscape,portrait]){
    await page.setViewportSize(size);
    await tap('[data-bo=practice]');
    assert.equal(await room.locator('[data-type]').textContent(),'תרגול נוסף');
    const layout=await route();
    for(const previous of maps) assert.notDeepEqual(layout,previous);
    maps.push(layout);
    await finishGuided();
    assert.deepEqual(await oxygen(),unlock);
    assert.equal(await stars(),0);
    await checkFit('practice complete');
  }
  await tap('[data-bo=continue]');
  assert.match(await room.locator('.bo-tag b').textContent(),/משלוח 2 מתוך/);
  await tap('header [data-back]');
  await pin.waitFor();
  // The resume label must not squeeze the atlas until pins hit the edges.
  await checkFit('return from oxygen practice');
  assert.ok(await room.locator('.ba-space').evaluate(el=>el.clientHeight>=140));
  const top = await pin.evaluate(el => parseFloat(el.style.top));
  await tap('[data-tool=in]');
  await page.waitForFunction(y => parseFloat(document.querySelector('[data-pin=belly]').style.top) < y - 1, top);
  await tap('[data-tool=reset]');
  await tap('[data-layer=nerves]');
  await room.locator('[data-layer=nerves][aria-pressed=true]').waitFor();
  await pin.tap();
  assert.equal(await pin.getAttribute('aria-pressed'), 'true');
  await room.locator('[data-layer=organs][aria-pressed=true]').waitFor();
  await checkFit('organ');

  const tour = tours.find(t => t.id === 'digestion');
  await tap('[data-tour=digestion]');
  await step(1);
  assert.equal(new URL(page.url()).hash, '#body/digestion');
  const slider = room.getByRole('slider');
  const picture = room.locator('.ba-sim svg').first();
  const before = await picture.innerHTML();
  await tap('[data-moment="1"]');
  assert.equal(await slider.inputValue(), '100');
  assert.equal(await room.locator('[data-moment="1"]').getAttribute('aria-pressed'), 'true');
  assert.notEqual(await picture.innerHTML(), before);
  await tap('[data-moment="0"]');
  assert.equal(await picture.innerHTML(), before);
  const stage = await room.locator('.ba-sim').boundingBox();
  const x = stage.x + stage.width*.2, y = stage.y + stage.height*.5;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + stage.width*.3, y, {steps:4});
  await page.mouse.up();
  assert.ok(Math.abs(Number(await slider.inputValue()) - 46) < 2);
  await tap('[data-moment="0"]');
  await slider.tap();
  const frame = await slider.inputValue();
  assert.ok(Number(frame) > 0 && Number(frame) < 100);
  assert.notEqual(await picture.innerHTML(), before);
  await tap('[data-swap]');
  await pin.waitFor();
  await tap('[data-swap]');
  assert.equal(await slider.inputValue(), frame);
  await slider.press('End');
  assert.ok((await slider.getAttribute('aria-valuetext')).includes(tour.to));
  await tap('[data-next]');
  await step(2);
  assert.equal(await room.locator('.ba-task').count(), 0);
  await tap('[data-prev]');
  await step(1);
  await page.reload();
  await step(2);
  assert.equal(await slider.inputValue(), '50');

  await page.setViewportSize(landscape);
  await checkFit('resumed step');
  await tap('[data-next]');
  await step(3);
  await tap('[data-film]');
  await checkFit('film editor');
  await tap('[data-shot="2"]');
  await room.locator('.bf-miss').waitFor();
  for(const n of [0,1,2])await tap('[data-shot="'+n+'"]');
  assert.equal(await room.locator('[data-play-film]').textContent(),'לצפות ברצף');
  await tap('[data-shot="0"]');
  await step(3);
  await tap('[data-next]');
  await step(4);
  const {answer, choices, retry, why} = tour.quiz;
  const choice = i => '[data-choice="' + i + '"]';
  const wrong = choice((answer + 1) % choices.length);
  await tap(wrong);
  await room.locator(wrong + ':disabled').waitFor();
  assert.ok((await room.locator('.ba-retry').textContent()).includes(retry));
  assert.equal(await stars(), 0);
  await checkFit('retry');
  await tap(choice(answer));
  await room.locator('.ba-win').waitFor();
  assert.ok((await room.locator('.ba-why').textContent()).includes(why));
  assert.equal(await stars(), 1);
  await checkFit('solved');

  await page.setViewportSize(portrait);
  await tap('[data-again]');
  for (let n = 1; n <= 3; n++) {
    await step(n);
    await tap('[data-next]');
  }
  await step(4);
  await tap(choice(answer));
  await room.locator('.ba-win').waitFor();
  assert.equal(await stars(), 1);
  await tap('.ba-next[data-back]');

  const questions = () => room.locator('.ba-book [data-tour]:visible').evaluateAll(items => items.map(b => b.dataset.tour));
  await tap('[data-pin=skin]');
  assert.equal(await room.getAttribute('data-mode'), 'organ');
  for (const keyboard of [false, true]) {
    for (const direction of [1, -1]) {
      const arrow = room.locator('[data-pair="' + direction + '"]');
      if (keyboard) {
        await arrow.press('Enter');
        assert.ok(await arrow.evaluate(button => button === document.activeElement));
      } else await arrow.tap();
      assert.deepEqual(await questions(), direction === 1 ? ['dry', 'flake'] : ['itch', 'sweat']);
    }
  }
  await tap('[data-pair="1"]');
  await checkFit('more skin questions');
  await tap('[data-tour=dry]');
  await step(1);
  assert.equal(new URL(page.url()).hash, '#body/dry');
  assert.equal(await slider.getAttribute('aria-label'), tours.find(t => t.id === 'dry').action);
  await checkFit('skin tour');
  await tap('header [data-back]');
  await room.locator('[data-pin=skin]').waitFor();
  assert.equal(new URL(page.url()).hash, '#body');
  assert.equal(await stars(), 1);

  await tap('[data-directory]');
  const firstTour = room.locator('.ba-grid [data-tour]').first();
  const initial = await firstTour.getAttribute('data-tour');
  await tap('[data-page="1"]');
  await checkFit('directory');
  const selected = await firstTour.getAttribute('data-tour');
  assert.notEqual(selected, initial);
  await firstTour.tap();
  await step(1);
  assert.equal(new URL(page.url()).hash, '#body/' + selected);
  await checkFit('second tour');
}
