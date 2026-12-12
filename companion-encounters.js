import { drawEncounter, encounterPointerValue } from './companion-stage.js';

// Every instrument has a freely reversible action. A discovery is the change
// on the table itself; interacting never writes learning progress or scores.
export const encounters = {
  kepler: {
    title: 'כנף במראה',
    tool: 'המראה של קפלר',
    control: 'מיקום המראה',
    invite: 'הזיזי את המראה ליד הכנף שציירתי. מתי שתי הכנפיים נפגשות בדיוק בגוף הפרפר?',
    notice: 'הנה הפרפר שלי! כל נקודה בכנף המשתקפת רחוקה מהמראה בדיוק כמו אחותה שבציור.',
    initial: 4,
    target: 0,
    states: [
      'הכנפיים נפגשות',
      'רווח קטן',
      'רווח של שתי משבצות',
      'רווח של שלוש משבצות',
      'רווח של ארבע משבצות',
    ],
  },
  roni: {
    title: 'אות על הגג',
    tool: 'המשדר של רוני',
    control: 'שידור אות',
    invite: 'שתי תחנות מחכות לאות שלי. לחצי על המשדר ועקבי אחרי חזית הגל.',
    notice: 'התחנה הקרובה נדלקה קודם. הגל המשיך בדרכו והגיע גם לרחוקה.',
  },
  nitza: {
    title: 'קורה על קצה האצבע',
    tool: 'הקורה של ניצה',
    control: 'מרחק המשקולת הכחולה מהציר',
    invite: 'לשתי המשקולות אותה מסה. הזיזי את המשקולת הכחולה לאורך הקורה וראי איזו כף תרד.',
    notice: 'אותו מרחק מהציר בשני הצדדים, והקורה מאוזנת. עכשיו אפשר להפר את השקט בנגיעה קטנה.',
    initial: 0,
    target: 2,
    states: [
      'חור 1 · הצד הכתום נמוך',
      'חור 2 · הצד הכתום נמוך',
      'חור 3 · הקורה מאוזנת',
      'חור 4 · הצד הכחול נמוך',
      'חור 5 · הצד הכחול נמוך',
    ],
  },
  lyra: {
    title: 'שני חלונות לחלל',
    tool: 'החלונות של לירה',
    control: 'מקום התצפית',
    invite: 'הסתכלי על הכוכבים משני חלונות החללית. מי מהם זז יותר בתמונה?',
    notice: 'החלפנו חלון. הכוכב הקרוב נראה כאילו קפץ הצידה, והרחוקים כמעט נשארו במקום.',
    initial: 0,
    target: 2,
    states: ['החלון השמאלי', 'בין החלונות', 'החלון הימני'],
  },
  luma: {
    title: 'גן של צללים',
    tool: 'הפנס של לומה',
    control: 'גובה הפנס',
    invite: 'הזיזי את הפנס מנמוך לגבוה. שימי עין על קצה הצל של העציץ שלי.',
    notice: 'כשהפנס עלה, הצל התקצר. העציץ עצמו דווקא נשאר באותו גובה.',
    initial: 0,
    target: 4,
    states: ['פנס נמוך · צל ארוך', 'הפנס עולה', 'פנס בגובה בינוני', 'פנס כמעט למעלה', 'פנס גבוה · צל קצר'],
  },
  pip: {
    title: 'מה מתחבר לכוכב?',
    tool: 'הכיס של פיפ',
    control: 'מילה לחיבור עם STAR',
    invite: 'בכיס שלי מסתתרת המילה סטאר, כוכב. חברי אליה מילה אחרת וראי מה יֵצא.',
    notice: 'סטאר ועוד פיש, סטארפיש! כוכב ים. רגע, מישהו נתן לו חכה?',
    light: 'סטאר ועוד לייט! באנגלית אומרים סטארלייט, אור כוכבים. זה האור שעשה דרך ארוכה עד העיניים שלנו.',
    fruit: 'סטאר ועוד פרוּט, סטארפרוּט. זאת קָרַמְבּוֹלָה! פורסים את הפרי הצהוב ומגלים כוכב בכל פרוסה.',
    words: [
      ['FISH', 'STARFISH', 'כוכב ים'],
      ['LIGHT', 'STARLIGHT', 'אור כוכבים'],
      ['FRUIT', 'STARFRUIT', 'פרי הקרמבולה'],
    ],
  },
};

export const encounterVoiceLines = Object.entries(encounters).flatMap(([speaker, scene]) =>
  ['invite', 'notice', 'light', 'fruit']
    .filter((kind) => scene[kind])
    .map((kind) => ({
      id: 'encounter-' + speaker + '-' + kind,
      speaker,
      text: scene[kind],
    }))
);

function node(tag, name, text) {
  const n = document.createElement(tag);
  n.className = name;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function mountEncounter(host, speaker, onLine) {
  const scene = encounters[speaker];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = node('div', 'pal-instrument');
  stage.dataset.character = speaker;
  const canvas = node('canvas', 'pal-drawing');
  canvas.setAttribute('role', 'img');
  const actor = node('div', 'pal-actor');
  actor.setAttribute('aria-hidden', 'true');
  const traveler = node('div', 'pal-traveler');
  const image = node('img', 'pal-actor-face');
  image.src = './assets/crew-' + speaker + '.webp';
  image.alt = '';
  traveler.append(image);
  actor.append(traveler);
  stage.append(canvas, actor);
  const controls = node('div', 'pal-instrument-controls');
  const status = node('output', 'pal-observation');
  status.setAttribute('aria-live', 'polite');
  let current = scene.initial ?? -1;
  let shown = current,
    frame = 0,
    run = false,
    signaled = false,
    disposed = false;
  let range, pulse, words;

  function paint() {
    if (!disposed) drawEncounter(canvas, speaker, shown);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function moveActor(value, near) {
    const poses = ['./assets/crew-' + speaker + '.webp', './assets/crew-gestures/' + speaker + '.webp'];
    const source = poses[near ? 1 : 0];
    if (image.getAttribute('src') !== source) image.src = source;
    actor.style.setProperty('--actor-left', Math.round(1 + value * 9) + '%');
    actor.dataset.reached = String(near);
  }
  function stateText(text) {
    status.textContent = text;
    canvas.setAttribute('aria-label', scene.title + ' · ' + text);
  }
  function explain(kind = 'notice') {
    onLine(kind, false);
    if (signaled) return;
    signaled = true;
    window.AstroVoice?.effect?.('encounter-' + speaker);
  }
  function shift(value) {
    if (value === current) return;
    current = value;
    stateText(scene.states[value]);
    range.setAttribute('aria-valuetext', scene.states[value]);
    const span = scene.states.length - 1,
      arrived = value === scene.target;
    moveActor(1 - Math.abs(value - scene.target) / span, arrived);
    stop();
    if (reduced.matches) {
      shown = value;
      paint();
    } else {
      const startValue = shown,
        start = performance.now();
      function tick(now) {
        const t = Math.min(1, (now - start) / 280);
        shown = startValue + (value - startValue) * (1 - Math.pow(1 - t, 3));
        paint();
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    if (arrived) explain();
    else if (signaled) onLine('invite', false);
  }
  function transmit() {
    if (run) return;
    stop();
    run = true;
    stage.dataset.sending = 'true';
    pulse.setAttribute('aria-disabled', 'true');
    moveActor(1, true);
    const finish = () => {
      current = 1;
      shown = 1;
      paint();
      run = false;
      delete stage.dataset.sending;
      pulse.removeAttribute('aria-disabled');
      stateText('1 · התחנה הקרובה קלטה. 2 · התחנה הרחוקה קלטה.');
      explain();
    };
    if (reduced.matches) {
      finish();
      return;
    }
    onLine('invite', false);
    shown = 0;
    stateText('האות יצא מהמשדר');
    paint();
    const start = performance.now();
    function tick(now) {
      if (disposed) return;
      const previous = shown;
      shown = Math.min(1, (now - start) / 1900);
      if (previous < 0.417 && shown >= 0.417) stateText('התחנה הקרובה קלטה. האות ממשיך.');
      paint();
      if (shown < 1) frame = requestAnimationFrame(tick);
      else finish();
    }
    frame = requestAnimationFrame(tick);
  }
  if (scene.states) {
    const label = node('label', 'pal-range-label', scene.control);
    range = node('input', 'pal-range');
    range.type = 'range';
    range.min = '0';
    range.max = String(scene.states.length - 1);
    range.step = '1';
    range.value = String(current);
    range.dir = 'ltr';
    range.setAttribute('aria-label', scene.control);
    range.setAttribute('aria-valuetext', scene.states[current]);
    range.addEventListener('input', () => shift(Number(range.value)));
    label.append(range);
    controls.append(label);
    stateText(scene.states[current]);
    // The picture is a second pointer surface for the same keyboard-accessible slider.
    canvas.style.touchAction = 'none';
    function drag(event) {
      const rect = canvas.getBoundingClientRect();
      const value = encounterPointerValue(speaker, rect, event.clientX, event.clientY);
      range.value = String(Math.max(0, Math.min(scene.states.length - 1, Math.round(value))));
      shift(Number(range.value));
    }
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      if (event.button !== 0 || event.clientX < rect.left + rect.width * 0.34) return;
      canvas.setPointerCapture(event.pointerId);
      drag(event);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (canvas.hasPointerCapture(event.pointerId)) drag(event);
    });
  } else if (speaker === 'roni') {
    pulse = node('button', 'pal-send', 'לשדר אות');
    pulse.type = 'button';
    pulse.onclick = transmit;
    canvas.onclick = transmit;
    controls.append(pulse);
    stateText('שתי התחנות מחכות לאות');
  } else {
    words = node('div', 'pal-words');
    words.setAttribute('role', 'group');
    words.setAttribute('aria-label', scene.control);
    words.dir = 'ltr';
    scene.words.forEach(([word, joined, meaning], i) => {
      const b = node('button', '', word);
      b.type = 'button';
      b.lang = 'en';
      b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        current = i;
        shown = i;
        paint();
        for (const btn of words.children) btn.setAttribute('aria-pressed', String(btn === b));
        stateText(joined.toLowerCase() + ' · ' + meaning);
        moveActor((i + 1) / 3, true);
        explain(i === 0 ? 'notice' : word.toLowerCase());
      };
      words.append(b);
    });
    controls.append(words);
    stateText('STAR · כוכב');
  }
  controls.append(status);
  host.replaceChildren(stage, controls);
  const observer = new ResizeObserver(paint);
  observer.observe(canvas);
  paint();
  function motionChanged() {
    stop();
    if (speaker === 'roni' && run) {
      run = false;
      transmit();
    } else {
      shown = current;
      paint();
    }
  }
  reduced.addEventListener('change', motionChanged);
  return () => {
    disposed = true;
    stop();
    observer.disconnect();
    reduced.removeEventListener('change', motionChanged);
  };
}
