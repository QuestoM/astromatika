import { feelingCases } from './feelings-cases.js';
import {
  feelings, feelingsGroups, feelingsGuideLines, observations,
  observationPrompt, interpretationPrompt, reflectionCue,
} from './feelings-narration.js';
import { prepareDoors } from './knowledge-doors.js';
import { completedFeelings, completeFeeling } from './knowledge-progress.js';
import { escapeHtml as escape, prose } from './knowledge-prose.js';
import { restPointer } from './knowledge-style.js';

const recordings = new Map(feelingsGuideLines.map(line => [line.id, line]));
const stages = ['cover', 'observe', 'lens', 'emotion', 'respond', 'reflect'];
const draw = (box, path) => '<svg viewBox="0 0 ' + box + '" aria-hidden="true" focusable="false"><path d="' + path + '"/></svg>';
const steps = [
  { name:'אירוע', about:'מה אפשר היה לראות או לשמוע',
    icon:draw('24 24', 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z') },
  { name:'פירוש', about:'מה אפשר לחשוב על זה',
    icon:draw('24 24', 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM15 15l6 6M6.5 9A4 4 0 0 1 10 6.5') },
  { name:'רגש', about:'מה מרגישים עם המחשבה הזאת',
    icon:draw('24 24', 'M12 20C5 15 3 12 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 12 19 15 12 20z') },
  { name:'תגובה', about:'מה עושים עכשיו',
    icon:draw('24 24', 'M4 4h16v12h-9l-5 4v-4H4zM8 9h8M8 12h5') },
];
// Each named feeling has a line of its own to look at, in the order of the list.
const feelingLines = [
  'M3 6h17c11 0 10 13 18 13s9-9 3-9-5 6 0 8',
  'M3 12q3-6 5 0t5 0 5 0 5 0 5 0 5 0 5 0 5 0 5 0 6 0',
  'M3 17l7-13 7 16 8-17 7 17 8-16 7 14 7-10 7 6',
  'M3 20c14 0 21-3 25-9s-9-10-9-2 16 9 25 1 10-7 17-7',
  'M3 5c9 0 11 13 22 13s11-6 19-6 9 3 17 3',
  'M3 5c19 0 24 14 58 14M3 19c16 0 20-14 33-14s14 8 25 7',
].map(path => draw('64 24', path));

function button(action, label, variant = 'choice', index, extra = '') {
  return '<button type="button" class="fl-' + variant + '" data-fl="' + action + '"' +
    (index === undefined ? '' : ' data-index="' + index + '"') + extra + '>' + label + '</button>';
}
const samePath = (a, b) => a.lens === b.lens && a.feeling === b.feeling && a.response === b.response;

export function mountFeelings(root, api) {
  let completed = completedFeelings(), group = 'all';
  let story = feelingCases.find(item => !completed.has(item.id)) || feelingCases[0];
  let step = 0, lens = null, feeling = null, response = null;
  // The missed option and the confirmed fact belong to the screen in front of her.
  let missed = null, confirmed = false, visited = [], shelfAt = feelingCases.indexOf(story);
  let pending = false, disposed = false, auxiliary = '', saveFailed = false;
  const available = () => feelingCases.filter(item => group === 'all' || item.group === group);

  function restart(nextStory) {
    story = nextStory;
    step = 0;
    lens = feeling = response = missed = null;
    visited = [];
    confirmed = saveFailed = false;
    auxiliary = '';
    shelfAt = available().indexOf(story);
  }
  function nextStory() {
    const list = available();
    restart(list[(list.indexOf(story) + 1) % list.length]);
  }
  const options = choices => '<div class="fl-answers">' + choices.join('') + '</div>';

  // The four steps fill up with what she picked. A second way through the same
  // event sits under the first, so that a changed lens can be seen as a change.
  function trail() {
    const cell = (i, text, tint = null) => '<li data-fl-step="' + i + '"' + (tint === null ? '' : ' data-fl-lens="' + tint + '"') +
      (step === i + 1 ? ' aria-current="step"' : '') + (text ? ' class="fl-done"' : '') + '><b>' + steps[i].icon + steps[i].name + '</b>' +
      (text ? '<span class="fl-pick">' + text + '</span>' : '') + '</li>';
    const picks = way => cell(1, way.lens === null ? '' : prose(story.lenses[way.lens]), way.lens) +
      cell(2, way.feeling === null ? '' : feelingLines[way.feeling] + escape(feelings[way.feeling])) +
      cell(3, way.response === null ? '' : prose(story.responses[way.response].line));
    const now = { lens, feeling, response };
    const before = stages[step] === 'reflect' && visited.filter(way => !samePath(way, now)).pop();
    return '<div class="fl-map"><ol class="fl-trail" aria-label="שלבי אפרת">' +
      cell(0, step > 1 ? prose(story.observation) : '') + picks(now) + '</ol>' +
      (before ? '<p class="fl-again">אותו אירוע, בדרך הקודמת</p><ol class="fl-trail fl-before" aria-label="הדרך הקודמת בסיפור">' + picks(before) + '</ol>' : '') + '</div>';
  }
  function shelf() {
    const list = available();
    return '<article class="fl-panel fl-library"><header class="fl-shelf-head"><h2>בחרי סיפור</h2><label class="fl-filter"><span>נושא</span> <select data-fl-group>' +
      Object.entries(feelingsGroups).map(([key,text]) => '<option value="' + key + '"' + (group === key ? ' selected' : '') + '>' + text + '</option>').join('') +
      '</select></label></header><p class="fl-lead">לומה מזמינה אותך לנסות כמה דרכים להבין את אותו רגע.</p><div class="fl-shelf">' +
      list.map((item, i) => button('pick', '<span>' + escape(item.title) + '</span>' + (completed.has(item.id) ? '<i aria-hidden="true">✓</i><small class="fl-sr">כבר היית כאן</small>' : ''),
        'story', i, ' aria-pressed="' + (item === story) + '"')).join('') +
      '</div><nav class="fl-picker" aria-label="עוד סיפורים" hidden>' + button('page', '<i aria-hidden="true">→</i><span>הקודמים</span>', 'minor', -1) +
      '<span dir="ltr"></span>' + button('page', '<span>עוד סיפורים</span><i aria-hidden="true">←</i>', 'minor', 1) + '</nav></article>';
  }
  // Every title is reachable without scrolling. Fill the space the shelf has
  // and turn pages through the rest.
  function arrange() {
    const box = root.querySelector('.fl-shelf');
    if (!box) return;
    const items = [...box.children], pager = root.querySelector('.fl-picker'), style = getComputedStyle(box);
    const room = () => {
      const gap = parseFloat(style.rowGap) || 0, row = parseFloat(style.gridAutoRows) || 48;
      return Math.max(1, Math.floor((box.clientHeight + gap + 1) / (row + gap)));
    };
    pager.hidden = true;
    const columns = style.gridTemplateColumns.split(' ').length, needed = Math.ceil(items.length / columns);
    if (room() < needed) pager.hidden = false;
    const rows = Math.min(needed, room()), size = rows * columns;
    const pages = Math.ceil(items.length / size), page = Math.min(pages - 1, Math.floor(shelfAt / size));
    items.forEach((item, i) => { item.hidden = Math.floor(i / size) !== page; });
    box.style.setProperty('--fl-rows', rows);
    box.dataset.size = size;
    pager.querySelector(':scope > span').textContent = (page + 1) + ' / ' + pages;
    const [earlier, later] = pager.querySelectorAll('button');
    earlier.disabled = page === 0;
    later.disabled = page === pages - 1;
  }
  function render(focus = 'none') {
    if (disposed) return;
    const stage = stages[step], cover = stage === 'cover';
    let title = '', copy = '', content = '', cue, effect = '', tip = '';
    if (auxiliary === 'guide') {
      cue = 'intro';
      title = 'איך משחקים עם אפר״ת?';
      copy = 'אותו אירוע נראה אחרת דרך עדשה אחרת. בכל סיפור תעברי ארבעה שלבים, ותמיד אפשר לחזור ולהחליף עדשה.';
      content = '<ol class="fl-guide">' + steps.map(({name, about, icon}) =>
        '<li>' + icon + '<b>' + name + '</b><span>' + about + '</span></li>').join('') + '</ol>' +
        button('return', 'לבחירת סיפור', 'primary');
    } else if (cover || auxiliary) {
      cue = 'case-' + story.id;
    } else if (stage === 'observe') {
      cue = missed === null ? 'observe-' + story.id : 'observe-again';
      title = 'מה קרה בפועל?';
      copy = missed === null ? observationPrompt : 'האם ראינו את זה בסיפור, או שזאת מחשבה על מה שקרה? אפשר לקרוא שוב את הרגע בסיפור.';
      const many = story.tell.includes(' ');
      if (missed !== null) tip = 'חפשי בסיפור את ' + (many ? 'המילים' : 'המילה') + ' ״' + story.tell + '״. ' + (many ? 'הן כתובות' : 'היא כתובה') + ' שם?';
      content = options(observations(story).map(({text}, i) => button('observation',
        i === missed ? escape(text).replace(escape(story.tell), '<mark>$&</mark>') : escape(text), 'choice', i,
        i === missed ? ' data-fl-missed aria-describedby="fl-tip"' : '')));
    } else if (stage === 'lens') {
      cue = 'lens-' + story.id;
      title = 'איזו עדשה ננסה?';
      copy = interpretationPrompt;
      if (confirmed) tip = 'כן, את זה אפשר היה לראות או לשמוע.';
      content = options(story.lenses.map((text, i) => button('lens', prose(text), 'choice', i)));
    } else if (stage === 'emotion') {
      cue = 'emotion';
      title = 'ומה הדמות יכולה להרגיש?';
      copy = story.lenses[lens];
      content = '<p class="fl-permission">כמה רגשות יכולים להתאים לאותו רגע.</p><div class="fl-feelings">' +
        feelings.map((text, i) => button('feeling', feelingLines[i] + '<span>' + escape(text) + '</span>', 'chip', i)).join('') + '</div>';
    } else if (stage === 'respond') {
      cue = 'respond-' + story.id;
      title = 'מה הדמות יכולה לעשות?';
      copy = 'הדמות מרגישה ' + feelings[feeling] + '. איזו דרך תרצי לנסות?';
      content = options(story.responses.map((r, i) => button('response', prose(r.line), 'choice', i)));
    } else {
      cue = reflectionCue(story.id, response);
      title = 'מה קרה אחר כך?';
      copy = story.responses[response].line;
      effect = '<p class="fl-effect">' + prose(story.responses[response].effect) + '</p>';
      content = '<div class="fl-finish">' + button('try-lens', 'לנסות עדשה אחרת', 'minor') +
        button('try-response', 'לנסות תגובה אחרת', 'minor') + button('next', 'לסיפור הבא', 'primary') + '</div>';
    }
    const hint = tip ? '<p class="fl-tip" id="fl-tip">' + escape(tip) +
      (stage === 'lens' ? ' <q>' + prose(story.observation) + '</q>' : '') + '</p>' : '';
    // Asking for the moment in the story brings its picture and its words forward, alone.
    const moment = auxiliary === 'scene';
    const heading = moment || cover && !auxiliary ? '<h1 tabindex="-1">' + escape(story.title) + '</h1><p class="fl-copy">' + prose(story.scene) + '</p>' +
        (moment ? button('return', 'חזרה לסיפור', 'primary') : button('start', 'להיכנס לסיפור', 'primary'))
      : '<h2>' + escape(story.title) + '</h2><p>' + prose(story.scene) + '</p>';
    const panel = moment ? '' : cover && !auxiliary ? shelf()
      : '<article class="fl-panel">' + (auxiliary ? '' : trail()) + '<div class="fl-body">' + (stage === 'lens' ? hint : '') +
        '<h1 tabindex="-1"' + (hint ? ' aria-describedby="fl-tip"' : '') + '>' + escape(title) + '</h1><p class="fl-copy"' + (missed === null || auxiliary ? '' : ' role="status"') + '>' +
        prose(copy) + '</p>' + effect + '<div class="fl-actions">' + content + (stage === 'observe' ? hint : '') + '</div></div></article>';
    const controls = auxiliary ? '' : cover
      ? button('guide', 'איך משחקים?', 'minor') + '<a class="fl-minor" href="#knowledge/middot">מה קרה אחר כך?</a>'
      : button('back', 'חזרה שלב', 'minor') + button('scene', 'הרגע בסיפור', 'minor') +
        (stage === 'reflect' ? '<span class="fl-saved">' + (saveFailed ? 'השמירה לא הצליחה. אפשר להמשיך לשחק.' : 'הסיפור שמור ביומן') + '</span>'
          : button('skip', 'לדלג', 'minor'));
    root.innerHTML = '<section class="fl-room" dir="rtl" data-fl-stage="' + stage + '" data-fl-case="' + story.id + '"' +
      (auxiliary ? ' data-fl-aside="' + auxiliary + '"' : cover || stage === 'reflect' ? '' : ' data-fl-asking') + (hint ? ' data-fl-hint' : '') + '>' +
      '<header class="fl-bar"><a href="#knowledge">לבית הסקרנות</a><span class="fl-game">מחליפות עדשה</span></header>' +
      '<div class="fl-spread"><aside class="fl-scene"' + (lens === null || moment ? '' : ' data-fl-lens="' + lens + '"') + '><div class="fl-film"></div><div class="fl-scene-copy">' +
      '<span class="fl-host" data-companion-area="classroom">לומה</span>' + heading + '</div></aside>' + panel + '</div>' +
      '<footer class="fl-nav">' + controls + '</footer></section>';
    arrange();
    const voice = recordings.get('feelings-' + cue);
    const replay = cue === 'observe-again' && recordings.get('feelings-observe-' + story.id);
    api.setNarration?.({
      id: voice.id, speaker: voice.character,
      text: replay ? voice.text + ' ' + replay.text : voice.text,
      afterId: replay?.id,
    });
    if (focus !== 'none') root.querySelector(focus)?.focus({ preventScroll: true });
  }
  async function handle(event) {
    const el = event.target.closest('[data-fl]');
    if (!el || disposed || pending) return;
    const action = el.dataset.fl, i = Number(el.dataset.index);
    if (action === 'page') {
      const size = Number(root.querySelector('.fl-shelf').dataset.size);
      shelfAt = (Math.floor(shelfAt / size) + i) * size;
      arrange();
      if (el.disabled) root.querySelector('.fl-picker button:enabled').focus({ preventScroll: true });
      return;
    }
    if (action === 'pick') {
      restart(available()[i]);
      return render('.fl-story[aria-pressed=true]');
    }
    if (action === 'guide' || action === 'scene') auxiliary = action;
    else if (action === 'return') auxiliary = '';
    else if (action === 'next' || action === 'skip') nextStory();
    else {
      confirmed = false;
      if (action === 'start') step = 1;
      else if (action === 'observation') {
        if (observations(story)[i]?.observed) { step = 2; missed = null; confirmed = true; }
        else missed = i;
      } else if (action === 'lens') { lens = i; feeling = response = null; step = 3; }
      else if (action === 'feeling') { feeling = i; response = null; step = 4; }
      else if (action === 'response') {
        response = i; pending = true;
        try {
          await completeFeeling(story.id);
          if (disposed) return;
          completed = completedFeelings();
          saveFailed = false;
        } catch {
          saveFailed = true;
        } finally { pending = false; }
        visited.push({ lens, feeling, response });
        step = 5;
      } else if (action === 'back') {
        step = Math.max(0, step - 1); missed = null;
        // Going back takes the later picks off the trail as well.
        if (step < 5) response = null;
        if (step < 4) feeling = null;
        if (step < 3) lens = null;
      } else if (action === 'try-lens') { step = 2; lens = feeling = response = null; }
      else if (action === 'try-response') { step = 4; response = null; }
    }
    render('h1');
  }
  function filter(event) {
    if (!event.target.matches('[data-fl-group]')) return;
    group = event.target.value;
    const list = available();
    restart(list.find(item => !completed.has(item.id)) || list[0]);
    render('[data-fl-group]');
  }
  root.addEventListener('click', handle);
  root.addEventListener('change', filter);
  const wakePointer = restPointer(root), resized = new ResizeObserver(arrange);
  const closeDoors = prepareDoors(root, 'a[href="#knowledge/middot"]');
  resized.observe(root);
  render();
  document.fonts?.ready.then(() => { if (!disposed) arrange(); });
  function dispose() {
    disposed = true;
    resized.disconnect();
    wakePointer();
    closeDoors();
    root.removeEventListener('click', handle);
    root.removeEventListener('change', filter);
  }
  dispose.refreshProgress = () => { if (!disposed) completed = completedFeelings(); };
  return dispose;
}
