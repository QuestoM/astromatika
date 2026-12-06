import { scienceTipPreview, scienceTipReading } from './science-tip-previews.js';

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
  preview.innerHTML = '<span class="concept-preview-copy"></span><span class="concept-reading" hidden></span><small class="concept-hint"></small>';
  const card = document.createElement('dialog');
  card.id = uid + '-card';
  card.className = 'concept-card';
  card.dir = 'rtl';
  card.setAttribute('aria-labelledby', uid + '-title');
  card.innerHTML =
    '<div class="concept-top"><h2 id="' + uid + '-title" tabindex="-1"></h2>' +
      '<button type="button" data-concept-close aria-label="סגירת ההסבר">×</button></div>' +
    '<p id="' + uid + '-copy" class="concept-copy" aria-live="polite"></p>' +
    '<p class="concept-reading" hidden></p>' +
    '<p class="concept-notation" hidden>סימון בין־לאומי · <bdi dir="ltr"></bdi></p>' +
    '<div class="concept-actions"><button type="button" data-concept-listen></button>' +
      '<button type="button" data-concept-depth></button></div>' +
    '<nav class="concept-nav" aria-label="עוד מושגים בניסוי">' +
      '<button type="button" data-concept-prev aria-label="המושג הקודם">→</button>' +
      '<span></span><button type="button" data-concept-next aria-label="המושג הבא">←</button></nav>';
  document.body.append(preview, card);
  const title = card.querySelector('h2'), copy = card.querySelector('.concept-copy');
  const previewCopy = preview.querySelector('.concept-preview-copy'), hint = preview.querySelector('.concept-hint');
  const listen = card.querySelector('[data-concept-listen]'), depth = card.querySelector('[data-concept-depth]');
  const nav = card.querySelector('nav'), prev = nav.firstElementChild, next = nav.lastElementChild;
  let anchor, lastRect, term, expanded, closing, pointerInPreview, hideTimer, frame;
  const voice = () => window.AstroVoice;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const triggerOf = element => element?.closest?.('[data-concept]');
  const shortText = id => scienceTipPreview(id) || entries[id].brief;
  const boundsOf = () => {
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? innerWidth, height = viewport?.height ?? innerHeight;
    return {left, top, right:left + width, bottom:top + height, width, height};
  };

  function describe(trigger, id) {
    if (!trigger) return;
    const ids = (trigger.getAttribute('aria-describedby') || '').split(/\s+/)
      .filter(token => token && token !== preview.id && token !== copy.id);
    if (id) ids.push(id);
    if (ids.length) trigger.setAttribute('aria-describedby', ids.join(' '));
    else trigger.removeAttribute('aria-describedby');
  }

  // The pagination engine clones paragraphs during resize. Resolve the same
  // occurrence, even when both measurements contain the same unit.
  function visibleAnchor() {
    if (anchor.isConnected && anchor.getClientRects().length) return anchor;
    const candidates = [...root.querySelectorAll('[data-concept]')].filter(node =>
      node.dataset.concept === anchor.dataset.concept && node.className === anchor.className &&
      !node.closest('[aria-hidden="true"],[hidden],[inert]') && node.getClientRects().length &&
      getComputedStyle(node).visibility === 'visible');
    const distance = node => {
      const r = node.getBoundingClientRect();
      return lastRect ? Math.hypot(r.left - lastRect.left, r.top - lastRect.top) : 0;
    };
    return candidates.sort((a, b) => distance(a) - distance(b))[0];
  }

  function currentReading(box) {
    const line = box.querySelector('.concept-reading');
    const value = term === anchor.dataset.concept && allowDepth(term) && !(box === card && expanded)
      ? scienceTipReading(term, anchor.dataset.value) : '';
    if (line.textContent !== value) line.textContent = value;
    line.hidden = !value;
  }

  function position() {
    if (!anchor) return;
    const box = card.open ? card : preview;
    const target = visibleAnchor();
    if (!target) return close(false);
    if (anchor !== target) {
      releaseAnchor();
      bindAnchor(target, card.open);
    }
    const rect = target.getBoundingClientRect(), view = boundsOf();
    if (rect.bottom <= view.top || rect.top >= view.bottom || rect.right <= view.left || rect.left >= view.right)
      return close(false);
    lastRect = rect;
    currentReading(box);
    const margin = 8, gap = 9;
    const room = {
      below:view.bottom - margin - rect.bottom - gap, above:rect.top - view.top - margin - gap,
      left:rect.left - view.left - margin - gap, right:view.right - margin - rect.right - gap,
    };
    const maxWidth = view.width - 2 * margin, maxHeight = view.height - 2 * margin;
    box.style.setProperty('--concept-max-width', maxWidth + 'px');
    box.style.setProperty('--concept-max-height', maxHeight + 'px');
    box.removeAttribute('data-scroll');
    // The small arrow extends beyond the border. Measure the content alone so
    // an arrow along the bottom edge doesn't falsely enable scrolling.
    box.removeAttribute('data-side');
    const natural = box.getBoundingClientRect();
    const desiredHeight = Math.max(natural.height, box.scrollHeight + 2);
    let side = room.below >= desiredHeight ? 'below' : room.above >= desiredHeight ? 'above' :
      room.above > room.below ? 'above' : 'below';
    if (room[side] < desiredHeight) {
      const horizontal = room.left >= room.right ? 'left' : 'right';
      if (room[horizontal] >= Math.min(natural.width, 250)) side = horizontal;
    }
    const vertical = side === 'above' || side === 'below';
    const height = vertical ? Math.max(1, room[side]) : maxHeight;
    if (!vertical) box.style.setProperty('--concept-max-width', room[side] + 'px');
    box.style.setProperty('--concept-max-height', height + 'px');
    box.toggleAttribute('data-scroll', box.scrollHeight > box.clientHeight + 1);
    const {width: w, height: h} = box.getBoundingClientRect();
    const midX = rect.left + rect.width / 2, midY = rect.top + rect.height / 2;
    const corner = 12;
    function aligned(mid, size, start, end) {
      const normal = clamp(mid - size / 2, start + margin, end - margin - size);
      // A single degree sign can sit closer to the screen edge than the
      // rounded corner. Slide the bubble just far enough to aim at the glyph.
      const nearest = clamp(mid, normal + corner, normal + size - corner);
      return clamp(normal + mid - nearest, start + 2, end - size - 2);
    }
    const left = vertical ? aligned(midX, w, view.left, view.right) :
      clamp(side === 'left' ? rect.left - gap - w : rect.right + gap, view.left + margin, view.right - margin - w);
    const top = vertical ? clamp(side === 'above' ? rect.top - gap - h : rect.bottom + gap, view.top + margin, view.bottom - margin - h) :
      aligned(midY, h, view.top, view.bottom);
    box.dataset.side = side;
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    box.style.setProperty('--concept-arrow-x', clamp(midX - left, corner, w - corner) + 'px');
    box.style.setProperty('--concept-arrow-y', clamp(midY - top, corner, h - corner) + 'px');
  }
  function schedulePosition() {
    if (anchor && !frame) frame = requestAnimationFrame(() => { frame = 0; position(); });
  }
  const observer = new MutationObserver(records => {
    if (anchor && (!anchor.isConnected || records.some(record => record.target === anchor || record.target.contains(anchor))))
      schedulePosition();
  });
  const sizeObserver = new ResizeObserver(schedulePosition);
  function bindAnchor(target, pinned) {
    anchor = target;
    // An empty title also suppresses native titles inherited from a container.
    if (target.title || target.parentElement?.closest('[title]')) target.setAttribute('title', '');
    describe(target, pinned ? copy.id : preview.id);
    target.setAttribute('aria-expanded', String(pinned));
    target.setAttribute('aria-controls', card.id);
    observer.observe(root, {childList:true, subtree:true, attributes:true, attributeFilter:['class','style','hidden','data-value']});
    sizeObserver.observe(target);
    sizeObserver.observe(pinned ? card : preview);
  }
  function releaseAnchor() {
    observer.disconnect();
    sizeObserver.disconnect();
    describe(anchor);
    anchor?.setAttribute('aria-expanded', 'false');
    anchor = null;
  }
  function close(restoreFocus = true) {
    clearTimeout(hideTimer);
    cancelAnimationFrame(frame);
    frame = 0;
    if (!anchor) return;
    const pinned = card.open;
    const current = visibleAnchor();
    const back = restoreFocus && pinned && (current || fallbackFocus?.());
    closing = true;
    if (current && current !== anchor) {
      describe(current);
      current.setAttribute('aria-expanded', 'false');
    }
    releaseAnchor();
    preview.hidden = true;
    pointerInPreview = false;
    if (pinned) {
      card.close();
      voice()?.clearLayer(owner, {allowAutoplay:false});
      if (back && root.isConnected) back.focus({preventScroll:true});
    }
    closing = false;
  }
  function showPreview(trigger, keyboard = false) {
    if (closing || card.open || !trigger || !entries[trigger.dataset.concept]) return;
    clearTimeout(hideTimer);
    if (anchor !== trigger) {
      releaseAnchor();
      bindAnchor(trigger, false);
    }
    term = trigger.dataset.concept;
    previewCopy.textContent = shortText(term);
    hint.textContent = keyboard ? 'Enter להרחבה ולהקראה' : 'לחצי להרחבה ולהקראה';
    preview.hidden = false;
    position();
  }
  function updateListen() {
    if (!card.open) return;
    const player = voice();
    listen.disabled = !player || player.muted;
    const active = !!player?.active;
    listen.setAttribute('aria-pressed', String(active));
    listen.textContent = !player ? 'ההקראה אינה זמינה' : player.muted ? 'הקול מושתק' :
      active ? '■  עצירת ההקראה' : player.notice ? 'ההקראה לא זמינה · נסי שוב' : '▷  שמיעת ההסבר';
    schedulePosition();
  }
  function present() {
    const entry = entries[term];
    title.textContent = term.startsWith('unit-') ? entry.brief : entry.label;
    copy.textContent = expanded ? entry.more : shortText(term);
    const notation = card.querySelector('.concept-notation');
    notation.hidden = !expanded || !entry.notation;
    notation.querySelector('bdi').textContent = entry.example || entry.notation || '';
    depth.hidden = !entry.more || !allowDepth(term);
    depth.setAttribute('aria-expanded', String(expanded));
    depth.textContent = expanded ? 'להסבר הקצר' : 'לגלות עוד';
    const ids = topics(term);
    const index = ids.indexOf(term);
    nav.hidden = index < 0 || ids.length <= 1 || !allowDepth(term);
    prev.disabled = index === 0;
    next.disabled = index === ids.length - 1;
    nav.querySelector('span').textContent = 'מושג ' + (index + 1) + ' מתוך ' + ids.length;
    voice()?.setNarration({...narration(term, expanded), auto:false, exactOnly:true}, owner);
    updateListen();
    position();
  }

  function pin(trigger) {
    if (!trigger || !entries[trigger.dataset.concept]) return;
    if (card.open && anchor === trigger) return close();
    close(false);
    onOpen?.();
    bindAnchor(trigger, true);
    term = trigger.dataset.concept;
    expanded = false;
    card.show();
    present();
    if (card.open) title.focus({preventScroll:true});
  }
  root.addEventListener('click', event => pin(triggerOf(event.target)), opt);
  preview.addEventListener('click', () => pin(anchor), opt);
  root.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const trigger = triggerOf(event.target);
    if (trigger && !trigger.contains(event.relatedTarget)) showPreview(trigger);
  }, opt);
  root.addEventListener('focusin', event => {
    const trigger = triggerOf(event.target);
    if (trigger?.matches(':focus-visible')) showPreview(trigger, true);
  }, opt);
  function deferHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!card.open && !pointerInPreview && document.activeElement !== anchor) close(false);
    }, 220);
  }
  root.addEventListener('pointerout', event => {
    if (event.pointerType === 'mouse' && anchor?.contains(event.target) && !anchor.contains(event.relatedTarget)) deferHide();
  }, opt);
  root.addEventListener('focusout', event => {
    if (!card.open && event.target === anchor && !pointerInPreview) close(false);
  }, opt);
  preview.addEventListener('pointerenter', () => { pointerInPreview = true; clearTimeout(hideTimer); }, opt);
  preview.addEventListener('pointerleave', () => { pointerInPreview = false; deferHide(); }, opt);
  function dismissOutside(event) {
    if (!anchor || closing || anchor.contains(event.target) || preview.contains(event.target) || card.contains(event.target)) return;
    close(false);
  }
  document.addEventListener('pointerdown', dismissOutside, {capture:true, signal:abort.signal});
  document.addEventListener('click', dismissOutside, {capture:true, signal:abort.signal});
  document.addEventListener('focusin', dismissOutside, {capture:true, signal:abort.signal});
  card.addEventListener('click', event => {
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
    if (event.key !== 'Escape' || !anchor) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    close();
  }, {capture:true, signal:abort.signal});
  window.addEventListener('academy-voice-change', updateListen, opt);
  window.addEventListener('resize', schedulePosition, opt);
  window.addEventListener('scroll', schedulePosition, {capture:true, signal:abort.signal});
  window.visualViewport?.addEventListener('resize', schedulePosition, opt);
  window.visualViewport?.addEventListener('scroll', schedulePosition, opt);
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
