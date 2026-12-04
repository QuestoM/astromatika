// These browser checks run against isolated accounts, cookies and callback storage.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { localAccountSite } from './account-local-fixture.mjs';
import { checkEntryBeacon, checkRepeatedEscapes, observeEntryEscapes } from './entry-beacon.mjs';

const site = await localAccountSite();
const publicBase = 'https://questom.github.io/astromatika/';
const accountBase = 'https://agreeable-stone-0f5f9ac0f.8.azurestaticapps.net';
const credentials = { username: 'נועה' + Date.now().toString().slice(-7), password: '604981' };
const modal = page => page.locator('dialog.aa-dialog[open]');

async function locked(page) {
  await modal(page).waitFor();
  await page.waitForFunction(() => window.AstroAccounts && !AstroAccounts.canPlay() && document.documentElement.dataset.academyAccess === 'locked');
  await modal(page).locator('h2').waitFor();
  assert.equal(await page.locator('dialog[open]:not(.aa-dialog)').count(), 0);
  const rendered = await page.locator('#content > *, [data-world]').count();
  assert.equal(rendered, 0, 'game elements mounted before authentication');
  assert.equal(await page.locator('.aa-dialog [data-aa=close]').count(), 0);
  await page.keyboard.press('Escape');
  assert(await modal(page).isVisible());
  await page.waitForFunction(() => document.querySelector('.aa-dialog')?.contains(document.activeElement), null, {timeout:2000});
}

async function realDevice(browser, viewport) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, locale:'he-IL', reducedMotion:'reduce' });
  await context.addInitScript(() => { if (location.hostname === '127.0.0.1') window.__astroLocalAccounts = true; });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  return { context, page };
}
async function buttonHit(locator) {
  const hit = await locator.evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const r = el.getBoundingClientRect(), v = visualViewport;
    const cover = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { ok: r.width > 0 && r.height > 0 && r.top >= v.offsetTop - 1 && r.bottom <= v.offsetTop + v.height + 1 &&
      el.contains(cover), top:r.top, bottom:r.bottom, height:v.height, cover:cover?.tagName };
  });
  assert(hit.ok, 'control must be visible and receive the tap: ' + JSON.stringify(hit));
}

async function checkPublic(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await observeEntryEscapes(page);
  const query = '?guest=1&world=2#flight';
  let cloudNavigation;
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === accountBase) {
      cloudNavigation = url;
      return route.fulfill({ status:200, contentType:'text/html', body:'<!doctype html><title>התקבלה הכתובת</title>' });
    }
    assert.equal(url.origin, new URL(publicBase).origin);
    const publishedPath = url.pathname.slice('/astromatika/'.length);
    const localPath = publishedPath === 'original/AstroMatika.html' ? 'scripts/legacy-entry.html' : publishedPath;
    const raw = await fetch(site.base + '/' + localPath + url.search);
    await route.fulfill({ status:raw.status, contentType:raw.headers.get('content-type') || 'text/plain', body:Buffer.from(await raw.arrayBuffer()) });
  });
  try {
    await page.goto(publicBase + '#home');
    await locked(page);
    await modal(page).locator('[data-aa=beacon]').click();
    await modal(page).locator('[data-eb=pulse]').click();
    assert.equal(cloudNavigation, undefined);
    await modal(page).locator('[data-eb=leave]').click();
    await locked(page);
    await checkRepeatedEscapes(page);
    await page.goto(publicBase + 'original/AstroMatika.html?mode=exam#exam');
    await page.waitForURL(publicBase + 'math.html?mode=exam#exam');
    await locked(page);
    await page.goto(publicBase + 'math.html' + query);
    await locked(page);
    assert.equal(await modal(page).locator('input[name=password]').count(), 0);
    assert.equal(cloudNavigation, undefined);
    await modal(page).locator('[data-aa=no-guest]').click();
    await page.waitForURL(accountBase + '/**');
    assert.equal(cloudNavigation.pathname, '/math.html');
    assert.equal(cloudNavigation.searchParams.get('world'), '2');
    assert.equal(new URL(page.url()).hash, '#flight');
    assert.equal(cloudNavigation.searchParams.has('guest'), false);
    assert.deepEqual([...cloudNavigation.searchParams.keys()].sort(), ['account','from','take','world']);
    // The existing account-host preference has no identity and no authority to admit anyone.
    await page.goto(publicBase + '?guest=1#astronomy/lunar-phases');
    await page.waitForURL(accountBase + '/**');
    assert.equal(new URL(page.url()).hash, '#astronomy/lunar-phases');
    // A new local save on the public origin always takes priority over the host preference.
    await context.addInitScript(() => {
      if (location.hostname === 'questom.github.io')
        localStorage.setItem('astromatika.progress.v1', JSON.stringify({xp:30,missions:1}));
    });
    await page.goto(publicBase + '#home');
    await locked(page);
    assert(await modal(page).locator('[data-aa=with-guest]').isVisible());
    assert.equal(new URL(page.url()).origin, new URL(publicBase).origin);
  } finally { await context.close(); }
}

async function checkRecovery(browser) {
  const { context, page } = await realDevice(browser, {width:320, height:480});
  try {
    await page.goto(site.base + '/?guest=1#knowledge/resume');
    await locked(page);
    await modal(page).locator('[data-aa=recovery]').tap();
    const form = modal(page).locator('form[data-kind=recovery]');
    const phone = form.locator('[name=phone]');
    assert.equal(await phone.evaluate(el => el.required), true);
    assert.equal(await form.locator('[name=nickname]').evaluate(el => el.required), false);
    await buttonHit(form.locator('button[type=submit]'));
    await form.locator('button[type=submit]').tap();
    assert(await phone.evaluate(el => el.validity.valueMissing));
    await page.setViewportSize({width:568,height:320});
    await page.waitForFunction(() => document.querySelector('.aa-dialog').dataset.tight === 'true');
    await buttonHit(form.locator('button[type=submit]'));
    await phone.fill('020');
    await form.locator('button[type=submit]').tap();
    await form.locator('[role=alert]').filter({hasText:'מספר טלפון'}).waitFor();
    const testPhone = '+1 202-555-0124';
    // Headless WebKit has no system keyboard. Shrink the visual viewport while
    // the fields hold real focus, as landscape iOS does with its keyboard up.
    await form.locator('[name=nickname]').focus();
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', {configurable:true, get:() => 90});
      visualViewport.dispatchEvent(new Event('resize'));
    });
    const advance = modal(page).locator('[data-aa=key-next]');
    await buttonHit(advance);
    await advance.tap();
    assert(await phone.evaluate(el => el === document.activeElement));
    await phone.fill(testPhone);
    await buttonHit(advance);
    const receipt = page.waitForResponse(r => new URL(r.url()).pathname === '/api/academy/recovery' && r.status() === 202);
    await advance.tap();
    const response = await receipt;
    await page.evaluate(() => { delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize')); });
    assert.deepEqual(response.request().postDataJSON(), {phone:testPhone});
    const accepted = await response.json();
    await modal(page).getByRole('heading', {name:'הבקשה התקבלה'}).waitFor();
    assert(!(await modal(page).innerText()).includes(testPhone));
    assert.equal(new URL(page.url()).hash, '#knowledge/resume');
    assert(!page.url().includes('555'));
    assert(await page.evaluate(() => [localStorage,sessionStorage].every(store => Object.keys(store).every(key => !store.getItem(key).includes('555-0124')))));
    await page.request.post(site.base + '/api/academy/recovery-cancel', { headers:{Origin: site.base}, data:{ticket:accepted.ticket,cancel:accepted.cancel} });
    await modal(page).locator('[data-aa=login]').tap();
    await locked(page);
  } finally { await context.close(); }
}

async function checkAuthentication(browser) {
  const { context, page } = await realDevice(browser, {width:390,height:700});
  try {
    await page.goto(site.base + '/?guest=1#times');
    await locked(page);
    await modal(page).locator('[data-aa=register]').tap();
    const form = modal(page).locator('form[data-kind=register]');
    await form.locator('[name=username]').fill(credentials.username);
    await form.locator('[name=password]').fill(credentials.password);
    await form.locator('button[type=submit]').tap();
    await modal(page).locator('[data-aa=close]').tap();
    await page.waitForFunction(() => AstroAccounts.readyToPlay() && !!document.querySelector('#content .station-module > *'));
    assert.equal(new URL(page.url()).hash, '#times');
    await page.goto(site.base + '/math.html?world=2');
    const world = page.locator('dialog.astro-panel[open]');
    await world.waitFor();
    assert.equal(await modal(page).count(), 0);
    await page.keyboard.press('Escape');
    await page.evaluate(() => AstroAccounts.open());
    await modal(page).waitFor();
    await page.keyboard.press('Escape');
    await modal(page).waitFor({state:'hidden'});
    assert(await page.evaluate(()=>AstroAccounts.readyToPlay()));
    await page.evaluate(() => AstroAccounts.open());
    await modal(page).locator('[data-aa=logout]').tap();
    await locked(page);
    await page.goBack();
    await locked(page);
    assert.equal(new URL(page.url()).hash, '#times');
    assert.equal(await page.evaluate(() => AstroAccounts.status().user), null);
    // Browser cache/local storage alone must never prove identity on a cold launch.
    await page.evaluate(() => localStorage.setItem('astromatika.account.identity.v1',
      JSON.stringify({id:'00000000-0000-4000-8000-000000000000',name:'כינוי ישן'})));
    await page.reload();
    await locked(page);
    assert.equal(await page.evaluate(() => AstroAccounts.status().sync), 'reauth');
  } finally { await context.close(); }
}

let chromiumBrowser, webkitBrowser;
try {
  chromiumBrowser = await chromium.launch();
  await checkEntryBeacon(chromiumBrowser,site.base);
  await checkPublic(chromiumBrowser);
  await checkAuthentication(chromiumBrowser);
  webkitBrowser = await webkit.launch();
  await checkEntryBeacon(webkitBrowser,site.base,true);
  await checkRecovery(webkitBrowser);
  console.log('PASS Pages entry, deep math handoff, recovery on a small phone, session verification, logout/back and cached identity isolation.');
} finally {
  await Promise.all([chromiumBrowser?.close(), webkitBrowser?.close()]);
  await site.close();
}
