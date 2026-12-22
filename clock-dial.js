import { readResearch } from './research-engine.js';

// This practice dial uses the same minute count and hand positions as the scored clock questions.
export const clockStops = [
  { id:'hour', title:'כשהמחוג עובר את 12', start:530, target:540,
    prompt:'עכשיו 08:50 בבוקר. הקצר מתקרב ל־9 והארוך על 10. קדמי את השעון בחמש דקות בכל לחיצה, עד שהארוך יגיע ל־12.',
    result:'עשר דקות עברו. הארוך הגיע ל־12 בדיוק כשהקצר הגיע ל־9. עכשיו תשע בבוקר.' },
  { id:'bus', title:'האוטובוס לחוג', start:465, target:490,
    prompt:'האוטובוס יצא ב־07:45. הנסיעה אורכת 25 דקות. הזיזי את המחוגים לשעת ההגעה.',
    result:'מ־07:45 עד שמונה עברה רבע שעה. עוד עשר דקות הביאו את האוטובוס לתחנה ב־08:10.' },
  { id:'bakery', title:'מתי נכנס הלחם לתנור?', start:610, target:595,
    prompt:'הטיימר במאפייה צלצל ב־10:10. הלחם נאפה רבע שעה. החזירי את המחוגים לרגע שבו נכנס לתנור.',
    result:'עשר דקות אחורה הביאו אותנו לשעה עשר. עוד חמש דקות אחורה, והלחם נכנס לתנור ב־09:55.' },
  { id:'shadow', title:'שתי תמונות של צל', start:715, target:745,
    prompt:'הצילום הראשון של הצל צולם ב־11:55 בבוקר. התמונה הבאה תצולם כעבור חצי שעה. כווני את השעון לצילום השני.',
    result:'אחרי חמש דקות הגיעה שעת הצהריים. נשארו עוד עשרים וחמש דקות עד לצילום השני, בשעה 12:25.' }
];

const feedback = {
  early:'השעה שבחרת מוקדמת מדי. קדמי את הארוך במספר אחד ובדקי כמה דקות הוספת.',
  late:'השעה שבחרת מאוחרת מדי. החזירי את הארוך במספר אחד ובדקי כמה דקות הורדת.',
};
export const clockDialVoices = [
  ...clockStops.flatMap(stop => ['prompt','result'].map(phase=>({
    id:'clock-dial-'+stop.id+'-'+phase, speaker:'luma', text:stop[phase]
  }))),
  ...Object.entries(feedback).map(([kind,text])=>({id:'clock-dial-'+kind,speaker:'luma',text}))
];

function handsDescription(hour, minute) {
  const position = minute ? 'בין ' + hour + ' ל־' + (hour % 12 + 1) : 'על ' + hour;
  return 'המחוג הקצר ' + position + ', המחוג הארוך על ' + (minute / 5 || 12);
}

export function clockFace(minutes) {
  if (!Number.isInteger(minutes)) return '';
  const hour = Math.floor(minutes / 60) % 12 || 12;
  const minute = minutes % 60;
  const numbers = Array.from({length: 12}, (_, i) =>
    '<span style="--angle:' + (30 * i) + 'deg">' + (i || 12) + '</span>').join('');
  return '<div class="rq-dial" role="img" aria-label="' + handsDescription(hour, minute) + '">' + numbers +
    '<i style="--hand:' + (30 * hour + minute / 2) + 'deg"></i><i class="minute" style="--hand:' +
    (6 * minute) + 'deg"></i></div>';
}

const time = minutes => [Math.floor(minutes / 60), minutes % 60]
  .map(value => String(value).padStart(2, '0')).join(':');
const timeInText = text => text.replace(/\d\d:\d\d/g, value => '<bdi dir="ltr">' + value + '</bdi>');
const button = (id, text, extra = '') =>
  '<button type="button" data-dial="' + id + '" ' + extra + '>' + text + '</button>';

export function mountClockDial(root, api) {
  const saved = api.load()?.clockDial;
  const requested = api.path[1] || saved?.id;
  let index = Math.max(0, clockStops.findIndex(stop => stop.id === requested));
  let stop = clockStops[index];
  const valid = value => Number.isInteger(value) && value % 5 === 0 && Math.abs(value - stop.start) <= 60;
  const restored = saved?.id === stop.id && valid(saved.minute);
  let minute = restored ? saved.minute : stop.start;
  const outcome = () => minute === stop.target ? 'result' : minute < stop.target ? 'early' : 'late';
  let phase = restored && saved.phase === outcome() ? saved.phase : 'prompt';
  root.classList.add('rq-host');
  api.setHeaderActions?.([]);
  // Movable hands follow a finger in the same five-minute steps as the buttons.
  let dragging = null;

  function controls() {
    if (phase !== 'result') {
      return button('forward', '5 דקות קדימה', valid(minute + 5) ? '' : 'disabled') +
        button('back', '5 דקות אחורה', valid(minute - 5) ? '' : 'disabled') +
        button('check', 'בדיקת השעה', 'class="cd-primary"');
    }
    if (index === clockStops.length - 1) {
      return '<a class="cd-primary" href="#class-clock">לסיבוב החידות</a>' +
        button('restart', 'להתחיל מהתחלה');
    }
    return button('next', 'למשימה הבאה', 'class="cd-primary"') + button('again', 'לנסות שוב');
  }

  function render(focus) {
    const done = phase === 'result';
    const guided = index === 0;
    const clue = feedback[phase];
    const readout = guided || done || clue ? '<output dir="ltr">' + time(minute) + '</output>' : '';
    root.innerHTML = '<section class="rq-app cd-room" dir="rtl">' +
      '<header class="rq-head"><h1>השעון של לומה</h1><a href="#class-clock">חזרה לשעון השיגור</a></header>' +
      '<div class="cd-studio"><div class="cd-model"' + (done ? '' : ' data-movable') + '>' + clockFace(minute) + readout + '</div>' +
      '<article><small>' + (guided ? 'עם לומה' : 'בעצמך') + ' · ' + (index + 1) + ' מתוך ' + clockStops.length +
      '</small><h2 tabindex="-1">' + stop.title + '</h2><p class="cd-task">' +
      timeInText(done ? stop.result : stop.prompt) + '</p>' +
      (clue ? '<p class="cd-clue" role="status">' + clue + '</p>' :
        done ? '' : '<p class="cd-tip">אפשר גם לגרור את המחוג הארוך.</p>') + '</article></div>' +
      '<footer class="cd-controls">' + controls() + '</footer></section>';

    const id = 'clock-dial-' + (clue ? phase : stop.id + '-' + phase);
    api.setNarration?.({...clockDialVoices.find(line => line.id === id)});
    if (focus) {
      const control = root.querySelector('[data-dial="' + focus + '"]:not(:disabled)');
      if (control) control.setAttribute('aria-description', root.querySelector('.rq-dial').getAttribute('aria-label'));
      (control || root.querySelector('h2')).focus({preventScroll: true});
    }
  }

  function click(event) {
    const control = event.target.closest('[data-dial]');
    if (!control || control.disabled) return;
    const action = control.dataset.dial;
    let focus = 'heading';
    if (action === 'forward' || action === 'back') {
      const next = minute + (action === 'forward' ? 5 : -5);
      if (!valid(next)) return;
      minute = next;
      phase = 'prompt';
      focus = action;
    } else if (action === 'check') {
      phase = outcome();
    } else {
      if (action === 'next') index++;
      if (action === 'restart') index = 0;
      stop = clockStops[index];
      minute = stop.start;
      phase = 'prompt';
    }
    keep();
    render(focus);
  }

  function keep() {
    const finished = index === clockStops.length - 1 && phase === 'result';
    const checkpoint = {id: stop.id, minute, phase, finished, at: Date.now()};
    const remember = () => api.save({...readResearch(api.load()), clockDial: checkpoint});
    if (navigator.locks?.request) navigator.locks.request('astromatika-research-save', remember);
    else remember();
    if (api.path[1]) history.replaceState(history.state, '', '#class-clock/dial');
  }

  function follow(event) {
    const dial = root.querySelector('.rq-dial');
    const face = dial.getBoundingClientRect();
    const x = event.clientX - face.left - face.width / 2, y = event.clientY - face.top - face.height / 2;
    // Near the centre a tiny movement would throw the hand to the other side.
    if (Math.hypot(x, y) < face.width * .1) return;
    const pointed = Math.round(Math.atan2(x, -y) / (Math.PI / 6)) * 5;
    // Take the short way round, so passing 12 also moves the hour.
    const step = ((pointed - minute % 60) % 60 + 90) % 60 - 30;
    const next = Math.max(stop.start - 60, Math.min(stop.start + 60, minute + step));
    if (next === minute) return;
    minute = next;
    const [hour, long] = dial.querySelectorAll('i');
    hour.style.setProperty('--hand', minute / 2 + 'deg');
    long.style.setProperty('--hand', 6 * (minute % 60) + 'deg');
    const readout = root.querySelector('.cd-model output');
    if (readout) readout.textContent = time(minute);
  }
  function grab(event) {
    if (!event.isPrimary || event.button || !event.target.closest('.cd-model[data-movable] .rq-dial')) return;
    event.preventDefault();
    dragging = { id: event.pointerId, from: minute };
    root.querySelector('.cd-model').dataset.dragging = '';
    root.setPointerCapture?.(event.pointerId);
    follow(event);
  }
  function drag(event) {
    if (dragging?.id === event.pointerId) follow(event);
  }
  function release(event) {
    if (dragging?.id !== event.pointerId) return;
    const moved = dragging.from !== minute;
    dragging = null;
    delete root.querySelector('.cd-model')?.dataset.dragging;
    if (!moved) return;
    phase = 'prompt';
    keep();
    render('check');
  }
  const listeners = { click, pointerdown: grab, pointermove: drag, pointerup: release, pointercancel: release };
  for (const [name, listener] of Object.entries(listeners)) root.addEventListener(name, listener);
  render();
  return () => {
    for (const [name, listener] of Object.entries(listeners)) root.removeEventListener(name, listener);
    root.classList.remove('rq-host');
  };
}
