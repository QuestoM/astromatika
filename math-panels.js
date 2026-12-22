// The windows of the map: choosing a route and a stage on a planet, the badges,
// the flight journal and the door to the exam.
import { readEquation } from './math-speech.js';
import { deepMath } from './math-deep.js';
import { mathField } from './math-field.js';
import { escape, icon } from './math-drawing.js';
import { planetArt } from './math-flight.js';
import { allStages, draftKey, mostRecentDraft, questionNumber, routeProgress, stageNames, stagesDone } from './math-progress.js';

const planets = [
  {
    name: 'כוכב הסדרות', color: '#7751ba', tint: '#f0eafb', icon: 'trail', guide: 'sequence', topic: 'sequences',
    intro: 'בין המספרים מסתתר כלל. מצאי מה משתנה בכל קפיצה כדי לגלות את המספר החסר.',
    levels: ['קפיצות קבועות וכללים חוזרים', 'קפיצות משתנות וסדרות משולבות', 'רבעים וכללים בכמה צעדים'],
    example: '3, 7, 11, 15, ?',
    solution: 'בכל קפיצה מוסיפים 4. נבדוק שזה עובד גם בין 7 ל־11 וגם בין 11 ל־15. עוד קפיצה אחת תביא אותנו ל־19.',
    classic: ['גלי את החוק והשלימי את המספר החסר בסדרה.', '3, 7, 11, ?', 'world-violet'],
    field: ['שחזרי שידור שנקטע באנטנת האותות.', '5, 8, ?, 14', 'radio'],
  },
  {
    name: 'כוכב הפעולות', color: '#007f89', tint: '#dcf3f2', icon: 'spark', guide: 'operation', topic: 'operators',
    intro: 'סימן שלא ראית קודם יכול לייצג פעולה חדשה. פענחי את ההוראות שלו והציבי את המספרים במקום האותיות.',
    levels: ['היכרות עם סימנים והצבה', 'פעולות עם סוגריים ומספר חסר', 'שילוב פעולות ופענוח לאחור'],
    example: 'a ★ b = 2 × a + b\n4 ★ 3 = 2 × 4 + 3 = 11',
    solution: 'האות a מייצגת את המספר שמשמאל לכוכב, והאות b את המספר שמימינו. מכפילים את הראשון ב־2, ואז מוסיפים את השני.',
    classic: ['פענחי איזה חישוב מסתתר בסימן חדש.', '4 ★ 3 = ?', 'world-mint'],
    field: ['הפעילי פקודות וגלי מה יופיע על הצג בלוח הפיקוד.', '4 → +3 → ×2 → ?', 'bridge'],
  },
  {
    name: 'כוכב המכונות', color: '#9c6408', tint: '#fdf0d0', icon: 'machine', guide: 'machine', topic: 'machines',
    intro: 'מספר נכנס למכונה ומספר אחר יוצא. בדקי כמה זוגות כדי לגלות מה המכונה עושה בכל פעם.',
    levels: ['מגלות את פעולת המכונה', 'משלבות בין שתי פעולות', 'עובדות לאחור עם מספרים עשרוניים'],
    example: '2 → 7     3 → 10     5 → ?',
    solution: 'ננסה להכפיל ב־3 ולהוסיף 1. הכלל מתאים לשני הזוגות הראשונים. כשמכניסים 5, מקבלים 15 ועוד 1, כלומר 16.',
    classic: ['גלי את החוק לפי מה שנכנס למכונה ומה שיוצא.', '2 → 7   5 → ?', 'world-amber'],
    field: ['חשבי כמה דגימות יֵצאו ממכונת האריזה בבית המלאכה.', '1 → 4   3 → ?', 'supply-depot'],
  },
  {
    name: 'כוכב המסלולים', color: '#b24b7d', tint: '#fbe7f0', icon: 'route', guide: 'path', topic: 'routes',
    intro: 'בכל תחנה נפגשים שני מספרים. עקבי אחרי החצים כדי לגלות איך הם יוצרים את התחנה הבאה.',
    levels: ['קוראות חצים ומזהות קשרים', 'מוצאות תחנה חסרה לאורך המסלול', 'משלבות פעולות ומפענחות לאחור'],
    example: '8 + 3 = 11     11 + 4 = 15',
    solution: 'נניח שבכל מעבר מוסיפים לתחנה את המספר שמעל החץ. מתחילים ב־8 ומוסיפים 3. הגענו ל־11. מעל החץ הבא מופיע 4, ולכן מגיעים ל־15.',
    classic: ['עקבי אחרי החצים ומצאי את התחנה החסרה.', '8 → 11 → ?', 'world-blue'],
    field: ['נווטי את רכב הירח בין התחנות לאורך המסילה.', '8 → +3 → ?', 'mechanics-bench'],
  },
];
const count = value => Math.max(0, Math.floor(Number(value) || 0));

function openPanel(label, html, kind) {
  const dialog = document.createElement('dialog');
  dialog.className = 'astro-panel' + (kind ? ' is-' + kind : '');
  dialog.dir = 'rtl';
  dialog.setAttribute('aria-label', label);
  dialog.innerHTML = '<div class="ap-wrap"><button type="button" class="ap-close" aria-label="סגירת החלון" autofocus>' + icon('close', 18) + '</button>' + html + '</div>';
  document.body.append(dialog);
  dialog.querySelector('.ap-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.querySelector('.ap-world-banner, .ap-intro')?.prepend(document.createElement('academy-voice'));
  window.AstroVoice.setNarration({ id: 'math-panel-' + label, speaker: 'kepler', guideId: 'math-map',
    text: [label, dialog.querySelector('.ap-intro p')?.textContent].filter(Boolean).join('. ') }, dialog);
  dialog.addEventListener('close', () => window.AstroVoice.clearLayer(dialog), { once: true });
  dialog.showModal();
  return dialog;
}
const panelIntro = (art, title, description) =>
  `<div class="ap-intro"><span class="ap-intro-icon">${icon(art, 27)}</span><div><h2>${title}</h2><p>${description}</p></div></div>`;
const meter = (label, value, max) =>
  `<div class="ap-meter-line"><strong>${label}</strong><span>${value} מתוך ${max}</span></div><progress value="${value}" max="${max}" aria-label="${label}"></progress>`;

// ---- A planet ------------------------------------------------------------

function routeCard(course, title, [description, sample, art], progress, checked) {
  const done = progress.filter(Boolean).length;
  return `<label class="ap-course-card ap-course-${course}">
    <span class="ap-course-art" aria-hidden="true"><img src="./assets/${art}.webp" alt=""><bdi class="ap-course-sample" dir="ltr">${escape(sample)}</bdi></span>
    <input name="math-course" type="radio" data-course value="${course}" ${checked ? 'checked' : ''}
      aria-labelledby="course-${course}-title" aria-describedby="course-${course}-desc">
    <strong id="course-${course}-title">${title}</strong>
    <span class="ap-course-desc" id="course-${course}-desc">${description}</span>
    <span class="ap-course-done"><i aria-hidden="true">${progress.map(stage => `<b class="${stage ? 'is-done' : ''}"></b>`).join('')}</i>${done ? done + ' מתוך ' + progress.length + ' שלבים' : progress.length + ' שלבים'}</span>
  </label>`;
}

export function showWorld(world, stats, start) {
  const planet = planets[world];
  if (!planet) return;
  const station = mathField.stations[world];
  const startsInField = !!mostRecentDraft(stats, stats.lastMission, world)?.endsWith('-field');
  const dialog = openPanel(planet.name, `
    <div class="ap-world-banner" style="--world:${planet.color}">
      <img src="${planetArt[world]}" alt=""><h2>${planet.name}</h2>
      <button type="button" class="pal-orbit" data-pal-open="kepler" data-companion-topic="${planet.topic}" aria-label="להתבונן בכוכב עם קפלר" aria-haspopup="dialog">✧</button>
    </div>
    <form class="ap-body ap-route-body" data-step="routes">
      <fieldset class="ap-route-picker"><legend>בחרי מסלול</legend>
        <div class="ap-course-options">
          ${routeCard('classic', 'חידות הכוכב', planet.classic, routeProgress(stats, world, false), !startsInField)}
          ${routeCard('field', 'משימת שטח', planet.field, routeProgress(stats, world, true), startsInField)}
        </div>
      </fieldset>
      <section class="ap-route-stages">
        <h3 id="course-stages-title" tabindex="-1"></h3>
        <details class="ap-example"><summary>${icon('book', 17)}<span class="ap-show-example">ראי דוגמה</span><span class="ap-hide-example">חזרה לשלבים</span></summary><div data-example></div></details>
        <div class="ap-bands" role="group" aria-label="בחירת שלבים">
          <button type="button" data-band="0">שלבים <bdi>1–3</bdi></button>
          <button type="button" data-band="1">שלבים <bdi>4–6</bdi></button>
        </div>
        <div class="ap-levels"></div>
        <button type="button" class="ap-change-step" data-all-stages>לבחירת שלב אחר ←</button>
        <button type="button" class="ap-change-step" data-change-route>→ לבחירת מסלול</button>
      </section>
    </form>`, 'world');
  const form = dialog.querySelector('.ap-route-body');
  const picker = dialog.querySelector('.ap-route-picker');
  const fieldCourse = picker.querySelector('input[value="field"]');
  const example = dialog.querySelector('.ap-example');
  const examples = dialog.querySelector('[data-example]');
  const routeGuide = () => fieldCourse.checked ? 'math-field' : 'math-' + planet.guide;
  function updateStageTitle() {
    if (!dialog.open) return;
    dialog.querySelector('#course-stages-title').textContent = example.open
      ? 'דוגמה פתורה' : fieldCourse.checked ? 'שלבי משימת השטח' : 'שלבי חידות הכוכב';
  }
  example.addEventListener('toggle', () => {
    if (!dialog.open) return;
    updateStageTitle();
    if (example.open) narrateExample();
    else window.AstroVoice.setNarration({ id: routeGuide(), speaker: 'kepler' }, dialog);
  });
  function narrateExample() {
    const article = examples.querySelector('article');
    const text = [...article.children].map(element => readEquation(element.textContent)).join('. ');
    const shown = examples.querySelector('[data-demo][aria-pressed=true]')?.dataset.demo || 0;
    window.AstroVoice.setNarration({ id: ['math-demo', world, fieldCourse.checked, shown].join('-'), text, guideId: routeGuide(), speaker: 'kepler' }, dialog);
  }
  function renderExample(lesson) {
    examples.querySelector('article').innerHTML = `<p class="ap-world-desc">${lesson.intro || lesson.prompt}</p><bdi dir="ltr">${lesson.example}</bdi><p>${lesson.solution}</p>`;
  }
  examples.addEventListener('click', event => {
    const button = event.target.closest('[data-demo]');
    if (!button) return;
    for (const item of examples.querySelectorAll('[data-demo]')) item.setAttribute('aria-pressed', item === button);
    renderExample(deepMath.lesson(world, fieldCourse.checked, Number(button.dataset.demo)));
    narrateExample();
  });
  function renderLevels(band) {
    const field = fieldCourse.checked, info = field ? station : planet;
    const extra = deepMath.courses[world][Number(field)];
    const chapters = [...info.levels, ...extra.map(stage => stage.name)];
    updateStageTitle();
    const keys = chapters.map((_, level) => draftKey(world, level, 'practice', field));
    const saved = keys.filter(key => stats.drafts[key]).sort((a, b) =>
      stats.drafts[b].updatedAt - stats.drafts[a].updatedAt || Number(b === stats.lastMission) - Number(a === stats.lastMission))[0];
    const next = saved || keys.find(key => !stats.completed[key]) || keys[0];
    const page = band ?? Math.floor(keys.indexOf(next) / 3);
    for (const button of dialog.querySelectorAll('[data-band]')) button.setAttribute('aria-pressed', Number(button.dataset.band) === page);
    const shown = Math.max(0, keys.indexOf(next) - 3);
    const demos = extra.map((item, i) => `<button type="button" data-demo="${i + 3}" aria-pressed="${i === shown}" aria-label="שלב ${i + 4}, ${item.name}">שלב ${i + 4}</button>`).join('');
    examples.innerHTML = (page ? '<div class="ap-demos" role="group" aria-label="בחרי דוגמה">' + demos + '</div>' : '') + '<article aria-live="polite"></article>';
    renderExample(page ? extra[shown] : info);
    dialog.querySelector('.ap-levels').innerHTML = chapters.slice(3 * page, 3 * page + 3).map((description, i) => {
      const level = 3 * page + i, key = keys[level];
      const done = !!stats.completed[key], unfinished = stats.drafts[key];
      const state = unfinished ? 'חידה ' + questionNumber(unfinished) + ' מתוך 5' : done ? 'הושלם' : '';
      const play = unfinished ? 'המשיכי' : done ? 'שחקי שוב' : 'שחקי';
      return `<button type="button" data-level="${level}" class="ap-level"${key === next ? ' data-recommended' : ''}>
        <span class="ap-step${done ? ' ap-done' : ''}">${done ? icon('check', 18) : level + 1}</span>
        <span class="ap-play-mark" aria-hidden="true">▶︎</span>
        <span class="ap-level-copy"><strong><span class="ap-launch-verb">${play} · </span>${stageNames[level]}</strong>
        <small>${description}</small></span><span class="ap-level-tail"><small>${state}</small>${icon('back', 16)}</span></button>`;
    }).join('');
  }
  for (const button of dialog.querySelectorAll('[data-band]')) button.addEventListener('click', () => renderLevels(Number(button.dataset.band)));
  picker.addEventListener('change', () => {
    example.open = false;
    renderLevels();
    window.AstroVoice.setNarration({ id: routeGuide(), speaker: 'kepler' }, dialog);
  });
  dialog.querySelector('[data-all-stages]').addEventListener('click', () => {
    form.dataset.step = 'chapters';
    dialog.querySelector('#course-stages-title').focus({ preventScroll: true });
    window.AstroVoice.setNarration({ id: routeGuide(), speaker: 'kepler' }, dialog);
  });
  dialog.querySelector('[data-change-route]').addEventListener('click', () => {
    example.open = false;
    form.dataset.step = 'routes';
    renderLevels();
    picker.querySelector(':checked').focus({ preventScroll: true });
    window.AstroVoice.setNarration({ id: 'math-routes-' + planet.guide, speaker: 'kepler' }, dialog);
  });
  dialog.querySelector('.ap-levels').addEventListener('click', event => {
    const button = event.target.closest('[data-level]');
    if (!button) return;
    const field = fieldCourse.checked;
    dialog.close();
    start(Number(button.dataset.level), field);
  });
  renderLevels();
  window.AstroVoice.setNarration({ id: 'math-routes-' + planet.guide, guideId: 'math-map', speaker: 'kepler' }, dialog);
}

// ---- Badges, journal, exam -----------------------------------------------

export function badgeList(stats) {
  const explored = world => [0, 1, 2].every(level => stats.completed[draftKey(world, level, 'practice')]);
  return [
    { name: 'המראה ראשונה', desc: 'השלימי משימה אחת', icon: 'rocket', color: '#b3521c', tint: '#fff0da', done: count(stats.missions) > 0 },
    ...planets.map((planet, i) => ({ name: planet.name, desc: 'סיימי את שלבים 1 עד 3 בחידות הכוכב', icon: planet.icon, color: planet.color, tint: planet.tint, done: explored(i) })),
    { name: 'טיסת מבחן', desc: 'סיימי טיסת מבחן אחת', icon: 'exam', color: '#4868b8', tint: '#e9edff', done: count(stats.exams) > 0 },
  ];
}
export function showBadges(stats) {
  const badges = badgeList(stats), earned = badges.filter(badge => badge.done).length;
  const cards = badges.map(badge => `<li class="ap-badge${badge.done ? ' ap-earned' : ''}" style="--patch:${badge.color};--patch-bg:${badge.tint}">
    <span class="ap-medallion">${icon(badge.icon, 30)}</span><div><strong>${badge.name}</strong><small>${badge.done ? 'התג שלך!' : badge.desc}</small></div>${badge.done ? '<span class="ap-awarded">' + icon('check', 14) + '</span>' : ''}</li>`).join('');
  openPanel('אוסף התגים', '<div class="ap-body">' + panelIntro('medal', 'אוסף התגים שלך', 'כל תג הוא מזכרת ממשימה שפיצחת בדרך.') +
    meter('תגים שנאספו', earned, badges.length) + '<ul class="ap-badges">' + cards + '</ul></div>', 'badges');
}

export function showPilot(stats, toggleSound, savedWhere) {
  const fact = (value, label) => '<div><b>' + count(value).toLocaleString('he-IL') + '</b><small>' + label + '</small></div>';
  const dialog = openPanel('יומן הטיסה שלך', '<div class="ap-body">' + panelIntro('pilot', 'יומן הטיסה שלך', 'כאן תוכלי לראות כמה רחוק הגעת במסע.') +
    '<div class="ap-stats">' + fact(stats.xp, 'נקודות ניסיון') + fact(stats.missions, 'משימות שהושלמו') + fact(stats.exams, 'טיסות מבחן') + '</div>' +
    meter('שלבים שהשלמת', stagesDone(stats), allStages().length) +
    `<button type="button" class="ap-sound" role="switch" aria-checked="${!!stats.sound}">${icon('sound', 21)}<span>צלילי משחק</span><i aria-hidden="true"></i></button><p class="ap-save-note">${savedWhere}</p></div>`);
  const sound = dialog.querySelector('.ap-sound');
  sound.addEventListener('click', () => sound.setAttribute('aria-checked', String(!!toggleSound())));
}

export function showExam(start, question) {
  const dialog = openPanel('טיסת מבחן', '<div class="ap-body">' +
    panelIntro('exam', 'טיסת מבחן', 'בחרי תשובה בכל אחת משמונה החידות.') +
    '<ul class="ap-rules"><li>שתי חידות מכל כוכב, משלבים&nbsp;2&nbsp;ו־3.</li><li>אין שעון ואין רמזים.</li><li>בסוף תראי את התשובות ואת דרך הפתרון.</li></ul>' +
    `<button type="button" class="ap-primary">${icon('rocket', 19)}${question ? 'המשיכי מחידה ' + question : 'התחילי'}</button></div>`);
  dialog.querySelector('.ap-primary').addEventListener('click', () => {
    dialog.close();
    start();
  });
}
