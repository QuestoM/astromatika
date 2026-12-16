// Solid geometry in a common coordinate system. Y is up; the camera orbits Y.
const TAU = 2 * Math.PI;
const c = {
  brass: '#b58a48',
  gold: '#f2c77f',
  ivory: '#ebddbb',
  ink: '#233a49',
  teal: '#43716e',
  violet: '#9182ad',
  mint: '#80c7aa',
  wood: '#936243',
  navy: '#344969',
  glass: '#79bac2'
};
const tint = {
  thinking: '#9c81bd',
  skills: '#61aa9f',
  physics: '#73b49c',
  body: '#e98178',
  astronomy: '#8396d3',
  classroom: '#739db1',
  english: '#d8a76a'
};
const add = (a, b) => a.map((v, i) => v + b[i]),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  mul = (p, k) => p.map((v) => v * k);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0),
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
const norm = (v) => mul(v, 1 / (Math.hypot(...v) || 1)),
  center = (v) => v.reduce((n, p) => add(n, mul(p, 1 / v.length)), [0, 0, 0]);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function shade(hex, k) {
  return (
    'rgb(' +
    [1, 3, 5]
      .map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))
      .join(',') +
    ')'
  );
}

function layer() {
  const faces = [],
    light = norm([-0.36, 0.85, 0.43]);
  let place = (p) => p;
  function face(vertices, color, origin) {
    const points = vertices.map(place),
      mid = center(points);
    let n = norm(cross(sub(points[1], points[0]), sub(points[2], points[0])));
    if (origin && dot(n, sub(mid, place(origin))) < 0) n = mul(n, -1);
    const incidence = Math.max(0, dot(n, light));
    const glint =
      color === c.gold || color === c.brass
        ? 0.42 * Math.pow(Math.max(0, -0.65 * n[0] + 0.46 * n[1] + 0.59 * n[2]), 9)
        : 0;
    const exposure = 0.48 + 0.55 * incidence + 0.09 * Math.max(0, n[1]) + glint;
    faces.push({ points, mid, normal: n, fill: shade(color, exposure) });
  }
  function box(x, y, z, w, h, d, color) {
    // Narrow bevels pick up the skylight on wood blocks and enamel keys.
    const bevel = Math.min(0.8, h * 0.17, w * 0.1, d * 0.14);
    const rim = (yy, inset) => {
      const xx = w / 2 - inset,
        zz = d / 2 - inset,
        k = Math.min(bevel, xx * 0.4, zz * 0.4);
      return [
        [-xx + k, -zz],
        [xx - k, -zz],
        [xx, -zz + k],
        [xx, zz - k],
        [xx - k, zz],
        [-xx + k, zz],
        [-xx, zz - k],
        [-xx, -zz + k]
      ].map(([dx, dz]) => [x + dx, yy, z + dz]);
    };
    const bands = [
      rim(y - h / 2, bevel * 0.55),
      rim(y - h / 2 + bevel, 0),
      rim(y + h / 2 - bevel, 0),
      rim(y + h / 2, bevel)
    ];
    for (let t = 0; t < bands.length - 1; t++)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        face([bands[t][i], bands[t][j], bands[t + 1][j], bands[t + 1][i]], color, [x, y, z]);
      }
    face(bands[0], color, [x, y, z]);
    face(bands[3], color, [x, y, z]);
  }
  function tube(a, b, rA, rB, color, n = 16) {
    const axis = norm(sub(b, a)),
      side = norm(cross(axis, Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]));
    const up = cross(axis, side),
      from = [],
      to = [],
      mid = mul(add(a, b), 0.5);
    for (let i = 0; i < n; i++) {
      const theta = (TAU * i) / n,
        v = add(mul(side, Math.cos(theta)), mul(up, Math.sin(theta)));
      from.push(add(a, mul(v, rA)));
      to.push(add(b, mul(v, rB)));
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face([from[i], from[j], to[j], to[i]], color, mid);
    }
    face(from, color, mid);
    face(to, color, mid);
  }
  const disc = (x, z, y, r, h, color, n = 32) => tube([x, y, z], [x, y + h, z], r, r, color, n);
  function band(x, z, y, r, w, color, arc = TAU, start = 0) {
    if (arc <= 0) return;
    const count = Math.max(2, Math.ceil((64 * arc) / TAU)),
      at = (i, R) => [
        x + R * Math.sin(start + (arc * i) / count),
        y,
        z + R * Math.cos(start + (arc * i) / count)
      ];
    for (let i = 0; i < count; i++)
      face([at(i, r - w), at(i + 1, r - w), at(i + 1, r), at(i, r)], color, [x, y - 1, z]);
  }
  function globe(x, y, z, r, color) {
    const at = (k, i) => {
      const a = Math.PI * (k / 8 - 0.5),
        b = (TAU * i) / 16;
      return [
        x + r * Math.cos(a) * Math.sin(b),
        y + r * Math.sin(a),
        z + r * Math.cos(a) * Math.cos(b)
      ];
    };
    for (let k = 0; k < 8; k++)
      for (let i = 0; i < 16; i++) {
        const v = [at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)];
        if (k === 0) v.splice(0, 1);
        else if (k === 7) v.splice(2, 1);
        face(v, color, [x, y, z]);
      }
  }
  function local(x, y, z, a = 0) {
    const co = Math.cos(a),
      si = Math.sin(a);
    place = (p) => [x + p[0] * co + p[2] * si, y + p[1], z - p[0] * si + p[2] * co];
  }
  return { faces, face, box, tube, disc, band, globe, local };
}

function landmark(m, id) {
  const { box, tube, disc, globe, face } = m;
  if (id === 'thinking') {
    for (let y = 0; y < 2; y++)
      for (let z = 0; z < 2; z++)
        for (let x = 0; x < 2; x++) {
          if (x === 1 && y === 1 && z === 1) continue;
          box(
            (x - 0.5) * 10,
            9 + y * 10,
            (z - 0.5) * 10,
            9.5,
            9.5,
            9.5,
            [c.ivory, c.violet, c.mint][(x + y * 2 + z) % 3]
          );
        }
    box(9, 25, 7, 8.7, 8.7, 8.7, c.gold);
    // Recessed domino pips give the puzzle its scale from any viewing side.
    for (const [x, z] of [
      [-7, -7],
      [-3, -3],
      [4, -4],
      [-5, 5],
      [9, 7]
    ]) {
      disc(x, z, x === 9 ? 29.4 : 23.8, 1.05, 0.22, c.ink, 12);
    }
    for (const [x, y] of [
      [-6.8, 17.2],
      [-3.2, 20.8],
      [3.5, 7.5],
      [6.5, 10.5]
    ]) {
      tube([x, y, 9.72], [x, y, 9.82], 1, 1, c.ink, 10);
    }
  } else if (id === 'skills') {
    box(0, 5, 0, 28, 4, 19, c.wood);
    box(0, 7.2, 0, 26, 1.2, 17, c.brass);
    for (const x of [-7, 6]) {
      disc(x, -5, 8, 2.7, 4, c.gold);
      disc(x, -5, 12, 2, 1, c.ink);
    }
    // Twin terminals, the copper-wound electromagnet and the rocking key.
    tube([-7, 13, -5], [6, 13, -5], 2.7, 2.7, c.ink, 16);
    for (let x = -5.5; x < 5.6; x += 1.4) tube([x, 13, -5], [x + 0.8, 13, -5], 3, 3, '#b4734c', 12);
    tube([-8, 9, 4], [-8, 14, 4], 2.4, 2, c.brass);
    tube([-9, 14, 4], [10, 17, 4], 2, 1, c.ivory);
    disc(8, 4, 16, 4.4, 2.4, c.ink);
    disc(8, 4, 18.4, 4.4, 1, c.mint);
  } else if (id === 'physics') {
    disc(0, 0, 4, 7, 2.4, c.ink);
    tube([0, 6, 0], [0, 26, 0], 2.6, 1.2, c.brass);
    tube([-13, 23, 0], [13, 28, 0], 1.35, 1.35, c.gold);
    globe(0, 27, 0, 2.4, c.mint);
    disc(0, 0, 6.5, 3.5, 1, c.gold);
    tube([-0.9, 22, 0], [0, 29.7, 0], 0.72, 0, c.ivory, 8);
    for (const [x, h] of [
      [-12, 23],
      [12, 28]
    ]) {
      for (const z of [-4.1, 4.1]) tube([x, h, 0], [x, h - 8, z], 0.45, 0.45, c.ivory, 6);
      tube([x, h - 10.7, 0], [x, h - 8.2, 0], 1.8, 5.8, c.brass, 20);
      disc(x, 0, h - 8.2, 6.15, 0.65, c.gold, 20);
      tube([x, h - 7.55, 0], [x, h - 7.25, 0], 5.45, 3.8, '#a57848', 18);
      if (x < 0) {
        disc(x, 0, h - 7.2, 1.9, 2.6, c.ink, 10);
        disc(x, 0, h - 4.7, 1, 0.7, c.gold, 12);
      }
    }
  } else if (id === 'astronomy') {
    for (const [x, z] of [
      [-8, 5],
      [8, 6],
      [1, -9]
    ])
      tube([x, 4, z], [0, 16, 0], 1.1, 1.3, c.gold, 8);
    globe(0, 16, 0, 3.5, c.brass);
    tube([-10, 16, 2], [10, 27, -2], 3.4, 5.3, c.navy);
    tube([5, 24, -1], [10, 27, -2], 5.2, 5.5, c.gold);
    tube([10, 27, -2], [11, 27.5, -2.2], 4.5, 4.5, c.glass);
    tube([-14, 14, 2.8], [-10, 16, 2], 1.5, 2.7, c.brass);
    tube([-6, 18.25, 1.2], [-4.7, 18.96, 0.94], 4.1, 4.2, c.gold);
    tube([0, 21.6, 0], [1.15, 22.2, -0.23], 4.65, 4.7, c.brass);
    tube([-5, 22, -3], [3.1, 26.4, -4.6], 0.9, 1.4, c.ink, 10);
    tube([11, 27.5, -2.2], [11.22, 27.61, -2.24], 3.3, 3.3, '#467895', 20);
  } else if (id === 'body') {
    // A brass pulse monitor, visible from either side of the orbit.
    box(0,5,0,26,3,17,c.brass);
    box(0,17,0,32,22,7,c.mint);
    for (const z of [-1,1]) {
      box(0,17,z*3.5,28,18,1,c.ink);
      const trace=[[-12,16],[-7,16],[-4,19],[-2,11],[1,24],[4,16],[12,16]];
      for (let i=1;i<trace.length;i++)
        tube([...trace[i-1],z*4.3],[...trace[i],z*4.3],.8,.8,c.gold,8);
    }
    globe(10,29,0,2.1,tint.body);
  } else if (id === 'classroom') {
    box(0, 5, -0.5, 28, 2.4, 20, c.teal);
    box(0, 6.1, -0.5, 25.8, 1.6, 18.8, c.ivory);
    for (const sign of [-1, 1]) {
      const v = [
        [0, 6, 9],
        [sign * 13, 9, 9],
        [sign * 13, 9, -10],
        [0, 6, -10]
      ];
      face(
        v.map((p) => add(p, [0, -1.6, 0])),
        c.teal
      );
      face(v, c.ivory, [0, 0, 0]);
      for (let z = -6; z <= 5; z += 3.8)
        tube([sign * 2, 6.7, z], [sign * 10, 8.6, z], 0.28, 0.28, c.wood, 5);
    }
    tube([-8, 9, -4], [-4, 25, -11], 1.8, 1.8, c.gold, 6);
    tube([-4, 25, -11], [-3.5, 28, -12], 1.8, 0.15, c.wood, 6);
  } else {
    box(0, 6, 0, 25, 4.5, 17, c.wood);
    box(0, 8.5, 0, 23, 1.2, 15, c.brass);
    box(0, 18, -2.6, 23, 20.6, 3.4, c.teal);
    box(0, 18, -1.1, 20, 18, 1.4, c.ink);
    for (const x of [-9.9, 9.9])
      for (const y of [10, 26]) tube([x, y, -0.7], [x, y, 0.05], 0.75, 0.64, c.gold, 10);

    tube([-9, 9, 0], [0, 27, 0], 2.1, 2.1, c.ivory, 6);
    tube([9, 9, 0], [0, 27, 0], 2.1, 2.1, c.ivory, 6);
    tube([-5.8, 16, 0], [5.8, 16, 0], 1.45, 1.45, c.gold, 6);
  }
}

// Map the painted enamel onto a perspective grid. Each triangle has its own
// affine UV transform. An outer circular clip keeps the texture inside the lip.
const skinRadius = 128;
const skinSegments = 6;
const skinGrid = Array.from({ length: skinSegments + 1 }, (_, row) =>
  Array.from({ length: skinSegments + 1 }, (_, col) => [
    ((col / skinSegments) * 2 - 1) * skinRadius,
    0.15,
    ((row / skinSegments) * 2 - 1) * skinRadius
  ])
);
function circlePoints(x, z, height, radius, depth = radius) {
  return Array.from({ length: 64 }, (_, i) => {
    const a = (i * TAU) / 64;
    return [x + radius * Math.sin(a), height, z + depth * Math.cos(a)];
  });
}
const skinEdge = circlePoints(0, 0, 0.15, skinRadius);
function traceSurface(ctx, coordinates, project) {
  ctx.beginPath();
  coordinates.forEach((point, i) => {
    const p = project(point);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}
function paintEnamel(ctx, texture, project) {
  ctx.save();
  traceSurface(ctx, skinEdge, project);
  ctx.clip();
  if (texture?.complete && texture.naturalWidth) {
    const grid = skinGrid.map((row) => row.map(project));
    const tile = texture.naturalWidth / skinSegments;
    // The image has a narrow dark margin. Use only the inscribed disk.
    const crop = 0.974,
      inset = (texture.naturalWidth * (1 - crop)) / 2;
    function triangle(p, q, r, x, y, sign) {
      const size = tile * crop * sign,
        u = x * tile * crop + inset,
        v = y * tile * crop + inset;
      const a = (q.x - p.x) / size,
        b = (q.y - p.y) / size,
        c = (r.x - p.x) / size,
        d = (r.y - p.y) / size;
      ctx.save();
      ctx.transform(a, b, c, d, p.x - a * u - c * v, p.y - b * u - d * v);
      ctx.beginPath();
      // Slightly overscan each triangle to avoid an antialiased hairline seam.
      const pad = sign * 0.65;
      ctx.moveTo(u - pad, v - pad);
      ctx.lineTo(u + size + 2 * pad, v - pad);
      ctx.lineTo(u - pad, v + size + 2 * pad);
      ctx.closePath();
      ctx.clip();
      const sx = Math.max(0, Math.min(u, u + size) - 1),
        sy = Math.max(0, Math.min(v, v + size) - 1);
      const span = Math.abs(size) + 2;
      ctx.drawImage(texture, sx, sy, span, span, sx, sy, span, span);
      ctx.restore();
    }
    for (let row = 0; row < skinSegments; row++)
      for (let col = 0; col < skinSegments; col++) {
        triangle(grid[row][col], grid[row][col + 1], grid[row + 1][col], col, row, 1);
        triangle(
          grid[row + 1][col + 1],
          grid[row + 1][col],
          grid[row][col + 1],
          col + 1,
          row + 1,
          -1
        );
      }
  }
  const lit = project([-95, 0, 65]),
    far = project([100, 0, -80]);
  const wash = ctx.createLinearGradient(lit.x, lit.y, far.x, far.y);
  wash.addColorStop(0, 'rgba(255,223,165,.15)');
  wash.addColorStop(0.4, 'rgba(107,166,150,.02)');
  wash.addColorStop(1, 'rgba(2,18,30,.36)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

// Pool shadows under the pedestal and project the instruments onto the table
// along the same light axis used for their illuminated faces.
function castShadow(faces) {
  const points = faces.flatMap((f) => f.points.map(([x, y, z]) => [x + 0.46 * y, z - 0.33 * y]));
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function half(list) {
    const path = [];
    for (const p of list) {
      while (path.length > 1 && side(path.at(-2), path.at(-1), p) <= 0) path.pop();
      path.push(p);
    }
    path.pop();
    return path;
  }
  return [...half(points), ...half(points.reverse())].map(([x, z]) => [x, 0.4, z]);
}
function paintContact(ctx, shadows, project) {
  for (const { pool, hull } of shadows) {
    traceSurface(ctx, pool, project);
    ctx.fillStyle = 'rgba(0,9,18,.19)';
    ctx.fill();
    traceSurface(ctx, hull, project);
    ctx.fillStyle = 'rgba(3,16,22,.46)';
    ctx.fill();
  }
}

function construct(ids, progress) {
  const deck = layer(),
    engraving = layer(),
    craft = layer();
  deck.tube([0, -19, 0], [0, -15, 0], 114, 124, c.ink, 72);
  deck.tube([0, -15, 0], [0, -12, 0], 124, 126, '#64544a', 72);
  deck.disc(0, 0, -12, 126, 2, c.brass, 72);
  deck.tube([0, -10, 0], [0, -7, 0], 126, 132, c.brass, 72);
  deck.disc(0, 0, -7, 132, 4, c.navy, 72);
  deck.tube([0, -4.1, 0], [0, -2.8, 0], 132.2, 132.6, c.brass, 72);
  deck.tube([0, -2.8, 0], [0, -1.5, 0], 132.6, 131, c.gold, 72);
  deck.tube([0, -1.5, 0], [0, 0, 0], 131, 128, c.teal, 72);
  for (const r of [124, 113, 58]) engraving.band(0, 0, 0.4, r, r === 124 ? 1.2 : 0.65, c.brass);
  for (let i = 0; i < 60; i++) {
    const a = (TAU * i) / 60,
      d = [Math.sin(a), 0, Math.cos(a)];
    engraving.tube(
      add(mul(d, i % 5 === 0 ? 115 : 119), [0, 0.6, 0]),
      add(mul(d, 122), [0, 0.6, 0]),
      i % 5 === 0 ? 0.7 : 0.3,
      0.35,
      c.ivory,
      4
    );
  }
  const anchors = [],
    shadows = [];
  for (let i = 0; i < ids.length; i++) {
    const a = (i * TAU) / ids.length,
      x = 89 * Math.sin(a),
      z = 89 * Math.cos(a);
    const objectStart = craft.faces.length;
    craft.local(x, 0.8, z, a + 0.22);
    craft.disc(0, 0, 0, 21.5, 1.2, c.ink);
    craft.tube([0, 1.2, 0], [0, 3.8, 0], 21, 17, c.brass, 28);
    craft.disc(0, 0, 3.8, 17, 0.85, tint[ids[i]] || c.mint);
    craft.band(0, 0, 4.7, 16.3, 0.6, c.ink);
    for (let rivet = 0; rivet < 4; rivet++) {
      const r = ((rivet + 0.5) * TAU) / 4;
      craft.disc(15.4 * Math.sin(r), 15.4 * Math.cos(r), 4.7, 0.63, 0.3, c.gold, 8);
    }
    // Each station ring shows the true completed share of its selected game.
    engraving.band(x, z, 0.7, 25.5, 2.6, c.ink);
    const { done, total } = progress[i];
    if (done > 0) engraving.band(x, z, 1.1, 25.5, 2.6, c.mint, (TAU * done) / total);
    landmark(craft, ids[i]);
    shadows.push({
      pool: circlePoints(x + 1.5, z - 1, 0.35, 24, 22),
      hull: castShadow(craft.faces.slice(objectStart))
    });
    anchors.push({ x, z });
  }
  craft.local(0, 0, 0);
  craft.disc(0, 0, 0.4, 20, 3, c.brass);
  craft.disc(0, 0, 3.4, 16, 1.7, c.ink);
  craft.tube([0, 5.1, 0], [0, 10, 0], 8, 4, c.gold, 24);
  craft.globe(0, 19.3, 0, 10, c.glass);
  // A graticule of fine brass wire makes the centre read as a celestial globe.
  for (const latitude of [-0.48, 0.05, 0.57]) {
    const radius = 10 * Math.cos(latitude),
      y = 19.3 + 10 * Math.sin(latitude);
    const at = (a) => [radius * Math.sin(a), y, radius * Math.cos(a)];
    for (let i = 0; i < 28; i++)
      craft.tube(at((i * TAU) / 28), at(((i + 1) * TAU) / 28), 0.24, 0.24, c.ivory, 4);
  }
  const meridian = (a) => [12 * Math.sin(a) * 0.83, 19 + 12 * Math.cos(a), 12 * Math.sin(a) * 0.56];
  for (let i = 0; i < 32; i++)
    craft.tube(meridian((i * TAU) / 32), meridian(((i + 1) * TAU) / 32), 0.68, 0.68, c.gold, 6);
  return { layers: [deck.faces, engraving.faces, craft.faces], anchors, shadows };
}

// The large dial and each little station ring use the same catalogue reading.
// Turn the whole dial towards its station so the scale is upright after a spin.
function buildDial(reading, orientation) {
  const housing = layer(),
    dial = layer(),
    sweep = Math.PI * 1.15,
    start = -sweep / 2;
  housing.local(0, 0.65, 0, orientation);
  dial.local(0, 0.65, 0, orientation);
  housing.disc(0, 0, 0, 46, 1.2, c.brass, 60);
  housing.disc(0, 0, 1.2, 43.9, 0.8, c.ink, 60);
  dial.band(0, 0, 2.1, 40.5, 4.1, '#536167', sweep, start);
  const fraction = Math.min(1, Math.max(0, reading.done / reading.total));
  if (fraction) dial.band(0, 0, 2.35, 40.5, 4.1, c.mint, sweep * fraction, start);
  const radial = (angle, radius, height) => [
    Math.sin(angle) * radius,
    height,
    Math.cos(angle) * radius
  ];
  for (let i = 0; i <= 20; i++) {
    const a = start + (sweep * i) / 20;
    dial.tube(
      radial(a, i % 5 === 0 ? 31.3 : 34.2, 2.4),
      radial(a, 36.1, 2.4),
      i % 5 === 0 ? 0.7 : 0.35,
      0.42,
      c.ivory,
      5
    );
  }
  const direction = start + sweep * fraction;
  const tip = radial(direction, 41, 4.3),
    tail = radial(direction, 9, 4.7);
  const port = [tail[0] - Math.cos(direction) * 2.2, 4.8, tail[2] + Math.sin(direction) * 2.2];
  const starboard = [tail[0] + Math.cos(direction) * 2.2, 4.8, tail[2] - Math.sin(direction) * 2.2];
  const ridge = radial(direction, 21, 6.1);
  dial.face([port, ridge, tip], c.gold, [0, 0, 0]);
  dial.face([starboard, tip, ridge], c.ivory, [0, 0, 0]);
  // An enamel marker points from the gauge to the world whose game it reads.
  dial.face(
    [
      [-3, 2, 49],
      [0, 2, 54],
      [3, 2, 49]
    ],
    c.gold,
    [0, 0, 0]
  );
  return [housing.faces, dial.faces];
}

export function atlasProjection(width, height, angle) {
  const scale = Math.min(width / 570, height / 360);
  const co = Math.cos(angle),
    si = Math.sin(angle),
    cp = Math.cos(0.62),
    sp = Math.sin(0.62);
  return ([x, y, z]) => {
    const side = x * co - z * si,
      plane = x * si + z * co,
      depth = y * sp + plane * cp;
    const f = (665 * scale) / (355 - depth);
    return { x: width / 2 + side * f, y: height * 0.5 - (y * cp - plane * sp) * f, depth };
  };
}
function paintFaces(ctx, faces, project, eye) {
  const visible = faces
    .filter((f) => dot(f.normal, sub(eye, f.mid)) > 0)
    .map((f) => ({ f, depth: project(f.mid).depth }))
    .sort((a, b) => a.depth - b.depth);
  for (const { f } of visible) {
    ctx.beginPath();
    for (let i = 0; i < f.points.length; i++) {
      const p = project(f.points[i]);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = f.fill;
    ctx.fill();
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = f.fill;
    ctx.stroke();
  }
}

export function mountAtlasScene(stage, canvas, markers, ids, first, readings, onSelect) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController(),
    events = { signal: listeners.signal };
  const texture = new Image();
  texture.onload = () => {
    if (!listeners.signal.aborted) render();
  };
  texture.src = new URL('./assets/flight-gauge-face.webp', import.meta.url).href;
  const step = TAU / ids.length;
  let model = construct(ids, readings),
    record = JSON.stringify(readings),
    width = 0,
    height = 0;
  let dial = buildDial(readings[first], first * step);
  let selected = first,
    angle = selected * step,
    destination = angle,
    frame = 0,
    previous = 0,
    drag = null;
  function render() {
    if (!width || !height) return;
    const dpr = canvas.width / width;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const project = atlasProjection(width, height, angle);
    const eye = [
      Math.sin(angle) * 355 * Math.cos(0.62),
      355 * Math.sin(0.62),
      Math.cos(angle) * 355 * Math.cos(0.62)
    ];
    const base = project([0, -15, 0]);
    const shadow = ctx.createRadialGradient(
      base.x,
      base.y + height * 0.09,
      0,
      base.x,
      base.y + height * 0.09,
      width * 0.43
    );
    shadow.addColorStop(0, 'rgba(5,11,24,.68)');
    shadow.addColorStop(1, 'rgba(5,11,24,0)');
    ctx.save();
    ctx.translate(0, base.y * 0.51);
    ctx.scale(1, 0.49);
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + height * 0.14, width * 0.48, height * 0.43, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    paintFaces(ctx, model.layers[0], project, eye);
    paintEnamel(ctx, texture, project);
    paintFaces(ctx, model.layers[1], project, eye);
    paintContact(ctx, model.shadows, project);
    for (const faces of dial) paintFaces(ctx, faces, project, eye);
    paintFaces(ctx, model.layers[2], project, eye);
    const sizes = markers.map((marker) => [marker.offsetWidth / 2, marker.offsetHeight]);
    model.anchors.forEach(({ x, z }, i) => {
      // The text is separate from the canvas, so the name is always readable
      // and behaves like a regular keyboard-focusable destination.
      const sign = i * step;
      const p = project([x + Math.sin(sign) * 16, 0, z + Math.cos(sign) * 16]);
      const btn = markers[i];
      const [halfWidth, buttonHeight] = sizes[i];
      btn.style.left = Math.max(halfWidth + 2, Math.min(width - halfWidth - 2, p.x)) + 'px';
      btn.style.top = Math.max(2, Math.min(height - buttonHeight - 3, p.y + 2)) + 'px';
      btn.style.zIndex = String(30 + Math.round(p.depth / 8));
    });
  }
  function tick(now) {
    frame = 0;
    const difference = wrap(destination - angle);
    const dt = Math.min(50, now - (previous || now - 16));
    previous = now;
    if (motion.matches || Math.abs(difference) < 0.002) angle = destination;
    else angle += difference * (1 - Math.exp(-dt / 100));
    render();
    if (Math.abs(wrap(destination - angle)) >= 0.002) frame = requestAnimationFrame(tick);
  }
  function settle() {
    previous = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }
  function resize() {
    const box = stage.getBoundingClientRect();
    width = box.width;
    height = box.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    render();
  }
  function press(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    cancelAnimationFrame(frame);
    frame = 0;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle, moved: false };
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) drag.moved = true;
    if (!drag.moved) return;
    angle = drag.angle - (dx * TAU) / Math.max(280, width * 0.93);
    render();
  }
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    if (e.type === 'pointercancel') {
      destination = selected * step;
      settle();
      return;
    }
    if (moved) {
      onSelect(((Math.round(angle / step) % ids.length) + ids.length) % ids.length);
      return;
    }
    const box = canvas.getBoundingClientRect(),
      project = atlasProjection(width, height, angle);
    let hit = -1,
      best = Infinity;
    model.anchors.forEach(({ x, z }, i) => {
      const p = project([x, 12, z]);
      const distance = Math.hypot(e.clientX - box.left - p.x, e.clientY - box.top - p.y);
      if (distance < best && distance < Math.max(17, Math.min(53, width * 0.065))) {
        best = distance;
        hit = i;
      }
    });
    if (hit >= 0) onSelect(hit);
    else {
      destination = selected * step;
      settle();
    }
  }
  canvas.addEventListener('pointerdown', press, events);
  canvas.addEventListener('pointermove', move, events);
  canvas.addEventListener('pointerup', release, events);
  canvas.addEventListener('pointercancel', release, events);
  motion.addEventListener('change', settle, events);
  stage.classList.add('fa-rendered');
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  return {
    select(index, values) {
      const next = JSON.stringify(values);
      if (index !== selected || next !== record) dial = buildDial(values[index], index * step);
      if (next !== record) {
        model = construct(ids, values);
        record = next;
      }
      selected = index;
      destination = index * step;
      settle();
    },
    dispose() {
      observer.disconnect();
      listeners.abort();
      cancelAnimationFrame(frame);
    }
  };
}
