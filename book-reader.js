import './viewport.js';

const templates = [...document.querySelectorAll('template[data-chapter]')];
const reader = document.querySelector('.paper');
const measure = document.querySelector('.measure');
const paper = document.getElementById('book-page');
const picker = document.getElementById('book-index');
const title = document.getElementById('book-title');
const previous = document.getElementById('prev');
const next = document.getElementById('next');
let chapter = 0,
  page = 0,
  pages = [],
  frame;
const fits = () => measure.scrollHeight <= measure.clientHeight + 1;

// Keep paragraphs, examples and palette entries intact unless one block is taller than the paper.
function wordEnds(block) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const ends = [];
  let text;
  while ((text = walker.nextNode())) {
    for (const match of text.textContent.matchAll(/\S+\s*/g))
      ends.push([text, match.index + match[0].length]);
  }
  return ends;
}
function sliceBlock(block, ends, first, end) {
  const range = document.createRange();
  range.selectNodeContents(block);
  if (first) range.setStart(...ends[first - 1]);
  if (end < ends.length) range.setEnd(...ends[end - 1]);
  const copy = block.cloneNode(false);
  copy.append(range.cloneContents());
  copy.dataset.word = first;
  return copy;
}
function compose() {
  const result = [];
  measure.replaceChildren();
  function finish() {
    if (measure.childElementCount) result.push([...measure.children]);
    measure.replaceChildren();
  }
  [...templates[chapter].content.children].forEach((source, index) => {
    const block = source.cloneNode(true);
    block.dataset.block = index;
    measure.append(block);
    if (fits()) return;
    block.remove();
    finish();
    measure.append(block);
    if (fits()) return;
    block.remove();
    const ends = wordEnds(block);
    let first = 0;
    while (first < ends.length) {
      let lo = first + 1,
        hi = ends.length,
        found = first + 1;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        measure.replaceChildren(sliceBlock(block, ends, first, mid));
        if (fits()) {
          found = mid;
          lo = mid + 1;
        } else hi = mid - 1;
      }
      measure.replaceChildren(sliceBlock(block, ends, first, found));
      first = found;
      if (first < ends.length) finish();
    }
  });
  finish();
  return result;
}
function show() {
  page = Math.max(0, Math.min(page, pages.length - 1));
  paper.replaceChildren(...(pages[page] || []).map((item) => item.cloneNode(true)));
  document.getElementById('book-place').textContent = 'עמוד ' + (page + 1) + ' מתוך ' + pages.length;
  previous.setAttribute('aria-disabled', String(page === 0 && chapter === 0));
  next.setAttribute(
    'aria-disabled',
    String(page === pages.length - 1 && chapter === templates.length - 1),
  );
  history.replaceState(
    null,
    '',
    '#' + templates[chapter].dataset.chapter + (page ? '/' + (page + 1) : ''),
  );
}
function layout(keepPosition = true) {
  if (!measure.clientHeight || !measure.clientWidth) return;
  const anchor = keepPosition && pages[page]?.[0];
  pages = compose();
  if (anchor) {
    const block = Number(anchor.dataset.block),
      word = Number(anchor.dataset.word || 0);
    const index = pages.findLastIndex((group) =>
      group.some(
        (item) => Number(item.dataset.block) === block && Number(item.dataset.word || 0) <= word,
      ),
    );
    if (index >= 0) page = index;
  }
  show();
}
function openChapter(index, position = 0) {
  chapter = index;
  const data = templates[chapter].dataset;
  title.textContent = data.title;
  picker.value = data.chapter;
  document.querySelector('.book-cover').style.backgroundImage =
    'linear-gradient(0deg,#17213c99,transparent 50%),url("./assets/' + data.art + '.webp")';
  page = position;
  pages = [];
  layout(false);
}
function restore() {
  const [slug, position] = location.hash.slice(1).split('/');
  const index = templates.findIndex((t) => t.dataset.chapter === slug);
  openChapter(index < 0 ? 0 : index, Math.max(0, (Number(position) || 1) - 1));
}
function turn(step) {
  const target = page + step;
  if (target >= 0 && target < pages.length) {
    page = target;
    show();
  } else if (chapter + step >= 0 && chapter + step < templates.length)
    openChapter(chapter + step, step > 0 ? 0 : Infinity);
}
picker.addEventListener('change', () => {
  location.hash = picker.value;
});
previous.addEventListener('click', () => turn(-1));
next.addEventListener('click', () => turn(1));
document.addEventListener('keydown', (event) => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest('select,input,textarea'))
    return;
  const step = { ArrowLeft: 1, PageDown: 1, ArrowRight: -1, PageUp: -1 }[event.key];
  if (step) {
    event.preventDefault();
    turn(step);
  }
});
window.addEventListener('hashchange', restore);
function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => layout());
}
new ResizeObserver(schedule).observe(reader);
document.fonts.ready.then(schedule);
restore();
