import { cityStops } from './vocabulary-city.js';
import { homeFeatureVoiceLines } from './home-worlds.js';
import { club } from './mind-prompts.js';
// The painted landmarks are keyed by curriculum route, never by an array index.
// Percentages use the uncropped illustration as their coordinate system.
import { catalogDestination, tracks } from './catalog.js';
import { load } from './storage.js';
import { dialogueKey, getBookmark } from './dialogue-progress.js';
import { editions, labels as languages, image, shelfCue } from './dialogue-catalog.js';
import { icon } from './icons.js';
import { secretSlot } from './secrets-catalog.js';

const landmarks = {
  thinking: {
    math: [77, 48, 'מתמטיקה', 'איזה מספר חסר בשורה? תגלי חוק, תזיזי משקולות ותפצחי גם משוואות.'],
    verbal: [22, 57, 'חשיבה מילולית', 'מילה אחת נעלמה מהסיפור. אספי רמזים וגלי מה היא יכולה להיות.'],
    visual: [50, 22, 'מועדון החידות', club['map-pin-thinking-visual']],
    expedition: [50, 78, 'מסע משולב', club['map-pin-thinking-expedition']],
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
    programming:[50,76,'הרובוט של רוני',homeFeatureVoiceLines.find(line=>line.id==='map-pin-skills-programming').text],
    'hebrew-morse': [76, 46, 'קוד מורס', 'צליל קצר, צליל ארוך. נסי לזהות את האות ששמעת ולשדר אותה בחזרה.'],
    'touch-typing': [25, 68, 'הקלדה עיוורת', 'הניחי אצבעות על המקלדת ותרגלי שורה קצרה. בסוף תוכלי להתאמן על המקשים שבלבלו אותך.'],
  },
  classroom: {
    shopping:[50,23,'שוק השכונה',homeFeatureVoiceLines.find(line=>line.id==='map-pin-classroom-shopping').text],
    time: [76, 58, 'שעון וזמן', 'את חוזרת מחוג, וחברה צריכה לצאת. כמה דקות באמת נשארו לכן לשחק יחד?'],
    measurement: [23, 58, 'מידות ויחידות', 'יש ליטר מיץ וכוסות קטנות. לכמה חברות הוא יספיק? נסי למדוד ולחלק.'],
  },
  english: {
    atlas: [80, 75, 'העיר של פיפ', 'מה מבקשים ממך בשער בית הספר? הקשיבי למשפט באנגלית ובחרי מה לעשות. בעיר מחכות לך ' + cityStops.length + ' תחנות.'],
    vocabulary: [50, 59, 'מילים באנגלית', 'מה אורזים בתיק לבית הספר? התאימי מילים לחפצים, ואז חפשי אותן במשפטים.'],
    instructions: [20, 75, 'שיחות והוראות', 'חברה מבקשת לשאול עט באנגלית. מה תעני לה? הקשיבי ובחרי את התגובה המתאימה.'],
  },
};

function tabKey() {
  return 'astromatika.languages.tab.' + (window.AstroAccounts?.scope?.() || 'guest');
}

function languageStops(lang, activity, records) {
  const label = languages[lang];
  const shelves = ['mixed','only'].map(mode => {
    const mixed = mode === 'mixed';
    const href = '#dialogue/' + lang + (mixed ? '/mixed' : '');
    const books = editions(mode).map(({id, he:title, cover, pages}) => {
      const {page, seen} = getBookmark(lang, id);
      const complete = page === seen.length && page === pages;
      return {id, title, cover, page, at: !complete && seen.length ? records?.[lang + '-' + id]?.at : 0};
    });
    const narration = shelfCue(lang,mode);
    const last = books.filter(b => b.at).sort((a,b) => b.at - a.at)[0];
    return {
      x: mixed ? 74 : 26, y: lang === 'it' ? 52 : 27,
      name: (mixed ? 'עברית ו' : 'רק ') + label,
      description: narration.text,
      href, target: last ? '#dialogue/' + lang + '/' + last.id + '/' + last.page : href,
      action: last ? 'להמשיך ב״' + last.title + '״' : 'לכל הספרים',
      progress: last ? 'קומיקס מדבר · עמוד ' + last.page : 'קומיקס מדבר',
      cue: narration.id,
      mode, books, last,
    };
  });
  return [...shelves, ...(lang === 'en' ? activity : [])];
}

function pinContent(stop) {
  if (!stop.mode) return '<span aria-hidden="true">' + (stop.idx + 1) + '</span>';
  const covers = stop.books.slice(0,3).map(book =>
    `<img alt="" src="${image(book.id,book.cover)}" decoding="async">`).join('');
  return `<i class="ja-covers" aria-hidden="true">${covers}<em class="ja-book-count">${stop.books.length}</em></i>`;
}

function stations(stops, branches) {
  stops.forEach((s,i) => { s.idx = i; });
  const recent = stops.filter(s => s.last).sort((a,b) => b.last.at - a.last.at)[0];
  const choice = recent || stops.find(s=>s.playing) || stops.find(s=>s.resume) || stops[0];
  const markers = stops.map(stop => `<a class="st-card ja-pin" href="${stop.href}" ${stop.track ? 'data-track="'+stop.track+'"' : ''}
    ${stop.mode ? 'data-shelf="'+stop.mode+'" aria-label="קומיקס מדבר, '+stop.name+', '+stop.books.length+' ספרים"' : ''}
    style="--x:${stop.x}%;--y:${stop.y}%" data-pin="${stop.idx}" data-pin-cue="${stop.cue}" aria-describedby="ja-note-${stop.idx}">
    ${pinContent(stop)}<b>${stop.name}</b></a>`).join('');
  const cards = stops.map(stop => `<section class="ja-brief" data-brief="${stop.idx}" ${stop !== choice ? 'hidden' : ''}>
    <small>${stop.progress || (branches && stop.idx < 2 ? 'לבחירת משחק' : 'תחנה ' + (stop.idx + 1) + ' מתוך ' + stops.length)}</small>
    <h2${stop.last ? ' data-book-page="'+stop.last.page+'"' : ''}>${stop.name}</h2>
    <p id="ja-note-${stop.idx}">${stop.description}</p>
    <a class="ja-play" href="${stop.target}" ${stop.nextTrack ? 'data-track="'+stop.nextTrack+'"' : ''}
      ${stop.last ? 'data-resume-book="'+stop.last.id+'"' : ''}>${stop.action || (stop.resume ? 'להמשיך ב' + tracks[stop.nextTrack].title : branches && stop.idx < 2 ? 'למפת המשחקים' : 'למשחק')}${icon('left')}</a>
    </section>`).join('');
  return {markers, cards, selected: choice.idx, at: recent?.last.at || 0};
}

function languageMap(stops) {
  const records = load(dialogueKey).books;
  const en = stations(languageStops('en', stops, records));
  const it = stations(languageStops('it', stops, records));
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(tabKey())); } catch {}
  const lang = saved?.at >= Math.max(en.at, it.at) && Object.hasOwn(languages,saved.lang)
    ? saved.lang : it.at > en.at ? 'it' : 'en';
  const other = lang === 'en' ? it : en;
  const tabs = `<div role="tablist" aria-label="שפת המפה" class="ja-tabs">
      ${Object.entries(languages).map(([id,name]) => `<button type="button" role="tab" data-map-lang="${id}" id="ja-tab-${id}"
        aria-selected="${lang === id}" aria-controls="ja-places" tabindex="${lang === id ? 0 : -1}">${name}</button>`).join('')}
    </div>`;
  return {
    ...(lang === 'en' ? en : it), lang, tabs,
    alternate: `<template data-default="${other.selected}">${other.markers}${other.cards}</template>`
  };
}

export function areaJourney({ area, subject, node, back, clue, lastId }) {
  const branches = area.id === 'thinking' && !subject;
  const key = branches ? area.id : (area.id === 'thinking' ? subject.id : area.id);
  const entries = branches ? [...area.subjects, { id: 'expedition', games: [{ track: 'expedition' }] }]
    : (subject ? subject.topics : area.subjects.flatMap(s => s.topics));
  const stops = entries.map(entry => {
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
    return {x,y,name,description,href,target,progress,cue:'map-pin-' + key + '-' + entry.id,
      track:entry.games && game.track, playing:resume && game.track === lastId,
      nextTrack: resume ? game.track : entry.games && game.track, resume};
  });
  const {markers, cards, selected, lang, tabs, alternate} = key === 'english' ? languageMap(stops) : stations(stops, branches);
  return `<div class="journey-area" data-area="${area.id}" data-map="${key}" data-default="${selected}" ${lang ? 'data-language="'+lang+'"' : ''}>
    <header><h1>${node.title}</h1>${tabs || ''}${back}</header>
    <div class="ja-layout" ${lang ? 'id="ja-places" role="tabpanel" aria-labelledby="ja-tab-'+lang+'"' : ''}>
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
    ${alternate || ''}
    ${clue ? '<middot-invitation data-mid-slot="'+area.id+'" data-mid-context="enter" data-mid-return="#area/'+area.id+'"></middot-invitation>' : ''}
  </div>`;
}

export function mountAreaJourney(view) {
  const tabs = [...view.querySelectorAll('[data-map-lang]')];
  if (!tabs.length) return mountPins(view);

  const grid = view.querySelector('.st-grid');
  const side = view.querySelector('.ja-side');
  const panel = view.querySelector('.ja-layout');
  const alternate = view.querySelector('template');
  let dispose = mountPins(view);
  function choose(tab) {
    const lang = tab.dataset.mapLang;
    if (view.dataset.language === lang) return;
    dispose();
    // Swap just the landmarks. Pip, the clue and the invitation stay mounted.
    const previous = [...view.querySelectorAll('.ja-pin, .ja-brief')];
    grid.append(...alternate.content.querySelectorAll('.ja-pin'));
    side.append(...alternate.content.querySelectorAll('.ja-brief'));
    alternate.content.replaceChildren(...previous);
    [view.dataset.default, alternate.dataset.default] = [alternate.dataset.default, view.dataset.default];
    view.dataset.language = lang;
    panel.setAttribute('aria-labelledby',tab.id);
    tabs.forEach(button => {
      button.setAttribute('aria-selected', String(tab === button));
      button.tabIndex = tab === button ? 0 : -1;
    });
    try { sessionStorage.setItem(tabKey(), JSON.stringify({lang, at:Date.now()})); } catch {}
    dispose = mountPins(view, true);
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener('click', () => choose(tab));
    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const next = {ArrowLeft: 1-i, ArrowRight: 1-i, Home: 0, End: 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      choose(tabs[next]);
      tabs[next].focus();
    });
  });
  return () => dispose();
}

function mountPins(view, switched = false) {
  const controller = new AbortController();
  const options = {signal: controller.signal};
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
  if (switched) readAfter(Number(view.dataset.default), 160);
  pins.forEach((pin,i) => {
    pin.addEventListener('pointerenter',e => {
      if (e.pointerType === 'mouse' && !view.querySelector('.ja-play:focus-visible')) preview(i);
    }, options);
    pin.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || hoverPin === pin || view.querySelector('.ja-play:focus-visible')) return;
      hoverPin = pin;
      readAfter(i, 450);
    }, options);
    pin.addEventListener('pointerleave', () => {
      if (hoverPin === pin) hoverPin = undefined;
      if (pendingPin === pin && document.activeElement !== pin) cancelReading();
    }, options);
    pin.addEventListener('focus', () => {
      preview(i);
      readAfter(i, 160);
    }, options);
    pin.addEventListener('blur', () => {
      if (pendingPin === pin) cancelReading();
    }, options);
    pin.addEventListener('keydown',event => {
      const step = {ArrowLeft:1,ArrowDown:1,ArrowRight:-1,ArrowUp:-1}[event.key];
      if (!step || event.metaKey || event.altKey || event.ctrlKey) return;
      event.preventDefault();
      pins[(i + step + pins.length) % pins.length].focus();
    }, options);
  });
  return () => { cancelReading(); controller.abort(); };
}
