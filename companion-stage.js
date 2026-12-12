// The actors occupy the left third of each 640 × 235 set. The drawing
// coordinates are shared with pointer input so grabbing an object tracks it.
const width = 640,
  height = 235;
const ink = '#18333e',
  cream = '#fff0c7',
  brass = '#e0ae68';
const jade = '#79ddc7',
  apricot = '#ffb275';
function circle(g, x, y, r, color) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}
function line(g, points, color, thickness = 2) {
  g.beginPath();
  for (const [i, [x, y]] of points.entries()) i ? g.lineTo(x, y) : g.moveTo(x, y);
  g.strokeStyle = color;
  g.lineWidth = thickness;
  g.stroke();
}
function plate(g, x, y, w, h, r, fill, edge) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (edge) {
    g.lineWidth = 1.4;
    g.strokeStyle = edge;
    g.stroke();
  }
}
function gradient(g, x, y, x2, y2, stops) {
  const shade = g.createLinearGradient(x, y, x2, y2);
  stops.forEach(([stop, color]) => shade.addColorStop(stop, color));
  return shade;
}
function label(g, x, y, text, color = cream, size = 14) {
  g.font = '650 ' + size + 'px Rubik,Arial,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, x, y);
}
function star(g, x, y, outer, inner, color, rotation = 0) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2 + rotation,
      r = i % 2 ? inner : outer;
    const px = x + Math.cos(a) * r,
      py = y + Math.sin(a) * r;
    if (i) g.lineTo(px, py);
    else g.moveTo(px, py);
  }
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
function sparkle(g, x, y, r, color) {
  line(
    g,
    [
      [x, y - r],
      [x, y + r],
    ],
    color,
    r / 3
  );
  line(
    g,
    [
      [x - r * 0.7, y],
      [x + r * 0.7, y],
    ],
    color,
    r / 3
  );
}
function butterflyWing(g, x, side) {
  g.save();
  g.translate(x, 125);
  g.scale(side, 1);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(20, -67, 95, -73, 89, -35);
  g.bezierCurveTo(85, -13, 54, 0, 42, 4);
  g.bezierCurveTo(86, 4, 66, 57, 41, 52);
  g.bezierCurveTo(20, 49, 9, 20, 0, 6);
  g.closePath();
  g.fillStyle = gradient(g, 9, 46, 68, -52, [
    [0, '#5a8193'],
    [0.45, '#44b8ae'],
    [1, '#f6b360'],
  ]);
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = ink;
  g.stroke();
  line(
    g,
    [
      [8, 1],
      [52, -21],
      [74, -38],
    ],
    '#31515a'
  );
  line(
    g,
    [
      [9, 8],
      [43, 29],
      [49, 39],
    ],
    '#31515a'
  );
  [
    [65, -39, 5],
    [77, -46, 3],
    [52, -31, 3],
    [46, 30, 5],
  ].forEach(([a, b, r]) => circle(g, a, b, r, '#fff3cf'));
  g.restore();
}
function mirror(g, value, round) {
  plate(g, 226, 19, 395, 197, 11, '#f4e5bd', '#e0bd84');
  for (let x = 250; x <= 610; x += 32)
    line(
      g,
      [
        [x, 25],
        [x, 207],
      ],
      '#cab990',
      0.8
    );
  for (let y = 38; y < 206; y += 32)
    line(
      g,
      [
        [234, y],
        [613, y],
      ],
      '#cab990',
      0.8
    );
  const axis = 410 + 16 * value;
  g.fillStyle = 'rgba(81,157,174,.16)';
  g.fillRect(axis, 24, 614 - axis, 184);
  butterflyWing(g, 410, -1);
  butterflyWing(g, axis * 2 - 410, 1);
  line(
    g,
    [
      [408, 122],
      [408, 147],
    ],
    ink,
    5
  );
  line(
    g,
    [
      [408, 123],
      [400, 110],
    ],
    ink
  );
  line(
    g,
    [
      [408, 123],
      [415, 109],
    ],
    ink
  );
  g.setLineDash([3, 5]);
  line(
    g,
    [
      [axis, 42],
      [axis, 199],
    ],
    '#66594b',
    1.7
  );
  g.setLineDash([]);
  if (round && value >= 1) {
    const span = axis - 410;
    for (const side of [-1, 1]) {
      const end = axis + side * span;
      line(g, [[axis, 171], [axis, 180], [end, 180], [end, 171]], '#9b5129', 3);
      if (value % 2 === 0) label(g, (axis + end) / 2, 195, String(span / 32), '#65341f', 17);
    }
  }
  plate(g, axis - 13, 22, 26, 17, 5, brass, ink);
  line(
    g,
    [
      [axis - 6, 30],
      [axis + 6, 30],
    ],
    ink
  );
}
function receiver(g, x, lit, index) {
  line(
    g,
    [
      [x, 132],
      [x, 180],
    ],
    '#bab1a0',
    3
  );
  if (lit) circle(g, x, 128, 12, '#a4e5cc38');
  circle(g, x, 128, 6, lit ? jade : '#8a999a');
  plate(g, x - 17, 168, 34, 25, 5, lit ? '#326b67' : '#334953', '#9eab9d');
  if (lit) {
    g.save();
    g.translate(x, 181);
    if (g.getTransform().a < 0) g.scale(-1, 1);
    label(g, 0, 0, String(index), cream, 21);
    g.restore();
  }
}
function radio(g, value, round) {
  const x = 260, y = 128, length = 238, near = 0.417;
  g.save();
  if (round) {
    g.translate(2 * x + length * (1 + near), 0);
    g.scale(-1, 1);
  }
  for (let i = 0; i < 2; i++) {
    const t = value - i * 0.065;
    if (t >= 0 && t <= 1) {
      g.beginPath();
      g.arc(x, y, Math.max(0.1, length * t), -0.26, 0.15);
      g.lineWidth = i ? 1.5 : 3.8;
      g.strokeStyle = i ? '#7ae3d87a' : '#8cf9e2';
      g.stroke();
    }
  }
  line(
    g,
    [
      [228, 194],
      [608, 194],
    ],
    '#9bada5',
    2
  );
  receiver(g, x + length * near, value >= near, 1);
  receiver(g, x + length, value >= 1, 2);
  line(
    g,
    [
      [x - 13, 173],
      [x, 119],
      [x + 13, 173],
    ],
    brass,
    3
  );
  line(
    g,
    [
      [x - 8, 154],
      [x + 10, 163],
      [x - 12, 170],
    ],
    cream,
    1.7
  );
  circle(g, x, y, 5, apricot);
  plate(g, 231, 169, 57, 23, 6, '#ac6e4a', brass);
  for (let i = 0; i < 3; i++)
    line(
      g,
      [
        [238 + i * 5, 177],
        [238 + i * 5, 184],
      ],
      ink,
      2
    );
  circle(g, 274, 180, 4, value >= 0 ? jade : cream);
  g.restore();
}
// The dolls each weigh one unit. A sandbag adds one more. Their marks on
// the plank are equally spaced, so gravity cancels from the comparison.
export function seesawMeasure(round, position) {
  const left = round === 2 ? 1 : 4;
  const right = position + 1;
  const orange = round === 2 ? 2 : 1;
  const blue = round === 1 ? 2 : 1;
  const difference = blue * right - orange * left;
  return { left, right, orange, blue, difference };
}

function doll(g, x, blue, loaded) {
  // Legs hang in front of the plank. A tagged sandbag follows its rider.
  const fabric = blue ? '#3799c9' : '#ee8c3b';
  const shade = blue ? '#245878' : '#8b472e';
  g.save();
  g.translate(x, -10);
  g.scale(blue ? -1 : 1, 1);
  if (loaded) {
    plate(g, -40, -33, 29, 32, 9, '#a75135', '#663623');
    plate(g, -40, -29, 29, 13, 6, '#e4a05a', '#763e20');
    plate(g, -29, -24, 6, 9, 2, '#fee091', '#824727');
  }
  for (const side of [-1, 1]) {
    circle(g, 13 * side, -58, 9, shade);
    circle(g, 13 * side, -59, 7, fabric);
    circle(g, 13 * side, -59, 4, '#ffe6be');
    plate(g, 12 * side - 5, -5, 11, 26, 5, fabric, shade);
    plate(g, 12 * side - 5, 12, 15, 10, 5, '#fff0c7', shade);
  }
  plate(g, -17, -37, 34, 36, 14, fabric, shade);
  plate(g, -10, -26, 21, 22, 10, '#fff1d2');
  plate(g, -17, -33, 34, 7, 3, '#ffcf52', shade);
  circle(g, 0, -46, 20, shade);
  circle(g, 0, -47, 19, fabric);
  circle(g, 4, -41, 10, '#ffeacf');
  circle(g, 4, -45, 3.2, ink);
  for (const eye of [-6, 12]) {
    circle(g, eye, -50, 3, ink);
    circle(g, eye + 0.8, -51, 1, '#fff');
  }
  g.beginPath();
  g.arc(4, -41, 4, 0.2, Math.PI - 0.2);
  g.strokeStyle = shade;
  g.lineWidth = 1.3;
  g.stroke();
  line(g, [[26, -1], [26, -21]], '#2b525d', 5);
  line(g, [[20, -21], [32, -21]], '#e1ae50', 6);
  line(g, [[-9, -22], [4, -13], [24, -21]], shade, 11);
  line(g, [[-9, -23], [4, -14], [24, -22]], fabric, 9);
  circle(g, 24, -22, 5, '#ffebbc');
  g.restore();
}

const pivotX = 382;
const seatStep = 48;
function balance(g, value, round) {
  const { left, right, orange, blue, difference } = seesawMeasure(round, value);
  // The angle illustrates the direction of rotation, limited by the ground stops.
  const angle = Math.atan(difference * 0.075) * 0.81;
  g.beginPath();
  g.ellipse(pivotX, 205, 213, 10, 0, 0, 2 * Math.PI);
  g.fillStyle = '#774d3240';
  g.fill();
  g.beginPath();
  g.moveTo(pivotX, 122);
  g.lineTo(pivotX + 31, 199);
  g.lineTo(pivotX - 31, 199);
  g.closePath();
  g.fillStyle = gradient(g, pivotX - 16, 0, pivotX + 24, 0, [
    [0, '#6fb9a8'], [0.55, '#2d7773'], [1, '#214549'],
  ]);
  g.fill();
  plate(g, pivotX - 43, 195, 86, 11, 5, '#315958', '#263f3b');
  g.save();
  g.translate(pivotX, 136);
  g.rotate(angle);
  plate(g, -220, -10, 440, 19, 7, '#93512e', '#6b3823');
  plate(g, -220, -10, 440, 12, 6, '#f2b35f', '#925028');
  line(g, [[-215, -7], [215, -7]], '#ffe495', 2);
  for (let i = -4; i <= 4; i++) circle(g, i * seatStep, -1, 3, '#733d25');
  for (const [seat, color] of [[-left, '#ce622d'], [right, '#2879b9']])
    plate(g, seat * seatStep - 21, -13, 42, 8, 4, color, ink);
  doll(g, -left * seatStep, false, orange > 1);
  doll(g, right * seatStep, true, blue > 1);
  circle(g, 0, 0, 12, '#1e4850');
  circle(g, 0, 0, 8, '#ffecb3');
  circle(g, 0, 0, 4, '#ac6733');
  g.restore();
  for (let i = -4; i <= 4; i++) {
    const x = pivotX + i * seatStep;
    const active = i === -left || i === Math.round(right);
    const color = i < 0 ? '#a4441c' : '#155e91';
    plate(g, x - 17, 202, 34, 28, 9, active ? color : '#fff0d4', '#89552e');
    label(g, x, 217, i ? String(Math.abs(i)) : 'ציר', active ? '#fff' : ink, i ? 20 : 16);
  }
}
function parallax(g, value) {
  plate(g, 222, 22, 396, 179, 22, '#314d5a', brass);
  plate(
    g,
    232,
    32,
    376,
    159,
    16,
    gradient(g, 0, 32, 0, 191, [
      [0, '#15243d'],
      [1, '#29445b'],
    ]),
    '#6d8993'
  );
  for (let i = 0; i < 58; i++) {
    const x = 243 + ((i * 71) % 350) - value * 1.7,
      y = 42 + ((i * 31) % 140);
    circle(g, x, y, i % 7 === 0 ? 2.1 : 1, i % 4 === 0 ? '#e9edd7' : '#8bb8c3');
  }
  const nearest = 501 - value * 54;
  if (value > 0) {
    g.setLineDash([2, 4]);
    line(
      g,
      [
        [501, 91],
        [nearest, 91],
      ],
      '#fdc98d',
      1.5
    );
    g.setLineDash([]);
    sparkle(g, 501, 91, 8, '#ffe2ad77');
  }
  circle(g, nearest, 91, 13, '#f6bb6b33');
  star(g, nearest, 91, 12, 4.5, '#ffd691');
  const track = gradient(g, 0, 202, 0, 216, [
    [0, '#837659'],
    [1, '#374954'],
  ]);
  plate(g, 326, 199, 179, 16, 8, track, '#a89a7a');
  plate(g, 332 + value * 68, 201, 30, 12, 6, '#f5cf8e');
}
function shadows(g, value, round) {
  const lampX = 277,
    lampY = 79 - 14 * value,
    leafX = 411,
    leafY = 115,
    floor = 167;
  const tipFor = y => leafX + ((leafX - lampX) * (floor - leafY)) / (leafY - y);
  const shadowTip = tipFor(lampY);
  g.beginPath();
  g.moveTo(lampX, lampY);
  g.lineTo(shadowTip, floor);
  g.lineTo(lampX + 32, floor);
  g.closePath();
  g.fillStyle = gradient(g, lampX, lampY, shadowTip, floor, [
    [0, '#ffe49575'],
    [1, '#ffe49505'],
  ]);
  g.fill();
  plate(g, 238, floor, 380, 18, 6, '#9a9271', '#d8c69a');
  g.beginPath();
  g.ellipse((leafX + shadowTip) / 2, floor + 3, (shadowTip - leafX) / 2, 4, 0, 0, Math.PI * 2);
  g.fillStyle = '#394e4b';
  g.fill();
  if (round) {
    const target = tipFor(79 - 14 * 2);
    star(g, target, floor + 11, 10, 4, '#ffe278');
    line(g, [[target, floor - 8], [target, floor + 3]], cream, 2);
  }
  line(
    g,
    [
      [lampX - 12, 156],
      [lampX - 12, lampY],
      [lampX - 1, lampY],
    ],
    '#b5b4a1',
    4
  );
  circle(g, lampX, lampY, 13, '#ffdd8b4d');
  circle(g, lampX, lampY, 6, '#fff4ad');
  line(
    g,
    [
      [leafX, 150],
      [leafX, leafY],
    ],
    '#9dc893',
    3.6
  );
  for (const [dx, dy, s] of [
    [-10, -26, -0.45],
    [10, -16, 0.49],
  ]) {
    g.save();
    g.translate(leafX + dx, 150 + dy);
    g.rotate(s);
    g.beginPath();
    g.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
    g.fillStyle = jade;
    g.fill();
    g.restore();
  }
  circle(g, leafX, leafY + 3, 3, '#a9d08f');
  plate(g, leafX - 11, 147, 22, 19, 5, '#d38f66', '#8f5c49');
  plate(g, leafX - 14, 145, 28, 6, 2, '#ecb786');
  line(
    g,
    [
      [shadowTip, 173],
      [shadowTip, 181],
    ],
    cream,
    2
  );
}
function compound(g, value) {
  plate(g, 233, 26, 380, 181, 14, '#303f51', '#af9170');
  for (const [i, a] of [
    [0, 0],
    [1, 0.8],
    [2, 1.6],
    [3, 2.3],
    [4, 3.1],
  ])
    sparkle(g, 265 + i * 72, 47 + Math.sin(a) * 12, 2, '#c8bfa6');
  if (value < 0) {
    star(g, 354, 112, 29, 13, '#ffe199');
    label(g, 432, 113, '+', cream, 31);
    plate(g, 475, 90, 53, 47, 7, '#46576a', brass);
    label(g, 501, 113, '?', cream, 24);
    return;
  }
  if (value === 0) {
    star(g, 426, 114, 69, 25, '#e89260', -0.13);
    for (let arm = 0; arm < 5; arm++)
      for (let i = 1; i <= 4; i++) {
        const a = (arm * Math.PI * 2) / 5 - Math.PI / 2 - 0.13;
        circle(g, 426 + Math.cos(a) * i * 12, 114 + Math.sin(a) * i * 12, 3.8 - i * 0.48, '#ffcc88');
      }
  } else if (value === 1) {
    for (const [x, y, r] of [
      [395, 104, 18],
      [474, 76, 9],
      [459, 146, 12],
      [335, 133, 7],
      [513, 123, 4],
    ]) {
      circle(g, x, y, r * 1.7, '#f4dfae1f');
      sparkle(g, x, y, r, '#ffe0a0');
    }
  } else {
    g.save();
    g.translate(412, 109);
    g.rotate(-0.35);
    g.beginPath();
    g.ellipse(0, 0, 66, 27, 0, 0, Math.PI * 2);
    g.fillStyle = '#dcb23e';
    g.fill();
    line(
      g,
      [
        [-58, 4],
        [3, -11],
        [57, 5],
      ],
      '#f7dd71',
      3
    );
    g.restore();
    star(g, 463, 139, 32, 14, '#f6d64f', 0.28);
    star(g, 463, 139, 23, 11, '#ffe889', 0.28);
    circle(g, 463, 139, 3, '#967746');
  }
}
const render = { kepler: mirror, roni: radio, nitza: balance, lyra: parallax, luma: shadows, pip: compound };
export function drawEncounter(canvas, speaker, value, round = 0) {
  if (!canvas.clientWidth || !canvas.clientHeight) return;
  const ratio = Math.min(devicePixelRatio || 1, 3);
  const w = Math.round(canvas.clientWidth * ratio),
    h = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext('2d');
  if (!g) return;
  g.setTransform(w / width, 0, 0, h / height, 0, 0);
  g.clearRect(0, 0, width, height);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  render[speaker](g, value, round);
}
export function encounterPointerValue(speaker, rect, x, y) {
  const px = ((x - rect.left) * width) / rect.width,
    py = ((y - rect.top) * height) / rect.height;
  switch (speaker) {
    case 'kepler':
      return (px - 410) / 16;
    case 'nitza':
      return (px - pivotX) / seatStep - 1;
    case 'lyra':
      return (px - 347) / 68;
    case 'luma':
      return (79 - py) / 14;
  }
}
