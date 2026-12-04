import { line, orb, text, roundBox, arrow } from './space-art.js';

const mint = '#72e1cd',
  gold = '#ffd287',
  pale = '#e8f4ed',
  steel = '#799bad',
  blue = '#83b8ee';
const fmt = (n) => String(Number(n.toFixed(2)));
function path(ctx, points, color, width = 3, close = false) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  if (close) {
    ctx.closePath();
    ctx.fillStyle = close;
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}
function dashed(ctx, x1, y1, x2, y2, col) {
  ctx.save();
  ctx.setLineDash([5, 6]);
  line(ctx, x1, y1, x2, y2, col, 2);
  ctx.restore();
}
function ruler(ctx, x, y, width, max, step, unit) {
  line(ctx, x, y, x + width, y, steel);
  for (let n = 0; n <= max; n += step) {
    const tick = x + (width * n) / max;
    line(ctx, tick, y - 4, tick, y + 5, pale);
    text(ctx, String(n), tick, y + 17, pale, 12);
  }
  text(ctx, unit, x + width / 2, y + 37, blue, 14);
}
function gear(ctx, x, y, teeth, angle, color) {
  const radius = teeth * 2.9,
    points = [];
  for (let i = 0; i < teeth; i++)
    for (const [fraction, delta] of [
      [0, -2],
      [0.18, 2],
      [0.46, 2],
      [0.64, -2],
    ]) {
      const a = angle + (2 * Math.PI * (i + fraction)) / teeth;
      points.push([x + (radius + delta) * Math.cos(a), y + (radius + delta) * Math.sin(a)]);
    }
  path(ctx, points, color, 2, '#304c60');
  orb(ctx, x, y, 9, color);
  const px = x + 0.7 * radius * Math.cos(angle),
    py = y + 0.7 * radius * Math.sin(angle);
  line(ctx, x, y, px, py, color, 3);
  orb(ctx, px, py, 6, color);
}
function cup(ctx, x, y, width, height, grams, capacity, color) {
  roundBox(ctx, x, y, width, height, 5, '#1e3849', pale);
  const liquid = ((height - 5) * grams) / capacity;
  if (liquid > 0) roundBox(ctx, x + 3, y + height - 2 - liquid, width - 6, liquid, 1, color);
  text(ctx, Math.round(grams) + ' g', x + width / 2, y + height + 21, pale, 16);
}
function dots(ctx, x1, x2, y, rate, t) {
  for (let j = 0; j < 6; j++) {
    const phase = (j / 6 + t * rate * 0.22) % 1;
    orb(ctx, x1 + (x2 - x1) * phase, y, 3, gold);
  }
}
function sheave(ctx, x, y, r) {
  orb(ctx, x, y, r, '#7896a7');
  orb(ctx, x, y, r - 4, '#30495c');
  orb(ctx, x, y, 3, pale);
}
export const benchDrawings = {
  'spring-scale'(ctx, p, t, v) {
    const x = 337,
      empty = 143,
      end = empty + v.extension * 6;
    roundBox(ctx, x - 72, 43, 144, 12, 5, steel);
    const coil = [
      [x, 54],
      [x, 62],
    ];
    for (let j = 0; j <= 24; j++) coil.push([x + (j % 2 ? 17 : -17), 66 + ((end - 72) * j) / 24]);
    coil.push([x, end]);
    path(ctx, coil, mint, 4);
    roundBox(ctx, x - 32, end, 64, 23, 5, gold);
    dashed(ctx, 426, empty, 535, empty, pale);
    text(ctx, 'קצה ללא עומס', 585, empty, pale, 17);
    line(ctx, 450, empty, 450, empty + 90, steel);
    for (const n of [0, 5, 10, 15]) {
      const y = empty + 6 * n;
      line(ctx, 444, y, 457, y, pale);
      text(ctx, String(n), 469, y, pale, 13);
    }
    text(ctx, 'ס״מ', 451, 254, blue, 15);
    dashed(ctx, x + 36, end, 443, end, gold);
  },
  'gear-train'(ctx, p, t, v) {
    const x = 325,
      y = 155,
      driveRadius = 58,
      drivenRadius = p.teeth * 2.9;
    gear(ctx, x, y, 20, v.inputAngle, mint);
    gear(ctx, x + driveRadius + drivenRadius, y, p.teeth, v.outputAngle + Math.PI / p.teeth, gold);
    text(ctx, 'גלגל ההנעה · 20 שיניים', 225, 286, mint, 17);
    text(ctx, 'הגלגל המונע · ' + p.teeth + ' שיניים', 553, 286, gold, 17);
  },
  'friction-brake'(ctx, p, t, v) {
    const x = 100 + v.distance * 60,
      y = 191;
    roundBox(ctx, 67, y + 4, 660, 18, 4, '#617482');
    for (let j = 0; j < 55 * p.friction; j++)
      line(
        ctx,
        75 + (j * 650) / (55 * p.friction),
        y + 8,
        72 + (j * 650) / (55 * p.friction),
        y + 14,
        pale,
      );
    ruler(ctx, 100, 232, 600, 10, 1, 'מטרים');
    path(
      ctx,
      [
        [x - 28, y - 2],
        [x + 15, y - 2],
        [x + 27, y - 9],
      ],
      gold,
      5,
    );
    roundBox(ctx, x - 18, y - 23, 36, 19, 5, mint);
    dashed(ctx, x, y + 23, x, 232, gold);
    if (v.speed > 0.12) arrow(ctx, x, 138, x + 12 * v.speed, 138, mint, 4);
    text(ctx, v.speed > 0.01 ? 'המזחלת גולשת' : 'המזחלת נעצרה', 400, 71, pale, 20);
  },
  'pendulum-clock'(ctx, p, t, v) {
    const x = 336,
      y = 56,
      len = 97 * p.length,
      bx = x + len * Math.sin(v.angle),
      by = y + len * Math.cos(v.angle);
    dashed(ctx, x, y, x, y + len + 17, steel);
    roundBox(ctx, x - 45, y - 11, 90, 12, 4, steel);
    line(ctx, x, y, bx, by, pale, 4);
    orb(ctx, bx, by, 13, mint);
    orb(ctx, 540, 154, 55, steel);
    orb(ctx, 540, 154, 51, '#213a4b');
    const a = (t * 2 * Math.PI) / v.period - Math.PI / 2;
    arrow(ctx, 540, 154, 540 + 39 * Math.cos(a), 154 + 39 * Math.sin(a), gold, 4);
    text(ctx, 'סיבוב מחוג אחד לכל נדנוד שלם', 540, 233, pale, 16);
  },
  'pulley-lift'(ctx, p, t, v) {
    const r = 19,
      top = 77,
      start = 255,
      scale = 37;
    const bottom = 209 - scale * v.height;
    const freeEnd = 100 + scale * v.rope;
    const wrap = (x, y, upper) => {
      sheave(ctx, x, y, r);
      ctx.beginPath();
      ctx.arc(x, y, r, Math.PI, upper ? 2 * Math.PI : 0, !upper);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      ctx.stroke();
    };
    line(ctx, 214, 43, 467, 43, steel, 7);
    let right;
    if (p.strands === 1) {
      line(ctx, start + r, 43, start + r, top, steel, 4);
      wrap(start + r, top, true);
      line(ctx, start, bottom, start, top, gold, 4);
      roundBox(ctx, start - 26, bottom, 52, 28, 5, mint);
      right = start + 2 * r;
    } else {
      const pairs = p.strands / 2;
      for (let j = 0; j < pairs; j++) {
        const x = start + 4 * r * j;
        line(ctx, x, j ? top : 43, x, bottom, gold, 4);
        wrap(x + r, bottom, false);
        line(ctx, x + 2 * r, bottom, x + 2 * r, top, gold, 4);
        line(ctx, x + 3 * r, 43, x + 3 * r, top, steel, 4);
        wrap(x + 3 * r, top, true);
        line(ctx, x + r, bottom, x + r, bottom + 28, steel, 4);
      }
      roundBox(ctx, start + 2, bottom + 26, (pairs - 1) * 4 * r + 34, 27, 5, mint);
      right = start + 4 * r * pairs;
    }
    line(ctx, right, top, right, freeEnd, gold, 4);
    roundBox(ctx, right - 6, freeEnd, 12, 8, 3, gold);
    text(ctx, 'גובה המטען ' + fmt(v.height) + ' מטר', 599, 164, mint, 18);
    text(ctx, 'חבל שנמשך ' + fmt(v.rope) + ' מטר', 599, 204, gold, 18);
  },
  'echo-ranging'(ctx, p, t, v) {
    const origin = 106,
      wall = origin + 3.65 * p.distance,
      x = origin + 3.65 * v.x;
    roundBox(ctx, origin - 45, 151, 40, 55, 6, mint);
    line(ctx, wall, 85, wall, 228, steel, 8);
    for (let j = 0; j < 8; j++) line(ctx, wall + 2, 90 + 17 * j, wall + 15, 77 + 17 * j, steel, 2);
    ruler(ctx, origin, 241, 3.65 * 150, 150, 25, 'מטרים');
    if (!v.returned) {
      const dir = v.elapsed <= v.delay / 2 ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(
          x - dir * (10 + i * 6),
          178,
          13 + i * 3,
          dir === 1 ? -0.8 : Math.PI - 0.8,
          dir === 1 ? 0.8 : Math.PI + 0.8,
        );
        ctx.strokeStyle = dir === 1 ? mint : gold;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    text(
      ctx,
      v.returned ? 'ההד נקלט' : v.elapsed < v.delay / 2 ? 'בדרך לקיר' : 'בדרך למשדר',
      400,
      53,
      pale,
      20,
    );
    text(ctx, fmt(v.elapsed) + ' s', 138, 120, gold, 20);
  },
  'refraction-tank'(ctx, p, t, v) {
    ctx.fillStyle = '#244e68';
    ctx.fillRect(85, 153, 630, 135);
    line(ctx, 85, 153, 715, 153, mint, 3);
    dashed(ctx, 390, 35, 390, 288, pale);
    const l = 120,
      x = 390 - l * Math.sin(v.incident),
      y = 153 - l * Math.cos(v.incident);
    const length = l * Math.min(1, t / 1.5);
    line(ctx, x, y, x + length * Math.sin(v.incident), y + length * Math.cos(v.incident), gold, 4);
    if (t > 1.5) {
      const d = l * Math.min(1, (t - 1.5) / 1.5);
      line(
        ctx,
        390,
        153,
        390 + d * Math.sin(v.refracted),
        153 + d * Math.cos(v.refracted),
        gold,
        4,
      );
    }
    text(ctx, 'אוויר', 618, 115, pale, 20);
    text(ctx, 'חומר שקוף', 618, 218, pale, 20);
    text(ctx, 'אנך', 389, 23, pale, 14);
    orb(ctx, x, y, 6, gold);
  },
  'converging-lens'(ctx, p, t, v) {
    const x = 402,
      y = 168,
      s = 7,
      obj = x - p.object * s,
      img = x + v.image * s,
      h = 46,
      hi = h * v.enlargement;
    line(ctx, 60, y, 735, y, steel, 2);
    roundBox(ctx, x - 5, 66, 10, 190, 5, '#80dbdb');
    for (const sign of [-1, 1]) {
      orb(ctx, x + sign * p.focal * s, y, 4, pale);
      text(ctx, 'F', x + sign * p.focal * s, y + 19, pale, 14);
    }
    arrow(ctx, obj, y, obj, y - h, mint, 5);
    if (t >= 0.4) {
      path(
        ctx,
        [
          [obj, y - h],
          [x, y - h],
          [img, y + hi],
        ],
        gold,
        2,
      );
      line(ctx, obj, y - h, img, y + hi, '#abbefa', 2);
    }
    if (t >= 1) {
      arrow(ctx, img, y, img, y + hi, gold, 5);
      text(ctx, 'דמות', img, y + hi + 24, gold, 15);
    }
    text(ctx, 'חפץ', obj, y - 65, mint, 17);
    text(ctx, 'עדשה', x, 43, pale, 18);
  },
  'tuning-beats'(ctx, p, t, v) {
    const x = 100,
      y = 224,
      width = 590,
      height = 75;
    ruler(ctx, x, y, width, 2, 0.5, 'שניות');
    line(ctx, x, 55, x, y, steel, 2);
    const trace = [];
    for (let j = 0; j <= 300; j++)
      trace.push([x + (width * j) / 300, y - v.envelope((2 * j) / 300) * height]);
    path(ctx, trace, blue, 3);
    const cursor = t % 2;
    line(ctx, x + (width * cursor) / 2, 60, x + (width * cursor) / 2, y, '#bdd7be', 1);
    orb(ctx, x + (width * cursor) / 2, y - height * v.now, 6, gold);
    text(ctx, 'מעטפת התנודה', 399, 42, pale, 18);
    for (const [cx, freq, color] of [
      [48, 440, mint],
      [749, 440 + p.difference, gold],
    ]) {
      line(ctx, cx, 147, cx, 183, color, 4);
      path(
        ctx,
        [
          [cx - 11, 102],
          [cx - 10, 138],
          [cx - 6, 146],
          [cx + 6, 146],
          [cx + 10, 138],
          [cx + 11, 102],
        ],
        color,
        3,
      );
      text(ctx, freq + ' Hz', cx, 207, color, 14);
    }
  },
  'mixing-cups'(ctx, p, t, v) {
    const hotColor = '#df8869',
      coldColor = '#68bddb';
    cup(ctx, 116, 95, 94, 135, v.hotLeft, 400, hotColor);
    cup(
      ctx,
      333,
      66,
      140,
      164,
      v.mixed,
      800,
      'hsl(' + Math.round(205 - (v.temperature - 20) * 3) + ',55%,63%)',
    );
    cup(ctx, 598, 95, 94, 135, v.coldLeft, 400, coldColor);
    if (t > 0 && t < 3) {
      arrow(ctx, 226, 141, 312, 160, hotColor, 3);
      arrow(ctx, 580, 141, 489, 160, coldColor, 3);
    }
    if (v.mixed > 0) text(ctx, fmt(v.temperature) + '°C', 403, 192, '#ffffff', 19);
    text(ctx, '80°C', 162, 71, gold, 19);
    text(ctx, '20°C', 645, 71, blue, 19);
    text(ctx, 'תערובת', 402, 44, pale, 18);
  },
  'gas-piston'(ctx, p, t, v) {
    const x = 250,
      width = 257,
      bottom = 270,
      h = 46 * v.current,
      top = bottom - h;
    roundBox(ctx, x, bottom - 199, width, 201, 5, '#274457', steel);
    ctx.fillStyle = '#2d5769';
    ctx.fillRect(x + 5, top, width - 10, h - 4);
    const wave = (z) => 1 - Math.abs((z % 2) - 1);
    for (let i = 0; i < 28; i++) {
      const rate = Math.sqrt(p.temp / 300);
      const xx = x + 10 + wave(i * 1.63 + t * rate * (0.32 + (i % 4) * 0.06)) * (width - 20);
      const yy = top + 9 + wave(i * 0.77 + t * rate * (0.35 + (i % 3) * 0.08)) * (h - 18);
      orb(ctx, xx, yy, 3, i % 2 ? mint : gold);
    }
    line(ctx, x + 4, top, x + width - 4, top, pale, 8);
    line(ctx, x + width / 2, top - 34, x + width / 2, top, steel, 6);
    text(ctx, 'נפח ' + fmt(v.current) + ' ליטר', 609, 169, pale, 18);
  },
  'parallel-branches'(ctx, p, t, v) {
    const x1 = 225,
      x2 = 585;
    line(ctx, x1, 94, x1, 248, mint, 3);
    line(ctx, x2, 94, x2, 248, mint, 3);
    for (const [y, r, rate] of [
      [94, p.resistor, v.upper],
      [165, 6, v.lower],
    ]) {
      line(ctx, x1, y, x2, y, mint, 3);
      dots(ctx, x1, x2, y, rate, t);
      roundBox(ctx, 374, y - 10, 57, 20, 4, '#a8835d', gold);
      text(ctx, r + ' Ω', 402, y - 28, pale, 17);
    }
    line(ctx, x1, 248, 390, 248, mint, 3);
    line(ctx, 410, 248, x2, 248, mint, 3);
    line(ctx, 390, 226, 390, 270, gold, 4);
    line(ctx, 410, 237, 410, 259, pale, 4);
    text(ctx, '+', 373, 230, gold, 18);
    text(ctx, p.voltage + ' V', 402, 289, pale, 18);
    text(ctx, 'ענף עליון · ' + fmt(v.upper) + ' A', 655, 94, pale, 17);
    text(ctx, 'ענף תחתון · ' + fmt(v.lower) + ' A', 655, 165, pale, 17);
    text(ctx, 'זרם הסוללה · ' + fmt(v.total) + ' A', 589, 270, gold, 17);
  },
  'capacitor-charge'(ctx, p, t, v) {
    const x = 130,
      y = 244,
      h = 155,
      w = 520;
    ruler(ctx, x, y, w, 4, 1, 'שניות');
    line(ctx, x, 70, x, y, pale, 2);
    for (const volts of [0, 3, 6]) {
      const yy = y - (h * volts) / 6;
      text(ctx, volts + ' V', 96, yy, pale, 15);
      dashed(ctx, x, yy, x + w, yy, steel);
    }
    const trace = [];
    for (let j = 0; j <= 120; j++) {
      const tx = (t * j) / 120;
      trace.push([x + (w * tx) / 4, y - h * (1 - Math.exp(-tx / v.tau))]);
    }
    path(ctx, trace, mint, 4);
    orb(ctx, x + (w * t) / 4, y - (h * v.voltage) / 6, 6, gold);
    text(ctx, 'מתח הסוללה', 589, 70, blue, 15);
  },
};
