import { encounters, mountEncounter } from './companion-encounters.js';
import { companionLines } from './companion-lines.js';
import { passportProgress } from './passport.js';
import { load } from './storage.js';
import { journeyProgress } from './companion-progress.js';

const cast = {
  kepler: { area: 'thinking', name: 'פרופסור קפלר', story: 'סיפור מהמחברת', glyph: '✎' },
  roni: { area: 'skills', name: 'רוני', story: 'סיפור מהשידור', glyph: ')))' },
  nitza: { area: 'physics', name: 'ניצה', story: 'סיפור מהמעבדה', glyph: '▥' },
  lyra: { area: 'astronomy', name: 'לירה', story: 'סיפור מהמצפה', glyph: '✦' },
  luma: { area: 'classroom', name: 'לומה', story: 'סיפור מהחממה', glyph: '❧' },
  pip: { area: 'english', name: 'פיפ', story: 'סיפור מהדרך', glyph: 'Aa' },
};
const speakerByArea = Object.fromEntries(Object.entries(cast).map(([id, member]) => [member.area, id]));
speakerByArea.body = 'nitza';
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

// A teaser can stay on screen and play after the learner changes languages.
// Choose existing recordings that work on either tab of Pip's map.
const pipMapLines = companionLines.filter(line => [
  'pal-pip-listen', 'pal-pip-sentence', 'pal-pip-sounds', 'pal-pip-recover', 'pal-pip-dictionary', 'pal-pip-whisper',
].includes(line.id));
const pipMapTeasers = pipMapLines.filter(line => line.kind === 'pocket' || ['map', 'knowledge', 'general'].includes(line.topic));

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
function start(trigger, character, atInstrument = false) {
  if (conversation || !cast[character] || window.AstroCrew?.quietMode()) return;
  const member = cast[character];
  const italian = character === 'pip' && trigger.closest('[data-map="english"][data-language="it"]');
  const lines = italian ? pipMapLines : companionLines.filter(line => line.character === character);
  const ideas = italian ? lines.filter(line => line.kind === 'idea') : ideasFor(lines, topicsFor(trigger, character));
  const stories = lines.filter(line => line.kind === 'pocket');
  const finished = Boolean(trigger.closest('[data-moment="complete"]'));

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
  const idea = button('pal-idea', 'טיפ מהצוות');
  idea.dataset.palKind = 'idea';
  const object = button('pal-object');
  object.dataset.palKind = 'pocket';
  const icon = element('i', '', member.glyph);
  icon.setAttribute('aria-hidden', 'true');
  object.append(icon, document.createTextNode(member.story));
  const progress = button('pal-progress', 'ההתקדמות שלי');
  const experiment = encounters[character];
  const instrument = button('pal-bench-open', experiment.tool);
  instrument.dataset.palEncounter = character;
  actions.append(instrument, progress, idea, object);
  const bench = element('section','pal-bench');
  bench.hidden = true;
  const surface = element('div','pal-surface');
  const directions = element('p','pal-directions');
  directions.id = 'pal-directions';
  const footer = element('footer','pal-bench-foot');
  const chat = button('pal-chat', 'חזרה לשיחה');
  footer.append(chat);
  bench.append(surface, directions, footer);
  const itinerary = element('section', 'pal-itinerary');
  itinerary.hidden = true;
  dlg.append(header, stage, actions, bench, itinerary);
  let dismissBench;
  function openBench() {
    if (!bench.hidden) return;
    stage.hidden = actions.hidden = true;
    bench.hidden = false;
    dlg.classList.add('pal-at-bench');
    title.textContent = experiment.title;
    dlg.setAttribute('aria-describedby',directions.id);
    function respond(kind,play) {
      const id = 'encounter-'+character+'-'+kind;
      if (dlg.dataset.palLine === id) return;
      directions.textContent = experiment[kind];
      dlg.dataset.palLine = id;
      dlg.dataset.palKind = 'encounter';
      window.AstroVoice?.setNarration({id,speaker:character,text:experiment[kind],auto:false},dlg);
      if (play) window.AstroVoice?.play(false, undefined, true);
    }
    dismissBench = mountEncounter(surface,character,respond);
    if (dlg.open) title.focus({preventScroll:true});
  }
  instrument.onclick = openBench;
  let previous;
  progress.onclick = () => {
    const path = location.hash.slice(1).split('/');
    const area = trigger.closest('.crew-appearance')?.dataset.area || member.area;
    const launch = document.querySelector('[data-journey-launch], [data-journey-unlock]');
    const destination = launch && {
      href: launch.getAttribute('href'),
      action: launch.dataset.stationName || launch.textContent.trim(),
      station: launch.dataset.stationId,
    };
    const journey = journeyProgress({
      area, path, math: location.pathname.endsWith('/math.html'), launch: destination,
    }, load);
    stage.hidden = actions.hidden = true;
    itinerary.hidden = false;
    title.textContent = progress.textContent;
    dlg.dataset.palKind = 'progress';
    const name = element('p', 'pal-track', journey.title);
    const summary = element('strong', 'pal-tally', journey.label);
    const detail = element('p', 'pal-milestone', journey.detail);
    const measurements = element('div', 'pal-measures');
    measurements.id = 'pal-measures';
    measurements.append(name, summary);
    if (journey.total) {
      const meter = element('progress', 'pal-meter');
      meter.max = journey.total;
      meter.value = journey.done;
      meter.setAttribute('aria-label', journey.label);
      measurements.append(meter);
    }
    measurements.append(detail);
    const host = speakerByArea[journey.track];
    const explanation = encounters[host]?.seals;
    const speaker = explanation ? host : character;
    if (explanation && journey.done < journey.total)
      measurements.append(element('p', 'pal-how', explanation));
    const returnToChat = button('pal-chat', 'חזרה לשיחה');
    returnToChat.onclick = () => returnFrom(progress);
    const next = element('a', 'pal-next', journey.station ? 'לתחנה · ' + journey.action : journey.action);
    next.href = journey.href;
    if (next.href === location.href) next.textContent = 'חזרה למשחק';
    next.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (next.href === location.href) event.preventDefault();
      cleanup();
    });
    const steps = element('footer', 'pal-bench-foot');
    steps.append(next, returnToChat);
    itinerary.replaceChildren(measurements, steps);
    dlg.setAttribute('aria-describedby', measurements.id);
    const id = explanation && journey.done < journey.total ? 'encounter-' + speaker + '-seals' : 'pal-current-progress';
    const text = [...measurements.children].map(child => child.textContent).filter(Boolean).join('. ');
    dlg.dataset.palLine = id;
    window.AstroVoice?.setNarration({id, text, speaker, auto:false, exactOnly:true}, dlg);
    if (window.AstroVoice?.follow) window.AstroVoice.play(false, undefined, true);
    title.focus({preventScroll:true});
  };
  chat.onclick = () => returnFrom(instrument);
  function returnFrom(control) {
    dismissBench?.();dismissBench = undefined;
    bench.hidden = itinerary.hidden = true;
    stage.hidden = actions.hidden = false;
    dlg.classList.remove('pal-at-bench');
    title.textContent = member.name;
    dlg.setAttribute('aria-describedby',bubble.id);
    show(previous?.kind || 'idea', previous, false);
    control.focus({preventScroll:true});
  }
  function show(kind, selected, play = true) {
    const deck = kind === 'idea' ? ideas : kind === 'pocket' ? stories : keepsakeDeck(character, true);
    const record = selected || nextLine(deck, [character, kind, kind === 'idea' ? deck[0].topic : 'all'].join('.'));
    previous = record;
    bubble.textContent = record.text;
    dlg.dataset.palLine = record.id;
    dlg.dataset.palKind = kind;
    // A new portrait node restarts a single short gesture without a timer or forced layout.
    body.replaceChildren(portrait(character, 'pal-avatar', kind !== 'idea' || record !== ideas[0]));
    window.AstroVoice?.setNarration({ id: record.id, speaker: character, text: record.text, auto: false }, dlg);
    if (play) window.AstroVoice?.play(false, undefined, true);
  }
  let closed = false;
  function cleanup() {
    if (closed) return;
    closed = true;
    dismissBench?.();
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
  if (atInstrument) openBench();
  else show(teaser?.kind || (finished ? 'keepsake' : 'idea'), teaser);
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
    character === 'pip' && appearance.closest('[data-map="english"]') ? pipMapTeasers :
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
  for (const img of all('.crew-face,.crew-home-face')) {
    const appearance = img.closest('.crew-appearance');
    if (!appearance || !appearance.querySelector('.pal-name')) continue;
    const id = img.classList.contains('crew-home-face') ? speakerByArea[appearance.dataset.area] : appearance.dataset.speaker;
    if (!encounters[id]) continue;
    img.dataset.palOpen = id;
    img.tabIndex = 0;
    img.setAttribute('role','button');
    img.setAttribute('aria-label',encounters[id].tool);
    img.setAttribute('aria-haspopup','dialog');
  }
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
  const control = event.target.closest?.('[data-pal-open]');
  if (!control || !cast[control.dataset.palOpen] || window.AstroCrew?.quietMode()) return;
  event.preventDefault();
  event.stopPropagation();
  start(control, control.dataset.palOpen, event.target.matches?.('.crew-face,.crew-home-face'));
}, true);
// The illustration itself is the entrance; Enter and Space also work without
// adding another visible button beside the character's speech.
document.addEventListener('keydown', event => {
  if (event.repeat || !['Enter',' '].includes(event.key) || !event.target.matches?.('img[data-pal-open]')) return;
  event.preventDefault();
  event.target.click();
});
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
