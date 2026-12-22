// All positions are relative to the visible landscape. A dish's feed anchors
// both its support struts and the signal arriving from the previous antenna.
const sites = [
  [.85, .82, 1], [.62, .73, .86], [.38, .85, .96],
  [.16, .71, .75], [.34, .60, .55], [.55, .59, .55],
];
const fullTurn = Math.PI * 2;
const destinations = ['saturn', 'moon', 'mars'];

function drawDish(ctx, x, y, scale, lit, turn) {
  const yaw = -.65 + turn, tilt = .82;
  const point = (u, v, depth) => {
    const up = v * Math.cos(tilt) + depth * Math.sin(tilt);
    const z = depth * Math.cos(tilt) - v * Math.sin(tilt);
    return [
      x + scale * (u * Math.cos(yaw) + z * Math.sin(yaw)),
      y + scale * (-up - 37 + .18 * (z * Math.cos(yaw) - u * Math.sin(yaw))),
    ];
  };
  const pole = (offset, height) => [x + offset * scale, y - height * scale];
  function line(a, b, color, width) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.strokeStyle = color;
    ctx.lineWidth = width * scale;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x - 4 * scale, y + scale, 22 * scale, 4 * scale, 0, 0, fullTurn);
  ctx.fillStyle = '#47394e79';
  ctx.fill();
  line(pole(-12, 1), pole(0, 32), '#293e50', 4);
  line(pole(13, 1), pole(0, 32), '#294855', 4);
  line(pole(0, 1), pole(0, 38), '#e6b771', 4);
  line(pole(-12, 1), pole(13, 1), '#765744', 3);

  const rim = Array.from({length:36}, (_, i) => {
    const angle = fullTurn * i / 36;
    return point(23 * Math.cos(angle), 23 * Math.sin(angle), 8);
  });
  ctx.beginPath();
  ctx.moveTo(...rim[0]);
  for (const edge of rim.slice(1)) ctx.lineTo(...edge);
  ctx.closePath();
  const wash = ctx.createLinearGradient(x - 15 * scale, y - 62 * scale, x + 8 * scale, y - 19 * scale);
  wash.addColorStop(0, lit ? '#fff2bc' : '#d3e2da');
  wash.addColorStop(.45, lit ? '#d6b271' : '#98bdbb');
  wash.addColorStop(1, lit ? '#956846' : '#567484');
  ctx.fillStyle = wash;
  ctx.fill();
  ctx.strokeStyle = '#334c59';
  ctx.lineWidth = 2 * scale;
  ctx.stroke();

  const center = point(0, 0, 0), feed = point(0, 0, 27);
  for (let i = 0; i < rim.length; i += 4) {
    const angle = i * fullTurn / rim.length;
    ctx.beginPath();
    ctx.moveTo(...rim[i]);
    ctx.quadraticCurveTo(...point(5 * Math.cos(angle), 5 * Math.sin(angle), 0), ...center);
    ctx.strokeStyle = '#5e81817d';
    ctx.lineWidth = scale;
    ctx.stroke();
  }
  for (const index of [2,13,27]) line(rim[index], feed, '#3d5158', 1.3);
  ctx.beginPath();
  ctx.arc(...feed, 2.5 * scale, 0, fullTurn);
  ctx.fillStyle = lit ? '#fff4a3' : '#edc88d';
  ctx.fill();
  return feed;
}

function drawLink(ctx, a, b, result, progress, pulsing, scale) {
  const arc = Math.abs(a[0] - b[0]) * .21;
  function along(t) {
    return [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t - 4*arc*t*(1-t)];
  }
  ctx.setLineDash(result ? [] : [2,5]);
  ctx.beginPath();
  ctx.moveTo(...a);
  for (let step = 1; step <= 30; step++) ctx.lineTo(...along(progress * step/30));
  ctx.strokeStyle = result === '1' ? '#fff2a2' : result === '0' ? '#c4e4dd' : '#dbedf179';
  ctx.lineWidth = result ? 2 : 1;
  ctx.stroke();
  ctx.setLineDash([]);
  if (!pulsing) return;
  const pulse = along(progress);
  for (const [radius, color] of [[6,'#fff4ac59'], [2.5,'#fff7d7']]) {
    ctx.beginPath();
    ctx.arc(...pulse, radius * scale, 0, fullTurn);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

class RelayLandscape extends (globalThis.HTMLElement || class {}) {
  connectedCallback() {
    if (this.surface) return;
    this.surface = document.createElement('canvas');
    this.surface.setAttribute('aria-hidden','true');
    this.append(this.surface);
    this.ctx = this.surface.getContext('2d');
    if (!this.ctx) return;
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.start = performance.now();
    this.paint = time => this.draw(time);
    this.refresh = () => this.draw(performance.now());
    this.resize = new ResizeObserver(this.refresh);
    this.resize.observe(this);
    this.motion.addEventListener('change', this.refresh);
    this.draw(this.start);
  }
  disconnectedCallback() {
    this.resize?.disconnect();
    this.motion?.removeEventListener('change', this.refresh);
    cancelAnimationFrame(this.frame);
    this.surface?.remove();
    this.surface = null;
  }
  draw(time) {
    cancelAnimationFrame(this.frame);
    const {width, height} = this.getBoundingClientRect();
    if (!width || !height) return;
    const ctx = this.ctx, density = Math.min(devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(width * density), pixelsHigh = Math.round(height * density);
    if (this.surface.width !== pixelsWide || this.surface.height !== pixelsHigh) {
      this.surface.width = pixelsWide;
      this.surface.height = pixelsHigh;
    }
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const results = this.dataset.signals || '', count = results.length;
    const animate = this.dataset.transmit === 'true' && !this.motion.matches && time - this.start < 1100;
    const progress = animate ? Math.max(0, (time - this.start)/1100) : 1;
    const scale = Math.min(width/380, height/220, 1.85), feeds = [];

    // Paint the far dishes first so a near support correctly hides a farther one.
    for (const index of [5,4,3,1,0,2]) {
      const [u,v,s] = sites[index], receiving = animate && index === count - 1;
      const lit = index < count && (!receiving || progress >= .96);
      const turn = receiving ? .25 * (1-progress) : index === count ? .25 : 0;
      feeds[index] = drawDish(ctx, width*u, height*v, scale*s, lit, turn);
    }
    const links = [[width*.98, height*.87], ...feeds];
    for (let i = 0; i < sites.length; i++) {
      const pulsing = animate && i === count - 1;
      drawLink(ctx, links[i], links[i+1], results[i], pulsing ? progress : 1, pulsing, scale);
    }
    sites.forEach(([u,v,s], index) => {
      const radius = Math.max(7, Math.min(11, width/57));
      const x = width*u, y = height*v + scale*s*5 + radius;
      ctx.fillStyle = index < count ? '#ffe2a1' : index === count ? '#ebf4eb' : '#243e51';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, fullTurn);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#f5dfb29c';
      ctx.stroke();
      ctx.fillStyle = index <= count ? '#25394a' : '#dae9e9';
      ctx.font = 'bold ' + Math.ceil(radius*1.25) + 'px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(index + 1), x, y + .4);
    });
    if (animate) this.frame = requestAnimationFrame(this.paint);
  }
}
if (globalThis.customElements && !customElements.get('times-relay')) customElements.define('times-relay', RelayLandscape);

export function signalDestination(runId) {
  const suffix = (runId || '').slice(17);
  const number = Array.from(suffix).reduce((sum,c) => sum + c.charCodeAt(0), 0);
  return destinations[number % destinations.length];
}

export function relayView(answers=[], transmit=false, destination='') {
  const signals = answers.map(a => a.correct ? '1' : '0').join(''), count = signals.length;
  const portion = signals.length / sites.length * 100;
  const previous = Math.max(0, signals.length - 1) / sites.length * 100;
  const receiver = destination ? '<div class="mt-receiver" role="img" aria-label="תמונת השידור. '+count+' מתוך שש רצועות נקלטו">'+
    '<div class="mt-radio-image mt-radio-'+destination+'" data-receiving="'+transmit+'" style="--previous:'+previous+'%;--received:'+portion+'%"></div>'+
    '<small>'+(count === 6 ? 'התמונה נקלטה' : 'תמונה נכנסת')+'</small></div>' : '';
  return '<figure class="mt-landscape"><times-relay data-signals="'+signals+'" data-transmit="'+transmit+'" aria-hidden="true"></times-relay>'+
    receiver+'<figcaption><span class="mt-transceiver" aria-hidden="true">◉</span> רשת הממסרים'+
    '<span class="mt-station-count" dir="ltr">'+count+' / 6</span></figcaption></figure>';
}
