// One distance unit is a second of flight at beginner cruise.
// Positions across the runway are fractions of its half-width.
const LANE = .63;
const TAU = Math.PI * 2;
const sides = [-1, 1];
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const wave = x => Math.sin(x) * .5 + .5;
const fract = x => x - Math.floor(x);
const noise = n => fract(Math.sin(n * 19.923 + 1.73) * 8392.7);

// Limit row density independently of visual speed. At full power the pilot
// still has 300+ ms between rows and only needs to move one lane per row.
const pace = {
  easy:   { start: 1,    top: 1.52, boost: 1.42, chain: 1.42, gap: 1.05, turn: .19, refill: .31, first: .85 },
  normal: { start: 1.7,  top: 2.5,  boost: 1.5,  chain: 1.68, gap: 1.68, turn: .15, refill: .25, first: 1.25 },
  hard:   { start: 2.5,  top: 3.5,  boost: 1.62, chain: 1.8,  gap: 1.92, turn: .12, refill: .18, first: 1.5 }
};

export function createGame({ random = Math.random, sound = () => {}, reduced = false, difficulty = "normal" } = {}) {
  const easy = difficulty === "easy", hard = difficulty === "hard";
  const mode = hard ? pace.hard : easy ? pace.easy : pace.normal;
  let distance = 0, speed = mode.start, time = 0, level = 1, lives = 3;
  let x = 0, bank = 0, fuel = 1, turbo = false, cooling = false, braking = false;
  let held = 0, repeat = 0, targetLane = 0;
  let points = 0, streak = 0, shield = 0, glow = 0;
  let lesson = "", laneWidth = .23;
  const gates = [], sparks = [];
  const scenery = new Map();
  const opening = hard ? [0, 1, 0, -1, 0, 0, 1, 0, -1, -1] : [0, 1, 1, 0, -1, -1, 0, 1, 0, -1];
  let next = mode.first, index = 0, lane = 0;
  const overdrive = () => turbo && !easy && streak >= 6;

  function layTrack() {
    while (gates.length < 4 || next < distance + 8) {
      const phase = index % 8;
      if (index < opening.length) {
        lane = opening[index];
      } else if (hard) {
        // Slaloms, switchbacks and short straights. Every fourth ring
        // brings the route back to the middle so no two-lane jumps occur.
        if (phase % 4 === 0) lane = 0;
        else if (phase % 4 === 1 || random() > .18) lane = lane ? 0 : (random() < .5 ? -1 : 1);
      } else if (phase === 0 || phase === 3 || phase === 6) {
        lane = 0;
      } else if (phase === 4 || random() > .24) {
        lane = lane === 0 ? (random() < .5 ? -1 : 1) : 0;
      }
      const blocks = [];
      if (hard) {
        // Gold is always safe. Change the required lane on the second row.
        // Two red barriers close both decoy lanes on most rows.
        if (index) {
          const [a, b] = [-1, 0, 1].filter(n => n !== lane);
          if (phase % 4 !== 2 || random() > .5) blocks.push(a * LANE, b * LANE);
          else blocks.push((random() < .5 ? a : b) * LANE);
        }
      } else if ((easy ? next > 15 : index >= 4) && (index % 2 === 0 || (level >= 3 && random() < .42))) {
        // Schedule a barrier in each lane at least once every eight rows,
        // even with a constant random source.
        const choices = [-1, 0, 1].filter(n => n !== lane);
        const blocked = phase === 0 ? -1 : phase === 4 ? 0 : phase === 6 ? 1 : choices[random() < .5 ? 0 : 1];
        blocks.push(blocked * LANE);
        if (level >= 2 && random() < Math.min(.55, level * .09)) {
          blocks.push(choices.find(n => n !== blocked) * LANE);
        }
      }
      gates.push({ z: next, x: lane * LANE, blocks });
      next += mode.gap + (index < opening.length ? .19 : random() * .28);
      index++;
    }
  }
  layTrack();

  function burst(hit) {
    if (reduced) return;
    const count = hit ? 24 : 12;
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count, v = .35 + noise(i) * .67;
      sparks.push({ x, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, hit });
    }
  }

  function passRow(gate, crossingX) {
    if (Math.abs(crossingX - gate.x) <= LANE / 2) {
      streak++;
      points += 10 + 2 * Math.min(10, streak - 1) + (overdrive() ? 10 : turbo ? 5 : 0);
      fuel = Math.min(1, fuel + mode.refill);
      glow = .3;
      sound("coin");
      burst(false);
    } else {
      streak = 0;
      if (!shield && gate.blocks.some(b => Math.abs(crossingX - b) <= LANE / 2)) {
        lives--;
        lesson = advise(gate, crossingX);
        shield = 1.65;
        glow = 0;
        speed *= .5;
        sound("crash");
        burst(true);
      }
    }
  }

  // What would have helped at this very barrier. Empty when the general advice
  // that Roni reads at the end of a round is the right one.
  function advise(gate, crossingX) {
    const goal = targetLane * LANE;
    if (Math.abs(goal - crossingX) > LANE * .2 && !gate.blocks.some(b => Math.abs(b - goal) < LANE / 2))
      return "פנית לצד הנכון, רק קצת מאוחר. עברי נתיב מוקדם יותר.";
    if (turbo) return "הטורבו פעל כשפגעת במחסום. שמרי אותו לדרך פנויה.";
    return gate.blocks.length > 1 && !braking ? "" : "הלוח שלמעלה מראה איפה הטבעת הבאה. בנתיב הזה הדרך תמיד פנויה.";
  }

  function step(dt, input) {
    time += dt;
    shield = Math.max(0, shield - dt);
    glow = Math.max(0, glow - dt);
    if (fuel >= .42) cooling = false;
    braking = !!input.down;
    const accelerating = !!input.up && !braking && !cooling;
    if (accelerating && !turbo) sound("boost");
    turbo = accelerating;
    fuel = clamp(fuel + dt * (turbo ? -.34 : .13), 0, 1);
    if (fuel === 0) cooling = true;
    const cruise = mode.start + (mode.top - mode.start) * Math.min(1, (level - 1) / 7);
    const target = cruise * (braking ? .54 : overdrive() ? mode.chain : turbo ? mode.boost : 1);
    speed += (target - speed) * dt * (braking ? 12 : 7);
    const previousX = x, previousDistance = distance;
    distance += dt * speed;

    // A tap always covers exactly one lane, including when it lasts a single
    // frame. Hold to cross the whole runway, or reverse mid-turn to cancel.
    const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    repeat -= dt;
    if (direction && (direction !== held || repeat <= 0)) {
      targetLane = clamp(targetLane + direction, -1, 1);
      repeat = .32;
    }
    held = direction;
    const travel = LANE * dt / mode.turn;
    x += clamp(targetLane * LANE - x, -travel, travel);
    bank += ((x - previousX) / travel * .24 - bank) * dt * 18;
    for (let i = sparks.length - 1; i >= 0; i--) {
      if ((sparks[i].age += dt) > .57) sparks.splice(i, 1);
    }
    if (distance >= level * 20) {
      level++;
      sound("level");
    }
    if (gates[0].z <= distance) {
      const gate = gates.shift();
      // Resolve the actual intersection, including when a turn and a gate
      // occur within a single rendered frame.
      const fraction = (gate.z - previousDistance) / (distance - previousDistance);
      const allowance = travel * fraction;
      passRow(gate, previousX + clamp(targetLane * LANE - previousX, -allowance, allowance));
      layTrack();
    }
  }

  function update(dt, input = {}) {
    // Bound travel per step to 0.105 units even at maximum boost.
    if (!Number.isFinite(dt) || dt <= 0) return;
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps && lives; i++) step(dt / steps, input);
  }

  function demoInput() {
    const turn = gates[0].x - x;
    return { left: turn < -.01, right: turn > .01, up: time >= 1.4 && time < 3.8 };
  }

  // Turn a finger on the stage into the arrows that bring the ship under it.
  function follow(px) {
    const lane = clamp(Math.round((px - .5) / laneWidth), -1, 1);
    return { left: lane < targetLane, right: lane > targetLane };
  }

  function draw(c, w, h) {
    c.save();
    const unit = Math.min(w * .57, h * .89);
    laneWidth = unit * LANE * .64 / w;
    const clock = reduced ? 0 : time;
    const bend = reduced ? 0 : .47;
    const scroll = reduced ? 0 : distance;
    const heading = Math.sin(distance * .42);
    const charge = overdrive();
    const power = reduced ? 0 : clamp(speed / mode.start - 1, 0, 1);
    // Project the winding centre line relative to the tangent at the craft.
    function project(z) {
      const k = 1 / (1 + (.76 + power * .12) * z);
      const curve = (Math.cos(.42 * distance) - Math.cos(.42 * (distance + z))) / .42 - heading * z;
      const rise = reduced ? 0 : .042 * (Math.sin(.6 * (distance + z)) - Math.sin(.6 * distance));
      return {
        x: w / 2 + unit * k * (bend * curve - x * .36),
        y: h * (.27 + k * (.585 + rise)),
        r: unit * k
      };
    }
    if (!reduced && shield > 1.4) {
      c.translate(Math.sin(time * 72) * unit * .06 * (shield - 1.4), 0);
    }
    sky(c, scenery, w, h, scroll * .48, clock);
    track(c, w, h, distance, project, charge);
    const first = gates[0];
    // Mark an imminent collision on the pilot's own lane. Turning out of
    // danger (or recovering behind a shield) clears the warning immediately.
    const hazard = first.blocks.find(block => Math.abs(x - block) < LANE / 2);
    if (hazard !== undefined && !shield && first.z - distance < .55 * speed) {
      const close = project(0), far = project(first.z - distance);
      poly(c,"#ff265e55", close.x+(hazard-.28)*close.r,close.y, close.x+(hazard+.28)*close.r,close.y,
        far.x+(hazard+.28)*far.r,far.y, far.x+(hazard-.28)*far.r,far.y);
    }
    // Follow the glints through the bends to the next safe opening.
    for (let i = 0; i < 3; i++) {
      const a = gates[i], b = gates[i+1];
      for (let j = 1; j < 6; j++) {
        const u = j / 6;
        const q = project(a.z + (b.z - a.z) * u - distance);
        const x = q.x + (a.x + (b.x-a.x) * u*u * (3-2*u)) * q.r;
        oval(c,"#ffb4379e",x,q.y,q.r*.033,q.r*.015);
        oval(c,"#fff5a2",x,q.y,q.r*.019,q.r*.010);
      }
    }
    for (let i = gates.length - 1; i >= 0; i--) {
      const gate = gates[i], z = gate.z - distance;
      if (z >= 7.5) continue;
      const p = project(z);
      c.globalAlpha = clamp((7.5 - z) * .4, 0, 1);
      for (const b of gate.blocks) barrier(c, p.x + b * p.r, p.y, p.r, clock);
      ring(c, p.x + gate.x * p.r, p.y, p.r, clock);
    }
    c.globalAlpha = 1;
    if ((turbo || speed >= 2) && !reduced) wind(c, w, h, scroll, speed, charge);
    const p = project(0);
    const px = p.x + x * unit, py = p.y - .10 * unit;
    const tilt = reduced ? 0 : bank + .045 * Math.cos(distance * .42);
    ship(c, px, py, unit, clock, tilt, turbo, braking, shield, glow, charge);
    for (const s of sparks) {
      const a = s.age, v = (.57 - a) / .57;
      star(c, p.x + unit * (s.x + a * s.vx), py + unit * (a * s.vy + a * a),
        unit * .024 * v, s.hit ? "#ff725e" : "#fff59d");
    }
    scanner(c, w, h, first, x, shield, charge);
    c.restore();
  }

  return {
    update, draw, demoInput, follow,
    get lesson() { return lesson; },
    get speedLabel() { return "×" + speed.toFixed(1); },
    get damageReason() { return lives < 3 ? "פגעת במחסום אדום." : ""; },
    get score() { return points + Math.floor(distance * 2); },
    get streak() { return streak; },
    get level() { return level; },
    get lives() { return lives; },
    get over() { return lives === 0; },
    get meter() { return fuel; },
    get note() {
      if (shield) return "מגן זמני";
      if (braking) return "בלימה";
      if (cooling) return "טוענת טורבו";
      if (overdrive()) return "טורבו מוגבר";
      if (turbo) return "טורבו";
      if (!easy && streak >= 6) return "טורבו מוגבר מוכן";
      if (glow) return "טבעת זהב";
      return "טורבו";
    }
  };
}

function gradient(c, x, y, endX, endY, ...colors) {
  const g = c.createLinearGradient(x, y, endX, endY);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function oval(c, color, x, y, rx, ry = rx) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}

function poly(c, color, ...xy) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}

function star(c, x, y, r, color = "#fff") {
  const a = r * .22;
  poly(c, color, x,y-r, x+a,y-a, x+.8*r,y, x+a,y+a, x,y+r, x-a,y+a, x-.8*r,y, x-a,y-a);
}

function aura(c, x, y, radius, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  oval(c, g, x, y, radius);
}

// Cache the detailed sky and scenery independently of the animation clock.
function sprite(c, cache, key, w, h, paint) {
  if (!cache.has(key)) {
    const tile = c.canvas.ownerDocument?.createElement("canvas") ?? new OffscreenCanvas(w, h);
    tile.width = w;
    tile.height = h;
    paint(tile.getContext("2d"));
    cache.set(key, tile);
  }
  return cache.get(key);
}

function firmament(c, w, h) {
  c.fillStyle = gradient(c, 0, 0, 0, h * .65,
    "#433699", "#9864ca", "#fe8899", "#ffb669", "#ffe18c", "#fff5c7", "#e197bf");
  c.fillRect(0, 0, w, h);
  const sx = w * .57, sy = h * .21, r = Math.min(h * .123,w*.155);
  aura(c, sx, sy, Math.min(.61*h, .45*w), "#ffde6e");
  for (let i = 1; i < 70; i++) {
    star(c, noise(i) * w, noise(i + 66) * h * .18, (.002 + .004 * noise(i + 10)) * h, "#fffbd8b3");
  }
  for (const scale of [1.56, 1.26, 1.09]) oval(c, "#ffedaa29", sx, sy, scale * r);
  oval(c, gradient(c, sx, sy-r, sx, sy+r, "#fffff9", "#fffabb", "#ffdd72"), sx, sy, r);
  for (let i = 0; i < 17; i++) {
    const x = noise(i+15)*w, y = (.13 + noise(i+7)*.19)*h;
    oval(c, "#ffe8bc65", x, y, (.03 + noise(i)*.15)*h, .003*h);
    oval(c, "#fff6d268", x+h*.04, y+h*.01, .065*h, .001*h);
  }
  for (let i = 0; i < 6; i++) {
    const x = w * (.36 + i*.021), y = h * (.177 - Math.sin(i*.8)*.034), r = h*(.011+.007*noise(i));
    poly(c,"#835278", x-r,y-r*.43, x-r*.31,y-r*.34, x,y, x+r*.28,y-r*.3, x+r,y-r*.47,
      x+r*.38,y-r*.14, x,y+r*.23, x-r*.45,y-r*.2);
  }
  for (let i = 0; i < 3; i++) {
    const y = (.36 + i * .068) * h;
    for (let j = -1; j < w / h * 12 + 2; j++) {
      const x = j * h / 12, k = noise(i * 420 + j) * .105;
      const color = ["#e48b91", "#cd779c", "#af6cab"][i];
      poly(c, color, x - h*.15,y, x - h*.035,y - h*k, x,y - h*(k+.02), x+h*.115,y, x,y + h*.17);
      poly(c, "#ffcf907a", x,y - h*(k+.02), x + h*.047,y, x+h*.115,y);
    }
  }
}

function clouds(c, band) {
  const tones = [
    ["#fffbd5","#ffdc91","#ffa890","#f588a0"],
    ["#fff0be","#ffb094","#dc7bb2","#b36dc8"],
    ["#ffcf9b","#ef8db1","#ac66bc","#6853ae"],
    ["#ffb6a0","#c56eb9","#6948a1","#433588"]
  ][band];
  c.fillStyle = tones[3];
  c.fillRect(0, 220, 1024, 300);
  for (let i = 0; i < 22; i++) {
    const x = (i * 117) % 1024, y = 160 + noise(i+band*5) * 80;
    const r = 48 + noise(20+i) * 73;
    const fill = gradient(c, x, y-r, x, y+r, ...tones);
    for (let j = -1; j <= 1; j++) {
      const cx = x + j * 1024;
      if (cx < -200 || cx > 1224) continue;
      oval(c, tones[0], cx, y, r * 1.2, r);
      oval(c, fill, cx, y + 6, r * 1.21, r);
      oval(c, fill, cx + r, y + r*.28, r*.74, r*.64);
      oval(c, gradient(c,0,y + r*.4,0,y+r,tones[2],tones[3]), cx - r, y + r*.97, r * 1.34, r*.52);
      oval(c, "#fffddc52", cx + r*.47, y - r*.72, r * .26, r*.045);
    }
  }
}

function island(c, feature) {
  c.translate(256, 256);
  // Water pours from fractured basalt suspended below a grassy crown.
  for (let i = -4; i <= 4; i++) {
    const x = i * 45, depth = 196 - Math.abs(i)*32 + noise(i)*41;
    const fill = gradient(c, x, 0, x, depth, "#512d65", "#8a508e", "#ed8c91");
    poly(c, fill, x-36,0, x+36,0, x+23,depth*.62, x-5,depth, x-36,depth*.51);
    poly(c, "#ffc6886e", x+36,0, x+23,depth*.62, x-5,depth, x+3,depth*.52);
    poly(c, "#34246477", x-36,0, x+3,depth*.52, x-5,depth, x-36,depth*.51);
  }
  oval(c, "#78415b", 0,0,219,40);
  oval(c, "#ffe697", 0,-6,220,36);
  oval(c, "#9bce84", 0,-9,215,32);
  oval(c, "#459080", -20,-4,182,26);
  for (let i = 0; i < 18; i++) {
    const x = noise(i)*388 - 194, y = -12 + noise(i+6)*19;
    const h = (116 - .24*Math.abs(x)) * (.4+noise(i+15)*.7);
    poly(c, "#224c68",x-h*.3,y, x,y-h, x+h*.3,y);
    poly(c, "#32998a",x-h*.25,y-h*.25, x,y-h, x+h*.25,y-h*.32);
    poly(c, "#ffcf65",x,y-h, x+h*.19,y-h*.47, x+.03*h,y-h*.58);
  }
  if (feature === "tower") {
    poly(c, "#673665", -54,8, -33,-148, 33,-148, 54,8);
    poly(c, "#ffe8b3", -15,8, -12,-148, 29,-148, 48,8);
    for (const y of [-47,-113]) {
      poly(c, "#ec5351", -46,y, 43,y, 40,y+26, -48,y+26);
      oval(c, "#532f63", 8,y-18,7,11);
    }
    c.fillStyle = "#4b2c5a";
    c.fillRect(-48,-153,96,14);
    c.fillRect(-35,-196,70,45);
    c.fillStyle = "#fff3a3";
    c.fillRect(-18,-188,49,31);
    poly(c, "#ac3852", -50,-194, 0,-241, 50,-194);
    poly(c, "#ff7757", -12,-194, 0,-241, 50,-194);
    aura(c, 12,-174,75,"#ffed79");
    star(c, 12,-174,29);
  } else if (feature === "mill") {
    poly(c, "#763d62",-60,10, -39,-108, 26,-108, 47,10);
    poly(c, "#ffde9b",-52,10, -39,-108, 9,-108, 19,10);
    poly(c, "#53336a",-27,10, -27,-19, -8,-19, -8,10);
    oval(c, "#53336a",-17.5,-19,9.5);
    poly(c,"#a23c62",-64,-102, -7,-161, 51,-102);
    poly(c,"#fe734e",-64,-102, -7,-161, 9,-102);
  }
  oval(c, "#69effc", 94,21,26,6);
  const river = gradient(c, 0,20,0,256,"#87ffff","#89deff","#b9fdff00");
  poly(c, river, 69,21, 120,21, 124,256, 63,256);
  poly(c, "#ffffff9e", 72,21, 82,21, 72,206);
  poly(c, "#ffffff9e", 103,21, 111,21, 107,122);
}

function blades(c, x, y, r, clock) {
  c.save();
  c.translate(x - r*7/256, y - r*92/256);
  c.scale(r/256,r/256);
  c.rotate(.44 + clock*.52);
  for (let i = 0; i < 4; i++) {
    c.rotate(TAU/4);
    poly(c,"#71345a",-4,0, -4,-126, 34,-119, 15,-39, 4,-32, 4,0);
    poly(c,"#fffbd5",3,-121, 31,-115, 13,-43, 3,-40);
    poly(c,"#d88c71",3,-100, 26,-95, 25,-91, 3,-96);
  }
  oval(c,"#643360",0,0,14);
  oval(c,"#ffbf54",0,0,9);
  c.restore();
}

function sky(c, cache, w, h, scroll, clock) {
  const ratio = Math.min(2, c.canvas.width / w);
  const bw = Math.ceil(w * ratio), bh = Math.ceil(h * ratio);
  const backdrop = cache.get("sky");
  if (backdrop && (backdrop.width !== bw || backdrop.height !== bh)) cache.delete("sky");
  c.drawImage(sprite(c, cache, "sky", bw, bh, s => firmament(s, bw, bh)), -w*.02, 0, w*1.04, h);
  const drift = .04 * Math.sin(scroll * .8) * h;
  const paintIsland = (x, y, size, feature = "grove") => {
    const r = size*h;
    const tile = sprite(c, cache, feature, 512, 512, s => island(s, feature));
    const cx = x*w + drift * size*4, cy = y*h + h*.012*Math.sin(clock+x*8);
    c.drawImage(tile, cx-r, cy-r, r*2, r*2);
    if (feature === "mill") blades(c,cx,cy,r,clock);
  };
  paintIsland(.205, .235, Math.min(.17, w/h*.145), "tower");
  paintIsland(.82, .26, Math.min(.16, w/h*.135), "mill");
  for (let i = 0; i < 4; i++) {
    const tile = sprite(c, cache, i, 1024, 512, s => clouds(s, i));
    const size = h * (.78 + .12*i);
    const offset = fract(.62*i + scroll * .012*(i+1)) * size;
    const top = h * (.295 + .157*i);
    for (let x = offset-size-w*.02; x < w*1.02; x += size) {
      c.drawImage(tile, x, top, size+.6, size*.5);
    }
    if (i === 0) {
      paintIsland(.04, .435, Math.min(.235,w/h*.19));
      paintIsland(.98, .446, Math.min(.27,w/h*.21));
    }
  }
}

function track(c, w, h, distance, project, charge) {
  // Build continuous strips to avoid hairline cracks between projected tiles.
  const step = .21;
  const first = Math.floor(distance / step) - 2;
  const samples = Array.from({ length: 62 }, (_, i) => project((first + i) * step - distance));
  function strip(color, left, right) {
    c.fillStyle = color;
    c.beginPath();
    for (const p of samples) c.lineTo(p.x + left*p.r, p.y);
    for (let i = samples.length - 1; i >= 0; i--) {
      const p = samples[i];
      c.lineTo(p.x + right*p.r, p.y);
    }
    c.closePath();
    c.fill();
  }
  function panel(p, q, a, b, color) {
    poly(c, color, p.x + a*p.r,p.y, p.x + b*p.r,p.y, q.x + b*q.r,q.y, q.x + a*q.r,q.y);
  }
  strip(gradient(c,0,h*.32,0,h,"#ffbe9e","#693e85","#383379","#253571","#1f205c"),-1.13,1.13);
  strip(gradient(c,0,h*.31,0,h,"#ffc398","#9c6eae","#5956a2","#474b94","#303c7a"),-1,1);
  strip("#ffe1b51c",-.32,.32);
  for (const side of sides) {
    const band = (color,a,b) => strip(color,side*a,side*b);
    band("#2214574f",.895,.99);
    band("#1d224ab0",.766,.784);
    band("#ffffff33",.752,.763);
    band("#ffffff29",.304,.329);
    band("#88c4ff3b",.94,1.05);
    band(charge ? "#ffb93e" : "#58ddff",.985,1.01);
    band("#dcfcff",1.006,1.016);
    band("#0d2261",1.02,1.125);
    band("#b6f9ff",1.095,1.114);
  }
  // Farther tiles are thinner than a pixel and lie under the haze.
  for (let i = 40; i >= 0; i--) {
    const p = samples[i], q = samples[i+1], n = first + i;
    if (n % 2 === 0) {
      panel(p,q,-.975,.975,"#93bdff0f");
      const seam = { ...p, y: p.y - p.r*.006 };
      panel(p,seam,-1,1,"#1c1d563f");
    }
    for (const side of sides) {
      if (n % 3 === 0) panel(p,q,side*.305,side*.33,"#cafcffab");
      if (n % 2 === 0) {
        panel(p,q,side*1.022,side*1.092, n % 4 === 0 ? "#ff8458" : "#59bdef");
        panel(p,q,side*1.022,side*1.05,"#fff3ca82");
      }
      // A flowing chevron on the shoulder.
      if (n % 3 === 0) {
        const r = p.r*side, s = q.r*side;
        poly(c, charge ? "#ffe564" : "#89e8ffcc", p.x+r*.802,p.y, q.x+s*.858,q.y, p.x+r*.91,p.y,
          p.x+r*.875,p.y, q.x+s*.858,(q.y+p.y)*.5, p.x+r*.843,p.y);
      }
    }
  }
  for (let i = samples.length - 2; i >= 0; i--) {
    if ((first+i) % 5 !== 2 || i > 32) continue;
    const p = samples[i];
    for (const side of sides) {
      c.save();
      c.translate(p.x + side*1.107*p.r,p.y);
      c.scale(p.r*side,p.r);
      poly(c, "#182449",-.052,0, .008,-.235, .083,-.277, .044,.012);
      poly(c, "#24aad9",-.034,-.03, .023,-.24, .055,-.246, .023,-.057);
      poly(c, "#ccfaff",-.035,-.031, .008,-.213, .022,-.206, -.015,-.042);
      poly(c, "#ff9849",-.001,-.192, .011,-.239, .08,-.278, .074,-.234);
      aura(c, .037,-.228,.096,"#ffbc42");
      star(c, .037,-.234,.046,"#fffbe3");
      c.restore();
    }
  }
  const haze = gradient(c,0,h*.243,0,h*.393,"#ffbb7500","#ffd194da","#ffde9700");
  c.fillStyle = haze;
  c.fillRect(-w*.02, h*.243, w*1.04, h*.15);
}

function ring(c, x, y, r, clock) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  oval(c, "#2b17456e", 0, .006, .29, .046);
  oval(c, "#ffb61770", 0, -.006, .24, .039);
  oval(c, "#ffeda8", 0, -.009, .14, .018);
  c.translate(0, -.273);
  const arc = (stroke, radius, width, a = 0, b = TAU) => {
    c.beginPath();
    c.arc(0, 0, radius, a, b);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  };
  arc("#ffc23c40", .232, .115);
  arc("#b95210", .232, .067);
  arc(gradient(c,0,-.25,0,.25,"#fffac2","#ffb80b","#fff777","#ff8906"), .235, .052);
  arc("#fffa7f", .254, .008);
  arc("#fb9215", .22, .009, 3, 5.8);
  arc("#fffbd8", .213, .008, .53, 2.95);
  for (let i = 0; i < 4; i++) {
    const a = .9 * clock + i * Math.PI / 2;
    arc("#ffffffbe", .239, .015, a, a+.32);
  }
  star(c, -.161, -.173, .064 + .03 * wave(clock * 6));
  star(c, .211, .117, .049, "#fffde1");
  c.restore();
}

function barrier(c, x, y, r, clock) {
  c.save();
  c.translate(x, y);
  c.scale(r,r);
  oval(c,"#1d16367a",0,.008,.312,.055);
  poly(c,"#680832",-.284,-.035, -.26,-.266, -.226,-.304, .226,-.304, .26,-.266, .284,-.035, .241,0, -.241,0);
  const red = gradient(c,0,-.298,0,0,"#ff8e74","#ff3054","#d80b39");
  poly(c,red,-.257,-.049, -.235,-.261, -.213,-.285, .213,-.285, .235,-.261, .257,-.049);
  for (const side of sides) {
    c.save();
    c.scale(side,1);
    poly(c,"#fff0c5",.126,-.269, .189,-.269, .232,-.190, .237,-.11);
    poly(c,"#fff0c5",.123,-.174, .202,-.06, .145,-.06, .104,-.121);
    oval(c,"#900b33",.189,-.309,.041);
    oval(c,"#ffd76d",.189,-.311,.028);
    aura(c,.189,-.311,.075+.055*wave(clock*6),"#fff596");
    c.restore();
  }
  poly(c,"#942143",-.147,-.17, 0,-.337, .147,-.17, 0,-.007);
  for (const side of sides) {
    poly(c,"#fff",-.089,-.17-side*.055, -.055,-.17-side*.089, .089,-.17+side*.055, .055,-.17+side*.089);
  }
  c.restore();
}

// A cockpit indicator shows the very next row even when the camera is
// banking. Its miniature ship shows the position between lane changes.
function scanner(c, w, h, gate, x, shield, charge) {
  c.save();
  const size = Math.min(w / 9, h * .18, 58);
  c.translate(w / 2, 6 + size * .4);
  c.scale(size, size);
  poly(c, charge ? "#ffd66d" : "#b0f3ff", -1.6,-.4, 1.6,-.4, 1.31,.56, -1.31,.56);
  poly(c, "#101b43", -1.55,-.36, 1.55,-.36, 1.28,.52, -1.28,.52);
  for (const offset of [-LANE, 0, LANE]) {
    const col = offset / LANE * .88;
    if (offset === gate.x) {
      aura(c, col, 0, .44, "#ffac3aa6");
      oval(c, "#ffbf32", col, 0, .254);
      oval(c, "#fff7bc", col, 0, .211);
      oval(c, "#5d4328", col, 0, .154);
    } else if (gate.blocks.includes(offset)) {
      poly(c, "#ff3054", col-.27,-.22, col+.27,-.22, col+.31,.22, col-.31,.22);
      for (const side of sides) {
        poly(c,"#fff",col-.15,-.08*side, col-.08,-.15*side, col+.15,.08*side, col+.08,.15*side);
      }
    } else {
      oval(c, "#748cb0", col, 0, .075);
    }
  }
  c.translate(x / LANE * .88, .39);
  poly(c, "#101b43", 0,-.2, .32,-.11, .24,.13, 0,.21, -.24,.13, -.32,-.11);
  poly(c, shield > 1.4 ? "#ff5275" : "#60f8ff", 0,-.15, .11,-.02, .26,-.075, .2,.09, 0,.15, -.2,.09, -.26,-.075, -.11,-.02);
  oval(c, "#184a91", 0, -.025, .064);
  for (const side of sides) oval(c, "#ffac37", .135*side,.1,.032,.063);
  c.restore();
}

function wind(c, w, h, d, speed, charge) {
  // Streaks originate outside the driving line so that distant rings stay legible.
  const strength = clamp(speed * .16, .18, 1);
  for (let i = 0; i < 42; i++) {
    const rx = (i%2 ? 1 : -1) * (.56 + noise(i)*.32) * w;
    const ry = (.88 - noise(i+6)*1.34) * h;
    const q = .32 + .62 * fract(noise(i+2) + d * (.33 + noise(i+8) * .23));
    const bx = w*.5+rx*q, by = h*.33+ry*q;
    const length = q * (.08 + strength * .36);
    const shade = charge && i % 3 === 0 ? "#fffba5b8" : "#d7ffff94";
    poly(c,shade,bx,by, bx+rx*length,by+ry*length, bx+rx*length,by+ry*length+h*.009*q*strength);
  }
}

// The twin nacelles, split rudders and swept wings share one mirrored profile.
function ship(c, x, y, unit, t, bank, turbo, braking, shield, glow, charge) {
  c.save();
  c.translate(x,y);
  c.scale(unit * .00236,unit * .00236);
  oval(c,"#0e134a56",0,41,106,24);
  oval(c,"#0e134a85",0,40,77,17);
  c.translate(0, t ? 3 * Math.sin(t*5) : 0);
  c.rotate(bank);
  if (shield) {
    oval(c,shield > 1.4 ? "#ff5e6e70" : "#83fcff44",0,-14,131,100);
    c.beginPath();
    c.ellipse(0,-14,131,100,0,0,TAU);
    c.strokeStyle = shield > 1.4 ? "#ff887e" : "#b0f9ff";
    c.lineWidth = 3;
    c.stroke();
  }
  if (glow) aura(c, 0, 0, 152,"#ffe78da1");

  const ink = "#14194a";
  const blue = gradient(c,-21,-53,17,10,"#99f8ff","#0bbaf8","#1769df","#1c409e");
  const orange = gradient(c,0,-66,0,19,"#ffdf73","#ff9521","#ff6024","#c83231");
  const glass = gradient(c,-22,-76,23,-26,"#ffffbb","#53e4ff","#1a5eac","#15184a","#15296b");
  // Cockpit and fuselage.
  oval(c,ink,0,-29,41,54);
  oval(c,blue,0,-30,37,51);
  oval(c,ink,0,-42,31,32);
  oval(c,glass,0,-42,28,29);
  poly(c,"#e0fbffbd",-24,-48, -15,-64, -4,-69, -10,-56);
  poly(c,"#a4f8ff80",3,-36, 23,-55, 27,-49, 16,-39);

  for (const side of sides) {
    c.save();
    c.scale(side,1);
    // Carbon fibre wing, leading edge, white racing stripe and outboard light.
    poly(c,ink,18,-31, 50,-37, 83,-29, 122,-44, 112,14, 82,24, 8,23);
    poly(c,blue,21,-30, 83,-26, 117,-40, 103,7, 81,15, 10,12);
    poly(c,"#97f5ff",55,-33, 83,-27, 117,-40, 109,-32, 82,-20);
    poly(c,"#f5fcff",74,-19, 105,-32, 87,2, 75,6);
    poly(c,orange,108,-29, 117,-38, 109,8, 95,11);
    oval(c,"#fffec3",105,10,4,2);
    // Upright orange stabiliser.
    poly(c,ink,49,-16, 84,-75, 98,-78, 83,0);
    poly(c,orange,55,-20, 85,-72, 94,-74, 81,-4);
    poly(c,"#fff8b1",55,-20,85,-72,94,-74,86,-67);
    poly(c,"#fff",73,-50, 89,-56, 87,-49, 68,-42);
    poly(c,ink,63,-22, 84,-40, 78,-11);
    // Turbine fairing.
    poly(c,ink,16,13, 29,-49, 47,-61, 60,-55, 78,-6, 76,19, 57,32, 27,28);
    poly(c,blue,19,5, 32,-48, 48,-58, 57,-51, 73,-6, 54,6);
    poly(c,"#d2faff",24,-10, 32,-48, 47,-57, 55,-52, 39,-43);
    poly(c,orange,40,-12, 44,-47, 57,-51, 66,-12);
    poly(c,"#ffe678",44,-42, 57,-47, 59,-40, 44,-34);
    poly(c,"#1740a0",22,-12, 54,-20, 70,-13, 74,8, 21,3);
    oval(c,ink,48,9,29,24);
    oval(c,"#4373c2",48,8,25,21);
    oval(c,ink,48,10,23,18);
    oval(c,braking ? "#ff4a49" : "#17ecff",48,10,19,14);
    oval(c,"#1b73c9",48,10,16,11);
    // Feathered exhaust, longer and hotter in turbo.
    const length = (braking ? 20 : turbo ? 123 : 72) * (.82 + wave(t*32+side)*.24);
    const flame = charge ? gradient(c,0,10,0,10+length,"#fffce5","#ffbc25","#ff542100")
      : gradient(c,0,10,0,10+length,"#edffff","#4ffaff","#328eff00");
    poly(c,flame,33,10, 63,10, 48+side*8,10+length*1.4);
    poly(c,"#eeffff",38,12, 58,12, 48,10+length*.7);
    oval(c,"#fff",48,9,12,8);
    aura(c,48,16,turbo ? 57 : 35,braking || charge ? "#ffac72d1" : "#64fdffca");
    c.restore();
  }

  poly(c,ink,-30,-30, 0,-39, 30,-30, 23,18, 0,36, -23,18);
  poly(c,blue,-27,-29, 0,-35, 27,-29, 21,6, 0,23, -21,6);
  poly(c,"#c6fdff",-27,-29, 0,-35, 27,-29, 1,-30);
  poly(c,"#fff",-20,-24, 0,-12, 20,-24, 14,-9, 0,1, -14,-9);
  poly(c,orange,-13,-28, 0,-31, 13,-28, 0,-17);
  poly(c,orange,-22,1, 0,15, 22,1, 20,16, 0,31, -20,16);
  poly(c,braking ? "#fff" : "#ffdb64",-19,6, 0,19, 19,6, 17,11, 0,25, -17,11);
  if (braking) aura(c,0,20,47,"#ff4760");
  c.restore();
}
