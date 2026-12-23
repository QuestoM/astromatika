import assert from 'node:assert/strict';
import { newSignedInPage } from './signed-in-fixture.mjs';

const key = id => 'astromatika.' + id + '.v1';
const slot = (assisted, proofs = []) => ({seed:4, at:1, assisted, solved:true, proofs});
// One finished round, one round with help, and activity in most subjects.
const saved = {
  [key('mind')]:{slots:{'fold/1':slot(false, [[2,'a'.repeat(64)], [4,'b'.repeat(64)]]), 'fold/2':slot(true)}},
  [key('progress')]:{version:1, missions:4, xp:40, completed:{'0-0':true}, drafts:{}, awards:{}},
  [key('body')]:{tours:{itch:4}, last:{id:'itch', at:1}},
  [key('typing')]:{version:1, completed:1, level:0, passed:[0], practiced:[0,1], selected:1, best:{}, weak:{}, checks:[], hints:true},
  [key('research')]:{version:1, draws:{}, revisits:{}, pairs:{}, scenes:{}, skills:{}, due:{'quant/rate':{level:1, group:'g', after:3, misses:1}},
    taught:{}, runs:{}, last:{}, stats:{quant:{rounds:2, best:3, bestCorrect:4}, logic:{rounds:3, best:4, bestCorrect:5}}, tick:9, answers:25},
};

const room = page => page.evaluate(() => {
  const cards = [...document.querySelectorAll('.pr-page .st-card')].filter(card => !card.hidden);
  return {
    document:[document.scrollingElement.scrollWidth - innerWidth, document.scrollingElement.scrollHeight - innerHeight],
    clipped:cards.filter(card => card.scrollHeight > card.clientHeight + 1 || [...card.querySelectorAll('div,p,h3')].some(part => part.scrollHeight > part.clientHeight + 2))
      .map(card => card.querySelector('h3').textContent),
    small:cards.flatMap(card => [...card.querySelectorAll('p,dd,dt')]).filter(part => parseFloat(getComputedStyle(part).fontSize) < 13).length,
  };
});

// The cards are shared out again when the title, the fonts and the window settle. A page read
// before that can hold a different number of cards than the one the next press turns.
const settled = page => page.evaluate(async () => {
  await document.fonts.ready;
  const look = () => document.querySelector('.pr-page .st-grid').clientHeight + ' ' + document.querySelector('.st-pager span').textContent +
    ' ' + [...document.querySelectorAll('.pr-page .st-card')].map(card => card.hidden ? 0 : card.offsetHeight);
  for (let last = '', still = 0, frames = 0; still < 3 && frames < 240; frames++) {
    await new Promise(done => requestAnimationFrame(done));
    const now = look();
    still = now === last ? still + 1 : 0;
    last = now;
  }
});

// How the cards are shared out now. Every page of one walk has to be read under the same answer.
const shape = page => page.evaluate(() => {
  const grid = document.querySelector('.pr-page .st-grid');
  return grid.style.getPropertyValue('--cols') + ' by ' + grid.style.getPropertyValue('--rows');
});

async function readAll(page) {
  const next = page.locator('.st-pager [data-turn="1"]'), back = page.locator('.st-pager [data-turn="-1"]');
  const ended = async button => !await button.isVisible() || await button.getAttribute('aria-disabled') === 'true';
  for (let walk = 0; ; walk++) {
    assert.ok(walk < 6, 'the pages keep being shared out anew');
    await settled(page);
    while (!await ended(back)) await back.click();
    const titles = [], shared = await shape(page);
    for (;;) {
      const seen = await room(page);
      assert.ok(seen.document[0] <= 1 && seen.document[1] <= 1, 'the page stays inside the window: ' + seen.document);
      assert.deepEqual(seen.clipped, [], 'every card shows all its text');
      assert.equal(seen.small, 0);
      titles.push(...await page.locator('.pr-page .st-card:visible h3').allTextContents());
      // The window settled in the middle of the walk and the pages changed: read them again.
      if (await shape(page) !== shared) break;
      if (await ended(next)) return titles;
      await next.click();
      if (await shape(page) !== shared) break;
    }
  }
}

export async function checkParents(browser, base, options = {viewport:{width:1280, height:720}}) {
  const page = await newSignedInPage(browser, base, options), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // A computer whose only Hebrew voice lives on the network: whatever the page hands to it leaves the house.
  await page.addInitScript(() => {
    window.heardByDevice = [];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, 'speechSynthesis', {configurable:true, value:{
      getVoices:() => [{lang:'he-IL', name:'Network voice', localService:false, default:true, voiceURI:'network'}],
      speak:said => { window.heardByDevice.push(said.text); setTimeout(() => said.onend?.({}), 20); },
      cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, speaking:false, pending:false}});
  });
  try {
    await page.goto(base + '#parents');
    const start = page.getByRole('link', {name:'למסלול של היום'});
    await start.waitFor();
    assert.equal(await page.title(), 'משחוק · דף להורים');
    await page.evaluate(docs => { for (const [name, value] of Object.entries(docs)) AstroAccounts.save(name, value); }, saved);
    await page.getByRole('link', {name:'איך זה עובד'}).click();
    await page.locator('.pr-fact').first().waitFor();
    const facts = await readAll(page);
    assert.equal(facts.length, 6, facts.join(' | '));
    assert.equal(await page.locator('a[href="tel:+972522313366"]').count(), 1);
    await page.getByRole('link', {name:'מה היא לומדת'}).click();
    await page.locator('.pr-game').first().waitFor();
    const games = await readAll(page);
    assert.equal(new Set(games).size, 6, games.join());
    assert.equal(await page.locator('.pr-head h1').textContent(), 'להורים של ' + await page.evaluate(() => AstroAccounts.status().user.name));
    // The printed page holds every game, including the ones on other pages.
    await page.evaluate(() => { window.print = () => { document.documentElement.dataset.printed = 'yes'; }; });
    await page.getByRole('button', {name:'להדפסה'}).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.printed), 'yes');
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('.pr-game:visible').count(), 6);
    assert.equal(await page.locator('academy-header:visible').count(), 0);
    await page.emulateMedia({media:'screen'});
    // The listen button reads a fixed description: never her name and never a line of her record.
    const name = await page.evaluate(() => AstroAccounts.status().user.name);
    const record = await page.locator('.pr-game dd').allTextContents();
    for (const section of ['', '/how']) {
      await page.goto(base + '#parents' + section);
      await page.locator('.pr-page .st-card:visible').first().waitFor();
      await page.evaluate(() => { window.heardByDevice.length = 0; });
      await page.locator('academy-voice .av-play').click();
      await page.getByRole('button', {name:'הקראה בקול המכשיר'}).click();
      await page.waitForFunction(() => window.heardByDevice.length > 0);
      const heard = (await page.evaluate(() => window.heardByDevice)).join(' ');
      assert.match(heard, section ? /מה שמור בחשבון/ : /^דף להורים\./);
      assert.ok(record.length > 5 && !heard.includes(name) && record.every(line => !heard.includes(line)), 'her record was handed to the voice: ' + heard);
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
