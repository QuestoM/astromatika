import { assetUrl } from './asset-url.js';
import { middotCards, middotLibrary, middotShelves, middotVoiceLines } from './middot-cards.js';
import { consumeMiddotReturn, mountMiddotPreference } from './middot-context.js';
import { createKnowledgeLayout } from './knowledge-layout.js';

const hub = '#knowledge/middot';
const voices = new Map(middotVoiceLines.map(line => [line.id, line]));
const esc = text => String(text ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const link = (href, label, action, cls = '') =>
  '<a class="mdt-link ' + cls + '" href="' + esc(href) + '" data-mdt-action="' + action + '">' + esc(label) + '</a>';
const action = (id, label, cls = '') =>
  '<button type="button" data-mdt-action="' + id + '" class="mdt-btn ' + cls + '">' + esc(label) + '</button>';
const pager = '<nav class="kn-page-nav" aria-label="עמודים בסיפור" hidden>' +
  '<button type="button" data-kn-page="-1" aria-label="לעמוד הקודם">→ הקודם</button><small role="status"></small>' +
  '<button type="button" data-kn-page="1" aria-label="לעמוד הבא">המשך ←</button></nav>';

let sheetReady;
function style() {
  if (sheetReady) return sheetReady;
  const node = document.createElement('link');
  node.rel = 'stylesheet';
  // On a direct phone visit WebKit may delay the first screen paint while a
  // matching stylesheet arrives. Keep the loading view's exit usable meanwhile.
  node.media = 'print';
  node.dataset.middotCss = '';
  node.href = assetUrl('middot.css');
  sheetReady = new Promise(resolve => {
    node.onload = () => {
      node.media = 'all';
      // WebKit applies a changed media query at the next rendering update.
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)));
    };
    node.onerror = () => {
      node.remove();
      sheetReady = null;
      resolve(false);
    };
    document.head.append(node);
  });
  return sheetReady;
}

export function mountMiddot(root, api) {
  const layout = createKnowledgeLayout();
  let card = middotCards.find(item => item.id === api.path?.[1]);
  const returnTo = card && consumeMiddotReturn(card.id);
  let shelfFilter = 'all', selected = 0, stage = card ? 'scene' : 'library', both = false;
  const trail = [];
  let disposed = false, styled = false;

  function exitLink() {
    if (!card) return link('#knowledge', 'לבית הסקרנות', 'exit');
    return link(returnTo || hub, returnTo ? 'בחזרה לפעילות' : 'לכל הסיפורים', 'exit');
  }

  function choose(index) {
    const item = card.choices[index];
    const pressed = stage === 'compare' && !both && selected === index;
    return '<button type="button" class="mdt-choice" data-mdt-choice="' + index + '" data-kn="choice" data-n="' + index + '"' +
      (stage === 'compare' ? ' aria-pressed="' + pressed + '"' : '') + '>' + esc(item.label) + '</button>';
  }

  function setVoice(id) {
    const line = voices.get(id);
    if (line) api.setNarration?.({id:line.id, speaker:line.character, text:line.text, auto:false});
  }

  function openCard(next) {
    card = next;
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
    const shelf = middotShelves.find(item => item.id === shelfFilter);
    const list = middotCards.filter(item => !shelf || shelf.settings.includes(item.setting));
    const select = '<label class="mdt-filter">איפה? <select data-mdt-filter><option value="all">כל הסיפורים</option>' +
      middotShelves.map(item => '<option value="' + item.id + '"' + (shelfFilter === item.id ? ' selected' : '') + '>' +
        esc(item.title) + '</option>').join('') + '</select></label>';
    const stories = list.map(item => '<a class="mdt-story" data-mdt-card="' + esc(item.id) + '" data-kn="story" data-n="' +
      esc(item.id) + '" href="' + hub + '/' + esc(item.id) + '"><span><small>' + esc(item.setting) +
      '</small><strong>' + esc(item.title) + '</strong></span><i aria-hidden="true">←</i></a>').join('');
    return {
      bar: exitLink() + select,
      heading:middotLibrary.title, passage:'<p>' + esc(middotLibrary.intro) + '</p>' + stories,
      aside:'הסיפורים', detail:'', voice:'middot-guide',
      footer:link(hub + '/together', 'ניסוי בשניים', 'together', 'mdt-together') + '<div data-middot-preference></div>',
    };
  }

  function story() {
    const current = card.choices[selected];
    let heading, passage, voice;
    const ask = action('ask', 'להמשיך בשיחה', 'mdt-primary');
    const ending = action('practice', 'לסוף הסיפור', 'mdt-primary');
    const paths = '<div class="mdt-options kn-options">' + choose(0) + choose(1) + '</div>';
    if (stage === 'scene') {
      heading = card.title;
      passage = '<p>' + esc(card.scene) + '</p><h2>' + esc(card.question) + '</h2>' + paths;
      voice = card.id + '-scene';
    } else if (stage === 'compare' && both) {
      heading = middotLibrary.compareTitle;
      passage = card.choices.map((choice, i) => '<section class="mdt-effect mdt-pair" data-mdt-path="' + i + '">' +
        '<h2>' + esc(choice.label) + '</h2><p>' + esc(choice.response) + '</p></section>').join('') +
        '<p>'+esc(middotLibrary.compareText)+'</p><div class="mdt-listen-pair">' + action('hear-a', 'לשמיעת הגרסה הראשונה') + action('hear-b', 'לשמיעת הגרסה השנייה') + '</div>' +
        '<div class="mdt-forward">' + ask + '</div>';
      voice = 'middot-compare';
    } else if (stage === 'compare') {
      heading = current.label;
      passage = '<p class="mdt-effect" data-mdt-path="' + selected + '">' + esc(current.response) + '</p>' +
        '<h2>ומה היה קורה בגרסה השנייה?</h2>' + paths +
        '<div class="mdt-forward">' + ask + action('compare', 'שתי הגרסאות יחד') + '</div>';
      voice = card.id + (selected ? '-b' : '-a');
    } else if (stage === 'ask') {
      heading = 'עוד רגע בשיחה';
      passage = '<p class="mdt-question">' + esc(card.ask) + '</p>' +
        '<p class="mdt-reply">' + esc(card.reply) + '</p><div class="mdt-forward">' + ending + '</div>';
      voice = card.id + '-ask';
    } else {
      heading = card.reflection;
      passage = '<p class="mdt-practice">' + esc(card.tryIt) + '</p>';
      voice = card.id + '-try';
    }
    return {
      bar: action('back', '→ חזרה') + '<span class="mdt-context">' + esc(card.setting) + '</span>' + action('pass','לסיפור אחר'),
      heading, passage, aside:card.title, detail:'', voice,
      footer:exitLink() +
        (stage === 'scene' ? ask : ''),
    };
  }

  function render(focus = false) {
    if (disposed) return;
    const view = stage === 'library' ? library() : story();
    const layoutKey = stage + (stage === 'compare' ? (both ? '-both' : '-' + selected) : '');
    root.innerHTML = '<section class="kn-room mdt-room" dir="rtl" data-mdt-stage="' + stage + '" data-mdt-both="' + both +
      '" data-kn-id="' + esc(card?.id || shelfFilter) + '" data-stage="' + layoutKey + '"><nav class="mdt-bar" aria-label="ניווט בסיפורים">' +
      view.bar + '</nav><div class="mdt-spread"><aside class="mdt-art"><div class="mdt-art-caption"><span>' + esc(view.aside) + '</span>' +
      (view.detail ? '<p>' + esc(view.detail) + '</p>' : '') + '</div></aside>' +
      '<article class="kn-paper mdt-paper"><div class="kn-window"><div class="kn-passage"><h1 tabindex="-1">' + esc(view.heading) +
      '</h1>' + view.passage + '</div></div>' + pager + '</article></div>' +
      '<footer class="mdt-foot">' + view.footer + '</footer></section>';
    const slot = root.querySelector('[data-middot-preference]');
    if (slot) mountMiddotPreference(slot);
    if (styled) layout.attach(root.firstElementChild);
    else {
      // A failed optional stylesheet must still leave every story and exit
      // reachable. Natural scrolling needs no measured page geometry.
      const room = root.firstElementChild;
      room.style.display = 'block';
      room.style.overflow = 'auto';
      room.querySelector('.mdt-art').hidden = true;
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
    shelfFilter = event.target.value;
    render();
    root.querySelector('[data-mdt-filter]')?.focus({preventScroll:true});
  }
  root.addEventListener('click', handleClick);
  root.addEventListener('change', handleFilter);
  root.innerHTML = '<div class="st-loading"><p role="status">פותחות את הסיפורים…</p>' +
    exitLink() + '</div>';
  style().then(loaded => {
    if (disposed) return;
    styled = loaded;
    render();
  });
  function dispose() {
    disposed = true;
    layout.destroy();
    root.removeEventListener('click', handleClick);
    root.removeEventListener('change', handleFilter);
  }
  dispose.refreshProgress = () => {};
  return dispose;
}
