// Distances are in roof tiles' world coordinates. Zero is the first roof,
// positive y points down. Resizing the canvas never changes a jump.
const TAU = Math.PI * 2;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
// Seconds of running time, not pixel distances, keep the same jump arc
// viable as the city starts passing much faster.
const tracks = {
  easy:   { start: 196, gain: 5,  cap: 324, first: 308, springs: 3, steer: .17 },
  normal: { start: 290, gain: 8,  cap: 506, first: 377, springs: 1, steer: .15 },
  hard:   { start: 412, gain: 11, cap: 632, first: 440, springs: 0, steer: .13 }
};
const gravity = 1100;
const takeoff = 454;
const secondTakeoff = 397;
const apexTime = .4;
const rise = (speed, t) => speed * t - .5 * gravity * t * t;

function nextRoof(roof, random, track, pace) {
  const n = roof.n + 1;
  const speed = pace(roof.n);
  const ramp = Math.min(1, n / 22);
  const easy = track === tracks.easy, fast = track === tracks.hard;
  // Each long alley needs a second press near the apex. The initial
  // crossings introduce the pattern, then vary its rhythm and elevation.
  const period = easy ? 6 : fast ? 3 : 5;
  const first = easy ? 6 : fast ? 2 : 4;
  const repeats = fast && n > 12 && roof.long && !roof.repeated && random() < .24;
  const scheduled = (n - first) % period === 0;
  const long = repeats || (n >= first && !roof.long &&
    (scheduled || (n > first + 2 && random() < (fast ? .42 : .25))));
  let gap, width;
  if (easy) {
    gap = long ? .86 + random() * .1 : .29 + ramp * .15 + random() * .17;
    width = n < 4 ? 500 - n * 8 : speed * (1.42 - ramp * .47 + random() * .55);
  } else {
    // A single flight takes .81s, a double about 1.30s. Leave time for
    // the ascent to a higher roof and the reduced speed of a held left key.
    gap = long ? .9 + random() * .045 : (fast ? .4 : .33) + random() * .12 + ramp * .025;
    const runway = (fast ? .97 : 1.2) - ramp * .2 + random() * (fast ? .32 : .4);
    width = pace(n) * (runway + (long ? .13 : 0));
  }
  const x = roof.end + speed * gap;
  const step = n === 1 ? 0 : Math.round(random() * 2 - 1) * (n < 5 ? 24 : 36);
  return { n, x, end: x + width, y: clamp(roof.y + step, -36, 36), long, repeated: repeats };
}

export function createGame({ random = Math.random, sound = () => {}, reduced = false, difficulty = 'normal' } = {}) {
  const track = Object.hasOwn(tracks, difficulty) ? tracks[difficulty] : tracks.normal;
  const pace = n => Math.min(track.cap, track.start + track.gain * n);
  let roof = { n: 0, x: -600, end: track.first, y: 0 };
  const roofs = [roof];
  const lights = [{ x: 102, y: -36 }, { x: 163, y: -36 }];
  const sparks = [];
  let x = 0, y = 0, vy = 0, offset = 0, clock = 0;
  let grounded = true, held = false, rescued = false, jumps = 0, buffer = 0, grace = 0;
  let lives = 3, score = 0, level = 1, streak = 0, crossings = 0;
  let landing = 0, recovery = 0, flash = 0;
  let speed = pace(0), viewPace = speed, damageReason = '';
  let lesson = '', early = false, hasty = false, dove = false, stuck = false;
  const scenery = new Map();
  const ahead = () => roofs[roofs.indexOf(roof) + 1];
  const untilEdge = () => (roof.end - x) / speed;
  const boostCue = () => jumps === 1 && vy >= -142 && vy <= 180 && ahead().long;
  const edgeCue = () => (grounded && untilEdge() <= .19) || grace > 0;

  function extend() {
    while (roofs.at(-1).end < x + 2000) {
      const from = roofs.at(-1);
      const to = nextRoof(from, random, track, pace);
      roofs.push(to);
      if (track === tracks.easy) {
        const heights = to.long ? [75, 114, 151, 166, 125] : [72, 115, 72];
        const mid = (from.end + to.x) / 2;
        const spacing = to.long ? (to.x - from.end) / 4 : 56;
        heights.forEach((height, i) => {
          const t = i / (heights.length - 1);
          lights.push({ x: mid + (i - (heights.length - 1) / 2) * spacing, y: from.y + (to.y - from.y) * t - height });
        });
      } else {
        // On the faster routes, trace the flight of a well-timed jump.
        // The upper lanterns climb again at the second press.
        const times = to.long ? [.15, .38, .59, .82, 1.05] : [.18, .4, .62];
        for (const flight of times) {
          const height = to.long && flight > apexTime
            ? rise(takeoff, apexTime) + rise(secondTakeoff, flight - apexTime)
            : rise(takeoff, flight);
          lights.push({ x: from.end + (flight - .12) * pace(from.n), y: from.y - 30 - height });
        }
      }
      const center = to.x + (to.end - to.x) * (track === tracks.easy ? .5 : .59);
      for (const dx of to.end - to.x > 340 ? [-30, 30] : [0]) {
        lights.push({ x: center + dx, y: to.y - 33 });
      }
    }
  }
  extend();

  function burst(bx, by, color, count) {
    if (reduced) return;
    for (let i = 0; i < count; i++) {
      const angle = (i + clock) * 2.4;
      sparks.push({ x: bx, y: by, vx: 100 * Math.cos(angle), vy: -50 + 100 * Math.sin(angle), age: 0, color });
    }
  }

  // What would have carried the cat over this very gap. Empty when Roni's
  // general advice, to jump at the bright edge, is the right one.
  function advise(gap) {
    if (dove) return 'חץ הנחיתה מוריד את החתולה מהר. מעל פער כדאי לשחרר אותו.';
    if (stuck && !jumps) return 'כל קפיצה מתחילה בלחיצה חדשה. שחררי, ולחצי שוב בקצה המואר.';
    if (gap.long && jumps === 1) return 'הפער הזה היה רחב. כשמופיע חץ כפול, לוחצים שוב באוויר.';
    if (gap.long && jumps === 2 && hasty) return 'הלחיצה השנייה באה מוקדם מדי. חכי לחץ שמופיע מעל החתולה.';
    return jumps && early ? 'הקפיצה התחילה מוקדם מדי. חכי לפס המואר בקצה הגג.' : '';
  }

  function jump(second) {
    if (second) hasty = vy < -142;
    else early = grounded && untilEdge() > .19;
    vy = second ? -secondTakeoff : -takeoff;
    grounded = false;
    jumps = second ? 2 : 1;
    grace = buffer = landing = 0;
    sound(second ? 'boost' : 'jump');
    burst(x, y - 3, second ? '#8ffff3' : '#fff5cd', second ? 13 : 6);
  }

  function reach(next, fell) {
    roof = next;
    y = roof.y;
    vy = jumps = grace = 0;
    grounded = true;
    early = hasty = dove = stuck = false;
    landing = .15;
    if (!fell && !rescued) {
      crossings++;
      if (crossings % 5 === 0) {
        level++;
        sound('level');
      }
      score += 25;
      burst(x, y, '#ffdcac', 6);
      if (x < roof.x + 12) sound('bounce');
    }
    rescued = false;
  }

  function update(dt, input = {}) {
    if (!lives) return;
    if (recovery > 0) {
      recovery -= dt;
      // Briefly hold on the missed landing, then reposition on the new roof.
      if (!grounded && recovery < .39) {
        x = ahead().x + 12;
        reach(ahead(), true);
        speed = pace(roof.n);
      }
      held = !!input.up;
      return;
    }
    if (input.up && !held) buffer = .13;
    held = !!input.up;
    clock += dt;
    landing = Math.max(0, landing - dt);
    flash = Math.max(0, flash - dt);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      if ((p.age += dt) > .38) sparks.splice(i, 1);
    }
    const steer = Number(!!input.right) - Number(!!input.left);
    speed = pace(roof.n) * (1 + steer * track.steer);
    const previousX = x;
    x += speed * dt;
    viewPace += (pace(roof.n) - viewPace) * Math.min(1, 3 * dt);
    offset += (-steer * 24 - offset) * 4 * dt;
    let next = ahead();
    // A late double jump at full speed can clear an entire short roof.
    // Don't refill jumps in mid-air after flying beyond its far edge.
    if (!grounded && x > next.end + 8) {
      roof = next;
      next = ahead();
    }
    if (grounded && x > roof.end + 8) {
      grounded = false;
      grace = .14;
      stuck = held;
    }
    if (buffer > 0 && (grounded || grace > 0 || jumps === 1)) {
      jump(!grounded && grace <= 0);
    }
    buffer -= dt;
    grace -= dt;
    if (!grounded) {
      if (!rescued && input.down && !input.up) {
        vy = Math.max(490, vy);
        dove = true;
      }
      const lastY = y;
      vy += gravity * dt;
      y += vy * dt;
      if (vy >= 0 && x <= roof.end + 8 && lastY <= roof.y && y >= roof.y) {
        grounded = true;
        y = roof.y;
        vy = jumps = 0;
        early = hasty = dove = stuck = false;
        landing = .15;
      } else if (jumps > 0 && vy >= 0 && x >= next.x - 13 && lastY <= next.y + 17 && y >= next.y) {
        reach(next, false);
      } else if (!rescued && next.n <= track.springs && x > roof.end && y > Math.max(roof.y, next.y) + 15 && vy > 0) {
        // Only the marked introductory alleys have a safety spring.
        rescued = true;
        jumps = 2;
        vy = -takeoff;
        grace = buffer = 0;
        sound('bounce');
        burst(x, y - 3, '#8ffff3', 13);
      } else if (y > Math.max(roof.y, next.y) + 82) {
        streak = buffer = 0;
        damageReason = 'החתולה נפלה בין הגגות.';
        lesson = advise(next);
        sound('crash');
        lives--;
        recovery = .72;
        return;
      }
      if (y > next.y + 17 && vy > 0 && grace <= 0 && !rescued) {
        // A missed landing stops against the wall, never inside the building.
        const wall = next.x - Math.min(39, (next.x - roof.end) / 2);
        x = Math.max(previousX, Math.min(wall, x));
      }
    }
    while (roofs[0].end < x - 750) roofs.shift();
    extend();
    for (let i = lights.length - 1; i >= 0; i--) {
      const light = lights[i];
      if (light.x > x + 64) continue;
      if (light.x < x - 44) {
        lights.splice(i, 1);
        streak = 0;
      } else if (Math.hypot(light.x - x - 7, light.y - y + 30) < (streak >= 8 ? 54 : 41)) {
        lights.splice(i, 1);
        streak++;
        score += 10 + Math.min(10, Math.floor(streak / 4) * 5);
        flash = .22;
        burst(light.x, light.y, '#fff18c', 9);
        sound('coin');
      }
    }
  }

  function draw(ctx, w, h) {
    if (!w || !h) return;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    // Keep enough of the approach on screen even on a narrow phone.
    const cameraSpeed = reduced ? track.cap : viewPace;
    const view = clamp(520 + (cameraSpeed - 260) * .58, 520, 746);
    const scale = Math.min(w / view, h / 376);
    const width = w / scale;
    const height = h / scale;
    const anchor = Math.min(width * .245, 325) + (reduced ? 0 : offset);
    const left = x - anchor;
    const bottom = height * .27;
    const t = reduced ? 0 : clock;
    ctx.scale(scale, scale);
    skyline(ctx, scenery, width, height, reduced ? 0 : x - offset, t, level, reduced);
    ctx.translate(-left, height - bottom);
    const visible = roofs.filter(r => r.end >= left - 16 && r.x < left + width + 16);
    for (const r of visible) {
      ctx.save();
      ctx.translate(r.x, r.y);
      stamp(ctx, scenery, 'roof' + r.n, -14, -4, r.end - r.x + 28, bottom - r.y + 8, (c, deep) => facade(c, r, deep));
      ctx.restore();
      const next = roofs[roofs.indexOf(r) + 1];
      if (next && r.end > left) {
        launchPad(ctx, r, next, pace(r.n), r === roof && edgeCue(), t);
        if (next.n <= track.springs) safetyNet(ctx, r, next, r === roof && rescued);
      }
    }
    for (const light of lights) {
      if (light.x > width + left + 44) continue;
      // Show the magnet pulling nearby lanterns towards the cat. Only
      // the drawn position moves, so reduced motion scores identically.
      const dx = x + 7 - light.x, dy = y - 30 - light.y;
      const pull = !reduced && streak >= 8 ? clamp(1 - Math.hypot(dx, dy) / 104, 0, .5) : 0;
      lantern(ctx, light.x + dx * pull, light.y + dy * pull, t);
    }
    for (const r of visible) {
      if (r.n % 3 !== 1) {
        const perch = r.end - 92;
        const flight = Math.max(0, (x - perch + 153) / 230);
        if (flight < 1.5 && (!reduced || !flight)) pigeon(ctx, perch, r.y, flight, t);
      }
      if (x > r.x - 10 && x < r.end + 10 && y <= r.y) {
        const depth = Math.min(1, (r.y - y) / 170);
        oval(ctx, x, r.y + 3, 37 - 16 * depth, 5 - depth * 2, 'rgba(52,19,66,' + (.56 - .36 * depth) + ')');
      }
    }
    for (const p of sparks) {
      ctx.globalAlpha = 1 - p.age / .38;
      gleam(ctx, p.x, p.y, 6, p.color);
    }
    ctx.globalAlpha = 1;
    ctx.translate(x, y);
    if (!reduced && (speed > 390 || offset < -15 || jumps === 2)) speedLines(ctx, t);
    if (!reduced && streak >= 8) {
      for (let i = 0; i < 4; i++) {
        const phase = t * 6 + i * Math.PI * .5;
        gleam(ctx, Math.cos(phase) * 61, Math.sin(phase) * 44 - 28, 5, '#adfff6');
      }
    }
    if (recovery > 0) {
      glow(ctx, 0, -27, 85, grounded ? '#9fffe8b3' : '#ff4c5fdb');
      if (!grounded) {
        // The cat can fall below the canvas on a low roof. Keep the impact
        // marker visible above the gap until the next life begins.
        ctx.save();
        ctx.translate(0, Math.min(roof.y, ahead().y) - y - 32);
        oval(ctx, 0, 0, 25, 25, '#431939');
        shape(ctx, 'M-11 -11L11 11M11 -11L-11 11', null, '#ff9e89', 8);
        ctx.restore();
      }
    } else if (boostCue()) {
      ctx.save();
      ctx.translate(-42, -73);
      arrowBadge(ctx, false, '#85fff0', true);
      ctx.restore();
    }
    cat(ctx, t, reduced ? 0 : x, grounded, vy, reduced ? 0 : landing, flash, streak >= 8);
    ctx.restore();
  }

  return {
    update, draw,
    // A touch anywhere on the stage is a jump.
    follow: () => ({ up: true }),
    get lesson() { return lesson; },
    // Only the silent preview calls this. Use real taps with enough hold
    // time for the corresponding control to light up in the demonstration.
    demoInput() {
      const atEdge = grounded && untilEdge() <= (speed < pace(roof.n) ? .06 : .12);
      const atApex = jumps === 1 && ahead().long && vy >= -25 && vy < 0;
      const hold = (jumps === 1 && vy < -288) || (jumps === 2 && vy < -230);
      return { up: recovery <= 0 && (atEdge || atApex || hold) };
    },
    get damageReason() { return damageReason; },
    get speedLabel() { return '×' + (speed / tracks.easy.start).toFixed(1); },
    get score() { return score; },
    get lives() { return lives; },
    get over() { return lives === 0; },
    get level() { return level; },
    get streak() { return streak; },
    get note() {
      if (recovery > 0) return grounded ? 'ממשיכות מכאן' : damageReason;
      if (rescued) return 'רשת ביטחון';
      if (boostCue()) return 'קפצי שוב!';
      if ((grounded || grace > 0) && untilEdge() < .85 && ahead().long) return 'קפיצה כפולה';
      if (edgeCue()) return 'קפצי עכשיו!';
      if (ahead().n <= track.springs) return 'רשת ביטחון';
      return streak >= 8 ? 'מגנט פנסים' : '';
    }
  };
}

function arrowBadge(c, double, color, active) {
  if (active) glow(c, 0, 0, 50, color + 'b3');
  oval(c, 0, 2, 26, 26, '#381834');
  oval(c, 0, 0, 25, 25, color);
  oval(c, 0, 0, 21, 21, '#20234b');
  if (double) {
    shape(c, 'M-10 -2L0 -12L10 -2M-10 11L0 1L10 11', null, color, 5.5);
  } else {
    shape(c, 'M-10 0L0 -10L10 0M0 -8V11', null, color, 5.5);
  }
}

function launchPad(c, from, to, pace, active, t) {
  const color = to.long ? '#85fff0' : '#ffdf6f';
  const span = Math.max(52, pace * .19);
  c.save();
  c.translate(from.end, from.y);
  // The illuminated strip marks the recommended take-off window.
  c.fillStyle = '#361a3e';
  c.fillRect(-span, 0, span, 14);
  c.fillStyle = active ? '#fff' : color;
  c.fillRect(-span, -2, span, active ? 8 : 5);
  c.strokeStyle = color;
  c.lineWidth = 3;
  for (let x = 4; x < span - 3; x += 10) {
    c.beginPath();
    c.moveTo(-x, 7);
    c.lineTo(-x - 3, 11);
    c.stroke();
  }
  c.translate(-span / 2, 34);
  if (active) {
    const size = 1.10 + Math.sin(t * 23) * .05;
    c.scale(size, size);
  }
  arrowBadge(c, to.long, color, active);
  c.restore();
}

function safetyNet(c, from, to, bouncing) {
  const width = to.x - from.end;
  c.save();
  c.translate(from.end, Math.max(from.y, to.y) + 35);
  const sag = bouncing ? -10 : 18;
  for (let row = 0; row < 2; row++) {
    c.beginPath();
    c.moveTo(0, row * 9);
    c.quadraticCurveTo(width / 2, sag + row * 9, width, row * 9);
    c.strokeStyle = row ? '#2e90aa' : '#82fff1';
    c.lineWidth = 4;
    c.stroke();
  }
  for (let i = 0; i <= width; i += 12) {
    const t = i / width;
    const y = 2 * sag * t * (1 - t);
    c.fillStyle = '#80e8e5';
    c.fillRect(i, y, 3, 9);
  }
  c.restore();
}

function speedLines(c, t) {
  const wave = 6 * Math.sin(t * 20);
  for (let i = 0; i < 3; i++) {
    const x = -80 - Math.abs(i - 1) * 10 + (i ? -wave : wave);
    const y = -12 - i * 12;
    c.strokeStyle = i === 1 ? '#8ffce7a8' : '#fcffff99';
    c.lineWidth = i === 1 ? 2.5 : 1.7;
    c.beginPath();
    c.moveTo(x - 13 - 14 * i, y);
    c.lineTo(x, y);
    c.stroke();
  }
}

// Reuse fixed vector outlines. No image loading or DOM is needed.
const outlines = new Map();
function shape(c, d, fill, edge, weight = 2) {
  if (!outlines.has(d)) outlines.set(d, new Path2D(d));
  const p = outlines.get(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (edge) { c.lineWidth = weight; c.strokeStyle = edge; c.stroke(p); }
}
function oval(c, x, y, rx, ry, color) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = color;
  c.fill();
}
function wash(c, top, bottom, ...colors) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function glow(c, x, y, radius, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0,7) + '00');
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function gleam(c, x, y, r, color) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  shape(c, 'M0 -1 Q.08 -.12 .76 0 Q.08 .12 0 1 Q-.08 .12 -.76 0 Q-.08 -.12 0 -1', color);
  c.restore();
}

function picture(c, width, height, ratio, paint) {
  const image = c.canvas.ownerDocument?.createElement('canvas') ?? new OffscreenCanvas(width, height);
  image.width = width;
  image.height = height;
  const brush = image.getContext('2d');
  brush.lineJoin = brush.lineCap = 'round';
  brush.scale(ratio, ratio);
  paint(brush);
  return image;
}

// A roof or a house takes dozens of shapes that never change. Paint each one
// once and move the picture. The camera pulls back a little as the run speeds
// up, so a picture is reused while its scale is close enough. The oldest ones
// are dropped to keep a long run at a steady amount of memory.
function stamp(c, store, key, x, y, w, h, paint) {
  const ratio = c.getTransform().a;
  let tile = store.get(key);
  if (!tile || tile.h < h || Math.abs(tile.ratio / ratio - 1) > .15) {
    const deep = h * 1.1;
    tile = { ratio, h: deep, image: picture(c, Math.ceil(w * ratio), Math.ceil(deep * ratio), ratio, brush => {
      brush.translate(-x, -y);
      paint(brush, deep);
    }) };
  }
  store.delete(key);
  store.set(key, tile);
  if (store.size > 72) store.delete(store.keys().next().value);
  c.drawImage(tile.image, x, y, tile.image.width / tile.ratio, tile.image.height / tile.ratio);
}

function cat(c, t, distance, grounded, vy, landing, flash, magnet) {
  const ink = '#52243c', orange = '#ff9334', cream = '#fff8d5', stripe = '#dc5228';
  const step = distance * .09;
  const bob = grounded ? Math.cos(step * 2) * 1.65 : 0;
  const wave = Math.sin(t * 14);
  if (magnet || flash) glow(c, 0, -32, 74, magnet ? '#60ffeda1' : '#fff5ba99');
  c.scale(1 + landing * .5, 1 - landing);
  if (!grounded) c.rotate(clamp(vy / 2280, -.2, .15));
  // The paws plant in alternating pairs. On a jump, the forelegs reach
  // for the ledge while the hind paws trail behind.
  function paw(front, far) {
    const dir = front ? 1 : -1;
    const phase = step + (far ? Math.PI : 0) + (front ? 0 : 2.55);
    const reach = front ? (far ? 25 : 39) : (far ? 11 : 22);
    const dx = grounded ? 13 * Math.cos(phase) + 4 * dir : dir * reach;
    const dy = grounded ? 11 * Math.max(0, Math.sin(phase)) : (front && !far ? 27 : 9);
    const px = front ? 10 : -15;
    const py = -6 - dy;
    c.beginPath();
    c.moveTo(px, -20 + bob);
    c.quadraticCurveTo(px + dx / 2 - dir * 5, -10 - dy, px + dx, py);
    c.lineWidth = 15;
    c.strokeStyle = ink;
    c.stroke();
    c.lineWidth = 10;
    c.strokeStyle = far ? '#c75427' : orange;
    c.stroke();
    oval(c, px + dx + 1, py, 5.8, 4.8, far ? '#ffc17a' : cream);
  }
  paw(false, true);
  paw(true, true);
  c.save();
  c.translate(0, bob);
  c.save();
  c.translate(-20, -24);
  c.rotate(grounded ? .23 * wave : -.37);
  const tail = 'M0 0 C-20 -3 -19 13 -34 9 S-50 -5 -49 -15';
  shape(c, tail, null, ink, 15);
  shape(c, tail, null, orange, 10.5);
  c.lineCap = 'butt';
  shape(c, 'M-22 7 L-28 9 M-35 9 L-41 6', null, stripe, 10.6);
  c.lineCap = 'round';
  shape(c, 'M-47 -4 Q-50 -9 -49 -15', null, cream, 10.3);
  c.restore();
  shape(c, 'M-28 -25 C-27 -39 -5 -39 7 -37 C24 -35 28 -14 11 -10 Q-1 -8 -18 -10 Q-30 -11 -28 -25', wash(c,-36,-9, '#ffcb58',orange,'#ef6d28'), ink, 2.8);
  shape(c, 'M-18 -16 Q-3 -14 9 -26 L16 -15 Q5 -6 -18 -12', cream);
  shape(c, 'M-21 -33 Q-17 -22 -12 -23 L-14 -35 M-10 -36 Q-6 -26 -3 -28 L-3 -36', stripe);
  c.restore();
  paw(false, false);
  paw(true, false);

  c.translate(0, bob);
  c.save();
  c.translate(4, -34);
  c.rotate(.08 * wave);
  shape(c, 'M0 2 Q-10 -18 -31 -12 Q-49 -7 -66 -21 L-59 -9 L-70 -7 Q-56 2 -33 -2 Q-14 -5 -9 6Z', '#00beb1', '#243248', 2.5);
  shape(c, 'M-6 -3 Q-17 -14 -33 -10 Q-48 -6 -57 -13', null, '#81fff2', 2.8);
  shape(c, 'M-48 -9 l-2 7 M-54 -11 l-2 8', null, cream, 2);
  c.restore();
  shape(c, 'M-2 -40 Q7 -23 30 -29 L26 -19 Q6 -13 -7 -31Z', '#069f9f', '#243248', 2.6);
  shape(c, 'M-1 -33 Q6 -23 23 -24', null, '#75ffec', 2.8);
  oval(c, 22, -17, 5.7, 5.7, ink);
  oval(c, 22, -17, 4, 4, '#ffe55a');
  oval(c, 23, -19, 1.5, 1.2, '#fff');
  c.translate(17, -45);
  c.rotate(grounded ? -.055 + .035 * Math.sin(step * 2) : -.09);
  const face = 'M-21 -4 Q-27 -28 -24 -29 Q-19 -31 -8 -20 Q0 -22 9 -20 Q19 -32 22 -30 Q26 -28 23 -5 C33 21 -21 28 -25 6 Q-25 0 -21 -4Z';
  shape(c, face, wash(c,-27,18,'#ffae42','#ffba49','#f37932'), ink, 2.9);
  shape(c, 'M-20 -11 L-22 -24 L-12 -16 M13 -17 L20 -25 L20 -11', '#fc887a', '#c95736', 1.3);
  shape(c, 'M-8 -19 Q-5 -9 -2 -11 L-3 -20 M-1 -20 Q3 -7 5 -12 L5 -20 M8 -20 Q10 -13 11 -14 L13 -20', stripe);
  shape(c, 'M-23 -1 L-15 2 L-23 4 M-21 7 L-13 6 L-18 10', stripe);
  shape(c, 'M-18 9 Q-2 4 5 0 Q10 -2 13 3 Q16 7 23 6 C20 19 -11 20 -18 9', cream);
  for (const ex of [-4, 17]) {
    if (t % 4.4 > 4.28) {
      oval(c, ex, 0, 4.9, 1.3, '#291f3c');
    } else {
      oval(c, ex, -1, 5.1, 6.4, '#2f203b');
      oval(c, ex + .6, 1.9, 3.1, 1.9, '#386579');
      oval(c, ex + 1.4, -3.1, 1.94, 2, '#fff');
      oval(c, ex - 1.5, .2, .94, .94, '#fff');
    }
    oval(c, ex === -4 ? -12 : 21, 5.6, 3.2, 1.8, '#f98665');
  }
  shape(c, 'M4 3 Q7 1 10 3 Q7 9 4 3', '#90314b');
  shape(c, 'M1 7 Q4 10 7 6 Q9 10 12 7', null, ink, 1.5);
  shape(c, 'M-15 6 L-29 5 M-14 9 L-27 12 M22 6 L31 5 M22 9 L30 11', null, cream, 1.4);
}

function lantern(c, x, y, t) {
  c.save();
  c.translate(x, y + 2.6 * Math.sin(t * 4.8 + x * .031));
  glow(c, 0, 0, 43, '#ff9d15ad');
  c.rotate(Math.sin(t * 3.7 + x) * .08);
  const brass = '#914128';
  shape(c, 'M-3 -12 Q-5 -20 0 -20 Q5 -20 3 -12 M0 11 L0 18', null, '#ffda65', 2.4);
  shape(c, 'M-10 -8 L0 -15 L10 -8 L9 9 L0 14 L-9 9Z', wash(c,-12,12,'#ffb210','#fffdd2','#ffad10'), brass, 2.7);
  shape(c, 'M-11 -8 L0 -15 L11 -8Z M-10 9 H10 L0 14Z', '#f99314', '#ffd150', 1.6);
  shape(c, 'M-7 -6 V7 M7 -6 V7', null, '#ffb735', 2.3);
  gleam(c, 0, 0, 9, '#fff');
  gleam(c, 11, -10, 4.5 + Math.sin(t * 5 + x) * 1.4, '#fffcd7');
  c.restore();
}

function pigeon(c, x, y, flight, t) {
  c.save();
  c.translate(x + flight * 193, y - 10 - flight * 197);
  c.scale(.92,.92);
  shape(c, 'M-5 3 L-6 10 M1 3 L2 10', null, '#ffac5f', 2.5);
  shape(c, 'M-17 -5 L-7 -3 Q1 -3 2 -9 Q3 -17 10 -16 Q19 -14 15 -5 Q13 12 -7 6Z', '#d1dbff','#33315f');
  oval(c, 10, -11, 1.5, 1.7, '#102046');
  shape(c, 'M15 -11 L22 -8 L15 -6', '#ffbc4c');
  c.rotate(flight ? Math.sin(t * 21) * 1.2 : 0);
  shape(c, 'M5 -2 Q1 -8 -17 -4 Q-11 8 2 2Z', '#8595dc','#475398',1.3);
  shape(c, 'M-11 -2 L-9 2 M-7 -2 L-5 3', null, '#474886', 1.5);
  c.restore();
}

// Keep scenery deterministic and independent from the course's randomness.
function noise(i) {
  const v = Math.sin(i * 127.1 + 31.7) * 43758.54;
  return v - Math.floor(v);
}

const skies = [
  ['#101238', '#292b78', '#5856b8', '#c678b9', '#ffc08c'],
  ['#061635', '#114473', '#2c8096', '#61d8be', '#ffdcab'],
  ['#240d46', '#422383', '#963dab', '#ed6789', '#ffd598'],
  ['#0d1937', '#184f9a', '#387ece', '#83bdfd', '#e2e9ff']
];

// Still stars and the moon. The twinkling ones are drawn on top.
function heavens(c, w, h, theme) {
  c.fillStyle = wash(c, 0, h * .71, ...skies[theme]);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 4200; i++) {
    if (i % 6) oval(c, noise(i) * w, noise(i + 313) * h * .53, 1.35, 1.35, i % 2 ? '#ffffff99' : '#c2ddff');
  }
  const mx = w * .714;
  const my = h * .213;
  const r = Math.min(w * .117, h * .113);
  glow(c, mx, my, r * 3.1, '#b2e5ff65');
  glow(c, mx + .52 * r, my, r * 1.5, '#fff9cc55');
  c.save();
  c.translate(mx, my);
  c.scale(r, r);
  shape(c, 'M-.55 -.84 A1 1 0 1 1 -.77 .64 A.76 .76 0 0 0 -.55 -.84', wash(c,-1,1,'#fffef7', '#fff3c1', '#ffcb81'));
  for (const [xx, yy, rr] of [[.4,.54,.14],[.19,.76,.075],[.47,-.5,.08],[.59,-.37,.045],[.82,.14,.065]]) {
    oval(c, xx, yy, rr, rr, '#eac19d77');
  }
  gleam(c, -.22, -.16, .16, '#fff9cf');
  c.restore();
}

function skyline(c, store, w, h, travel, t, level, reduced) {
  const theme = (level - 1) % skies.length;
  // The heavens are laid out on the screen, so the zoom never repaints them.
  let sky = store.sky;
  if (sky?.width !== c.canvas.width || sky.height !== c.canvas.height || store.theme !== theme) {
    sky = store.sky = picture(c, c.canvas.width, c.canvas.height, c.getTransform().a, brush => heavens(brush, w, h, theme));
    store.theme = theme;
  }
  c.drawImage(sky, 0, 0, w, h);
  if (!reduced && level > 1) {
    const phase = (t % 5) / 5;
    if (phase < .3) {
      c.save();
      c.translate(w * (.87 - phase * 2.7), h * (.04 + phase));
      c.globalAlpha = Math.sin(Math.PI * phase / .3);
      c.rotate(-.32);
      const trail = c.createLinearGradient(0, 0, 145, 0);
      trail.addColorStop(0, '#fff7d7');
      trail.addColorStop(1, '#fff7d700');
      shape(c, 'M0 -2L145 0L0 2Z', trail);
      gleam(c, 0, 0, 8, '#fffde3');
      c.restore();
    }
  }
  for (let i = 0; i < w * h / 4200; i += 6) {
    gleam(c, noise(i) * w, noise(i + 313) * h * .53, 2.6 + 4.3 * noise(i + 472) + Math.sin(t * 2 + i), '#ffefce');
  }
  // Slowly crossing streaks of cloud, with a cool upper rim.
  const unit = Math.min(h / 440, 1.43);
  c.save();
  c.scale(unit, unit);
  const width = w / unit;
  const height = h / unit;
  const offset = travel / unit;
  for (let i = -1; i < width / 250 + 1; i++) {
    const d = offset * .06;
    const n = i + Math.floor(d / 250);
    c.save();
    c.translate(i * 250 - d % 250, height * (.24 + .2 * noise(n + 41)));
    c.scale(.55 + .7 * noise(n), .52 + noise(n + 63));
    shape(c, 'M-18 0 Q-3 -8 23 -9 Q41 -28 67 -20 Q85 -43 126 -16 Q151 -18 161 -8 L216 -2 Q123 1 116 6 L40 7 L77 2Z', wash(c,-28,6,'#c0c6ff55','#c7b2fc16'));
    shape(c, 'M8 11 H79 L51 14Z M130 4 H200 L176 6Z', '#dcc7ff42');
    c.restore();
  }

  for (let layer = 0; layer < 3; layer++) {
    const span = [42, 75, 106][layer];
    const shift = offset * [.1,.22,.43][layer];
    // A nearer row of houses covers everything below this line.
    const ground = height * [.77, .88, 1][layer] + 4;
    for (let i = -1; i <= width / span + 1; i++) {
      const n = i + Math.floor(shift / span);
      const v = noise(n + 76 * layer);
      const y = height * (.51 + layer * .105 + v * .138);
      c.save();
      c.translate(i * span - shift % span, y);
      const plain = n % 4 && (n + layer * 3) % 7 !== 2;
      const cypress = layer === 2 && n % 3 !== 0;
      // Domes, towers and trees rise above the roof line. Leave out the empty sky over the rest.
      const above = !plain ? span * 1.85 : cypress ? 100 : 14;
      const aside = cypress ? 28 : 8;
      stamp(c, store, layer + '/' + n, -aside, -above, span + aside + 10, above + ground - y,
        (brush, deep) => house(brush, layer, n, v, span, deep));
      c.restore();
    }
  }
  c.restore();
}

function house(c, layer, n, v, span, depth) {
  const front = layer === 2;
  const body = ['#72579a', '#494187', '#272966'][layer];
  const edge = ['#675194', '#373775', '#1c2155'][layer];
  const lit = ['#f4b59c', '#f1b186', '#efa478'][layer];
  const dome = n % 4 === 0;
  const tower = !dome && (n + layer * 3) % 7 === 2;
  if (tower) {
    const top = -span * 1.12;
    c.fillStyle = body;
    c.fillRect(5, top, span * .4, -top);
    c.fillStyle = edge;
    c.fillRect(2, top + 8, span * .4 + 6, 6);
    c.fillRect(span * .28, top, span * .2, -top);
    c.save();
    c.translate(5 + span * .2, top);
    c.scale(span / 100, span / 100);
    shape(c, 'M0 -62 V-36', null, lit, 1.5);
    shape(c, 'M-25 0 L0 -47 L25 0Z', body);
    shape(c, 'M0 -47 L25 0 H3Z', edge);
    shape(c, 'M-26 0 L0 -47 L25 0 M-26 0 H26 M-24 10 H24', null, '#ffcd9a9e', 2);
    oval(c, 0, -54, 2.5, 2.5, lit);
    for (const wx of [-10, 0, 10]) {
      c.fillStyle = lit;
      c.fillRect(wx - 2, 24, 4, 14);
      oval(c, wx, 24, 2, 2.8, lit);
    }
    c.restore();
  }
  if (dome) {
    const rad = span * (.29 + .135 * v);
    c.save();
    c.translate(span / 2, -span * .24);
    c.scale(rad / 36, rad / 36);
    shape(c, 'M0 -66 V-38', null, '#ffdc9c', 1.8);
    oval(c, 0, -57, 3.7, 3.7, '#ffdc9c');
    shape(c, 'M-36 1 Q-37 -27 -14 -38 L0 -48 L14 -38 Q37 -27 36 1Z', layer ? wash(c,-46,0,'#7dcddd', '#397ba7','#343475') : body);
    if (layer) {
      shape(c, 'M0 -46 Q-25 -19 -19 0 M0 -46 Q25 -19 19 0 M0 -46 V0', null,'#acdddf66',2);
      shape(c, 'M0 -46 Q-33 -29 -34 -7', null,'#ffddac9c',3);
    }
    c.fillStyle = edge;
    c.fillRect(-40,-2,80,60);
    c.fillStyle = '#f4b792';
    c.fillRect(-41,-2,82,2);
    for(let a=-30; a<=30; a+=12) {
      c.fillRect(a-2,6,4,10);
      oval(c,a,6,2,2,'#f4b792');
    }
    c.restore();
  }
  // Irregular flat roofs, chimneys, shutter lights and cypress trees.
  if (front && n % 3 !== 0) {
    shape(c, 'M0 12 Q-25 -16 -11 -64 L-4 -97 Q15 -44 8 -10Z', '#192457');
    shape(c, 'M-6 -80 Q8 -33 1 -7 L-3 -22 L-7 -13', '#243e6e');
  }
  c.fillStyle = body;
  c.fillRect(0, 0, span + 1, depth);
  c.fillRect(span * .74, -11, span * .13, 12);
  c.fillStyle = edge;
  c.fillRect(span * .64, 0, span * .36 + 1, depth);
  c.fillRect(-2, 0, span + 4, 5);
  c.fillStyle = '#efb89685';
  c.fillRect(0, -1, span, 2);
  for (let j = 0; j < 3; j++) {
    for (let k = 0; k < 4; k++) {
      c.fillStyle = noise(n + 13 * j + 53 * k) > .53 ? lit : edge;
      c.fillRect(span * (.12 + .232 * k), 13 + j * span * .33, span * .062, span * .107);
    }
  }
}

function facade(c, roof, h) {
  const w = roof.end - roof.x;
  const palette = roof.n % 3;
  c.save();
  c.fillStyle = wash(c, 26, h, ['#753b59','#6e3a66','#393471'][palette], '#30204f','#171731');
  c.fillRect(5, 24, w - 10, h);
  c.fillStyle = '#401f47';
  c.fillRect(1, 29, w - 2, 16);
  c.fillStyle = '#dc6757';
  c.fillRect(3, 37, w - 6, 4);
  c.fillStyle = '#a55559';
  for (let i = 0; i < (h - 52) / 23; i++) {
    c.fillRect(5, 48 + 23 * i, i % 2 ? 10 : 18, 20);
    c.fillRect(w - (i % 2 ? 18 : 27), 48 + 23 * i, i % 2 ? 13 : 22, 20);
  }
  const cols = Math.max(1, Math.floor(w / 106));
  for (let i = 0; i < cols; i++) {
    const x = (i + .5) * w / cols;
    c.save();
    c.translate(x, 65);
    const lit = (i + roof.n) % 3 !== 1;
    if (lit) glow(c, 0, 31, 64, '#ff6d3c86');
    shape(c, 'M-21 62 V15 Q-20 -10 0 -12 Q20 -10 21 15 V62Z', '#211b44','#b46867', 3);
    shape(c, 'M-15 56 V15 Q-15 -5 0 -6 Q15 -5 15 15 V56Z', lit ? wash(c,0,58,'#ffae46','#ffde87','#ff7d56') : '#55528e');
    shape(c, 'M0 -6 V55 M-16 14 H16 M-16 36 H16', null, '#623452', 3);
    shape(c, 'M-25 60 H25 V65 H-25Z', '#ac565d','#321e45', 2);
    if (h > 140 && (i + roof.n) % 2 === 0) {
      shape(c, 'M-33 62 V41 H33 V62 M-32 46 H32 M-25 42 V62 M-15 42 V62 M-5 42 V62 M5 42 V62 M15 42 V62 M25 42 V62', null, '#191532', 2.7);
      shape(c, 'M-35 62 H35', null, '#191532', 6);
    }
    c.restore();
  }
  // Two overlapping rows of hand-curved terracotta tiles. The cream lip
  // is the exact collision surface, even when two roofs are close.
  const tiles = Math.round(w / 25);
  const tile = w / tiles;
  const lower = wash(c, 16, 38, '#f2844a','#b24644','#6e2947');
  const upper = wash(c, 0, 24, '#ffbd69','#e96746','#a8373c');
  for (let j = 1; j >= 0; j--) {
    c.save();
    c.translate(0, j * 14);
    c.scale(tile / 25, 1);
    for (let i = 0; i < tiles; i++) {
      shape(c, 'M2 0 H23 L26 15 Q25 27 0 19 Q-3 16 2 0Z', j ? lower : upper,'#682643', 1.7);
      shape(c, 'M5 3 H15 L11 16 Q6 17 3 14Z', j ? '#ef7249' : '#ff9a5c');
      shape(c, 'M4 17 Q12 22 21 17', null, j ? '#e46347' : '#ffbd74', 2.2);
      c.translate(25, 0);
    }
    c.restore();
  }
  c.fillStyle = '#ffc472';
  c.fillRect(0, 0, w, 5);
  c.fillStyle = '#fff1b5';
  c.fillRect(0, -1, w, 3);
  for (const x of [6, w - 25]) {
    c.fillStyle = '#ffebaf';
    c.fillRect(x, 4, 18, 3);
  }
  // Bougainvillea cascading down an occasional corner.
  const side = roof.n % 2 ? 1 : -1;
  c.translate(side === 1 ? 17 : w - 17, 39);
  c.scale(side, 1);
  for (let i = 0; i < 13; i++) {
    const xx = 14 * Math.sin(i * 2.4) + (i < 5 ? i * 5 : -3);
    const yy = i * i * .56;
    oval(c, xx, yy, 11 - i * .42, 9 - i * .34, i % 3 === 1 ? '#20858a' : '#095674');
    if (i % 3 !== 0) {
      oval(c, xx - 2, yy + 5, 5, 5, '#e73273');
      oval(c, xx + 2, yy + 1, 4.5, 4.5, '#ff6992');
      oval(c, xx + 2, yy + 3, 1.7, 1.7, '#ffdea3');
    }
  }
  c.restore();
}
