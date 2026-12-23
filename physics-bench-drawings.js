import { line, orb, text, roundBox, arrow } from './space-art.js';
import { benchModels } from './physics-bench-models.js';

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
    text(ctx, String(n), tick, y + 18, pale, 16);
  }
  text(ctx, unit, x + width / 2, y + 40, blue, 16);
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
    // The unloaded mark reaches the ruler on both sides of its zero.
    dashed(ctx, 408, empty, 437, empty, pale);
    dashed(ctx, 502, empty, 540, empty, pale);
    text(ctx, 'קצה ללא עומס', 624, empty, pale, 22);
    line(ctx, 450, empty, 450, empty + 90, steel);
    for (let n = 0; n <= 15; n++) {
      const y = empty + 6 * n;
      line(ctx, n % 5 ? 448 : 440, y, 458, y, pale, n % 5 ? 1 : 2.5);
      if (n % 5 === 0) text(ctx, String(n), 483, y, pale, 20);
    }
    text(ctx, 'ס״מ', 456, 259, blue, 20);
    dashed(ctx, x + 36, end, 443, end, gold);
    path(ctx, [[426, end - 6], [441, end], [426, end + 6]], gold, 1, gold);
  },
  'gear-train'(ctx, p, t, v) {
    const x = 325,
      y = 128,
      driveRadius = 58,
      drivenRadius = p.teeth * 2.9;
    gear(ctx, x, y, 20, v.inputAngle, mint);
    gear(ctx, x + driveRadius + drivenRadius, y, p.teeth, v.outputAngle + Math.PI / p.teeth, gold);
    const driverTurns = Math.floor(Math.abs(v.inputAngle) / (2 * Math.PI) + 1e-9);
    const followerTurns = Math.floor(Math.abs(v.outputAngle) / (2 * Math.PI) + 1e-9);
    // Keep an odometer for each gear: a still frame alone loses whole turns.
    for (const [x, name, count, color] of [
      [223, 'גלגל ההנעה · 20 שיניים', driverTurns, mint],
      [585, 'הגלגל המונע · ' + p.teeth + ' שיניים', followerTurns, gold],
    ]) {
      roundBox(ctx, x - 139, 246, 278, 61, 10, '#152e40', color);
      text(ctx, name, x, 262, color, 19);
      text(ctx, 'סיבובים שלמים  ' + count, x, 288, pale, 23);
    }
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
    // Fixed time intervals expose the changing speed even after the sled stops.
    for (let sample = 0; sample <= Math.min(t, v.stopTime); sample += 0.25) {
      const displacement = benchModels['friction-brake'](p, sample).distance;
      orb(ctx, 100 + displacement * 60, y + 29, 3.2, mint);
    }
    if (v.speed > 0.12) arrow(ctx, x, 138, x + 12 * v.speed, 138, mint, 4);
    text(ctx, v.speed > 0.01 ? 'המזחלת גולשת' : 'המזחלת נעצרה', 400, 71, pale, 20);
    text(ctx, 'סימן בכל רבע שנייה', 409, 103, mint, 18);
  },
  'pendulum-clock'(ctx, p, t, v) {
    const x = 336,
      y = 56,
      len = 97 * p.length,
      bx = x + len * Math.sin(v.angle),
      by = y + len * Math.cos(v.angle);
    dashed(ctx, x, y, x, y + len + 17, steel);
    const halfSwing = Math.PI / 20;
    ctx.beginPath();
    ctx.arc(x, y, len, Math.PI / 2 - halfSwing, Math.PI / 2 + halfSwing);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    for (const tip of [-halfSwing, halfSwing]) {
      const tx = x + len * Math.sin(tip), ty = y + len * Math.cos(tip);
      line(ctx, tx, ty + 17, tx, ty + 25, gold, 2);
    }
    roundBox(ctx, x - 45, y - 11, 90, 12, 4, steel);
    line(ctx, x, y, bx, by, pale, 4);
    orb(ctx, bx, by, 13, mint);
    orb(ctx, 540, 154, 55, steel);
    orb(ctx, 540, 154, 51, '#213a4b');
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6;
      line(ctx, 540 + 45 * Math.sin(a), 154 - 45 * Math.cos(a),
        540 + 49 * Math.sin(a), 154 - 49 * Math.cos(a), pale, k % 3 === 0 ? 3 : 1.5);
    }
    const a = (t * 2 * Math.PI) / v.period - Math.PI / 2;
    arrow(ctx, 540, 154, 540 + 39 * Math.cos(a), 154 + 39 * Math.sin(a), gold, 4);
    roundBox(ctx, 445, 214, 190, 60, 9, '#183542', '#7fbdb4');
    text(ctx, 'זמן מחזור', 540, 231, pale, 18);
    text(ctx, fmt(v.period) + ' שנ׳', 540, 257, mint, 25);
    text(ctx, 'סיבוב מחוג אחד לכל נדנוד שלם', 540, 289, pale, 18);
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
    const bottomAtStart = p.strands === 1 ? 237 : 262;
    const bottomNow = bottomAtStart - v.height * scale;
    dashed(ctx, 147, bottomAtStart, start - 28, bottomAtStart, pale);
    if (v.height > 0) arrow(ctx, 169, bottomAtStart, 169, bottomNow, mint, 3);
    text(ctx, 'גובה הזינוק', 155, bottomAtStart + 22, pale, 18);
    text(ctx, 'גובה המטען ' + fmt(v.height) + ' מטר', 615, 164, mint, 23);
    text(ctx, 'חבל שנמשך ' + fmt(v.rope) + ' מטר', 615, 204, gold, 23);
  },
  'echo-ranging'(ctx, p, t, v) {
    const origin = 106,
      wall = origin + 3.65 * p.distance,
      x = origin + 3.65 * v.x;
    roundBox(ctx, origin - 45, 151, 40, 55, 6, mint);
    line(ctx, wall, 85, wall, 228, steel, 8);
    for (let j = 0; j < 8; j++) line(ctx, wall + 2, 90 + 17 * j, wall + 15, 77 + 17 * j, steel, 2);
    ruler(ctx, origin, 241, 3.65 * 150, 150, 25, 'מטרים');
    const reflected = v.elapsed >= v.delay / 2;
    // Leave the path the pulse has already travelled in view after reception.
    const outbound = reflected ? wall : x;
    if (outbound > origin + 1) arrow(ctx, origin, 153, outbound, 153, mint, 4);
    if (reflected && x < wall - 1) arrow(ctx, wall, 201, x, 201, gold, 4);
    text(ctx, 'קיר', wall + 38, 157, pale, 20);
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
    text(ctx, 'משדר', 81, 224, mint, 18);
    text(ctx, fmt(v.elapsed) + ' שנ׳', 152, 120, gold, 20);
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
    text(ctx, 'חומר שקוף', 630, 182, pale, 20);
    text(ctx, 'אנך', 390, 23, pale, 20);
    if (t >= 1.5) {
      ctx.beginPath();
      ctx.arc(390, 153, 42, -Math.PI / 2 - v.incident, -Math.PI / 2);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.stroke();
      const middle = v.incident / 2;
      // A shallow ray leaves free space above it, a steep one leaves it at the side.
      const [labelX, labelY] = p.angle > 50 ? [322, 62] : [279, 102];
      line(ctx, 390 - 42 * Math.sin(middle), 153 - 42 * Math.cos(middle), labelX + 20, labelY + 6, gold, 1.5);
      text(ctx, p.angle + '°', labelX, labelY, gold, 23);
    }
    if (t >= 3) {
      ctx.beginPath();
      ctx.arc(390, 153, 48, Math.PI / 2 - v.refracted, Math.PI / 2);
      ctx.strokeStyle = mint;
      ctx.lineWidth = 3;
      ctx.stroke();
      const middle = v.refracted / 2;
      line(ctx, 390 + 48 * Math.sin(middle), 153 + 48 * Math.cos(middle), 474, 221, mint, 1.5);
      text(ctx, fmt(v.degrees) + '°', 516, 222, mint, 23);
    }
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
      // The rays cross below the axis after the lens, so that label sits above it.
      text(ctx, 'F', x + sign * (p.focal * s + (sign > 0 ? 12 : 0)), y - sign * 18, pale, 18);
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
      // The vertical screen marks the plane of focus, behind the image arrow.
      roundBox(ctx, img - 5, 76, 10, 181, 4, '#385367', '#c0ccd0');
      arrow(ctx, img, y, img, y + hi, gold, 5);
      text(ctx, 'מסך', img + 6, 43, pale, 19);
      text(ctx, 'דמות', img + 42, y + hi + 16, gold, 19);
      line(ctx, x, 281, img, 281, gold, 2);
      for (const end of [x, img]) line(ctx, end, 274, end, 287, gold, 3);
    }
    text(ctx, 'חפץ', obj, y - 65, mint, 17);
    text(ctx, 'עדשה', x - 20, 43, pale, 19);
  },
  'tuning-beats'(ctx, p, t, v) {
    const x = 100,
      y = 224,
      width = 590,
      height = 75;
    ctx.fillStyle = '#204251';
    ctx.fillRect(x, 52, width / 2, y - 52);
    dashed(ctx, x + width / 2, 52, x + width / 2, y, pale);
    ruler(ctx, x, y, width, 2, 0.5, 'שניות');
    line(ctx, x, 55, x, y, steel, 2);
    const trace = [];
    for (let j = 0; j <= 300; j++)
      trace.push([x + (width * j) / 300, y - v.envelope((2 * j) / 300) * height]);
    path(ctx, trace, blue, 3);
    for (let peak = 1; peak <= v.rate; peak++) {
      const time = peak / v.rate;
      orb(ctx, x + (width * time) / 2, y - height * v.envelope(time), 6, mint);
    }
    const cursor = t % 2;
    line(ctx, x + (width * cursor) / 2, 60, x + (width * cursor) / 2, y, '#bdd7be', 1);
    orb(ctx, x + (width * cursor) / 2, y - height * v.now, 6, gold);
    text(ctx, 'השנייה הראשונה', x + width / 4, 31, mint, 21);
    text(ctx, 'מעטפת התנודה', x + (3 * width) / 4, 31, pale, 18);
    for (const [cx, freq, color] of [
      [52, 440, mint],
      [745, 440 + p.difference, gold],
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
      text(ctx, freq + ' Hz', cx, 207, color, 18);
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
      '#6fadc5',
    );
    cup(ctx, 598, 95, 94, 135, v.coldLeft, 400, coldColor);
    if (t > 0 && t < 3) {
      arrow(ctx, 226, 141, 312, 160, hotColor, 3);
      arrow(ctx, 580, 141, 489, 160, coldColor, 3);
    }
    if (v.mixed > 0) {
      roundBox(ctx, 355, 167, 97, 43, 8, '#263d4a', '#a7c4c7');
      text(ctx, fmt(v.temperature) + '°C', 403, 189, '#ffffff', 24);
    }
    text(ctx, 'בהתחלה', 168, 41, pale, 16);
    text(ctx, 'בהתחלה', 645, 41, pale, 16);
    text(ctx, p.hot + ' g · 80°C', 168, 70, gold, 20);
    text(ctx, p.cold + ' g · 20°C', 645, 70, blue, 20);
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
      const phase = i * 0.77 + v.verticalClock * rate * (0.35 + (i % 3) * 0.08);
      const yy = top + h * (0.09 + 0.82 * wave(phase));
      orb(ctx, xx, yy, 3, i % 2 ? mint : gold);
    }
    line(ctx, x + 4, top, x + width - 4, top, pale, 8);
    line(ctx, x + width / 2, top - 34, x + width / 2, top, steel, 6);
    text(ctx, 'ליטרים', 208, 54, blue, 19);
    for (let liter = 0; liter <= 4; liter++) {
      const tick = bottom - liter * 46;
      line(ctx, x - 16, tick, x - 2, tick, pale, 2);
      text(ctx, String(liter), x - 37, tick, pale, 21);
    }
    line(ctx, x - 18, top, x + 5, top, gold, 4);
    roundBox(ctx, 529, 117, 206, 78, 12, '#223847', steel);
    text(ctx, 'טמפרטורת הגז', 632, 140, pale, 17);
    text(ctx, p.temp + ' K', 632, 173, gold, 25);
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
      arrow(ctx, 461, y, 488, y, gold, 2.5);
    }
    for (const x of [x1, x2]) orb(ctx, x, 165, 7, gold);
    line(ctx, x1, 248, 390, 248, mint, 3);
    line(ctx, 410, 248, x2, 248, mint, 3);
    line(ctx, 390, 226, 390, 270, gold, 4);
    line(ctx, 410, 237, 410, 259, pale, 4);
    text(ctx, '+', 373, 230, gold, 18);
    text(ctx, p.voltage + ' V', 402, 289, pale, 18);
    for (const [y, label, reading] of [[94,'ענף עליון',v.upper], [165,'ענף תחתון',v.lower]]) {
      roundBox(ctx, 605, y - 32, 149, 61, 9, '#1d3946', steel);
      text(ctx, label, 680, y - 15, pale, 17);
      text(ctx, fmt(reading) + ' A', 680, y + 11, mint, 24);
    }
    text(ctx, 'זרם הסוללה · ⁦' + fmt(v.total) + ' A⁩', 632, 274, gold, 20);
  },
  'capacitor-charge'(ctx, p, t, v) {
    const x = 136,
      y = 250,
      h = 152,
      w = 520;
    ruler(ctx, x, y, w, 4, 1, 'שניות');
    line(ctx, x, 70, x, y, pale, 2);
    for (const volts of [0, 3, 6]) {
      const yy = y - (h * volts) / 6;
      text(ctx, volts + ' V', 96, yy, pale, 21);
      dashed(ctx, x, yy, x + w, yy, volts === 6 ? blue : steel);
    }
    const trace = [];
    for (let j = 0; j <= 120; j++) {
      const tx = (t * j) / 120;
      trace.push([x + (w * tx) / 4, y - h * (1 - Math.exp(-tx / v.tau))]);
    }
    const px = x + (w * t) / 4, py = y - (h * v.voltage) / 6;
    if (t > 0) dashed(ctx, x, py, px, py, gold);
    path(ctx, trace, mint, 4);
    orb(ctx, px, py, 8, gold);
    text(ctx, 'מתח הסוללה', 592, 72, blue, 19);
  },
};
