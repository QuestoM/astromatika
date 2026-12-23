// A label inside a canvas is invisible to every check that reads the page.
// Draw each station as a phone shows it and measure the words themselves.
import assert from 'node:assert/strict';

export async function checkDrawingLabels(page, scale = 0.46) {
  const problems = await page.evaluate(async (scale) => {
    const { science } = await import('./science-tracks.js');
    const { defaults, scenario } = await import('./science-engine.js');
    const { setDrawingScale } = await import('./space-art.js');
    await document.fonts.load('550 20px Rubik', 'אב12');
    await document.fonts.ready;
    const found = new Map();
    const same = (s) => s.replace(/[-−+]?\d+([.,]\d+)*/g, '#');
    for (const area of ['physics', 'astronomy']) for (const scene of await science[area].load()) {
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      setDrawingScale(ctx, scale);
      let labels = [], plates = [];
      const fillText = ctx.fillText.bind(ctx), roundRect = ctx.roundRect.bind(ctx);
      const place = (left, top, right, bottom) => {
        const t = ctx.getTransform();
        const a = new DOMPoint(left, top).matrixTransform(t), b = new DOMPoint(right, bottom).matrixTransform(t);
        return { left: Math.min(a.x, b.x), right: Math.max(a.x, b.x), top: Math.min(a.y, b.y), bottom: Math.max(a.y, b.y) };
      };
      ctx.fillText = (words, x, y) => {
        const label = String(words).replace(/[\u2066-\u2069]/g, '');
        const width = ctx.measureText(words).width, size = parseFloat(ctx.font.match(/([\d.]+)px/)[1]);
        const align = ctx.textAlign, rtl = ctx.direction === 'rtl';
        const left = align === 'center' ? x - width / 2 :
          align === 'left' || align === (rtl ? 'end' : 'start') ? x : x - width;
        const top = ctx.textBaseline === 'middle' ? y - size * 0.37 : y - size * 0.64;
        if (label.trim()) labels.push({ label, size: size * Math.hypot(ctx.getTransform().a, ctx.getTransform().b),
          ...place(left, top, left + width, top + size * 0.74) });
        fillText(words, x, y);
      };
      ctx.roundRect = (x, y, w, h, r) => {
        if (!ctx.getTransform().b) plates.push(place(x, y, x + w, y + h));
        roundRect(x, y, w, h, r);
      };
      const settings = scene.challenges.flatMap((_, index) => {
        const { a, b } = scenario(scene, { index });
        return [a, b];
      });
      for (const c of scene.controls)
        for (const value of c.options ? c.options.map((o) => o.value) : [c.min, c.max]) settings.push({ ...defaults(scene), [c.id]: value });
      const report = (kind, params, moment) => {
        const key = scene.id + ' · ' + kind;
        if (!found.has(key)) found.set(key, key + ' ' + JSON.stringify(params) + ' at ' + moment);
      };
      for (const params of settings) for (const moment of [0, 0.4, 0.75, 1]) {
        labels = [];
        plates = [];
        ctx.save();
        scene.draw(ctx, params, scene.duration * moment);
        ctx.restore();
        for (const [i, a] of labels.entries()) {
          // Twelve real pixels, or the largest size a label may have on the drawing.
          if (a.size * scale < 11.9 && a.size < 25.5) report('tiny ' + same(a.label) + ' ' + a.size.toFixed(1), params, moment);
          if (a.left < 4 || a.right > 796 || a.top < 2 || a.bottom > 398) report('outside ' + same(a.label), params, moment);
          // The button that enlarges the drawing sits in this corner.
          if (a.left < 84 && a.top < 84) report('under the button ' + same(a.label), params, moment);
          const x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2;
          const plate = plates.filter((p) => x > p.left && x < p.right && y > p.top && y < p.bottom &&
            p.bottom - p.top > 12 && p.bottom - p.top < 120 && p.right - p.left > 30)
            .sort((p, q) => (p.right - p.left) * (p.bottom - p.top) - (q.right - q.left) * (q.bottom - q.top))[0];
          if (plate && (a.left < plate.left + 2 || a.right > plate.right - 2 || a.top < plate.top + 1 || a.bottom > plate.bottom - 1))
            report('off its plate ' + same(a.label), params, moment);
          // Two labels on one line need a space between them, or they read as one.
          for (const b of labels.slice(i + 1))
            if (Math.max(a.left, b.left) - Math.min(a.right, b.right) < 8 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0)
              report('touching ' + same(a.label) + ' | ' + same(b.label), params, moment);
        }
      }
    }
    return [...found.values()];
  }, scale);
  assert.deepEqual(problems, [], 'Every word in the drawings is legible at a scale of ' + scale);
}
