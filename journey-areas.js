import { cityStops } from './vocabulary-city.js';
// The painted landmarks are keyed by curriculum route, never by an array index.
// Percentages use the uncropped illustration as their coordinate system.
import { catalogDestination, tracks } from './catalog.js';
import { load } from './storage.js';
import { icon } from './icons.js';
import { secretSlot } from './secrets-catalog.js';

const landmarks = {
  thinking: {
    math: [77, 48, 'מתמטיקה', 'איזה מספר חסר בשורה? תגלי חוק, תזיזי משקולות ותפצחי גם משוואות.'],
    verbal: [22, 57, 'חשיבה מילולית', 'מילה אחת נעלמה מהסיפור. אספי רמזים וגלי מה היא יכולה להיות.'],
    expedition: [50, 70, 'מסע משולב', 'כבר ניסית את שני האיים? צאי למסע של 20 חידות עם מספרים, מילים ורמזים.'],
  },
  math: {
    reasoning: [80, 35, 'חשיבה מתמטית', 'ארבעה כוכבים של חידות. גלי מה חוזר בכל סדרה ומה תעשה מכונת המספרים.'],
    five: [76, 74, 'הדרך ל־5 יחידות', 'למי יש יתרון במרוץ? עקבי אחרי שתי נוסעות וגלי איך לתאר את נקודת המפגש במשוואה.'],
    times: [23, 72, 'לוח הכפל', 'כמה זה שבע כפול שמונה? אימון קצר בכל פעם, עם יותר חזרות על מה שעוד דורש מחשבה.'],
    'word-problems': [22, 31, 'בעיות מילוליות', 'כמה ציוד נכנס לסירה? עזרי לצוות לתכנן משלחת בעזרת חישוב.'],
  },
  verbal: {
    'word-relations': [77, 70, 'קשרים בין מילים', 'מפתח פותח מנעול. איזה זוג מילים מתחבר בדיוק באותה דרך?'],
    'word-detectives': [49, 32, 'מילים מתוך הקשר', 'גם כשממציאים מילה חדשה, המשפט שבו היא מופיעה יכול להסגיר את הפירוש שלה.'],
    'logic-clues': [22, 67, 'בלשי ההיגיון', 'מי הגיעה ראשונה? סדרי את העדויות ובדקי מה אפשר לדעת בוודאות.'],
  },
  skills: {
    'hebrew-morse': [76, 46, 'קוד מורס', 'צליל קצר, צליל ארוך. נסי לזהות את האות ששמעת ולשדר אותה בחזרה.'],
    'touch-typing': [25, 68, 'הקלדה עיוורת', 'הניחי אצבעות על המקלדת ותרגלי שורה קצרה. בסוף תוכלי להתאמן על המקשים שבלבלו אותך.'],
  },
  classroom: {
    time: [76, 58, 'שעון וזמן', 'את חוזרת מחוג, וחברה צריכה לצאת. כמה דקות באמת נשארו לכן לשחק יחד?'],
    measurement: [23, 58, 'מידות ויחידות', 'יש ליטר מיץ וכוסות קטנות. לכמה חברות הוא יספיק? נסי למדוד ולחלק.'],
  },
  english: {
    atlas: [76, 70, 'העיר של פיפ', 'מה מבקשים ממך בשער בית הספר? הקשיבי למשפט באנגלית ובחרי מה לעשות. בעיר מחכות לך ' + cityStops.length + ' תחנות.'],
    vocabulary: [49, 32, 'מילים באנגלית', 'מה אורזים בתיק לבית הספר? התאימי מילים לחפצים, ואז חפשי אותן במשפטים.'],
    instructions: [22, 73, 'שיחות והוראות', 'חברה מבקשת לשאול עט באנגלית. מה תעני לה? הקשיבי ובחרי את התגובה המתאימה.'],
  },
};

export function areaJourney({ area, subject, node, back, clue, lastId }) {
  const branches = area.id === 'thinking' && !subject;
  const key = branches ? area.id : (area.id === 'thinking' ? subject.id : area.id);
  const entries = branches ? [...area.subjects, { id: 'expedition', games: [{ track: 'expedition' }] }]
    : (subject ? subject.topics : area.subjects.flatMap(s => s.topics));
  const stops = entries.map((entry, i) => {
    const games = entry.games || entry.topics.flatMap(t => t.games);
    const game = games.find(g => g.track === lastId) || (entry.games ? games[0] : null);
    const track = game && tracks[game.track];
    const saved = track && load(track.storage);
    const status = track && track.summary(saved);
    const [x,y,name,description] = landmarks[key][entry.id];
    const href = catalogDestination(entry) || '#area/' + area.id + '/' + entry.id;
    const resume = status?.resume;
    const target = resume ? track.resumeHref?.(saved) || track.href : href;
    const progress = status?.done || resume ? status.label : '';
    return {x,y,name,description,href,target,progress,idx:i, cue:'map-pin-' + key + '-' + entry.id,
      track:entry.games && game.track, playing:resume && game.track === lastId,
      nextTrack: resume ? game.track : entry.games && game.track, resume};
  });
  const choice = stops.find(s=>s.playing) || stops.find(s=>s.resume) || stops[0];
  const markers = stops.map(stop => `<a class="st-card ja-pin" href="${stop.href}" ${stop.track ? 'data-track="'+stop.track+'"' : ''}
    style="--x:${stop.x}%;--y:${stop.y}%" data-pin="${stop.idx}" data-pin-cue="${stop.cue}" aria-describedby="ja-note-${stop.idx}">
    <span aria-hidden="true">${stop.idx+1}</span><b>${stop.name}</b></a>`).join('');
  const cards = stops.map(stop => `<section class="ja-brief" data-brief="${stop.idx}">
    <small>${stop.progress || (branches && stop.idx < 2 ? 'לבחירת משחק' : 'תחנה ' + (stop.idx + 1) + ' מתוך ' + stops.length)}</small>
    <h2>${stop.name}</h2>
    <p id="ja-note-${stop.idx}">${stop.description}</p>
    <a class="ja-play" href="${stop.target}" ${stop.nextTrack ? 'data-track="'+stop.nextTrack+'"' : ''}>${stop.resume ? 'להמשיך ב' + tracks[stop.nextTrack].title : branches && stop.idx < 2 ? 'למפת המשחקים' : 'למשחק'}${icon('left')}</a>
    </section>`).join('');
  return `<div class="journey-area" data-area="${area.id}" data-map="${key}" data-default="${choice.idx}">
    <header><h1>${node.title}</h1>${key === 'english' ? '<a class="ja-dialogue" href="#dialogue/en">קומיקס מדבר <span aria-hidden="true">←</span></a>' : ''}${back}</header>
    <div class="ja-layout">
      <div class="ja-scene">
        <img alt="" src="./assets/journeys/area-${key}.webp" decoding="async" fetchpriority="high">
        <nav class="st-grid" aria-label="בחירת תחנה">${markers}</nav>
        ${secretSlot(clue)}
      </div>
      <div class="ja-side">
        <div class="ja-crew" data-area-host="${area.id}"></div>
        ${cards}
      </div>
    </div>
    ${clue ? '<middot-invitation data-mid-slot="'+area.id+'" data-mid-context="enter" data-mid-return="#area/'+area.id+'"></middot-invitation>' : ''}
  </div>`;
}

export function mountAreaJourney(view) {
  const pins = [...view.querySelectorAll('[data-pin]')];
  const cards = [...view.querySelectorAll('[data-brief]')];
  function preview(index) {
    if (cards[index].hidden === false && pins[index].hasAttribute('aria-current')) return;
    pins.forEach((pin,i) => {
      if (i === index) pin.setAttribute('aria-current', 'location');
      else pin.removeAttribute('aria-current');
      cards[i].hidden = i !== index;
    });
  }
  // A pointer may already be above a pin when the map appears. Wait for
  // movement inside it and a short dwell before changing the page reading.
  let timer, hoverPin, pendingPin;
  function cancelReading() {
    clearTimeout(timer);
    pendingPin = undefined;
  }
  function readAfter(index, delay) {
    cancelReading();
    const pin = pins[index];
    pendingPin = pin;
    timer = setTimeout(() => {
      pendingPin = undefined;
      if (!view.isConnected || document.hidden || document.querySelector('dialog[open]') || cards[index].hidden) return;
      const voice = window.AstroVoice;
      voice?.setNarration({id:pin.dataset.pinCue, speaker:voice.speakerFor(view.dataset.area),
        text:cards[index].querySelector('p').textContent});
    }, delay);
  }
  preview(Number(view.dataset.default));
  pins.forEach((pin,i) => {
    pin.addEventListener('pointerenter',e => {
      if (e.pointerType === 'mouse' && !view.querySelector('.ja-play:focus-visible')) preview(i);
    });
    pin.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || hoverPin === pin || view.querySelector('.ja-play:focus-visible')) return;
      hoverPin = pin;
      readAfter(i, 450);
    });
    pin.addEventListener('pointerleave', () => {
      if (hoverPin === pin) hoverPin = undefined;
      if (pendingPin === pin && document.activeElement !== pin) cancelReading();
    });
    pin.addEventListener('focus', () => {
      preview(i);
      readAfter(i, 160);
    });
    pin.addEventListener('blur', () => {
      if (pendingPin === pin) cancelReading();
    });
    pin.addEventListener('keydown',event => {
      const step = {ArrowLeft:1,ArrowDown:1,ArrowRight:-1,ArrowUp:-1}[event.key];
      if (!step || event.metaKey || event.altKey || event.ctrlKey) return;
      event.preventDefault();
      pins[(i + step + pins.length) % pins.length].focus();
    });
  });
  return cancelReading;
}
