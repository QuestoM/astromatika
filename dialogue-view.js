import { address, books, covers, image, labels, speakerAt, tokens } from './dialogue-books.js';
import { getBookmark } from './dialogue-progress.js';
import { faces, sceneArt } from './dialogue-find.js';
import { editions } from './dialogue-catalog.js';
import { soundCue } from './dialogue-accents.js';

const marks = {
  play:'M7 4 20 12 7 20Z', stop:'M5 5H19V19H5Z',
  speaker:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
  heart:'M12 21C9 18 2 14 2 8C2 2 9 1 12 6C15 1 22 2 22 8C22 14 15 18 12 21Z',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  voice:'M4 10V14 M8 5V19 M12 2V22 M16 7V17 M20 10V14',
  right:'M4 12H20M13 5L20 12L13 19',left:'M20 12H4M11 5L4 12L11 19',
  more:'M4 6H20M4 12H20M4 18H20M9 4V8M15 10V14M8 16V20',
  close:'M5 5L19 19M19 5L5 19',mic:'M9 5A3 3 0 0 1 15 5V12A3 3 0 0 1 9 12ZM5 11A7 7 0 0 0 19 11M12 18V22M9 22H15',
  chat:'M21 9Q21 4 15 4H8Q3 4 3 9V12Q3 17 8 17V21L13 17H16Q21 17 21 12Z M8 9H16M8 12H13',
};
export const icon = id => `<svg class="dt-icon" aria-hidden="true" viewBox="0 0 24 24" fill="${['play','stop'].includes(id)?'currentColor':'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[id]}"/></svg>`;
const foreign = (lang,s) => `<bdi dir="ltr" lang="${lang}">${s}</bdi>`;
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const mixed = (lang,s) => escape(s).replace(/[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*(?: [A-Za-zÀ-ÖØ-öø-ÿ’']+)*[?!]?/g, part => foreign(lang,part));
const languages = ({lang,id,page}) => `<nav class="dt-langs" aria-label="שפת הקומיקס">${Object.entries(labels).map(([key,label]) =>
  `<a href="${address(key,id,page)}" ${key===lang?'aria-current="true"':''}>${label}</a>`).join('')}</nav>`;

const perShelf = 3;
const shelfUrl = (lang,mode,n) => n>1 ? address(lang,mode,n) : address(lang,mode==='mixed'?mode:null);
export function shelf(lang,bridge=false,leaf) {
  const mode = bridge ? 'mixed' : 'only';
  const list = editions(mode);
  const count = Math.ceil(list.length/perShelf);
  const index = /^[1-9]\d*$/.test(leaf) && +leaf<=count ? +leaf : 1;
  const selected = list.slice((index-1)*perShelf,index*perShelf);
  const cards = selected.map(({id}) => {
    const {he,title,hook,skill,pages} = books[lang][id];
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
  return `<header class="dt-shelf-head"><div><h1>קומיקס מדבר</h1>
      <p>${bridge?'סיפור בעברית עם ביטויים צבעוניים בשפה חדשה. נסי לנחש מה הם אומרים לפי הציור.':'הקשיבי לשיחה. נגיעה במילה תגלה את הפירוש שלה. בכל ציור מסתתר גם צליל סודי.'}</p></div>
    ${languages({lang,id:index>1||bridge?mode:null,page:index>1?index:null})}<a class="dt-link" href="#area/english" aria-label="למפת השפות"><span>למפת השפות</span> ${icon('left')}</a></header>
    <nav class="dt-modes" aria-label="סוג השיחה">
      <a href="${address(lang)}" ${bridge?'':'aria-current="page"'}>רק ${labels[lang]} <b>${editions('only').length}</b></a>
      <a href="${address(lang,'mixed')}" ${bridge?'aria-current="page"':''}>עברית ו${labels[lang]} <b>${editions('mixed').length}</b></a>
      <a href="${address(lang,'express')}" data-express aria-label="למשחק דואר הקומיקס">דואר<span> הקומיקס</span></a>
      ${count>1?`<a class="dt-pager" href="${shelfUrl(lang,mode,index%count+1)}" aria-label="למדף הבא"> <bdi dir="ltr">${index}/${count}</bdi>${icon('left')}</a>`:''}
    </nav>
    <div class="dt-shelf ${selected.length<3?'dt-pair':''}">${cards}</div>`;
}

// The balloons stay live (words, roles and pronunciation). Only the art is
// printed on the page. The beat between speakers belongs to the kitten.
function strip(info, speech) {
  const {page,lang} = info;
  const sounds = ['CLICK!', 'FLASH!', 'MRRP?', 'ZIP!', 'TAP TAP', 'SNAP!', 'SWISH!', 'POOF!',
    'PFFT!', 'BOOP!', 'SCRITCH', lang==='it'?'TOC TOC':'KNOCK!', 'WHOOSH!', 'CLICK!', '…', 'SKRIT!', 'BUMP!', lang==='it'?'MIAOOO!':'MEOWWW!'];
  const paw = '<path fill="currentColor" d="M7 30C0 21 15 10 20 12S43 28 33 32C27 35 25 29 20 30S10 35 7 30ZM3 19C-2 14 1 6 6 10S11 24 3 19ZM13 11C7 9 8-1 13 0S20 12 13 11ZM24 11C18 10 21 0 26 0S30 10 24 11ZM32 19C26 16 33 5 37 9S37 19 32 19Z"/>';
  return `<div class="df-paper" dir="ltr"><div class="df-page">
    ${speech[0]}
    <div class="df-print">
      ${sceneArt(info)}
      <i class="df-lettering" aria-hidden="true">${sounds[page-1]}</i>
    </div>
    ${speech[1]}
    <div class="df-trail" aria-hidden="true">${[1,2,3,4].map(()=>'<svg viewBox="0 0 40 36">'+paw+'</svg>').join('')}</div>
    ${page===1?`<div class="df-talk" dir="rtl">
      <p class="dt-hint">געי במילה כדי לשמוע אותה ולגלות את הפירוש. מה מסתתר בכוכב?</p>
    </div>`:''}
  </div></div>`;
}

export function reader(info) {
  const {lang,id,book,page} = info;
  const scene = book.pages[page-1];
  const mode = book.mixed?'mixed':'only';
  const back = shelfUrl(lang,mode,1+Math.floor(editions(mode).findIndex(b=>b.id===id)/perShelf));
  const speech = scene.lines.map(([line],i) => {
    const speaker = speakerAt(scene,i);
    let n = 0;
    const clickable = str => escape(str).replace(tokens, token =>
      `<button class="dt-token" data-word="${i}-${n++}" aria-haspopup="dialog">${token}</button>`);
    const target = scene.targets?.[i]?.[0];
    // Isolate the whole expression, never one bdi per word. This preserves
    // reading order and leaves Hebrew punctuation with the surrounding text.
    const words = id==='frame' ? line.split(' ').map(part=>'<span class="df-unit">'+clickable(part)+'</span>').join(' ') :
      !book.mixed ? clickable(line) : !target ? escape(line) :
      escape(line).replace(target,()=>foreign(lang,clickable(target)));
    return `<section class="dt-bubble" data-slot="${i}" data-actor="${speaker}">
        <button class="dt-speaker" data-line="${i}" aria-label="לשמוע את ${book.names[speaker]}">${icon('speaker')} ${book.names[speaker]}</button>
        <div class="dt-words" dir="${book.mixed?'rtl':'ltr'}" lang="${book.mixed?'he':lang}">${words}</div></section>`;
  });
  const end = page === book.pages.length;
  return `<header class="dt-head">
      <a data-back href="${back}" aria-label="לכל הסיפורים">${icon('right')} <span>לסיפורים</span></a>
      <h1>${book.he}</h1>
      <button data-explore aria-haspopup="dialog">${icon('more')} שפה ומשחקים</button>
    </header>
    ${id==='frame'?strip(info,speech):`<div class="dt-stage">
      ${sceneArt(info)}
      <div class="dt-script">
        ${page===1?`<p class="dt-hint">${book.mixed?'געי במילה הצבעונית כדי לשמוע ולגלות מה היא אומרת':'לחצי על מילה כדי לשמוע אותה ולגלות את הפירוש'}</p>`:''}
        ${speech.join('')}
      </div>
    </div>`}
    <footer class="dt-rail">
      <a class="dt-arrow" aria-label="${page===1?'לכל הסיפורים':'לעמוד הקודם'}" href="${page===1?back:address(lang,id,page-1)}">${icon('right')}</a>
      <button class="dt-counter" data-pages aria-label="בחירת עמוד וביטויים שמורים">${icon('grid')} <bdi dir="ltr">${page} / ${book.pages.length}</bdi></button>
      <button class="dt-listen" data-play></button>
      <a class="dt-forward" href="${end?back:address(lang,id,page+1)}">${end?'לסיפורים':'הבא'} ${icon('left')}</a>
    </footer><div class="dt-meter" aria-hidden="true"><i style="width:${100*page/book.pages.length}%"></i></div>`;
}

export function exploreSheet(info) {
  const {book,page,lang} = info;
  return `<div class="dx-tools">${languages(info)}
    <a href="${address(lang,'express',book.id)+'/'+page}" data-express>דואר הקומיקס</a></div>
    <button data-guess>${icon('voice')}<span>של מי השורה?<small>משחק זיהוי קולות</small></span>${icon('left')}</button>
    <button data-phrase>${icon('chat')}<span>הביטוי בעמוד<small>${foreign(lang,book.pages[page-1].phrase[0])}</small></span>${icon('left')}</button>
    <button data-studio>${icon('mic')}<span>תורי לדבר<small>לשמוע משפט ולתרגל בקול</small></span>${icon('left')}</button>
    <button data-config>${icon('more')}<span>קול ותפקידים<small>קצב, דפדוף ומשחק תפקידים</small></span>${icon('left')}</button>`;
}

// No recording or microphone here. The exact line also works as a
// reading-memory game when the sound is off or playback is unavailable.
export function guessSheet({book,id,page,lang},slot) {
  const [line] = book.pages[page-1].lines[slot];
  // The same portraits stay recognizable on pages with off-screen speakers.
  const cast = faces[id].findIndex(pair=>pair.every(Boolean));
  const choices = book.names.map((name,actor)=>{
    const [x,y] = faces[id][cast]?.[actor] || [];
    const portrait = cast<0?'':`<i style="--portrait:url('${image(id,cast+1)}');--x:${x}%;--y:${y}%"></i>`;
    return `<button data-pick="${actor}">${portrait}${name}</button>`;
  });
  return `<div class="dt-mystery">
      <p dir="${book.mixed?'rtl':'ltr'}" lang="${book.mixed?'he':lang}">${book.mixed?mixed(lang,line):escape(line)}</p>
      <button data-sample aria-label="לשמוע את השורה שוב">${icon('speaker')}</button>
    </div>
    <div class="dt-actions">${choices.join('')}</div>
    <p role="status">בחרי את הדמות שאמרה את המשפט.</p>
    <button data-return hidden>בחזרה לסיפור ${icon('left')}</button>`;
}

export function indexSheet({lang,id,book,page},chapter=Math.floor((page-1)/8)) {
  const {seen,saved} = getBookmark(lang,id);
  const replay = saved.length ? `<button data-saved>${icon('heart')} הביטויים שלי (${saved.length})</button>` : '';
  const start = book.chapters ? chapter*8 : 0;
  const choices = book.chapters ? `<nav class="dt-chapters" aria-label="פרקים">${book.chapters.map((name,i)=>
    `<button data-chapter="${i}" aria-label="פרק ${i+1} · ${name}" aria-pressed="${i===chapter}">${i+1}</button>`).join('')}</nav>` : '';
  return `<div class="dt-index-top"><p>${book.chapters?'פרק '+(chapter+1)+' · '+book.chapters[chapter]:'כל העמודים פתוחים.'}</p>${replay}</div>
    ${choices}<nav class="dt-pages" aria-label="עמודים">${book.pages.slice(start,book.chapters?start+8:undefined).map((_,i) => {
      const n = start+i+1;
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
    ${line[1]?`<details class="dt-in-context"><summary>מה אומר כל המשפט?</summary>${mixed(lang,line[1])}</details>`:''}
    <div class="dt-actions"><button data-isolated>${icon('voice')} רק המילה</button><button data-sample>${icon('speaker')} במשפט</button>
      <button data-studio="word">${icon('mic')} לדבר</button></div>`;
}

export function phraseSheet({book,page,id,lang}) {
  const [phrase,hint] = book.pages[page-1].phrase;
  const saved = getBookmark(lang,id).saved.includes(page);
  return `<h3>${foreign(lang,phrase)}</h3><p>${mixed(lang,hint)}</p>
    <div class="dt-actions"><button data-sample>${icon('speaker')} במשפט</button>
    <button data-studio>${icon('mic')} לדבר</button>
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

export function settingsSheet({book,lang}, {quiet,slow,role,continuous}) {
  const control = (key,on,label) => `<button data-option="${key}" aria-pressed="${on}">${label}</button>`;
  return `<div class="dt-settings">
    <h3>${quiet ? 'האזנה בלי דיבור' : 'איזה תפקיד תרצי?'}</h3>
    ${quiet?'':`<div class="dt-roles">${[...book.names,'רק להקשיב'].map((n,i)=>control('role-'+i, role===i,n)).join('')}</div>`}
    <p>${role===2?'שתי הדמויות ידברו ב'+(book.mixed?'עברית וב':'')+(lang==='en'?'אנגלית':'איטלקית')+'.':'נעצור בתור של '+book.names[role]+'. אמרי את השורה ולחצי להמשך. בלי הקלטה.'}</p>
    <div>${control('slow',slow,'לאט')}${control('continuous',continuous,'דפדוף אוטומטי')}</div>
    <div class="dt-actions"><button data-apply>${icon('play')} ${role===2?'להאזין עכשיו':'לשחק בתפקיד '+book.names[role]}</button></div>
    <div class="dt-preferences"><button data-option="quiet" aria-pressed="${quiet}">${quiet?'להחזיר תרגול דיבור':'בלי דיבור בביקור הזה'}</button>
      <button data-coach>${icon('speaker')} סודות באיור</button></div></div>`;
}
