// סודות השונית. Positions are fractions of the current viewport. Speeds,
// hit tests and artwork share one isotropic unit, even after rotation.
const TAU = 2 * Math.PI;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const routes = [
  [[.37,.5],[.49,.5],[.61,.5],[.73,.5],[.84,.41],[.86,.25],[.77,.16],[.64,.19]],
  [[.14,.66],[.22,.45],[.31,.29],[.44,.33],[.56,.56],[.68,.7],[.81,.64],[.87,.42]],
  [[.32,.25],[.5,.18],[.68,.25],[.79,.48],[.68,.71],[.5,.78],[.32,.71],[.21,.48]],
  [[.14,.38],[.28,.24],[.4,.41],[.47,.69],[.58,.81],[.71,.63],[.77,.35],[.87,.2]],
  // Later trails fold back on themselves: a spiral, switchbacks, a
  // figure eight, a fork, two staggered crescents, and a closing loop.
  [[.13,.55],[.22,.24],[.48,.16],[.78,.24],[.86,.62],[.61,.83],[.35,.68],[.49,.42]],
  [[.13,.8],[.13,.47],[.13,.18],[.38,.18],[.62,.18],[.62,.51],[.62,.8],[.87,.8]],
  [[.15,.5],[.26,.19],[.43,.34],[.71,.78],[.85,.5],[.71,.19],[.43,.65],[.26,.78]],
  [[.16,.17],[.32,.33],[.5,.45],[.68,.33],[.84,.17],[.5,.66],[.5,.83],[.74,.83]],
  [[.33,.18],[.2,.32],[.16,.58],[.31,.8],[.69,.18],[.84,.42],[.8,.68],[.67,.82]],
  [[.2,.24],[.5,.21],[.8,.24],[.66,.5],[.8,.76],[.5,.79],[.2,.76],[.34,.5]]
];
const waters = [
  ['#34ddd8','#0889b2','#09518b','#102758'],
  ['#69e9c4','#128e94','#12607c','#162461'],
  ['#8fcbfc','#477cc2','#353f93','#161547'],
  ['#fdc59d','#c16daa','#5a4191','#181a51']
];

const tides = {
  easy:   {swim:280, start:.72, top:1.9, shield:8, recovery:3,   max:4},
  normal: {swim:310, start:1.1, top:3.2, shield:6, recovery:3,   max:6},
  hard:   {swim:405, start:2.3, top:4.5, shield:4, recovery:1.6, max:8}
};
const shieldRadius = 54;

// One curve per arm. Both the brush and the collision test use its control points.
function tentacle(i, phase) {
  const x = i*8;
  const y = 38-4*Math.abs(i) + 5*Math.cos(phase+i);
  const bend = Math.sin(phase+i*.78)*7;
  return {x, y, a:x+9+bend, b:x-12-bend, end:x+2+bend, radius:i%2 ? 2 : 3};
}

// Turtle centre relative to the jellyfish, in the same units as the artwork.
// Keep a small margin inside the shell and cheek. The flippers are decorative.
export function jellyContact(x,y,phase,{face=1,tilt=0}={},shielded=false) {
  if (x*x+y*y > 105*105) return null;
  const cos = Math.cos(tilt), sin = Math.sin(tilt);
  function touches(px,py,r) {
    if (shielded) return (px-x)**2+(py-y)**2 <= (shieldRadius+r)**2;
    const dx = (px-x)*face, dy = py-y;
    const u = dx*cos+dy*sin, v = dy*cos-dx*sin;
    return (u-22)**2+(v+6)**2 <= (19+r)**2 ||
           (u+11)**2+v*v <= (20+r)**2 ||
           (u+26)**2+(v-3)**2 <= (9+r)**2;
  }
  const sx = 1-.09*Math.sin(phase);
  if (touches(0,-8,18) || touches(-14*sx,-3,12*sx) || touches(14*sx,-3,12*sx)) return 'bell';
  for (let i=-2; i<=2; i++) {
    const {x:base,y:tip,a,b,end,radius} = tentacle(i,phase);
    for (let k=1; k<=9; k++) {
      const t=k/9, q=1-t;
      const px=q**3*base+3*q*q*t*a+3*q*t*t*b+t**3*end;
      const py=3*q*q*t*17+3*q*t*t*(tip-10)+t**3*tip;
      if (touches(px,py,radius)) return 'arm';
    }
  }
  return null;
}

export function createGame({random = Math.random, sound = () => {}, reduced = false, difficulty='normal'} = {}) {
  const tide = Object.hasOwn(tides,difficulty) ? tides[difficulty] : tides.normal;
  const turtle = {x:.22, y:.5, dx:0, dy:0, face:1, tilt:0};
  const jellies = [
    {x:.51, y:.76, dx:-42, dy:-42, phase:0},
    {x:.57, y:.24, dx:-70, dy:24, phase:2}
  ];
  if (difficulty==='easy') jellies.pop();
  if (difficulty==='hard') jellies.push(
    {x:.79, y:.77, dx:-66, dy:-39, phase:3},
    {x:.92, y:.21, dx:37, dy:55, phase:5}
  );
  const initialCount = jellies.length;
  let dash, nextDash = 1.2;
  let damageReason = '', lesson = '', impact, graceDuration = 1;
  let width = 980, height = 500, elapsed = 0, distanceSwum = 0;
  let score = 0, lives = 3, level = 1, streak = 0, chainTime = 0, caught = 0;
  let shield = 0, grace = 0, message = '', messageTime = 0;
  let star = {x:.22,y:.22}, starDelay = 0, shell, shellDelay = 0;
  let pearls = formation(), effects = [], background;
  const distance = (a,b) => Math.hypot((a.x-b.x)*width, (a.y-b.y)*height);
  function formation() {
    const flip = level > 1 && random() < .5;
    const invert = level > 1 && random() < .5;
    return routes[(level-1)%routes.length].map(([x,y],i) => ({
      x:flip ? 1-x : x, y:invert ? 1-y : y, phase:i*1.2
    }));
  }
  // Choose the clearest of several sites. A finite search also works when
  // random() returns the same value repeatedly or the reef is crowded.
  function freeSpot() {
    const obstacles = [turtle, ...jellies, ...pearls, star, shell].filter(Boolean);
    let best, clearance = -1;
    const offset = random();
    for (let i=0; i<16; i++) {
      const p = {x:.14+.72*((offset+i*.618)%1), y:.2+.56*((random()+i*.37)%1)};
      const d = Math.min(160, distance(turtle,p)*.6, ...obstacles.map(o=>distance(o,p)));
      if (d>clearance) {
        best = p;
        clearance = d;
      }
    }
    return best;
  }
  function say(text) {
    message = text;
    messageTime = 2.3;
  }
  function burst({x,y}, colour, points = 0) {
    // A shield can collect a whole cluster almost at once. Count it up
    // in one place instead of stacking six scores on the turtle.
    const cluster = points && effects.find(e=>e.points && e.age<.22 && distance(e,{x,y})<140);
    if (cluster) {
      cluster.points += points;
      cluster.age = 0;
      return;
    }
    // Place the label beside the swimming path and keep it anchored there.
    const lateral = Math.abs(turtle.dy)>Math.abs(turtle.dx);
    const dx = lateral ? (x>.5?-54:54) : 0;
    const below = Math.min(y,turtle.y)*height<95 || (turtle.dy<0 && y*height<height-95);
    const gap = (turtle.y-y)*height;
    const dy = below ? Math.max(0,gap)+66 : Math.min(0,gap)-54;
    effects.push({x,y,colour,points,dx,dy,age:0});
  }
  function protect(seconds) {
    if (seconds>grace) grace = graceDuration = seconds;
  }
  function advance() {
    level++;
    caught = 0;
    pearls = [...formation(), ...pearls.filter(p=>p.gold)];
    if (jellies.length < Math.min(tide.max, initialCount+Math.floor(level/2))) {
      const sign = random()>.5 ? 1 : -1;
      jellies.push({...freeSpot(), dx:sign*70, dy:55, phase:random()*TAU});
    }
    protect(1);
    sound('level');
    say('שונית חדשה! חפשי את הפנינים');
  }
  // A little time to line up the first pearls, then rising pressure even
  // when the player stays on the same reef. Both curves are capped.
  function pace() {
    return Math.min(tide.top,tide.start+(level-1)*.21+Math.max(0,elapsed-4)*.032);
  }
  function swimSpeed() {
    return (tide.swim+(shield ? 50 : 0)) * (1+Math.min(.25,Math.max(0,elapsed-5)*.008));
  }
  // Swim straight to a finger on the stage, and slow down on arrival.
  function follow(px,py) {
    const dx = (px-turtle.x)*width, dy = (py-turtle.y)*height;
    const d = Math.hypot(dx,dy), pull = d<14 ? 0 : Math.min(1,d/60);
    return {
      left:dx< -22, right:dx>22, up:dy< -22, down:dy>22,
      heading:{x:dx/(d||1)*pull, y:dy/(d||1)*pull}
    };
  }
  function swim(dt, input) {
    let x = (input.right?1:0) - (input.left?1:0);
    let y = (input.down?1:0) - (input.up?1:0);
    let speed = swimSpeed() / (Math.hypot(x,y) || 1);
    if (input.heading) {
      ({x,y} = input.heading);
      speed = swimSpeed();
    }
    const ease = 1-Math.exp(-dt*18);
    if (Math.abs(x)>.15) turtle.face = Math.sign(x);
    turtle.dx += (x*speed - turtle.dx)*ease;
    turtle.dy += (y*speed - turtle.dy)*ease;
    turtle.tilt += (y*.5 - turtle.tilt)*ease;
    turtle.x = clamp(turtle.x + turtle.dx*dt/width, 47/width, 1-47/width);
    turtle.y = clamp(turtle.y + turtle.dy*dt/height, 40/height, 1-40/height);
    distanceSwum += Math.hypot(turtle.dx,turtle.dy)*dt;
  }
  function treasures(dt) {
    if (!star && starDelay<=0) star = freeSpot();
    if (star && distance(turtle,star)<46) {
      burst(star,'#6dfff0',50);
      star = null;
      score += 50;
      shield = tide.shield;
      starDelay = tide.shield+10;
      say('המגן הכחול דוחה מדוזות ומושך פנינים!');
      sound('boost');
    }
    if (shell && distance(turtle,shell)<50) {
      const {x,y} = shell;
      burst(shell,'#ffd140',100);
      score += 100;
      shell = null;
      shellDelay = 12;
      for (let i=0; i<6; i++) {
        const phase = i*TAU/6;
        pearls.push({
          x:clamp(x+90*Math.cos(phase)/width, 47/width,1-47/width),
          y:clamp(y+90*Math.sin(phase)/height, 40/height,1-40/height),
          phase, gold:true
        });
      }
      say('מצאת את פניני הזהב!');
      sound('boost');
    }
    for (let i=pearls.length-1; i>=0; i--) {
      const pearl = pearls[i];
      const d = distance(turtle,pearl);
      if (d < 40) {
        pearls.splice(i,1);
        streak++;
        chainTime = 2.7;
        const points = (pearl.gold ? 30 : 10)*Math.min(4,1+Math.floor(streak/3));
        score += points;
        if (!pearl.gold) caught++;
        burst(pearl,'#ffe667',points);
        sound('coin');
        if (streak >= 5 && !shell && shellDelay <= 0) {
          shell = freeSpot();
          say('גילית צדפה סודית!');
          sound('jump');
        }
      } else if (shield && d<160) {
        const pull = Math.min(1,dt*420/d);
        pearl.x += (turtle.x-pearl.x)*pull;
        pearl.y += (turtle.y-pearl.y)*pull;
      }
    }
    if (caught===routes[0].length) advance();
  }
  // One crossing jelly at a time aims at a snapshot of the turtle's
  // position. The rose track is a promise: it cannot re-aim mid-dash.
  function planDash() {
    if (dash || elapsed<nextDash || difficulty==='easy' || (difficulty!=='hard' && level<4)) return;
    nextDash = elapsed + .5;
    const jelly = jellies.find((j,i)=>i>0 && distance(j,turtle)>185);
    if (!jelly) return;
    dash = {jelly,x:turtle.x,y:turtle.y,go:elapsed+1};
    nextDash = elapsed + Math.max(3.4,6.2-pace()*.5);
  }
  function drift(dt) {
    const speed = pace();
    planDash();
    for (const [i,j] of jellies.entries()) {
      j.phase += dt*(2.9+i*.25);
      const pulse = Math.sin(j.phase);
      // The first drifter follows. Others cross the reef in
      // oscillating lanes, changing direction visibly at the edges.
      if (i===0) {
        const d = Math.max(1,distance(turtle,j));
        const chase = (52*speed+10*pulse)/d;
        j.dx += ((turtle.x-j.x)*width*chase - j.dx)*dt*1.4;
        j.dy += ((turtle.y-j.y)*height*chase - j.dy)*dt*1.4;
      }
      if (j===dash?.jelly) {
        // A turtle can swim closer to the floor than a long-tentacled
        // jelly. Keep its destination reachable even after rotation.
        dash.x = clamp(dash.x,32/width,1-32/width);
        dash.y = clamp(dash.y,34/height,1-48/height);
        if (elapsed>=dash.go) {
          const step = Math.min(1,dt*(275+speed*65)/Math.max(1,distance(j,dash)));
          j.x += (dash.x-j.x)*step;
          j.y += (dash.y-j.y)*step;
          if (step===1) dash = null;
        }
      } else {
        const step = i===0 ? dt : dt*speed*(1+.32*pulse);
        j.x += (j.dx + (i%2 ? 0 : 18*pulse))*step/width;
        j.y += (j.dy + (i%2 ? 22*pulse : 0))*step/height;
      }
      if (j.x<32/width || j.x>1-32/width) j.dx *= -1;
      if (j.y<34/height || j.y>1-48/height) j.dy *= -1;
      j.x = clamp(j.x,32/width,1-32/width);
      j.y = clamp(j.y,34/height,1-48/height);

      const contact = jellyContact((turtle.x-j.x)*width,(turtle.y-j.y)*height,j.phase,turtle,shield>0);
      if (!contact) continue;
      const dashing = j===dash?.jelly && elapsed>=dash.go;
      if (j===dash?.jelly) dash = null;
      if (grace && !shield) {
        // A recovering player should never be trapped inside the pursuer
        // when protection ends. Push outward without rewarding a second hit.
        const push = dt*185/Math.max(1,distance(turtle,j));
        j.x = clamp(j.x+(j.x-turtle.x)*push,32/width,1-32/width);
        j.y = clamp(j.y+(j.y-turtle.y)*push,34/height,1-48/height);
        continue;
      }
      if (shield) {
        burst(j,'#67f6ff',25);
        score += 25;
        Object.assign(j,freeSpot());
        sound('bounce');
        if (shield>2.3 && !shell && level===1) say('המגן הרחיק מדוזה!');
      } else {
        lives--;
        damageReason = contact==='arm' ? 'זרוע של מדוזה פגעה בצב בלי מגן.' : 'הצב נגע במדוזה בלי מגן.';
        // Advice for this very touch. Empty when Roni's general advice to
        // look for the star fits, because a star is waiting on the reef.
        lesson = dashing ? 'המדוזה זינקה לאורך הקו הוורוד. כשהוא מופיע, זוזי ממנו הצידה.'
          : contact==='arm' ? 'הזרועות מגיעות רחוק מתחת למדוזה. בטוח יותר לעקוף אותה מלמעלה.'
          : star || i ? '' : 'אחת המדוזות תמיד שוחה אחרייך. המשיכי לזוז כדי להתרחק ממנה.';
        impact = {jelly:j,x:turtle.x,y:turtle.y,below:j.y<turtle.y,time:elapsed};
        if (lives) protect(tide.recovery);
        streak = 0;
        burst(turtle,'#ff79b1');
        // Give the player an open lane to escape the pursuing jellyfish.
        if (i===0) {
          const push = 200/Math.max(1,distance(turtle,j));
          j.dx = (j.x-turtle.x)*width*push;
          j.dy = (j.y-turtle.y)*height*push;
        }
        sound('crash');
        messageTime = 0;
        break;
      }
    }
  }
  function update(dt,input={}) {
    if (!lives) return;
    elapsed += dt;
    effects = effects.filter(e=>(e.age+=dt)<.72);
    messageTime -= dt;
    starDelay -= dt;
    shellDelay -= dt;
    chainTime -= dt;
    if (chainTime<=0) streak = 0;
    shield = Math.max(0,shield-dt);
    grace = Math.max(0,grace-dt);
    swim(dt,input);
    treasures(dt);
    drift(dt);
  }
  // Follow a route, not a recorded sequence of keys. This also works when
  // the preview is a tall phone, or the player switches speed.
  const preview = [[.22,.22],[.75,.22],[.75,.5],[.37,.5],[.37,.72],[.22,.5]];
  let target = 0;
  function demoInput() {
    const [x,y] = preview[target];
    const dx = (x-turtle.x)*width, dy = (y-turtle.y)*height;
    if (Math.hypot(dx,dy)<32) target=(target+1)%preview.length;
    return {up:dy< -18,down:dy>18,left:dx< -18,right:dx>18};
  }
  function draw(ctx,w,h) {
    if (w<=0 || h<=0) return;
    const scale = Math.min(Math.sqrt(w*h)/700, Math.min(w,h)/340);
    width = w/scale;
    height = h/scale;
    const theme = (level-1)%waters.length;
    const t = reduced ? 0 : elapsed;
    ctx.save();
    ctx.scale(scale,scale);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (!background || background.width!==width || background.height!==height || background.theme!==theme) {
      turtle.x = clamp(turtle.x,47/width,1-47/width);
      turtle.y = clamp(turtle.y,40/height,1-40/height);
      background = paintReef(ctx,width,height,theme);
    }
    ctx.drawImage(background.image,0,0,width,height);
    currents(ctx,width,height,t);
    function at(item,paint) {
      ctx.save();
      ctx.translate(item.x*width,item.y*height);
      paint();
      ctx.restore();
    }
    if (shell) at(shell,()=>clam(ctx,t));
    if (star) at(star,()=>starfish(ctx,t));
    for (const p of pearls) at(p,()=>pearl(ctx,t,p));
    if (dash) at(dash.jelly,()=>dashTrack(ctx,(dash.x-dash.jelly.x)*width,(dash.y-dash.jelly.y)*height));
    for (const j of jellies) {
      const hit = j===impact?.jelly && elapsed-impact.time<.85;
      const near = !grace && !shield && (distance(turtle,j)<120+pace()*15 || j===dash?.jelly);
      const below = j.y*height<69 || (j.y>=turtle.y && (1-j.y)*height>78);
      at(j,()=>jelly(ctx,j.phase,hit,near,below));
    }
    at(turtle,()=>swimmer(ctx,t,turtle,reduced ? 0 : distanceSwum,shield,shield/tide.shield || grace/graceDuration));
    for (const e of effects) at(e,()=>splash(ctx,e,reduced,width,height));
    if (impact && elapsed-impact.time<.95) at(impact,()=>lostHeart(ctx,impact,width,height));
    ctx.restore();
  }
  return {
    draw,update,demoInput,follow,
    get lesson() {return lesson;},
    get damageReason() {return damageReason;},
    get speedLabel() {return '×'+pace().toFixed(1);},
    get score() {return score;},
    get lives() {return lives;},
    get over() {return lives===0;},
    get level() {return level;},
    get streak() {return streak;},
    get meter() {return caught/routes[0].length;},
    get note() {
      if (!lives) return damageReason;
      if (shield && shield<=1) return 'המגן עומד להיעלם!';
      if (grace && !shield && graceDuration===tide.recovery) return 'הטבעת הזהובה מגינה עלייך לרגע';
      if (dash && !shield && elapsed<dash.go) return 'מדוזה בדרך! זוזי מהקו הוורוד';
      if (messageTime>0) return message;
      if (shield) return 'מגן כחול לעוד '+Math.ceil(shield)+' שנ׳';
      if (shell) return 'אל הצדפה הסודית!';
      if (streak>=3) return 'המשיכי לאסוף ברצף!';
      if (starDelay>0) return 'כוכב ים חדש בעוד '+Math.ceil(starDelay)+' שנ׳';
      return 'התרחקי מהמדוזות ומהזרועות שלהן';
    }
  };
}

// Reuse the ink outlines. Only animated curves change between frames.
const outlines = new Map();
function paint(c,path,fill,stroke,line=1) {
  if (typeof path==='string') {
    if (!outlines.has(path)) outlines.set(path,new Path2D(path));
    path = outlines.get(path);
  }
  if (fill) {
    c.fillStyle=fill;
    c.fill(path);
  }
  if (stroke) {
    c.strokeStyle=stroke;
    c.lineWidth=line;
    c.stroke(path);
  }
}
function oval(c,x,y,rx,ry,fill,stroke,line=1,angle=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,TAU);
  if (fill) {
    c.fillStyle=fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle=stroke;
    c.lineWidth=line;
    c.stroke();
  }
}
function tint(gradient,colours) {
  colours.forEach((colour,i)=>gradient.addColorStop(i/(colours.length-1),colour));
  return gradient;
}
function wash(c,top,bottom,...colours) {
  return tint(c.createLinearGradient(0,top,0,bottom),colours);
}
function glow(c,x,y,r,colour) {
  const halo = tint(c.createRadialGradient(x,y,0,x,y,r), [colour,colour.slice(0,7)+'00']);
  c.fillStyle = halo;
  c.fillRect(x-r,y-r,2*r,2*r);
}
function gleam(c,x,y,r,colour='#fff') {
  c.save();
  c.translate(x,y);
  c.scale(r,r);
  paint(c,'M0-1.2 Q.12-.09 .9 0 Q.12.09 0 1.2 Q-.12.09-.9 0 Q-.12-.09 0-1.2Z',colour);
  c.restore();
}
function bubble(c,x,y,r,alpha) {
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x,y);
  c.scale(r,r);
  oval(c,0,0,1,1,'#81fcff18','#98faff',.07);
  paint(c,'M-.78-.28 Q-.62-.76-.23-.79 M.44.68 Q.67.56.73.37',null,'#fff',.12);
  c.restore();
}

// The garden is painted once at display resolution. Its seed belongs to
// the scenery so a resize or a high frame rate never rerolls game items.
function paintReef(ctx,width,height,theme) {
  const image = ctx.canvas.ownerDocument?.createElement('canvas') || new OffscreenCanvas(1,1);
  const resolution = Math.min(ctx.getTransform().a,2);
  image.width = Math.ceil(width*resolution);
  image.height = Math.ceil(height*resolution);
  const c = image.getContext('2d');
  c.scale(image.width/width,image.height/height);
  c.lineCap = c.lineJoin = 'round';
  let seed = 4381+theme;
  function rand() {
    seed = seed*16807%2147483647;
    return seed/2147483647;
  }
  c.fillStyle = wash(c,0,height,...waters[theme]);
  c.fillRect(0,0,width,height);
  glow(c,width*.66,-height*.18,height*.86,'#acffff86');
  glow(c,width*.66,-height*.035,height*.35,'#fff6b39e');
  // A broken caustic pattern across the surface, with light fanning out
  // from the bright patch. Leave the middle of the lagoon clear for play.
  for (let i=0; i<22; i++) {
    const x = width*(.1+.75*rand());
    const reach = height*(.38+.58*rand());
    const spread = 2+rand()**3*width*.085;
    const drift = (x-width*.66)*reach/width;
    const beam = new Path2D();
    beam.moveTo(x,0);
    beam.lineTo(x+spread,0);
    beam.lineTo(x+drift+spread*1.8,reach);
    beam.lineTo(x+drift,reach);
    paint(c,beam,wash(c,0,reach,Math.abs(x/width-.66)<.1?'#fffcd43d':'#f6ffff23','#c6ffff00'));
  }
  for (let i=0; i<210; i++) {
    const x = rand()*width, z = rand()**3;
    const y = z*height*.16;
    const r = 4+rand()*53;
    const wave = new Path2D();
    wave.moveTo(x-r,y);
    wave.bezierCurveTo(x,y+7,x+r*.1,y-6,x+r,y);
    c.globalAlpha = (1-z)*rand()*.42;
    paint(c,wave,'#e2fffb',i%2 ? '#bdfff7': '#4be1e9',rand()*4);
  }
  c.globalAlpha = 1;
  // The swim-through in the distance catches a last shaft of surface light.
  c.save();
  const archSize = Math.min(width*.22,height*.38);
  c.translate(width*.81,height*.775);
  c.scale(archSize/200,archSize/200);
  glow(c,-18,-52,157,'#5eeaeaa8');
  paint(c,'M-123 26 L-104-2 L-99-38 L-79-58 Q-40-155 39-140 Q78-130 93-77 L126-23 V40 H44 L54-26 C71-157-47-132-61-37 L-69-1 L-63 31Z','#12457499');
  paint(c,'M-89-50 Q-46-156 32-141 L47-136 L40-127 L18-130 Q-45-119-50-94Z','#73cec667');
  for (let i=0; i<9; i++) {
    c.save();
    const u = (i-6)*.21;
    c.translate(Math.sin(u)*84, -57-Math.cos(u)*84);
    c.rotate(u);
    const size = .5+.34*Math.sin(i*4);
    c.scale(size,size);
    paint(c,'M0 5 L0-17 Q-7-28-16-22 M0-6 Q8-10 5-19 M-1-18 Q4-24-1-31',null,'#78c5bd80',5);
    c.restore();
  }
  c.restore();
  // Distant ledges and thickets in progressively darker water.
  for (let k=0; k<3; k++) {
    const ground = new Path2D();
    ground.moveTo(0,height);
    for (let x=0; x<=width+10; x+=10) {
      const bank = Math.abs(2*x/width-1)**2;
      const depth = .79+.075*k - (.28-k*.035)*bank;
      const y = height*depth + 11*Math.sin(x/50+k*5)+8*Math.sin(x/22) + 8*rand();
      ground.lineTo(x,y);
      const size = (.25+rand())*(.55+bank);
      c.save();
      c.translate(x,y);
      c.scale(size,size);
      c.globalAlpha = .26+k*.13;
      const colour = ['#044a74','#123969','#131c4e'][k];
      if (rand()<.26) {
        paint(c,'M0 18 L0-33 Q-1-45-9-54 M-1-18 Q14-23 14-41 M10-29 Q19-26 23-39 M-1-11 Q-16-12-20-29 M-3-38 Q4-41 4-51',null,colour,6);
      } else {
        oval(c,0,0,18,15+rand()*22,colour);
      }
      c.restore();
    }
    ground.lineTo(width,height);
    paint(c,ground,['#04487677','#103463b3','#131d50'][k]);
  }
  // Ripples in the sand between the two banks.
  c.save();
  c.scale(width/1000,height/500);
  paint(c,'M0 460 Q250 483 440 454 T1000 460 V500 H0Z',wash(c,440,515,'#3485a2','#254170'));
  paint(c,'M180 495 Q460 467 772 491 Q527 456 180 495 M356 466 Q516 449 660 460 Q568 430 356 466','#7bcfce57');
  c.restore();
  for (let i=0; i<124; i++) {
    const r = rand()**3*9+1;
    oval(c,rand()*width,height*(.936+.068*rand()),r,r*.49, i%2 ? '#1227508c':'#59adca8c');
  }

  function kelp(x,y,scale,angle) {
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    c.rotate(angle);
    const leaf = 'M1 0 C-40-47 13-63-4-105 C38-68-16-53 5 0Z';
    paint(c,leaf,wash(c,-105,0,'#55e2b0','#03998d','#103466'));
    paint(c,'M3 0 C-23-57 14-63-4-105 C24-66-16-55 5 0Z','#083b6e73');
    c.restore();
  }
  function coral(x,y,scale,warm) {
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    const branches = 'M0 2 C-6-29 2-47-9-73 M-5-12 Q-29-15-35-44 M-27-26 Q-36-26-43-34 M-17-18 Q-15-29-21-40 M-6-52 Q-25-53-26-67 M-4-34 Q10-37 10-57 M8-46 Q19-47 21-59 M-4-9 Q25-8 28-38 M25-24 Q43-24 44-50 M37-30 Q33-35 37-44 M28-37 Q21-39 23-47';
    paint(c,branches,null,warm?'#712757':'#382682',10);
    paint(c,branches,null,wash(c,-65,0,...(warm?['#ffb677','#f86c73','#b43267']:['#e3adff','#9954de','#4038a2'])),8);
    c.translate(-1,-2);
    paint(c,branches,null,warm?'#ffd68a83':'#ffe8ff69',3);
    for (let i=0; i<20; i++) {
      const p = i/20;
      oval(c, -4-p*4+rand()*5,-p*69,rand()*1.4+.5,1,'#fff5ca8a');
    }
    c.restore();
  }
  function sponges(x,y,scale) {
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    for (let i=0; i<5; i++) {
      c.save();
      c.rotate((i-2)*.33);
      const h = 29+rand()*33;
      c.scale(.8+rand()*.4,h/50);
      paint(c,'M-5 0 L-11-42 Q-3-49 11-42 L6 0Z',
        tint(c.createLinearGradient(-10,0,10,0),['#b94c54','#ffbb55','#e87335','#a13946']));
      oval(c,0,-42,11,5,'#9c3647','#ffcd6f',3);
      for (let j=0; j<8; j++) oval(c,-5+rand()*10,-rand()*33,rand()*2,1.8,'#92335986');
      c.restore();
    }
    c.restore();
  }
  function stone(x,y,scale) {
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    paint(c,'M-56 4 Q-43-48-19-39 Q19-58 33-16 Q52-9 51 9 V48 H-56Z',
      wash(c,-44,25,'#287b9d','#223671','#0f1642'));
    paint(c,'M-52-5 Q-34-47-12-38 Q20-48 26-23 L4-27 Q-6-17-28-26Z','#31a9a58a');
    for (let i=0; i<20; i++) {
      const r = 1+rand()*3;
      oval(c,rand()*59-31,-rand()*22,r,r*.68,'#08144359');
    }
    c.restore();
  }
  // Framing gardens stop short of the playable centre on tall phones.
  for (const side of [0,1]) {
    c.save();
    c.translate(side*width,height);
    const size = Math.min(width/710,height/444);
    c.scale(side?-size:size,size);
    for (let i=0; i<12; i++) kelp(rand()*110,-55+rand()*45,.75+rand()*1.2,rand()*.85-.28);
    coral(36,-95,side?1.28:1.52,!side);
    stone(15,-68,1.72);
    coral(105,-46,1.18,side);
    stone(75,-8,1.54);
    sponges(63,-22,.98);
    for (let i=0; i<7; i++) kelp(119+rand()*52,0,.45+rand()*.44,rand()*1.35-.43);
    stone(145,12,1.06);
    coral(193,9,.86,!side);
    for (let i=0; i<7; i++) kelp(rand()*49,26,.5+rand()*.58,rand()-.26);
    for (let i=0; i<6; i++) stone(i*42,19+rand()*15,.42+rand()*.74);
    c.restore();
  }
  return {width,height,theme,image};
}

function currents(c,w,h,t) {
  // Silhouettes slide behind the jellyfish, in two directions and depths.
  c.save();
  for (let i=0; i<16; i++) {
    const far = i>6;
    const x = ((w*(far ? .23 : .77) + t*(far ? 12 : 18) + (i%7)*33)%(w+110))-55;
    const y = h*(far ? .31 : .64)+14*Math.cos(i*1.7)+5*Math.sin(t*2+i);
    const r = (.8+.25*Math.sin(i*7))*(far ? .62 : 1);
    c.save();
    c.translate(far?x:w-x,y);
    c.scale(far?r:-r,r);
    paint(c,'M14 0 Q8-7-2-5 L-9-9 L-8-4 L-13-1 L-20-6 Q-17 0-20 7 L-13 1 Q0 10 14 0Z','#032f6159');
    c.restore();
  }
  for (let i=0; i<98; i++) {
    const speed = i%4+2;
    const x = ((i*.618)%1)*w+8*Math.sin(i+t*.55);
    const y = h-((i*.379*h+t*speed*2.5)%h);
    const a = .28+.17*Math.sin(i+t);
    if (i%5===0) bubble(c,x,y,speed*1.28,a);
    else {
      c.globalAlpha = a;
      oval(c,x,y,speed*.36,speed*.36,'#c8fff6');
      c.globalAlpha = 1;
    }
  }
  for (let i=0; i<12; i++) {
    const x = (i%2?w*.08:w*.91)+Math.sin(i+t*1.6)*12;
    const y = h*.86 - ((t*32+i*31)%(h*.48));
    bubble(c,x,y,2+i%6,.57);
  }
  c.restore();
}

function pearl(c,t,{phase,gold}) {
  const wave = Math.sin(t*3+phase);
  c.translate(0,wave*2.6);
  glow(c,0,0,36+4*wave,gold?'#ffbb11d9':'#fff57db8');
  oval(c,0,1,13,13,'#60347396','#ffcf6e',1.8);
  const gem = tint(c.createRadialGradient(-4,-5,1,0,0,12),gold ?
    ['#fffce3','#ffe254','#ff9b12','#ffa840'] :
    ['#fff','#fffde3','#a0ecff','#bb9af6','#fbd3ed']);
  oval(c,0,0,11.8,11.8,gem,'#fffbcc',1.7);
  oval(c,-4,-5,4,2.7,'#fff',null,0,-.53);
  paint(c,'M3 8 Q8 7 8 3',null,'#fff5decc',2.2);
  gleam(c,8,-8,5+2.5*wave);
}
function starfish(c,t) {
  const pulse = Math.sin(t*2);
  c.translate(0,3*pulse);
  glow(c,0,0,54,'#36ffeeb0');
  bubble(c,0,0,28,.95);
  c.rotate(-.22+.16*pulse);
  const shape = 'M-6-9 Q0-35 6-9 Q34-11 10 5 Q20 29 0 14 Q-22 30-10 5 Q-35-11-6-9Z';
  paint(c,shape,wash(c,-19,19,'#fffaa4','#ffcf25','#ff9022'),'#ab5125',4.8);
  paint(c,shape,null,'#fffbc5',2);
  for (const x of [-5,5]) oval(c,x,0,1.8,3,'#482441');
  paint(c,'M-2 4 Q0 7 2 4',null,'#5d263c',1.5);
  gleam(c,20,-19,9+2*pulse);
}
function clam(c,t) {
  c.translate(0,Math.sin(t*2)*3);
  glow(c,0,0,61,'#ffda4299');
  paint(c,'M-18 11 Q-45-16-25-17 Q-22-29-11-25 Q0-37 11-25 Q22-29 25-17 Q45-16 18 11Z',
    wash(c,-30,10,'#fffbae','#f6a43e','#bc4a57'),'#fff9ad',3);
  for (let i=-2; i<=2; i++) {
    c.save();
    c.rotate(i*.44);
    paint(c,'M0 6 L-3-20 L0-23 L3-20Z','#ffed9a');
    c.restore();
  }
  oval(c,0,9,31,11,'#8f365c','#ffe589',3);
  gleam(c,24,-20,10+3*Math.sin(t*4));
  pearl(c,t,{gold:true,phase:0});
  paint(c,'M-32 7 Q0 19 32 7 Q26 25 0 24 Q-26 25-32 7Z',wash(c,8,24,'#fff8a1','#ff9a34'),'#fff8ac',2.5);
}

function dashTrack(c,dx,dy) {
  const length = Math.hypot(dx,dy);
  if (length<55) return;
  c.rotate(Math.atan2(dy,dx));
  c.setLineDash([10,12]);
  const line = new Path2D();
  line.moveTo(0,0);
  line.lineTo(length-22,0);
  paint(c,line,null,'#6f1848',7);
  paint(c,line,null,'#ff8fb3',4);
  c.setLineDash([]);
  c.translate(length,0);
  oval(c,0,0,15,15,'#dc19555c','#801744',6);
  oval(c,0,0,15,15,null,'#ffd8df',2.5);
  paint(c,'M-7 0 H7 M0 7 V-7',null,'#ffd8df',3.5);
}

function lostHeart(c,{x,y,below},width,height) {
  below = y*height<98 || (below && (1-y)*height>98);
  c.translate(clamp(0,41-x*width,width*(1-x)-41),below ? 77 : -77);
  paint(c,'M-21-18 H21 A18 18 0 0 1 21 18 H-21 A18 18 0 0 1 -21-18Z','#501638','#ffced8',2.5);
  paint(c,'M-15-6 C-25-19-39-3-15 11 C9-3-5-19-15-6Z','#ff3865','#fff',2);
  paint(c,'M4 1 H13 M19-4 L25-9 V9 M19 9 H31',null,'#fff',3.6);
}

function jelly(c,phase,hit,near,below) {
  const pulse = Math.sin(phase);
  glow(c,0,0,hit||near ? 75 : 55+6*pulse,hit||near ? '#ff193dea' : '#ff66cfb3');
  if (hit || near) {
    c.save();
    c.translate(0,below ? 60 : -48);
    paint(c,'M-4-14 Q0-20 4-14 L18 9 Q21 15 13 15 H-13 Q-21 15-18 9Z',hit?'#ff2454':'#ffda5e','#501638',3);
    paint(c,'M0-6 V3 M0 9 V9.2',null,hit?'#fff':'#501638',4.7);
    c.restore();
  }
  // Each arm has a travelling bend that lags the bell contraction.
  for (let i=-2; i<=2; i++) {
    const {x,y,a,b,end,radius}=tentacle(i,phase);
    const arm = new Path2D();
    arm.moveTo(x,0);
    arm.bezierCurveTo(a,17,b,y-10,end,y);
    paint(c,arm,null,hit||near ? '#701044':'#b32685',radius*2);
    paint(c,arm,null,i%2===0 ? '#ff9bdb':'#fe5ab3',i%2===0 ? 4:2.5);
    oval(c,end,y,2.5,2.5,hit||near ? '#ffef7d':'#ffced8');
  }
  c.scale(1-.09*pulse,1+.07*pulse);
  oval(c,0,3,24,9,'#931570','#9d297a',3);
  const bell = 'M-26 4 C-28-36 26-36 26 4 Q24 13 16 7 Q11 15 5 8 Q0 15-6 8 Q-12 15-17 7 Q-25 13-26 4Z';
  paint(c,bell,wash(c,-25,10,'#ffdddb','#ff77b3','#ef368d','#b52cad'),'#892377',5);
  paint(c,bell,null,'#ffbcde',2.7);
  paint(c,'M-20-9 Q-16-19-6-20',null,'#fff0f3',3.6);
  oval(c,11,-15,4,2.3,'#ffbfda',null,1,.44);
  oval(c,16,-10,1.8,1.8,'#ffb7d7');
  for (const dir of [-1,1]) {
    c.save();
    c.scale(dir,1);
    oval(c,9,-1,3.8,5,'#531054');
    oval(c,10,-2,1.45,1.45,'#fff');
    paint(c,'M4-5 L13-9',null,'#72125c',3);
    c.restore();
  }
  paint(c,'M-3 5 Q0 1 3 5',null,'#78124d',1.8);
}

const ink = '#07375a';
function swimmer(c,t,player,distanceSwum,shield,protection) {
  const stroke = Math.sin(3*t+distanceSwum*.024);
  const dash = Math.min(1,Math.hypot(player.dx,player.dy)/310);
  if (protection) {
    c.save();
    glow(c,0,0,83,shield?'#46c1ffb0':'#ffd55399');
    if (shield) bubble(c,0,0,shieldRadius,.8);
    else c.setLineDash([8,6]);
    oval(c,0,0,shieldRadius,shieldRadius,null,shield?'#00479b':'#8d481b',8);
    const countdown = new Path2D();
    countdown.arc(0,0,shieldRadius,-TAU/4,TAU*(protection-.25));
    paint(c,countdown,null,shield?'#64edff':'#ffde62',5);
    c.restore();
  }
  glow(c,-4,-4,70,'#b5ffffa6');
  c.scale(player.face,1);
  c.rotate(player.tilt);
  if (dash>.2 && distanceSwum) {
    for (let i=0; i<7; i++) {
      const age = (i/7+distanceSwum*.007)%1;
      bubble(c,-39-73*age,6+Math.sin(5*t+i)*12-10*age,6-4*age,dash*(1-age));
    }
  }
  const skin = wash(c,-25,21,'#a0ffdc','#26ddbf','#0898ad','#086da7');
  // Far flippers, then a warm belly and the gold-edged carapace.
  c.save();
  c.translate(-18,3);
  c.rotate(.23*stroke);
  paint(c,'M0 0 Q-7-15-24-10 Q-31-1-12 6Z',skin,ink,3);
  c.restore();
  paint(c,'M6 5 Q28 4 30 21 Q29 27 17 22Z',skin,ink,3);
  oval(c,-8,7,28,15,wash(c,9,22,'#f3a334','#fff5ae'),ink,3);
  const shell = 'M-37 6 Q-34-22-11-24 Q12-26 18 6 Q-5 21-37 6Z';
  paint(c,shell,wash(c,-20,12,'#9aed86','#039475','#105267'),ink,5);
  paint(c,'M-36 3 Q-18 11 15 3 L17 8 Q-11 21-37 8Z',wash(c,5,14,'#fffa9d','#ffb51b'),'#9b6427',1.7);
  paint(c,'M-23-8 L-13-17 L-1-13 L2-2 L-8 6 L-21 3Z M-13-17 L-13-22 M-23-8 L-31-9 M-1-13 L5-17 M2-2 L12-4 M-21 3 L-24 8',
    null,'#f7ca5a',2.3);
  paint(c,'M-27-13 Q-19-22-8-20',null,'#a3fffa',2.2);
  gleam(c,-12,-7,6,'#fff7c5');
  // Large steering paddle on the near side.
  c.save();
  c.translate(-6,9);
  c.rotate(-.32+.46*stroke);
  paint(c,'M-2-3 Q-18-3-30 13 Q-33 22-19 20 Q6 17 6 4',wash(c,0,21,'#6cf7cf','#0bc2bf','#f8e48d'),ink,3.2);
  paint(c,'M-23 10 Q-15 3-7 3',null,'#abffe2',2.4);
  for (let i=0;i<4;i++) oval(c,-22+i*6,14-i*1.5,2.8,2.1,'#008899',null,1,-.45);
  c.restore();
  // A turned face with a broad cheek, chin, blink and eye catchlights.
  c.translate(22,-6+stroke*.9);
  const head = 'M-21-5 C-20-29 16-31 21-10 C29 10 16 23-6 19 Q-24 17-21-5Z';
  paint(c,head,tint(c.createRadialGradient(-6,-15,1,0,-1,26),
    ['#adffdf','#44edc4','#20d5bc','#068daf']),ink,3.3);
  paint(c,'M-12 9 C-6 2 3 9 14 5 Q26 1 20 10 Q15 20-2 18 Q-17 17-12 9Z','#fff1ac');
  paint(c,'M-16-12 Q-11-21 2-20',null,'#c8ffec',2.6);
  oval(c,-15,-5,2,2,'#069b9e');
  oval(c,-14,0,1.3,1.3,'#069b9e');
  oval(c,-10,7,4,2.6,'#ffa782');
  const blink = (t%4.1)>3.95;
  for (const [x,r] of [[-3,1],[15,.75]]) {
    c.save();
    c.translate(x,-3);
    c.scale(r,r);
    if (blink) paint(c,'M-5 0 Q0 4 5 0',null,ink,2.8);
    else {
      oval(c,0,0,6.6,8.3,'#fffcdf',ink,1.4);
      oval(c,1,0,5.5,7.6,'#11254d');
      oval(c,1,4,3.8,2.2,'#167fa8');
      oval(c,-.5,-3,2.2,2.5,'#fff');
      oval(c,3,1,1.15,1.15,'#fff');
    }
    c.restore();
  }
  if (dash>.2) {
    paint(c,'M1 8 Q8 11 14 7 Q11 21 1 8Z','#621b41',ink,1.5);
    oval(c,8,12,3,1.5,'#ff7879');
  } else paint(c,'M1 10 Q7 16 13 9',null,ink,2.2);
  oval(c,6,-15,2.5,2.5,'#048c9a');
  oval(c,1,-17,1.6,1.6,'#04959f');
  oval(c,0,-13,1.8,1.4,'#0c9fad');
}

function splash(c,{age,points,colour,x,y,dx,dy},reduced,width,height) {
  const f = age/.72;
  c.globalAlpha *= Math.min(1,(1-f)*2);
  if (!reduced) {
    const r = 15+f*46;
    for (let i=0; i<8; i++) {
      const a = TAU*i/8;
      gleam(c,r*Math.cos(a),r*Math.sin(a),8*(1-f),colour);
    }
  }
  if (points) {
    c.direction = 'ltr';
    c.textAlign = 'center';
    c.font = 'bold 22px Rubik, Arial, sans-serif';
    c.lineWidth = 4;
    c.strokeStyle = '#142349';
    c.fillStyle = '#fff9ad';
    const rise = reduced ? 0 : Math.sign(dy)*22*f;
    const baseline = clamp(dy+rise,22-y*height,height*(1-y)-8);
    const offset = clamp(dx,31-x*width,width*(1-x)-31);
    c.strokeText('+'+points,offset,baseline);
    c.fillText('+'+points,offset,baseline);
  }
}
