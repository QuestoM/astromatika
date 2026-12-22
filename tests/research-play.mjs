import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { normalizeEnglishWord } from '../english-pronunciations.js';
import { domains, research, researchKey } from '../research-tracks.js';
import { questionIndex, presented } from '../research-engine.js';

// The page takes its height from a resize event. With reduced motion its near-zero
// transition shows the new height one frame later still, and until then a board
// would be measured for the previous screen.
async function resize(p, viewport) {
  await p.setViewportSize(viewport);
  await p.waitForFunction(height =>
    document.documentElement.style.getPropertyValue('--visible-height') === height + 'px', viewport.height);
  await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
}

// The longest passage, answers and explanation of every bank, from the first look
// to the solution, and its topic cards, in the screen shapes children hold.
async function checkLongItems(p, base) {
  for (const [width, height] of [[390, 844], [844, 390], [375, 553], [320, 568], [568, 320]]) {
    await resize(p, { width, height });
    const problems = await p.evaluate(async ({ base, small, steady }) => {
      await document.fonts.ready;
      const [{ mountResearch }, { research }, { questionIndex, readResearch }, { stableOrder }] = await Promise.all(
        ['game', 'tracks', 'engine', 'narration'].map(name => import(base + 'research-' + name + '.js')));
      // A separate copy of the frame, so the saved progress of the page is not touched.
      const old = document.querySelector('.rq-host, [data-copy]'), host = old.cloneNode(false);
      host.dataset.copy = '';
      old.replaceWith(host);
      const problems = [];
      const until = async css => {
        for (let n = 0; n < 400 && !host.querySelector(css); n++) await new Promise(resolve => setTimeout(resolve, 5));
        return host.querySelector(css);
      };
      for (const domain of Object.keys(research).filter(id => id !== 'expedition')) {
        const banks = { [domain]: await research[domain].load() }, items = questionIndex(banks).byDomain[domain];
        const longest = size => items.reduce((best, q) => size(q) > size(best) ? q : best);
        const picked = new Set([longest(q => (q.context || q.pair.join()).length + q.prompt.length),
          longest(q => Math.max(...q.choices.map(text => text.length))), longest(q => q.explanation.length),
          longest(q => (q.drawing?.at || q.drawing?.parts || q.drawing?.items || []).length)]);
        const close = mountResearch(host, { load: () => readResearch({}), save() {}, path: [] }, domain, banks);
        host.querySelector('[data-rq=topics]').click();
        await until('.rq-topic');
        const topics = new Set(), pager = host.querySelector('.rq-topic-pager');
        for (let page = '';;) {
          const below = Math.min(...[...host.querySelectorAll('.rq-topic-book footer button')]
            .filter(el => el.offsetWidth).map(el => el.getBoundingClientRect().top));
          for (const card of host.querySelectorAll('.rq-topic')) {
            const box = card.getBoundingClientRect();
            topics.add(card.dataset.route);
            if (box.height < 44 || box.bottom > below + 1) problems.push([domain, 'covered', card.textContent].join(' · '));
          }
          if (pager.hidden || pager.lastElementChild.disabled) break;
          page = pager.textContent;
          pager.lastElementChild.click();
          for (let n = 0; n < 400 && pager.textContent === page; n++) await new Promise(resolve => setTimeout(resolve, 5));
        }
        const missing = Object.keys(banks[domain].guides).filter(id => !topics.has(domain + '/' + id));
        if (missing.length) problems.push([domain, 'topics without a card', ...missing].join(' · '));
        close();
        for (const q of picked) {
          let state = readResearch({});
          state.runs[domain] = { id: q.id, mode: domain, size: 5, index: 0, order: Array(5).fill(domain), focus: [], results: [],
            current: { key: q.key, variant: 0, order: stableOrder(q), phase: 'question', hinted: false } };
          const dispose = mountResearch(host, { load: () => structuredClone(state), save(next) { state = structuredClone(next); }, path: [] }, domain, banks);
          let first;
          const check = stage => {
            const frame = host.getBoundingClientRect(), board = host.querySelector('.rq-play, .rq-check');
            const report = (...what) => problems.push([q.id, stage, ...what].join(' · '));
            // Side by side, answering must not resize or move the passage she is reading.
            // Only a strip that joins it in the solution may do that.
            if (steady && !board.querySelector('.rq-source :is(.rq-fraction, .rq-timeline)')) {
              const passage = board.querySelector('.rq-source .rq-visible > *'), size = getComputedStyle(passage).fontSize;
              const { left, top } = passage.getBoundingClientRect();
              if (stage === 'question') first = { size, left, top };
              if (stage === 'solution' && (size !== first.size || Math.abs(left - first.left) > 1 || Math.abs(top - first.top) > 1))
                report('the passage moved', JSON.stringify([first, { size, left, top }]));
            }
            // The verdict may share its line with the buttons, never its letters.
            const verdict = board.querySelector('.rq-document h2'), letters = document.createRange();
            if (verdict) letters.selectNodeContents(verdict);
            for (const button of verdict ? board.querySelectorAll('.rq-heading button, .rq-actions button') : []) {
              const box = button.getBoundingClientRect();
              if (Array.from(letters.getClientRects()).some(text => text.left < box.right - 1 && box.left < text.right - 1 &&
                text.top < box.bottom - 1 && box.top < text.bottom - 1)) report('the verdict is covered', button.textContent);
            }
            // The smaller phones may turn between the longest passage and its answers.
            const apart = ['split', 'toggle'].includes(board.dataset.layout) ||
              [...host.querySelectorAll('.rq-pages, .rq-choice-pages')].some(el => el.offsetWidth);
            if (apart && (!small || (stage === 'question' && domain !== 'context'))) report('parts are not together');
            for (const el of host.querySelectorAll('.rq-visible, .rq-choice, .rq-note, .rq-actions button')) {
              const box = el.getBoundingClientRect();
              if (!box.width) continue;
              if (box.left < frame.left - 1 || box.right > frame.right + 1 || box.top < frame.top - 1 || box.bottom > frame.bottom + 1)
                report('outside', el.className);
              if (el.scrollHeight > el.clientHeight + 2) report('cut', el.className);
              if (parseFloat(getComputedStyle(el).fontSize) < 15) report('small text', el.className);
              if (el.matches('.rq-visible')) for (const part of el.querySelectorAll(':not(svg *)')) {
                const { left, right, width } = part.getBoundingClientRect();
                if (width && (left < box.left - 2 || right > box.right + 2)) report('sideways', part.parentElement.className, part.textContent);
              }
            }
          };
          check('question');
          host.querySelector('[data-rq=hint]').click();
          await until('.rq-note[data-kind=hint]');
          check('hint');
          host.querySelector('[data-choice="' + (q.answer + 1) % 4 + '"]').click();
          const reveal = await until('[data-rq=reveal]');
          check('second try');
          reveal.click();
          await until('.rq-check');
          check('solution');
          dispose();
        }
      }
      return problems;
    }, { base, small: Math.min(width, height) < 390, steady: width === 844 });
    assert.deepEqual(problems, [], width + '×' + height);
  }
}
// On the narrowest screens the words and numbers of every solution picture stay
// inside it, readable and apart from each other.
async function checkDrawings(p, base) {
  for (const [width, height] of [[320, 568], [568, 320]]) {
    await resize(p, { width, height });
    const [seen, problems] = await p.evaluate(async base => {
      const [{ mountResearch }, { research }, { questionIndex, readResearch }, { stableOrder }] = await Promise.all(
        ['game', 'tracks', 'engine', 'narration'].map(name => import(base + 'research-' + name + '.js')));
      const old = document.querySelector('[data-copy]'), host = old.cloneNode(false), problems = [];
      old.replaceWith(host);
      const seen = new Set();
      for (const domain of ['class-clock', 'class-measure']) {
        const banks = { [domain]: await research[domain].load() };
        for (const q of questionIndex(banks).byDomain[domain]) {
          // Two questions about the same times or lengths share a picture.
          const drawn = JSON.stringify(q.drawing);
          if (!drawn || seen.has(drawn)) continue;
          seen.add(drawn);
          let state = readResearch({});
          state.runs[domain] = { id: q.id, mode: domain, size: 5, index: 0, order: Array(5).fill(domain), focus: [], results: [],
            current: { key: q.key, variant: 0, order: stableOrder(q), phase: 'question', hinted: true } };
          const dispose = mountResearch(host, { load: () => structuredClone(state), save(next) { state = structuredClone(next); }, path: [] }, domain, banks);
          host.querySelector('[data-choice="' + q.answer + '"]').click();
          for (let n = 0; n < 400 && !host.querySelector('.rq-check'); n++) await new Promise(resolve => setTimeout(resolve, 5));
          const next = host.querySelector('.rq-document [data-rq=page-next]');
          while (!host.querySelector('.rq-visible .rq-drawing') && next.offsetWidth && !next.disabled) next.click();
          const picture = host.querySelector('.rq-visible .rq-drawing'), frame = picture.getBoundingClientRect(), words = [];
          for (const walker = document.createTreeWalker(picture, NodeFilter.SHOW_TEXT); walker.nextNode();) {
            const el = walker.currentNode.parentElement, range = document.createRange();
            range.selectNodeContents(walker.currentNode);
            const box = range.getBoundingClientRect(), scale = el.getScreenCTM?.().a || 1;
            if (!box.width) continue;
            if (parseFloat(getComputedStyle(el).fontSize) * scale < 11.8) problems.push(q.id + ' prints ' + el.textContent + ' too small');
            if (box.left < frame.left - 2 || box.right > frame.right + 2) problems.push(q.id + ' cuts ' + el.textContent);
            for (const other of words) if (other.el !== el && Math.min(other.box.right, box.right) - Math.max(other.box.left, box.left) > 1 &&
              Math.min(other.box.bottom, box.bottom) - Math.max(other.box.top, box.top) > 4) problems.push(q.id + ' prints ' + el.textContent + ' over ' + other.el.textContent);
            words.push({ el, box });
          }
          dispose();
        }
      }
      return [seen.size, problems];
    }, base);
    assert.deepEqual(problems, [], width + '×' + height);
    assert.ok(seen >= 100, 'Only ' + seen + ' different pictures of times and measures');
  }
}

export async function checkResearch(browser, base) {
  const banks = Object.fromEntries(
    await Promise.all(domains.map(async (id) => [id, await research[id].load()])),
  );
  const index = questionIndex(banks);
  const p = await newSignedInPage(browser, base, { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const read = () => p.evaluate((key) => AstroAccounts.load(key), researchKey);
  const act = (name) => p.locator('[data-rq="' + name + '"]');
  async function checkOutcome(right) {
    const result = p.locator(right ? '.rq-good' : '.rq-again');
    await result.locator('h2').waitFor();
    assert.match(await result.locator('h2').innerText(), right ? /^תשובה נכונה/ : /^התשובה לא נכונה/);
    const receipt = await result.locator('template').evaluate(el => ({
      missed: !!el.content.querySelector('.rq-miss'),
      correct: el.content.querySelector('.rq-correct')?.textContent,
      reason: el.content.querySelector('.rq-reason')?.textContent,
    }));
    assert.equal(receipt.missed, !right);
    assert.match(receipt.correct, right ? /^בחרת/ : /^התשובה הנכונה/);
    assert.match(receipt.reason, /^למה\? .+/);
  }
  // A wrong answer leaves the question open: it explains this choice, keeps the
  // other three and has already saved the first answer.
  async function checkRetry(q, chosen) {
    const note = p.locator('.rq-note[data-kind="again"]');
    await note.waitFor();
    assert.equal(await act('next').count(), 0);
    assert.ok(await note.evaluate(el => el === document.activeElement && el.getAttribute('role') === 'status'));
    const text = await note.locator('p').innerText();
    assert.match(text, /^עוד לא\. .+/);
    const reason = q.choiceHints?.[chosen] || q.hint;
    assert.equal(text.replace(/\s+/g, ' '), ('עוד לא. ' + reason).replace(/\s+/g, ' '));
    const options = p.locator('.rq-play .rq-answer-grid > .rq-choice');
    assert.equal(await options.count(), 4);
    assert.deepEqual(await options.evaluateAll(list => list.filter(el => el.disabled).map(el => el.dataset.choice)), [String(chosen)]);
    const run = Object.values((await read()).runs).find(r => r.current.key === q.key);
    assert.equal(run.results.length, run.index + 1);
    assert.equal(run.results.at(-1).choice, chosen);
    assert.equal(run.results.at(-1).correct, false);
  }
  async function rotateBoard(viewport) {
    await resize(p, viewport);
    // ResizeObserver remeasures the source and the choices after that. Wait
    // through its paint before deciding which pane to open.
    await p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }
  async function openAnswer(value) {
    if (await act('choices').isVisible()) await act('choices').click();
    const button = p.locator('[data-choice="' + value + '"]');
    for (let i = 0; i < 4 && !(await button.isVisible()); i++) {
      const forward = act('choices-next');
      assert.ok(
        (await forward.isVisible()) && (await forward.isEnabled()),
        'The answer must be reachable',
      );
      await forward.click();
    }
    return button;
  }
  try {
    for (const [station, topic] of [
      ['english-words','schoolbag'], ['english-radio','conversation'],
      ['class-clock','overlap'], ['class-measure','fill']
    ]) {
      await p.goto(base + '#' + station);
      if (station.startsWith('class-')) await act('topics').click();
      const skill = station + '/' + topic;
      await p.locator('[data-route="' + skill + '"]').click();
      await p.locator('.rq-play').waitFor();
      assert.deepEqual((await read()).runs[station].focus, [skill]);
      assert.ok(await p.locator('.rq-visible .rq-context .rq-caption').isVisible());
      assert.ok(await p.locator('.rq-visible .rq-prompt .rq-caption').isVisible());
      if (station === 'english-radio') {
        assert.equal(await p.locator('.rq-visible .rq-context [lang="en"]').count(), 1);
        assert.equal(await p.locator('.rq-choice bdi[lang="en"][dir="ltr"]').count(), 4);
      }
    }
    async function launchThinking(game) {
      await p.goto(base + '#home');
      await p.locator('[data-home-world="thinking"]').click();
      const choice = p.locator('.gm-games [data-game="' + game + '"]');
      await choice.click();
      assert.equal(await choice.getAttribute('aria-pressed'), 'true');
      await p.locator('.home-stage .st-jump[href="#' + game + '"]').click();
    }
    await launchThinking('analogies');
    await act('start').click();
    await p.locator('.rq-play').waitFor();
    const initial = (await read()).runs.analogies.current;
    await p.locator('academy-header [data-nav=home]').click();
    await p.goto(base + '#context');
    await act('start').click();
    await p.locator('.rq-play').waitFor();
    assert.equal(await p.locator('.rq-visible .rq-evidence').count(), 0, 'Independent reading does not flag the clue');
    const message = presented(index, (await read()).runs.context.current);
    await (await openAnswer(message.answer)).click();
    await checkOutcome(true);
    assert.ok(await p.locator('.rq-recall .rq-visible').isVisible());
    if (message.clue && message.context.includes(message.clue))
      assert.equal(await p.locator('.rq-recall .rq-visible .rq-trace').first().textContent(), message.clue);
    assert.equal(await act('recall').isVisible(), false);
    await act('inquiry-choose').click();
    await act('inquiry-reason').click();
    await p.locator('.rq-visible .rq-evidence').waitFor();
    assert.ok((await p.locator('.rq-visible .rq-evidence').textContent()).includes(message.clue));
    // The check of the idea answers a slip like the round does: something to look at, then a second try or the solution.
    const misread = (message.inquiry.answer + 1) % 4, clueNote = p.locator('.rq-note[data-kind="again"]');
    await (await openAnswer(misread)).click();
    await clueNote.waitFor();
    assert.ok((await clueNote.innerText()).replace(/\s+/g, ' ').includes(message.inquiry.hint));
    assert.equal(await p.locator('.rq-choice[data-missed]').getAttribute('data-choice'), String(misread));
    assert.ok(await p.locator('.rq-visible .rq-evidence').isVisible(), 'The clue stays in view');
    await act('reveal').click();
    await checkOutcome(false);
    assert.equal(await act('reveal').count(), 0);
    assert.equal((await read()).runs.context.results[0].explorations.reason.choice, misread);
    await act('inquiry-close').click();
    await checkOutcome(true);
    // A slip in a new case is explained and tried again in place. The first answer stays the saved one.
    await act('inquiry-choose').click();
    await act('inquiry-transfer').click();
    await p.locator('.rq-play').waitFor();
    const newCase = async () => (await read()).runs.context.results[0].explorations.transfer;
    const follow = index.byId.get((await newCase()).key), slip = (follow.answer + 2) % 4;
    await (await openAnswer(slip)).click();
    await p.locator('.rq-note[data-kind="again"]').waitFor();
    assert.equal(await p.locator('.rq-choice[data-missed]').getAttribute('data-choice'), String(slip));
    await (await openAnswer(follow.answer)).click();
    await checkOutcome(true);
    assert.equal((await newCase()).choice, slip);
    await act('inquiry-close').click();
    await checkOutcome(true);
    await p.goto(base + '#analogies');
    await p.locator('.rq-play').waitFor();
    assert.deepEqual((await read()).runs.analogies.current, initial);
    const relation = presented(index, initial), wrong = (relation.answer + 1) % 4;
    await (await openAnswer(wrong)).click();
    await checkRetry(relation, wrong);
    // The first answer is the saved one, so a reload opens its solution.
    await p.reload();
    await act('next').waitFor();
    await checkOutcome(false);
    assert.equal((await read()).runs.analogies.results.length, 1);
    await act('next').click();

    const encountered = new Set();
    let firstRound;
    for (let round = 0; round < 2; round++) {
      if (round === 0) await launchThinking('expedition');
      else {
        await p.goto(base + '#area/thinking');
        await p.locator('.ja-pin[href="#expedition"]').click();
      }
      await act('start').click();
      for (let turn = 0; turn < 20; turn++) {
        await p.waitForFunction(
          ({ key, turn }) => {
            const r = AstroAccounts.load(key)?.runs?.expedition;
            return r?.index === turn && r.current.phase === 'question';
          },
          { key: researchKey, turn },
        );
        await p.locator('.rq-play').waitFor();
        const run = (await read()).runs.expedition,
          c = run.current,
          q = presented(index, c);
        assert.ok(!encountered.has(q.key));
        encountered.add(q.key);
        assert.equal(run.index, turn);
        await rotateBoard(
          turn % 3 === 0
            ? { width: 320, height: 480 }
            : turn % 3 === 1
              ? { width: 568, height: 320 }
              : { width: 1280, height: 650 },
        );
        if (turn === 1) {
          // The help beside the question opens in place and does not hide the answers.
          assert.equal(await act('example').count(), 0);
          await act('hint').click();
          await p.locator('.rq-note[data-kind="hint"]').waitFor();
          assert.match(await p.locator('.rq-note[data-kind="hint"]').innerText(), /^רמז\s*.+/);
          assert.equal(await p.locator('.rq-choice').count(), 4);
          assert.equal((await read()).runs.expedition.current.hinted, true);
          await act('example').click();
          await p.locator('.rq-example').first().waitFor();
          await act('close').click();
          await p.locator('.rq-note[data-kind="hint"]').waitFor();
        }
        const chosen = turn === 2 ? (q.answer + 1) % 4 : q.answer;
        const answer = await openAnswer(chosen);
        const hit = await answer.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        });
        assert.ok(hit, 'Visible and clickable answer ' + q.id);
        if (turn % 5 === 0) await p.keyboard.press(String(c.order.indexOf(chosen) + 1));
        else await answer.click();
        if (turn === 2) {
          await checkRetry(q, chosen);
          // A number key cannot repeat the crossed-out answer.
          await p.keyboard.press(String(c.order.indexOf(chosen) + 1));
          assert.equal(await act('next').count(), 0);
          if (round) await act('reveal').click();
          else await p.keyboard.press(String(c.order.indexOf(q.answer) + 1));
        }
        await act('next').waitFor();
        const after = (await read()).runs.expedition, saved = after.current;
        assert.equal(saved.correct, chosen === q.answer);
        assert.equal(after.results.length, turn + 1, 'A second try is not another result');
        // She sees that the second try worked, while the first answer stays in the score.
        const solvedLater = turn === 2 && !round;
        await checkOutcome(saved.correct || solvedLater);
        if (solvedLater) {
          assert.match(await p.locator('.rq-document template').evaluate(el => el.content.textContent), /הצלחת בניסיון השני/);
          assert.equal(after.results[turn].correct, false);
          assert.ok((await read()).due[q.skill], 'The topic returns for practice');
        }
        assert.equal(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight), 0);
        await act('next').click();
      }
      await act('review').waitFor();
      const last = (await read()).last.expedition;
      assert.equal(last.clean, 18);
      assert.equal(last.results.length, 20);
      if (!round) firstRound = last.results.map((r) => r.key);
      else assert.ok(last.results.every((r) => !firstRound.includes(r.key)));
      assert.equal(await p.locator('.rq-finish .rq-receipts li').count(), 3, 'One line for each station on the way');
      await act('review').click();
      for (let i = 0; i < 19; i++) {
        assert.ok(await p.locator('.rq-check .rq-recall').count(), 'The question stays beside its solution');
        await act('review-next').click();
      }
      await act('close').click();
    }
    // Pick a topic on a phone and reopen its chart and saved feedback in landscape.
    await rotateBoard({ width: 320, height: 480 });
    await p.goto(base + '#quant');
    await act('topics').click();
    // Every card is whole and tappable, and every topic is on exactly one page.
    const shown = [];
    for (;;) {
      const cards = await p.locator('.rq-topic').evaluateAll(list => list.map(el => {
        const box = el.getBoundingClientRect(), frame = el.parentElement.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return { route: el.dataset.route ?? el.dataset.rq, usable: box.height >= 44 && el.contains(hit) && box.bottom <= frame.bottom + 1 };
      }));
      assert.ok(cards.length >= 3, 'A small phone still shows several topics at once');
      assert.ok(cards.every(card => card.usable), JSON.stringify(cards));
      shown.push(...cards.map(card => card.route));
      if (!await act('topics-next').isEnabled()) break;
      await act('topics-next').click();
    }
    assert.deepEqual(shown.sort(), ['', ...Object.keys(banks.quant.guides).map(id => 'quant/' + id)].sort());
    const surveyCard = p.locator('[data-route="quant/survey"]');
    while (!await surveyCard.count()) await act('topics-prev').click();
    await surveyCard.click();
    await p.locator('.rq-play').waitFor();
    const chart = (await read()).runs.quant.current;
    assert.match(chart.key, /^quant\/quant-survey-/);
    const q = presented(index, chart);
    assert.equal(await p.locator('template').evaluate(el => el.content.querySelectorAll('.rq-bar').length), 3);
    await p.reload();
    await p.locator('.rq-play').waitFor();
    assert.deepEqual((await read()).runs.quant.current, chart);
    await rotateBoard({ width: 568, height: 320 });
    await (await openAnswer(q.answer)).click();
    await act('next').waitFor();
    assert.equal((await read()).runs.quant.current.correct, true);
    const beforeInquiry = (await read()).answers;
    // Too small for the chart and its explanation together: one button turns between them.
    await rotateBoard({ width: 320, height: 480 });
    await act('recall').click();
    assert.equal(await act('next').isVisible(), false);
    assert.equal(await p.locator('.rq-recall template').evaluate(el => el.content.querySelectorAll('.rq-bar').length), 3);
    await p.keyboard.press('Escape');
    await act('next').waitFor();
    await act('recall').click();
    await act('reply').click();
    await checkOutcome(true);
    assert.equal((await read()).answers, beforeInquiry);
    await act('inquiry-choose').click();
    await act('inquiry-reason').click();
    await p.locator('.rq-play').waitFor();
    await (await openAnswer(1)).click();
    await p.locator('.rq-note[data-kind="again"]').waitFor();
    await p.reload();
    await act('inquiry-choose').waitFor();
    assert.equal((await read()).runs.quant.results[0].explorations.reason.choice, 1);
    await act('inquiry-choose').click();
    await act('inquiry-transfer').click();
    await p.locator('.rq-play').waitFor();
    const target = (await read()).runs.quant.results[0].explorations.transfer.key;
    assert.notEqual(target, q.key);
    await (await openAnswer(index.byId.get(target).answer)).click();
    await act('inquiry-choose').waitFor();
    await act('inquiry-close').click();
    await act('next').waitFor();
    assert.equal((await read()).answers, beforeInquiry);
    await act('next').click();
    assert.ok((await read()).runs.quant.results[0].explorations.transfer);

    // A finished round opens each solution from its own receipt.
    await rotateBoard({ width: 1280, height: 650 });
    await p.goto(base + '#english-words');
    // The schoolbag round chosen at the beginning is still waiting.
    await p.locator('.rq-play').waitFor();
    const words = questionIndex({ 'english-words': await research['english-words'].load() });
    // The word recordings come from the repository, whichever server runs this check.
    const clips = new URL('../assets/english/pronunciation/', import.meta.url);
    await p.route('**/assets/english/pronunciation/*', route =>
      route.fulfill({ path: fileURLToPath(new URL(route.request().url().split('/').pop(), clips)) }));
    const recorded = new Set(JSON.parse(await readFile(new URL('index.json', clips), 'utf8'))
      .flatMap(([, entries]) => entries.map(([word]) => normalizeEnglishWord(word))));
    const pronounced = [];
    let heard = false;
    for (let turn = 0; turn < 5; turn++) {
      await p.waitForFunction(({ key, turn }) => {
        const r = AstroAccounts.load(key)?.runs?.['english-words'];
        return r?.index === turn && r.current.phase === 'question';
      }, { key: researchKey, turn });
      const item = presented(words, (await read()).runs['english-words'].current);
      // The word can be heard before answering only when it is already printed.
      assert.equal(await p.locator('.rq-visible [data-rq=say]').count(), Number(item.context.includes(item.say)), item.id);
      await (await openAnswer(item.answer)).click();
      await checkOutcome(true);
      const say = p.locator('.rq-check .rq-visible [data-rq=say]').first();
      assert.equal(await say.getAttribute('data-say'), item.say);
      if (!heard && recorded.has(item.say)) {
        heard = true;
        // The button asks for this very word, and with the sound off it says why nothing is heard.
        await p.evaluate(() => AstroVoice.stop());
        const clip = p.waitForRequest(/assets\/english\/pronunciation\/.+\.mp3$/);
        await say.click();
        await clip;
        await p.waitForFunction(() => AstroVoice.active);
        assert.equal(await say.getAttribute('data-silent'), null);
        await p.locator('academy-header academy-voice .av-mute').click();
        await say.click();
        await p.locator('.rq-check [data-silent]').waitFor();
        assert.equal(await say.getAttribute('data-silent'), 'הצלילים כבויים');
        assert.ok(await say.evaluate(el => el === document.activeElement && el.clientHeight <= 44 && el.clientWidth > 120),
          'The note is one readable line in the button');
        await p.locator('academy-header academy-voice .av-mute').click();
        await say.click();
        await p.locator('.rq-check .rq-visible [data-rq=say]:not([data-silent])').first().waitFor();
      }
      pronounced.push(item.say);
      await act('next').click();
    }
    assert.ok(heard);
    const receipts = p.locator('.rq-finish .rq-receipt');
    await receipts.first().waitFor();
    assert.deepEqual(await receipts.locator('span').allInnerTexts(), pronounced);
    await receipts.nth(3).click();
    assert.match(await p.locator('.rq-document h2').innerText(), /^חידה 4 · תשובה נכונה/);
    await act('review-next').click();
    await act('close').click();
    // The round was about one topic, so the score names it and the main action goes on with it.
    const { title } = (await research['english-words'].load()).guides.schoolbag;
    assert.equal(await p.locator('.rq-finish p').first().innerText(), title + ' · 5 מתוך 5 תשובות נכונות · כולן בכוחות עצמך');
    assert.equal(await p.locator('.rq-finish .rq-primary').getAttribute('data-route'), 'english-words/schoolbag');

    // A card of the secrets game hides on the same picture. Wherever each cover
    // keeps it, on a phone it stands clear of the score, the receipts and the buttons.
    const secret = p.locator('.rq-finish > .ss-clue-slot');
    await secret.waitFor();
    for (const [width, height] of [[390, 844], [320, 568], [568, 320]]) {
      await rotateBoard({ width, height });
      for (const cover of ['tin-whale', 'book-worm'])
        assert.deepEqual(await secret.evaluate((slot, cover) => {
          slot.dataset.secretSlot = cover;
          const card = slot.getBoundingClientRect();
          return Array.from(document.querySelectorAll('.rq-launch-copy :is(h2, p, button)')).filter(el => {
            const text = document.createRange();
            text.selectNodeContents(el);
            return Array.from((el.matches('button') ? el : text).getClientRects()).some(box =>
              Math.min(card.right, box.right) - Math.max(card.left, box.left) > 1 &&
              Math.min(card.bottom, box.bottom) - Math.max(card.top, box.top) > 1);
          }).map(el => el.textContent.trim());
        }, cover), [], cover + ' at ' + width + ' × ' + height);
    }

    await p.goto(base + '#log');
    await p.locator('.st-card[data-track=expedition]').waitFor({ state: 'attached' });
    assert.match(await p.locator('.st-card[data-track=expedition]').textContent(), /19 מתוך 20/);
    await p.goto(base + '#analogies');
    await p.locator('.rq-host .rq-app').waitFor();
    await checkLongItems(p, base);
    await checkDrawings(p, base);
    assert.deepEqual(errors, []);
    console.log(
      'Verified academy navigation, saved focused runs, two mixed flights (40 distinct items), hint scoring, second tries, keyboard, solution notebook, journal and the longest items on phones.',
    );
  } finally {
    await p.close();
  }
}
