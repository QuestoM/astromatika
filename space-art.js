// Scientific drawings share an 800 × 400 logical instrument window.
export function sky(ctx, top = '#14263e', bottom = '#253853') {
  const gradient = ctx.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 800, 400);
  ctx.save();
  for (let i = 0; i < 52; i++) {
    const x = (23 + i * 167) % 800,
      y = (13 + i * i * 17) % 374;
    ctx.fillStyle = i % 4 ? '#eadcc554' : '#fff2d69a';
    ctx.fillRect(x, y, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5);
  }
  ctx.restore();
}
export function orb(ctx, x, y, r, color) {
  if (!(r > 0)) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.clip();
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, 0, x, y, r * 1.05);
  g.addColorStop(0, '#ffffff42');
  g.addColorStop(0.48, '#ffffff00');
  g.addColorStop(1, '#09132e6b');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
}
export function line(ctx, x1, y1, x2, y2, color = '#d4c9b9', width = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}
export function arrow(ctx, x1, y1, x2, y2, color = '#ffc078', width = 3) {
  const angle = Math.atan2(y2 - y1, x2 - x1),
    size = Math.min(12, Math.hypot(x2 - x1, y2 - y1) * 0.4);
  line(ctx, x1, y1, x2, y2, color, width);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - 0.5), y2 - size * Math.sin(angle - 0.5));
  ctx.lineTo(x2 - size * Math.cos(angle + 0.5), y2 - size * Math.sin(angle + 0.5));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
// Collect the strings used by the same drawing, only when a learner opens
// its text equivalent. The live canvas and its rendering context stay intact.
const labelsForTextView = new WeakMap();
export function diagramLabels(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  const labels = new Set();
  labelsForTextView.set(ctx, labels);
  draw(ctx);
  return [...labels];
}
// A page says how many of its pixels one unit of the drawing takes. Labels
// that would be too small to read on a phone grow, up to a size every drawing
// leaves room for (tests/science-labels-play.mjs checks each of them).
const pixelsPerUnit = new WeakMap();
export const setDrawingScale = (ctx, scale) => pixelsPerUnit.set(ctx, scale);
const readable = 12, largest = 26;
export const labelSize = (ctx, size) =>
  Math.max(size, Math.min(largest, readable / (pixelsPerUnit.get(ctx) || 1)));
export function text(ctx, string, x, y, color = '#fff', size = 20, align = 'center') {
  ctx.save();
  labelsForTextView.get(ctx)?.add(String(string));
  ctx.font = '550 ' + labelSize(ctx, size) + 'px Rubik, Arial, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.direction = /[א-ת]/.test(String(string)) ? 'rtl' : 'ltr';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(string), x, y);
  ctx.restore();
}
export function roundBox(ctx, x, y, w, h, r, fill, stroke) {
  const radius = Math.min(Math.abs(w) / 2, Math.abs(h) / 2, r);
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius);
  else {
    // Safari 15 draws canvases without roundRect.
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}
