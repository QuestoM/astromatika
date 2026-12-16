import assert from 'node:assert/strict';

export async function checkDialogue(page,base,portrait,landscape) {
  const tap = selector => page.locator(selector).first().tap();
  const active = () => page.evaluate(()=>window.AstroVoice.active);
  const visible = async selector => {
    await page.locator(selector).first().waitFor();
    await page.waitForFunction(s=>{
      const el = document.querySelector(s);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      // Only measure actual content. Speech bubble tails extend outside the box.
      const fits = rect => rect.left >= 0 && rect.top >= 0 &&
        rect.right <= innerWidth+1 && rect.bottom <= innerHeight+1;
      return fits(r) && [...el.querySelectorAll('button:not([hidden]), a, p')].every(child => {
        const box = child.getBoundingClientRect();
        return fits(box) && (!el.open || box.bottom <= r.bottom);
      });
    },selector);
  };
  await page.goto(base+'#area/english');
  await tap('.ja-dialogue');
  await visible('.dt-library');
  assert.equal(await page.locator('.dt-volume').count(),3);
  await tap('.dt-link');
  await tap('.cb-talk');
  await tap('.dt-volume[data-book=runway]');
  await visible('.dt-reader');
  await tap('[data-pages]');
  await visible('.dt-directory');
  await tap('[data-jump="18"]');
  await page.waitForURL('**/#dialogue/en/runway/18');
  await tap('.dt-langs a[href*="/it/"]');
  await page.waitForURL('**/#dialogue/it/runway/18');
  await tap('[data-phrase]');
  await tap('[data-save]');
  assert.equal(await page.locator('[data-save]').getAttribute('aria-pressed'),'true');
  await page.reload();
  await tap('[data-pages]');
  await tap('[data-saved]');
  await visible('[data-recall="18"]');
  await tap('[data-close]');
  await tap('.dt-arrow');
  await page.waitForURL('**/#dialogue/it/runway/17');
  await tap('[data-back]');
  await visible('.dt-library');
  assert.equal(await page.locator('[data-book="runway"]').getAttribute('href'),'#dialogue/it/runway/17');
  await tap('.dt-volume[data-book="midnight"]');
  await tap('academy-header .av-mute');
  await tap('[data-word="0-2"]');
  await visible('.dt-tip');
  assert.equal(await active(),false);
  assert.match(await page.locator('.dt-pron b').innerText(),/[א-ת]/);
  await page.setViewportSize(landscape);
  await visible('.dt-tip');
  await tap('[data-sound]');
  await tap('[data-isolated]');
  await page.waitForFunction(()=>!window.AstroVoice.active);
  assert.equal(await page.evaluate(()=>window.AstroVoice.notice),'');
  await tap('[data-sample]');
  await visible('.dt-lit');
  await tap('dialog [data-sound]');
  assert.equal(await active(),false);
  await tap('[data-close]');
  await tap('[data-config]');
  await visible('.dt-options');
  await tap('[data-option=role-0]');
  await tap('[data-apply]');
  await visible('.dt-yours');
  await tap('[data-play]');
  await visible('.dt-lit');
  await tap('academy-header .av-mute');
  assert.equal(await active(),false);
  assert.equal(await page.locator('.dt-lit,.dt-speaking,.dt-yours').count(),0);
  await tap('academy-header .av-mute');
  await page.setViewportSize(portrait);
  await visible('.dt-reader');
}
