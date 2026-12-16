import { address, books, covers, image, labels, speakerAt, tokens } from './dialogue-books.js';
import { getBookmark } from './dialogue-progress.js';
import { soundCue } from './dialogue-accents.js';

const marks = {
  play:'M7 4 20 12 7 20Z', stop:'M5 5H19V19H5Z',
  speaker:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
  heart:'M12 21C9 18 2 14 2 8C2 2 9 1 12 6C15 1 22 2 22 8C22 14 15 18 12 21Z',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  voice:'M4 10V14 M8 5V19 M12 2V22 M16 7V17 M20 10V14',
  right:'M4 12H20M13 5L20 12L13 19',left:'M20 12H4M11 5L4 12L11 19',
  more:'M4 6H20M4 12H20M4 18H20M9 4V8M15 10V14M8 16V20',
  close:'M5 5L19 19M19 5L5 19',expand:'M4 10V4H10M20 14V20H14M4 14V20H10M14 4H20V10',
  chat:'M21 9Q21 4 15 4H8Q3 4 3 9V12Q3 17 8 17V21L13 17H16Q21 17 21 12Z M8 9H16M8 12H13',
};
export const icon = id => `<svg class="dt-icon" aria-hidden="true" viewBox="0 0 24 24" fill="${['play','stop'].includes(id)?'currentColor':'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[id]}"/></svg>`;
const foreign = (lang,s) => `<bdi dir="ltr" lang="${lang}">${s}</bdi>`;
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const mixed = (lang,s) => escape(s).replace(/[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*(?: [A-Za-zÀ-ÖØ-öø-ÿ’']+)*[?!]?/g, part => foreign(lang,part));
const languages = ({lang,id,page}) => `<nav class="dt-langs" aria-label="שפת הקומיקס">${Object.entries(labels).map(([key,label]) =>
  `<a href="${address(key,id,page)}" ${key===lang?'aria-current="true"':''}>${label}</a>`).join('')}</nav>`;

export function shelf(lang) {
  const cards = Object.values(books[lang]).map(({id,he,title,hook,skill,pages}) => {
    const [cover,peek,genre] = covers[id];
    const {page,seen,saved} = getBookmark(lang,id);
    const restart = seen.length === pages.length && page === pages.length;
    const action = !seen.length ? 'לפתוח את הספר' : restart ? 'מההתחלה' : 'להמשיך מעמוד ' + page;
    return `<a class="dt-volume" data-book="${id}" href="${address(lang,id,restart ? 1 : page)}">
      <div class="dt-cover"><img src="${image(id,cover)}" alt=""><img src="${image(id,peek)}" alt="" class="dt-peek">
        <span class="dt-badge">${genre}</span><strong>${foreign(lang,title)}</strong></div>
      <div class="dt-invitation">
        <h2>${he}</h2><p>${hook}</p><small>${icon('chat')} ${skill}</small>
        <div class="dt-open"><b>${action} ${icon('left')}</b><span>${saved.length? icon('heart') + ' ' + saved.length : pages.length+' עמודים'}</span></div>
      </div></a>`;
  }).join('');
  return `<header class="dt-shelf-head"><div><h1>קומיקס מדבר</h1><p>כל הסיפור פתוח. לחצי על כל מילה כדי לשמוע אותה ולגלות מה היא אומרת.</p></div>
    ${languages({lang})}<a class="dt-link" href="#comics" aria-label="לקומיקס היומי"><span>לקומיקס היומי</span> ${icon('left')}</a></header>
    <div class="dt-shelf">${cards}</div>`;
}

export function reader(info) {
  const {lang,id,book,page} = info;
  const scene = book.pages[page-1];
  const speech = scene.lines.map(([line,he],i) => {
    const speaker = speakerAt(scene,i);
    let n = 0;
    const words = escape(line).replace(tokens, token =>
      `<button class="dt-token" data-word="${i}-${n++}" aria-haspopup="dialog">${token}</button>`);
    return `<section class="dt-bubble" data-slot="${i}" data-actor="${speaker}">
        <button class="dt-speaker" data-line="${i}" aria-label="לשמוע את ${book.names[speaker]}">${icon('speaker')} ${book.names[speaker]}</button>
        <div class="dt-words" dir="ltr" lang="${lang}">${words}</div>
        <p class="dt-he">${mixed(lang,he)}</p></section>`;
  }).join('');
  const end = page === book.pages.length;
  return `<header class="dt-head">
      <a data-back href="${address(lang)}" aria-label="לכל הסיפורים">${icon('right')} <span>לסיפורים</span></a>
      <h1>${book.he}</h1>
      ${languages(info)}
      <button data-config aria-label="משחק תפקידים, האזנה ותרגום">${icon('more')}<span>קול ותפקידים</span></button>
    </header>
    <div class="dt-stage">
      <button class="dt-frame" data-enlarge aria-label="להגדיל את האיור" style="--scene:url('${image(id,page)}')">
        <img src="${image(id,page)}" alt="${escape(scene.alt).replaceAll('"','&quot;')}" fetchpriority="high">
        <span>${icon('expand')}</span>
      </button>
      <div class="dt-script">
        <p class="dt-hint">לחצי על מילה כדי לשמוע אותה ולגלות את הפירוש</p>
        ${speech}
        <button data-phrase class="dt-phrase">${icon('chat')}<span>בשיחה</span> ${foreign(lang,scene.phrase[0])} ${icon('left')}</button>
      </div>
    </div>
    <footer class="dt-rail">
      <a class="dt-arrow" aria-label="${page===1?'לכל הסיפורים':'לעמוד הקודם'}" href="${page===1?address(lang):address(lang,id,page-1)}">${icon('right')}</a>
      <button class="dt-counter" data-pages aria-label="בחירת עמוד וביטויים שמורים">${icon('grid')} <bdi dir="ltr">${page} / ${book.pages.length}</bdi></button>
      <button class="dt-listen" data-play></button>
      <a class="dt-forward" href="${end?address(lang):address(lang,id,page+1)}">${end?'לסיפורים':'הבא'} ${icon('left')}</a>
    </footer><div class="dt-meter" aria-hidden="true"><i style="width:${100*page/book.pages.length}%"></i></div>`;
}

export function indexSheet({lang,id,book,page}) {
  const {seen,saved} = getBookmark(lang,id);
  const replay = saved.length ? `<button data-saved>${icon('heart')} הביטויים שלי (${saved.length})</button>` : '';
  return `<div class="dt-index-top"><p>כל העמודים פתוחים.</p>${replay}</div>
    <nav class="dt-pages" aria-label="כל העמודים">${book.pages.map((_,i) => {
      const n = i+1;
      return `<a href="${address(lang,id,n)}" data-jump="${n}" ${page===n?'aria-current="page"':''}
        aria-label="עמוד ${n}${saved.includes(n)?', ביטוי שמור':''}${seen.includes(n)?', ביקרת בו':''}">
        <img src="${image(id,n)}" alt=""><b>${n}</b>${saved.includes(n)?icon('heart'):''}</a>`;
    }).join('')}</nav>`;
}

export function wordSheet(lang, entry, line) {
  const cue = soundCue(lang,entry.word);
  return `<div class="dt-word-translation"><strong>${foreign(lang,entry.word)}</strong><span>${mixed(lang,entry.meaning)}</span></div>
    <div class="dt-pron"><small>נשמע בערך כמו</small> <b>${entry.sound}</b></div>
    ${cue?`<p class="dt-cue">${mixed(lang,cue)}</p>`:''}
    <p class="dt-in-context">${mixed(lang,line[1])}</p>
    <div class="dt-actions"><button data-isolated>${icon('voice')} רק המילה</button><button data-sample>${icon('speaker')} במשפט</button></div>`;
}

export function phraseSheet({book,page,id,lang}) {
  const [phrase,hint] = book.pages[page-1].phrase;
  const saved = getBookmark(lang,id).saved.includes(page);
  return `<h3>${foreign(lang,phrase)}</h3><p>${mixed(lang,hint)}</p>
    <div class="dt-actions"><button data-sample>${icon('speaker')} במשפט</button>
    <button data-save aria-pressed="${saved}">${icon('heart')} ${saved?'שמור':'לשמור'}</button></div>`;
}

export function savedSheet({book,lang,id}, list, position) {
  const n = list[position];
  const [phrase,hint] = book.pages[n-1].phrase;
  return `<h3>${foreign(lang,phrase)}</h3><p>${mixed(lang,hint)}</p>
    <div class="dt-actions"><button data-recall="${n}">${icon('speaker')} לשמוע במשפט</button>
       <a href="${address(lang,id,n)}">לעמוד ${n} ${icon('left')}</a></div>
    <div class="dt-actions"><button data-pages>${icon('grid')} כל העמודים</button>
       ${list.length>1?`<button data-more>עוד ביטוי <bdi>${position+1} / ${list.length}</bdi> ${icon('left')}</button>`:''}</div>`;
}

export function settingsSheet({book,lang}, {he,slow,role,continuous}) {
  const control = (key,on,label) => `<button data-option="${key}" aria-pressed="${on}">${label}</button>`;
  return `<div class="dt-settings">
    <div>${control('he',he,'תרגום לעברית')}${control('slow',slow,'האזנה איטית')}${control('continuous',continuous,'ניגון רצוף')}</div>
    <h3>את מי תרצי לשחק?</h3>
    <div>${[...book.names,'רק להקשיב'].map((n,i)=>control('role-'+i, role===i,n)).join('')}</div>
    <p>${role===2?(lang==='en'?'אנגלית אמריקאית':'איטלקית')+'. בניגון רצוף הסיפור מתקדם בעצמו עד שתעצרי.':'בתור שלך הניגון יחכה. אמרי את השורה בקול ולחצי להמשך. אין הקלטה.'}</p>
    <div class="dt-actions"><button data-apply>${icon('play')} ${role===2?'לשמוע עכשיו':'להתחיל לשחק'}</button><button data-coach>${icon('speaker')} הסבר מפיפ</button></div></div>`;
}
