import { newSignedInPage } from './signed-in-fixture.mjs';
import assert from 'node:assert/strict';
import { domains, research, researchKey } from '../research-tracks.js';
import { questionIndex, presented } from '../research-engine.js';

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
  async function rotateBoard(viewport) {
    await p.setViewportSize(viewport);
    // The viewport changes before ResizeObserver remeasures the source and
    // choices. Wait through that paint before deciding which pane to open.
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
    await (await openAnswer((message.inquiry.answer + 1) % 4)).click();
    await checkOutcome(false);
    await act('inquiry-close').click();
    await checkOutcome(true);
    await p.goto(base + '#analogies');
    await p.locator('.rq-play').waitFor();
    assert.deepEqual((await read()).runs.analogies.current, initial);
    const wrong = (presented(index, initial).answer + 1) % 4;
    await (await openAnswer(wrong)).click();
    await act('next').waitFor();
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
          await p.locator('.ac-trigger').click();
          await p.getByRole('button', { name: 'רמז מקפלר', exact: true }).click();
          await act('close').click();
          assert.equal((await read()).runs.expedition.current.hinted, true);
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
        await act('next').waitFor();
        const saved = (await read()).runs.expedition.current;
        assert.equal(saved.correct, chosen === q.answer);
        await checkOutcome(saved.correct);
        assert.equal(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight), 0);
        await act('next').click();
      }
      await act('review').waitFor();
      const last = (await read()).last.expedition;
      assert.equal(last.clean, 18);
      assert.equal(last.results.length, 20);
      if (!round) firstRound = last.results.map((r) => r.key);
      else assert.ok(last.results.every((r) => !firstRound.includes(r.key)));
      await act('review').click();
      for (let i = 0; i < 19; i++) await act('review-next').click();
      await act('close').click();
    }
    // Pick a topic on a phone and reopen its chart and saved feedback in landscape.
    await rotateBoard({ width: 320, height: 480 });
    await p.goto(base + '#quant');
    await act('topics').click();
    assert.equal(await p.locator('[data-route]:visible').count(),3);
    await act('topics-next').click();
    await act('topics-prev').click();
    await p.locator('[data-route="quant/survey"]').click();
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
    await act('inquiry-choose').waitFor();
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

    await p.goto(base + '#log');
    await p.locator('.st-card[data-track=expedition]').waitFor({ state: 'attached' });
    assert.match(await p.locator('.st-card[data-track=expedition]').textContent(), /19 מתוך 20/);
    assert.deepEqual(errors, []);
    console.log(
      'Verified academy navigation, saved focused runs, two mixed flights (40 distinct items), hint scoring, keyboard, solution notebook and journal.',
    );
  } finally {
    await p.close();
  }
}
