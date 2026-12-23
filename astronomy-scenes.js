import { sky, orb, arrow, text, line, roundBox } from './space-art.js';

// Numerical models shared by the telescope drawings, instrument readouts and checks.
const TAU = 2 * Math.PI;
const radians = (degrees) => (degrees * Math.PI) / 180;
const degrees = (angle) => (angle * 180) / Math.PI;
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const cycle = (value) => ((value % 1) + 1) % 1;
const lunarMonth = 29.53;
const obliquity = 23.44;
const wienNmK = 2897772;

export function solarAltitude(hour, latitude = 32, declination = 0) {
  const lat = radians(latitude),
    dec = radians(declination),
    angle = (TAU * (hour - 12)) / 24;
  return degrees(
    Math.asin(
      clamp(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(angle), -1, 1),
    ),
  );
}

export function litMoonFraction(lunation) {
  return (1 - Math.cos(TAU * lunation)) / 2;
}

export function seasonalSun(orbitFraction, latitude = 32) {
  // March equinox is phase zero. Circular orbit, fixed obliquity, flat geometric horizon.
  const dec = Math.asin(Math.sin(radians(obliquity)) * Math.sin(TAU * orbitFraction));
  const halfDay = Math.acos(clamp(-Math.tan(radians(latitude)) * Math.tan(dec), -1, 1));
  return {
    declination: degrees(dec),
    daylightHours: (24 * halfDay) / Math.PI,
    noonAltitude: solarAltitude(12, latitude, degrees(dec)),
  };
}

export const periodYears = (orbitAU) => orbitAU ** 1.5;
export const peakNanometres = (kelvin) => wienNmK / kelvin;
export const arrivalYear = (emissionYear, lightYears) => emissionYear + lightYears;

export function spectralShape(wavelengthNm, kelvin) {
  // Planck's wavelength spectrum divided by its value at the same temperature's peak.
  const peak = peakNanometres(kelvin);
  const c2 = 14387769; // second radiation constant in nm K
  return (
    ((peak / wavelengthNm) ** 5 * Math.expm1(c2 / (peak * kelvin))) /
    Math.expm1(c2 / (wavelengthNm * kelvin))
  );
}

export function transitFlux(radiusRatio, separation) {
  // Uniform stellar disk of radius 1. The light loss is the projected overlap / pi.
  const k = radiusRatio,
    d = Math.abs(separation);
  if (d >= 1 + k) return 1;
  if (d <= 1 - k) return 1 - k * k;
  const thetaStar = Math.acos(clamp((d * d + 1 - k * k) / (2 * d), -1, 1));
  const thetaPlanet = Math.acos(clamp((d * d + k * k - 1) / (2 * d * k), -1, 1));
  const triangle = Math.sqrt(Math.max(0, (-d + 1 + k) * (d + 1 - k) * (d - 1 + k) * (d + 1 + k))) / 2;
  return 1 - (thetaStar + k * k * thetaPlanet - triangle) / Math.PI;
}

const numberLabel = (number, maximumFractionDigits = 1) =>
  Number(number.toFixed(maximumFractionDigits)).toString();
function durationLabel(hours) {
  const minutes = Math.round(hours * 60);
  return minutes % 60 === 0
    ? Math.floor(minutes / 60) + ' שעות'
    : Math.floor(minutes / 60) + ' ש׳ ' + (minutes % 60) + ' דק׳';
}

function lunarPath(ctx, cx, cy, r, phase) {
  // The illuminated edge projects as half an ellipse. Darkening a second
  // circular disk would incorrectly suggest the shape of a shadow during an eclipse.
  const sign = cycle(phase) <= 0.5 ? 1 : -1,
    cos = Math.cos(TAU * phase);
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (Math.PI * i) / 48,
      x = cx + sign * r * Math.sin(a),
      y = cy - r * Math.cos(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = 48; i >= 0; i--) {
    const a = (Math.PI * i) / 48;
    ctx.lineTo(cx + sign * cos * r * Math.sin(a), cy - r * Math.cos(a));
  }
  ctx.closePath();
}

const seasonNames = ['שוויון מרץ', 'היפוך יוני', 'שוויון ספטמבר', 'היפוך דצמבר'];
const sourcePages = {
  rotation: ['NASA · היממה', 'https://spaceplace.nasa.gov/days/en/'],
  moon: ['NASA · מופעי הירח', 'https://science.nasa.gov/moon/moon-phases/'],
  seasons: ['NASA · מה גורם לעונות?', 'https://spaceplace.nasa.gov/seasons/en/'],
  orbit: ['NASA · חוקי קפלר', 'https://science.nasa.gov/solar-system/orbits-and-keplers-laws/'],
  light: ['NASA · מרחקים ביקום', 'https://science.nasa.gov/universe/cosmic-distances/'],
  spectrum: ['NASA Goddard · חוקי הקרינה', 'https://lhea.gsfc.nasa.gov/archive/mwmw/mmw_bbody.html'],
  transit: ['ESA · מדידת גודל כוכב לכת', 'https://hackanexoplanet.esa.int/challenges-size/'],
};

const warm = '#ffd392',
  cyan = '#80e5e1',
  lilac = '#c7acff',
  ink = '#14213c',
  dim = '#b6c7dc';
const runSeconds = 6;
const elapsed = (t) => clamp(t / runSeconds, 0, 1);
const clockHour = (h) =>
  String(Math.floor((h + 1e-7) % 24)).padStart(2, '0') +
  ':' +
  String(Math.floor(((h + 1e-7) % 1) * 60)).padStart(2, '0');
const solarHour = (p, t) => 24 * cycle(p.hour / 24 + elapsed(t));
const moonPhase = (p, t) => cycle(p.phase / 8 + elapsed(t));
const orbitSeason = (p, t) => cycle(p.season / 4 + elapsed(t));
const observationTime = (t) => 12 * elapsed(t);

function disk(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }
}
function strokePath(ctx, points, color, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function ellipse(ctx, x, y, rx, ry, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}
function sun(ctx, x, y, r) {
  const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.85);
  glow.addColorStop(0, 'rgba(255,193,100,.44)');
  glow.addColorStop(1, 'rgba(255,177,70,0)');
  disk(ctx, x, y, r * 1.85, glow);
  orb(ctx, x, y, r, '#ffc977');
}
function sunwardHalf(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.closePath();
  ctx.fillStyle = '#d8d2bc';
  ctx.fill();
}
function polarPoint(lat, lon, angle, r, cx, cy) {
  const theta = -radians(lon) - angle,
    length = r * Math.cos(radians(lat));
  return [cx + length * Math.cos(theta), cy + length * Math.sin(theta)];
}
const land = [
  [
    [70, -165],
    [58, -137],
    [48, -124],
    [33, -118],
    [20, -105],
    [16, -94],
    [21, -87],
    [25, -97],
    [30, -85],
    [26, -81],
    [44, -65],
    [55, -57],
    [65, -84],
    [71, -110],
  ],
  [
    [59, -47],
    [68, -53],
    [79, -66],
    [83, -41],
    [78, -18],
    [66, -33],
  ],
  [
    [36, -10],
    [44, -9],
    [51, 4],
    [58, 5],
    [70, 26],
    [61, 62],
    [74, 100],
    [70, 155],
    [59, 165],
    [48, 143],
    [37, 128],
    [21, 110],
    [8, 100],
    [22, 92],
    [8, 77],
    [25, 64],
    [12, 43],
    [32, 35],
    [40, 26],
  ],
  [
    [33, -10],
    [37, 9],
    [31, 32],
    [17, 39],
    [10, 51],
    [0, 43],
    [0, 9],
    [5, 3],
    [9, -14],
    [20, -17],
  ],
];
function drawnEarth(ctx, x, y, r, angle, shadow = true) {
  ctx.save();
  disk(ctx, x, y, r, '#3b8fbb', '#a9e1ed');
  ctx.clip();
  for (const shape of land) {
    ctx.beginPath();
    shape.forEach(([lat, lon], i) => {
      const p = polarPoint(lat, lon, angle, r, x, y);
      if (i) ctx.lineTo(...p);
      else ctx.moveTo(...p);
    });
    ctx.closePath();
    ctx.fillStyle = '#88bf99';
    ctx.fill();
  }
  for (const lat of [30, 60]) disk(ctx, x, y, r * Math.cos(radians(lat)), null, '#d2f4e833');
  if (shadow) {
    ctx.fillStyle = '#071a3caa';
    ctx.fillRect(x, y - r, r, 2 * r);
  }
  ctx.restore();
}
function phaseLabel(f) {
  const q = Math.round(f * 4);
  if (Math.abs(f * 4 - q) < 0.015) return ['מולד', 'רבע ראשון', 'ירח מלא', 'רבע אחרון', 'מולד'][q];
  return f < 0.25 ? 'סהר מתמלא' : f < 0.5 ? 'ירח מתמלא' : f < 0.75 ? 'ירח מתמעט' : 'סהר מתמעט';
}

function drawRotation(ctx, p, t) {
  sky(ctx, '#122541', '#212942');
  const h = solarHour(p, t),
    a = (TAU * h) / 24,
    alt = solarAltitude(h),
    cx = 247,
    cy = 194,
    r = 104;
  sun(ctx, -18, cy, 69);
  for (const y of [137, 193, 249]) arrow(ctx, 65, y, 125, y, '#ffd795b8', 3);
  drawnEarth(ctx, cx, cy, r, a);
  const [px, py] = polarPoint(32, 0, a, r, cx, cy);
  disk(ctx, px, py, 10, '#fff2bc', '#18334a');
  disk(ctx, px, py, 4, '#ea7c53');
  text(ctx, 'מעל הקוטב הצפוני', cx, 44, dim, 22);
  text(ctx, '● תחנת התצפית', cx, 347, warm, 23);
  roundBox(ctx, 422, 64, 340, 260, 22, '#152b43', '#38516a');
  text(ctx, 'השמים בתחנה', 592, 88, '#fff2de', 25);
  const horizon = 216,
    sx = 592 - 120 * Math.sin(a),
    sy = horizon - (alt >= 0 ? 103 : 54) * Math.sin(radians(alt));
  if (alt > -0.01) sun(ctx, sx, sy, 14);
  else {
    ctx.save();
    ctx.setLineDash([4, 4]);
    disk(ctx, sx, sy, 12, null, '#afbed3');
    ctx.restore();
  }
  line(ctx, 448, horizon, 737, horizon, '#9dcdcb', 2);
  text(ctx, 'מזרח', 470, 241, dim, 17);
  text(ctx, 'מערב', 715, 241, dim, 17);
  text(
    ctx,
    alt > 0.01 ? 'מעל האופק' : alt < -0.01 ? 'מתחת לאופק' : 'על האופק',
    593,
    302,
    alt > 0 ? warm : dim,
    22,
  );
}

function drawMoon(ctx, p, t) {
  sky(ctx, '#111c37', '#263049');
  const f = moonPhase(p, t),
    a = TAU * f,
    cx = 245,
    cy = 200,
    r = 111;
  sun(ctx, -27, 200, 67);
  for (const y of [147, 204, 259]) arrow(ctx, 54, y, 99, y, '#f6d596b0', 3);
  disk(ctx, cx, cy, r, null, '#759ab4');
  drawnEarth(ctx, cx, cy, 32, 0);
  const x = cx - r * Math.cos(a),
    y = cy + r * Math.sin(a);
  line(ctx, cx, cy, x, y, '#9ee3ed75', 1.6);
  disk(ctx, x, y, 17, '#384055', '#b2becd');
  sunwardHalf(ctx, x, y, 17);
  text(ctx, 'מבט מלמעלה', cx, 45, dim, 22);
  text(ctx, 'ארץ', cx, cy + 55, '#dbf1ef', 19);
  const mx = 597,
    my = 195,
    mr = 88;
  roundBox(ctx, 430, 49, 331, 294, 22, '#141f33', '#465674');
  text(ctx, 'דרך הטלסקופ', mx, 77, '#fff3dc', 26);
  disk(ctx, mx, my, mr, '#354059', '#8292ad');
  ctx.save();
  lunarPath(ctx, mx, my, mr, f);
  ctx.clip();
  disk(ctx, mx, my, mr, '#e8e1c8');
  for (const [dx, dy, rr] of [
    [-0.28, -0.34, 0.14],
    [0.28, -0.21, 0.2],
    [-0.44, 0.18, 0.11],
    [0.12, 0.36, 0.19],
    [0.45, 0.38, 0.09],
    [-0.09, 0.02, 0.08],
  ]) {
    disk(ctx, mx + dx * mr, my + dy * mr, rr * mr, '#c7c5b8');
  }
  ctx.restore();
  text(ctx, phaseLabel(f), mx, 321, warm, 23);
}

function dayBar(ctx, x, y, hours, label, color) {
  const width = 277;
  text(ctx, label, x + width / 2, y - 17, '#e5edf1', 22);
  roundBox(ctx, x, y, width, 18, 8, '#31435c');
  const litWidth = (width * hours) / 24;
  if (litWidth > 0) roundBox(ctx, x, y, litWidth, 18, Math.min(8, litWidth / 2), color);
  line(ctx, x + width / 2, y - 4, x + width / 2, y + 23, '#fff5', 1.4);
  text(ctx, durationLabel(hours) + ' אור', x + width / 2, y + 50, color, 22);
}

function drawSeasons(ctx, p, t) {
  sky(ctx, '#15243e', '#232940');
  const f = orbitSeason(p, t),
    a = TAU * f,
    cx = 220,
    cy = 202,
    rx = 124,
    ry = 57;
  ellipse(ctx, cx, cy, rx, ry, '#7191a7');
  sun(ctx, cx, cy, 29);
  for (let i = 0; i < 4; i++)
    disk(
      ctx,
      cx + rx * Math.sin((i * Math.PI) / 2),
      cy - ry * Math.cos((i * Math.PI) / 2),
      3,
      '#9cb4ca',
    );
  const x = cx + rx * Math.sin(a),
    y = cy - ry * Math.cos(a),
    r = 28;
  const dx = -Math.sin(radians(obliquity)) * 47,
    dy = -Math.cos(radians(obliquity)) * 47;
  line(ctx, x - dx, y - dy, x + dx, y + dy, '#fff0c6', 2);
  orb(ctx, x, y, r, '#569fbf');
  const facing = Math.atan2(cy - y, cx - x);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing);
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.closePath();
  ctx.fillStyle = '#1326469c';
  ctx.fill();
  ctx.restore();
  line(ctx, x - dx, y - dy, x + dx, y + dy, '#eee6d0', 1.8);
  disk(ctx, x + dx, y + dy, 4, warm);
  // Beside the tip, the word stays clear of the Sun when Earth passes in front of it.
  text(ctx, 'צפון', x + dx - 33, y + dy, warm, 18);
  text(ctx, 'אותו ציר לאורך השנה', cx, 47, dim, 22);
  text(ctx, 'מסלול במבט אלכסוני', cx, 342, dim, 19);
  roundBox(ctx, 418, 44, 340, 307, 20, '#192b41', '#455b72');
  text(ctx, 'שעות אור ביממה', 588, 83, '#fff1de', 25);
  if (p.latitude === 0) {
    dayBar(ctx, 449, 193, 12, 'שתי התחנות בקו המשווה', warm);
    return;
  }
  dayBar(ctx, 449, 145, seasonalSun(f, p.latitude).daylightHours, p.latitude + '° צפון', warm);
  dayBar(ctx, 449, 259, seasonalSun(f, -p.latitude).daylightHours, p.latitude + '° דרום', cyan);
}

function drawOrbits(ctx, p, t) {
  sky(ctx, '#111f35', '#212c43');
  const years = elapsed(t),
    cx = 210,
    cy = 201,
    scale = 39,
    rad = p.au * scale,
    earth = TAU * years,
    planet = earth / periodYears(p.au);
  for (const n of [1, 2, 3, 4]) disk(ctx, cx, cy, n * scale, null, '#8998ae29');
  disk(ctx, cx, cy, scale, null, '#5ec0c4');
  disk(ctx, cx, cy, rad, null, '#a98cde');
  sun(ctx, cx, cy, 12);
  const position = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  // Start on opposite sides so the reference orbit and selected planet remain distinguishable at 1 AU.
  orb(ctx, ...position(scale, earth + Math.PI), 7, '#76dce0');
  orb(ctx, ...position(rad, planet), 8, '#caabff');
  text(ctx, 'שנה אחת בשני מסלולים', cx + 8, 27, dim, 20);
  roundBox(ctx, 424, 58, 333, 287, 22, '#18263e', '#455b72');
  text(ctx, 'כמה הקפות הושלמו?', 590, 101, '#fff1da', 25);
  const meter = (yy, n, label, color) => {
    text(ctx, label, 588, yy, color, 20);
    const w = 240,
      xx = 468;
    roundBox(ctx, xx, yy + 15, w, 14, 7, '#32425a');
    const turn = cycle(n),
      fill = n > 0 && Math.abs(turn) < 1e-7 ? 1 : turn;
    if (fill > 0.01) roundBox(ctx, xx, yy + 15, w * fill, 14, Math.min(7, (w * fill) / 2), color);
    text(ctx, numberLabel(n, 2), 588, yy + 54, '#f6f2e9', 24);
  };
  meter(146, years, 'ארץ · יחידת מרחק אחת', cyan);
  meter(245, years / periodYears(p.au), 'כוכב הלכת שבחרת', lilac);
}

function drawLight(ctx, p, t) {
  sky(ctx, '#152039', '#29263e');
  const years = observationTime(t),
    x = 82,
    end = 82 + p.distance * 51,
    y = 177,
    arrived = years + 1e-8 >= p.distance;
  text(ctx, 'מסעו של הבזק אחד', 400, 51, '#fff1dc', 29);
  line(ctx, x, y, 724, y, '#6f879c', 2);
  for (let i = 0; i <= 12; i++) {
    const xx = x + i * 51;
    line(ctx, xx, y + 30, xx, y + 36, '#94abc0', 1.5);
    if (i % 2 === 0) text(ctx, String(i), xx, y + 61, dim, 18);
  }
  text(ctx, 'מרחק בשנות אור', 399, y + 100, dim, 21);
  sun(ctx, x, y, 18);
  // The pulse marks a wavefront. The dotted trail is a ruler, not a material stream.
  const px = x + Math.min(years, p.distance) * 51;
  ctx.save();
  ctx.setLineDash([5, 8]);
  line(ctx, x + 19, y, Math.max(x + 19, px), y, warm, 3);
  ctx.restore();
  if (!arrived) {
    disk(ctx, px, y, 9, '#fff4bc', warm);
    disk(ctx, px, y, 17, null, '#ffd89099');
  }
  orb(ctx, end, y + 2, 14, '#80c7de');
  if (arrived) {
    for (const r of [20, 26]) disk(ctx, end, y, r, null, '#ffe294a8');
  }
  // One light-year apart, the two names lean away from each other.
  const near = p.distance < 2;
  text(ctx, 'המקור', near ? x - 16 : x, 123, warm, 19);
  text(ctx, 'המצפה', near ? end + 24 : end, arrived ? 112 : 137, cyan, 19);
  roundBox(ctx, 174, 313, 452, 52, 16, '#1b3147', '#53667a');
  text(
    ctx,
    arrived
      ? 'ההבזק הגיע בשנת ' + arrivalYear(p.year, p.distance)
      : 'שנת ' + Math.floor(p.year + years + 1e-7) + ' · האור בדרך',
    400,
    347,
    arrived ? warm : '#d2dfe8',
    23,
  );
}

function starColor(temperature) {
  const colors = [
    [3000, '#f6a974'],
    [4500, '#ffddb2'],
    [5800, '#fff3df'],
    [8000, '#e1eaff'],
    [12000, '#b6d5ff'],
  ];
  const upper = colors.findIndex(([k]) => k >= temperature);
  if (upper <= 0) return upper === 0 ? colors[0][1] : colors.at(-1)[1];
  const [lo, a] = colors[upper - 1],
    [hi, b] = colors[upper],
    w = (temperature - lo) / (hi - lo);
  return (
    '#' +
    [1, 3, 5]
      .map((pos) => {
        const ca = parseInt(a.slice(pos, pos + 2), 16),
          cb = parseInt(b.slice(pos, pos + 2), 16);
        return Math.round(ca + (cb - ca) * w)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
function drawSpectrum(ctx, p, t) {
  sky(ctx, '#192139', '#29253d');
  const k = p.temp,
    color = starColor(k),
    peak = peakNanometres(k);
  const glow = ctx.createRadialGradient(154, 186, 22, 154, 186, 130);
  glow.addColorStop(0, color + '88');
  glow.addColorStop(1, color + '00');
  disk(ctx, 154, 186, 130, glow);
  orb(ctx, 154, 186, 65, color);
  text(ctx, k + ' K', 154, 308, '#fff2d8', 28);
  text(ctx, 'צבע משוער לעין', 154, 342, dim, 20);
  const x0 = 311,
    x1 = 749,
    y0 = 282,
    top = 82;
  const X = (l) => x0 + ((l - 180) / 1020) * (x1 - x0),
    Y = (l) => y0 - (y0 - top) * spectralShape(l, k);
  const visible = ctx.createLinearGradient(X(380), 0, X(780), 0);
  for (const [at, c] of [
    [0, '#7965c73d'],
    [0.26, '#6396b948'],
    [0.45, '#77a97b48'],
    [0.7, '#c7a75b44'],
    [1, '#b9707338'],
  ])
    visible.addColorStop(at, c);
  ctx.fillStyle = visible;
  ctx.fillRect(X(380), top, X(780) - X(380), y0 - top);
  for (let j = 0; j < 4; j++)
    line(ctx, x0, top + (j * (y0 - top)) / 3, x1, top + (j * (y0 - top)) / 3, '#ffffff16', 1);
  text(ctx, 'עוצמה יחסית בכל אורך גל', 530, 46, dim, 22);
  const points = [];
  for (let l = 180; l <= 1200; l += 6) points.push([X(l), Y(l)]);
  strokePath(ctx, points, color, 3.5);
  line(ctx, x0, y0, x1, y0, '#a2b3c7', 1.7);
  const scan = 180 + 1020 * elapsed(t);
  line(ctx, X(scan), top, X(scan), y0, '#9fe9d799', 1.6);
  disk(ctx, X(scan), Y(scan), 4, cyan);
  disk(ctx, X(peak), top, 6, warm, ink);
  for (const l of [200, 400, 700, 1000]) text(ctx, String(l), X(l), 310, dim, 17);
  text(ctx, 'אורך גל בננומטרים', 530, 341, dim, 20);
  text(ctx, 'השיא סביב ' + Math.round(peak) + ' נ״מ', 531, 381, warm, 22);
}

function drawTransit(ctx, p, t) {
  sky(ctx, '#17213c', '#22283d');
  const k = p.radius / 100,
    b = p.impact,
    e = elapsed(t),
    s = -1.42 + 2.84 * e;
  const cx = 202,
    cy = 205,
    r = 84,
    py = cy - b * r,
    px = cx + s * r;
  disk(ctx, cx, cy, r, '#ffcf83', '#ffeab9');
  ctx.save();
  ctx.setLineDash([5, 6]);
  line(ctx, cx - r * 1.42, py, cx + r * 1.42, py, '#6a9ba9', 1.8);
  ctx.restore();
  disk(ctx, px, py, k * r, '#17253b', '#9cc8df');
  text(ctx, 'מעבר מול כוכב', cx, 50, dim, 22);
  text(ctx, 'מבט מהטלסקופ', cx, 345, dim, 20);
  const left = 432,
    right = 744,
    top = 101,
    bottom = 274;
  const xx = (value) => left + ((value + 1.42) / 2.84) * (right - left),
    yy = (flux) => top + ((1 - flux) / 0.07) * (bottom - top);
  text(ctx, 'האור שמגיע למצפה', 590, 53, '#fff1d9', 24);
  for (const v of [1, 0.98, 0.96, 0.94]) {
    line(ctx, left, yy(v), right, yy(v), '#687d9180', 1);
    text(ctx, Math.round(v * 100) + '%', left - 33, yy(v) + 5, dim, 15);
  }
  const curve = [],
    observed = [];
  for (let j = 0; j <= 128; j++) {
    const h = -1.42 + (2.84 * j) / 128;
    const point = [xx(h), yy(transitFlux(k, Math.hypot(h, b)))];
    curve.push(point);
    if (h <= s) observed.push(point);
  }
  strokePath(ctx, curve, '#8899ad88', 1.7);
  if (observed.length) strokePath(ctx, observed, cyan, 3.4);
  disk(ctx, xx(s), yy(transitFlux(k, Math.hypot(s, b))), 5, warm);
  text(ctx, 'תחילת המדידה', left + 42, 317, dim, 16);
  text(ctx, 'סוף המדידה', right - 35, 317, dim, 16);
}

function task(setup, target, action, predict, choices, answer, why, hint) {
  return { setup, target: { ...setup, ...target }, task: action, predict, choices, answer, why, hint };
}
function fact(key, summary) {
  const [source, url] = sourcePages[key];
  return { text: summary, source, url };
}
function dialGesture(x, y, cx, cy, angleFor, steps, key) {
  const dx = x * 800 - cx,
    dy = y * 400 - cy,
    distance = Math.hypot(dx, dy);
  if (distance < 35 || distance > 155) return {};
  return { [key]: Math.round(cycle(angleFor(dx, dy) / TAU) * steps) % steps };
}
function sunlightReport(p, t) {
  const hour = solarHour(p, t),
    alt = solarAltitude(hour);
  const condition =
    Math.abs(alt) < 0.02 ? (hour < 12 ? 'זריחה במזרח' : 'שקיעה במערב') : alt > 0 ? 'אור יום' : 'לילה';
  return clockHour(hour) + ' · ' + condition + ' · גובה השמש ' + Math.round(alt) + '°';
}

export const astronomyScenes = [
  {
    id: 'rotation',
    originControl: 'hour',
    title: 'מהצד המואר אל הלילה',
    concept: 'סיבוב כדור הארץ',
    intro: 'גררי את התחנה סביב הקוטב וראי מתי השמש מעל האופק שלה.',
    controls: [
      {
        id: 'hour',
        label: 'שעת השמש בתחילת התצפית',
        min: 0,
        max: 23,
        step: 1,
        value: 6,
        format: (v) => clockHour(v),
      },
    ],
    duration: runSeconds,
    draw: drawRotation,
    readout: sunlightReport,
    gesture: (x, y) => dialGesture(x, y, 247, 194, (dx, dy) => Math.atan2(-dy, dx), 24, 'hour'),
    fact: fact(
      'rotation',
      'יממה שמשית ממוצעת נמשכת כ־24 שעות. הסיבוב משנה איזה צד של הארץ פונה אל השמש.',
    ),
    modelNote:
      'מבט מעל הקוטב הצפוני ביום שוויון, בתחנה בקו רוחב 32° צפון. השעות לפי השמש המקומית. שש שניות מייצגות יממה. גדלי הגופים והמרחק ביניהם מותאמים לתרשים. האופק גאומטרי.',
    challenges: [
      task(
        { hour: 0 },
        { hour: 12 },
        'כווני לצוהריים, 12:00.',
        'בחצות התחנה פנתה הרחק מהשמש. כעבור חצי סיבוב, בצוהריים, לאיזה צד היא תפנה?',
        ['אל הצד הלילי', 'אל הצד המואר'],
        1,
        'אחרי חצי יממה התחנה מסתובבת אל השמש. בצוהריים השמש מעל האופק.',
        'עקבי אחרי הנקודה הבהירה על שפת כדור הארץ.',
      ),
      task(
        { hour: 6 },
        { hour: 18 },
        'העבירי את השעה מ־06:00 ל־18:00.',
        'באיזה אופק תיראה השמש ב־18:00?',
        ['במערב, בשקיעה', 'במזרח, בזריחה', 'מעל הראש'],
        0,
        'בבוקר התחנה נכנסת אל האור. בערב אותו סיבוב מוציא אותה ממנו והשמש שוקעת במערב.',
        'שימי לב לאיזה צד נעה התחנה מיד אחרי המפגש עם קו הצל.',
      ),
      task(
        { hour: 9 },
        { hour: 15 },
        'כווני לשעה 15:00.',
        'בשעה 15:00, איך יהיה גובה השמש מעל האופק לעומת גובהה בשעה 09:00?',
        ['גבוה יותר', 'נמוך יותר', 'אותו גובה'],
        2,
        'ביום השוויון שתי השעות רחוקות שלוש שעות מהצוהריים. הגובה זהה, וכיוון השמש שונה.',
        'השווי את המרחק בזמן מכל שעה לצוהריים.',
      ),
      task(
        { hour: 22 },
        { hour: 6 },
        'בחרי שש בבוקר.',
        'מה הביא את התחנה אל אור הזריחה?',
        ['סיבוב הארץ על צירה', 'הקפת הארץ בידי השמש', 'תנועת הירח'],
        0,
        'הנקודה שעל הארץ נכנסה לצד הפונה לשמש כשהארץ הסתובבה על צירה. השמש נשארה באותו מקום בתרשים.',
        'עקבי אחרי ארץ ואחרי השמש במשך ההרצה.',
      ),
      task(
        { hour: 12 },
        { hour: 18 },
        'הזיזי מצוהריים לשעה 18:00.',
        'היכן תהיה השמש כעבור רבע יממה?',
        ['על האופק', 'באותו גובה', 'מתחת לתחנה בדיוק'],
        0,
        'רבע יממה הוא שש שעות. בדגם הזה השמש יורדת מגובה כ־58° עד האופק.',
        'ארבעה רבעי סיבוב משלימים 24 שעות.',
      ),
    ],
  },
  {
    id: 'lunar-phases',
    curiosity: { id: 'lions-sickle', visible: (p, t) => litMoonFraction(moonPhase(p, t)) >= 0.985 },
    originControl: 'phase',
    title: 'שני מבטים על הירח',
    concept: 'מופעי הירח',
    intro: 'הזיזי את הירח במסלול והשווי בין המבט מלמעלה לתמונה בטלסקופ.',
    controls: [
      {
        id: 'phase',
        label: 'ימים מאז המולד',
        min: 0,
        max: 7,
        step: 1,
        value: 0,
        format: (v) => numberLabel((v * lunarMonth) / 8) + ' ימים',
      },
    ],
    duration: runSeconds,
    draw: drawMoon,
    readout: (p, t) => {
      const f = moonPhase(p, t);
      return phaseLabel(f) + ' · ' + Math.round(100 * litMoonFraction(f)) + '% מהדסקה הנראית מוארים';
    },
    gesture: (x, y) => dialGesture(x, y, 245, 200, (dx, dy) => Math.atan2(dy, -dx), 8, 'phase'),
    fact: fact(
      'moon',
      'אור הירח הוא אור שמש מוחזר. במהלך כ־29.5 ימים משתנה החלק המואר שנראה מכדור הארץ.',
    ),
    modelNote:
      'המסלול מוצג בהיטל מלמעלה. בטלסקופ הצפון למעלה והכיוון סכמטי. בהרצה אחת חולף מחזור מופעים ממוצע. בדרך כלל הירח חולף מעל צל הארץ או מתחתיו. הדגם משמיט ליקויים ומגדיל את הגופים.',
    challenges: [
      task(
        { phase: 0 },
        { phase: 4 },
        'הזיזי ליום 14.8 בקירוב.',
        'ביום 14.8 אחרי המולד, כמה מעיגול הירח ייראה מואר דרך הטלסקופ?',
        ['כחצי מהעיגול', 'כמעט כל העיגול', 'רק סהר צר'],
        1,
        'בחצי מחזור הירח נמצא מול השמש בשמי הארץ. הצד המואר שלו פונה אלינו ונראה ירח מלא.',
        'חפשי את הצד הבהיר בירח הקטן והביטי אליו מנקודת הארץ.',
      ),
      task(
        { phase: 2 },
        { phase: 6 },
        'עברי מיום 7.4 ליום 22.1.',
        'מה ישתנה בתמונת חצי הירח?',
        ['החצי המואר יחליף צד', 'כל הירח ייעלם', 'הדסקה תגדל פי שניים'],
        0,
        'בשני הרבעים רואים כ־50% מוארים. הכיוון של הצד המואר מתהפך בתצוגה הקבועה.',
        'השווי בין שני המבטים כאשר הירח משני צדדיה של הארץ.',
      ),
      task(
        { phase: 1 },
        { phase: 3 },
        'כווני ליום 11.1 במחזור.',
        'ביום 11.1 אחרי המולד, כמה מעיגול הירח ייראה מואר דרך הטלסקופ?',
        ['פחות מחצי העיגול', 'בדיוק חצי העיגול', 'יותר מחצי העיגול'],
        2,
        'החלק המואר שנראה גדל מכ־15% לכ־85%. השמש מאירה חצי מכדור הירח בשני המצבים.',
        'ככל שהירח מתקרב למילוא רואים יותר מצד היום שלו.',
      ),
      task(
        { phase: 4 },
        { phase: 6 },
        'הזיזי ממילוא ליום 22.1.',
        'מדוע נראה עכשיו חצי ירח?',
        ['צל הארץ מכסה חצי', 'נראה רק חלק מצד היום'],
        1,
        'כיוון המבט השתנה. מכדור הארץ רואים חלק מהמחצית המוארת וחלק מהמחצית החשוכה של הירח.',
        'במבט מלמעלה בדקי אם הארץ נמצאת בין השמש לירח.',
      ),
      task(
        { phase: 7 },
        { phase: 1 },
        'כווני ליום 3.7 במחזור הבא.',
        'מה משותף לשני הסהרים?',
        ['אותו אחוז מואר בקירוב', 'הצד המואר פונה לאותו כיוון', 'שניהם בזמן ליקוי'],
        0,
        'שתי התצפיות במרחק שמינית מחזור מהמולד. אחוז האור דומה, אך באחת הוא גדל ובשנייה פוחת.',
        'חפשי מרחקים שווים משני צדי המולד.',
      ),
    ],
  },
  {
    id: 'seasons',
    originControl: 'season',
    title: 'קיץ כאן, חורף שם',
    concept: 'נטיית הציר ושעות האור',
    intro: 'העבירי את כדור הארץ לעונה אחרת והשווי בין שתי תחנות משני צדי קו המשווה.',
    controls: [
      {
        id: 'season',
        label: 'נקודה בשנת ההקפה',
        min: 0,
        max: 3,
        step: 1,
        value: 0,
        options: seasonNames.map((label, value) => ({ label, value })),
      },
      {
        id: 'latitude',
        label: 'רוחב התחנות משני צדי המשווה',
        min: 0,
        max: 50,
        step: 1,
        value: 32,
        format: (v) => v + '°',
      },
    ],
    duration: runSeconds,
    draw: drawSeasons,
    readout: (p, t) => {
      const f = orbitSeason(p, t);
      if (p.latitude === 0) return 'שתי התחנות בקו המשווה · 12 שעות אור';
      return (
        'אור בצפון ' +
        durationLabel(seasonalSun(f, p.latitude).daylightHours) +
        ' · בדרום ' +
        durationLabel(seasonalSun(f, -p.latitude).daylightHours)
      );
    },
    gesture: (x, y) => {
      const dx = (x * 800 - 220) / 124,
        dy = (202 - y * 400) / 57;
      if (Math.abs(Math.hypot(dx, dy) - 1) > 0.65) return {};
      return { season: Math.round(cycle(Math.atan2(dx, dy) / TAU) * 4) % 4 };
    },
    fact: fact(
      'seasons',
      'ציר הארץ נטוי בכ־23.4°. כשהצפון נוטה לעבר השמש, ימי הקיץ בצפון ארוכים וימי החורף בדרום קצרים.',
    ),
    modelNote:
      'המסלול מעגלי והציר שומר את כיוונו במרחב. הרצה אחת מייצגת שנה. שעות האור מחושבות לאופק מישורי בלי שבירה באטמוספרה. הן קירוב גאומטרי. הגדלים בתרשים מוגדלים.',
    challenges: [
      task(
        { season: 0, latitude: 32 },
        { season: 1 },
        'בחרי בהיפוך יוני, ברוחב 32°.',
        'ביוני, באיזו תחנה יהיו יותר שעות אור בין הזריחה לשקיעה?',
        ['בדרום', 'בשתיהן 12 שעות', 'בצפון'],
        2,
        'ביוני הקוטב הצפוני נוטה אל השמש. בקו רוחב 32° צפון מתקבלות כ־14 שעות אור, ובדרום כ־10.',
        'התבונני בקצה הציר המסומן בצהוב.',
      ),
      task(
        { season: 1, latitude: 32 },
        { season: 3 },
        'העבירי מיוני להיפוך דצמבר.',
        'כשעוברים מיוני לדצמבר, מה יקרה לאורך היום בתחנה הדרומית?',
        ['יתארך', 'יתקצר', 'יישאר ללא שינוי'],
        0,
        'בדצמבר הדרום נוטה אל השמש. שעות האור מתארכות בו בזמן שהן מתקצרות בצפון.',
        'עקבי אחרי הפס של התחנה הדרומית.',
      ),
      task(
        { season: 1, latitude: 32 },
        { latitude: 0 },
        'ביוני קרבי את שתי התחנות לרוחב 0°.',
        'כמה שעות אור יראה הדגם על המשווה?',
        ['כ־6 שעות', 'כ־12 שעות', 'כ־18 שעות'],
        1,
        'בקו המשווה מעגל הסיבוב נחצה לשני חצאים שווים של אור וחושך במודל הזה.',
        'ברוחב 0° שתי התחנות מתלכדות.',
      ),
      task(
        { season: 3, latitude: 32 },
        { latitude: 50 },
        'בדצמבר הרחיקי את התחנות לרוחב 50°.',
        'בדצמבר מרחיקים את התחנה הצפונית מקו המשווה, מרוחב 32° לרוחב 50°. מה יקרה לאורך היום שם?',
        ['יהיה ארוך יותר', 'יישאר באורך 12 שעות', 'יהיה קצר יותר'],
        2,
        'ככל שמתרחקים מהמשווה, ההבדל העונתי בשעות האור גדל. היום החורפי בצפון מתקצר.',
        'השווי את החלק המואר בפס הצפוני לפני ואחרי השינוי.',
      ),
      task(
        { season: 3, latitude: 40 },
        { season: 1 },
        'בחרי ביוני והשווי לדצמבר.',
        'המרחק מהשמש קבוע בדגם. האם עונות השנה יתחלפו?',
        ['רק אם המרחק ישתנה', 'כן, בגלל נטיית הציר'],
        1,
        'גם במסלול מעגלי הנטייה אל השמש מתחלפת בין הצפון לדרום. די בכך כדי לשנות את גובה השמש ואת אורך היום.',
        'השווי את כיוון הציר אל השמש משני צדי המסלול.',
      ),
      task(
        { season: 0, latitude: 45 },
        { season: 2 },
        'עברי משוויון מרץ לשוויון ספטמבר.',
        'מה יראו שני מדי האור בשני ימי השוויון?',
        ['כ־12 שעות בכל תחנה', 'יממה מלאה בצפון', 'יממה מלאה בדרום'],
        0,
        'בשני ימי השוויון השמש מעל קו המשווה. בשתי התחנות נמדדות בדגם 12 שעות אור.',
        'בשתי הנקודות הציר אינו נוטה אל השמש או ממנה.',
      ),
    ],
  },
  {
    id: 'orbital-periods',
    title: 'מרוץ ההקפות',
    concept: 'מרחק ומשך הקפה',
    intro: 'שני כוכבי לכת מקיפים אותה שמש. גררי את הכוכב הסגול למסלול אחר והריצי שנה.',
    controls: [
      {
        id: 'au',
        label: 'רדיוס המסלול',
        min: 0.5,
        max: 4,
        step: 0.5,
        value: 1,
        format: (v) => numberLabel(v) + ' י״א',
      },
    ],
    duration: runSeconds,
    draw: drawOrbits,
    readout: (p, t) =>
      'משך הקפה בשנות ארץ ' +
      numberLabel(periodYears(p.au), 2) +
      ' · מספר הקפות ' +
      numberLabel(elapsed(t) / periodYears(p.au), 2),
    gesture: (x, y) => {
      const xx = x * 800,
        yy = y * 400;
      if (xx > 396 || yy < 39 || yy > 367) return {};
      return { au: clamp(Math.round((2 * Math.hypot(xx - 210, yy - 201)) / 39) / 2, 0.5, 4) };
    },
    fact: fact(
      'orbit',
      'לכוכב לכת קל המקיף את השמש במסלול מעגלי, ריבוע זמן ההקפה בשנים שווה לחזקה השלישית של רדיוס המסלול ביחידות אסטרונומיות.',
    ),
    modelNote:
      'כוח הכבידה של כוכב שמסתו כמסת השמש, מסלולים מעגליים וכוכבי לכת שמסתם זניחה. י״א היא בקירוב המרחק הממוצע בין ארץ לשמש. הרצה אחת נמשכת שנה בדגם. גודלי הגופים מוגדלים.',
    challenges: [
      task(
        { au: 1 },
        { au: 2 },
        'הכפילי את רדיוס המסלול ל־2 י״א.',
        'הכוכב הסגול רחוק מהשמש פי שניים מכדור הארץ. כמה זמן תיקח לו הקפה אחת של השמש?',
        ['שנתיים בדיוק', 'כ־2.83 שנים', 'חצי שנה'],
        1,
        'הקפה רחוקה מתארכת יותר מפי שניים. הכוכב נע בדרך ארוכה יותר וגם במהירות נמוכה יותר.',
        'השווי את מרחק התנועה של הסגול לזה של הארץ במשך אותה שנה.',
      ),
      task(
        { au: 2 },
        { au: 4 },
        'הרחיקי את הכוכב ל־4 י״א.',
        'כשהכוכב הסגול רחוק מהשמש פי ארבעה מכדור הארץ, איזה חלק מהקפה הוא ישלים בשנת ארץ אחת?',
        ['שמינית', 'רבע', 'חצי'],
        0,
        'ברדיוס 4 י״א הקפה נמשכת 8 שנים. בשנה אחת הכוכב עובר שמינית מהמעגל.',
        'אם שנה היא רק חלק מהקפה, חלקי שנה במשך ההקפה.',
      ),
      task(
        { au: 1 },
        { au: 0.5 },
        'קרבי את הכוכב לחצי י״א.',
        'מקרבים את הכוכב הסגול לחצי מהמרחק שבין הארץ לשמש. כמה הקפות הוא ישלים בשנת ארץ אחת?',
        ['פחות מאחת', 'אחת בדיוק', 'יותר משתיים'],
        2,
        'הקפה במסלול הזה נמשכת כ־0.35 שנה. בשנה מתקבלות כ־2.83 הקפות.',
        'במסלול פנימי גם הדרך קצרה וגם המהירות גבוהה יותר.',
      ),
      task(
        { au: 4 },
        { au: 1 },
        'החזירי את הכוכב למסלול של י״א אחת.',
        'מה יקרה לקצב שלו ביחס לארץ?',
        ['יהיה זהה לקצב הארץ', 'יהיה מהיר פי ארבעה', 'יהיה אטי יותר'],
        0,
        'שני כוכבי לכת קלים באותו רדיוס סביב אותה שמש משלימים הקפה באותו זמן. הם יכולים להתחיל בצדדים שונים.',
        'השווי כמה מן המעגל עבר כל גוף, ולא רק את המקומות שבהם התחילו.',
      ),
      task(
        { au: 1 },
        { au: 3 },
        'בחרי רדיוס של 3 י״א.',
        'האם שלוש שנות ארץ יספיקו להקפה?',
        ['כן, בדיוק', 'לא, דרושות כ־5.2 שנים'],
        1,
        'ברדיוס שלוש י״א משך ההקפה הוא שורש של 27, כלומר כ־5.2 שנים.',
        'משך ההקפה גדל מהר יותר מרדיוס המעגל.',
      ),
    ],
  },
  {
    id: 'light-travel',
    title: 'גלויה מן העבר',
    concept: 'זמן המסע של האור',
    intro: 'הכוכב שולח הבזק. הזיזי את המצפה לאורך הסרגל ומדדי מתי הוא מגיע.',
    controls: [
      {
        id: 'distance',
        label: 'מרחק מהכוכב',
        min: 1,
        max: 12,
        step: 1,
        value: 1,
        format: (v) => (v === 1 ? 'שנת אור אחת' : v + ' שנות אור'),
      },
      { id: 'year', label: 'שנת פליטת ההבזק', min: 2000, max: 2040, step: 5, value: 2020 },
    ],
    duration: runSeconds,
    draw: drawLight,
    readout: (p, t) =>
      observationTime(t) + 1e-8 < p.distance
        ? 'שנת ' + Math.floor(p.year + observationTime(t)) + ' · ההבזק בדרך'
        : 'נפלט ב־' +
          p.year +
          ' · נקלט ב־' +
          arrivalYear(p.year, p.distance) +
          ' · מסע של ' +
          (p.distance === 1 ? 'שנה אחת' : p.distance + ' שנים'),
    gesture: (x, y) =>
      Math.abs(y * 400 - 177) > 75 ? {} : { distance: clamp(Math.round((x * 800 - 82) / 51), 1, 12) },
    fact: fact(
      'light',
      'שנת אור היא מרחק. אור עובר מרחק של שנת אור אחת בשנה, כ־9.46 טריליון קילומטרים.',
    ),
    modelNote:
      'מקור ומצפה במנוחה זה ביחס לזה בחלל ריק. הרצה אחת מייצגת 12 שנים והסרגל מסמן מרחק בקנה מידה אחיד. גודל הכוכב והמצפה סמלי. השנים הן שעוני דגם מסונכרנים.',
    challenges: [
      task(
        { year: 2020, distance: 1 },
        { distance: 4 },
        'הרחיקי את המצפה ל־4 שנות אור.',
        'הבזק יצא מכוכב בשנת 2020. באיזו שנה יגיע למצפה שמרוחק ממנו ארבע שנות אור?',
        ['2020', '2024', '2016'],
        1,
        'המסע אורך ארבע שנים, ולכן אור שנפלט ב־2020 נקלט ב־2024.',
        'כל רווח של שנת אור מוסיף שנה למסע.',
      ),
      task(
        { year: 2000, distance: 4 },
        { distance: 10 },
        'הציבי את המצפה במרחק 10 שנות אור.',
        'ההבזק מתקבל בשנת 2010. מאיזו שנה המידע שבו?',
        ['2010', '2020', '2000'],
        2,
        'המצפה רואה את האירוע כפי שהיה כשיצא ממנו האור, עשר שנים לפני הקליטה.',
        'עקבי לאחור משנת ההגעה על פני עשרה רווחים.',
      ),
      task(
        { year: 2005, distance: 8 },
        { year: 2010 },
        'השאירי מרחק 8 ושני את שנת הפליטה ל־2010.',
        'מה יהיה משך המסע הפעם?',
        ['8 שנים', '13 שנים', '3 שנים'],
        0,
        'שנת הפליטה ושנת הקליטה נדחות יחד. המרחק ומהירות האור נשארים קבועים, ולכן גם משך המסע.',
        'בדקי איזה פקד שינית ואיזה נשאר קבוע.',
      ),
      task(
        { year: 2015, distance: 4 },
        { distance: 8 },
        'העבירי את המצפה מ־4 ל־8 שנות אור.',
        'בכמה שנים תידחה ההגעה של אותו הבזק?',
        ['בשמונה', 'בארבע', 'בשתיים'],
        1,
        'הזמן גדל מארבע שנים לשמונה. ההפרש בין שתי התצפיות הוא ארבע שנים.',
        'חשבי את ההפרש בין שני המרחקים.',
      ),
      task(
        { year: 2025, distance: 12 },
        { distance: 2 },
        'קרבי את המצפה ל־2 שנות אור.',
        'איזה מצפה יקבל את הידיעה קודם?',
        ['הרחוק', 'שניהם יחד', 'הקרוב'],
        2,
        'מצפה קרוב מקבל את האור משנת 2025 כבר בשנת 2027. במרחק 12 שנות אור הוא מגיע רק ב־2037.',
        'מהירות האור זהה לאורך שני המסלולים.',
      ),
    ],
  },
  {
    id: 'stellar-spectrum',
    title: 'טביעת האור של כוכב',
    concept: 'צבע וטמפרטורת פני השטח',
    intro: 'חממי כוכב בדגם וחפשי לאן נע השיא בעקומת האור שלו.',
    controls: [
      {
        id: 'temp',
        label: 'טמפרטורת פני הכוכב',
        min: 3000,
        max: 12000,
        step: 500,
        value: 3000,
        format: (v) => v + ' K',
      },
    ],
    duration: runSeconds,
    draw: drawSpectrum,
    readout: (p) =>
      'שיא העוצמה סביב ' + Math.round(peakNanometres(p.temp)) + ' ננומטר · ' + p.temp + ' קלווין',
    gesture: (x, y) => {
      const xx = x * 800,
        yy = y * 400;
      if (xx < 311 || xx > 749 || yy < 64 || yy > 292) return {};
      const wavelength = 180 + (1020 * (xx - 311)) / (749 - 311);
      return { temp: clamp(Math.round(wienNmK / wavelength / 500) * 500, 3000, 12000) };
    },
    fact: fact(
      'spectrum',
      'אורכי גל רבים יוצרים יחד את צבע הכוכב. בספקטרום תרמי, טמפרטורה גבוהה מזיזה את שיא הקרינה לאורכי גל קצרים יותר.',
    ),
    modelNote:
      'ספקטרום של גוף שחור לפי אורך גל. שיא כל עקומה מותאם לאותו גובה כדי להשוות מיקום. הפס הצבעוני מציין בקירוב 380–780 ננומטרים. צבע הכוכב משוער. קו הסריקה נע על פני הספקטרום, בלי לשנות את הכוכב.',
    challenges: [
      task(
        { temp: 3000 },
        { temp: 6000 },
        'חממי את פני הכוכב ל־6,000 קלווין.',
        'מחממים את הכוכב מ־3,000 ל־6,000 קלווין. מה יקרה לאורך הגל שבו האור שלו חזק ביותר?',
        ['יוכפל', 'יישאר קבוע', 'יתקצר למחצית'],
        2,
        'השיא יורד מכ־966 ננומטר לכ־483. במודל תרמי הכפלת הטמפרטורה מחלקת את אורך הגל בשיא בשתיים.',
        'קראי את המספר שמתחת לנקודה הזהובה, לפני השינוי ואחריו.',
      ),
      task(
        { temp: 6000 },
        { temp: 12000 },
        'חממי ל־12,000 קלווין.',
        'היכן יהיה השיא ביחס לפס האור הנראה?',
        ['בצד הגלים הקצרים', 'באמצע הפס', 'בצד הגלים הארוכים'],
        0,
        'השיא יהיה סביב 241 ננומטר, בתחום העל־סגול. הכוכב פולט בו זמנית גם אור שנראה לעין.',
        'בגרף אורכי הגל הקצרים נמצאים משמאל.',
      ),
      task(
        { temp: 8000 },
        { temp: 4000 },
        'קררי מ־8,000 ל־4,000 קלווין.',
        'כשהכוכב מתקרר מ־8,000 ל־4,000 קלווין, איך ייראה הצבע שלו לעין?',
        ['כחלחל יותר', 'אדמדם יותר', 'אותו צבע כמו קודם'],
        1,
        'בקירור גדל חלקו היחסי של האור האדום לעומת הכחול. הכוכב עדיין פולט טווח רחב של אורכי גל.',
        'השווי את העקומה בשני הקצוות של הפס הנראה.',
      ),
      task(
        { temp: 4500 },
        { temp: 3000 },
        'כווני ל־3,000 קלווין.',
        'האם עדיין יהיה אפשר לראות את הכוכב אם השיא בתת־אדום?',
        ['רק את קווי המתאר', 'כן, הוא פולט גם אור נראה', 'לא, כל האור בתת־אדום'],
        1,
        'השיא מסמן רק את אורך הגל שבו העוצמה מרבית. חלק ניכר מן העקומה נמשך גם לתחום הנראה.',
        'חפשי אם העקומה עוברת מעל הפס הצבעוני.',
      ),
      task(
        { temp: 3000 },
        { temp: 9000 },
        'בחרי טמפרטורה של 9,000 קלווין.',
        'מדוע שתי הפסגות מצוירות באותו גובה?',
        ['זהו גובה יחסי בכל גרף', 'כל הכוכבים בהירים באותה מידה'],
        0,
        'גובה השיא הותאם לתצוגה. אפשר להשוות את אורכי הגל בשיא, אך למדידת סך האנרגיה דרוש סולם עוצמה משותף.',
        'קראי את שם ציר העוצמה.',
      ),
    ],
  },
  {
    id: 'transit',
    title: 'עקבות באור הכוכב',
    concept: 'גילוי במעבר כוכב לכת',
    intro: 'העבירי כוכב לכת מול כוכב ובדקי כמה אור נעלם ממד הבהירות.',
    controls: [
      {
        id: 'radius',
        label: 'רדיוס כוכב הלכת באחוזים מרדיוס הכוכב',
        min: 5,
        max: 25,
        step: 5,
        value: 10,
        format: (v) => v + '%',
      },
      {
        id: 'impact',
        label: 'גובה נתיב המעבר ברדיוסי כוכב',
        min: 0,
        max: 1.5,
        step: 0.25,
        value: 0,
        format: (v) => numberLabel(v, 2),
      },
    ],
    duration: runSeconds,
    draw: drawTransit,
    readout: (p, t) => {
      const k = p.radius / 100,
        x = -1.42 + 2.84 * elapsed(t),
        f = transitFlux(k, Math.hypot(x, p.impact));
      const closest = Math.hypot(Math.min(x, 0), p.impact);
      return (
        'אור כעת ' +
        numberLabel(100 * f, 2) +
        '% · ירידה מרבית שנמדדה ' +
        numberLabel(100 * (1 - transitFlux(k, closest)), 2) +
        '%'
      );
    },
    gesture: (x, y) =>
      x * 800 < 55 || x * 800 > 350
        ? {}
        : { impact: clamp(Math.round((4 * (205 - y * 400)) / 84) / 4, 0, 1.5) },
    fact: fact(
      'transit',
      'בעזרת עקומת אור ממשימות כגון Cheops אפשר לאמוד את גודל כוכב הלכת ביחס לכוכב שלו. מעבר עמוק יותר יכול להעיד על כוכב לכת גדול יותר.',
    ),
    modelNote:
      'כוכב אחיד בבהירותו וכוכב לכת אטום. החישוב משתמש בשטח החפיפה של שתי הדסקות, כולל במעבר חלקי. המהירות קבועה לאורך קטע קצר במסלול. ציר הזמן יחסי והירידה באור מוגדלת בגרף.',
    challenges: [
      task(
        { radius: 5, impact: 0 },
        { radius: 10 },
        'בנתיב מרכזי הגדילי את הרדיוס ל־10%.',
        'כוכב לכת עובר מול מרכז הכוכב המאיר. הרדיוס שלו הוא עשירית מרדיוס הכוכב. כמה אחוזים מהאור הוא יסתיר בשיא המעבר?',
        ['10%', '1%', '50%'],
        1,
        'כאשר כל כוכב הלכת נמצא מול הדסקה, החלק החסום הוא יחס השטחים. עשירית מהרדיוס מכסה מאית מהשטח.',
        'השווי שטחים ולא רק את אורך הרדיוס.',
      ),
      task(
        { radius: 10, impact: 0 },
        { radius: 20 },
        'הכפילי את רדיוס כוכב הלכת ל־20%.',
        'מכפילים את רדיוס כוכב הלכת. פי כמה תגדל הירידה בכמות האור בשיא המעבר מול מרכז הכוכב?',
        ['פי ארבעה', 'פי שניים', 'היא לא תשתנה'],
        0,
        'הירידה משתנה מ־1% ל־4%. כשהרדיוס מוכפל, שטח הדסקה גדל פי ארבעה.',
        'חשבי כמה עיגולים קטנים מכסה עיגול שרדיוסו כפול.',
      ),
      task(
        { radius: 15, impact: 0 },
        { impact: 1.5 },
        'הגביהי את הנתיב ל־1.5 רדיוסי כוכב.',
        'מה יראה מד האור במעבר הזה?',
        ['ירידה גדולה יותר', 'אותה ירידה', 'קו ללא ירידה'],
        2,
        'הנתיב עובר מעל שפת הכוכב בלי חפיפה. כוכב הלכת עדיין קיים גם כשהטלסקופ אינו רואה מעבר.',
        'בדקי אם הדסקות נוגעות זו בזו במהלך התנועה.',
      ),
      task(
        { radius: 20, impact: 0 },
        { impact: 1 },
        'העבירי את מרכז הנתיב לגובה 1.',
        'כיצד ייראה המעבר בשפה לעומת המעבר המרכזי?',
        ['ירידה עמוקה יותר', 'ירידה רדודה יותר', 'הכוכב ייעלם'],
        1,
        'רק חלק מדסקת כוכב הלכת חולף מול הכוכב. השטח החסום קטן יותר אף שגודל כוכב הלכת נשאר זהה.',
        'ראי איזה חלק מן העיגול הכהה חופף לעיגול המואר.',
      ),
      task(
        { radius: 10, impact: 0 },
        { impact: 0.5 },
        'הגביהי את הנתיב לגובה 0.5.',
        'מה יקרה לירידה המרבית אם כל העיגול עדיין נכנס?',
        ['תישאר 1%', 'תזנק ל־10%', 'תיעלם'],
        0,
        'בכוכב בעל בהירות אחידה אותו שטח מכסה אותו חלק מהאור. משך המעבר מתקצר כי הנתיב החוצה את הכוכב קצר יותר.',
        'בדקי אם כל העיגול הכהה נכנס לתוך הכוכב בזמן השיא.',
      ),
    ],
  },
];
