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
  const said = shelf.locator('.flight-announcement'), note = shelf.locator('.flight-search-note');
  const empty = shelf.locator('.flight-empty'), everywhere = shelf.locator('[data-search-everywhere]');
  const focused = locator => locator.evaluate(el => el === document.activeElement);
  const englishGames = ['#dialogue/en', '#english-vocabulary', '#english-words', '#english-radio'];
  // A sure answer says how many games, once. A guess says first what it read.
  await shelf.evaluate(root => {
    window.__flightSaid = [];
    new MutationObserver(() => window.__flightSaid.push(root.querySelector('.flight-announcement').textContent))
      .observe(root.querySelector('.flight-announcement'), {childList:true, characterData:true, subtree:true});
  });
  await input.fill('אנגלית');
  assert.deepEqual((await visibleTilePaths(shelf)).sort(), [...englishGames].sort());
  assert.ok(await note.isHidden(), 'A word that the games know needs no note');
  assert.deepEqual(await page.evaluate(() => window.__flightSaid), ['4 משחקים'], 'The count is announced once');
  await input.fill('אנגליט');
  assert.deepEqual((await visibleTilePaths(shelf)).sort(), [...englishGames].sort());
  assert.equal(await note.textContent(), 'לא מצאנו את המילה הזאת. אולי התכוונת ל״אנגלית״?');
  assert.ok(await note.isVisible(), 'A guess is named above the games');
  assert.equal(await said.textContent(), 'לא מצאנו את המילה הזאת. אולי התכוונת ל״אנגלית״? 4 משחקים');
  assert.equal(await said.getAttribute('role'), 'status');
  assert.equal((await page.evaluate(() => window.__flightSaid)).length, 2, 'Each answer is announced once');
  assert.ok(await note.evaluate(el => {
    const box = el.getBoundingClientRect(), field = document.querySelector('.flight-search').getBoundingClientRect();
    return box.width > 0 && box.bottom <= document.querySelector('.flight-shelf').getBoundingClientRect().top && (box.top >= field.bottom || box.left >= field.right || box.right <= field.left);
  }), 'The note stands above the games and beside or under the search field');
  await input.fill('fpk');
  assert.equal(await note.textContent(), 'נראה שהמקלדת באנגלית. חיפשנו ״כפל״.');
  assert.equal((await visibleTilePaths(shelf))[0], '#times');
  await input.fill('צשאי');
  assert.equal(await note.textContent(), 'נראה שהמקלדת בעברית. חיפשנו ״math״.');
  assert.equal(await note.locator('bdi').textContent(), 'math', 'A Latin word keeps its direction inside the Hebrew sentence');
  await input.fill('ללאתוצאה');
  assert.ok(await empty.isVisible());
  assert.ok(await note.isHidden());
  assert.ok(await play.isHidden(), 'No stale preview when no matches remain');
  assert.equal(await empty.locator('strong').textContent(), 'לא מצאנו משחק מתאים');
  assert.ok(await everywhere.isHidden(), 'The full list has nowhere wider to search');
  await input.press('Enter');
  assert.ok(await focused(shelf.locator('[data-reset-search]')), 'Enter reaches the way out of an empty search');
  // A screen that is not a game is offered by its name.
  await input.fill('דרכון');
  const place = shelf.locator('[data-search-place]');
  assert.equal(await place.textContent(), 'לדרכון התגליות');
  assert.equal(await place.getAttribute('href'), '#passport');
  assert.ok(await shelf.locator('.flight-ideas').isHidden() && await everywhere.isHidden());
  await input.fill('יומן הטיסה');
  assert.equal(await place.getAttribute('href'), '#log', 'A whole name wins over games that share one of its words');
  assert.equal(await said.textContent(), 'לא מצאנו משחק מתאים. ליומן הטיסה');
  await input.fill('ללאתוצאה');
  assert.ok(await place.isHidden());
  const idea = shelf.locator('[data-search-idea]').first(), word = await idea.textContent();
  assert.equal(await idea.evaluate(button => getComputedStyle(button).fontWeight), '650', 'The idea buttons take their own type');
  await idea.click();
  assert.equal(await input.inputValue(), word);
  assert.ok(await focused(shelf.locator('.flight-tile:visible').first()), 'an idea leads to a game');
  await input.press('Escape');
  assert.equal(await input.inputValue(),'');
  assert.ok(await focused(input), 'Escape clears the field and stays in it');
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
  await empty.waitFor();
  assert.equal(await input.inputValue(),'ENGLISH');
  // The games she asked for stand on another shelf. The same words can be searched everywhere.
  assert.equal(await empty.locator('strong').textContent(), 'כאן לא מצאנו משחק מתאים');
  assert.equal(await everywhere.textContent(), 'לחפש ״ENGLISH״ בכל המשחקים');
  assert.ok(await shelf.locator('.flight-ideas').isHidden(), 'The offer comes in place of other ideas');
  await input.press('Enter');
  assert.ok(await focused(everywhere));
  await page.keyboard.press('Enter');
  await page.waitForURL('**/#games');
  await shelf.locator('.flight-tile[href="#dialogue/en"]').waitFor();
  assert.equal(await input.inputValue(),'ENGLISH', 'The offer carries her words');
  await page.waitForFunction(() => document.activeElement?.matches('.flight-tile'));
  assert.ok(await focused(shelf.locator('.flight-tile:visible').first()), 'The answer opens on its first game');
  assert.equal(await said.textContent(), '4 משחקים', 'The answer is announced on arrival');
  await page.goBack();
  await page.waitForURL('**/#games/math/practice');
  await empty.waitFor();
  assert.equal(await input.inputValue(),'ENGLISH');
  // A word that sits on this shelf is still found here, and a slip is read as on the full list.
  await input.fill('כפל');
  assert.deepEqual(await visibleTilePaths(shelf), ['#times']);
  await input.fill('ללאתוצאה');
  assert.ok(await everywhere.isHidden() && await shelf.locator('.flight-ideas').isVisible());
  // An idea from a shelf opens the full list on its first game and says what was found.
  const shelfIdea = shelf.locator('[data-search-idea]').first(), shelfWord = await shelfIdea.textContent();
  await shelfIdea.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/#games');
  await page.waitForFunction(() => document.activeElement?.matches('.flight-tile'));
  assert.equal(await input.inputValue(), shelfWord);
  assert.ok(await focused(shelf.locator('.flight-tile:visible').first()));
  assert.match(await said.textContent(), /^\d+ משחקים$/);
  await page.goBack();
  await page.waitForURL('**/#games/math/practice');
  await empty.waitFor();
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
