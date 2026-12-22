import assert from 'node:assert/strict';
import { areas, gamesIn, gameHref, tracks } from '../catalog.js';
import { newSignedInPage } from './signed-in-fixture.mjs';

const trackPaths = new Set([
  tracks.knowledge.href, tracks.expedition.href,
  './math.html?mode=daily', '#comics', '#dialogue/en', '#dialogue/it', '#knowledge/feelings', '#knowledge/middot',
  '#arcade/sky', '#arcade/cat', '#arcade/reef',
  ...areas.flatMap(area => gamesIn(area).map(gameHref)),
]);

async function visibleTilePaths(shelf) {
  return shelf.locator('.flight-tile:visible').evaluateAll(links => links.map(a => a.getAttribute('href')));
}

async function exploreShelf(page) {
  const shelf = page.locator('.flight-library');
  await shelf.locator('.flight-tile:visible').first().waitFor();
  const found = new Set();
  const next = shelf.locator('[data-turn="1"]');
  for (let turn = 0; turn < trackPaths.size; turn++) {
    const paths = await visibleTilePaths(shelf);
    assert.ok(paths.length && paths.some(path => !found.has(path)), 'Each page reveals another playable game');
    for (const path of paths) found.add(path);
    if (!(await next.isVisible()) || await next.getAttribute('aria-disabled') === 'true') break;
    await next.click();
  }
  assert.deepEqual(found, trackPaths, 'The visual shelves must expose every registered playable destination');
}

async function previewTile(page) {
  const shelf = page.locator('.flight-library');
  const tiles = shelf.locator('.flight-tile:visible');
  const initial = tiles.first(), other = tiles.nth(1);
  await other.hover();
  const title = shelf.locator('#flight-feature-name');
  assert.equal(await title.textContent(), await other.locator('h3').textContent());
  const preview = shelf.locator('[data-feature-image]');
  assert.equal(await preview.getAttribute('src'), await other.locator('img').evaluate(img => img.src));
  assert.equal(await shelf.locator('.flight-feature-play').getAttribute('href'), await other.getAttribute('data-feature-action'));
  await initial.focus();
  await page.keyboard.press('ArrowLeft');
  assert.ok(await other.evaluate(a => a === document.activeElement && a.matches(':focus-visible') && getComputedStyle(a).outlineStyle !== 'none'));
  assert.equal(await title.textContent(), await other.locator('h3').textContent());
}

async function searchGames(page) {
  const shelf = page.locator('.flight-library');
  const input = shelf.locator('[data-flight-search]');
  const play = shelf.locator('.flight-feature-play');
  await input.fill('אקשן');
  assert.deepEqual(await visibleTilePaths(shelf), ['#arcade/sky', '#arcade/cat', '#arcade/reef']);
  await input.fill('מדוזות');
  assert.deepEqual(await visibleTilePaths(shelf), ['#arcade/reef']);
  assert.equal(await play.getAttribute('href'), '#arcade/reef');
  assert.equal(await play.getAttribute('data-track'), null);
  await input.fill('לוּחַ ״הַכֶּפֶל״');
  assert.deepEqual(await visibleTilePaths(shelf),['#times']);
  assert.equal(await play.getAttribute('href'),'#times');
  assert.ok(await shelf.locator('.st-pager').isHidden());
  await input.fill('ללאתוצאה');
  assert.ok(await shelf.locator('.flight-empty').isVisible());
  assert.ok(await play.isHidden(), 'No stale preview when no matches remain');
  const idea = shelf.locator('[data-search-idea]').first(), word = await idea.textContent();
  await idea.click();
  assert.equal(await input.inputValue(), word);
  assert.ok(await shelf.locator('.flight-tile:visible').first().evaluate(el => el === document.activeElement), 'an idea leads to a game');
  await input.press('Escape');
  assert.equal(await input.inputValue(),'');
  assert.equal(await shelf.locator('.flight-tile').count(),trackPaths.size);
  await input.fill('ENGLISH');
  const english = await visibleTilePaths(shelf);
  assert.ok(english.includes('#dialogue/en') && !english.includes('#dialogue/it'));
  await input.press('Enter');
  assert.ok(await shelf.locator('.flight-tile:visible').first().evaluate(el => el === document.activeElement));
  await shelf.locator('.flight-tile[href="#dialogue/en"]').click();
  await page.waitForURL('**/#dialogue/en');
  await page.goBack();
  await shelf.locator('.flight-tile[data-featured][href="#dialogue/en"]').waitFor();
  assert.equal(await input.inputValue(),'ENGLISH');
  await shelf.locator('.browse-modes a[href="#games/all/practice"]').click();
  await page.waitForURL('**/#games/all/practice');
  await shelf.locator('[data-flight-subjects]').click();
  await shelf.locator('[data-flight-subject="math"]').click();
  await page.waitForURL('**/#games/math/practice');
  await shelf.locator('.flight-empty').waitFor();
  assert.equal(await input.inputValue(),'ENGLISH');
  await shelf.locator('[data-reset-search]').click();
  await page.waitForURL('**/#games');
  await shelf.locator('.flight-tile').first().waitFor();
  assert.equal(await input.inputValue(),'');
}

export async function checkFlightDesign(browser, base) {
  const desktop = await newSignedInPage(browser,base,{viewport:{width:1366,height:768}});
  try {
    await desktop.goto(base+'#log');
    const journal = desktop.locator('.st-journal');
    await journal.locator('a[href="#log/atlas"]').waitFor();
    assert.equal(await journal.locator('.st-grid [data-track]').count(),0);
    await journal.locator('a[href="#log/atlas"]').click();
    await desktop.locator('flight-atlas [data-fa-launch]').waitFor();
    assert.equal(await desktop.locator('flight-atlas').locator('[data-fa-meter]').evaluate(m=>m.value),0);
    await desktop.goto(base+'#games');
    await desktop.locator('.flight-tile').first().waitFor();
    const subjects = desktop.locator('[data-flight-subjects]');
    await subjects.click();
    const subjectMenu = desktop.locator('dialog.flight-subject-sheet[open]');
    await subjectMenu.locator('[data-flight-subject="english"]').waitFor();
    await desktop.keyboard.press('Escape');
    assert.ok(await subjects.evaluate(button => button === document.activeElement), 'Closing the subject palette restores focus');
    await previewTile(desktop);
    await exploreShelf(desktop);
    await searchGames(desktop);
  } finally { await desktop.close(); }

  const phone = await newSignedInPage(browser,base,{viewport:{width:390,height:700},isMobile:true,hasTouch:true});
  try {
    await phone.goto(base+'#games');
    const shelf = phone.locator('.flight-library');
    await shelf.locator('[data-flight-search]').fill('קניות');
    assert.deepEqual(await visibleTilePaths(shelf),['#market']);
    await shelf.locator('[data-clear-search]').tap();
    assert.equal(await shelf.locator('[data-flight-search]').inputValue(),'');
    await shelf.locator('.browse-modes a[href="#games/all/practice"]').tap();
    await shelf.locator('.browse-modes a[href="#games/all/practice"][aria-current="page"]').waitFor();
    await shelf.locator('[data-library-area]').selectOption('english');
    await phone.waitForURL('**/#games/english/practice');
    const tile = shelf.locator('.flight-tile[href="#english-vocabulary"]');
    await tile.waitFor();
    await shelf.locator('[data-preview-delta="1"]').tap();
    assert.equal(new URL(phone.url()).hash,'#games/english/practice','Previewing on touch stays in the game catalogue');
    await tile.tap();
    const game=phone.locator('.vw-app');
    await game.locator('[data-action=setup]').tap();
    await game.locator('[data-field=mode]').selectOption('context');
    await game.locator('[data-action=begin]').tap();
    await game.locator('[data-action=hint]').tap();
    await game.locator('[data-context-gloss]').waitFor();

    await phone.goto(base+'#log');
    const journal = phone.locator('.st-journal');
    const resume = journal.locator('a[href="#english-vocabulary/resume"]');
    await resume.waitFor();
    assert.equal(await journal.locator('.st-grid [data-track]').count(),1);
    await journal.locator('a[href="#log/atlas"]').tap();
    const atlas=phone.locator('flight-atlas');
    await atlas.locator('[data-fa-launch]').waitFor();
    assert.equal(await atlas.locator('[data-fa-launch]').getAttribute('href'),'#english-vocabulary/resume');
    await atlas.locator('[data-fa-launch]').tap();
    await game.locator('[data-context-gloss]').waitFor();
  } finally { await phone.close(); }
}
