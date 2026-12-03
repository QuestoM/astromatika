import { research } from './research-tracks.js';
import {
  presented,
  questionIndex,
  readResearch,
  startFlight,
  acceptModel,
  revealHint,
  answerQuestion,
  nextQuestion,
} from './research-engine.js';
import { paginateBlocks } from './page-fragments.js';

const escape = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const cleanHebrew = (text) => text.replace(/[\u0591-\u05c7]/g, '');
function ink(text, q = {}) {
  return String(text ?? '')
    .split(/([א-ת\u0591-\u05c7]+|[A-Za-z]+(?:[ ’'-][A-Za-z]+)*[.?!]?|\d+(?:[.,:/]\d+)*(?:%|٪)?)/u)
    .map((part) => {
      const bare = cleanHebrew(part),
        word = cleanHebrew(q?.word || '');
      if (
        word &&
        (bare === word || (bare.endsWith(word) && /^[ובהכלמש]{1,2}$/.test(bare.slice(0, -word.length))))
      )
        return '<mark>' + escape(part) + '</mark>';
      if (/^[A-Za-z]/.test(part)) return '<bdi lang="en" dir="ltr">' + escape(part) + '</bdi>';
      return /^\d/.test(part) ? '<bdi dir="ltr">' + escape(part) + '</bdi>' : escape(part);
    })
    .join('');
}
function fractionStrip(q) {
  const v = q.visual;
  if (v?.type === 'timeline')
    return (
      '<figure class="rq-timeline"><div><bdi dir="ltr">' +
      escape(v.start) +
      '</bdi><i aria-hidden="true"></i><bdi dir="ltr">' +
      escape(v.end) +
      '</bdi></div><figcaption>' +
      escape(v.label) +
      '</figcaption></figure>'
    );
  if (
    v?.type !== 'fraction' ||
    !Number.isInteger(v.total) ||
    v.total < 2 ||
    v.total > 24 ||
    v.part < 1 ||
    v.part >= v.total
  )
    return '';
  return (
    '<figure class="rq-fraction" aria-label="' +
    escape(v.label) +
    ' ' +
    v.part +
    ' מתוך ' +
    v.total +
    '"><div aria-hidden="true">' +
    Array.from(
      { length: v.total },
      (_, i) => '<i' + (i < v.part ? ' class="filled"' : '') + '></i>',
    ).join('') +
    '</div><figcaption>' +
    escape(v.label) +
    ' · <bdi dir="ltr">' +
    v.part +
    '/' +
    v.total +
    '</bdi></figcaption></figure>'
  );
}
function clockFace(minutes) {
  if (!Number.isInteger(minutes)) return '';
  const hour = Math.floor(minutes / 60) % 12;
  const minute = minutes % 60;
  const numbers = Array.from({ length: 12 }, (_, i) =>
    '<span style="--angle:' + (30 * i) + 'deg">' + (i || 12) + '</span>').join('');
  const description = 'המחוג הקצר ' + (minute ? 'בין ' + (hour || 12) + ' ל־' + (hour + 1) : 'על ' + (hour || 12)) +
    ', המחוג הארוך על ' + (minute / 5 || 12);
  return '<div class="rq-dial" role="img" aria-label="' + description + '">' + numbers +
    '<i style="--hand:' + (30 * hour + minute / 2) + 'deg"></i><i class="minute" style="--hand:' +
    (6 * minute) + 'deg"></i></div>';
}
function guideClue(q) {
  if (q.domain === 'context' && q.clue) return para(q.clue, q, 'rq-clue') + para(q.hint, q, 'rq-coach');
  return fractionStrip(q) + para(q.hint, q, 'rq-coach');
}
function answerText(q, pos) {
  if (q.pair) {
    const words = q.choices[pos].split(/\s+[—–]\s+/);
    if (words.length === 2)
      return (
        '<span class="rq-choice-pair"><span>' +
        escape(words[0]) +
        '</span><i aria-hidden="true">←</i><span>' +
        escape(words[1]) +
        '</span></span>'
      );
  }
  return '<span>' + ink(q.choices[pos], q) + '</span>';
}
const button = (act, label, style = '') =>
  '<button type="button" class="' + style + '" data-rq="' + act + '">' + escape(label) + '</button>';
const para = (value, q, cls = '') => (value ? '<p class="' + cls + '">' + ink(value, q) + '</p>' : '');
const pairHTML = (pair) =>
  '<div class="rq-pair" aria-label="' +
  escape(pair.join(', ואחר כך ')) +
  '"><b>' +
  escape(pair[0]) +
  '</b><span aria-hidden="true">←</span><b>' +
  escape(pair[1]) +
  '</b></div>';
const stamp = (r) => (r ? [r.id, r.index, r.current?.key, r.current?.phase].join(':') : '');
const art = (name) => './assets/' + research[name].art;
const sheet = (blocks) =>
  '<div class="rq-reader"><div class="rq-paper"><div class="rq-sheet rq-visible"></div><div class="rq-sheet rq-measure" aria-hidden="true" inert></div></div><div class="rq-pages" hidden>' +
  button('page-prev', '→ הקודם') +
  '<span aria-live="polite"></span>' +
  button('page-next', 'הבא ←') +
  '</div><template>' +
  blocks +
  '</template></div>';

export function mountResearch(root, api, mode, banks) {
  const index = questionIndex(banks),
    meta = research[mode];
  const hintTitle = meta.area === 'english' ? 'רמז מפיפ' : meta.area === 'classroom' ? 'רמז מלומה' : 'רמז מקפלר';
  const abort = new AbortController(),
    options = { signal: abort.signal };
  let state = readResearch(api.load()),
    run = state.runs[mode],
    view = run ? 'flight' : 'welcome',
    tool = '',
    reviewAt = 0;
  let readPage = 0,
    choicePage = 0,
    pane = 'prompt',
    splitKey = '',
    disposed = false,
    frame,
    changing = false;
  const qsel = (s) => root.querySelector(s);
  // New versions may retire a bank item. Preserve achievements and offer a fresh flight.
  if (
    run &&
    (!index.byId.has(run.current?.key) ||
      !Array.isArray(run.current?.order) ||
      !Array.isArray(run.results) ||
      !Array.isArray(run.order) ||
      run.index < 0 ||
      run.index >= run.size)
  ) {
    delete state.runs[mode];
    api.save(state);
    run = null;
    view = 'welcome';
  }
  root.classList.add('rq-host');
  function progressHeader(domain, title, counter, ratio = 0) {
    const steps =
      run && view === 'flight' && !tool && Array.isArray(run.results)
        ? '<div class="rq-steps" aria-label="מפת הסיבוב"><span class="rq-rail"></span>' +
          Array.from({ length: run.size }, (_, i) => {
            const result = run.results[i];
            const status = result
              ? result.correct && !result.assisted
                ? 'clean'
                : 'practice'
              : i === run.index
                ? 'now'
                : 'ahead';
            return '<i aria-hidden="true" data-step="' + status + '"></i>';
          }).join('') +
          '</div>'
        : '';
    return (
      '<header class="rq-head"><span class="rq-insignia" aria-hidden="true">' +
      (research[domain].symbol || { analogies: '⟷', context: '✧', quant: '▥', expedition: '✦' }[domain]) +
      '</span><h1>' +
      escape(title) +
      '</h1>' +
      (counter
        ? '<div class="rq-travel"><span>' +
          escape(counter) +
          '</span>' +
          (steps || '<progress max="1" value="' + ratio + '" aria-label="התקדמות בסיבוב"></progress>') +
          '</div>'
        : '') +
      '</header>'
    );
  }
  function promptBlocks(q) {
    if (q.visual?.type === 'bars') {
      const { intro, entries } = q.visual;
      const highest = Math.max(...entries.map(([, votes]) => votes));
      const bars = entries.map(([name, votes]) =>
        '<p class="rq-bar"><span>' + escape(name) + ' · ' + votes + ' קולות</span>' +
        '<i aria-hidden="true" style="width:' + (100 * votes / highest) + '%"></i></p>'
      ).join('');
      return para(intro, q) + bars + para(q.prompt, q, 'rq-prompt');
    }
    if (q.pair) return para('איזה זוג קשור באותו אופן?') + pairHTML(q.pair);
    return para(q.context, q, 'rq-context') + clockFace(q.dial) + para(q.prompt, q, 'rq-prompt');
  }
  function question(q, c) {
    return (
      '<div class="rq-play" data-domain="' +
      q.domain +
      '"><article class="rq-source">' +
      sheet(promptBlocks(q)) +
      '<div class="rq-split-action">' +
      button('choices', 'לבחירת תשובה ←', 'rq-primary') +
      '</div></article><section class="rq-answers" aria-label="בחירת תשובה">' +
      '<div class="rq-split-back">' +
      button('prompt', '→ בחזרה לחידה') +
      '</div>' +
      '<div class="rq-answer-space"><div class="rq-answer-grid">' +
      c.order
        .map(
          (value, i) =>
            '<button type="button" class="rq-choice" data-choice="' +
            value +
            '" aria-keyshortcuts="' +
            (i + 1) +
            '"><kbd aria-hidden="true">' +
            (i + 1) +
            '</kbd>' +
            answerText(q, value) +
            '</button>',
        )
        .join('') +
      '</div></div><div class="rq-choice-pages" hidden>' +
      button('choices-prev', '→ הקודמות') +
      '<span></span>' +
      button('choices-next', 'הבאות ←') +
      '</div></section></div>'
    );
  }
  function documentView(domain, title, blocks, actions, kind = '') {
    return (
      '<div class="rq-document ' +
      kind +
      '"><div class="rq-document-copy"><h2 tabindex="-1">' +
      escape(title) +
      '</h2>' +
      sheet(blocks) +
      '<div class="rq-actions">' +
      actions +
      '</div></div>' +
      '<div class="rq-window" aria-hidden="true" style="--cover:url(' +
      art(domain) +
      ')"></div></div>'
    );
  }
  function openTool(name) {
    tool = name;
    readPage = choicePage = 0;
    render(true);
  }
  function routeSelect() {
    const options = mode === 'expedition'
      ? [['', 'בקצב שלי'], ['challenge', 'אתגר בשלוש רמות']]
      : [['', 'מגוון נושאים'], ...Object.entries(banks[mode].guides).map(([id, guide]) => {
          const key = mode + '/' + id;
          const counts = state.skills[key]?.counts || {};
          const levels = [1, 2, 3].filter((level) => counts[level] >= 2).length;
          return [key, guide.title + (levels ? ' · ' + levels + '/3 רמות' : '')];
        })];
    return '<label class="rq-route"><span>' + (mode === 'expedition' ? 'מסלול' : 'נושא לסיבוב') +
      '</span><select data-route>' + options.map(([value, label]) =>
        '<option value="' + escape(value) + '">' + escape(label) + '</option>'
      ).join('') + '</select></label>';
  }
  function headerTools() {
    const actions = [];
    if (!tool && view === 'flight' && run.current.phase === 'question' && !run.current.guided) {
      actions.push({
        label: hintTitle,
        run: () =>
          change((s, r) => {
            revealHint(r);
            tool = 'hint';
          }),
      });
    }
    if (!tool && view === 'welcome' && state.last[mode])
      actions.push({
        label: 'מחברת הסיבוב האחרון',
        run: () => {
          reviewAt = 0;
          openTool('review');
        },
      });
    if (!tool && view === 'result')
      actions.push({
        label: 'מחברת הפתרונות',
        run: () => {
          reviewAt = 0;
          openTool('review');
        },
      });
    api.setHeaderActions?.(actions);
  }
  function render(focus = false) {
    if (disposed) return;
    const c = run?.current,
      current = c && presented(index, c),
      last = state.last[mode];
    let body = '',
      head = '',
      domain = current?.domain || mode;
    if (tool === 'review' && last) {
      const entry = last.results[reviewAt],
        q = presented(index, entry);
      head = progressHeader(
        mode,
        'מחברת הפתרונות',
        reviewAt + 1 + ' / ' + last.results.length,
        (reviewAt + 1) / last.results.length,
      );
      body = documentView(
        q?.domain || mode,
        'חידה ' + (reviewAt + 1),
        q
          ? promptBlocks(q) +
              para('התשובה הנכונה · ' + q.choices[q.answer], q, 'rq-correct') +
              (!entry.correct ? para('בחרת · ' + q.choices[entry.choice], q) : '') +
              para(q.explanation, q)
          : para('החידה הזאת עודכנה. התוצאה נשמרה.'),
        (reviewAt ? button('review-prev', '→ הקודמת') : '') +
          (reviewAt < last.results.length - 1
            ? button('review-next', 'החידה הבאה ←', 'rq-primary')
            : button('close', 'לסיום', 'rq-primary')),
      );
    } else if (tool === 'hint' && current) {
      head = progressHeader(domain, meta.title);
      body = documentView(
        domain,
        hintTitle,
        guideClue(current),
        button('close', 'חזרה לחידה', 'rq-primary'),
      );
    } else if (view === 'welcome' || (!run && !last)) {
      body =
        '<section class="rq-launch" style="--cover:url(' +
        art(mode) +
        ')"><div class="rq-launch-copy"><h1>' +
        escape(meta.title) +
        '</h1>' +
        para(meta.intro) + routeSelect() +
        button('start', mode === 'expedition' ? 'למסע · 20 חידות' : 'לסיבוב · 5 חידות', 'rq-primary') +
        '</div><div class="rq-welcome-crew"></div></section>';
    } else if (view === 'result' && last) {
      const right = last.results.filter((x) => x.correct).length;
      head = progressHeader(mode, meta.title);
      body =
        '<section class="rq-launch rq-finish" style="--cover:url(' +
        art(mode) +
        ')"><div class="rq-launch-copy"><h2>המסע הושלם!</h2><p>' +
        right +
        ' מתוך ' +
        last.results.length +
        ' תשובות נכונות · ' +
        last.clean +
        ' באופן עצמאי</p>' + routeSelect() + '<div class="rq-actions">' +
        button('start', 'לסיבוב חדש', 'rq-primary') +
        button('review', 'מחברת הפתרונות') +
        '</div></div><div class="rq-welcome-crew"></div></section>';
    } else if (run && current) {
      const g = current.lesson || banks[domain].guides[current.family];
      head = progressHeader(
        domain,
        mode === 'expedition' ? research[domain].subject : meta.title,
        (c.phase === 'model'
          ? 'דוגמה · '
          : c.guided && c.phase === 'question'
            ? 'תרגול יחד · '
            : 'חידה ') +
          (run.index + 1) +
          ' מתוך ' +
          run.size,
        (run.index + Number(c.phase === 'feedback')) / run.size,
      );
      if (c.phase === 'model') {
        body = documentView(
          domain,
          g.title,
          para(g.example, null, 'rq-example') +
            (g.match ? para(g.match, null, 'rq-example') : '') +
            para(g.explanation),
          button('try', 'עכשיו תורי', 'rq-primary'),
        );
      } else if (c.phase === 'feedback') {
        const eventTitle = c.correct
          ? c.hinted || c.guided
            ? 'פתרנו יחד!'
            : { analogies: 'הקשר נמצא!', context: 'המילה פוענחה!', quant: 'החישוב מתאים!' }[domain] || 'המשימה הצליחה!'
          : { analogies: 'מה מחבר את הזוגות?', context: 'הרמז היה במשפט', quant: 'נחשב צעד־צעד' }[
              domain
            ] || 'נבדוק יחד';
        const blocks =
          (!c.correct ? para('בחרת · ' + current.choices[c.choice], current) : '') +
          para('התשובה · ' + current.choices[current.answer], current, 'rq-correct') +
          (!c.correct ? para(current.choiceHints?.[c.choice], current, 'rq-coach') : '') +
          para(current.explanation, current) +
          (c.correct && !c.guided && !c.hinted
            ? para(g.title + ' · רמה ' + current.level + ' · ' +
                (state.skills[current.skill]?.counts[current.level] >= 2
                  ? 'השלמת את הרמה בשתי חידות שונות!'
                  : 'פתרת חידה בעצמך. לחיזוק ננסה דוגמה נוספת.'))
            : '');
        body = documentView(
          domain,
          eventTitle,
          blocks,
          button('next', run.index + 1 === run.size ? 'לתוצאות' : 'לחידה הבאה ←', 'rq-primary'),
          c.correct ? 'rq-good' : 'rq-again',
        );
      } else body = question(current, c);
    }
    root.innerHTML =
      '<section class="rq-app" data-kind="' +
      domain +
      '" style="--accent:' +
      research[domain].color +
      ';--station-art:url(' +
      art(domain) +
      ')">' +
      head +
      body +
      '</section>';
    if (c?.guided && c.phase === 'question' && !tool) {
      const template = qsel('template');
      if (template) template.innerHTML += guideClue(current);
    }
    const character = qsel('.rq-welcome-crew');
    if (character)
      api.showCrew?.(
        character,
        view === 'result' ? 'complete' : 'welcome',
        'research-' + mode + '-' + (last?.id || 'first') + '-' + view,
      );
    headerTools();
    layout();
    if (focus) {
      const target = [
        qsel('.rq-document h2'),
        qsel('.rq-launch :is(h1,h2)'),
        qsel('.rq-visible'),
        qsel('.rq-choice:not([hidden])'),
        qsel('.rq-head h1'),
      ].find((el) => el?.getClientRects().length);
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
  }
  function layoutReader() {
    const reader = qsel('.rq-reader');
    if (!reader) return 0;
    const measure = reader.querySelector('.rq-measure'),
      target = reader.querySelector('.rq-visible'),
      nav = reader.querySelector('.rq-pages');
    if (!measure.clientHeight || !measure.clientWidth) return 0;
    nav.hidden = true;
    let pages = paginateBlocks(measure, reader.querySelector('template').content.children);
    if (pages.length > 1) {
      nav.hidden = false;
      pages = paginateBlocks(measure, reader.querySelector('template').content.children);
    }
    readPage = Math.max(0, Math.min(readPage, pages.length - 1));
    target.replaceChildren(...(pages[readPage] || []).map((el) => el.cloneNode(true)));
    nav.querySelector('span').textContent = readPage + 1 + ' / ' + pages.length;
    nav.firstElementChild.disabled = readPage === 0;
    nav.lastElementChild.disabled = readPage >= pages.length - 1;
    return pages.length;
  }
  function layoutChoices() {
    const space = qsel('.rq-answer-space');
    if (!space?.clientHeight) return 0;
    const nav = qsel('.rq-choice-pages'),
      grid = qsel('.rq-answer-grid'),
      buttons = [...grid.children];
    let capacity = 4;
    nav.hidden = true;
    function display(n, p) {
      buttons.forEach((b, i) => {
        b.hidden = Math.floor(i / n) !== p;
      });
    }
    for (const n of [4, 2, 1]) {
      capacity = n;
      nav.hidden = n === 4;
      let allFit = true;
      for (let p = 0; p < Math.ceil(buttons.length / n); p++) {
        display(n, p);
        if (grid.scrollHeight > space.clientHeight + 1) {
          allFit = false;
          break;
        }
      }
      if (allFit) break;
    }
    choicePage = Math.max(0, Math.min(choicePage, Math.ceil(buttons.length / capacity) - 1));
    display(capacity, choicePage);
    nav.querySelector('span').textContent =
      choicePage + 1 + ' / ' + Math.ceil(buttons.length / capacity);
    nav.firstElementChild.disabled = choicePage === 0;
    nav.lastElementChild.disabled = (choicePage + 1) * capacity >= buttons.length;
    return capacity;
  }
  function layout() {
    if (disposed) return;
    const play = qsel('.rq-play');
    if (!play) {
      layoutReader();
      return;
    }
    const narrow = play.clientWidth < 650;
    const key = [run.current.key, window.innerWidth, window.innerHeight].join('/');
    play.dataset.pane = pane;
    if (narrow && (play.clientHeight < 465 || splitKey === key)) {
      splitKey = key;
      play.dataset.layout = 'split';
      layoutReader();
      layoutChoices();
      return;
    }
    play.dataset.layout = narrow ? 'stacked' : 'wide';
    const count = layoutReader(),
      cap = layoutChoices();
    if (narrow && (count > 1 || cap < 4)) {
      splitKey = key;
      play.dataset.layout = 'split';
      layoutReader();
      layoutChoices();
    }
  }
  function resetPanels() {
    readPage = 0;
    choicePage = 0;
    pane = 'prompt';
  }
  async function change(operation) {
    if (changing || disposed) return;
    const expected = stamp(run);
    changing = true;
    const apply = () => {
      const fresh = readResearch(api.load()),
        live = fresh.runs[mode];
      if (stamp(live) === expected) {
        operation(fresh, live);
        api.save(fresh);
      } else {
        tool = '';
        view = live ? 'flight' : fresh.last[mode] ? 'result' : 'welcome';
      }
      if (disposed) return;
      state = fresh;
      run = state.runs[mode];
      resetPanels();
      render(true);
    };
    try {
      if (navigator.locks?.request) await navigator.locks.request('astromatika-research-save', apply);
      else apply();
    } finally {
      changing = false;
    }
  }
  root.addEventListener(
    'click',
    (event) => {
      const b = event.target.closest('button');
      if (!b || !root.contains(b) || b.disabled) return;
      if (b.dataset.choice !== undefined) {
        change((s, r) => {
          if (r) answerQuestion(s, r, index, Number(b.dataset.choice));
        });
        return;
      }
      switch (b.dataset.rq) {
        case 'start':
          change((s) => {
            startFlight(s, mode, index, Math.random, qsel('[data-route]')?.value);
            tool = '';
            view = 'flight';
          });
          break;
        case 'try':
          change((s, r) => acceptModel(s, r, index));
          break;
        case 'next':
          change((s, r) => {
            nextQuestion(s, r, index);
            if (!s.runs[mode]) view = 'result';
          });
          break;
        case 'close':
          openTool('');
          break;
        case 'review':
          reviewAt = 0;
          openTool('review');
          break;
        case 'review-prev':
        case 'review-next':
          reviewAt += b.dataset.rq === 'review-next' ? 1 : -1;
          openTool('review');
          break;
        case 'choices':
        case 'prompt':
          pane = b.dataset.rq === 'choices' ? 'choices' : 'prompt';
          layout();
          (pane === 'choices' ? qsel('.rq-choice:not([hidden])') : qsel('[data-rq="choices"]'))?.focus();
          break;
        case 'page-prev':
        case 'page-next':
          readPage += b.dataset.rq === 'page-next' ? 1 : -1;
          layoutReader();
          break;
        case 'choices-prev':
        case 'choices-next':
          choicePage += b.dataset.rq === 'choices-next' ? 1 : -1;
          layoutChoices();
          break;
      }
    },
    options,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        e.target.closest('academy-header,input,select,textarea')
      )
        return;
      if (e.key === 'Escape' && tool) {
        e.preventDefault();
        openTool('');
        return;
      }
      if (!/^[1-4]$/.test(e.key) || tool || run?.current.phase !== 'question') return;
      const b = qsel('.rq-choice[data-choice="' + run.current.order[Number(e.key) - 1] + '"]');
      if (b && !b.hidden && b.getClientRects().length) {
        e.preventDefault();
        b.click();
      }
    },
    options,
  );
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(layout);
  });
  observer.observe(root);
  document.fonts.ready.then(() => {
    if (!disposed) layout();
  });
  render();
  return () => {
    disposed = true;
    abort.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    api.setHeaderActions?.([]);
    root.classList.remove('rq-host');
  };
}
