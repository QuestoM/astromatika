import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { facts } from '../knowledge-bank.js';
import { cases, timelines, knowledgeGuideLines } from '../knowledge-games.js';
import { spokenChoices } from '../spoken-choices.js';
import { topics } from '../knowledge-meta.js';
import { everyday, places } from '../knowledge-everyday.js';
import { knowledgeKey } from '../knowledge-progress.js';

const shortScreens = [{ width: 320, height: 480 }, { width: 568, height: 320 }];
const longest = (items, content) => items.reduce((a, b) => content(a).length >= content(b).length ? a : b);

// The geometry of a button alone does not reveal a paragraph painted over it, or text
// clipped by an ancestor. Test the painted text lines and hit-test the controls in place.
async function readable(room, label) {
  // WebKit updates its visual viewport, the font metrics and the ResizeObserver in
  // separate frames. A lasting overflow fails even when the page-turn buttons exist.
  await room.page().waitForFunction(() => {
    const windowBox = document.querySelector('.kn-room .kn-window');
    return !windowBox || windowBox.querySelector('.kn-passage').getBoundingClientRect().height <= windowBox.clientHeight + 1;
  }, null, { timeout: 5000 }).catch(() => assert.fail('unfitted reading sheet · ' + label));
  const inspect = () => room.evaluate(async root => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const problems = [];
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const right = left + (viewport?.width || innerWidth), bottom = top + (viewport?.height || innerHeight);
    const describe = el => (el.getAttribute('aria-label') || el.textContent.trim() || el.className).slice(0, 52);
    for (const control of root.querySelectorAll('a,button,select')) {
      const r = control.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.left < left - 1 || r.top < top - 1 || r.right > right + 1 || r.bottom > bottom + 1)
        problems.push('outside viewport ' + describe(control));
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!control.contains(hit)) problems.push('blocked ' + describe(control) + ' by ' + describe(hit || root));
    }
    for (const text of root.querySelectorAll('.kn-hall h1,.kn-hall h2,.kn-bookmark,.kn-gate strong,.kn-gate small,.kn-passage h1,.kn-passage p,.kn-answer,.kn-feedback,.kn-chain span,.kn-result-event,.kn-result-answer')) {
      if (!text.textContent.trim() || !text.getClientRects().length) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const rect of range.getClientRects()) {
        if (!rect.height || rect.width < 2) continue;
        const tile=text.closest('.kn-gate,.kn-cover');
        if (tile) {
          const bounds=tile.getBoundingClientRect();
          if (rect.top < bounds.top-1 || rect.bottom > bounds.bottom+1)
            problems.push('clipped cover text ' + describe(text));
        }
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        if (!text.contains(hit)) { problems.push('covered text ' + describe(text) + ' by ' + describe(hit || root)); break; }
      }
    }
    if (document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1)
      problems.push('document overflow');
    return problems;
  });
  // A device rotation can finish the outer grid before the inner sheet repaginates.
  // Require two consecutive correctly painted samples. A control hidden or covered
  // at rest keeps failing, regardless of whether Playwright can scroll to it.
  const deadline = Date.now() + 4000;
  let issues = [], stable = 0;
  do {
    issues = await inspect();
    stable = issues.length ? 0 : stable + 1;
  } while (stable < 2 && Date.now() < deadline);
  assert.deepEqual(issues, [], label);
}

export async function checkKnowledge(browser, base, device = {}) {
  const viewport = device.viewport || { width: 1280, height: 800 };
  const page = await newSignedInPage(browser, base, { ...device, viewport, reducedMotion: 'reduce', locale: 'he-IL' });
  const touch = Boolean(device.hasTouch);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const Audio = window.Audio;
    window.Audio = class extends Audio {
      constructor(...args) { super(...args); window.knowledgeTestAudio = this; }
    };
  });
  const room = page.locator('.kn-room');
  const control = action => room.locator('[data-kn="' + action + '"]');
  const stage = state => page.locator('.kn-room[data-stage="' + state + '"]').waitFor();
  const id = () => room.getAttribute('data-kn-id');
  const choice = n => room.locator('[data-kn=answer][data-n="' + n + '"]');
  const pageTurn = dir => room.locator('[data-kn-page="' + dir + '"]');
  const raw = () => page.evaluate(key => window.AstroAccounts.load(key), knowledgeKey);
  async function withCheckpointLockHeld(actWhileLocked) {
    await page.evaluate(key => new Promise(ready => {
      navigator.locks.request(key + ':' + AstroAccounts.scope(), () =>
        new Promise(release => { window.releaseTimelineTestWrite = release; ready(); }));
    }), knowledgeKey);
    try {
      await actWhileLocked();
    } finally {
      await page.evaluate(() => window.releaseTimelineTestWrite());
    }
  }
  async function press(el) {
    if (touch) await el.tap();
    else await el.press('Enter');
  }
  async function revealChoicePage(el) {
    if (!(await el.count()) && await pageTurn(1).isVisible()) {
      while (await pageTurn(-1).isEnabled()) await press(pageTurn(-1));
      while (!(await el.count()) && await pageTurn(1).isEnabled()) await press(pageTurn(1));
    }
  }
  async function act(el) {
    await revealChoicePage(el);
    // A rotation may repaint a sheet in place. Only the game action replaces the room.
    const old = await room.elementHandle();
    await press(el);
    await page.waitForFunction(node => !node.isConnected, old);
    await old.dispose();
  }
  async function bothSizes(label) {
    for (const size of shortScreens) {
      await page.setViewportSize(size);
      await readable(room, label + ' ' + size.width + '×' + size.height);
      if (await pageTurn(1).isVisible()) {
        while (await pageTurn(-1).isEnabled()) await press(pageTurn(-1));
        const choices = new Set();
        for (let i = 1; ; i++) {
          await readable(room, label + ' · page ' + i);
          for (const value of await room.locator('[data-kn=answer]').evaluateAll(nodes => nodes.map(n => n.dataset.n))) choices.add(value);
          if (await pageTurn(1).isDisabled()) break;
          assert.ok(i < 20, 'the reading pager reaches the last sheet');
          await press(pageTurn(1));
        }
        const state = await room.getAttribute('data-stage');
        if (['quiz','order','investigate','interpret'].includes(state))
          assert.equal(choices.size, state === 'interpret' ? 2 : 3, 'every choice is reachable across sheets');
        while (await pageTurn(-1).isEnabled()) await press(pageTurn(-1));
      }
    }
    await page.setViewportSize(viewport);
    await readable(room, label + ' after the rotation');
  }
  async function reading(selector) {
    if (!(await pageTurn(1).isVisible())) return (await room.locator(selector).allTextContents()).join(' ').trim();
    while (await pageTurn(-1).isEnabled()) await press(pageTurn(-1));
    const parts = [];
    for (;;) {
      parts.push(...await room.locator(selector).allTextContents());
      if (await pageTurn(1).isDisabled()) break;
      await press(pageTurn(1));
    }
    while (await pageTurn(-1).isEnabled()) await press(pageTurn(-1));
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }
  async function matchesSpokenOptions(guideId) {
    const spoken = knowledgeGuideLines.find(line => line.id === guideId).text;
    const labels = [];
    const paged = await pageTurn(1).isVisible();
    if (paged) while (await pageTurn(-1).isEnabled()) await press(pageTurn(-1));
    for (;;) {
      labels.push(...await room.locator('[data-kn="answer"]:enabled').allTextContents());
      if (!paged || await pageTurn(1).isDisabled()) break;
      await press(pageTurn(1));
    }
    if (paged) while (await pageTurn(-1).isEnabled()) await press(pageTurn(-1));
    assert.ok(labels.length > 1 && spoken.endsWith(spokenChoices(labels,'')), 'visible order matches narration for ' + guideId);
  }
  async function artwork(selector) {
    const sizes = await room.locator(selector).evaluateAll(async images =>
      Promise.all(images.map(async image => { await image.decode(); return [image.naturalWidth, image.naturalHeight]; })));
    assert.ok(sizes.length && sizes.every(([w, h]) => w >= 320 && h >= 220), 'decoded authored gallery images');
  }
  async function shows(item) {
    await page.locator('.kn-room[data-kn-id="' + item.id + '"]').waitFor();
  }
  async function goCard(item) {
    // A direct link to the currently open card deliberately resumes it. For an
    // independent fresh layout probe, leave it through another real exhibit first.
    const previous = (await raw()).checkpoint?.value;
    if (previous?.id === item.id && previous.stage !== 'intro') {
      const alternate = facts.find(f => f.id !== item.id);
      await page.goto(base + '#knowledge/card/' + alternate.id);
      await shows(alternate);
    }
    await page.goto(base + '#knowledge/card/' + item.id);
    await shows(item);
    await page.waitForURL('**/#knowledge/resume');
  }
  async function takeFilter(value) {
    const menu = room.getByRole('combobox', { name: 'אוסף' });
    const old = await menu.elementHandle();
    await menu.selectOption(value);
    await page.waitForFunction(node => !node.isConnected, old);
    await old.dispose();
    const selected = await id();
    const item = facts.find(f => f.id === selected);
    if (Object.hasOwn(places, value)) {
      assert.equal(everyday[item.id].place, value);
      await stage('try');
      assert.equal(await reading('.kn-passage p'), everyday[item.id].text);
    } else assert.equal(item.topic, value);
    assert.equal(await room.locator('.kn-plate > img').evaluate(img => new URL(img.src).pathname.split('/').pop()), (item.id==='nat-gecko-feet'?'gecko-cover':item.topic) + '.webp');
    await artwork('.kn-plate > img');
  }
  async function findInDeck(action, item, max) {
    await act(control(action));
    if (await room.getAttribute('data-stage')==='first-show') await act(control('demo-skip'));
    await stage(action === 'time' ? 'order' : 'investigate');
    for (let i = 0; i < max && await id() !== item.id; i++) await act(control('next'));
    assert.equal(await id(), item.id, 'playable full deck reaches ' + item.id);
  }
  const firstFact = longest(facts, f => f.title + f.body);
  const quizFact = longest(facts, f => f.question + f.answers.join(''));
  const whyFact = longest(facts, f => f.why + f.answers[f.correct]);
  const longTime = longest(timelines, f => f.title + f.prompt + f.steps.join(''));
  const longCase = longest(cases, f => f.story + f.question + f.options.join(''));
  const timeResult = longest(timelines, f => f.title + f.steps.join('') + f.why);
  const caseInference = longest(cases, f => f.observation + f.inference + f.overreach);
  try {
    await page.goto(base + '#home');
    await page.locator('.st-home-view').waitFor();
    const chooser = page.locator('[data-show-topics]');
    if (await chooser.isVisible()) await press(chooser);
    await press(page.locator('[data-home-world="knowledge"]'));
    await press(page.locator('.home-stage .st-jump[href="#knowledge"]'));
    await stage('hub');
    await artwork('.kn-gate img,.kn-cover-art');
    const coverId=await room.locator('.kn-cover').getAttribute('data-cover-id');
    const coverItem=facts.find(item=>item.id===coverId);
    const coverArt=await room.locator('.kn-cover-art').getAttribute('src');
    assert.equal(await room.locator('#kn-cover-title').innerText(),coverItem.title);
    assert.equal(await control('cards').getAttribute('data-featured-id'),coverId);
    assert.equal(await control('resume').count(),0);
    assert.deepEqual(await room.locator('.kn-wing h2').allTextContents(),['חדר החקירות','חדר הסיפורים']);
    const feelings = room.getByRole('link', { name: /מחליפות עדשה/ });
    assert.equal(await feelings.getAttribute('href'), '#knowledge/feelings');
    await bothSizes('knowledge hall');
    await press(feelings);
    await page.locator('.fl-panel h1').waitFor();
    await press(page.getByRole('link', { name: 'לבית הסקרנות', exact: true }));
    await stage('hub');
    await act(control('favorites'));
    await stage('empty');
    assert.ok((await room.innerText()).includes('לב'));
    await act(control('hub'));
    await act(control('cards'));
    await stage('intro');
    const firstId = await id();
    assert.equal(firstId,coverId,'the cover opens the exact advertised discovery');
    assert.equal(await room.locator('.kn-plate > img').getAttribute('src'),coverArt);
    await page.reload();
    await stage('intro');
    assert.equal(await id(), firstId, 'interruption before the first action resumes the same card');
    await page.goBack();
    await stage('hub');
    assert.equal(await room.locator('.kn-cover').getAttribute('data-cover-id'),firstId);
    await bothSizes('returning to the bookmarked cover');
    await act(control('resume'));
    await shows({ id: firstId });
    await act(control('next'));
    assert.notEqual(await id(), firstId);
    for (const topic of Object.keys(topics)) await takeFilter(topic);
    for (const place of Object.keys(places)) await takeFilter(place);
    assert.equal((await raw()).explored.length, 0, 'browsing, skipping and choosing a topic earn no stars');

    await goCard(firstFact);
    await page.reload();
    await shows(firstFact);
    await stage('intro');
    await act(control('favorite'));
    assert.equal(await control('favorite').getAttribute('aria-pressed'), 'true');
    assert.ok(await control('favorite').evaluate(e => e === document.activeElement));
    await act(control('reveal'));
    await stage('read');
    assert.equal(await reading('.kn-passage p'), firstFact.body);
    assert.equal(await room.locator('a[href^="http"], a[target="_blank"]').count(), 0);
    await control('quiz').waitFor({state:'visible'});
    await bothSizes('longest story ' + firstFact.id);
    assert.deepEqual((await raw()).explored, [firstFact.id]);
    await act(control('hub'));
    await act(control('favorites'));
    await shows(firstFact);
    await act(control('reveal'));
    assert.deepEqual((await raw()).explored, [firstFact.id], 'rereading a favorite is not another award');
    await act(control('quiz'));
    await revealChoicePage(choice(1));
    assert.equal(await choice(1).getAttribute('data-kn-option'),'2');
    await act(control('read-again'));
    await stage('read');
    assert.equal(await reading('.kn-passage p'), firstFact.body);
    assert.deepEqual((await raw()).solved, [], 'a peek does not solve the riddle');
    await act(control('quiz'));
    assert.equal(await id(),firstFact.id);
    await act(choice((firstFact.correct + 1) % firstFact.answers.length));
    await stage('learn');
    assert.ok((await reading('.kn-compared')).includes(firstFact.answers[(firstFact.correct+1)%firstFact.answers.length]));
    assert.ok((await reading('.kn-result-answer')).includes(firstFact.answers[firstFact.correct]));
    assert.equal(await reading('.kn-passage p'), firstFact.why);
    assert.equal((await raw()).solved.length, 0, 'reading the solution earns no independent-answer credit');
    await act(control('next')); // The one-card shelf cycles back to its cover.
    await shows(firstFact);
    await act(control('quiz'));
    await act(choice(firstFact.correct));
    await stage('correct');
    assert.equal(await room.locator('.kn-controls [data-kn=next]').count(),1);
    assert.deepEqual((await raw()).solved, [firstFact.id]);
    await act(control('next'));
    await act(control('quiz'));
    await act(choice(firstFact.correct));
    assert.deepEqual((await raw()).solved, [firstFact.id], 'the same solved card is never counted twice');
    await act(control('favorite'));
    assert.equal(await control('favorite').getAttribute('aria-pressed'), 'false');
    await act(control('next'));
    await stage('empty');
    await act(control('hub'));

    await findInDeck('time', longTime, timelines.length);
    await matchesSpokenOptions(longTime.id);
    await bothSizes('longest timeline choices ' + longTime.id);
    await act(choice(2));
    assert.ok(await room.locator('.kn-feedback[role=status]').innerText());
    assert.ok(!(await raw()).proofs[longTime.id]);
    await bothSizes('wrong timeline order ' + longTime.id);
    await withCheckpointLockHeld(async () => {
      await act(choice(0));
      assert.deepEqual((await raw()).checkpoint.value.picks, [], 'the placement is still queued');
      await act(control('hub'));
      assert.equal(await room.locator('.kn-cover').getAttribute('data-cover-id'),longTime.id);
      assert.equal(await room.locator('#kn-cover-title').innerText(),longTime.title);
      await act(control('resume'));
      await stage('order');
      assert.ok(await choice(0).isDisabled(),'the bookmark restores the first placement before its write finishes');
      await matchesSpokenOptions(longTime.id + '-next');
    });
    await act(control('clue'));
    await stage('clue');
    await page.reload();
    await stage('clue');
    assert.ok(!(await raw()).proofs[longTime.id], 'opening a clue has no completion receipt');
    await act(control('clue-back'));
    await stage('order');
    assert.ok(await choice(0).isDisabled(), 'the first ordered event survives a clue and interruption');
    assert.equal(await choice(0).getAttribute('data-kn-position'),'1');
    // A second tab can hold this account's write lock. The next two real
    // choices must still be accepted while neither checkpoint can be saved.
    await withCheckpointLockHeld(async () => {
      for (const n of [1,2]) {
        await revealChoicePage(choice(n));
        await press(choice(n));
      }
      assert.ok(!(await raw()).proofs[longTime.id]);
    });
    await stage('finish');
    assert.deepEqual((await raw()).proofs[longTime.id], ['timeline']);
    const trailToggle = control('view-trail');
    if (await trailToggle.isVisible()) await press(trailToggle);
    const events = room.locator('.kn-trail [data-trail-event][data-placed="true"]');
    assert.equal(await events.count(), longTime.steps.length);
    for (const [i, step] of longTime.steps.entries()) {
      assert.ok(await events.nth(i).isVisible());
      assert.ok((await events.nth(i).innerText()).includes(step));
    }
    if (await trailToggle.isVisible()) await press(trailToggle);
    await bothSizes('finished timeline ' + longTime.id);
    await act(control('hub'));
    assert.equal(await control('resume').count(),0,'a finished investigation is never presented as unfinished');

    await findInDeck('case', longCase, cases.length);
    await matchesSpokenOptions(longCase.id);
    await bothSizes('longest investigation ' + longCase.id);
    const wrongTest = (longCase.correct + 1) % longCase.options.length;
    await act(choice(wrongTest));
    assert.ok(await choice(wrongTest).isDisabled());
    await matchesSpokenOptions(longCase.id + '-remaining-' + wrongTest);
    assert.ok(await room.locator('.kn-feedback[role=status]').innerText());
    await bothSizes('case feedback ' + longCase.id);
    await act(choice(longCase.correct));
    await stage('interpret');
    await matchesSpokenOptions(longCase.id + '-interpret');
    assert.equal(await reading('.kn-evidence p'), '״'+longCase.observation+'״');
    assert.match(await reading('.kn-test-receipt'),/בחרת בדיקה מתאימה/);
    assert.equal(await reading('.kn-passage h1'),'מה אפשר להסיק ממה שראינו?');
    await act(choice(1));
    assert.ok(!(await raw()).proofs[longCase.id]);
    assert.equal(await room.locator('.kn-feedback').getAttribute('data-tone'),'retry');
    const specificHint = await room.locator('.kn-feedback').innerText();
    await bothSizes('inference feedback ' + longCase.id);
    await page.reload();
    await stage('interpret');
    assert.ok(await choice(1).isDisabled(), 'a rejected inference remains marked after refresh');
    assert.equal(await room.locator('.kn-feedback').innerText(),specificHint);
    await act(choice(0));
    await stage('finish');
    assert.deepEqual((await raw()).proofs[longCase.id], ['case']);
    await press(room.locator('a[href="#log/stars"]'));
    const journal = page.locator('.as-journal');
    await journal.waitFor();
    assert.equal(await journal.getAttribute('data-star-total'), '9', 'one exploration, one solution and two different proofs');

    // A common portrait phone should keep the actual experimental evidence
    // and both claims together. Cloning a painted canvas can silently erase it.
    await page.setViewportSize({width:390, height:844});
    const shade = cases.find(item=>item.id === 'case-shade');
    await page.goto(base + '#knowledge/case/' + shade.id);
    await stage('investigate');
    await act(choice(shade.correct));
    await stage('interpret');
    await readable(room, 'shaded plants · on-page evidence');
    const sample = room.locator('.kn-specimen:not([hidden]) kn-trail-drawing[data-subject="shade"][data-frame="1"] canvas');
    await sample.waitFor();
    assert.ok(await sample.evaluate(c => {
      const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return new Set(new Uint32Array(pixels.buffer)).size > 6;
    }), 'the evidence drawing has been painted');
    assert.equal(await room.locator('blockquote.kn-evidence p').innerText(),'״'+shade.observation+'״');
    assert.equal(await room.locator('.kn-answer:visible').count(),2);
    await act(choice(1));
    await readable(room, 'shaded plants · rejected conclusion');
    assert.equal(await room.locator('blockquote.kn-evidence p').innerText(),'״'+shade.observation+'״');
    assert.equal(await room.locator('.kn-feedback').getAttribute('data-tone'),'retry');

    // Dedicated long-layout checks are independent of the scored journey above.
    await goCard(quizFact);
    await act(control('quiz'));
    await bothSizes('longest three options ' + quizFact.id);
    await goCard(whyFact);
    await act(control('quiz'));
    await act(choice((whyFact.correct + 1) % whyFact.answers.length));
    await bothSizes('longest explanation ' + whyFact.id);
    if (timeResult.id !== longTime.id) {
      await act(control('hub'));
      await findInDeck('time', timeResult, timelines.length);
      for (const n of [0, 1, 2]) await act(choice(n));
      await bothSizes('longest finished timeline ' + timeResult.id);
    }
    if (caseInference.id !== longCase.id) {
      await act(control('hub'));
      await findInDeck('case', caseInference, cases.length);
      await act(choice(caseInference.correct));
      await act(choice(1));
      await bothSizes('longest comparison and feedback ' + caseInference.id);
    }
    const activity = longest(Object.entries(everyday), ([,entry]) => entry.text);
    await goCard(facts.find(f => f.id === activity[0]));
    await act(control('reveal'));
    await act(control('try'));
    await stage('try');
    assert.equal(await reading('.kn-passage p'), activity[1].text);
    await bothSizes('hands-on activity ' + activity[0]);
    await page.reload();
    await stage('try');
    await act(control('read-again'));
    await stage('read');

    // Enlarged reading text forces the measured pager even if normal text fits
    // this browser's fonts. Every word must survive page turns and rotation.
    await goCard(firstFact);
    await act(control('reveal'));
    const largerPrint = await page.addStyleTag({ content: '.kn-room .kn-passage p{font-size:24px;line-height:1.5}' });
    await page.setViewportSize(shortScreens[0]);
    await readable(room, 'larger print after rotation');
    await pageTurn(1).waitFor();
    assert.equal(await reading('.kn-passage p'), firstFact.body, 'all words survive pagination');
    await bothSizes('enlarged reading text ' + firstFact.id);
    await largerPrint.evaluate(style => style.remove());

    // Read one known factual exhibit aloud through the real masthead and local media file.
    const voiced = facts.find(f => f.id === 'nat-leaf-sugar');
    await goCard(voiced);
    await act(control('reveal'));
    await stage('read');
    const voice = page.locator('academy-header .av-play:visible').first();
    await press(voice);
    await page.waitForFunction(() => {
      const a = window.knowledgeTestAudio;
      return a && !a.paused && a.currentTime > 0 && /\/know-nat-leaf-sugar\.[0-9a-f]{16}\.mp3(?:$|\?)/.test(a.currentSrc);
    });
    await press(page.locator('academy-header .av-mute:visible').first());
    assert.ok(await page.evaluate(() => window.AstroVoice.muted && window.knowledgeTestAudio.paused));
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
