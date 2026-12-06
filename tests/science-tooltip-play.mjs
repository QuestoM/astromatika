import assert from 'node:assert/strict';

// Check the painted tooltip, not just a declaration of where it ought to sit.
export async function checkAnchoredPreview(page, trigger, expectedCopy) {
  const tip = page.locator('.concept-preview[role=tooltip]:visible');
  await tip.waitFor();
  assert.equal(await tip.locator('.concept-preview-copy').innerText(), expectedCopy);
  const id = await tip.getAttribute('id');
  const describedBy = (await trigger.getAttribute('aria-describedby') || '').split(/\s+/);
  assert.equal(describedBy.filter(token => token === id).length, 1);
  assert.equal(await page.locator('[role=tooltip]:visible').count(), 1);
  const nativeTitle = await trigger.evaluate(el =>
    el.closest('[title]')?.getAttribute('title') || el.querySelector('[title]:not([title=""])')?.getAttribute('title') || '');
  assert.equal(nativeTitle, '', 'there must be no duplicate native tooltip');

  const geometry = await trigger.evaluate((element, previewId) => {
    const anchor = element.getBoundingClientRect();
    const bubble = document.getElementById(previewId);
    const box = bubble.getBoundingClientRect();
    const side = bubble.dataset.side;
    const gaps = {
      above: anchor.top - box.bottom,
      below: box.top - anchor.bottom,
      left: anchor.left - box.right,
      right: box.left - anchor.right,
    };
    const vertical = side === 'above' || side === 'below';
    const overlap = vertical
      ? Math.min(anchor.right, box.right) - Math.max(anchor.left, box.left)
      : Math.min(anchor.bottom, box.bottom) - Math.max(anchor.top, box.top);
    const viewport = window.visualViewport;
    const inside = box.top >= viewport.offsetTop - 1 && box.left >= viewport.offsetLeft - 1 &&
      box.bottom <= viewport.offsetTop + viewport.height + 1 &&
      box.right <= viewport.offsetLeft + viewport.width + 1;
    // ::after is a centered diamond. Its cross-axis inset is measured from
    // the padding edge. This checks the painted arrow after CSS edge clamping.
    const arrow = getComputedStyle(bubble, '::after');
    const arrowCoordinate = vertical
      ? box.left + bubble.clientLeft + Number.parseFloat(arrow.left)
      : box.top + bubble.clientTop + Number.parseFloat(arrow.top);
    const arrowMiss = Math.max(
      (vertical ? anchor.left : anchor.top) - arrowCoordinate,
      arrowCoordinate - (vertical ? anchor.right : anchor.bottom),
      0,
    );
    const drawn = arrow.content !== 'none' && arrow.content !== 'normal' &&
      Number.parseFloat(arrow.width) > 0 && arrow.boxShadow !== 'none';
    return {side, gap:gaps[side], overlap, inside, drawn, arrowMiss};
  }, id);
  assert.ok(geometry.inside, 'the complete anchored preview fits in the viewport');
  assert.ok(geometry.gap >= -1 && geometry.gap <= 22 && geometry.overlap > 0,
    'an edge of the tooltip sits next to its actual word or diagram marker: ' + JSON.stringify(geometry));
  assert.ok(geometry.drawn && geometry.arrowMiss <= 1,
    'the visible arrow points into the word or diagram marker: ' + JSON.stringify(geometry));
  return tip;
}

export async function checkKeyboardAndPointer(page, trigger, expectedCopy) {
  await trigger.hover();
  const tip = await checkAnchoredPreview(page, trigger, expectedCopy);
  await tip.hover();
  // Remain on the tooltip longer than the pointer-travel grace period.
  await page.waitForTimeout(320);
  assert.ok(await tip.isVisible(), 'the learner can move from the word onto the explanation and read it');
  await page.keyboard.press('Escape');
  assert.ok(await tip.isHidden());
  assert.equal(await trigger.getAttribute('aria-describedby'), null);
  await page.mouse.move(2, 2);

  await trigger.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  await checkAnchoredPreview(page, trigger, expectedCopy);
  await trigger.press('Escape');
  assert.ok(await tip.isHidden());
  assert.ok(await trigger.evaluate(el => el === document.activeElement), 'dismissing a gloss preserves keyboard focus');
}
