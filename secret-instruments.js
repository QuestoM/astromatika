// A hidden instrument keeps its state only while its experiment is open.
function el(tag, cls, text) {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (text !== undefined) item.textContent = text;
  return item;
}
function key(text, cls, action) {
  const button = el('button', cls, text);
  button.type = 'button';
  if (action) button.dataset.ssAction = action;
  return button;
}
function pressed(button, value) { button.setAttribute('aria-pressed', String(value)); }

// Animate the piece between the two real controls. The end state is applied
// immediately, so input, keyboard focus and the quiet version never wait.
function movePiece(origin, target, text, style) {
  if (!origin || !target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const board = target.closest('.ss-board');
  if (!board || !board.animate) return;
  const start = origin.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const bounds = board.getBoundingClientRect();
  if (!start.width || !end.width) return;
  const x = start.x + start.width / 2 - bounds.x;
  const y = start.y + start.height / 2 - bounds.y;
  const dx = end.x + end.width / 2 - bounds.x - x;
  const dy = end.y + end.height / 2 - bounds.y - y;
  const piece = el('i', 'ss-travelling ss-travelling-'+style, text);
  piece.setAttribute('aria-hidden','true');
  piece.style.left = x+'px';
  piece.style.top = y+'px';
  board.append(piece);
  const travel = piece.animate([
    { transform:'translate(-50%, -50%) scale(.7)', opacity:0.8 },
    { transform:'translate(calc(-50% + '+dx*.5+'px),calc(-50% + '+(dy*.5-10)+'px))',opacity:1 },
    { transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.82)',opacity:0 },
  ],{duration:360,easing:'ease-out'});
  travel.onfinish = travel.oncancel = () => piece.remove();
}

function mirror(secret, board, controls, say, finish) {
  const grid = el('div', 'ss-seal');
  grid.dir = 'ltr';
  const choices = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const target = col < 2 ? Boolean(secret.pattern[row] & (col === 0 ? 2 : 1)) : false;
      const cell = col < 2 ? el('span', 'ss-tile') : key('', 'ss-tile');
      const location = 'שורה ' + (row + 1) + ', ' + (col === 0 || col === 3 ? 'רחוק מהקו' : 'ליד הקו');
      cell.dataset.on = String(target);
      if (col < 2) {
        cell.setAttribute('role', 'img');
        cell.setAttribute('aria-label', 'משמאל, ' + location + ', ' + (target ? 'מואר' : 'כבוי'));
      } else {
        cell.dataset.cell = String(row * 2 + col - 2);
        cell.setAttribute('aria-label', 'מימין, ' + location);
        pressed(cell, false);
        cell.onclick = () => {
          const on = cell.dataset.on === 'false';
          cell.dataset.on = String(on);
          pressed(cell, on);
          if (on) {
            const source = grid.children[row * 4 + 3 - col];
            if (source.dataset.on === 'true') movePiece(source,cell,'','ink');
          }
          say('');
        };
        choices.push(cell);
      }
      grid.append(cell);
    }
  }
  board.append(grid);
  const check = key('בדיקת החותמת', 'ss-primary', 'check');
  controls.append(check);
  check.onclick = () => {
    const miss = choices.findIndex((cell, i) => (cell.dataset.on === 'true') !== Boolean(secret.pattern[Math.floor(i / 2)] & (i % 2 === 0 ? 1 : 2)));
    if (miss < 0) return finish();
    say('כדאי להביט שוב בשורה ' + (Math.floor(miss / 2) + 1) + '. הריבועים משתקפים באותו מרחק מהקו.');
  };
}

const sounds = [
  { name: 'נמוך', glyph: '●', frequency: 293.66 },
  { name: 'אמצעי', glyph: '◆', frequency: 369.99 },
  { name: 'גבוה', glyph: '▲', frequency: 440 },
];
function echo(secret, board, controls, say, finish) {
  let step = 0, timers = [], context, ended = false;
  const playing = new Set();
  const rack = el('div', 'ss-radio');
  const score = el('div', 'ss-score');
  score.dir = 'ltr';
  score.setAttribute('aria-label', 'האיתות, לפי הסדר: ' + secret.sequence.map(n => sounds[n].name).join(', '));
  score.setAttribute('role', 'img');
  const startMark = el('span', 'ss-score-start', 'התחלה');
  startMark.setAttribute('aria-hidden', 'true');
  score.append(startMark);
  const notes = secret.sequence.map(n => {
    const note = el('span', 'ss-note', sounds[n].glyph);
    note.dataset.toneColor = String(n);
    note.setAttribute('aria-hidden', 'true');
    score.append(note);
    return note;
  });
  const keys = el('div', 'ss-pads');
  keys.dir = 'ltr';
  const pads = sounds.map((tone, i) => {
    const button = key('', 'ss-pad');
    button.dataset.tone = String(i);
    button.dataset.toneColor = String(i);
    const stamp = el('i', '', tone.glyph);
    stamp.setAttribute('aria-hidden', 'true');
    button.append(stamp, el('span', '', tone.name));
    button.setAttribute('aria-label', 'צליל ' + tone.name);
    keys.append(button);
    return button;
  });
  rack.append(score, keys);
  board.append(rack);
  const listen = key('נגני את האיתות', 'ss-primary', 'listen');
  controls.append(listen);
  function silence() {
    for (const osc of playing) { try { osc.stop(); } catch {} }
    playing.clear();
  }
  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
    notes.forEach(note => note.classList.remove('ss-lit'));
    pads.forEach(p => p.classList.remove('ss-lit'));
    silence();
  }
  function tone(i) {
    if (ended || window.AstroVoice?.muted || document.hidden) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!context) context = new Audio();
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (context.state === 'closed') return;
      const osc = context.createOscillator(), volume = context.createGain(), now = context.currentTime;
      osc.type = 'sine';
      osc.frequency.value = sounds[i].frequency;
      volume.gain.setValueAtTime(0.002, now);
      volume.gain.linearRampToValueAtTime(0.09, now + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(volume); volume.connect(context.destination);
      playing.add(osc);
      osc.onended = () => { playing.delete(osc); osc.disconnect(); volume.disconnect(); };
      osc.start(now); osc.stop(now + 0.25);
    } catch { /* The pads and score also work without an audio device. */ }
  }
  function schedule(fn, delay) { timers.push(setTimeout(fn, delay)); }
  function listenToScore() {
    clear();
    window.AstroVoice?.stop();
    secret.sequence.forEach((n, i) => {
      function pulse() {
        if (ended || document.hidden) return;
        tone(n);
        notes[i].classList.add('ss-lit');
        pads[n].classList.add('ss-lit');
        schedule(() => { notes[i].classList.remove('ss-lit'); pads[n].classList.remove('ss-lit'); }, 300);
      }
      if (!i) pulse(); else schedule(pulse, i * 560);
    });
  }
  listen.onclick = listenToScore;
  pads.forEach((pad, n) => {
    pad.onclick = () => {
      clear(); window.AstroVoice?.stop(); tone(n);
      if (secret.sequence[step] !== n) { say('בסימן ' + (step + 1) + ' חפשי את הצליל ה' + sounds[secret.sequence[step]].name + '.'); return; }
      movePiece(pad,notes[step],sounds[n].glyph,'note');
      notes[step++].classList.add('ss-entered');
      if (step === notes.length) { ended = true; finish(); }
      else say('נקלטו ' + step + ' מתוך ' + notes.length + ' סימנים.');
    };
  });
  function mute(e) { if (e.detail?.muted) silence(); }
  function hide() { if (document.hidden) clear(); }
  window.addEventListener('academy-audio-mute', mute);
  document.addEventListener('visibilitychange', hide);
  return { dispose() {
    ended = true;
    clear();
    window.removeEventListener('academy-audio-mute', mute);
    document.removeEventListener('visibilitychange', hide);
    if (context && context.state !== 'closed') context.close().catch(() => {});
  } };
}

const channels = [{ id:'red', name:'אדום', bit:1 }, { id:'green', name:'ירוק', bit:2 }, { id:'blue', name:'כחול', bit:4 }];
const mixtures = ['חושך', 'אדום', 'ירוק', 'צהוב', 'כחול', 'מגנטה', 'טורקיז', 'לבן'];
const targetMask = { yellow:3, magenta:5, cyan:6, white:7 };
function light(secret, board, controls, say, finish) {
  let mask = 0;
  const rig = el('div', 'ss-optics');
  const field = el('div', 'ss-light-field');
  field.setAttribute('aria-hidden', 'true');
  const meter = el('div', 'ss-meter');
  const sample = el('span', 'ss-sample', 'דוגמה · ' + mixtures[targetMask[secret.target]]);
  sample.dataset.sample = secret.target;
  const current = el('span', '', 'במרכז · ' + mixtures[0]);
  meter.append(sample, current);
  const switches = el('div', 'ss-switches');
  for (const c of channels) {
    const beam = el('i', 'ss-beam');
    beam.dataset.channelColor = c.id;
    const button = key(c.name, 'ss-switch');
    button.dataset.channel = c.id;
    pressed(button, false);
    button.onclick = () => {
      mask ^= c.bit;
      pressed(button, Boolean(mask & c.bit));
      beam.classList.toggle('ss-on', Boolean(mask & c.bit));
      current.textContent = 'במרכז · ' + mixtures[mask];
      say('האור במרכז: ' + mixtures[mask] + '.');
    };
    switches.append(button); field.append(beam);
  }
  rig.append(field, meter, switches); board.append(rig);
  const check = key('בדיקת האור', 'ss-primary', 'check');
  controls.append(check);
  check.onclick = () => {
    if (mask === targetMask[secret.target]) return finish();
    say('במרכז ' + mixtures[mask] + '. נסי להדליק או לכבות פנס אחד ולבדוק מה השתנה.');
  };
}

function stars(secret, board, controls, say, finish) {
  const sky = el('div', 'ss-chart');
  sky.dir = 'ltr';
  const points = secret.points;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  path.setAttribute('viewBox', '0 0 100 100');
  path.setAttribute('preserveAspectRatio', 'none');
  path.setAttribute('aria-hidden', 'true');
  sky.append(path);
  let count = 0;
  points.forEach(([x,y], i) => {
    const star = key(String(i + 1), 'ss-star');
    star.setAttribute('aria-label', 'כוכב ' + (i + 1));
    star.dataset.star = String(i);
    star.style.left = x + '%'; star.style.top = y + '%';
    star.onclick = () => {
      if (i !== count) { say('הכוכב הבא במסלול הוא ' + (count + 1) + '.'); return; }
      count++;
      star.classList.add('ss-charted');
      star.setAttribute('aria-label','כוכב ' + count + ', חובר');
      if (i > 0) {
        const segment = document.createElementNS(path.namespaceURI,'polyline');
        segment.setAttribute('points',points.slice(i-1,i+1).map(point => point.join(',')).join(' '));
        segment.setAttribute('vector-effect','non-scaling-stroke');
        segment.setAttribute('pathLength','1');
        path.append(segment);
      }
      if (count === points.length) return finish();
      say('כוכב ' + count + ' חובר. הבא בתור הוא ' + (count + 1) + '.');
    };
    sky.append(star);
  });
  board.append(sky);
}

function weigh(secret, board, controls, say, finish) {
  const stack = [];
  let sum = 0;
  const mass = el('div', 'ss-scale');
  const beam = el('div', 'ss-balance-beam');
  const object = el('span', 'ss-load ss-object', secret.mark);
  const weight = el('span', 'ss-load ss-counter', '0');
  const pivot = el('span', 'ss-pivot');
  beam.append(object,weight);
  mass.append(beam,pivot); mass.setAttribute('aria-hidden','true');
  const status = el('p','ss-measure');
  const weights = el('div','ss-weights');
  for (const n of [1,2,5]) {
    const b = key(n + ' גרם', 'ss-weight');
    b.dataset.grams = String(n);
    b.setAttribute('aria-label', 'הוספת ' + n + ' גרם');
    b.onclick = () => {
      if (sum + n > secret.mass + 12) { say('הכף כבר כבדה. אפשר להסיר את המשקולת האחרונה.'); return; }
      stack.push(n); sum += n; update();
      movePiece(b,weight,String(n),'mass');
      if (sum === secret.mass) finish();
      else say(status.textContent);
    };
    weights.append(b);
  }
  const undo = key('הסירי משקולת אחרונה', 'ss-secondary', 'undo');
  controls.append(undo);
  undo.onclick = () => { if (stack.length) sum -= stack.pop(); update(); say(status.textContent); };
  function update() {
    mass.style.setProperty('--ss-tilt', Math.max(-11, Math.min(11, (sum - secret.mass) * 2.4)) + 'deg');
    weight.textContent = String(sum);
    status.textContent = sum + ' גרם · ' + (sum === secret.mass ? 'שתי הכפות מאוזנות' : sum < secret.mass ? 'החפץ כבד יותר' : 'המשקולות כבדות יותר');
    undo.disabled = !stack.length;
  }
  const rig = el('div', 'ss-weigher');
  rig.append(mass, status, weights); board.append(rig); update();
}

function words(secret, board, controls, say, finish) {
  const tray = el('div', 'ss-words');
  const slots = el('div', 'ss-compound');
  slots.dir = 'ltr'; slots.setAttribute('aria-label', 'חלקי המילה לפי הסדר');
  const halves = [el('bdi','ss-half','…'), el('bdi','ss-half','…')];
  halves.forEach(half => { half.lang = 'en'; });
  slots.append(halves[0], el('i','','+'), halves[1]);
  const buttons = el('div', 'ss-letter-keys');
  buttons.dir = 'ltr';
  const bag = [...secret.parts,secret.distractor].sort();
  let step = 0;
  const pronunciation = key('האזיני למילה', 'ss-secondary ss-word-sound', 'pronounce');
  const word = secret.parts.join('');
  pronunciation.setAttribute('aria-label', 'האזיני למילה ' + word);
  pronunciation.hidden = true;
  pronunciation.onclick = () => window.AstroVoice?.playEnglish(word);
  function syncSound() { pronunciation.disabled = Boolean(window.AstroVoice?.muted); }
  window.addEventListener('academy-audio-mute', syncSound);
  for (const part of bag) {
    const button = key(part, 'ss-letter');
    button.dataset.piece = part;
    button.lang = 'en';
    button.onclick = () => {
      if (part !== secret.parts[step]) {
        say(step ? 'החלק הראשון כבר במקום. נסי סיום אחר.' : 'נסי לפתוח בחלק אחר.');
        return;
      }
      movePiece(button,halves[step],part,'word');
      halves[step++].textContent = part;
      button.setAttribute('aria-pressed','true');
      if (step === 2) {
        tray.classList.add('ss-joined');
        finish();
        pronunciation.hidden = !window.AstroVoice?.playEnglish;
        syncSound();
        return;
      }
      say('החלק הראשון במקום. מה משלים את המילה?');
    };
    buttons.append(button);
  }
  const undo = key('התחילי את המילה מחדש', 'ss-secondary', 'undo');
  undo.onclick = () => { step = 0; halves.forEach(h=>h.textContent='…'); buttons.querySelectorAll('button').forEach(b=>b.removeAttribute('aria-pressed')); say(''); };
  tray.append(slots,buttons,pronunciation); board.append(tray); controls.append(undo);
  return { dispose() { window.removeEventListener('academy-audio-mute', syncSound); } };
}

const instruments = { mirror, echo, light, stars, weigh, words };
export function mountSecretToy(secret, board, controls, say, finish) {
  let finished = false;
  function solved() {
    if (finished) return;
    finished = true;
    board.querySelectorAll('button').forEach(button => { button.disabled = true; });
    finish();
  }
  return instruments[secret.toy](secret, board, controls, say, solved);
}
