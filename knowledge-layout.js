import { paginateBlocks } from './page-fragments.js';

// Keep the whole exhibit on one sheet when possible. Only a measured overflow
// earns a page turn. Answers never split across a word or trigger a game action.
export function createKnowledgeLayout() {
  let room, windowBox, passage, pager, counter, previous, next;
  let pages = [], source = [], index = 0, signature = '', geometry = '', frame = 0, remeasureFont = false;
  const observer = new ResizeObserver(schedule);
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      fit(remeasureFont);
      remeasureFont = false;
    });
  }
  function split(on) {
    pager.hidden = !on;
    room.toggleAttribute('data-paged', on);
  }
  function fontChanged() { remeasureFont = true; schedule(); }
  function dimensions() {
    return [room.clientWidth, room.clientHeight, windowBox.clientWidth, windowBox.clientHeight,
      passage.getBoundingClientRect().height, innerWidth, innerHeight].join('/');
  }
  function turn(step) {
    index = Math.max(0, Math.min(pages.length - 1, index + step));
    paint();
    geometry = dimensions();
    // Keep keyboard users on an available navigation button when the far end is reached.
    const direction = step > 0 ? next : previous;
    const other = step > 0 ? previous : next;
    (direction.disabled ? other : direction).focus({ preventScroll: true });
  }
  function paint() {
    const blocks = pages[index] || source;
    passage.replaceChildren(...blocks.map(block => block.cloneNode(true)));
    previous.disabled = index === 0;
    next.disabled = index + 1 >= pages.length;
    counter.textContent = 'עמוד ' + (index + 1) + ' מתוך ' + pages.length;
  }
  function fit(force = false) {
    if (!windowBox?.isConnected || !windowBox.clientWidth) return;
    if (!force && dimensions() === geometry) return;
    const active = document.activeElement;
    const restore = passage.contains(active) ? { action:active.dataset.kn, n:active.dataset.n, heading:active.matches('h1') } : null;
    const wasPaged = !pager.hidden;
    if (wasPaged) passage.replaceChildren(...source.map(block => block.cloneNode(true)));
    split(false);
    room.removeAttribute('data-bare');
    const paper = windowBox.parentElement;
    const specimen = paper.querySelector('.kn-specimen');
    if (specimen) specimen.hidden = true;
    const style = getComputedStyle(paper);
    const gap = parseFloat(style.rowGap) || 0;
    const edges = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((sum, side) => sum + parseFloat(style[side]), 0);
    // A control beside the text takes nothing from its height.
    const beside = child => {
      const a = child.getBoundingClientRect(), b = windowBox.getBoundingClientRect();
      return a.left > b.right - 1 || a.right < b.left + 1;
    };
    // What the sheet has left for its words. Feedback and buttons that share a line count once.
    function space() {
      const lines = [];
      for (const child of paper.children) {
        if (child === windowBox || child === pager || !child.getClientRects().length || beside(child)) continue;
        const box = child.getBoundingClientRect(), own = getComputedStyle(child);
        const top = box.top - parseFloat(own.marginTop), bottom = box.bottom + parseFloat(own.marginBottom);
        const line = lines.find(other => top < other.bottom - 1 && bottom > other.top + 1);
        if (line) Object.assign(line, { top: Math.min(line.top, top), bottom: Math.max(line.bottom, bottom) });
        else lines.push({ top, bottom });
      }
      return paper.getBoundingClientRect().height - edges -
        lines.reduce((sum, line) => sum + line.bottom - line.top + gap, 0);
    }
    let available = space();
    // A sheet that grows with its words measures exactly as tall as they are.
    const crowdedOut = () => passage.getBoundingClientRect().height > available + .5;
    // A picture that only sets the mood leaves before the words are broken into pages.
    if (crowdedOut()) {
      room.setAttribute('data-bare', '');
      available = space();
    }
    if (crowdedOut()) {
      split(true);
      const measure = document.createElement('div');
      measure.className = 'kn-passage kn-measure';
      measure.setAttribute('aria-hidden','true');
      measure.inert = true;
      measure.style.height = Math.max(1, Math.floor(space() - pager.getBoundingClientRect().height - gap - 1)) + 'px';
      windowBox.append(measure);
      const blocks = [];
      const items = [...source];
      // The discovery gets a page of its own, and the question stays with its answers.
      const found = passage.querySelector('.kn-found')?.getClientRects().length ? items.splice(items.findIndex(item => item.matches('.kn-found')), 1) : [];
      // Keep the story's paragraph semantics on every sheet, including a
      // partial first paragraph below its title.
      if (items[0]?.matches('h1') && items[1]?.matches('p')) {
        const heading = items[0], story = items[1];
        const words = story.textContent.match(/\S+\s*/g) || [];
        const fragment = story.cloneNode(false);
        measure.replaceChildren(heading.cloneNode(true), fragment);
        let low = 1, high = words.length, count = 0;
        while (low <= high) {
          const middle = Math.floor((low + high) / 2);
          fragment.textContent = words.slice(0, middle).join('');
          if (measure.scrollHeight <= measure.clientHeight) { count = middle; low = middle + 1; }
          else high = middle - 1;
        }
        if (count && count < words.length) {
          const first = story.cloneNode(false), rest = story.cloneNode(false);
          first.textContent = words.slice(0, count).join('');
          rest.textContent = words.slice(count).join('');
          items.splice(1, 1, first, rest);
        }
      }
      for (const block of items) {
        // Offer choices together whenever they fit a sheet. If a whole group is
        // too tall, break between complete answer buttons or timeline entries.
        if (block.matches('.kn-options,.kn-chain')) {
          measure.replaceChildren(block.cloneNode(true));
          if (measure.scrollHeight > measure.clientHeight + 1) {
            for (const item of block.children) {
              const copy = item.cloneNode(true);
              if (block.classList.contains('kn-chain')) copy.classList.add('kn-result-event');
              blocks.push(copy);
            }
            continue;
          }
        }
        blocks.push(block);
      }
      pages = [...paginateBlocks(measure, found), ...paginateBlocks(measure, blocks)];
      measure.remove();
      index = Math.min(index, pages.length - 1);
      paint();
    } else {
      index = 0;
      pages = [];
      // Where the exhibit has no panel of its own, the evidence joins the question if
      // the sheet has room for both. Its picture is the first thing to go, and when
      // the evidence itself does not fit, a button in the bar opens it.
      if (specimen && !room.querySelector('.kn-trail')?.getClientRects().length) {
        const spare = available - passage.getBoundingClientRect().height - gap - 3;
        specimen.hidden = false;
        const margin = parseFloat(getComputedStyle(specimen).marginBottom) || 0;
        const crowded = () => specimen.getBoundingClientRect().height + margin > spare;
        specimen.removeAttribute('data-plain');
        if (crowded()) specimen.setAttribute('data-plain', '');
        if (crowded()) specimen.hidden = true;
      }
    }
    room.toggleAttribute('data-evidence-near', Boolean(specimen && !specimen.hidden));
    geometry = dimensions();
    if (restore && !active.isConnected) {
      const target = restore.heading ? passage.querySelector('h1') :
        restore.action ? passage.querySelector('[data-kn="' + restore.action + '"][data-n="' + restore.n + '"]') : null;
      const fallback = pager.hidden ? null : next.disabled ? previous : next;
      (target || fallback)?.focus({ preventScroll: true });
    } else if (wasPaged && pager.hidden && pager.contains(active)) passage.querySelector('h1')?.focus({ preventScroll: true });
  }
  function attach(view) {
    observer.disconnect();
    geometry = '';
    room = view;
    windowBox = room.querySelector('.kn-window');
    if (!windowBox) return;
    passage = windowBox.querySelector('.kn-passage');
    source = [...passage.children].map(block => block.cloneNode(true));
    const key = [room.dataset.knId, room.dataset.stage].join('/');
    if (key !== signature) index = 0;
    signature = key;
    pager = room.querySelector('.kn-page-nav');
    previous = pager.querySelector('[data-kn-page="-1"]');
    next = pager.querySelector('[data-kn-page="1"]');
    counter = pager.querySelector('[role=status]');
    previous.onclick = () => turn(-1);
    next.onclick = () => turn(1);
    fit();
    observer.observe(room);
    observer.observe(windowBox);
    observer.observe(passage);
  }
  // Open at the sheet that holds one block, such as the story she came back from.
  function show(selector) {
    const at = pages.findIndex(blocks => blocks.some(block => block.matches(selector) || block.querySelector(selector)));
    if (at < 1) return;
    index = at;
    paint();
    geometry = dimensions();
  }
  document.fonts?.addEventListener('loadingdone', fontChanged);
  function destroy() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    document.fonts?.removeEventListener('loadingdone', fontChanged);
    windowBox = null;
  }
  return { attach, show, destroy };
}
