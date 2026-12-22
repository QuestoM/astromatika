import { createThermalView, drawGas, heliumGas } from './physics-thermal.js';
export { heliumGas, particleAt } from './physics-thermal.js';
import { sky, orb, arrow, text, line, roundBox } from './space-art.js';

// Models use SI units. Canvas coordinates and illustrative particle speeds are kept separate.
const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
const WATER_DENSITY = 1000;
const GRAVITY = 9.81;
const COULOMB = 8.9875517923e9;

export function ropeWave(frequency, x, t, speed = 2.4) {
  const wavelength = speed / frequency;
  return {
    wavelength,
    speed,
    displacement: 0.42 * Math.sin(TAU * (x / wavelength - frequency * t)),
  };
}

// Representative speeds near 20 °C; a vacuum has no sound speed or arrival time.
const soundTimeScale = 4;
export function soundPulse(medium, t, distance = 300) {
  const speeds = { air: 343, water: 1480, vacuum: 0 };
  const speed = speeds[medium];
  const arrival = speed ? distance / speed : null;
  return {
    speed,
    arrival,
    front: speed ? t * speed : 0,
    arrived: arrival !== null && t >= arrival,
  };
}

export function mirrorRay(tilt) {
  const incidenceDirection = 55 * DEG;
  const tangent = { x: Math.cos(tilt * DEG), y: Math.sin(tilt * DEG) };
  const normal = { x: tangent.y, y: -tangent.x };
  const incoming = { x: Math.cos(incidenceDirection), y: Math.sin(incidenceDirection) };
  const projection = incoming.x * normal.x + incoming.y * normal.y;
  const outgoing = {
    x: incoming.x - 2 * projection * normal.x,
    y: incoming.y - 2 * projection * normal.y,
  };
  const incidence = Math.acos(Math.max(-1, Math.min(1, -projection))) / DEG;
  const reflection =
    Math.acos(Math.max(-1, Math.min(1, outgoing.x * normal.x + outgoing.y * normal.y))) / DEG;
  return { tangent, normal, incoming, outgoing, incidence, reflection };
}

export function directCurrent(voltage, resistance, closed = true) {
  const current = closed ? voltage / resistance : 0;
  return { current, power: current * current * resistance, chargePerSecond: current };
}

// At a compass north of a long vertical wire, positive (out-of-page) current adds
// a westward field. North is the positive y-axis in this scientific calculation.
export function compassField(current, distance = 0.02) {
  const north = 20; // horizontal background field in microteslas
  const east = -((0.2 * current) / distance); // μ0 I / 2πr in microteslas
  return {
    east,
    north,
    magnitude: Math.hypot(east, north),
    bearing: Math.atan2(east, north) / DEG,
  };
}

export function waterPressure(depth, density = WATER_DENSITY) {
  return density * GRAVITY * depth;
}

// Positive means repulsion; magnitude is in newtons. q1, q2 are in microcoulombs.
export function electricForce(q1, q2, distance) {
  return (COULOMB * q1 * q2 * 1e-12) / (distance * distance);
}

const mint = '#9ce8d5',
  peach = '#ffba88',
  lilac = '#c5adf3',
  chalk = '#f5f3fb',
  dim = '#a6b2c7';
const fmt = (n, digits = 1) => Number(n.toFixed(digits)).toString();
const bound = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const snap = (n, lo, hi, step) =>
  Number(bound(lo + Math.round((n - lo) / step) * step, lo, hi).toFixed(3));
const source = (textValue, slug) => ({
  text: textValue,
  source: 'OpenStax · College Physics 2e',
  url: 'https://openstax.org/books/college-physics-2e/pages/' + slug,
});
function stroke(ctx, points, color, width = 3) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}
function polygon(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function circle(ctx, x, y, r, fill, outline = null, width = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function dashed(ctx, x1, y1, x2, y2, color) {
  ctx.save();
  ctx.setLineDash([7, 7]);
  line(ctx, x1, y1, x2, y2, color, 2);
  ctx.restore();
}
function drawRope(ctx, p, t) {
  sky(ctx, '#17263e', '#283652');
  const x0 = 72,
    scale = 82,
    base = 215,
    model = ropeWave(p.frequency, 0, t, p.speed);
  dashed(ctx, x0, base, 730, base, '#687a92');
  const shape = [];
  for (let n = 0; n <= 200; n++) {
    const x = (8 * n) / 200,
      y = base - 119 * ropeWave(p.frequency, x, t, p.speed).displacement;
    shape.push([x0 + x * scale, y]);
  }
  stroke(ctx, shape, '#142332', 14);
  stroke(ctx, shape, mint, 8);
  const beadX = 3,
    beadY = base - 119 * ropeWave(p.frequency, beadX, t, p.speed).displacement;
  dashed(ctx, x0 + beadX * scale, 147, x0 + beadX * scale, 280, '#c8a782');
  orb(ctx, x0 + beadX * scale, beadY, 11, peach);
  // Mark actual neighbouring crests. If a long wave has only one visible
  // crest, the ends of a full cycle still have the same displacement.
  const firstCrest = (p.speed * t + model.wavelength / 4) % model.wavelength;
  const startMeter = firstCrest + model.wavelength <= 8 ? firstCrest : 0;
  const ends = [startMeter, startMeter + model.wavelength];
  const [left, right] = ends.map(m => x0 + m * scale);
  line(ctx, left, 101, right, 101, lilac, 4);
  for (const m of ends) {
    const x = x0 + m * scale, y = base - 119 * ropeWave(p.frequency, m, t, p.speed).displacement;
    dashed(ctx, x, 101, x, 313, '#8d84ac');
    line(ctx, x, 94, x, 109, lilac, 4);
    circle(ctx, x, y, 6, lilac);
    line(ctx, x, 305, x, 314, lilac, 4);
  }
  text(ctx, 'אורך גל ' + fmt(model.wavelength, 2) + ' מ׳', Math.max(174, (left + right) / 2), 72, chalk, 24);
  for (let m = 0; m <= 8; m++) {
    const x = x0 + m * scale;
    line(ctx, x, 312, x, 322, dim, 2);
    if (m % 2 === 0) text(ctx, String(m), x, 352, dim, 20);
  }
  line(ctx, x0, 314, x0 + 8 * scale, 314, dim, 2);
  text(ctx, 'מטרים', 402, 378, dim, 18);
}
const mediums = ['air', 'water', 'vacuum'];
const mediumNames = ['אוויר', 'מים מתוקים', 'ריק'];
function drawSound(ctx, p, t) {
  sky(ctx, p.medium === 1 ? '#123541' : '#1d2a40', p.medium === 1 ? '#1d5965' : '#27384e');
  const start = 82,
    scale = 1.58,
    rx = start + p.distance * scale,
    real = t / soundTimeScale,
    m = soundPulse(mediums[p.medium], real, p.distance);
  const y = 193;
  const clock = m.arrived ? m.arrival : real;
  roundBox(ctx, 102, 18, 201, 68, 12, '#162c3e', '#638394');
  text(ctx, m.arrived ? 'זמן הגעה' : 'מאז השידור', 202, 37, chalk, 19);
  text(ctx, fmt(clock, 2) + ' שנ׳', 202, 66, m.arrived ? mint : peach, 29);
  if (p.medium !== 2) {
    for (let row = 0; row < 6; row++)
      for (let j = 1; j < 45; j++) {
        const x = j * 9 + (row % 2) * 4,
          behind = m.front - x;
        const carrier =
          behind >= 0 && behind < 80 ? Math.cos(behind / 6) * Math.sin((Math.PI * behind) / 80) ** 2 : 0;
        circle(
          ctx,
          start + (x + carrier * 4.4) * scale,
          132 + row * 24,
          3.4,
          p.medium === 1 ? '#90d7d6' : '#c0c8db',
        );
      }
  }
  roundBox(ctx, 33, y - 23, 28, 46, 5, '#797c98');
  polygon(
    ctx,
    [
      [57, y - 18],
      [86, y - 36],
      [86, y + 36],
      [57, y + 18],
    ],
    peach,
  );
  if (t > 0 && t < 0.8)
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(72, y, 25 + 10 * i, -0.72, 0.72);
      ctx.strokeStyle = peach;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  line(ctx, rx, 121, rx, 263, '#8a9bb4', 3);
  roundBox(ctx, rx - 20, 95, 40, 30, 8, m.arrived ? '#92e5bb' : '#384a60', '#a6b4c6');
  circle(ctx, rx, 109, 6, m.arrived ? '#e0ffe8' : '#122638');
  text(ctx, 'רמקול', 62, 277, peach, 21);
  text(ctx, m.arrived ? 'הגיע!' : 'מקלט', rx, 277, m.arrived ? mint : dim, 24);
  if (m.speed && m.front <= 420 && t > 0) {
    const x = start + m.front * scale;
    line(ctx, x, 121, x, 266, '#ffbe8b', 3);
  }
  line(ctx, start, 302, rx, 302, dim, 2);
  for (const x of [start, rx]) line(ctx, x, 295, x, 310, dim, 2);
  text(ctx, p.distance + ' מ׳', (start + rx) / 2, 342, chalk, 25);
  text(ctx, mediumNames[p.medium], 660, 356, mint, 24);
}
function angleArc(ctx, x, y, r, a, b, color) {
  const start = Math.atan2(a.y, a.x),
    fin = Math.atan2(b.y, b.x);
  const delta = Math.atan2(Math.sin(fin - start), Math.cos(fin - start));
  ctx.beginPath();
  ctx.arc(x, y, r, start, start + delta, delta < 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
}
function drawMirror(ctx, p, t) {
  sky(ctx, '#202b45', '#303953');
  const m = mirrorRay(p.tilt),
    x = 396,
    y = 276;
  const point = (v, k) => [x + v.x * k, y + v.y * k];
  const tail = point(m.incoming, -221),
    tip = point(m.outgoing, 226);
  dashed(ctx, ...point(m.normal, -46), ...point(m.normal, 204), '#b8add5');
  const topA = point(m.tangent, -205),
    topB = point(m.tangent, 205);
  const under = (pt) => [pt[0] - 11 * m.normal.x, pt[1] - 11 * m.normal.y];
  polygon(ctx, [topA, topB, under(topB), under(topA)], '#778fa5');
  line(ctx, ...topA, ...topB, '#c9f3f3', 5);
  circle(ctx, x, y, 8, '#e5c6a1', '#82778b');
  arrow(ctx, ...tail, x, y, peach, 4);
  arrow(ctx, x, y, ...tip, mint, 4);
  const rev = { x: -m.incoming.x, y: -m.incoming.y };
  angleArc(ctx, x, y, 49, rev, m.normal, peach);
  angleArc(ctx, x, y, 63, m.normal, m.outgoing, mint);
  for (const [direction, value, color, labelX] of [
    [rev, m.incidence, peach, 280], [m.outgoing, m.reflection, mint, 510],
  ]) {
    const midAngle = Math.atan2(direction.y + m.normal.y, direction.x + m.normal.x);
    const radius = direction === rev ? 49 : 63;
    const sx = x + radius * Math.cos(midAngle), sy = y + radius * Math.sin(midAngle);
    const edge = labelX + (labelX < x ? 30 : -30);
    line(ctx, sx, sy, edge, 211, color, 1.5);
    roundBox(ctx, labelX - 31, 195, 62, 32, 8, '#14253b', color);
    text(ctx, fmt(value, 0) + '°', labelX, 211, color, 22);
  }
  // A moving trace distinguishes incident and reflected paths; its speed is illustrative.
  const f = (t / 3) % 1;
  const dot = f < 0.5 ? point(m.incoming, -221 * (1 - 2 * f)) : point(m.outgoing, 226 * (f * 2 - 1));
  circle(ctx, ...dot, 6, '#fff4ce');
  text(ctx, 'קרן נכנסת', tail[0] - 15, tail[1] - 19, peach, 24);
  text(ctx, 'קרן חוזרת', tip[0], tip[1] - 13, mint, 24);
}
function drawCircuit(ctx, p, t) {
  sky(ctx, '#192b3c', '#233e4a');
  const closed = !!p.closed,
    m = directCurrent(6, p.resistance, closed);
  const left = 151,
    right = 650,
    top = 108,
    bottom = 281;
  stroke(
    ctx,
    [
      [left, 198],
      [left, top],
      [322, top],
    ],
    mint,
    5,
  );
  const coil = [[322, top]];
  for (let j = 0; j < 8; j++) coil.push([333 + j * 12, top + (j % 2 ? 13 : -13)]);
  coil.push([430, top]);
  stroke(ctx, coil, peach, 5);
  line(ctx, 430, top, 491, top, mint, 5);
  line(ctx, 491, top, 550, closed ? top : top - 38, chalk, 5);
  circle(ctx, 491, top, 6, lilac);
  circle(ctx, 550, top, 6, lilac);
  text(ctx, closed ? 'מפסק סגור' : 'מפסק פתוח', 537, 40, chalk, 21);
  stroke(
    ctx,
    [
      [550, top],
      [right, top],
      [right, bottom],
      [left, bottom],
      [left, 226],
    ],
    mint,
    5,
  );
  line(ctx, left - 28, 198, left + 28, 198, peach, 6);
  line(ctx, left - 14, 226, left + 14, 226, chalk, 6);
  text(ctx, '+', left - 45, 199, peach, 22);
  text(ctx, '−', left - 45, 232, chalk, 22);
  text(ctx, '6 V', left + 58, 218, chalk, 25);
  text(ctx, p.resistance + ' Ω', 376, 72, peach, 25);
  // Marker motion along the uninterrupted wires, in the conventional current direction.
  const span = (right - left) * 2 + (bottom - top) * 2;
  for (let i = 0; i < 17; i++) {
    let d = ((i * span) / 17 + t * m.current * 47) % span,
      xx,
      yy;
    if (d < right - left) {
      xx = left + d;
      yy = top;
    } else if ((d -= right - left) < bottom - top) {
      xx = right;
      yy = top + d;
    } else if ((d -= bottom - top) < right - left) {
      xx = right - d;
      yy = bottom;
    } else {
      d -= right - left;
      xx = left;
      yy = bottom - d;
    }
    if (yy === top && ((xx >= 322 && xx <= 430) || (xx > 488 && xx < 554))) continue;
    if (xx === left && yy >= 193 && yy <= 231) continue;
    circle(ctx, xx, yy, 4.8, '#f3eaba');
  }
  const sensor = 544;
  line(ctx, sensor, 266, sensor, 296, lilac, 3);
  if (closed) arrow(ctx, sensor - 12, 317, sensor - 67, 317, peach, 3);
  roundBox(ctx, 282, 148, 236, 87, 12, '#19333e', '#678e8d');
  text(ctx, 'זרם ברגע זה', 400, 171, dim, 19);
  text(ctx, fmt(m.current, 2) + ' A', 400, 209, chalk, 31);
  text(ctx, 'מטען שעבר במד', 363, 351, dim, 21);
  text(ctx, fmt(m.current * t, 1) + ' C', 547, 351, chalk, 26);
}
function drawCompass(ctx, p) {
  sky(ctx, '#182d42', '#294059');
  const wx = 411,
    wy = 304,
    px = wx,
    py = wy - p.radius * 43;
  const b = compassField(p.current, p.radius / 100);
  if (p.current !== 0) {
    for (const r of [43, 86, 129, 172, 215]) {
      circle(ctx, wx, wy, r, null, 'rgba(145,185,200,' + (0.31 + 0.12 * Math.abs(p.current)) + ')', 2);
      const a = -0.52,
        tx = wx + r * Math.cos(a),
        ty = wy + r * Math.sin(a),
        sign = Math.sign(p.current);
      arrow(ctx, tx, ty, tx + sign * 21 * Math.sin(a), ty - sign * 21 * Math.cos(a), mint, 2);
    }
  }
  circle(ctx, wx, wy, 16, '#e5b283', '#fff0c0', 2);
  if (p.current > 0) circle(ctx, wx, wy, 5, '#322e43');
  else if (p.current < 0) {
    line(ctx, wx - 7, wy - 7, wx + 7, wy + 7, '#322e43', 3);
    line(ctx, wx - 7, wy + 7, wx + 7, wy - 7, '#322e43', 3);
  }
  circle(ctx, px, py, 32, '#f0e5cd', '#9ba8ae', 4);
  circle(ctx, px, py, 25, null, '#a9a6a2', 1.4);
  // This mark stays on the instrument housing as the needle turns.
  line(ctx, px, py - 31, px, py - 23, '#665d54', 3);
  if (p.current !== 0) {
    dashed(ctx, px, py - 49, px, py - 32, '#f3d49c');
    ctx.beginPath();
    ctx.arc(px, py, 41, -Math.PI / 2, -Math.PI / 2 + b.bearing * DEG, b.bearing < 0);
    ctx.strokeStyle = '#ffd491'; ctx.lineWidth = 3; ctx.stroke();
  }
  const angle = b.bearing * DEG,
    dx = Math.sin(angle),
    dy = -Math.cos(angle),
    sx = -dy * 6,
    sy = dx * 6;
  polygon(
    ctx,
    [
      [px + dx * 27, py + dy * 27],
      [px + sx, py + sy],
      [px - sx, py - sy],
    ],
    '#cd594a',
  );
  polygon(
    ctx,
    [
      [px - dx * 24, py - dy * 24],
      [px + sx, py + sy],
      [px - sx, py - sy],
    ],
    '#34465b',
  );
  circle(ctx, px, py, 3, '#eee4c2');
  arrow(ctx, 112, 187, 112, 104, peach, 4);
  text(ctx, 'צפון', 112, 78, chalk, 24);
  roundBox(ctx, 542, 130, 208, 84, 11, '#203448', '#708b97');
  text(ctx, 'סטייה מהצפון', 646, 152, dim, 19);
  text(ctx, fmt(Math.abs(b.bearing)) + '°', 646, 186, chalk, 29);
  text(ctx, 'תיל · ' + (p.current === 0 ? 'אין זרם' : p.current > 0 ? 'זרם אלייך' : 'זרם פנימה'), wx, 365, peach, 22);
  text(ctx, 'מצפן', px - 72, py, chalk, 20);
}
const liquidNames = ['מים', 'שמן'];
function drawPressure(ctx, p) {
  sky(ctx, '#212d48', '#2c3b54');
  const x = 125,
    y = 69,
    w = 518,
    h = 241,
    probeX = 411,
    probeY = y + (p.depth * h) / 12;
  const water = p.liquid === 0;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, water ? '#5098a5' : '#aa915a');
  g.addColorStop(1, water ? '#225468' : '#75613b');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  line(ctx, x, y, x + w, y, water ? '#a1e1d8' : '#f1d791', 3);
  stroke(
    ctx,
    [
      [x, y - 18],
      [x, y + h + 1],
      [x + w, y + h + 1],
      [x + w, y - 18],
    ],
    '#bdccd5',
    4,
  );
  for (let d = 0; d <= 12; d += 3) {
    const ry = y + (h * d) / 12;
    line(ctx, x - 12, ry, x, ry, dim, 2);
    text(ctx, String(d), x - 28, ry + 2, dim, 19);
  }
  dashed(ctx, x, probeY, probeX - 18, probeY, '#e6ede7');
  dashed(ctx, probeX, 39, probeX, probeY, '#e0dbb7');
  const pressure = waterPressure(p.depth, water ? 1000 : 800),
    l = (pressure / 117720) * 43;
  if (pressure > 0)
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ])
      arrow(
        ctx,
        probeX + dx * (26 + l),
        probeY + dy * (26 + l),
        probeX + dx * 23,
        probeY + dy * 23,
        peach,
        3,
      );
  orb(ctx, probeX, probeY, 17, '#f0c68a');
  text(ctx, liquidNames[p.liquid], x + w - 54, y + 36, chalk, 23);
  text(ctx, 'עומק במטרים', x, 358, dim, 21);
  roundBox(ctx, 246, 329, 420, 55, 10, '#1d3343', '#7d9eaa');
  text(ctx, 'תוספת לחץ בעומק הזה', 532, 357, chalk, 19);
  text(ctx, fmt(pressure / 1000) + ' kPa', 325, 357, '#ffe1a6', 24);
}
function drawCharges(ctx, p) {
  sky(ctx, '#232a46', '#313b5c');
  const sep = p.distance * 400,
    x1 = 400 - sep / 2,
    x2 = 400 + sep / 2,
    y = 192;
  line(ctx, 90, 299, 710, 299, '#71798f', 5);
  for (const x of [x1, x2]) {
    roundBox(ctx, x - 7, y + 20, 14, 87, 5, '#aeb2c8');
    roundBox(ctx, x - 27, 285, 54, 16, 5, '#69738c');
  }
  const f = electricForce(1, p.sign, p.distance),
    l = Math.abs(f) * 4600,
    sign = Math.sign(f);
  for (const [x, q, d] of [
    [x1, 1, -sign],
    [x2, p.sign, sign],
  ]) {
    orb(ctx, x, y, 32, q === 1 ? '#eb9a79' : '#8acacb');
    text(ctx, q === 1 ? '+' : '−', x, y + 9, '#26334a', 32);
    const forceY = x === x1 ? y - 47 : y - 71;
    line(ctx, x, y - 33, x, forceY, '#9aabc2', 1);
    arrow(ctx, x, forceY, x + d * l, forceY, q === 1 ? peach : mint, 4);
  }
  line(ctx, x1, 90, x2, 90, lilac, 2);
  for (const x of [x1, x2]) line(ctx, x, 83, x, 97, lilac, 3);
  text(ctx, fmt(p.distance, 2) + ' מ׳', 400, 68, chalk, 25);
  roundBox(ctx, 209, 324, 382, 54, 11, '#24344d', '#9186a3');
  text(ctx, f > 0 ? 'דחייה מכל צד' : 'משיכה מכל צד', 474, 351, chalk, 21);
  text(ctx, fmt(Math.abs(f) * 1000) + ' mN', 301, 351, '#ffdbb1', 25);
}

const challenge = (setup, target, task, predict, choices, answer, why, hint, resultReading) => ({
  setup,
  target,
  task,
  predict,
  choices,
  answer,
  why,
  hint,
  ...(resultReading ? { resultReading } : {}),
});
const options = (...labels) => labels.map((label, value) => ({ value, label }));
const mediumValue = (p) => mediums[p.medium];
const liquidDensity = (p) => (p.liquid === 0 ? 1000 : 800);
const compassDirection = (b) =>
  Math.abs(b) < 0.01 ? 'צפונה' : fmt(Math.abs(b), 0) + '° ' + (b < 0 ? 'מערבה מהצפון' : 'מזרחה מהצפון');

export const phenomenaScenes = [
  {
    id: 'wave-rope',
    title: 'מיתר הכוכבים',
    concept: 'תדירות ואורך גל',
    intro: 'שלחי גל לאורך חבל ובדקי מה קורה למרחק שבין שתי פסגות.',
    controls: [
      {
        id: 'frequency',
        label: 'תנודות בשנייה',
        min: 0.5,
        max: 2,
        step: 0.25,
        value: 1,
        unit: 'Hz',
      },
      { id: 'speed', label: 'מהירות הגל', min: 2, max: 4, step: 0.5, value: 2, unit: 'מ׳/שנ׳' },
    ],
    duration: 6,
    draw: drawRope,
    readout(p) {
      const m = ropeWave(p.frequency, 0, 0, p.speed);
      const rate = p.frequency === 1 ? 'תנודה אחת בשנייה' : 'תדירות ' + fmt(p.frequency, 2) + ' הרץ';
      return 'אורך גל ' + fmt(m.wavelength, 2) + ' מ׳ · ' + rate;
    },
    fact: source('בשנייה אחת גל עובר מרחק השווה לתדירות כפול אורך הגל.', '16-9-waves'),
    modelNote:
      'רואים קטע מחבל שכבר מתנודד בקצב קבוע. המרחקים האופקיים במטרים. החרוז הכתום מחובר לאותה נקודה בחבל.',
    challenges: [
      challenge(
        { frequency: 1, speed: 2 },
        { frequency: 2 },
        'כווני לשתי תנודות בשנייה.',
        'קצה החבל מתנודד פעמיים בשנייה במקום פעם אחת. מהירות הגל נשארת קבועה. מה יקרה למרחק בין שתי פסגות שכנות?',
        ['יקטן בחצי', 'יגדל פי שניים'],
        0,
        'בכל שנייה הגל מתקדם שני מטרים. עכשיו נוצרות בשנייה הזאת שתי פסגות במקום אחת. המרווח בין פסגות שכנות מתקצר משני מטרים למטר אחד.',
        'דמייני שהפסגה הראשונה כבר יצאה לדרך. אם הפסגה הבאה יוצאת מוקדם יותר, כמה רחוק תספיק הראשונה להתרחק ממנה?',
      ),
      challenge(
        { frequency: 1, speed: 2 },
        { speed: 4 },
        'העלי את מהירות הגל ל־4 מ׳/שנ׳.',
        'היד שולחת פסגה אחת בכל שנייה. הגל מתקדם כעת ארבעה מטרים בשנייה. איזה מרחק יהיה בין פסגה אחת לבאה אחריה?',
        ['מטר אחד', 'שני מטרים', 'ארבעה מטרים'],
        2,
        'בתנודה אחת עוברת שנייה, ובשנייה הגל עובר ארבעה מטרים.',
        'השאירי את קצב המקור בתנודה אחת בשנייה.',
      ),
      challenge(
        { frequency: 2, speed: 3 },
        { frequency: 1 },
        'הורידי את התדירות לתנודה אחת בשנייה.',
        'החרוז הכתום קשור לנקודה אחת בחבל. אם היד תעבור משתי תנודות בשנייה לתנודה אחת, איך ישתנה מה שתראי בחרוז?',
        ['יתקדם לאורך החבל', 'יתנודד לאט יותר', 'יתנודד מהר יותר'],
        1,
        'החרוז נשאר באותו מקום אופקי ומשלים פחות תנודות בכל שנייה.',
        'עקבי אחרי החרוז, לא אחרי הפסגה.',
      ),
      challenge(
        { frequency: 1, speed: 4 },
        { speed: 2 },
        'הורידי את המהירות ל־2 מ׳/שנ׳.',
        'נשארים בקצב של תנודה אחת בשנייה, אבל הגל מתקדם עכשיו שני מטרים בשנייה במקום ארבעה. מה יהיה המרחק בין שתי פסגות שכנות?',
        ['שני מטרים', 'ארבעה מטרים', 'שמונה מטרים'],
        0,
        'המקור משלים תנודה אחת בשנייה והגל מתקדם שני מטרים בזמן הזה.',
        'חלקי את המהירות במספר התנודות בשנייה.',
      ),
      challenge(
        { frequency: 1, speed: 2 },
        { frequency: 0.5 },
        'כווני לחצי תנודה בשנייה.',
        'בקצב החדש החרוז משלים חצי תנודה בכל שנייה. כמה זמן ייקח לחרוז לרדת מהנקודה הכי גבוהה ולעלות אליה בחזרה?',
        ['חצי שנייה', 'שנייה', 'שתי שניות'],
        2,
        'חצי תנודה בכל שנייה מצטרפת לתנודה מלאה אחרי שתי שניות.',
        'ספרי כמה שניות צריך כדי לצבור שני חצאים.',
      ),
    ],
  },
  {
    id: 'sound-medium',
    title: 'מברק בקול',
    concept: 'קול וחומר',
    intro: 'שלחי קול אל המקלט דרך אוויר, מים או ריק.',
    controls: [
      {
        id: 'medium',
        label: 'במה עובר הקול?',
        min: 0,
        max: 2,
        step: 1,
        value: 0,
        options: options(...mediumNames),
      },
      { id: 'distance', label: 'מרחק המקלט', min: 100, max: 400, step: 50, value: 300, unit: 'מ׳' },
    ],
    duration: 6,
    draw: drawSound,
    audioArrival(p) {
      const { arrival } = soundPulse(mediumValue(p), 0, p.distance);
      return arrival === null ? null : arrival * soundTimeScale;
    },
    gesture(x) {
      return { distance: snap((x * 800 - 82) / 1.58, 100, 400, 50) };
    },
    readout(p, t) {
      const m = soundPulse(mediumValue(p), t / soundTimeScale, p.distance);
      return m.speed
        ? (m.arrived ? 'הקול הגיע' : 'מאז השידור') +
            ' · ' +
            fmt(m.arrived ? m.arrival : t / soundTimeScale, 2) +
            ' שנ׳ · ' +
            m.speed +
            ' מ׳/שנ׳'
        : 'ריק · אין חומר שיעביר את הקול';
    },
    fact: {
      text: 'קול הוא הפרעה שעוברת בחומר. במים מתוקים הוא מתפשט מהר יותר מאשר באוויר.',
      source: 'OpenStax · Physics',
      url: 'https://openstax.org/books/physics/pages/14-1-speed-of-sound-frequency-and-wavelength',
    },
    modelNote:
      'מהירויות קירוב ליד טמפרטורת החדר. התצוגה מואטת פי ארבעה. הנקודות מייצגות חלקיקים שמתנועעים הלוך ושוב עם מעבר ההפרעה.',
    challenges: [
      challenge(
        { medium: 0, distance: 300 },
        { medium: 1 },
        'בחרי מים מתוקים.',
        'הרמקול והמקלט נשארים במרחק 300 מטר זה מזה. ממלאות את הדרך במים במקום באוויר. מתי יגיע הקול לעומת המדידה באוויר?',
        ['מאוחר יותר', 'מוקדם יותר', 'באותו זמן'],
        1,
        'באותו מרחק, מהירות גדולה יותר פירושה זמן הגעה קצר יותר.',
        'השווי את מיקום הקו הכתום לאחר אותו זמן.',
      ),
      challenge(
        { medium: 1, distance: 300 },
        { medium: 2 },
        'רוקני את המסלול ובחרי ריק.',
        'שאבנו את כל החומר בין הרמקול למקלט. כשנפעיל את הרמקול במסלול הריק, מה יקלוט המקלט?',
        ['קול חלש יותר', 'קול מאוחר יותר', 'שום אות קול'],
        2,
        'בריק אין חלקיקים שמעבירים את ההפרעה מן המקור למקלט.',
        'הסתכלי מה נעלם בין הרמקול למקלט.',
      ),
      challenge(
        { medium: 0, distance: 100 },
        { distance: 200 },
        'הרחיקי את המקלט ל־200 מ׳.',
        'באוויר הרחקנו את המקלט ממאה מטר למאתיים מטר. מה יקרה לזמן שעובר מהשידור ועד שהקול נקלט?',
        ['יוכפל', 'יישאר קבוע', 'יקטן בחצי'],
        0,
        'המרחק הוכפל ומהירות הקול באותו אוויר נשארה קבועה.',
        'השווי את הדרך שכבר עבר האות לדרך החדשה.',
      ),
      challenge(
        { medium: 1, distance: 400 },
        { distance: 200 },
        'קרבי את המקלט ל־200 מ׳ במים.',
        'הקול עובר במים בשתי ההרצות. קירבנו את המקלט מארבע מאות מטר למאתיים מטר. כמה זמן ייקח לקול להגיע לעומת ההרצה הראשונה?',
        ['פי שניים', 'חצי מהזמן', 'אותו זמן'],
        1,
        'באותם מים עובר הקול חצי מן הדרך בחצי מן הזמן.',
        'מה השתנה הפעם, החומר או המרחק?',
      ),
      challenge(
        { medium: 2, distance: 200 },
        { medium: 0 },
        'מלאי את המסלול באוויר.',
        'כשהמסלול היה ריק, שום קול לא הגיע למקלט. עכשיו מילאנו אותו באוויר. מה יקרה כשנשדר שוב?',
        ['המקלט יקלוט קול', 'הקול עדיין לא יעבור'],
        0,
        'חלקיקי האוויר יכולים להעביר את תנודת המקור עד למקלט.',
        'חפשי את חזית ההפרעה בין הנקודות.',
      ),
    ],
  },
  {
    id: 'mirror-ray',
    title: 'מראת המצפה',
    concept: 'החזרת אור',
    intro: 'הטי מראה וגלי לאן תפנה הקרן החוזרת.',
    controls: [{ id: 'tilt', label: 'הטיית המראה', min: -20, max: 20, step: 5, value: 0, unit: '°' }],
    duration: 4,
    draw: drawMirror,
    gesture(x, y) {
      let a = Math.atan2(y * 400 - 276, x * 800 - 396) / DEG;
      if (a > 90) a -= 180;
      if (a < -90) a += 180;
      return { tilt: snap(a, -20, 20, 5) };
    },
    readout(p) {
      const m = mirrorRay(p.tilt);
      return (
        'ביחס לאנך · זווית פגיעה ' +
        fmt(m.incidence, 0) +
        '° · זווית החזרה ' +
        fmt(m.reflection, 0) +
        '°'
      );
    },
    fact: source(
      'זווית הפגיעה שווה לזווית ההחזרה. את שתיהן מודדים מקו הניצב למראה בנקודת הפגיעה.',
      '25-2-the-law-of-reflection',
    ),
    modelNote:
      'המראה ישרה והקרן הנכנסת קבועה. הקו המקווקו הוא האנך למראה. הנקודה הנעה מסמנת את מסלול האור בהילוך המחשה.',
    challenges: [
      challenge(
        { tilt: 0 },
        { tilt: 10 },
        'הטי את המראה ל־10°.',
        'הטינו את המראה בעשר מעלות. הקו המקווקו מפריד בין הקרן הנכנסת לקרן החוזרת. איך ישתוו הזוויות ששתי הקרניים יוצרות עם הקו?',
        ['הן יישארו שוות', 'זווית ההחזרה תהיה גדולה יותר'],
        0,
        'האנך מסתובב עם המראה, ושתי הזוויות נמדדות ביחס לאותו אנך.',
        'השווי את שתי הקשתות משני צידי הקו המקווקו.',
      ),
      challenge(
        { tilt: 0 },
        { tilt: -10 },
        'הטי את המראה ל־‎−10°.',
        'תחילה הקרן החוזרת יצרה זווית של 35° עם הקו המקווקו. בהטיית המראה למינוס עשר מעלות, הקו מתקרב לכיוון שממנו מגיע האור. מה יקרה לזווית ההחזרה?',
        ['תגדל ל־45°', 'תישאר 35°', 'תקטן ל־25°'],
        2,
        'במצב הזה האנך מתקרב לכיוון שממנו האור מגיע. שתי הזוויות קטנות ל־25°.',
        'התחילי מהזווית 35° ובדקי לאיזה צד זז האנך.',
      ),
      challenge(
        { tilt: 0 },
        { tilt: 5 },
        'כווני את המראה ל־5°.',
        'הפנס נשאר במקום. מסובבות את המראה בחמש מעלות מהמצב הראשון. בכמה מעלות ישתנה הכיוון של החץ החוזר?',
        ['5°', '10°', '0°'],
        1,
        'כשהקרן הנכנסת קבועה, סיבוב מראה בחמש מעלות מסובב את הקרן החוזרת בעשר.',
        'השווי את הכיוון של החץ הירוק לפני ההטיה ואחריה.',
      ),
      challenge(
        { tilt: 15 },
        { tilt: 0 },
        'החזירי את המראה ל־0°.',
        'מחזירות את המראה מהטיה של 15° למצב אופקי. הפנס נשאר מכוון לאותה נקודה. איזו קרן תשנה כיוון?',
        ['רק הנכנסת', 'שתיהן', 'רק החוזרת'],
        2,
        'מקור האור נשאר במקומו. שינוי המראה מכוון מחדש את הקרן המוחזרת.',
        'בדקי איזה חץ מתחיל במקור האור.',
      ),
      challenge(
        { tilt: -15 },
        { tilt: -5 },
        'העבירי את ההטיה מ־‎−15° ל־‎−5°.',
        'בהטיית מראה של מינוס 15 מעלות נמדדה זווית החזרה של 20°. כעת ההטיה היא מינוס 5 מעלות והקו המקווקו מתרחק מהקרן הנכנסת. מה תהיה זווית ההחזרה?',
        ['30°', '20°', '5°'],
        0,
        'זווית הפגיעה גדלה מעשרים לשלושים מעלות, וגם זווית ההחזרה גדלה לשלושים.',
        'מדדי מן האנך שמשתנה יחד עם המראה.',
      ),
    ],
  },
  {
    id: 'electric-loop',
    curiosity: { id: 'orchid-lamp', visible: (p) => p.closed === 1 },
    title: 'מעגל האספקה',
    concept: 'זרם ומטען',
    intro: 'סגרי מסלול לסוללה ובדקי כמה מטען חוצה את המד בכל שנייה.',
    controls: [
      {
        id: 'closed',
        label: 'מפסק',
        min: 0,
        max: 1,
        step: 1,
        value: 1,
        options: options('פתוח', 'סגור'),
      },
      { id: 'resistance', label: 'התנגדות', min: 3, max: 12, step: 3, value: 6, unit: 'Ω' },
    ],
    duration: 6,
    draw: drawCircuit,
    readout(p, t) {
      const m = directCurrent(6, p.resistance, !!p.closed);
      return 'זרם ' + fmt(m.current, 2) + ' אמפר · עברו ' + fmt(m.current * t, 2) + ' קולון';
    },
    fact: source(
      'בנגד אוהמי הזרם שווה למתח חלקי ההתנגדות. אמפר אחד פירושו קולון אחד של מטען שעובר בכל שנייה.',
      '20-section-summary',
    ),
    modelNote:
      'סוללה אידאלית של 6 וולט, חוטים בעלי התנגדות זניחה ונגד יחיד. הנקודות מדגימות את כיוון הזרם המוסכם ואת קצב מעבר המטען.',
    challenges: [
      challenge(
        { closed: 0, resistance: 6 },
        { closed: 1 },
        'סגרי את המפסק.',
        'כשהמפסק היה פתוח, מד המטען הראה אפס. מה יקרה למספר על המד אחרי שנסגור את המפסק ונפעיל את המעגל?',
        ['המד יישאר באפס', 'המספר על המד יגדל עם הזמן'],
        1,
        'נוצר מסלול שלם וזרם עובר דרך המד.',
        'עקבי אחרי החיבור בחלק העליון של המעגל.',
      ),
      challenge(
        { closed: 1, resistance: 6 },
        { resistance: 12 },
        'העלי את ההתנגדות ל־12 אוהם.',
        'במעגל הסגור יש סוללה של 6 וולט. מחליפות את הנגד של 6 אוהם בנגד של 12 אוהם. כמה מטען יעבור במד בכל שנייה?',
        ['2 קולון', '1 קולון', 'חצי קולון'],
        2,
        '6 וולט חלקי 12 אוהם נותנים חצי אמפר, כלומר חצי קולון בשנייה.',
        'המתח קבוע וההתנגדות הוכפלה.',
      ),
      challenge(
        { closed: 1, resistance: 6 },
        { resistance: 3 },
        'הורידי את ההתנגדות ל־3 אוהם.',
        'עם נגד של 6 אוהם עבר במעגל זרם של אמפר אחד. מה יקרה לזרם כשנחבר לאותה סוללה נגד של 3 אוהם?',
        ['הזרם יגדל לשני אמפר', 'הזרם יקטן לחצי אמפר', 'הזרם יירד לאפס'],
        0,
        'חצי התנגדות באותו מתח נותנת זרם כפול, מ־1 ל־2 אמפר.',
        'חלקי שישה וולט בשלושה אוהם.',
      ),
      challenge(
        { closed: 1, resistance: 3 },
        { closed: 0 },
        'פתחי את המפסק.',
        'פותחות את המפסק ומתחילות הרצה חדשה. כמה מטען יעבור במד בשנייה הראשונה?',
        ['2 קולון', 'אפס קולון', '6 קולון'],
        1,
        'במעגל הפתוח אין מסלול רציף ולכן הזרם במודל הוא אפס.',
        'חפשי היכן החיבור נקטע.',
      ),
      challenge(
        { closed: 1, resistance: 12 },
        { resistance: 6 },
        'בחרי התנגדות של 6 אוהם.',
        'מחברות נגד של 6 אוהם לסוללה של 6 וולט וסוגרות את המעגל. כמה מטען יצטבר במונה עד סוף שש השניות?',
        ['קולון אחד', 'שלושה קולון', 'שישה קולון'],
        2,
        'הזרם הוא אמפר אחד, כלומר קולון אחד עובר בכל שנייה. אחרי שש שניות המונה מראה שישה קולון.',
        'כפלי את המטען לשנייה במספר השניות.',
      ),
    ],
  },
  {
    id: 'compass-current',
    title: 'מצפן ליד תיל',
    concept: 'שדה מגנטי',
    intro: 'הזרימי זרם בתיל ובדקי לאיזה צד תסתובב המחט.',
    controls: [
      { id: 'current', label: 'זרם בתיל', min: -3, max: 3, step: 1, value: 0, unit: 'A' },
      { id: 'radius', label: 'מרחק המצפן', min: 1, max: 5, step: 1, value: 2, unit: 'ס״מ' },
    ],
    duration: 3,
    draw: drawCompass,
    gesture(x, y) {
      return { radius: snap((304 - y * 400) / 43, 1, 5, 1) };
    },
    readout(p) {
      const b = compassField(p.current, p.radius / 100);
      return 'הקצה האדום מצביע ' + compassDirection(b.bearing);
    },
    fact: source(
      'זרם בתיל ישר יוצר סביבו שדה מגנטי מעגלי. השדה מתחזק כשהזרם גדל וכשמתקרבים לתיל.',
      '22-9-magnetic-fields-produced-by-currents-amperes-law',
    ),
    modelNote:
      'מבט מלמעלה. המצפן מצפון לתיל ישר וארוך, בשדה רקע צפוני של 20 מיקרוטסלה. זרם חיובי יוצא מהמסך אלייך. המחט מראה את כיוון השדה הכולל.',
    challenges: [
      challenge(
        { current: 0, radius: 2 },
        { current: 2 },
        'בחרי זרם חיובי של 2 אמפר.',
        'הקצה האדום של המצפן הצביע צפונה. המצפן נמצא מעל התיל בציור. לאן יפנה הקצה האדום כשיעבור זרם של 2 אמפר החוצה מן המסך?',
        ['יסטה מצפון לכיוון מזרח', 'ימשיך להצביע בדיוק צפונה', 'יסטה מצפון לכיוון מערב'],
        2,
        'מצפון לתיל, הזרם שיוצא מהמסך מוסיף שדה מערבה לשדה הצפוני.',
        'עקבי אחרי כיוון החצים המעגליים במקום המצפן.',
      ),
      challenge(
        { current: 2, radius: 2 },
        { current: -2 },
        'הפכי את הזרם ל־‎−2 אמפר.',
        'כשהזרם יצא מהמסך, הקצה האדום סטה מצפון לכיוון מערב. עכשיו הופכות רק את כיוון הזרם. לאן יפנה הקצה האדום?',
        ['יסטה מצפון לכיוון מזרח', 'יצביע בדיוק דרומה', 'יישאר באותה זווית לכיוון מערב'],
        0,
        'השדה של התיל מתהפך, אבל שדה הרקע עדיין פונה צפונה.',
        'כיוון זרם הפוך מחליף את כיוון החצים סביב התיל.',
      ),
      challenge(
        { current: 2, radius: 2 },
        { radius: 4 },
        'הרחיקי את המצפן ל־4 ס״מ.',
        'מרחיקות את המצפן מהתיל מ־2 ל־4 סנטימטרים ומשאירות את אותו זרם. לאן יצביע הקצה האדום בהשוואה למדידה הראשונה?',
        ['רחוק יותר מסימון צפון', 'קרוב יותר לסימון צפון', 'בדיוק לאותו כיוון כמו קודם'],
        1,
        'השדה של התיל נחלש עם המרחק. לשדה הצפוני הקבוע יש כעת השפעה יחסית גדולה יותר.',
        'השווי את עוצמת ההשפעה של התיל קרוב ורחוק.',
      ),
      challenge(
        { current: -3, radius: 3 },
        { current: 0 },
        'אפסי את הזרם בתיל.',
        'מפסיקות לגמרי את הזרם בתיל ומשאירות את המצפן במקומו. לאיזה כיוון יצביע הקצה האדום?',
        ['דרומה', 'מערבה', 'צפונה'],
        2,
        'כשאין זרם נותר רק שדה הרקע הצפוני.',
        'בדקי איזה שדה קיים גם בלי הזרם.',
      ),
      challenge(
        { current: 1, radius: 2 },
        { current: 3 },
        'העלי את הזרם מ־1 ל־3 אמפר.',
        'מעלות את הזרם מאמפר אחד לשלושה אמפר. המצפן נשאר באותו מקום. מה יקרה לזווית שבין הקצה האדום לסימון צפון?',
        ['הזווית תגדל', 'הזווית תקטן אך תישאר מעל אפס', 'הזווית תרד לאפס'],
        0,
        'באותו מרחק, הזרם הגדול יותר יוצר שדה מערבי חזק יותר.',
        'המיקום וכיוון הזרם נשארים קבועים.',
      ),
    ],
  },
  {
    id: 'thermal-particles',
    title: 'תא החלקיקים',
    concept: 'טמפרטורה ותנועה',
    intro: 'געי באטום כדי לעקוב אחריו. שני את הטמפרטורה והשווי את אורך השובל הכתום באותו פרק זמן.',
    controls: [
      { id: 'temperature', label: 'טמפרטורה', min: 100, max: 600, step: 50, value: 300, unit: 'K' },
    ],
    duration: 7,
    draw: drawGas,
    createView: createThermalView,
    gesture(x, y) {
      if (x < 638 / 800 || x > 725 / 800) return {};
      const base = 264,
        high = 67;
      return { temperature: snap(100 + (500 * (base - y * 400)) / (base - high), 100, 600, 50) };
    },
    readout(p) {
      return (
        'טמפרטורה ' +
        p.temperature +
        ' קלווין (' + Number((p.temperature - 273.15).toFixed(2)) + ' °C) · מהירות אופיינית ' +
        Math.round(heliumGas(p.temperature).rmsSpeed) +
        ' מ׳/שנ׳'
      );
    },
    fact: source(
      'בגז אידאלי האנרגיה הקינטית הממוצעת של תנועת האטומים גדלה ביחס ישר לטמפרטורה בקלווין.',
      '13-4-kinetic-theory-atomic-and-molecular-explanation-of-pressure-and-temperature',
    ),
    modelNote:
      'בכלי סגור נעים 36 אטומי הליום בשלושה ממדים. האטומים מוגדלים והתנועה מואטת. השובל הכתום מראה את חצי השנייה האחרונה בשעון ההדמיה. בדגם האטומים מוחזרים מדופנות הכלי. המהירות האופיינית מחושבת לכל הקבוצה משורש ממוצע ריבועי המהירויות.',
    challenges: [
      challenge(
        { temperature: 200 },
        { temperature: 400 },
        'חממי את הגז ל־400 קלווין.',
        'מחממות את ההליום מ־200 ל־400 קלווין. איך תשתנה מהירות התנועה של האטומים כקבוצה?',
        ['האטומים ינועו לאט יותר בממוצע', 'האטומים ינועו מהר יותר בממוצע', 'מהירות התנועה הממוצעת תישאר כמו קודם'],
        1,
        'בטמפרטורה גבוהה יותר גדלה אנרגיית התנועה הממוצעת של האטומים.',
        'עקבי אחרי המרחק שהאטום הכתום עובר באותו זמן.',
      ),
      challenge(
        { temperature: 400 },
        { temperature: 100 },
        'קררי מ־400 ל־100 קלווין.',
        'מקררות את ההליום מ־400 ל־100 קלווין. מה יראה מד המהירות בהשוואה לקריאה הראשונה?',
        ['חצי מהמהירות הקודמת', 'רבע מהמהירות הקודמת', 'אותה מהירות כמו קודם'],
        0,
        'הטמפרטורה ירדה לרבע, והמהירות האופיינית תלויה בשורש הטמפרטורה.',
        'איזה מספר בריבוע שווה לרבע?',
      ),
      challenge(
        { temperature: 300 },
        { temperature: 600 },
        'בחרי 600 קלווין.',
        'ב־300 קלווין יש לכל אטום בממוצע כמות מסוימת של אנרגיה בזכות התנועה שלו. מה יקרה לאנרגיית התנועה הממוצעת כשנחמם ל־600 קלווין?',
        ['אותה כמות אנרגיה כמו קודם', 'חצי מכמות האנרגיה הקודמת', 'פי שניים מכמות האנרגיה הקודמת'],
        2,
        'הטמפרטורה בקלווין הוכפלה, ולכן גם אנרגיית התנועה הממוצעת הוכפלה.',
        'אנרגיית התנועה הממוצעת גדלה באותו יחס כמו הטמפרטורה בקלווין. מה היחס בין שתי הטמפרטורות?',
        (p) => p.temperature + ' קלווין · אנרגיית תנועה ממוצעת לאטום, ביחס למדידה הראשונה: פי ' +
          fmt(heliumGas(p.temperature).meanKineticEnergy / heliumGas(300).meanKineticEnergy, 2),
      ),
      challenge(
        { temperature: 200 },
        { temperature: 500 },
        'חממי את תא ההליום מ־200 ל־500 קלווין. המכסה נשאר סגור.',
        'כל נקודה בתא מייצגת אטום הליום אחד. אחרי שנחמם את התא הסגור מ־200 ל־500 קלווין, כמה אטומים נספור בהשוואה להתחלה?',
        ['נספור פחות אטומים מאשר בהתחלה', 'נספור בדיוק אותו מספר אטומים', 'נספור יותר אטומים מאשר בהתחלה'],
        1,
        'לפני החימום ואחריו נספרו בדגם 36 אטומים. החימום האיץ את התנועה שלהם. התא נשאר סגור, כך שאף אטום לא נכנס ולא יצא.',
        'עקבי אחרי נקודה כשהיא מגיעה לדופן. מה קורה לה שם?',
        (p) => p.temperature + ' קלווין · ' + heliumGas(p.temperature).atomCount + ' אטומי הליום בדגם',
      ),
      challenge(
        { temperature: 100 },
        { temperature: 400 },
        'חממי מ־100 ל־400 קלווין.',
        'מחממות את ההליום מ־100 ל־400 קלווין. מה יראה מד המהירות של קבוצת האטומים בהשוואה להתחלה?',
        ['פי שניים מהמהירות הקודמת', 'פי ארבעה מהמהירות הקודמת', 'חצי מהמהירות הקודמת'],
        0,
        'שורש של ארבע הוא שתיים. טמפרטורה גדולה פי ארבעה נותנת מהירות אופיינית כפולה.',
        'השווי את היחס בין שתי הטמפרטורות בקלווין.',
      ),
    ],
  },
  {
    id: 'liquid-pressure',
    title: 'המצוף הצולל',
    concept: 'לחץ ועומק',
    intro: 'הורידי חיישן בנוזל וראי כמה לחץ מוסיף הנוזל שמעליו.',
    controls: [
      { id: 'depth', label: 'עומק החיישן', min: 0, max: 12, step: 1, value: 3, unit: 'מ׳' },
      {
        id: 'liquid',
        label: 'נוזל',
        min: 0,
        max: 1,
        step: 1,
        value: 0,
        options: options(...liquidNames),
      },
    ],
    duration: 3,
    draw: drawPressure,
    gesture(x, y) {
      return { depth: snap(((y * 400 - 69) / 241) * 12, 0, 12, 1) };
    },
    readout(p) {
      return (
        'תוספת לחץ הנוזל ' +
        fmt(waterPressure(p.depth, liquidDensity(p)) / 1000, 1) +
        ' קילופסקל בעומק ' +
        p.depth +
        ' מ׳'
      );
    },
    fact: source(
      'בנוזל במנוחה תוספת הלחץ גדלה ביחס ישר לעומק, לצפיפות הנוזל ולתאוצת הכבידה.',
      '11-4-variation-of-pressure-with-depth-in-a-fluid',
    ),
    modelNote:
      'מוצגת תוספת הלחץ ביחס לפני הנוזל. צפיפות המים 1,000 ק״ג למ״ק וצפיפות השמן בדוגמה 800 ק״ג למ״ק. הלחץ באותו עומק פועל בכל הכיוונים.',
    challenges: [
      challenge(
        { depth: 3, liquid: 0 },
        { depth: 6 },
        'הורידי את החיישן לעומק 6 מ׳.',
        'מורידות חיישן מעומק 3 מטרים לעומק 6 מטרים באותם מים. איזה לחץ יוסיפו עכשיו המים שמעל החיישן?',
        ['אותה תוספת לחץ כמו קודם', 'פי שניים מתוספת הלחץ הקודמת', 'חצי מתוספת הלחץ הקודמת'],
        1,
        'בעומק כפול עמוד הנוזל שמעל החיישן גבוה פי שניים.',
        'השווי את גובה פני המים מעל כל מיקום.',
      ),
      challenge(
        { depth: 6, liquid: 0 },
        { liquid: 1 },
        'החליפי את המים בשמן.',
        'חיישן בעומק 6 מטרים מודד כמה לחץ מוסיף הנוזל שמעליו. אם נחליף את המים בשמן פחות צפוף ונשאיר אותו עומק, איך תשתנה הקריאה?',
        ['קטנה יותר', 'זהה', 'גדולה יותר'],
        0,
        'השמן שבניסוי פחות צפוף מן המים, ולכן תוספת הלחץ קטנה יותר.',
        'השווי את הצפיפות באותו גובה של עמוד נוזל.',
      ),
      challenge(
        { depth: 8, liquid: 1 },
        { depth: 0 },
        'העלי את החיישן אל פני השמן, עומק 0.',
        'מעלות את החיישן מעומק 8 מטרים עד פני השמן. המד מודד רק את הלחץ שמוסיף השמן. מה הוא יראה עכשיו?',
        ['פי שניים מתוספת הלחץ בעומק', 'אותה תוספת לחץ כמו בעומק', 'אפס תוספת לחץ'],
        2,
        'בפני הנוזל אין מעל החיישן עמוד שמן. לחץ האוויר עדיין קיים.',
        'המד משווה ללחץ שעל פני הנוזל.',
      ),
      challenge(
        { depth: 12, liquid: 0 },
        { depth: 4 },
        'העלי את החיישן לעומק 4 מ׳.',
        'מעלות את החיישן מעומק 12 מטרים לעומק 4 מטרים באותם מים. איזה חלק מתוספת הלחץ הקודמת הוא ימדוד עכשיו?',
        ['חצי', 'שליש', 'רבע'],
        1,
        'ארבעה מטרים הם שליש משנים־עשר מטרים, והצפיפות נשארה קבועה.',
        'השווי את יחס העומקים.',
      ),
      challenge(
        { depth: 2, liquid: 1 },
        { depth: 7 },
        'הורידי את החיישן לעומק 7 מ׳ בשמן.',
        'מורידות את החיישן מעומק 2 מטרים לעומק 7 מטרים בשמן. מאיזה כיוון השמן ילחץ חזק יותר על החיישן?',
        ['בכל הכיוונים', 'רק מלמעלה', 'רק מלמטה'],
        0,
        'הלחץ בנקודה בנוזל שקט גדל לכל הכיוונים יחד.',
        'השווי את ארבעת החצים סביב החיישן.',
      ),
    ],
  },
  {
    id: 'charge-forces',
    title: 'זוג המטענים',
    concept: 'משיכה ודחייה חשמלית',
    intro: 'קרבי שני מטענים מקובעים או החליפי סימן, וגלי איך משתנים חצי הכוח.',
    controls: [
      {
        id: 'distance',
        label: 'מרחק בין המרכזים',
        min: 0.5,
        max: 1.5,
        step: 0.25,
        value: 1,
        unit: 'מ׳',
      },
      {
        id: 'sign',
        label: 'המטען הימני',
        min: -1,
        max: 1,
        step: 2,
        value: 1,
        options: [
          { value: 1, label: 'חיובי' },
          { value: -1, label: 'שלילי' },
        ],
      },
    ],
    duration: 3,
    draw: drawCharges,
    gesture(x) {
      return { distance: snap((2 * Math.abs(x * 800 - 400)) / 400, 0.5, 1.5, 0.25) };
    },
    readout(p) {
      const f = electricForce(1, p.sign, p.distance);
      return (f > 0 ? 'דחייה' : 'משיכה') + ' · ' + fmt(Math.abs(f) * 1000, 1) + ' מיליניוטון על כל מטען';
    },
    fact: source(
      'מטענים שווי סימן דוחים זה את זה ומטענים מנוגדי סימן מושכים זה את זה. גודל הכוח קטן לפי ריבוע המרחק.',
      '18-3-coulombs-law',
    ),
    modelNote:
      'שני מטענים נקודתיים מוחזקים במקומם. גודל כל מטען הוא מיקרוקולון אחד. החצים מציינים את הכוחות החשמליים, וגודלם יחסי לעוצמה.',
    challenges: [
      challenge(
        { distance: 1, sign: 1 },
        { sign: -1 },
        'החליפי את המטען הימני לשלילי.',
        'הכדור השמאלי נשאר חיובי והימני הופך לשלילי. מה יראו עכשיו חצי הכוח ליד שני הכדורים?',
        ['משיכה זה אל זה', 'דחייה זה מזה', 'אפס כוח'],
        0,
        'למטענים יש כעת סימנים מנוגדים, ולכן הכוחות פונים פנימה.',
        'השווי בין שני הסימנים על הכדורים.',
      ),
      challenge(
        { distance: 0.5, sign: 1 },
        { distance: 1 },
        'הרחיקי מחצי מטר למטר אחד.',
        'מרחיקות שני מטענים חיוביים מחצי מטר למטר שלם. איזה חלק מכוח הדחייה המקורי יראה מד הכוח?',
        ['חצי מהכוח המקורי', 'רבע מהכוח המקורי', 'כל הכוח המקורי'],
        1,
        'המרחק הוכפל. ריבוע המרחק גדל פי ארבעה והכוח קטן לרבע.',
        'השתמשי בריבוע של היחס בין המרחקים.',
      ),
      challenge(
        { distance: 1.5, sign: -1 },
        { distance: 0.75 },
        'הקטיני את המרחק ל־0.75 מ׳.',
        'מקרבות מטען חיובי ומטען שלילי ממרחק של מטר וחצי למחצית המרחק. איך ישתנה גודל כוח המשיכה ביניהם?',
        ['יקטן בחצי', 'יוכפל', 'יגדל פי ארבעה'],
        2,
        'המרחק קטן בחצי ולכן הכוח גדל פי ארבעה. סימני המטענים נשארו מנוגדים.',
        'החצים נשארים פנימה. בדקי את אורכם.',
      ),
      challenge(
        { distance: 1, sign: -1 },
        { sign: 1 },
        'החזירי את המטען הימני לחיובי.',
        'הופכות את המטען הימני משלילי לחיובי ומשאירות את שני הכדורים באותו מרחק. מה ישתנה בחצי הכוח?',
        ['רק הכיוון', 'רק הגודל', 'גם הגודל וגם הכיוון'],
        0,
        'גודלי המטענים והמרחק נשמרו. הסימן מחליף משיכה בדחייה.',
        'בדקי אם האורך השתנה יחד עם כיוון החץ.',
      ),
      challenge(
        { distance: 1.5, sign: 1 },
        { distance: 0.5 },
        'קרבי מ־1.5 מ׳ לחצי מטר.',
        'מקרבות את שני המטענים החיוביים למרחק חצי מטר. אם נשווה את אורכי שני חצי הכוח באותו רגע, מה נראה?',
        ['החץ ליד הכדור השמאלי ארוך יותר', 'שני החצים שווים באורכם', 'החץ ליד הכדור הימני ארוך יותר'],
        1,
        'שני המטענים מפעילים זה על זה כוחות הדדיים שווים בגודלם והפוכים בכיוונם.',
        'השווי בין אורכי שני החצים באותו מצב.',
      ),
    ],
  },
];
