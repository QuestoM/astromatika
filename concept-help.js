// A term stays in its sentence. Hover/focus gives a short gloss; a deliberate
// tap opens a card for listening, exploring related terms, or reading further.
let instance = 0;
const word = /[\p{L}\p{N}]/u;
const escapePattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function markConcepts(container, ids, entries) {
  const aliases = new Map();
  for (const id of ids) {
    for (const alias of [entries[id].label, ...entries[id].aliases]) {
      if (!aliases.has(alias)) aliases.set(alias, id);
    }
  }
  const alternatives = [...aliases.keys()].sort((a, b) => b.length - a.length);
  if (!alternatives.length) return;
  const pattern = new RegExp(alternatives.map(escapePattern).join('|'), 'gu');
  const used = new Set();
  for (const paragraph of container.querySelectorAll('p')) {
    // Restrict markup to ordinary instructional prose, never choices or labels.
    for (const node of [...paragraph.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const text = node.data;
      const fragment = document.createDocumentFragment();
      let end = 0;
      for (const match of text.matchAll(pattern)) {
        const start = match.index, stop = start + match[0].length;
        const id = aliases.get(match[0]);
        if (used.has(id) || word.test(text[stop] || '')) continue;
        // Attached Hebrew articles and prepositions belong to the same word.
        // Keep them on the same line as the noun, even on a narrow screen.
        const prefix = text.slice(0, start).match(/[\p{L}\p{N}]+$/u)?.[0];
        if (prefix && !/^[ובכלמשה]{1,2}$/.test(prefix)) continue;
        const wordStart = start - (prefix?.length || 0);
        const displayed = text.slice(wordStart, stop);
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'concept-term';
        trigger.dataset.concept = id;
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-label', displayed + ' · הסבר');
        trigger.textContent = displayed;
        fragment.append(text.slice(end, wordStart), trigger);
        end = stop;
        used.add(id);
        if (used.size === 3) break;
      }
      if (end) {
        fragment.append(text.slice(end));
        node.replaceWith(fragment);
      }
      if (used.size === 3) return;
    }
  }
}

export function mountConceptHelp(root, {entries, topics, narration, onOpen, fallbackFocus, allowDepth = () => true}) {
  const uid = 'concept-' + (++instance);
  const owner = uid + '-voice';
  const abort = new AbortController();
  const opt = {signal: abort.signal};
  const preview = document.createElement('aside');
  preview.id = uid + '-preview';
  preview.className = 'concept-preview';
  preview.dir = 'rtl';
  preview.setAttribute('role', 'tooltip');
  preview.hidden = true;
  const card = document.createElement('dialog');
  card.className = 'concept-card';
  card.dir = 'rtl';
  card.setAttribute('aria-labelledby', uid + '-title');
  card.innerHTML =
    '<div class="concept-top"><h2 id="' + uid + '-title" tabindex="-1"></h2>' +
      '<button type="button" data-concept-close aria-label="סגירת ההסבר">×</button></div>' +
    '<p class="concept-copy" aria-live="polite"></p>' +
    '<p class="concept-notation" hidden>סימון בין־לאומי · <bdi dir="ltr"></bdi></p>' +
    '<div class="concept-actions"><button type="button" data-concept-listen></button>' +
      '<button type="button" data-concept-depth></button></div>' +
    '<nav class="concept-nav" aria-label="עוד מושגים בניסוי">' +
      '<button type="button" data-concept-prev aria-label="המושג הקודם">→</button>' +
      '<span></span>' +
      '<button type="button" data-concept-next aria-label="המושג הבא">←</button></nav>';
  document.body.append(preview, card);
  const title = card.querySelector('h2'), copy = card.querySelector('p');
  const listen = card.querySelector('[data-concept-listen]'), depth = card.querySelector('[data-concept-depth]');
  const nav = card.querySelector('nav'), prev = nav.firstElementChild, next = nav.lastElementChild;
  let anchor, previewAnchor, suppressPreview, term, expanded, hideTimer;
  const voice = () => window.AstroVoice;
  function place(box, trigger) {
    if (box.hidden || (box === card && !card.open)) return;
    const viewport = window.visualViewport;
    const x = viewport?.offsetLeft || 0, y = viewport?.offsetTop || 0;
    const w = viewport?.width || innerWidth, h = viewport?.height || innerHeight;
    const bounds = box.getBoundingClientRect();
    const target = trigger?.isConnected ? trigger.getBoundingClientRect() : null;
    const mobileCard = box === card && (w < 610 || h < 450);
    const left = mobileCard || !target ? x + (w - bounds.width) / 2 : target.right - bounds.width;
    const top = mobileCard || !target ? y + (h - bounds.height) / 2 :
      target.bottom + bounds.height + 12 <= y + h ? target.bottom + 6 : target.top - bounds.height - 6;
    box.style.left = Math.max(x + 6, Math.min(left, x + w - bounds.width - 6)) + 'px';
    box.style.top = Math.max(y + 6, Math.min(top, y + h - bounds.height - 6)) + 'px';
  }
  function hidePreview() {
    clearTimeout(hideTimer);
    preview.hidden = true;
    previewAnchor?.removeAttribute('aria-describedby');
    previewAnchor = null;
  }
  function showPreview(trigger) {
    if (!trigger || card.open || trigger === suppressPreview || !entries[trigger.dataset.concept]) return;
    hidePreview();
    previewAnchor = trigger;
    preview.textContent = entries[trigger.dataset.concept].brief;
    preview.hidden = false;
    trigger.setAttribute('aria-describedby', preview.id);
    place(preview, trigger);
  }
  function updateListen() {
    if (!card.open) return;
    const player = voice();
    listen.disabled = !player || player.muted;
    const active = !!player?.active;
    listen.setAttribute('aria-pressed', String(active));
    listen.textContent = !player ? 'ההקראה אינה זמינה' : player.muted ? 'הקול מושתק' :
      active ? '■  עצירת ההקראה' : player.notice ? 'ההקראה לא זמינה · נסי שוב' : '▷  שמיעת ההסבר';
  }
  function present() {
    const entry = entries[term];
    title.textContent = entry.label;
    copy.textContent = expanded ? entry.more : entry.brief;
    const notation = card.querySelector('.concept-notation');
    notation.hidden = !expanded || !entry.notation;
    notation.querySelector('bdi').textContent = entry.example || entry.notation || '';
    depth.hidden = !entry.more || !allowDepth(term);
    depth.setAttribute('aria-expanded', String(expanded));
    depth.textContent = expanded ? 'להסבר הקצר' : 'לגלות עוד';
    const ids = topics(term);
    const index = ids.indexOf(term);
    nav.hidden = index < 0 || ids.length <= 1;
    prev.disabled = index === 0;
    next.disabled = index === ids.length - 1;
    nav.querySelector('span').textContent = 'מושג ' + (index + 1) + ' מתוך ' + ids.length;
    voice()?.setNarration({...narration(term, expanded), auto:false, exactOnly:true}, owner);
    updateListen();
    place(card, anchor);
  }
  function restore() {
    if (!anchor) return;
    const original = anchor;
    anchor = null;
    voice()?.clearLayer(owner, {allowAutoplay:false});
    if (!root.isConnected) return;
    // Pagination may replace an otherwise unchanged paragraph during resize.
    const replacement = [...root.querySelectorAll('[data-concept]')].find(
      node => node.dataset.concept === original.dataset.concept && node.getClientRects().length);
    const back = original.isConnected ? original : replacement || fallbackFocus?.();
    suppressPreview = back;
    back?.focus({preventScroll:true});
  }
  function close(restoreFocus = true) {
    hidePreview();
    if (!card.open) return;
    suppressPreview = anchor;
    card.close();
    if (restoreFocus) restore();
    else {
      anchor = null;
      voice()?.clearLayer(owner, {allowAutoplay:false});
    }
  }
  root.addEventListener('click', event => {
    const trigger = event.target.closest('[data-concept]');
    if (!trigger || !entries[trigger.dataset.concept]) return;
    hidePreview();
    anchor = trigger;
    term = trigger.dataset.concept;
    expanded = false;
    onOpen?.();
    card.showModal();
    present();
    title.focus({preventScroll:true});
  }, opt);
  root.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const trigger = event.target.closest('[data-concept]');
    if (trigger && !trigger.contains(event.relatedTarget)) showPreview(trigger);
  }, opt);
  root.addEventListener('focusin', event => {
    const trigger = event.target.closest('[data-concept]');
    if (trigger?.matches(':focus-visible')) showPreview(trigger);
  }, opt);
  root.addEventListener('pointerout', event => {
    const trigger = event.target.closest('[data-concept]');
    if (!trigger || trigger.contains(event.relatedTarget)) return;
    if (trigger === suppressPreview) suppressPreview = null;
    hideTimer = setTimeout(hidePreview, 180);
  }, opt);
  root.addEventListener('focusout', event => {
    if (event.target === suppressPreview) suppressPreview = null;
    if (event.target === previewAnchor) hidePreview();
  }, opt);
  preview.addEventListener('pointerenter', () => clearTimeout(hideTimer), opt);
  preview.addEventListener('pointerleave', hidePreview, opt);
  card.addEventListener('cancel', event => { event.preventDefault(); close(); }, opt);
  card.addEventListener('click', event => {
    if (event.target === card) {
      const rect = card.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-concept-close')) return close();
    if (button === listen) {
      if (voice()?.muted) return;
      if (listen.getAttribute('aria-pressed') === 'true') voice()?.stop();
      else voice()?.play();
      return;
    }
    if (button === depth) expanded = !expanded;
    else if (button === next || button === prev) {
      const ids = topics(term);
      term = ids[ids.indexOf(term) + (button === next ? 1 : -1)];
      expanded = false;
    }
    present();
    if (button !== depth) title.focus({preventScroll:true});
  }, opt);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || (!card.open && preview.hidden)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (card.open) close();
    else { suppressPreview = previewAnchor; hidePreview(); }
  }, {capture:true, signal:abort.signal});
  function reposition() {
    if (card.open) place(card, anchor);
    else if (previewAnchor?.isConnected) place(preview, previewAnchor);
    else hidePreview();
  }
  window.addEventListener('academy-voice-change', updateListen, opt);
  window.addEventListener('resize', reposition, opt);
  window.visualViewport?.addEventListener('resize', reposition, opt);
  return {
    close,
    dispose() {
      close(false);
      abort.abort();
      card.remove();
      preview.remove();
    },
  };
}
