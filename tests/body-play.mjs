import assert from 'node:assert/strict';
import { boardFor, guide } from '../body-oxygen.js';
import { tours } from '../body-tours.js';
import { newSignedInPage } from './signed-in-fixture.mjs';

// With reduced motion the shell gives every size a transition of .01ms, and a
// turned phone needs a few frames to reach the new height.
async function turn(page, size) {
  await page.setViewportSize(size);
  await page.waitForFunction(() => !document.getAnimations().some(move => move instanceof CSSTransition));
}

// iOS 15 knows neither @container nor the units that go with it. Take both out
// of the stylesheet on its way, and look for the same room on both sides.
async function checkOlderPhone(browser, base, sizes, fits) {
  const page = await newSignedInPage(browser, base, {viewport:sizes[0], hasTouch:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(12_000);
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...rule) => !/container/.test(rule.join()) && supports(...rule);
  });
  await page.route('**/body*.css', async route => {
    if (route.request().resourceType() !== 'stylesheet') return route.continue();
    const response = await route.fetch();
    await route.fulfill({response, body:(await response.text())
      .replace(/@container [^{]+/g, '@supports (display:nothing)')
      .replace(/@supports not \(container-type: ?size\)/g, '@supports (display:grid)')
      .replace(/container:\w+\/size/g, 'order:0')
      .replace(/cq([wh])\b/g, 'none$1')});
  });
  const room = page.locator('.ba[data-measured]');
  const both = async stage => {
    for (const size of sizes) {
      await turn(page, size);
      await fits(page, 'body on an older phone · ' + stage, '.ba-shell');
    }
  };
  try {
    await page.goto(base + '#body');
    await room.waitFor();
    for (const size of sizes) {
      await turn(page, size);
      await page.waitForFunction(namesApart);
    }
    await both('atlas');
    await room.locator('[data-pin=skin]').tap();
    await both('organ');
    await room.locator('[data-directory]').tap();
    await both('subjects');
    await page.goto(base + '#body/digestion');
    await room.locator('[data-next]').waitFor();
    await both('tour');
    for (let i = 0; i < 3; i++) await room.locator('[data-next]').tap();
    const {answer, choices} = tours.find(t => t.id === 'digestion').quiz;
    await room.locator('[data-choice="' + (answer + 1) % choices.length + '"]').tap();
    await both('retry');
    await room.locator('[data-choice="' + answer + '"]').tap();
    await room.locator('.ba-win').waitFor();
    await both('solved');
    await page.goto(base + '#body/oxygen');
    await room.locator('.bo-field').waitFor();
    await both('oxygen delivery');
  } finally { await page.close(); }
}

// All twelve names are on the screen and none of them touches another.
const namesApart = () => {
  const names = [...document.querySelectorAll('[data-pin]')].map(name => name.getBoundingClientRect());
  return names.length === 12 && names.every((a, i) => a.width && names.slice(i + 1).every(b =>
    Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom) > 1));
};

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
  const models = [];
  page.on('request', request => {
    const file = /body-model-\w+\.bin/.exec(request.url());
    if (file) models.push(file[0]);
  });

  await page.goto(base + '#games');
  await page.locator('[data-library-area]').selectOption('body');
  const entry = page.locator('.flight-tile[data-track=body]');
  await entry.waitFor();
  await fits(page, 'body · filtered games', '.flight-library');
  assert.equal(await page.locator('.flight-tile-art img:visible, .flight-spot-picture img:visible').count(), 1);

  // The room opens and every organ answers while the detailed model is away.
  const files = '**/assets/body-model-*.bin';
  await page.route(files, route => route.abort());
  await entry.tap();
  const pin = room.locator('[data-pin=belly]');
  await pin.waitFor();
  const notice = room.locator('.body-wait');
  await room.locator('.body-wait[data-state=failed]').waitFor();
  assert.deepEqual(models, ['body-model-organs.bin']);
  for (const size of [landscape, portrait]) {
    await turn(page, size);
    await checkFit('atlas without its detailed model');
    assert.equal(await room.locator('[data-pin]:visible').count(), 12);
    // The source and the licence of the model are always one tap away.
    assert.equal(await room.locator('[data-model-info]:visible').count(), 1);
  }
  await tap('[data-pin=heart]');
  await room.locator('[data-pin=heart][aria-pressed=true]').waitFor();
  assert.equal(await room.locator('.ba-book [data-tour]').count(), 2);
  await page.unroute(files);
  await notice.getByRole('button').tap();
  await notice.waitFor({state:'hidden'});
  assert.deepEqual(models, ['body-model-organs.bin', 'body-model-organs.bin']);
  await tap('header [data-back]');
  await pin.waitFor();
  // The enlarged view gives the figure more height and keeps the names apart.
  for (const size of [landscape, portrait]) {
    await turn(page, size);
    await checkFit('atlas');
    const beside = await room.locator('.ba-space').evaluate(el => el.clientHeight);
    await tap('[data-enlarge]');
    await room.locator('.ba-book').waitFor({state:'hidden'});
    await page.waitForFunction(least => document.querySelector('.ba-space').clientHeight > least, beside);
    await page.waitForFunction(namesApart);
    await checkFit('enlarged atlas');
    await page.keyboard.press('Escape');
    await room.locator('.ba-book').waitFor();
  }

  await tap('[data-oxygen]');
  const field = room.locator('.bo-field');
  await field.waitFor();
  await checkFit('oxygen delivery');
  await tap('[data-course]');
  assert.equal(await room.locator('[data-level]:disabled').count(),9);
  await checkFit('oxygen course');
  await tap('[data-level="0"]');
  const here = () => room.locator('.bo-here').getAttribute('data-site');
  const reached = () => room.locator('.bo-stops .is-in').count();
  await tap('.bo-lit');
  await field.press('ArrowRight');
  assert.equal(await here(),'2');
  await tap('[data-bo=undo]');
  assert.equal(await here(),'1');
  // The station at the end of a free line is one tap away.
  assert.equal(await reached(),1);
  await tap('[data-site="4"]');
  assert.equal(await here(),'4');
  assert.equal(await reached(),2);
  // An arrow that points off the board does nothing.
  await field.press('ArrowRight');
  await field.press('ArrowUp');
  assert.equal(await here(),'4');
  assert.equal(await room.locator('.bo-no').count(),0);
  // A spot out of reach answers under the finger, and the cell stays put.
  await tap('[data-site="15"]');
  await room.locator('.bo-no[data-site="15"]').waitFor();
  assert.equal(await here(),'4');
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
    await turn(page, size);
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
  await finishGuided();
  await tap('[data-bo=continue]');
  // On her own route nothing points ahead. A hint leads as far as the next
  // stop, and the delivery that used it opens a fresh map instead of a level.
  assert.match(await room.locator('.bo-tag b').textContent(),/משלוח 3 מתוך/);
  assert.equal(await room.locator('.bo-lit, .bo-ahead').count(),0);
  assert.equal(await room.locator('.bo-stops .bo-unseen').count(),4);
  await checkFit('independent delivery');
  await tap('[data-bo=clue]');
  const [,,, stop] = guide(boardFor(2),[boardFor(2).stops[0]]);
  assert.equal(boardFor(2).stops[1],stop);
  for(let left=4;left;left--){
    assert.equal(await room.locator('.bo-lit').count(),1);
    await tap('.bo-lit');
  }
  assert.equal(await here(),String(stop));
  assert.equal(await room.locator('.bo-lit').count(),0);
  assert.equal(await reached(),2);
  assert.equal(await room.locator('[data-type]').textContent(),'אימון עם רמז');
  const way = guide(boardFor(2),(await oxygen()).trail);
  await field.evaluate((board,way)=>way.forEach(n=>board.querySelector('[data-site="'+n+'"]').click()),way);
  await room.locator('[data-bo=continue]').waitFor();
  const {cleared,variant,help} = await oxygen();
  assert.deepEqual({cleared,variant,help},{cleared:2,variant:1,help:false});
  await checkFit('assisted delivery');
  await tap('header [data-back]');
  await pin.waitFor();
  // The resume label must not squeeze the atlas until pins hit the edges.
  await checkFit('return from oxygen practice');
  assert.ok(await room.locator('.ba-space').evaluate(el=>el.clientHeight>=140));
  assert.match(await room.locator('.ba-special.is-main').textContent(),/משלוח 3 מתוך/);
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
  models.length = 0;
  await page.reload();
  await step(2);
  assert.equal(await slider.inputValue(), '50');

  await turn(page, landscape);
  await checkFit('resumed step');
  await tap('[data-next]');
  await step(3);
  await tap('[data-film]');
  await checkFit('film editor');
  await tap('[data-shot="2"]');
  await room.locator('.bf-miss').waitFor();
  for(const n of [0,1,2])await tap('[data-shot="'+n+'"]');
  assert.equal(await room.locator('[data-play-film]').textContent(),'לצפות ברצף');
  assert.deepEqual(await room.locator('[data-shot]').evaluateAll(shots=>shots.map(shot=>shot.dataset.shot)),['0','1','2']);
  await tap('[data-shot="0"]');
  await step(3);
  await tap('[data-next]');
  await step(4);
  const {answer, ask, choices, retry, why} = tour.quiz;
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
  // The question and the answer she found stay beside the explanation.
  assert.equal(await room.locator('.ba-proof span').textContent(), ask);
  assert.equal(await room.locator('.ba-proof strong').textContent(), choices[answer]);
  assert.equal(await stars(), 1);
  assert.notEqual(await room.locator('.ba-card.is-main').getAttribute('data-tour'), tour.id);
  await checkFit('solved');

  await turn(page, portrait);
  await tap('[data-again]');
  for (let n = 1; n <= 3; n++) {
    await step(n);
    await tap('[data-next]');
  }
  await step(4);
  await checkFit('question');
  // An answer on a small phone is as tall as a fingertip.
  assert.ok(await room.locator('[data-choice]').evaluateAll(answers => answers.every(el => el.offsetHeight >= 44)));
  await page.keyboard.press(String(answer + 1));
  await room.locator('.ba-win').waitFor();
  assert.equal(await stars(), 1);
  await checkFit('solved again');
  // A tour needs no model, so nothing was downloaded for it.
  assert.deepEqual(models, []);
  await tap('.ba-book [data-back]');
  await room.locator('[data-pin=belly][data-found]').waitFor();
  assert.match(await pin.getAttribute('aria-label'), /1 מתוך 3/);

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

  // The directory starts with the subjects, and each step back retraces it.
  await tap('[data-directory]');
  assert.equal(await room.locator('[data-topic]').count(), 7);
  await checkFit('subjects');
  await tap('[data-topic="3"]');
  const solved = room.locator('.ba-grid [data-tour=digestion]');
  assert.ok((await solved.textContent()).includes(tour.takeaway));
  const firstTour = room.locator('.ba-grid [data-tour]').first();
  const initial = await firstTour.getAttribute('data-tour');
  await tap('[data-page="1"]');
  assert.ok(await room.locator('[data-page="1"]').evaluate(button => button === document.activeElement));
  await checkFit('directory');
  const selected = await firstTour.getAttribute('data-tour');
  assert.notEqual(selected, initial);
  await tap('header [data-back]');
  assert.equal(await room.locator('[data-topic]').count(), 7);
  await tap('[data-topic="4"]');
  assert.equal(await firstTour.getAttribute('data-tour'), selected);
  await firstTour.tap();
  await step(1);
  assert.equal(new URL(page.url()).hash, '#body/' + selected);
  await checkFit('second tour');
  await checkOlderPhone(page.context().browser(), base, [portrait, landscape], fits);
}
