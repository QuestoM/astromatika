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
export function paginateBlocks(measure, blocks) {
  const fits = () => measure.scrollHeight <= measure.clientHeight + 1;
  const result = [];
  measure.replaceChildren();
  function finish() {
    if (measure.childElementCount) result.push([...measure.children]);
    measure.replaceChildren();
  }
  [...blocks].forEach((source, index) => {
    const block = source.cloneNode(true);
    block.dataset.block = index;
    measure.append(block);
    if (fits()) return;
    block.remove();
    finish();
    measure.append(block);
    if (fits()) return;
    if (block.hasAttribute('data-keep-together')) {
      finish();
      return;
    }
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
