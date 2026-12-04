import { companionLines } from './companion-lines.js';
import { passportProgress } from './passport.js';
import { load } from './storage.js';

const cast = {
  kepler: { area: 'thinking', name: 'פרופסור קפלר', object: 'העיפרון של קפלר', glyph: '✎' },
  roni: { area: 'skills', name: 'רוני', object: 'הרדיו של רוני', glyph: ')))' },
  nitza: { area: 'physics', name: 'ניצה', object: 'הסרגל של ניצה', glyph: '▥' },
  lyra: { area: 'astronomy', name: 'לירה', object: 'הטלסקופ של לירה', glyph: '✦' },
  luma: { area: 'classroom', name: 'לומה', object: 'העלה של לומה', glyph: '❧' },
  pip: { area: 'english', name: 'פיפ', object: 'הכיס של פיפ', glyph: 'Aa' },
};
const speakerByArea = Object.fromEntries(Object.entries(cast).map(([id, member]) => [member.area, id]));
const routeTopics = {
  'class-clock': 'time', 'class-measure': 'units', analogies: 'verbal', context: 'verbal', logic: 'verbal',
  'english-words': 'english', 'english-radio': 'english', 'orbital-periods': 'orbit',
  'touch-typing': 'typing', 'hebrew-morse': 'morse', operators: 'operators', machines: 'machines', sequences: 'sequences',
};
const element = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
function button(cls, text) {
  const b = element('button', cls, text);
  b.type = 'button';
  return b;
}
function portrait(id, cls, gesture = false) {
  const img = element('img', cls);
  img.src = (gesture ? './assets/crew-gestures/' : './assets/crew-') + id + '.webp';
  img.alt = '';
  return img;
}
function topicsFor(trigger, character) {
  const explicit = trigger.closest('[data-companion-topic]')?.dataset.companionTopic;
  const path = location.hash.slice(1).split('/').filter(Boolean);
  // In a guest visit, stay with what the visitor knows. The small home portrait still opens the host's notebook.
  const host = trigger.closest('.crew-appearance')?.dataset.area;
  if (host && speakerByArea[host] !== character) return [cast[character].area, 'general'];
  const routeTopicsFirst = [...path].reverse().filter(id => !['area', 'passport'].includes(id));
  return [...new Set([explicit, ...routeTopicsFirst.map(t => routeTopics[t] || t), cast[character].area, 'map', 'general'].filter(Boolean))];
}
function ideasFor(lines, topics) {
  const ideas = lines.filter(line => line.kind === 'idea');
  const here = topics.flatMap(t => ideas.filter(line => line.topic === t));
  return [...new Set(here)];
}

// Remember only reading order, scoped to this tab and active profile. No XP or streak is involved.
const positions = new Map();
function nextLine(deck, key) {
  const scope = window.AstroAccounts?.scope() || 'guest';
  const storageKey = 'astromatika.companion.turn.v1.' + scope + '.' + key;
  let index = positions.get(storageKey);
  if (index === undefined) {
    try { index = Number(sessionStorage.getItem(storageKey)); } catch {}
  }
  if (!Number.isSafeInteger(index) || index < 0) index = 0;
  const line = deck[index % deck.length];
  positions.set(storageKey, (index + 1) % deck.length);
  try { sessionStorage.setItem(storageKey, String((index + 1) % deck.length)); } catch {}
  return line;
}
function keepsakeDeck(character, completedHere = false) {
  const progress = Math.max(Number(completedHere), passportProgress(cast[character].area, load));
  const count = [1, 3, 6].filter(goal => progress >= goal).length;
  return companionLines.filter(line => line.character === character && line.kind === 'keepsake').slice(0, count);
}
let conversation;
function closeConversation() { conversation?.close(); }
function start(trigger, character) {
  if (conversation || !cast[character] || window.AstroCrew?.quietMode()) return;
  const member = cast[character];
  const topics = topicsFor(trigger, character);
  const lines = companionLines.filter(line => line.character === character);
  const ideas = ideasFor(lines, topics);
  const stories = lines.filter(line => line.kind === 'pocket');
  const finished = Boolean(trigger.closest('[data-moment="complete"]'));
  const keepsakes = keepsakeDeck(character, finished);
  const dlg = element('dialog', 'pal-dialog');
  dlg.dir = 'rtl';
  dlg.dataset.speaker = character;
  dlg.setAttribute('aria-labelledby', 'pal-heading');
  const header = element('header', 'pal-head');
  const title = element('h2', '', member.name);
  title.id = 'pal-heading';
  title.tabIndex = -1;
  const voice = element('academy-voice', 'pal-voice');
  const exit = button('pal-close', '×');
  exit.setAttribute('aria-label', 'סגירת השיחה');
  header.append(title, voice, exit);
  const stage = element('div', 'pal-stage');
  const body = element('div', 'pal-portrait');
  body.dataset.speaker = character;
  const bubble = element('p', 'pal-bubble');
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-atomic', 'true');
  bubble.id = 'pal-says';
  dlg.setAttribute('aria-describedby', bubble.id);
  stage.append(body, bubble);
  const actions = element('div', 'pal-actions');
  const idea = button('pal-idea', 'עוד רעיון');
  idea.dataset.palKind = 'idea';
  const object = button('pal-object');
  object.dataset.palKind = 'pocket';
  const icon = element('i', '', member.glyph);
  icon.setAttribute('aria-hidden', 'true');
  object.append(icon, document.createTextNode(member.object));
  const keepsake = button('pal-keepsake', 'מה נשאר מהמסע?');
  keepsake.dataset.palKind = 'keepsake';
  keepsake.hidden = !keepsakes.length;
  actions.append(idea, object, keepsake);
  dlg.append(header, stage, actions);
  function show(kind, selected) {
    const deck = kind === 'idea' ? ideas : kind === 'pocket' ? stories : keepsakes;
    const record = selected || nextLine(deck, [character, kind, kind === 'idea' ? deck[0].topic : 'all'].join('.'));
    bubble.textContent = record.text;
    dlg.dataset.palLine = record.id;
    dlg.dataset.palKind = kind;
    // A new portrait node restarts a single short gesture without a timer or forced layout.
    body.replaceChildren(portrait(character, 'pal-avatar', kind !== 'idea' || record !== ideas[0]));
    window.AstroVoice?.setNarration({ id: record.id, speaker: character, text: record.text, auto: false }, dlg);
    window.AstroVoice?.play();
  }
  let closed = false;
  function cleanup() {
    if (closed) return;
    closed = true;
    window.AstroVoice?.clearLayer(dlg);
    if (dlg.open) dlg.close();
    dlg.remove();
    conversation = undefined;
    if (trigger.isConnected && !trigger.disabled) trigger.focus({ preventScroll: true });
  }
  exit.onclick = cleanup;
  dlg.addEventListener('close', cleanup, { once: true });
  dlg.addEventListener('click', event => {
    const control = event.target.closest('button[data-pal-kind]');
    if (control) show(control.dataset.palKind);
    if (event.target !== dlg || !event.detail) return;
    const r = dlg.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) cleanup();
  });
  conversation = { close: cleanup };
  document.body.append(dlg);
  const teaser = lines.find(line => line.id === trigger.closest('.crew-appearance')?.dataset.palTeaser);
  show(teaser?.kind || (finished ? 'keepsake' : 'idea'), teaser);
  dlg.showModal();
  title.focus({ preventScroll: true });

}
function addPortraitButton(img, character) {
  if (!cast[character] || img.closest('button,a,[role="button"]')) return;
  const control = button('pal-picture');
  control.dataset.palOpen = character;
  control.setAttribute('aria-haspopup', 'dialog');
  control.setAttribute('aria-label', 'לשיחה עם ' + cast[character].name);
  img.before(control);
  control.append(img);
  control.disabled = Boolean(window.AstroCrew?.quietMode());
}
function offerRestNote(appearance) {
  const turn = Number(appearance.dataset.crewTurn);
  if (turn % 3 !== 1 || appearance.dataset.palTeaser) return;
  const quote = appearance.querySelector('.crew-copy > span');
  if (!quote) return;
  const kind = appearance.dataset.moment === 'complete' ? 'keepsake' : 'pocket';
  const character = appearance.dataset.speaker;
  const lines = kind === 'keepsake' ? keepsakeDeck(character, true) :
    companionLines.filter(line => line.kind === kind && line.character === character);
  const record = lines[Math.floor(turn / 3) % lines.length];
  const opening = record?.text.match(/^.{1,48}?[.!?]/u)?.[0];
  if (opening) {
    quote.textContent = opening;
    appearance.dataset.palTeaser = record.id;
    if (window.AstroVoice?.follow && !window.AstroVoice.muted) {
      const route = location.href;
      const scope = window.AstroAccounts?.scope();
      // One opportunity at a resting screen. Navigation, another voice, a dialog or typing takes priority.
      setTimeout(() => {
        if (!appearance.isConnected || location.href !== route || window.AstroAccounts?.scope() !== scope ||
            window.AstroCrew?.quietMode() || document.querySelector('dialog[open]') ||
            document.activeElement?.matches('input,textarea,select,[contenteditable=true]')) return;
        window.AstroVoice?.tryAside({ id: record.id, speaker: character, text: record.text });
      }, 5200);
    }
  }
}
function mount(root) {
  if (!root.querySelectorAll) return;
  const all = selector => [...(root.matches?.(selector) ? [root] : []), ...root.querySelectorAll(selector)];
  for (const appearance of all('.crew-appearance[data-crew-turn]')) offerRestNote(appearance);
  for (const slot of all('[data-companion-area]')) {
    const id = speakerByArea[slot.dataset.companionArea];
    if (!id || slot.querySelector('[data-pal-open]')?.dataset.palOpen === id) continue;
    const talk = button('pal-chip');
    talk.dataset.palOpen = id;
    talk.setAttribute('aria-haspopup', 'dialog');
    talk.setAttribute('aria-label', 'לשיחה עם ' + cast[id].name);
    talk.append(portrait(id, ''), document.createTextNode(cast[id].name));
    slot.replaceChildren(talk);
  }
  for (const img of all('img.sc-guide-face, .vw-welcome > img, img.mi-roni')) {
    addPortraitButton(img, img.dataset.voiceSpeaker || 'pip');
  }
}
function quietChanged() {
  const quiet = Boolean(window.AstroCrew?.quietMode());
  for (const control of document.querySelectorAll('.pal-kepler,.pal-picture')) control.disabled = quiet;
  if (quiet) closeConversation();
}
document.addEventListener('click', event => {
  let control = event.target.closest?.('[data-pal-open]');
  if (!control && event.target.matches?.('.crew-face,.crew-home-face')) {
    const wrapper = event.target.closest('.crew-appearance');
    control = wrapper?.querySelector('.pal-name');
    if (control && event.target.classList.contains('crew-home-face')) {
      event.preventDefault();
      start(control, speakerByArea[wrapper.dataset.area]);
      return;
    }
  }
  if (!control || !cast[control.dataset.palOpen] || window.AstroCrew?.quietMode()) return;
  event.preventDefault();
  event.stopPropagation();
  start(control, control.dataset.palOpen);
}, true);
const observer = new MutationObserver(records => {
  for (const record of records) {
    if (record.type === 'attributes') mount(record.target);
    else for (const child of record.addedNodes) mount(child);
  }
});
observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-companion-area'] });
mount(document);
quietChanged();
window.addEventListener('academy-crew-quiet', quietChanged);
window.addEventListener('academy-account-changing', closeConversation);
window.addEventListener('hashchange', closeConversation);
window.addEventListener('pagehide', closeConversation);
