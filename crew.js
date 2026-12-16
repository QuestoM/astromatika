// Shared by the hash-routed academy and the standalone math game.
// Only welcome and completion screens request an appearance. No timers or focus changes.
(() => {
  const pipGreeting = 'הצעיף שלי הגיע לפניי!';
  const members = {
    thinking: {
      id: 'kepler',
      name: 'פרופסור קפלר',
      guest: 'אורח',
      welcome: [
        'הטלסקופ שוב מסתכל עליי.',
        'כוכבים, לעמוד לפי הסדר. בערך.',
        'הגשתי לירח תלונה. הוא מלא.',
      ],
      complete: ['הממ. אפילו הטלסקופ התרשם.', 'רשמתי ביומן. בעיפרון חגיגי.', 'מי הזיז לי את הפסיק?'],
      cameo: ['מי חיבר את הטלסקופ לפעמון?', 'באתי לבדוק רעש. זה הייתי אני.'],
    },
    skills: {
      id: 'roni',
      name: 'רוני',
      guest: 'אורחת',
      welcome: ['שומעות אותי עד הירח?', 'הלו, ירח? זאת רוני!', 'קשר טוב. גם הנורה מסכימה.'],
      complete: ['נקלט! עד הירח ובחזרה.', 'הירח ביקש הדרן.', 'יש קשר. יש גם עוגייה?'],
      cameo: ['יש כאן קליטה גם בגרב?', 'חיפשתי אנטנה. מצאתי מזלג.'],
    },
    physics: {
      id: 'nitza',
      name: 'ניצה',
      guest: 'אורחת',
      welcome: ['אפשר למדוד גם הפתעה?', 'המאזניים שלי מוכנים. ואני יותר.'],
      complete: ['רשמתי! הפעם על הדף הנכון.', 'המדידה ניצחה את הניחוש.'],
      cameo: ['הבאתי מאזניים. מי הזמין משקולת?', 'לא זזתי. הרצפה עשתה ניסוי.'],
    },
    astronomy: {
      id: 'lyra',
      name: 'לירה',
      guest: 'אורחת',
      welcome: ['מישהו שלח לנו אור מהעבר.', 'כיוונתי את המחושים לשמיים.'],
      complete: ['עוד נקודת אור ביומן.', 'הטלסקופ מבקש חתימה.'],
      cameo: ['עקבּתי אחרי כוכב. זאת מנורה.', 'אפשר לראות מכאן אתמול?'],
    },
    classroom: {
      id: 'luma',
      name: 'לומה',
      guest: 'אורחת',
      welcome: ['מצאתי עלה בין דפי היומן.', 'ששש… הנבט פתח עלה.', 'היום הנבט גבוה מהעיפרון.'],
      complete: ['עוד תגלית למחברת העלים.', 'הנבט ואני מוחאים עלים.'],
      cameo: ['הבאתי עציץ. הוא התעקש לבוא.', 'המחברת שלי הצמיחה סימנייה.'],
    },
    english: {
      id: 'pip',
      name: 'פיפ',
      guest: 'אורח',
      welcome: ['Hello! גם הצעיף שלי מנופף.', pipGreeting, 'Hello מהתא של פיפ!'],
      complete: ['Hooray! הצעיף עושה סיבוב.', 'הצעיף שלי מוחא כפיים.'],
      cameo: ['הצעיף שלי נחת פה במקרה?', 'Hello! חיפשתי את המגפון שלי.'],
    },
  };
  Object.defineProperty(members, 'body', {value: members.physics});
  const sessionKey = 'astromatika.crew.visits.v1';
  const quietKey = 'astromatika.crew.quiet.v1';
  const safeMoments = new Set(['welcome', 'complete']);
  const empty = () => ({ turns: {}, gap: 0, guests: 0, last: null });
  let session = empty(),
    quiet = false;
  let pageId = '',
    appearances = new Map();
  try {
    const stored = JSON.parse(sessionStorage.getItem(sessionKey));
    if (
      stored?.turns &&
      typeof stored.turns === 'object' &&
      Number.isSafeInteger(stored.gap) &&
      Number.isSafeInteger(stored.guests)
    )
      session = stored;
  } catch {
    /* The crew also works in a memory-only session. */
  }
  try {
    quiet = localStorage.getItem(quietKey) === '1';
  } catch {}
  const liveSlots = new WeakMap();
  const applyQuiet = (value) => {
    quiet = value;
    document.documentElement.dataset.crewQuiet = String(quiet);
  };
  applyQuiet(quiet);
  function refreshQuiet(value) {
    applyQuiet(value);
    for (const slot of document.querySelectorAll('[data-crew-token]')) {
      const args = liveSlots.get(slot);
      if (args) show(slot, ...args);
    }
    window.dispatchEvent(new CustomEvent('academy-crew-quiet', { detail: { quiet } }));
  }
  const portrait = (area) =>
    Object.hasOwn(members, area) ? './assets/crew-' + members[area].id + '.webp' : '';

  function saveSession() {
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(session));
    } catch {}
  }
  function quietMode(value) {
    if (typeof value === 'boolean') {
      refreshQuiet(value);
      try {
        localStorage.setItem(quietKey, value ? '1' : '0');
      } catch {}
    }
    return quiet;
  }
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    try {
      const latest = JSON.parse(sessionStorage.getItem(sessionKey));
      if (latest?.turns && Number.isSafeInteger(latest.gap)) session = latest;
      refreshQuiet(localStorage.getItem(quietKey) === '1');
    } catch {}
  });
  window.addEventListener('storage', (e) => {
    if (e.key === quietKey) refreshQuiet(e.newValue === '1');
  });
  function enterRoute() {
    const next = location.pathname + location.search + location.hash;
    if (next !== pageId) {
      pageId = next;
      appearances.clear();
    }
    if (session.route !== next) {
      session.route = next;
      session.last = null;
      saveSession();
    }
    return next;
  }
  window.addEventListener('hashchange', enterRoute);
  window.addEventListener('pageshow', enterRoute);
  enterRoute();
  function select(area, moment, token) {
    if (session.last?.token === token && Object.hasOwn(members, session.last.speaker))
      return session.last;
    const previous = session.turns[area] || 0;
    let speaker = area,
      lineIndex = previous;
    if (previous > 0 && session.gap >= 4) {
      const others = Object.keys(members).filter((id) => id !== area);
      const familiar = others.filter((id) => session.turns[id] > 0);
      const candidates = familiar.length ? familiar : others;
      speaker = candidates[session.guests % candidates.length];
      lineIndex = session.guests;
      session.guests++;
      session.gap = 0;
    } else session.gap++;
    session.turns[area] = previous + 1;
    session.last = { token, speaker, lineIndex, moment };
    saveSession();
    return session.last;
  }
  function show(slot, area, moment, eventKey = '') {
    if (!slot || !Object.hasOwn(members, area) || !safeMoments.has(moment)) return;
    liveSlots.set(slot, [area, moment, eventKey]);
    const route = enterRoute();
    const token = [route, area, moment, eventKey].join('|');
    let appearance = appearances.get(token);
    if (!appearance && !quiet) {
      appearance = select(area, moment, token);
      appearances.set(token, appearance);
    }
    const speaker = quiet ? area : appearance.speaker;
    const member = members[speaker];
    if (slot.dataset.crewToken === token && slot.dataset.crewQuiet === String(quiet)) return;
    slot.dataset.crewToken = token;
    slot.dataset.crewQuiet = String(quiet);
    const wrapper = document.createElement('div');
    wrapper.className = 'crew-appearance';
    wrapper.dataset.speaker = member.id;
    wrapper.dataset.area = area;
    if (!quiet && speaker === area) wrapper.dataset.crewTurn = String(appearance.lineIndex);
    wrapper.dataset.moment = moment;
    wrapper.dataset.visit = area === speaker ? 'host' : 'guest';
    const img = document.createElement('img');
    img.className = 'crew-face';
    img.src = portrait(speaker);
    img.alt = '';
    img.width = 112;
    img.height = 112;
    const copy = document.createElement('div');
    copy.className = 'crew-copy';
    const name = document.createElement('b');
    const displayName = area === speaker ? member.name : member.guest + ' · ' + member.name;
    if (quiet) name.textContent = displayName;
    else {
      const talk = document.createElement('button');
      talk.type = 'button';
      talk.className = 'pal-name';
      talk.dataset.palOpen = member.id;
      talk.setAttribute('aria-haspopup', 'dialog');
      talk.setAttribute('aria-label', 'לשיחה עם ' + member.name);
      talk.textContent = displayName;
      name.append(talk);
    }
    copy.append(name);
    if (!quiet) {
      const lines = area === speaker ? member[moment] : member.cameo;
      const quote = document.createElement('span');
      // The language map keeps the same greeting when switching tabs.
      quote.textContent = member.id === 'pip' && slot.closest('[data-map="english"]')
        ? pipGreeting : lines[appearance.lineIndex % lines.length];
      copy.append(quote);
    }
    if (speaker !== area) {
      const host = document.createElement('img');
      host.className = 'crew-home-face';
      host.src = portrait(area);
      host.alt = '';
      host.width = 64;
      host.height = 64;
      wrapper.append(host);
    }
    wrapper.append(img, copy);
    slot.replaceChildren(wrapper);
  }
  globalThis.AstroCrew = Object.freeze({
    show,
    portrait,
    quietMode,
    name: (area) => (Object.hasOwn(members, area) ? members[area].name : ''),
  });
})();
