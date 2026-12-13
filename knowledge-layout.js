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
    const paper = windowBox.parentElement;
    const specimen = paper.querySelector('.kn-specimen');
    if (specimen) specimen.hidden = true;
    const style = getComputedStyle(paper);
    const gap = parseFloat(style.rowGap) || 0;
    const siblings = [...paper.children].filter(child => child !== windowBox && child !== pager && child.getClientRects().length);
    const available = paper.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) -
      siblings.reduce((sum, child) => sum + child.getBoundingClientRect().height + gap, 0);
    if (passage.getBoundingClientRect().height > available - 1) {
      pager.hidden = false;
      const measure = document.createElement('div');
      measure.className = 'kn-passage kn-measure';
      measure.setAttribute('aria-hidden','true');
      measure.inert = true;
      measure.style.height = Math.max(1, Math.floor(available - pager.getBoundingClientRect().height - gap - 1)) + 'px';
      windowBox.append(measure);
      const blocks = [];
      const items = [...source];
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
      pages = paginateBlocks(measure, blocks);
      measure.remove();
      index = Math.min(index, pages.length - 1);
      paint();
    } else {
      pager.hidden = true;
      index = 0;
      pages = [];
      if (specimen && room.clientWidth <= 650 && window.innerHeight >= 610) {
        const space = available - passage.getBoundingClientRect().height - gap - 3;
        specimen.hidden = false;
        if (specimen.getBoundingClientRect().height > space) specimen.hidden = true;
      }
    }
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
  document.fonts?.addEventListener('loadingdone', fontChanged);
  function destroy() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    document.fonts?.removeEventListener('loadingdone', fontChanged);
    windowBox = null;
  }
  return { attach, destroy };
}
