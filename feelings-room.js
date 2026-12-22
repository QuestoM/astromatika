import { assetUrl } from './asset-url.js';
import { feelingCases } from './feelings-cases.js';
import {
  feelings, feelingsGroups, feelingsGuideLines, observations,
  observationPrompt, interpretationPrompt, reflectionCue,
} from './feelings-narration.js';
import { completedFeelings, completeFeeling } from './knowledge-progress.js';

const recordings = new Map(feelingsGuideLines.map(line => [line.id, line]));
const stages = ['cover', 'observe', 'lens', 'emotion', 'respond', 'reflect'];
const names = ['סיפור', 'אירוע', 'פירוש', 'רגש', 'תגובה', 'מבט חוזר'];
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
function button(action, label, variant = 'choice', index) {
  return '<button type="button" class="fl-' + variant + '" data-fl="' + action + '"' +
    (index === undefined ? '' : ' data-index="' + index + '"') + '>' + escape(label) + '</button>';
}
function stylesheet() {
  const found = document.querySelector('link[data-feeling-style]');
  if (found) return;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.dataset.feelingStyle = '';
  style.href = assetUrl('feelings.css');
  document.head.append(style);
}

export function mountFeelings(root, api) {
  stylesheet();
  let completed = completedFeelings(), group = 'all';
  let story = feelingCases.find(item => !completed.has(item.id)) || feelingCases[0];
  let step = 0, lens = null, feeling = null, response = null;
  let explain = false, pending = false, disposed = false, auxiliary = '', saveFailed = false;
  const available = () => feelingCases.filter(item => group === 'all' || item.group === group);

  function restart(nextStory) {
    story = nextStory;
    step = 0;
    lens = feeling = response = null;
    explain = false;
    auxiliary = '';
    saveFailed = false;
  }
  function move(delta) {
    const list = available();
    const place = list.indexOf(story);
    restart(list[(place + list.length + delta) % list.length]);
  }
  function options(action, choices) {
    return '<div class="fl-answers">' + choices.map((text, i) => button(action, text, 'choice', i)).join('') + '</div>';
  }
  function render(focus = false) {
    if (disposed) return;
    const stage = stages[step], p = available(), caseNumber = p.indexOf(story) + 1;
    let title = '', copy = '', content = '', cue, effect = '';
    if (auxiliary) {
      const guide = auxiliary === 'guide';
      cue = guide ? 'intro' : 'case-' + story.id;
      title = guide ? 'איך משחקים עם אפר״ת?' : story.title;
      copy = guide ? 'בכל סיפור בוחרות מה קרה, מנסות פירוש, נותנות מקום לרגש ובוחרות תגובה. אפשר לחזור ולנסות דרך אחרת.' : story.scene;
      content = button('return', 'חזרה לסיפור', 'primary');
    } else if (stage === 'cover') {
      cue = 'case-' + story.id;
      title = story.title;
      copy = story.scene;
      content = button('start', 'להיכנס לסיפור', 'primary') +
        '<div class="fl-picker">' + button('prev', 'הקודם', 'minor') +
        '<span dir="ltr">' + caseNumber + ' / ' + p.length + '</span>' + button('next','הבא','minor') + '</div>';
    } else if (stage === 'observe') {
      cue = explain ? 'observe-again' : 'observe-' + story.id;
      title = 'מה קרה בפועל?';
      copy = explain ? 'האם ראינו את זה בסיפור, או שזאת מחשבה על מה שקרה? אפשר לקרוא שוב את הרגע בסיפור.' : observationPrompt;
      content = options('observation', observations(story).map(o => o.text));
    } else if (stage === 'lens') {
      cue = 'lens-' + story.id;
      title = 'איזו עדשה ננסה?';
      copy = interpretationPrompt;
      content = options('lens', story.lenses);
    } else if (stage === 'emotion') {
      cue = 'emotion';
      title = 'ומה הדמות יכולה להרגיש?';
      copy = story.lenses[lens];
      content = '<p class="fl-permission">כמה רגשות יכולים להתאים לאותו רגע.</p><div class="fl-feelings">' + feelings.map((text,i) => button('feeling',text,'chip',i)).join('') + '</div>';
    } else if (stage === 'respond') {
      cue = 'respond-' + story.id;
      title = 'מה הדמות יכולה לעשות?';
      copy = 'בחרת לדמות ' + feelings[feeling] + '. איזו דרך תרצי לנסות?';
      content = options('response', story.responses.map(r => r.line));
    } else {
      cue = reflectionCue(story.id, response);
      title = 'מה קרה אחר כך?';
      copy = story.responses[response].line;
      effect = '<p class="fl-effect">' + escape(story.responses[response].effect) + '</p>';
      content = '<div class="fl-finish">' + button('try-lens','לנסות עדשה אחרת','minor') +
        button('try-response','לנסות תגובה אחרת','minor') + '</div>' + button('next','לסיפור הבא','primary');
    }
    const sub = stage === 'cover'
      ? '<label class="fl-filter">סיפורים <select data-fl-group>' +
        Object.entries(feelingsGroups).map(([key,text]) => '<option value="' + key + '"' + (group === key ? ' selected' : '') + '>' + text + '</option>').join('') + '</select></label>'
      : '<span class="fl-case-name">' + escape(story.title) + '</span>';
    const context = stage === 'cover' ? 'אפר״ת' : names[step];
    const caption = stage === 'cover' ? 'אירוע · פירוש · רגש · תגובה'
      : stage === 'reflect' ? (saveFailed ? 'השמירה לא הצליחה' : 'הסיפור שמור ביומן')
      : 'שלב ' + step + ' מתוך 4';
    const aside = stage === 'cover'
      ? '<h2>מחליפות עדשה</h2><p>לומה מזמינה אותך לנסות כמה דרכים להבין את אותו רגע.</p>'
      : '<h2>' + escape(story.title) + '</h2><p>' + escape(story.scene) + '</p>';
    const trail = (stage === 'cover' || stage === 'reflect') ? '' :
      '<ol class="fl-trail" aria-label="שלבי אפרת">' + names.slice(1,5).map((name,i) =>
        '<li' + (step === i + 1 ? ' aria-current="step"' : '') + '>' + name + '</li>').join('') + '</ol>';
    const controls = auxiliary ? '' : stage === 'cover'
      ? button('guide','איך משחקים?','minor') + '<a class="fl-minor" href="#knowledge/middot">מה קרה אחר כך?</a>'
      : button('back','חזרה שלב','minor') + button('scene','הרגע בסיפור','minor') + button('skip','לדלג','minor');
    root.innerHTML = '<section class="fl-room" dir="rtl" data-fl-stage="' + stage + '" data-fl-case="' + story.id + '">' +
      '<header class="fl-bar"><a href="#knowledge">לבית הסקרנות</a>' + sub + '</header>' +
      '<div class="fl-spread"><aside class="fl-scene"><div class="fl-film"></div><div class="fl-scene-copy">' +
      '<span class="fl-host" data-companion-area="classroom">לומה</span>' + aside + '</div></aside>' +
      '<article class="fl-panel"><div class="fl-top"><span>' + context + '</span><span>' + escape(caption) + '</span></div>' +
      trail + '<div class="fl-body"><h1 tabindex="-1">' + escape(title) + '</h1><p class="fl-copy"' + (explain ? ' role="status"' : '') + '>' + escape(copy) + '</p>' + effect +
      '<div class="fl-actions">' + content + '</div></div></article></div>' +
      '<footer class="fl-nav">' + controls + '</footer></section>';
    const voice = recordings.get('feelings-' + cue);
    const replay = cue === 'observe-again' && recordings.get('feelings-observe-' + story.id);
    api.setNarration?.({
      id: voice.id, speaker: voice.character,
      text: replay ? voice.text + ' ' + replay.text : voice.text,
      afterId: replay?.id,
    });
    if (focus) root.querySelector('h1').focus({ preventScroll: true });
  }
  async function handle(event) {
    const el = event.target.closest('[data-fl]');
    if (!el || disposed || pending) return;
    const action = el.dataset.fl, i = Number(el.dataset.index);
    if (action === 'guide' || action === 'scene') auxiliary = action;
    else if (action === 'return') auxiliary = '';
    else if (action === 'prev' || action === 'next' || action === 'skip') move(action === 'prev' ? -1 : 1);
    else if (action === 'start') { step = 1; explain = false; }
    else if (action === 'observation') {
      if (observations(story)[i]?.observed) { step = 2; explain = false; }
      else explain = true;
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
      step = 5;
    } else if (action === 'back') { step = Math.max(0, step - 1); explain = false; }
    else if (action === 'try-lens') { step = 2; lens = feeling = response = null; }
    else if (action === 'try-response') { step = 4; response = null; }
    render(true);
  }
  function filter(event) {
    if (!event.target.matches('[data-fl-group]')) return;
    group = event.target.value;
    const list = available();
    restart(list.find(item => !completed.has(item.id)) || list[0]);
    render();
    root.querySelector('[data-fl-group]').focus({preventScroll:true});
  }
  root.addEventListener('click', handle);
  root.addEventListener('change', filter);
  render();
  function dispose() {
    disposed = true;
    root.removeEventListener('click',handle);
    root.removeEventListener('change',filter);
  }
  dispose.refreshProgress = () => { if (!disposed) completed = completedFeelings(); };
  return dispose;
}
