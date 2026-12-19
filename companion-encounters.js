import { drawEncounter, encounterPointerValue, seesawMeasure } from './companion-stage.js';

// Every instrument has a freely reversible action. A discovery is the change
// on the table itself; interacting never writes learning progress or scores.
export const encounters = {
  kepler: {
    twice: 'שתי משבצות! אחת בין הכנף למראה ועוד אחת בין המראה להשתקפות. נסי את זה גם עם עיפרון מול מראה.',
    gap: 'הזיזי את המראה משבצת אחת ימינה מגוף הפרפר. כמה משבצות מפרידות עכשיו בין הכנפיים?',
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
    back: 'הפעם התחנה הימנית קלטה ראשונה! הגל עבר דרך קצרה יותר עד אליה. האטנו את ההדגמה כדי לראות את ההבדל.',
    reverse: 'העברתי את המשדר לצד ימין של הגג. איזו תחנה קרובה אליו עכשיו? שדרי שוב כדי לבדוק.',
    title: 'אות על הגג',
    tool: 'המשדר של רוני',
    control: 'שידור אות',
    invite: 'שתי תחנות מחכות לאות שלי. לחצי על המשדר ועקבי אחרי חזית הגל.',
    notice: 'התחנה הקרובה נדלקה קודם. הגל המשיך בדרכו והגיע גם לרחוקה.',
  },
  nitza: {
    seals: 'חותם מקבלים כשמנבאים נכון מה יקרה בשתי חקירות שונות באותה תחנה, בלי רמזים.',
    solved: 'שני הצדדים מאוזנים. הכחולה שוקלת חצי, אבל יושבת רחוק פי שניים מהציר. בניסוי במעבדה תוכלי לבדוק גם משקולות אחרות.',
    switch: 'הפעם התיק אצל הכתומה. היא שוקלת פי שניים ויושבת בסימן הראשון. איפה צריכה לשבת הכחולה כדי לאזן?',
    half: 'פי שניים משקל, חצי מהמרחק! הכחולה במרחק שני סימנים מהציר, והכתומה במרחק ארבעה. יש איזון.',
    double: 'לתיק של הכחולה הכנסתי חול. עכשיו היא שוקלת פי שניים מהכתומה. איפה תושיבי אותה כדי לאזן את הנדנדה?',
    notice: 'הכתומה רחוקה יותר מהציר, ולכן הצד שלה יורד. גם מקום הישיבה משפיע על הנדנדה!',
    invite: 'בגינה, שתי בובות שוות במשקל יושבות בקצות הנדנדה. גררי את הכחולה לכיוון הציר שבאמצע. מי תרד?',
    title: 'הנדנדה בגינה',
    tool: 'לאזן נדנדה בגינה',
    control: 'המושב הכחול · מרחק מהציר',
    initial: 3,
    positions: 4,
  },
  lyra: {
    seals: 'חותם מקבלים כשמנבאים נכון מה יקרה בשתי חקירות שונות באותה תחנה, בלי רמזים.',
    finger: 'נסי בחדר שלך. הושיטי אגודל מול החלון ועצמי בכל פעם עין אחרת. האגודל נראה כאילו הוא קופץ מול הנוף!',
    return: 'חזרי לחלון השמאלי. נסי להחזיר את הכוכב הזהוב לסימן שממנו יצא.',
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
    marked: 'קצה הצל הגיע לכוכב. כשהאור מגיע מהצד בזווית נמוכה, הצל מתארך. גם הצל שלך מתארך לקראת השקיעה.',
    mark: 'הנחתי כוכב על המדף. באיזה גובה תציבי את הפנס כדי שקצה הצל ייגע בדיוק בכוכב?',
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
    skyline: 'סטארלייט! סטאר הוא כוכב ולייט הוא אור. בעברית אומרים את המילים בסדר הפוך, אור כוכבים.',
    sky: 'כבר לילה, ואני רוצה לצייר אור כוכבים. איזו מילה צריך לחבר לסטאר?',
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

const followups = {
  kepler: [{ request: 'gap', result: 'twice', initial: 0, target: 2, label: 'משבצת אחת ימינה' }],
  roni: [{ request: 'reverse', result: 'back', initial: -1, label: 'להחליף צד' }],
  nitza: [
    { request: 'double', result: 'half', initial: 3, label: 'להוסיף תיק' },
    { request: 'switch', result: 'solved', initial: 0, label: 'להחליף תפקידים' },
  ],
  lyra: [{ request: 'return', result: 'finger', initial: 2, target: 0, label: 'למצוא את הכוכב' }],
  luma: [{ request: 'mark', result: 'marked', initial: 4, target: 2, label: 'לפגוע במטרה' }],
  pip: [{ request: 'sky', result: 'skyline', initial: -1, target: 1, label: 'חידת לילה' }],
};

export const encounterVoiceLines = Object.entries(encounters).flatMap(([speaker, scene]) =>
  ['invite', 'notice', 'light', 'fruit', 'seals', ...followups[speaker].flatMap(({request, result}) => [request, result])]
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

function seesawState(round, position) {
  const { right, difference } = seesawMeasure(round, position);
  const balance = !difference ? 'הנדנדה מאוזנת' : difference > 0 ? 'הכחולה למטה' : 'הכתומה למטה';
  return 'סימן ' + right + ' · ' + balance;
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
  // Mirrors the two sides of the plank. On a phone the caption remains
  // legible even when the drawing itself is scaled down.
  const comparison = node('div', 'pal-balance-check');
  const orange = node('b', 'pal-left-seat');
  const blue = node('b', 'pal-right-seat');
  comparison.append(blue, node('span', '', 'משקל × מרחק'), orange);
  function showBalance() {
    const measure = seesawMeasure(index, current);
    for (const [seat, weight, distance] of [[blue, measure.blue, measure.right], [orange, measure.orange, measure.left]]) {
      seat.dir = 'ltr';
      seat.textContent = weight + ' × ' + distance + ' = ' + (weight * distance);
    }
  }
  const status = node('output', 'pal-observation');
  status.setAttribute('aria-live', 'polite');
  const rounds = [{ request: 'invite', result: 'notice', initial: scene.initial ?? -1, target: scene.target }, ...followups[speaker]];
  let index = 0;
  let round = rounds[index];
  const step = node('span', 'pal-step');
  const next = node('button', 'pal-next');
  next.type = 'button';
  const lab = node('a', 'pal-lab', 'לניסוי במשקולות');
  lab.href = '#physics/lever-balance';
  lab.onclick = () => host.closest('dialog')?.close();
  const footer = host.closest('.pal-bench').querySelector('.pal-bench-foot');
  footer.prepend(next);
  if (speaker === 'nitza') footer.prepend(lab);
  const description = value => speaker === 'nitza' ? seesawState(index, value) : scene.states[value];
  function reached(value) {
    if (speaker !== 'nitza') return round.target === value;
    const { difference } = seesawMeasure(index, value);
    return index === 0 ? difference < 0 : difference === 0;
  }
  let current = round.initial;
  let shown = current,
    frame = 0,
    run = false,
    signaled = false,
    disposed = false;
  let range, pulse, words;

  function paint() {
    if (!disposed) drawEncounter(canvas, speaker, shown, index);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function moveActor(value, near) {
    const poses = ['./assets/crew-' + speaker + '.webp', './assets/crew-gestures/' + speaker + '.webp'];
    const source = poses[near ? 1 : 0];
    if (image.getAttribute('src') !== source) image.src = source;
    actor.style.setProperty('--actor-left', (speaker === 'nitza' ? 0 : Math.round(1 + value * 9)) + '%');
    actor.dataset.reached = String(near);
  }
  function stateText(text) {
    status.textContent = text;
    if (speaker === 'nitza') showBalance();
    canvas.setAttribute('aria-label', scene.title + ' · ' + text);
  }
  function explain(kind = round.result) {
    next.hidden = false;
    lab.hidden = index !== rounds.length - 1;
    onLine(kind, false);
    if (signaled) return;
    signaled = true;
    const voice = window.AstroVoice;
    if (!voice?.effect?.('encounter-' + speaker, true) && voice?.follow && !voice.active)
      voice.play(false, undefined, true);
  }
  function shift(value) {
    if (value === current) return;
    current = value;
    stateText(description(value));
    range.setAttribute('aria-valuetext', description(value));
    const arrived = reached(value);
    moveActor(arrived ? 1 : 0, arrived);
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
    else {
      next.hidden = true;
      lab.hidden = true;
      onLine(round.request, false);
    }
  }
  function transmit() {
    if (run) return;
    next.hidden = true;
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
    onLine(round.request, false);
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
  if (scene.states || scene.positions) {
    const label = node('label', 'pal-range-label', scene.control);
    range = node('input', 'pal-range');
    range.type = 'range';
    range.min = '0';
    range.max = String((scene.positions || scene.states.length) - 1);
    range.step = '1';
    range.dir = 'ltr';
    range.setAttribute('aria-label', scene.control);
    range.addEventListener('input', () => shift(Number(range.value)));
    label.append(range);
    controls.append(label);
    // The picture is a second pointer surface for the same keyboard-accessible slider.
    canvas.style.touchAction = 'none';
    function drag(event) {
      const rect = canvas.getBoundingClientRect();
      const value = encounterPointerValue(speaker, rect, event.clientX, event.clientY);
      range.value = String(Math.max(0, Math.min(Number(range.max), Math.round(value))));
      shift(Number(range.value));
    }
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const start = speaker === 'nitza' ? 0.62 : 0.34;
      if (event.button !== 0 || event.clientX < rect.left + rect.width * start) return;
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
        const success = index === 0 || round.target === i;
        moveActor((i + 1) / 3, success);
        if (!index) explain(i === 0 ? 'notice' : word.toLowerCase());
        else if (success) explain();
        else {
          next.hidden = true;
          onLine(round.request, false);
        }
      };
      words.append(b);
    });
    controls.append(words);
  }
  function startRound(i) {
    stop();
    index = i;
    round = rounds[i];
    current = shown = round.initial;
    signaled = false;
    moveActor(0, false);
    next.textContent = rounds[i + 1]?.label || 'מהתחלה';
    next.hidden = lab.hidden = true;
    comparison.hidden = index === 0;
    step.textContent = 'שלב ' + (i + 1) + ' מתוך ' + rounds.length;
    if (range) {
      range.value = String(current);
      range.setAttribute('aria-valuetext', description(current));
      stateText(description(current));
    } else if (words) {
      for (const btn of words.children) btn.setAttribute('aria-pressed', 'false');
      stateText('STAR · כוכב');
    } else stateText('שתי התחנות מחכות לאות');
    paint();
    onLine(round.request, Boolean(window.AstroVoice?.follow));
  }
  next.onclick = () => {
    startRound((index + 1) % rounds.length);
    (range || pulse || words.firstElementChild).focus({ preventScroll: true });
  };
  controls.append(status);
  stage.append(step);
  host.replaceChildren(stage, controls);
  if (speaker === 'nitza') host.append(comparison);
  startRound(0);
  const observer = new ResizeObserver(paint);
  observer.observe(canvas);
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
    next.remove();
    lab.remove();
    disposed = true;
    stop();
    observer.disconnect();
    reduced.removeEventListener('change', motionChanged);
  };
}
