import { middotCards, middotLibrary, middotShelves, middotVoiceLines } from './middot-cards.js';
import { consumeMiddotReturn, mountMiddotPreference } from './middot-context.js';
import { prepareDoors } from './knowledge-doors.js';
import { createKnowledgeLayout } from './knowledge-layout.js';
import { escapeHtml as esc, prose } from './knowledge-prose.js';
import { restPointer, roomStyle } from './knowledge-style.js';
import { loadingScreen } from './loading-screen.js';

const hub = '#knowledge/middot';
const voices = new Map(middotVoiceLines.map(line => [line.id, line]));
// The size keeps an icon small on the plain page shown when the stylesheet fails.
const drawing = path => '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + path + '"/></svg>';
const places = {
  school:'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zm0 0v13',
  outdoors:'M12 21v-9m-3.5 9h7M12 15c-4 0-6.5-2.2-6.5-5.2C5.5 6 8.5 3 12 3s6.5 3 6.5 6.8c0 3-2.5 5.2-6.5 5.2z',
  road:'M5 17V6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V17zm0-5.5h14M8 17v3m8-3v3',
  studio:'M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2-1 1.6-2.2-.5-1.5.3-2.8 2-2.8h2.1c1.7 0 2.8-1.2 2.8-3C20.5 7 16.7 3.5 12 3.5zM7.5 11h.01M10.5 7.5h.01M15 8h.01',
  home:'M3.5 12 12 4.5l8.5 7.5M6 10v10h12V10m-8 10v-5.5h4V20',
};
const shelfOf = item => middotShelves.find(shelf => shelf.settings.includes(item.setting)).id;
const listen = drawing('M4 9.5h4L13 5v14l-5-4.5H4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11');
const pair = drawing('M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 2.5-6 6.5-6s6.5 2 6.5 6M16 11.5a3 3 0 1 0-1-5.8M17.5 14.2c2.8.4 4.5 2.3 4.5 5.8');
const link = (href, label, action, cls = '') =>
  '<a class="mdt-link ' + cls + '" href="' + esc(href) + '" data-mdt-action="' + action + '">' + label + '</a>';
const action = (id, label, cls = '', extra = '') =>
  '<button type="button" data-mdt-action="' + id + '" class="mdt-btn ' + cls + '"' + extra + '>' + label + '</button>';
const pager = '<nav class="kn-page-nav" aria-label="עמודים בסיפור" hidden>' +
  '<button type="button" data-kn-page="-1" aria-label="לעמוד הקודם">→ הקודם</button><small role="status"></small>' +
  '<button type="button" data-kn-page="1" aria-label="לעמוד הבא">המשך ←</button></nav>';
// The compared versions are one step of the story, not a step of their own.
const parts = ['scene', 'compare', 'ask', 'practice'];

// One light story waits on the cover, another one each day. Stories about being
// pushed, mocked or tricked stay on the shelf, for a girl who looks for them.
export function storyOfTheDay(now = new Date()) {
  const light = middotCards.filter(item => item.lens !== 'boundaries');
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  return light[day % light.length];
}

// Coming back from a story opens the same shelf at the same place. This lives
// only in the open page: which stories she read is not written anywhere.
let lastShelf = 'all', lastStory = null;

export function mountMiddot(root, api) {
  const layout = createKnowledgeLayout();
  let card = middotCards.find(item => item.id === api.path?.[1]);
  const returnTo = card && consumeMiddotReturn(card.id);
  let selected = 0, stage = card ? 'scene' : 'library', both = false;
  const trail = [];
  let disposed = false, styled = false;

  function exitLink(cls) {
    if (!card) return link('#knowledge', 'לבית הסקרנות', 'exit');
    return link(returnTo || hub, returnTo ? 'בחזרה לפעילות' : 'לכל הסיפורים', 'exit', cls);
  }

  function choose(index) {
    const pressed = stage === 'compare' && !both && selected === index;
    return '<button type="button" class="mdt-choice" data-mdt-choice="' + index + '" data-kn="choice" data-n="' + index + '"' +
      (stage === 'compare' ? ' aria-pressed="' + pressed + '"' : '') + '>' + prose(card.choices[index].label) + '</button>';
  }

  function setVoice(id) {
    const line = voices.get(id);
    if (line) api.setNarration?.({id:line.id, speaker:line.character, text:line.text, auto:false});
  }

  function openCard(next) {
    card = lastStory = next;
    selected = 0;
    both = false;
    stage = 'scene';
    trail.length = 0;
    history.replaceState(history.state, '', hub + '/' + card.id);
    render(true);
  }

  function nextStage(next, index = selected, showBoth = false) {
    if (stage === next && selected === index && both === showBoth) return;
    if (stage !== 'compare' || next !== 'compare' || both !== showBoth) trail.push({stage, selected, both});
    selected = index;
    both = showBoth;
    stage = next;
    render(true);
  }

  function library() {
    const shelf = middotShelves.find(item => item.id === lastShelf), today = storyOfTheDay();
    const list = middotCards.filter(item => !shelf || shelf.settings.includes(item.setting));
    const select = '<label class="mdt-filter"><span>איפה?</span> <select class="mdt-select" data-mdt-filter><option value="all">כל הסיפורים</option>' +
      middotShelves.map(item => '<option value="' + item.id + '"' + (lastShelf === item.id ? ' selected' : '') + '>' +
        esc(item.title) + '</option>').join('') + '</select></label>';
    const stories = list.map(item => '<a class="mdt-story" data-mdt-card="' + esc(item.id) + '" data-kn="story" data-n="' +
      esc(item.id) + '" data-mdt-place="' + shelfOf(item) + '" href="' + hub + '/' + esc(item.id) + '">' + drawing(places[shelfOf(item)]) +
      '<span><small>' + esc(item.setting) + '</small><strong>' + prose(item.title) + '</strong></span></a>').join('');
    return {
      bar:exitLink() + select,
      heading:middotLibrary.title, passage:'<p>' + esc(middotLibrary.intro) + '</p>' + stories,
      art:'<div class="mdt-art-caption"><p class="mdt-day"><small>סיפור להיום</small><strong>' + prose(today.title) + '</strong><span>' +
        prose(today.scene) + '</span></p>' + link(hub + '/' + today.id, 'לקרוא את הסיפור', 'today', 'mdt-primary') + '</div>',
      voice:'middot-guide',
      footer:link(hub + '/together', pair + 'ניסוי בשניים', 'together', 'mdt-together') + '<div data-middot-preference></div>',
    };
  }

  function story() {
    const current = card.choices[selected];
    let heading, passage, voice;
    const ask = cls => action('ask', 'להמשיך בשיחה', cls);
    const paths = '<div class="mdt-options kn-options">' + choose(0) + choose(1) + '</div>';
    if (stage === 'scene') {
      heading = card.title;
      passage = '<p>' + prose(card.scene) + '</p><h2>' + prose(card.question) + '</h2>' + paths;
      voice = card.id + '-scene';
    } else if (stage === 'compare' && both) {
      heading = middotLibrary.compareTitle;
      passage = '<p class="mdt-lead">' + esc(middotLibrary.compareText) + '</p>' + card.choices.map((choice, i) =>
        '<section class="mdt-effect mdt-pair" data-mdt-path="' + i + '"><h2>' + prose(choice.label) + '</h2><p>' + prose(choice.response) + '</p>' +
        action(i ? 'hear-b' : 'hear-a', listen + 'לשמיעה', 'mdt-listen', ' aria-label="לשמיעת הגרסה ' + (i ? 'השנייה' : 'הראשונה') + '"') + '</section>').join('') +
        '<div class="mdt-forward">' + ask('mdt-primary') + '</div>';
      voice = 'middot-compare';
    } else if (stage === 'compare') {
      heading = current.label;
      passage = '<p class="mdt-effect" data-mdt-path="' + selected + '">' + prose(current.response) + '</p>' +
        '<h2>ומה היה קורה בגרסה השנייה?</h2>' + paths +
        '<div class="mdt-forward">' + ask('mdt-primary') + action('compare', 'שתי הגרסאות יחד') + '</div>';
      voice = card.id + (selected ? '-b' : '-a');
    } else if (stage === 'ask') {
      heading = 'עוד רגע בשיחה';
      passage = '<p class="mdt-question">' + prose(card.ask) + '</p><p class="mdt-reply">' + prose(card.reply) + '</p>' +
        '<div class="mdt-forward">' + action('practice', 'לסוף הסיפור', 'mdt-primary') + '</div>';
      voice = card.id + '-ask';
    } else {
      // A story opened during a pause in another game leads back to that game.
      heading = card.reflection;
      passage = '<p class="mdt-practice">' + prose(card.tryIt) + '</p><div class="mdt-forward">' +
        action('pass', 'לסיפור הבא', returnTo ? '' : 'mdt-primary') + '</div>';
      voice = card.id + '-try';
    }
    const part = parts.indexOf(stage);
    return {
      bar:action('back', '→ חזרה') + '<span class="mdt-context"><span>' + drawing(places[shelfOf(card)]) + esc(card.setting) + '</span>' +
        '<span class="mdt-parts" role="img" aria-label="חלק ' + (part + 1) + ' מתוך ' + parts.length + '">' +
        parts.map((_, i) => '<i' + (i === part ? ' class="mdt-here"' : '') + '></i>').join('') + '</span></span>' +
        (stage === 'practice' ? '' : action('pass', 'לסיפור אחר')),
      heading, passage, voice,
      // The event stays in sight beside what came of it.
      art:stage === 'scene' ? '' : '<div class="mdt-art-caption"><p><strong>' + prose(card.title) + '</strong><span>' + prose(card.scene) + '</span></p></div>',
      footer:exitLink(stage === 'practice' && returnTo ? 'mdt-primary' : '') + (stage === 'scene' ? ask('') : ''),
    };
  }

  function render(focus = false) {
    if (disposed) return;
    const view = stage === 'library' ? library() : story();
    const layoutKey = stage + (stage === 'compare' ? (both ? '-both' : '-' + selected) : '');
    root.innerHTML = '<section class="kn-room mdt-room" dir="rtl" data-mdt-stage="' + stage + '" data-mdt-both="' + both +
      '" data-kn-id="' + esc(card?.id || lastShelf) + '" data-stage="' + layoutKey + '"><nav class="mdt-bar" aria-label="ניווט בסיפורים">' +
      view.bar + '</nav><div class="mdt-spread"><aside class="mdt-art">' + view.art + '</aside>' +
      '<article class="kn-paper mdt-paper"><div class="kn-window"><div class="kn-passage"><h1 tabindex="-1">' + prose(view.heading) +
      '</h1>' + view.passage + '</div></div>' + pager + '</article></div>' +
      '<footer class="mdt-foot">' + view.footer + '</footer></section>';
    const slot = root.querySelector('[data-middot-preference]');
    if (slot) mountMiddotPreference(slot);
    if (styled) {
      layout.attach(root.firstElementChild);
      if (stage === 'library' && lastStory) layout.show('[data-mdt-card="' + lastStory.id + '"]');
    } else {
      // A failed optional stylesheet must still leave every story and exit
      // reachable. Natural scrolling needs no measured page geometry.
      const room = root.firstElementChild;
      room.style.display = 'block';
      room.style.overflow = 'auto';
      room.querySelector('.kn-window').classList.remove('kn-window');
      room.querySelectorAll('.mdt-story').forEach(item => { item.style.display = 'block'; });
    }
    setVoice(view.voice);
    if (focus) (root.querySelector('h1') || root.querySelector('.mdt-bar :is(button,a)'))?.focus({preventScroll:true});
  }

  function handleClick(event) {
    const choice = event.target.closest('button[data-mdt-choice]');
    if (choice) { nextStage('compare', Number(choice.dataset.mdtChoice)); return; }
    const control = event.target.closest('button[data-mdt-action]');
    if (!control || !card) return;
    switch (control.dataset.mdtAction) {
      case 'ask': nextStage('ask'); break;
      case 'practice': nextStage('practice'); break;
      case 'compare': nextStage('compare', selected, true); break;
      case 'hear-a':
      case 'hear-b': {
        const cue = voices.get(card.id + (control.dataset.mdtAction === 'hear-a' ? '-a' : '-b'));
        // Asking to hear one line turns the sound on, like the speaker in the header.
        if (window.AstroVoice?.muted) window.AstroVoice.enableSound();
        if (cue) window.AstroVoice?.play(false, {id:cue.id, speaker:cue.character, text:cue.text});
        break;
      }
      case 'back': {
        const previous = trail.pop();
        if (!previous) { location.hash = hub; break; }
        ({stage, selected, both} = previous);
        render(true);
        break;
      }
      case 'pass': {
        const next = (middotCards.indexOf(card) + 1) % middotCards.length;
        openCard(middotCards[next]);
        break;
      }
    }
  }
  function handleFilter(event) {
    if (!event.target.matches('[data-mdt-filter]')) return;
    lastShelf = event.target.value;
    lastStory = null;
    render();
    root.querySelector('[data-mdt-filter]')?.focus({preventScroll:true});
  }
  if (card) lastStory = card;
  const wakePointer = restPointer(root);
  const closeDoors = prepareDoors(root, '[data-mdt-action="together"]');
  root.addEventListener('click', handleClick);
  root.addEventListener('change', handleFilter);
  root.innerHTML = '<div class="st-loading mdt-waiting">' +
    loadingScreen({title:middotLibrary.title, art:'knowledge/middot.webp'}) + exitLink() + '</div>';
  roomStyle('middot').then(loaded => {
    if (disposed) return;
    styled = loaded;
    render();
  });
  function dispose() {
    disposed = true;
    layout.destroy();
    wakePointer();
    closeDoors();
    root.removeEventListener('click', handleClick);
    root.removeEventListener('change', handleFilter);
  }
  dispose.refreshProgress = () => {};
  return dispose;
}
