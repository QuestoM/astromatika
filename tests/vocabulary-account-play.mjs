import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { fullVocabularyHistory } from './vocabulary-capacity.mjs';

const key = 'astromatika.vocabulary.v1';
const read = (page) =>
  page.evaluate((key) => {
    const state = AstroAccounts.load(key);
    const words = Object.entries(state.words || {});
    return {
      ...state,
      wordCount: words.length,
      words: Object.fromEntries(words.filter(([id]) => id.startsWith('custom-'))),
    };
  }, key);
const sync = (page) => page.evaluate(() => AstroAccounts.sync());
const action = (page, name) => page.locator('.vw-app [data-action="' + name + '"]').click();
async function form(page, name, field, value) {
  const el = page.locator('.vw-app [data-submit="' + name + '"]');
  await el.locator('[data-field="' + field + '"]').fill(value);
  await el.locator('[type=submit]').click();
}
async function add(page, en, he) {
  await action(page, 'list-tools');
  await action(page, 'new-entry');
  await form(page, 'entry-en', 'en', en);
  await form(page, 'entry-he', 'he', he);
  await page.locator('.vw-app[data-view=list]').waitFor();
}
async function openList(page, id) {
  await action(page, 'lists');
  await page.locator('[data-list="' + id + '"]').click();
}
async function practice(page, finish = false) {
  await action(page, 'study-list');
  await page.locator('[data-field=mode]').selectOption('type');
  await action(page, 'begin');
  await page.locator('.vw-app [data-submit=answer]').waitFor();
  const { run } = await read(page);
  const target = run.wordSnapshots.find((word) => word.id === run.current.key);
  await form(page, 'answer', 'answer', target.en);
  await page.locator('.vw-app [data-action=advance]').waitFor();
  if (finish) {
    await action(page, 'advance');
    await page.locator('.vw-app[data-view=results]').waitFor();
  }
  return { id: run.id, word: target.id };
}

export async function checkVocabularyAccounts(browser, base, options = {}) {
  const credentials = ['vocab-' + randomBytes(6).toString('hex'), randomBytes(8).toString('hex')];
  const device = async () => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
      ...options,
    });
    await context.addInitScript(() => {
      window.__astroLocalAccounts = true;
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(base);
    return page;
  };
  const login = (p, mode, [name, password], attach = false) =>
    p.evaluate(
      ([mode, name, password, attach]) => AstroAccounts.authenticate(mode, name, password, attach),
      [mode, name, password, attach],
    );
  const a = await device(),
    b = await device();
  const home = async (p) => {
    const entry = base + '/#english-vocabulary';
    if (p.url() === entry) await p.reload();
    else await p.goto(entry);
    await p.locator('.vw-app[data-view=home]').waitFor();
  };
  try {
    await home(a);
    await action(a, 'lists');
    await action(a, 'new-list');
    await form(a, 'name', 'name', 'הכוכבים שלי');
    await add(a, 'orbital kite', 'עפיפון מסלולי');
    const id = Object.keys((await read(a)).lists)[0];
    const guestWord = await practice(a, true);
    const guestRecord = (await read(a)).words[guestWord.word];
    assert.equal(guestRecord.stage, 1);
    await a.locator('.vw-app [data-postcard-cue="english/first"]').click();
    await a.locator('[data-passport-voice="passport-english-first"]').waitFor();
    await a.goto(base + '/#log');
    const journal = a.locator('main a[href="#english-vocabulary/resume"]');
    assert.match(await journal.innerText(), /1 מתוך 1/);
    await home(a);
    await openList(a, id);
    await add(a, 'spare moon', 'ירח חלופי');
    const oldEntry = (await read(a)).lists[id].entries.find((w) => w.en === 'spare moon');
    await a.reload();
    await a.locator('.vw-app[data-view=home]').waitFor();
    assert.equal((await read(a)).words[guestWord.word].due, guestRecord.due);
    // A learner who practiced the entire library across four devices still
    // has room to attach a guest save, go offline and use another list.
    const library = fullVocabularyHistory();
    await a.evaluate(
      ([key, library]) => {
        const guest = AstroAccounts.load(key);
        AstroAccounts.save(key, {
          ...guest,
          words: { ...library.words, ...guest.words },
          lists: { ...library.lists, ...guest.lists },
          finished: { ...library.finished, ...guest.finished },
          stats: { ...guest.stats, rounds: library.stats.rounds + guest.stats.rounds },
        });
      },
      [key, library],
    );
    await login(a, 'register', credentials, true);
    assert.equal(await a.evaluate(() => AstroAccounts.status().durable), true);

    await login(b, 'login', credentials);
    for (const p of [a, b]) {
      await home(p);
      assert.deepEqual((await read(p)).words[guestWord.word], guestRecord);
      assert.equal((await read(p)).wordCount, 5001);
      assert.equal((await read(p)).lists.library.entries.length, 5000);
      await openList(p, id);
    }
    await Promise.all([a.context().setOffline(true), b.context().setOffline(true)]);
    await a.locator('[data-word="' + oldEntry.id + '"]').click();
    await action(a, 'remove');
    await add(a, 'copper comet', 'שביט נחושת');
    await action(b, 'list-tools');
    await action(b, 'rename');
    await form(b, 'name', 'name', 'המסע שלנו');
    await add(b, 'silver horizon', 'אופק כסוף');
    const first = await practice(a),
      second = await practice(b);
    const firstRecord = (await read(a)).words[first.word],
      secondRecord = (await read(b)).words[second.word];
    await Promise.all([a.context().setOffline(false), b.context().setOffline(false)]);
    await sync(a);
    await sync(b);
    await sync(a);
    await a.evaluate(() => AstroAccounts.leave());
    assert.equal(await a.evaluate(() => AstroAccounts.scope()), 'guest');
    assert.equal((await read(a)).lists[id].name, 'הכוכבים שלי');
    await login(a, 'login', credentials);
    await sync(b);
    for (const p of [a, b]) {
      await home(p);
      const state = await read(p);
      assert.equal(state.lists[id].name, 'המסע שלנו');
      assert.deepEqual(
        state.lists[id].entries.map((w) => w.en).sort(),
        ['orbital kite', 'copper comet', 'silver horizon'].sort(),
      );
      assert.equal(state.words[guestWord.word].due, guestRecord.due);
      assert.equal(state.words[first.word].due, firstRecord.due);
      assert.equal(state.words[second.word].due, secondRecord.due);
      assert.deepEqual(
        [state.run.id, ...Object.keys(state.parked)].sort(),
        [first.id, second.id].sort(),
      );
      await action(p, 'resume');
      await p.locator('.vw-app [data-action=advance]').waitFor();
      assert.equal(await p.evaluate(() => AstroAccounts.status().durable), true);
    }
    console.log(
      'PASS: vocabulary guest list, due dates, two offline edits, both round checkpoints, logout and second-device restoration.',
    );
  } finally {
    await a.context().close();
    await b.context().close();
  }
}
