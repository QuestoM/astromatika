import { sky, orb, arrow, text, line, roundBox } from './space-art.js';

// All calculations use SI units. Time is laboratory time, measured from release.
const gravity = 9.8;
const nonnegativeTime = (t) => Math.max(0, t);

function coastSample(duration, time) {
  const t = nonnegativeTime(time);
  const accelerationWhilePushing = 0.8;
  const pushTime = Math.min(t, duration);
  const speed = accelerationWhilePushing * pushTime;
  const distance = 0.5 * accelerationWhilePushing * pushTime ** 2 + speed * (t - pushTime);
  return {
    distance,
    speed,
    acceleration: t < duration ? accelerationWhilePushing : 0,
    pushing: t < duration,
  };
}

function sledSample(force, mass, time) {
  const t = nonnegativeTime(time);
  const acceleration = force / mass;
  return { acceleration, speed: acceleration * t, distance: (acceleration * t ** 2) / 2 };
}

// Same 5 g sheet in both lanes. The model fixes orientation, density and effective
// drag area; it does not model paper flutter. D = k v², where k = ρ Cd A / 2.
const paperMass = 0.005;
const drag = { flat: 0.0108, compact: 0.0009 };
function dropSample(height, dragFactor, time) {
  const t = nonnegativeTime(time);
  const terminal = dragFactor ? Math.sqrt((paperMass * gravity) / dragFactor) : Infinity;
  const impactTime = dragFactor
    ? (terminal / gravity) * Math.acosh(Math.exp((height * gravity) / terminal ** 2))
    : Math.sqrt((2 * height) / gravity);
  const movingTime = Math.min(t, impactTime);
  const phase = (gravity * movingTime) / terminal;
  const fallen = dragFactor
    ? (terminal ** 2 / gravity) * Math.log(Math.cosh(phase))
    : (gravity * movingTime ** 2) / 2;
  const speedBeforeImpact = dragFactor ? terminal * Math.tanh(phase) : gravity * movingTime;
  const landed = t >= impactTime;
  return {
    height: landed ? 0 : Math.max(0, height - fallen),
    speed: landed ? 0 : speedBeforeImpact,
    impactTime,
    landed,
  };
}

const sledMass = 0.5;
function rampSample(height, length, time) {
  const acceleration = (gravity * height) / length;
  const bottomTime = Math.sqrt((2 * length) / acceleration);
  // The final frame records the instant the sled reaches the foot of the ramp.
  const t = Math.min(nonnegativeTime(time), bottomTime);
  const speed = acceleration * t;
  const progress = Math.min(1, (0.5 * acceleration * t ** 2) / length);
  const heightNow = height * (1 - progress);
  return {
    acceleration,
    bottomTime,
    progress,
    height: heightNow,
    speed,
    potential: sledMass * gravity * heightNow,
    kinetic: (sledMass * speed ** 2) / 2,
    total: sledMass * gravity * height,
    atBottom: time >= bottomTime,
  };
}

const leftMass = 2,
  leftRadius = 0.3,
  beamLength = 1.4,
  beamMass = 0.2;
const stopAngle = (12 * Math.PI) / 180;
function leverSample(rightMass, rightRadius, time) {
  // Positive angle is clockwise on the drawing. The centered beam has zero
  // gravitational moment. Fixed compact masses are approximated by point masses.
  const moment =
    leftMass * leftRadius ** 2 + rightMass * rightRadius ** 2 + (beamMass * beamLength ** 2) / 12;
  const horizontalTorque = (rightMass * rightRadius - leftMass * leftRadius) * gravity;
  const balanced = Math.abs(horizontalTorque) < 1e-10;
  let angle = 0,
    angularSpeed = 0,
    elapsed = 0,
    stopped = false;
  const target = nonnegativeTime(time);
  const alpha = (a) => (horizontalTorque * Math.cos(a)) / moment;
  // Midpoint stepping is independent of display frame rate.
  while (!balanced && !stopped && elapsed < target) {
    const dt = Math.min(1 / 240, target - elapsed);
    const middleSpeed = angularSpeed + (alpha(angle) * dt) / 2;
    const middleAngle = angle + (angularSpeed * dt) / 2;
    angle += middleSpeed * dt;
    angularSpeed += alpha(middleAngle) * dt;
    elapsed += dt;
    if (Math.abs(angle) >= stopAngle) {
      angle = Math.sign(angle) * stopAngle;
      angularSpeed = 0;
      stopped = true;
    }
  }
  return {
    angle,
    angularSpeed,
    stopped,
    balanced,
    moment,
    leftTorque: leftMass * gravity * leftRadius * Math.cos(angle),
    rightTorque: rightMass * gravity * rightRadius * Math.cos(angle),
    initialTorque: horizontalTorque,
  };
}
export const mechanicsModels = { coastSample, sledSample, dropSample, rampSample, leverSample };

const ink = '#f4f4e9',
  muted = '#afc7d4',
  mint = '#92ebd8',
  gold = '#ffd58c';
const lawSource = 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/newtons-laws-of-motion/';
const dragSource =
  'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/falling-object-with-air-resistance/';
const energySource =
  'https://openstax.org/books/college-physics-ap-courses/pages/7-3-gravitational-potential-energy';
const torqueSource =
  'https://openstax.org/books/college-physics-2e/pages/9-2-the-second-condition-for-equilibrium';
const number = (x) => String(Number(x.toFixed(2)));
const heightLabel = (meters) => ({0.5:'חצי מטר', 1:'מטר אחד', 1.5:'מטר וחצי', 2:'שני מטרים', 3:'שלושה מטרים'})[meters];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
function shape(ctx, vertices, fill, outline) {
  ctx.beginPath();
  vertices.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}
function horizontalRuler(ctx, left, y, scale, meters) {
  line(ctx, left, y, left + scale * meters, y, '#afd2dc', 2);
  for (let i = 0; i <= meters; i++) {
    const x = left + i * scale;
    line(ctx, x, y, x, y + 10, '#afd2dc', 2);
    if (i % 2 === 0) text(ctx, String(i), x, y + 29, muted, 17);
  }
  text(ctx, 'מטרים', left + scale * meters - 4, y + 53, muted, 16);
}
function prompt(setup, target, task, predict, choices, answer, why, hint) {
  return { setup, target, task, predict, choices, answer, why, hint };
}

function drawInertia(ctx, p, t) {
  sky(ctx, '#17203e', '#214965');
  const motion = coastSample(p.pulse, t),
    left = 74,
    scale = 95,
    y = 198,
    x = left + motion.distance * scale;
  horizontalRuler(ctx, left, 303, scale, 7);
  line(ctx, left, y + 29, 741, y + 29, '#426181', 2);
  // Stroboscopic position trace. Successive lights are half a second apart.
  for (let mark = 0; mark <= t + 1e-8; mark += 0.5) {
    dot(ctx, left + coastSample(p.pulse, mark).distance * scale, y + 29, 5, mark < p.pulse ? gold : mint);
  }
  if (p.pulse > 0 && t >= p.pulse) {
    const cutoffX = left + coastSample(p.pulse, p.pulse).distance * scale;
    line(ctx, cutoffX, y + 39, cutoffX, y + 68, gold, 2);
    text(ctx, 'כאן כבה המנוע', Math.max(105, cutoffX), y + 84, gold, 20);
  }
  if (motion.pushing && t > 0) {
    shape(
      ctx,
      [
        [x - 29, y - 9],
        [x - 64, y],
        [x - 29, y + 10],
      ],
      '#ff9960',
    );
    shape(
      ctx,
      [
        [x - 28, y - 5],
        [x - 51, y],
        [x - 28, y + 5],
      ],
      '#ffe6a4',
    );
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.3, 1.3);
  shape(
    ctx,
    [
      [-17, -11],
      [-27, -23],
      [-8, -15],
      [8, -12],
      [25, -4],
      [31, 0],
      [22, 10],
      [-18, 11],
      [-23, 5],
      [-23, -5],
    ],
    '#d9e3df',
    '#495673',
  );
  shape(
    ctx,
    [
      [-13, 6],
      [-24, 18],
      [1, 10],
    ],
    '#e69667',
  );
  orb(ctx, 5, -3, 8, '#76c4d0');
  line(ctx, -18, -5, -10, -5, '#986a65', 3);
  ctx.restore();
  if (motion.speed > 0.02) arrow(ctx, x, 252, x + motion.speed * 32, 252, mint, 4);
  text(
    ctx,
    t <= 0 ? 'מוכנה לדחיפה' : motion.pushing ? 'הדחף פועל' : 'המנוע כבוי',
    643,
    74,
    motion.pushing ? gold : ink,
    24,
  );
  text(ctx, 'נקודה בכל חצי שנייה', 170, 73, muted, 19);
  const lastMark = Math.floor(t * 2 + 1e-8) / 2;
  if (lastMark >= 1.5) {
    const gaps = [1, 0.5, 0].map(lag => {
      const end = lastMark - lag;
      return Math.round(100 * (coastSample(p.pulse, end).distance - coastSample(p.pulse, end - 0.5).distance));
    });
    text(ctx, 'רווחים אחרונים בס״מ  ⁦' + gaps.join(' · ') + '⁩', 202, 105, mint, 19);
  }
}

function drawSled(ctx, x, y, mass, force, color) {
  roundBox(ctx, x - 31, y - 16, 62, 18, 5, color, '#243447');
  line(ctx, x - 35, y + 5, x + 32, y + 5, '#d4e9ed', 4);
  for (let n = 0; n < mass; n++) {
    const bx = x - 20 + (n % 2) * 19,
      by = y - 31 - Math.floor(n / 2) * 15;
    roundBox(ctx, bx, by, 16, 14, 2, '#ffe0a3', '#885852');
  }
  if (force > 0) arrow(ctx, x + 29, y - 9, x + 29 + force * 12, y - 9, gold, 4);
}
function drawForce(ctx, p, t) {
  sky(ctx, '#223b48', '#172d40');
  const left = 73,
    scale = 74;
  horizontalRuler(ctx, left, 325, scale, 8);
  const rows = [
    { y: 162, name: 'גלשן הניסוי', force: p.force, mass: p.mass, color: '#65c2b9' },
    { y: 275, name: 'גלשן ייחוס', force: 2, mass: 2, color: '#ad9cce' },
  ];
  for (const row of rows) {
    const d = sledSample(row.force, row.mass, t).distance;
    const position = left + d * scale;
    text(ctx, row.name, 682, row.y - 64, ink, 23);
    text(ctx, row.mass + ' kg  ·  ' + row.force + ' N', 145, row.y - 65, muted, 18);
    line(ctx, left - 30, row.y + 10, 755, row.y + 10, '#527485', 6);
    line(ctx, left, row.y + 18, position, row.y + 18, row.color, 4);
    for (let i = 0; i <= 8; i++)
      line(ctx, left + i * scale, row.y + 7, left + i * scale, row.y + 14, '#dce5d7', 2);
    drawSled(ctx, position, row.y, row.mass, row.force, row.color);
    shape(ctx, [[position - 7, row.y + 21], [position + 7, row.y + 21], [position, row.y + 31]], row.color);
  }
}
const dropFloor = 310, dropMeters = 57.5, traceStep = 0.2;
const dropY = height => dropFloor - height * dropMeters;
const paperLanes = [
  { x: 253, flat: true, label: 'דף שטוח', k: drag.flat },
  { x: 538, flat: false, label: 'דף מקומט', k: drag.compact },
];

function drawFallingPaper(ctx, lane, y) {
  ctx.save();
  ctx.translate(lane.x, y);
  // The lowest point of each silhouette is exactly (x, 0) or on its baseline.
  // The same ink diamond, ruling and warm paper appear on both forms.
  if (lane.flat) {
    shape(ctx, [[-66,-19], [32,-30], [68,-13], [-34,0]], '#fff1bb', '#886941');
    shape(ctx, [[-34,0], [68,-13], [32,-30], [43,-16]], '#ecd298');
    for (let row = 0; row < 3; row++)
      line(ctx, -48+row*8, -18+row*4, 24+row*8, -26+row*4, '#87b9bd', 1.5);
    line(ctx, -32,-22, -5,-5, '#d7886e', 2);
    shape(ctx, [[-3,-21], [5,-25], [14,-22], [6,-17]], '#167e83');
  } else {
    shape(ctx, [[-30,-15], [-27,-29], [-11,-41], [3,-42], [19,-37],
      [31,-20], [26,-9], [10,-2], [-7,0], [-21,-6]], '#ffedb3', '#886941');
    shape(ctx, [[-27,-29], [-11,-41], [-6,-24], [-19,-18]], '#fff9d9');
    shape(ctx, [[-19,-18], [-6,-24], [3,-14], [-7,0]], '#d6b677');
    shape(ctx, [[-6,-24], [3,-42], [18,-33], [10,-22]], '#ead19a');
    shape(ctx, [[3,-14], [19,-29], [31,-20], [26,-9], [10,-2]], '#ddbf84');
    line(ctx, -20,-28,-11,-31, '#82b4b7', 2);
    line(ctx, 14,-15,24,-18, '#82b4b7', 2);
    line(ctx, -17,-13,-9,-7, '#ce866c', 2);
    shape(ctx, [[-6,-25], [0,-30], [8,-26], [2,-19]], '#167e83');
  }
  ctx.restore();
}

function drawDrop(ctx, p, t) {
  sky(ctx, '#172e45', '#142637');
  const glass = ctx.createLinearGradient(0, 65, 0, dropFloor);
  glass.addColorStop(0, '#28485c');
  glass.addColorStop(0.55, '#1c3b50');
  glass.addColorStop(1, '#183347');
  roundBox(ctx, 12, 6, 776, 387, 22, '#244355', '#71949a');
  roundBox(ctx, 21, 57, 758, 272, 14, glass, '#92b8bb');
  for (const x of [28, 772])
    for (const y of [20, 378]) {
      dot(ctx, x, y, 4, '#90a8a8');
      line(ctx, x-2, y+1, x+2, y-1, '#385862', 1.5);
    }
  const airLabel = p.air ? 'בתא יש אוויר' : 'תא ריק מאוויר';
  roundBox(ctx, 486, 13, 264, 37, 14, p.air ? '#345d60' : '#35465e');
  text(ctx, airLabel, 617, 32, '#f2fae8', 30);
  text(ctx, 'מאז השחרור  ' + t.toFixed(2) + ' שנ׳', 266, 32, '#fff4ce', 31);

  line(ctx, 395, 63, 395, dropFloor, '#51707b', 2);
  for (let half = 0; half <= 6; half++) {
    const y = dropY(half / 2);
    line(ctx, 83, y, half % 2 ? 98 : 757, y, half % 2 ? '#88a4a7' : '#486978', half % 2 ? 2 : 1.5);
    if (half % 2 === 0) text(ctx, (half / 2) + ' מ׳', 55, y, '#eef7ee', 31);
  }
  const release = dropY(p.height);
  ctx.save();
  ctx.setLineDash([9, 8]);
  line(ctx, 98, release, 675, release, '#efba75', 2);
  ctx.restore();
  text(ctx, 'שחרור', 718, release, '#ffce88', 26);
  line(ctx, 90, dropFloor+4, 759, dropFloor+4, '#111f2e', 9);
  line(ctx, 90, dropFloor, 759, dropFloor, '#edc583', 4);
  text(ctx, 'רצפה', 718, dropFloor-15, '#ffda9a', 26);

  for (const lane of paperLanes) {
    const k = p.air ? lane.k : 0;
    const sample = dropSample(p.height, k, t);
    text(ctx, lane.label + ' · 5 גרם', lane.x, 81, ink, 31);
    // A strobe records the same instants in both lanes. After impact the
    // timer stops and no further dots accumulate at the floor.
    for (let i = 1; i * traceStep <= t + 1e-8 && i * traceStep < sample.impactTime; i++) {
      const mark = dropSample(p.height, k, i * traceStep);
      dot(ctx, lane.x, dropY(mark.height), 5, '#c0e6db');
    }
    const shadow = lane.flat ? 55 : 24;
    const closeness = 1 - sample.height / 3;
    line(ctx, lane.x-shadow*closeness, dropFloor+2, lane.x+shadow*closeness, dropFloor+2, '#ab8d63', 4);
    drawFallingPaper(ctx, lane, dropY(sample.height));
    roundBox(ctx, lane.x-118, 337, 236, 46, 12, '#162c3c', sample.landed ? '#a7d7b4' : '#567384');
    const timer = sample.landed ? sample.impactTime.toFixed(2) + ' שנ׳' : '—';
    text(ctx, 'נחיתה  ' + timer, lane.x, 361, sample.landed ? '#c1efd0' : '#cad6d6', 31);
  }
}

const rampX = 85,
  rampY = 270,
  rampScale = 91;
function drawRamp(ctx, p, t) {
  sky(ctx, '#173843', '#264b55');
  const s = rampSample(p.height, p.length, t),
    run = Math.sqrt(p.length ** 2 - p.height ** 2);
  const x1 = rampX,
    y1 = rampY - p.height * rampScale,
    x2 = rampX + run * rampScale;
  shape(
    ctx,
    [
      [x1, y1],
      [x2, rampY],
      [x1, rampY],
    ],
    '#2f646c',
    '#71a5aa',
  );
  for (let i = 1; i < 5; i++) {
    const f = i / 5,
      x = x1 + f * (x2 - x1),
      y = y1 + f * (rampY - y1);
    line(ctx, x, y + 5, x, rampY, '#427880', 3);
  }
  line(ctx, x1, y1, x2, rampY, '#f4c98c', 5);
  line(ctx, 41, rampY + 4, 748, rampY + 4, '#728a9a', 3);
  line(ctx, x1 - 28, y1, x1 - 28, rampY, mint, 2);
  roundBox(ctx, x1 - 39, y1 - 11, 22, 22, 5, '#71bbac', '#c3edd9');
  line(ctx, x1 - 33, y1 - 2, x1 - 23, y1 - 2, '#214d51', 2);
  line(ctx, x1 - 33, y1 + 3, x1 - 23, y1 + 3, '#214d51', 2);
  line(ctx, x1 - 33, rampY, x1 - 23, rampY, mint, 2);
  text(ctx, number(p.height) + ' m', x1 + 35, y1 - 40, mint, 20);
  const x = x1 + s.progress * (x2 - x1),
    y = y1 + s.progress * (rampY - y1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(rampY - y1, x2 - x1));
  shape(
    ctx,
    [
      [-16, -3],
      [15, -3],
      [21, -9],
      [11, -14],
      [-15, -14],
    ],
    '#f5b681',
    '#744f58',
  );
  line(ctx, -16, -1, 18, -1, '#e1ebe8', 3);
  ctx.restore();
  const from = 83,
    barY = 337,
    scale = 59;
  roundBox(ctx, from, barY, 10 * scale, 17, 5, '#152e3b', '#67878f');
  ctx.fillStyle = '#ab9bd0';
  ctx.fillRect(from, barY + 2, s.potential * scale, 13);
  ctx.fillStyle = '#efb272';
  ctx.fillRect(from + s.potential * scale, barY + 2, s.kinetic * scale, 13);
  text(ctx, 'אנרגיית גובה  ⁦' + number(s.potential) + ' J⁩', 221, 318, '#d6bfe9', 19);
  text(ctx, 'אנרגיית תנועה  ⁦' + number(s.kinetic) + ' J⁩', 550, 318, '#ffcd95', 19);
  for (let joules = 0; joules <= 10; joules++) {
    const tick = from + joules * scale;
    line(ctx, tick, barY + 17, tick, barY + (joules % 2 ? 22 : 26), muted, 2);
    if (joules % 2 === 0) text(ctx, String(joules), tick, 377, ink, 19);
  }
  text(ctx, 'ג׳ול', 729, 377, muted, 19);
}
function moveRamp(x, y) {
  if (x < 0.02 || x > 0.25) return {};
  return { height: clamp(Math.round(((rampY - y * 400) / rampScale) * 2) / 2, 0.5, 2) };
}

const pivotX = 400,
  pivotY = 192,
  leverScale = 400;
function drawLever(ctx, p, t) {
  sky(ctx, '#283345', '#344555');
  const radius = p.arm / 100,
    s = leverSample(p.mass, radius, t),
    edge = (beamLength / 2) * leverScale;
  if (t > 0 && Math.abs(s.angle) > 0.025) {
    ctx.save();
    ctx.setLineDash([8, 8]);
    line(ctx, pivotX - edge, pivotY, pivotX + edge, pivotY, '#a8b9c3', 2);
    line(ctx, pivotX - 115, 104, pivotX - 83, 104, '#a8b9c3', 2);
    ctx.restore();
    text(ctx, 'גובה הקורה בשחרור', pivotX, 104, '#c9d9db', 18);
  }
  line(ctx, 61, 306, 739, 306, '#6f8790', 4);
  for (const side of [-1, 1]) {
    const x = pivotX + side * edge * Math.cos(stopAngle),
      y = pivotY + edge * Math.sin(stopAngle) + 6;
    roundBox(ctx, x - 12, y, 24, 306 - y, 6, '#586577', '#89929c');
    roundBox(ctx, x - 15, y - 2, 30, 8, 3, '#dba673');
  }
  shape(
    ctx,
    [
      [pivotX, pivotY - 4],
      [pivotX - 49, 306],
      [pivotX + 49, 306],
    ],
    '#8d9caa',
    '#596071',
  );
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(s.angle);
  roundBox(ctx, -edge, -7, edge * 2, 14, 4, '#d4b98d', '#705d53');
  for (let i = -6; i <= 6; i++)
    line(ctx, (i * leverScale) / 10, -6, (i * leverScale) / 10, 2, '#645b5d', 2);
  ctx.restore();
  dot(ctx, pivotX, pivotY, 9, '#f6df97');
  for (const [arm, m, color] of [
    [-leftRadius, leftMass, '#a79bd0'],
    [radius, p.mass, '#83d3bd'],
  ]) {
    const x = pivotX + leverScale * arm * Math.cos(s.angle),
      y = pivotY + leverScale * arm * Math.sin(s.angle);
    orb(ctx, x, y, 16 + 3 * m, color);
    text(ctx, m + ' kg', x, y - 35, ink, 19);
    arrow(ctx, x, y + 21, x, y + 21 + 9 * m, gold, 3);
  }
  text(
    ctx,
    t <= 0
      ? 'מוכנה לשחרור'
      : s.balanced
        ? 'מאוזנת'
        : s.stopped
          ? s.initialTorque > 0
            ? 'ימין למטה'
            : 'שמאל למטה'
          : s.initialTorque > 0
            ? 'ימין יורד'
            : 'שמאל יורד',
    pivotX,
    68,
    t <= 0 ? ink : s.balanced ? mint : gold,
    26,
  );
  text(ctx, 'שמאל · 30 ס״מ', 225, 354, '#d8c8ef', 21);
  text(ctx, 'ימין · ' + p.arm + ' ס״מ', 560, 354, mint, 21);
}
function moveWeight(x, y) {
  const dx = x * 800 - pivotX,
    dy = y * 400 - pivotY;
  if (dx < 18 || Math.abs(dy) > 72) return {};
  const centimeters = Math.round((Math.hypot(dx, dy) / leverScale) * 10) * 10;
  return { arm: clamp(centimeters, 10, 60) };
}

export const mechanicsScenes = [
  {
    id: 'inertia',
    title: 'מעבורת בדחיפה אחת',
    concept: 'התמדה',
    intro: 'החזיקי לדחיפה ושחררי. מה יקרה אחרי כיבוי המנוע?',
    holdControl: 'pulse',
    controls: [
      {
        id: 'pulse',
        label: 'משך הדחיפה',
        min: 0,
        max: 2,
        step: 0.01,
        missionStep: 0.5,
        value: 1,
        unit: 'שנ׳',
        format: (v) =>
          v === 1 ? 'שנייה אחת' : v === 2 ? 'שתי שניות' : v === 0.5 ? 'חצי שנייה' : v + ' שנ׳',
      },
    ],
    duration: 5,
    draw: drawInertia,
    readout(p, t) {
      if (t <= 0) return `מרחק 0 מ׳ · מהירות 0 מ׳/ש׳`;
      const s = coastSample(p.pulse, t);
      return `${s.pushing ? 'הדחף פועל' : 'המנוע כבוי'}. מרחק ${number(s.distance)} מ׳, מהירות ${number(s.speed)} מ׳ לשנייה.`;
    },
    fact: {
      text: 'כשהכוח השקול אפס, גוף ממשיך במהירות קבועה ובאותו כיוון. גם מנוחה נשמרת.',
      source: 'NASA Glenn · חוקי התנועה של ניוטון',
      url: lawSource,
    },
    modelNote:
      'מסלול ישר ללא חיכוך. המעבורת מתחילה במנוחה. בזמן הדחיפה התאוצה קבועה ושווה ל־0.8 מ׳ לשנייה בריבוע. נקודות האור מסמנות מיקום בכל חצי שנייה.',
    challenges: [
      prompt(
        { pulse: 0.5 },
        { pulse: 1 },
        'כווני את הדחיפה לשנייה אחת.',
        'איך תנוע המעבורת אחרי הכיבוי?',
        ['במהירות קבועה', 'תיעצר מיד', 'תמשיך להאיץ'],
        0,
        'אחרי הכיבוי אין כוח שקול. המרווחים בין הנקודות הבאות שווים.',
        'הביטי בנקודות שנוספות רק אחרי שהמנוע כבה.',
      ),
      prompt(
        { pulse: 1 },
        { pulse: 2 },
        'האריכי את הדחיפה משנייה אחת לשתי שניות.',
        'אחרי דחיפה של שתי שניות המנוע נכבה. לעומת דחיפה של שנייה אחת, איך תשתנה המהירות שבה המעבורת ממשיכה?',
        ['תקטן לחצי', 'תגדל פי שניים', 'תישאר זהה'],
        1,
        'אותה תאוצה פעלה זמן כפול. המהירות בסוף הדחיפה עלתה מ־0.8 ל־1.6 מ׳ לשנייה.',
        'המנוע מוסיף אותה מהירות בכל שנייה שבה הוא פועל.',
      ),
      prompt(
        { pulse: 1.5 },
        { pulse: 0.5 },
        'קצרי את הדחיפה לחצי שנייה.',
        'מה יקרה למרווחים בין הנקודות שאחרי הכיבוי, בהשוואה לדחיפה הקודמת?',
        ['יגדלו', 'יישארו זהים', 'יקטנו'],
        2,
        'דחיפה קצרה יותר משאירה מהירות נמוכה יותר. בחצי שנייה המעבורת עוברת מרחק קצר יותר.',
        'שתי הנקודות מייצגות תמיד אותו פרק זמן.',
      ),
      prompt(
        { pulse: 0.5 },
        { pulse: 1.5 },
        'כווני לדחיפה שנמשכת שנייה וחצי.',
        'אחרי הכיבוי המהירות היא 1.2 מ׳ לשנייה. כמה מטרים יעברו בשתי שניות נוספות?',
        ['2.4 מטרים', '1.2 מטרים', '3.6 מטרים'],
        0,
        'בכל שנייה עוברים 1.2 מטרים. שתי שניות של תנועה במהירות הזאת נותנות 2.4 מטרים.',
        'אחרי הכיבוי אותה מהירות נשמרת לאורך שתי השניות.',
      ),
      prompt(
        { pulse: 1 },
        { pulse: 0 },
        'כווני את משך הדחיפה לאפס.',
        'מה תעשה מעבורת שמתחילה במנוחה?',
        ['תנוע לאט', 'תישאר במקומה', 'תחזור אחורה'],
        1,
        'המעבורת התחילה במנוחה ולא קיבלה דחיפה. כל נקודות הזמן נרשמו באותו מקום.',
        'בדקי אם פועל כוח שיכול להתחיל את התנועה.',
      ),
    ],
  },
  {
    id: 'force-mass',
    title: 'מרוץ גלשני המטען',
    concept: 'כוח, מסה ותאוצה',
    intro: 'שני גלשנים יוצאים ממנוחה. בחרי כוח או מסה לגלשן העליון.',
    controls: [
      { id: 'force', label: 'הכוח על גלשן הניסוי', min: 0, max: 4, step: 1, value: 2, unit: 'ניוטון' },
      { id: 'mass', label: 'מסת גלשן הניסוי', min: 1, max: 4, step: 1, value: 2, unit: 'ק״ג' },
    ],
    duration: 2,
    draw: drawForce,
    readout(p, t) {
      if (t <= 0)
        return `שני הגלשנים במנוחה. מסת גלשן הניסוי ${p.mass} ק״ג, והכוח שנקבע להפעלה הוא ${p.force} ניוטון.`;
      const s = sledSample(p.force, p.mass, t),
        ref = sledSample(2, 2, t);
      return `הניסוי עבר ${number(s.distance)} מ׳ והייחוס ${number(ref.distance)} מ׳. תאוצת הניסוי ${number(s.acceleration)} מ׳ לשנייה בריבוע.`;
    },
    fact: {
      text: 'התאוצה היא הכוח השקול חלקי המסה. באותו כוח, מסה כפולה מקבלת חצי תאוצה.',
      source: 'NASA Glenn · החוק השני של ניוטון',
      url: lawSource,
    },
    modelNote:
      'שני הגלשנים נעים על מסילה אופקית ללא חיכוך. הכוח השקול קבוע למשך שתי שניות. לגלשן הייחוס מסה של 2 ק״ג וכוח של 2 ניוטון.',
    challenges: [
      prompt(
        { force: 2, mass: 2 },
        { force: 4, mass: 2 },
        'הגדילי רק את הכוח ל־4 ניוטון.',
        'איזה גלשן יעבור מרחק גדול יותר בשתי שניות?',
        ['גלשן הייחוס', 'גלשן הניסוי', 'שניהם יעברו אותו מרחק'],
        1,
        'המסות שוות, אבל על גלשן הניסוי פועל כוח כפול. הוא עבר 4 מטרים והייחוס עבר 2.',
        'השווי את אורכי חצי הכוח כששני המטענים שווים.',
      ),
      prompt(
        { force: 2, mass: 1 },
        { force: 2, mass: 4 },
        'הגדילי את מסת הניסוי מקילוגרם אחד לארבעה. השאירי את הכוח קבוע.',
        'מה יקרה לתאוצת גלשן הניסוי?',
        ['תגדל פי ארבעה', 'תישאר קבועה', 'תקטן לרבע'],
        2,
        'הכוח נשאר 2 ניוטון. כשאותו כוח מניע מסה גדולה פי ארבעה, התאוצה קטנה לרבע.',
        'חלקי את הכוח במסה בכל מצב.',
      ),
      prompt(
        { force: 2, mass: 2 },
        { force: 4, mass: 4 },
        'כווני ל־4 ניוטון ולמסה של 4 ק״ג.',
        'מי יתרחק יותר מנקודת ההתחלה?',
        ['המרחקים יהיו שווים', 'הגלשן הכבד', 'גלשן הייחוס'],
        0,
        'הכוח והמסה הוכפלו יחד. לשני הגלשנים אותה תאוצה, ולכן הם מגיעים לאותו קו.',
        'השווי את היחס בין הכוח למסה בשני הגלשנים.',
      ),
      prompt(
        { force: 4, mass: 4 },
        { force: 4, mass: 2 },
        'הקטיני את מסת הניסוי ל־2 ק״ג עם כוח של 4 ניוטון.',
        'איזה מרחק יעבור גלשן הניסוי בשתי שניות?',
        ['2 מטרים', '8 מטרים', '4 מטרים'],
        2,
        'התאוצה היא 2 מ׳ לשנייה בריבוע. המהירות עולה מאפס ל־4, כך שהמהירות הממוצעת היא 2 מ׳ לשנייה.',
        'הגלשן מתחיל במנוחה. חשבי מהי המהירות הממוצעת במשך הריצה.',
      ),
      prompt(
        { force: 2, mass: 2 },
        { force: 0, mass: 2 },
        'כווני את הכוח בגלשן הניסוי לאפס.',
        'מה יראה הסרגל כשהטיסה תסתיים?',
        ['שני הגלשנים באפס', 'רק גלשן הניסוי באפס', 'רק גלשן הייחוס באפס'],
        1,
        'גלשן הניסוי התחיל ממנוחה ונשאר שם. גלשן הייחוס המשיך לקבל כוח.',
        'כפתור הכוח שייך רק לגלשן העליון.',
      ),
    ],
  },
  {
    id: 'free-fall',
    title: 'תא הנפילה השקוף',
    concept: 'כבידה וגרר',
    intro: 'שחררי יחד דף שטוח ודף מקומט שמסתם שווה. השווי את שני שעוני הנחיתה.',
    controls: [
      { id: 'height', label: 'גובה השחרור', min: 1, max: 3, step: 1, value: 2, unit: 'מטרים', format: heightLabel },
      {
        id: 'air',
        label: 'בתוך התא',
        min: 0,
        max: 1,
        step: 1,
        value: 1,
        options: [
          { value: 0, label: 'ריק' },
          { value: 1, label: 'אוויר' },
        ],
      },
    ],
    duration: 3,
    draw: drawDrop,
    readout(p, t) {
      const flat = dropSample(p.height, p.air ? drag.flat : 0, t),
        compact = dropSample(p.height, p.air ? drag.compact : 0, t);
      const status = (s) =>
        s.landed ? 'נחת אחרי ' + number(s.impactTime) + ' שנ׳' : 'בגובה ' + number(s.height) + ' מ׳';
      return 'הדף השטוח ' + status(flat) + '. הדף המקומט ' + status(compact) + '.';
    },
    fact: {
      text: 'בריק פועלת כאן רק הכבידה. באוויר נוסף גרר שמתנגד לתנועה ותלוי בשטח, בצורה ובמהירות.',
      source: 'NASA Glenn · נפילה עם התנגדות אוויר',
      url: dragSource,
    },
    modelNote:
      'לכל דף מסה של 5 גרם. הכבידה היא 9.8 מ׳ לשנייה בריבוע. במודל הדף השטוח נשאר אופקי. כוח הגרר פרופורציוני לריבוע המהירות. לצורך ההדמיה נבחר מקדם של 0.0108 ק״ג למטר לדף השטוח ו־0.0009 למקומט. כל שעון נעצר במגע ברצפה.',
    challenges: [
      prompt(
        { height: 2, air: 1 },
        { height: 2, air: 0 },
        'הוציאי את האוויר מן התא ובחרי ״ריק״.',
        'איזה דף ייגע ראשון ברצפה?',
        ['השטוח', 'המקומט', 'שניהם יחד'],
        2,
        'בריק שני הדפים משתחררים ממנוחה מאותו גובה באותה תאוצת כבידה. זמני הנחיתה שווים.',
        'בתא ריק אין אוויר שיכול לעכב את הדף הרחב.',
      ),
      prompt(
        { height: 2, air: 0 },
        { height: 2, air: 1 },
        'החזירי אוויר לתא, בגובה שני מטרים.',
        'מי ינחת ראשון עכשיו?',
        ['הדף המקומט', 'הדף השטוח', 'שניהם יחד'],
        0,
        'באותה מהירות האוויר מפעיל על הדף השטוח גרר גדול יותר. הדף המקומט מגיע קודם.',
        'שני הדפים שוקלים אותו דבר. השווי כמה שטח פונה אל האוויר.',
      ),
      prompt(
        { height: 1, air: 0 },
        { height: 3, air: 0 },
        'בתא ריק, העלי את גובה השחרור לשלושה מטרים.',
        'איך ישתנו זמני הנחיתה?',
        ['רק זמן השטוח יתארך', 'שניהם יתארכו ויישארו שווים', 'שניהם יישארו כשהיו'],
        1,
        'יש דרך ארוכה יותר לעבור באותה תאוצת כבידה. גם מגובה חדש שני הדפים מגיעים יחד.',
        'הגובה השתנה לשני הדפים. מצב האוויר נשאר זהה.',
      ),
      prompt(
        { height: 1, air: 1 },
        { height: 3, air: 1 },
        'עם אוויר בתא, העלי את הגובה ממטר אחד לשלושה.',
        'איך ישתנה הפער בין זמני הנחיתה?',
        ['יצטמצם', 'יישאר קבוע', 'יגדל'],
        2,
        'בנפילה הארוכה הדף השטוח מבלה זמן רב יותר במהירות נמוכה משל הדף המקומט. השעונים מתרחקים זה מזה.',
        'השווי את הפרש השעונים בשני הגבהים.',
      ),
      prompt(
        { height: 1, air: 0 },
        { height: 2, air: 0 },
        'כווני לשני מטרים בתא ריק.',
        'כשהגובה מוכפל, מה קורה למשך הנפילה?',
        ['גדל, אבל פחות מפי שניים', 'גדל פי שניים בדיוק', 'נשאר זהה'],
        0,
        'הדפים מאיצים תוך כדי הנפילה. משך הנפילה גדל בערך פי 1.41 כשהגובה מוכפל.',
        'המטר השני מתחיל כשהדף כבר נע כלפי מטה.',
      ),
    ],
  },
  {
    id: 'ramp-energy',
    title: 'מסילת האנרגיה',
    concept: 'מגובה לתנועה',
    intro: 'הרימי את ראש המסילה ושחררי את המחליק. עקבי אחר שני הצבעים במד האנרגיה.',
    controls: [
      { id: 'height', label: 'גובה ההתחלה', min: 0.5, max: 2, step: 0.5, value: 1, unit: 'מטרים', format: heightLabel },
      { id: 'length', label: 'אורך המסילה', min: 3, max: 6, step: 1, value: 4, unit: 'מטרים' },
    ],
    duration: 4,
    draw: drawRamp,
    gesture: moveRamp,
    readout(p, t) {
      const s = rampSample(p.height, p.length, t);
      return (
        (s.atBottom ? 'צילום בתחתית. ' : '') +
        `גובה ${number(s.height)} מ׳, מהירות ${number(s.speed)} מ׳ לשנייה. אנרגיית גובה ${number(s.potential)} ג׳ול, תנועה ${number(s.kinetic)} ג׳ול.`
      );
    },
    fact: {
      text: 'בגלישה ממנוחה ללא חיכוך, אנרגיית הגובה שהמערכת מאבדת הופכת לאנרגיית תנועה. מהירות הסיום נקבעת לפי הירידה האנכית.',
      source: 'OpenStax · אנרגיית גובה כבידתית',
      url: energySource,
    },
    modelNote:
      'מחליק של חצי קילוגרם יוצא ממנוחה על מסילה ישרה ללא חיכוך. אפס הגובה בתחתית. סגול מסמן אנרגיית גובה, וכתום אנרגיית תנועה. התמונה האחרונה מתעדת את רגע ההגעה לתחתית.',
    challenges: [
      prompt(
        { height: 0.5, length: 4 },
        { height: 1, length: 4 },
        'הגביהי את קצה המסילה שממנו המחליק יוצא, מחצי מטר למטר.',
        'איך תשתנה אנרגיית התנועה בתחתית המסילה?',
        ['תקטן לחצי', 'תגדל פי שניים', 'תישאר זהה'],
        1,
        'אותה מסה התחילה בגובה כפול. בתחתית תקבלי 4.9 ג׳ול של אנרגיית תנועה במקום 2.45 ג׳ול.',
        'הביטי באורך הפס הסגול לפני השחרור.',
      ),
      prompt(
        { height: 1, length: 3 },
        { height: 1, length: 6 },
        'האריכי את המסילה משלושה לשישה מטרים. השאירי את הגובה על מטר.',
        'איך תשתנה המהירות בתחתית?',
        ['תגדל פי שניים', 'תקטן לחצי', 'תישאר זהה'],
        2,
        'השיפוע השתנה, אבל הגובה ההתחלתי והסופי נשארו זהים. אותה אנרגיית גובה עברה לתנועה.',
        'השווי את הפרש הגבהים בשתי הגלישות.',
      ),
      prompt(
        { height: 0.5, length: 4 },
        { height: 2, length: 4 },
        'העלי את הגובה מחצי מטר לשני מטרים.',
        'איך תשתנה מהירות המחליק בתחתית?',
        ['תגדל פי שניים', 'תגדל פי ארבעה', 'תישאר שווה'],
        0,
        'אנרגיית הגובה גדלה פי ארבעה. אנרגיית תנועה תלויה בריבוע המהירות, ולכן המהירות גדלה פי שניים.',
        'הכפלת מהירות דורשת אנרגיית תנועה גדולה פי ארבעה.',
      ),
      prompt(
        { height: 1, length: 3 },
        { height: 1, length: 6 },
        'השאירי גובה של מטר והעבירי את אורך המסילה לשישה מטרים.',
        'מתי יגיע המחליק לתחתית ביחס למסילה הקצרה?',
        ['מוקדם יותר', 'אחרי זמן כפול', 'באותו זמן'],
        1,
        'לשתי הגלישות אותה מהירות ממוצעת, כי שתיהן מתחילות במנוחה ומסתיימות באותה מהירות בתאוצה קבועה. במסילה הארוכה הדרך כפולה.',
        'חשבי על משך הגלישה ועל מהירות הסיום כשני מדדים שונים.',
      ),
      prompt(
        { height: 2, length: 4 },
        { height: 1, length: 4 },
        'כווני את הגובה למטר אחד.',
        'בתחתית המסילה, באיזה צבע תהיה האנרגיה במד?',
        ['כולה סגולה', 'חצי סגולה וחצי כתומה', 'כולה כתומה'],
        2,
        'בגובה האפס אנרגיית הגובה אפס. כל 4.9 הג׳ול מופיעים כאנרגיית תנועה בצבע כתום.',
        'זהי את הצבע של אנרגיית התנועה.',
      ),
    ],
  },
  {
    id: 'lever-balance',
    title: 'מאזני הסיפון',
    concept: 'מנוף ומומנט',
    intro: 'הזיזי את המשקולת הימנית לאורך הקורה. בדקי מתי הקורה נשארת מאוזנת.',
    controls: [
      { id: 'mass', label: 'המסה מימין', min: 1, max: 3, step: 1, value: 2, unit: 'ק״ג' },
      {
        id: 'arm',
        label: 'מרחק המשקולת הימנית מהציר',
        min: 10,
        max: 60,
        step: 10,
        value: 20,
        unit: 'ס״מ',
      },
    ],
    duration: 2,
    draw: drawLever,
    gesture: moveWeight,
    readout(p, t) {
      if (t <= 0)
        return `הקורה מוחזקת אופקית. משמאל 2 ק״ג ב־30 ס״מ, מימין ${p.mass} ק״ג ב־${p.arm} ס״מ.`;
      const s = leverSample(p.mass, p.arm / 100, t);
      const tilt = s.balanced ? 'הקורה מאוזנת' : s.angle > 0 ? 'הצד הימני נמוך יותר' : 'הצד השמאלי נמוך יותר';
      return (
        tilt + (s.stopped ? '. הקורה נוגעת במעצור. ' : '. ') +
        `מומנט המשקולת משמאל ${number(s.leftTorque)} ניוטון־מטר ומימין ${number(s.rightTorque)} ניוטון־מטר.`
      );
    },
    fact: {
      text: 'מומנט תלוי בכוח ובמרחק המאונך של קו פעולתו מהציר. במאזניים אופקיים יש איזון כשמומנט המשקל משמאל שווה למומנט המשקל מימין.',
      source: 'OpenStax · מומנט ואיזון',
      url: torqueSource,
    },
    modelNote:
      'משמאל קבועה מסה של 2 ק״ג במרחק 30 ס״מ. שתי המשקולות צמודות לקורה. משקל הקורה פועל דרך הציר. הקורה מתחילה אופקית ממנוחה ונעצרת במגע עם מעצור ב־12 מעלות. המד מציג את מומנטי המשקולות.',
    challenges: [
      prompt(
        { mass: 2, arm: 20 },
        { mass: 2, arm: 30 },
        'הזיזי את המשקולת הימנית למרחק 30 ס״מ.',
        'מה יקרה כשתשחררי את הקורה?',
        ['תישאר אופקית', 'שמאל ירד', 'ימין ירד'],
        0,
        'משני הצדדים יש 2 ק״ג באותו מרחק מהציר. המומנטים שווים.',
        'השווי גם את המסות וגם את המרחקים.',
      ),
      prompt(
        { mass: 1, arm: 30 },
        { mass: 1, arm: 60 },
        'הרחיקי את המשקולת של קילוגרם אחד ל־60 ס״מ מימין.',
        'מה תעשה הקורה?',
        ['הצד הכבד ירד', 'תישאר מאוזנת', 'הצד הרחוק ירד'],
        1,
        'חצי מהמסה במרחק כפול יוצרת אותו מומנט. קילוגרם ב־60 ס״מ מאזֵן שני קילוגרמים ב־30 ס״מ.',
        'הכפילי בכל צד את המסה במרחק.',
      ),
      prompt(
        { mass: 3, arm: 10 },
        { mass: 3, arm: 30 },
        'העבירי את המשקולת של 3 ק״ג למרחק 30 ס״מ.',
        'איזה צד ירד?',
        ['שמאל', 'אף צד', 'ימין'],
        2,
        'המרחקים שווים, ולמשקולת הימנית מסה גדולה יותר. המומנט מימין גדול יותר.',
        'כששתי הזרועות שוות, השווי את המסות.',
      ),
      prompt(
        { mass: 3, arm: 30 },
        { mass: 3, arm: 20 },
        'החזירי את המשקולת של 3 ק״ג למרחק 20 ס״מ.',
        'איך תיראה הקורה אחרי השחרור?',
        ['אופקית', 'נוטה לשמאל', 'נוטה לימין'],
        0,
        '3 כפול 20 מימין שווה ל־2 כפול 30 משמאל. לכן גם מומנטי המשקל שווים.',
        'למשקולת כבדה יכול להספיק מרחק קטן יותר מהציר.',
      ),
      prompt(
        { mass: 2, arm: 30 },
        { mass: 2, arm: 10 },
        'קרבי את המשקולת הימנית עד 10 ס״מ מהציר.',
        'מה יקרה למומנט הימני ברגע השחרור?',
        ['יגדל פי שלושה', 'יקטן לשליש', 'יישאר קבוע'],
        1,
        'הכוח נשאר קבוע והמרחק קטן לשליש. לכן מומנט המשקל מימין קטן לשליש.',
        'בדקי את המרחק מהציר לפני השינוי ואחריו.',
      ),
    ],
  },
];
