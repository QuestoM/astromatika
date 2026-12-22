import { paginateBlocks } from './page-fragments.js';

// Every screen has to fit the window. These functions compare what the text and
// the four answers need with the room there is, and only then pick a layout.
const ART = 60;
// The text steps down to 16px and then to 15px before the puzzle is separated
// from its answers. Two halves side by side can still give up their margins.
const DENSITY = [0, 1, 2], SIDE_BY_SIDE = [...DENSITY, 3];
function setStep(el, name, level) {
  if (level) el.dataset[name] = level;
  else delete el.dataset[name];
}
function setDensity(board, level) {
  setStep(board, 'squeeze', level);
  for (const side of board.children) setStep(side, 'tight', Math.min(level, 2));
}
// Side by side each half has the full height, so it steps down only as far as its
// own text needs. A long explanation must not shrink the passage next to it.
function fitSide(side, need, room, top) {
  for (let level = 0; level <= Math.min(top, 2); level++) {
    setStep(side, 'tight', level);
    if (need() <= room + 1) return true;
  }
  return false;
}

function naturalHeight(reader) {
  const measure = reader.querySelector('.rq-measure');
  if (!measure.clientWidth) return 0;
  measure.replaceChildren(...Array.from(reader.querySelector('template').content.children, el => el.cloneNode(true)));
  const range = document.createRange();
  range.selectNodeContents(measure);
  const height = range.getBoundingClientRect().bottom - measure.getBoundingClientRect().top +
    parseFloat(getComputedStyle(measure).paddingBottom);
  measure.replaceChildren();
  return Math.ceil(height);
}

export function turnPage(reader, delta = 0) {
  const measure = reader.querySelector('.rq-measure'),
    target = reader.querySelector('.rq-visible'),
    nav = reader.querySelector('.rq-pages'),
    blocks = reader.querySelector('template').content.children;
  if (!measure.clientHeight || !measure.clientWidth) return 0;
  nav.hidden = true;
  let pages = paginateBlocks(measure, blocks);
  if (pages.length > 1) {
    nav.hidden = false;
    pages = paginateBlocks(measure, blocks);
  }
  const page = Math.max(0, Math.min(Number(reader.dataset.page || 0) + delta, pages.length - 1));
  reader.dataset.page = String(page);
  target.replaceChildren(...(pages[page] || []).map(el => el.cloneNode(true)));
  nav.querySelector('span').textContent = page + 1 + ' מתוך ' + pages.length;
  nav.firstElementChild.disabled = page === 0;
  nav.lastElementChild.disabled = page >= pages.length - 1;
  const next = pages[page + 1] || [];
  nav.lastElementChild.textContent = next.some(block => block.matches('.rq-reason')) ? 'להסבר ←' :
    next.some(block => block.matches('.rq-prompt')) ? 'לשאלה ←' : 'הבא ←';
  return pages.length;
}

// Give the text the height it needs. What is left over belongs to the picture.
function fitReader(reader) {
  reader.style.flex = '1 1 0px';
  const room = reader.clientHeight, need = naturalHeight(reader);
  if (need && need <= room) reader.style.flex = '0 0 ' + need + 'px';
  return { spare: room - need, pages: turnPage(reader) };
}
function fitCard(card) {
  card.dataset.art = 'off';
  const { spare, pages } = fitReader(card.querySelector('.rq-reader'));
  if (spare >= ART) card.dataset.art = 'on';
  return pages === 1;
}
function neededBy(box) {
  const reader = box.querySelector('.rq-reader');
  box.dataset.art = 'off';
  reader.style.flex = '1 1 0px';
  return Math.max(box.offsetHeight, box.scrollHeight) - reader.clientHeight + naturalHeight(reader);
}

export function pageChoices(play, page = 0) {
  const nav = play.querySelector('.rq-choice-pages'),
    grid = play.querySelector('.rq-answer-grid'),
    buttons = [...grid.children];
  if (!grid.clientWidth) return { capacity: 0, page: 0 };
  const narrow = play.dataset.layout !== 'wide';
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const tallest = columns > 1 ? (narrow ? 92 : 148) : narrow ? 76 : 104;
  const show = (size, at) => {
    buttons.forEach((b, i) => { b.hidden = Math.floor(i / size) !== at; });
    grid.style.flexBasis = Math.ceil(size / columns) * (tallest + 10) + 'px';
  };
  let capacity = 4;
  nav.hidden = true;
  for (capacity of [4, 2, 1]) {
    nav.hidden = capacity === 4;
    let fits = true;
    for (let at = 0; fits && at < buttons.length / capacity; at++) {
      show(capacity, at);
      fits = grid.scrollHeight <= grid.clientHeight + 1;
    }
    if (fits) break;
  }
  const pages = Math.ceil(buttons.length / capacity);
  page = Math.max(0, Math.min(page, pages - 1));
  show(capacity, page);
  nav.querySelector('span').textContent = page + 1 + ' מתוך ' + pages;
  nav.firstElementChild.disabled = page === 0;
  nav.lastElementChild.disabled = page === pages - 1;
  return { capacity, page };
}
function answersNeed(play) {
  const grid = play.querySelector('.rq-answer-grid'), answers = play.querySelector('.rq-answers');
  for (const option of grid.children) option.hidden = false;
  play.querySelector('.rq-choice-pages').hidden = true;
  answers.dataset.measure = '';
  const height = answers.scrollHeight;
  delete answers.dataset.measure;
  return height;
}

// A phone held sideways has room for two narrow columns and no room for two rows.
// A tablet held upright is the opposite: it reads better from top to bottom.
const sideBySide = (width, height) => width >= 650 ? width > height : width >= 480 && height <= 340;
function innerHeightOf(box) {
  const css = getComputedStyle(box);
  return box.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
}

export function layoutPlay(play, { pane, page }) {
  const source = play.querySelector('.rq-source'), answers = play.querySelector('.rq-answers'),
    note = play.querySelector('.rq-note'), wide = sideBySide(play.clientWidth, play.clientHeight);
  const place = home => {
    if (!note || note.parentElement === home) return;
    if (home === source) home.append(note);
    else home.querySelector('.rq-answer-space').before(note);
  };
  const prepare = (layout, level, home = answers) => {
    play.dataset.layout = layout;
    play.dataset.pane = pane;
    // In a narrow half a button would press the note beside it into a column of words.
    play.toggleAttribute('data-narrow', layout === 'wide' && play.clientWidth < 700);
    setDensity(play, level);
    play.style.removeProperty('grid-template-rows');
    place(home);
  };
  const finish = () => {
    const result = pageChoices(play, page);
    return { ...result, complete: fitCard(source) && result.capacity === 4 };
  };
  if (wide) {
    // The note belongs beside the answers. It goes under the passage, and pushes the
    // text up, only when the answers have no room for it at any step.
    for (const home of note ? [answers, source] : [answers]) for (const level of SIDE_BY_SIDE) {
      prepare('wide', level, home);
      const room = innerHeightOf(play);
      if (fitSide(answers, () => answersNeed(play), room, level) &&
        fitSide(source, () => neededBy(source), room, level)) return finish();
    }
  } else {
    for (const level of DENSITY) {
      prepare('stacked', level);
      const room = innerHeightOf(play) - parseFloat(getComputedStyle(play).rowGap);
      const text = neededBy(source), options = answersNeed(play);
      if (text + options > room) continue;
      // Taller answers come first, then the picture gets what is left.
      const grid = play.querySelector('.rq-answer-grid');
      const rows = grid.children.length / getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const height = Math.min(room - text, options + rows * (level ? 10 : 26));
      play.style.gridTemplateRows = 'minmax(0,1fr) ' + height + 'px';
      return finish();
    }
  }
  // Both parts cannot be read together. On a wide screen the text turns its own
  // pages beside the answers. On a narrow one each part gets the whole screen.
  if (play.clientWidth >= 650) {
    prepare('wide', 1);
    return finish();
  }
  // A hint is about the text, so there it stays with the text.
  const reading = pane === 'prompt';
  for (const level of DENSITY) {
    prepare('split', level, reading ? source : answers);
    if (reading && level < 2 && neededBy(source) > innerHeightOf(play)) continue;
    const result = finish();
    if (level === 2 || reading || result.capacity === 4) return result;
  }
}

export function layoutCheck(check) {
  const source = check.querySelector('.rq-recall'), copy = check.querySelector('.rq-document-copy'),
    verdict = copy.querySelector('h2'), actions = copy.querySelector('.rq-actions');
  const set = (layout, level) => {
    check.dataset.layout = layout;
    setDensity(check, level);
    check.style.removeProperty('grid-template-rows');
  };
  // Sideways, tight text gives the way on a place beside the verdict, as long as that
  // leaves the buttons in one row and the verdict in two lines.
  const copyNeeds = () => {
    check.toggleAttribute('data-bar', check.dataset.layout !== 'stacked');
    if (Math.max(verdict.offsetHeight, actions.offsetHeight) > 50) check.removeAttribute('data-bar');
    return neededBy(copy);
  };
  const finish = () => { fitReader(copy.querySelector('.rq-reader')); fitCard(source); };
  const wide = sideBySide(check.clientWidth, check.clientHeight);
  for (const level of wide ? SIDE_BY_SIDE : DENSITY) {
    set(wide ? 'wide' : 'stacked', level);
    const room = innerHeightOf(check);
    if (wide) {
      if (fitSide(copy.parentElement, copyNeeds, room, level) &&
        fitSide(source, () => neededBy(source), room, level)) return finish();
      continue;
    }
    const answer = copyNeeds();
    if (neededBy(source) + answer + parseFloat(getComputedStyle(check).rowGap) > room) continue;
    check.style.gridTemplateRows = 'minmax(0,1fr) ' + answer + 'px';
    return finish();
  }
  // They cannot be read together, so the explanation comes first.
  for (const level of DENSITY) {
    set(check.clientWidth >= 650 ? 'wide' : 'toggle', level);
    if (copyNeeds() <= innerHeightOf(check) || level === 2) return finish();
  }
}

export function layoutDocument(root) {
  const doc = root.querySelector('.rq-document'), copy = doc?.querySelector('.rq-document-copy');
  if (!copy) return;
  // On an upright phone or tablet the picture goes above the text, not beside it.
  const tall = doc.clientWidth <= 700 || doc.clientHeight > doc.clientWidth;
  doc.toggleAttribute('data-tall', tall);
  doc.dataset.art = 'off';
  doc.style.removeProperty('grid-template-rows');
  const need = neededBy(copy);
  if (tall && doc.clientHeight - need >= 2 * ART) {
    doc.dataset.art = 'on';
    doc.style.gridTemplateRows = 'minmax(0,1fr) ' + need + 'px';
  }
  fitReader(copy.querySelector('.rq-reader'));
}

// Whole rows of topic cards. Returns how many belong on one page. Some names wrap
// into more lines than others, so a size is right only when every page of it fits.
export function topicCapacity(list, cards) {
  const fits = size => {
    for (let at = 0; at < cards.length; at += size) {
      list.replaceChildren(...cards.slice(at, at + size));
      if (list.scrollHeight > list.clientHeight + 1) return false;
    }
    return true;
  };
  let size = cards.length;
  while (size > 1 && !fits(size)) {
    const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length;
    size = Math.max(1, columns * (Math.ceil(size / columns) - 1));
  }
  return size;
}
