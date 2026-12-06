import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { webkit } from 'playwright';
import { localTls } from './account-tls-fixture.mjs';
import { checkIdentity, checkGuidedJourney } from './guided-journey.mjs';

export async function checkGuidedTwoDevices(computerBrowser, site) {
  const name = 'qa-guided-' + randomBytes(6).toString('hex'),
    password = randomBytes(10).toString('hex');
  let phoneBrowser, secure, computerContext;
  try {
    secure = await localTls(site.base);
    phoneBrowser = await webkit.launch();
    async function device(phone, mode) {
      const context = await (phone ? phoneBrowser : computerBrowser).newContext({
        ignoreHTTPSErrors: true,
        locale: 'he-IL',
        viewport: phone ? { width: 390, height: 780 } : { width: 1280, height: 720 },
        reducedMotion: 'reduce',
        isMobile: phone,
        hasTouch: phone,
      });
      if (!phone) computerContext = context;
      await context.addInitScript(() => {
        window.__astroLocalAccounts = true;
      });
      const p = await context.newPage();
      p.setDefaultTimeout(12000);
      await p.goto(secure.base);
      await checkIdentity(p, { metadata: true, gate: true });
      const dialog = p.locator('dialog.aa-dialog[open]');
      if (mode === 'register') await dialog.locator('[data-aa=register]').press('Enter');
      const form = dialog.locator('form[data-kind="' + mode + '"]');
      await form.locator('[name=username]').fill(name);
      await form.locator('[name=password]').fill(password);
      const submit = form.locator('button[type=submit]');
      if (phone) await submit.tap();
      else await submit.press('Enter');
      await dialog.locator('[data-aa=close]').click();
      await p.waitForFunction(() => AstroAccounts.readyToPlay());
      return p;
    }
    const desktop = await device(false, 'register'),
      phone = await device(true, 'login');
    assert.equal(
      await desktop.evaluate(() => AstroAccounts.scope()),
      await phone.evaluate(() => AstroAccounts.scope()),
    );
    await checkGuidedJourney(desktop, phone, secure.base + '/');
    console.log(
      'PASS: Mishchuk on desktop and phone, quiet guided discovery, retry retention, independent physics and timeline evidence on a second device.',
    );
  } finally {
    await Promise.all([computerContext?.close(), phoneBrowser?.close()]);
    await secure?.close();
  }
}
