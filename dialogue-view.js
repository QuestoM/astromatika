// The markup of one open book: the page itself and the sheets around it.
import { labels, image } from './dialogue-catalog.js';
import { address, speakerAt, tokens } from './dialogue-stories.js';
import { getBookmark } from './dialogue-progress.js';
import { languages, shelfOf } from './dialogue-shelf.js';
import { portrait, sceneArt } from './dialogue-find.js';
import { soundCue } from './dialogue-accents.js';
import { escape, foreign, icon, mixed } from './dialogue-markup.js';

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

// Every word is a button, and a line may break on either side of a button.
// The marks that touch a word stay with it, while a long phrase can still wrap.
const together = html => '<span class="dt-unit">'+html+'</span>';
function around(line, phrase, inside) {
  const from = line.indexOf(phrase), to = from + phrase.length;
  const lead = line.slice(0,from).match(/\S*$/)[0], tail = line.slice(to).match(/^\S*/)[0];
  return escape(line.slice(0,from-lead.length)) + together(escape(lead)+inside+escape(tail)) + escape(line.slice(to+tail.length));
}

export function reader(info) {
  const {lang,id,book,page} = info;
  const scene = book.pages[page-1];
  const back = shelfOf(lang,{id,mode:book.mixed?'mixed':'only'});
  const speech = scene.lines.map(([line],i) => {
    const speaker = speakerAt(scene,i);
    let n = 0;
    const clickable = str => str.split(' ').map(part => together(escape(part).replace(tokens, token =>
      `<button class="dt-token" data-word="${i}-${n++}" aria-haspopup="dialog">${token}</button>`))).join(' ');
    const target = scene.targets?.[i]?.[0];
    // Isolate the whole expression, never one bdi per word. This preserves
    // reading order and leaves Hebrew punctuation with the surrounding text.
    const words = !book.mixed ? clickable(line) : !target ? escape(line) :
      around(line,target,foreign(lang,clickable(target)));
    return `<section class="dt-bubble" data-slot="${i}" data-actor="${speaker}">
        <button class="dt-speaker" data-line="${i}" aria-label="לשמוע את ${book.names[speaker]}">${portrait(id,speaker)}${icon('speaker')} <span>${book.names[speaker]}</span></button>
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
        ${page===1?`<p class="dt-hint">${book.mixed?'געי במילה הצבעונית כדי לשמוע ולגלות מה היא אומרת':'געי במילה כדי לשמוע אותה ולגלות את הפירוש'}</p>`:''}
        ${speech.join('')}
      </div>
    </div>`}
    <footer class="dt-rail">
      <a class="dt-arrow" aria-label="${page===1?'לכל הסיפורים':'לעמוד הקודם'}" href="${page===1?back:address(lang,id,page-1)}">${icon('right')}</a>
      <button class="dt-counter" data-pages aria-label="עמוד ${page} מתוך ${book.pages.length}. בחירת עמוד וביטויים שמורים">${icon('grid')} <bdi dir="ltr">${page} / ${book.pages.length}</bdi></button>
      <button class="dt-listen" data-play></button>
      ${end?`<button class="dt-forward" data-end aria-haspopup="dialog" aria-label="סוף הסיפור">סוף<span>הסיפור</span> ${icon('left')}</button>`:
        `<a class="dt-forward" href="${address(lang,id,page+1)}">הבא ${icon('left')}</a>`}
    </footer><div class="dt-meter" aria-hidden="true"><i style="width:${100*page/book.pages.length}%"></i></div>`;
}

// The last page leads somewhere: the same characters wait in the post office.
export function endSheet({lang,id,book,page}) {
  const {saved} = getBookmark(lang,id);
  return `<p>רוצה עוד רגע איתן? בדואר הקומיקס הדמויות מבקשות חבילות, ואת שולחת להן את מה שחסר.</p>
    <a class="dt-main" href="${address(lang,'express',id)}/${page}">${icon('mail')} לדואר הקומיקס ${icon('left')}</a>
    <div class="dt-actions dt-quietly"><a href="${shelfOf(lang,{id,mode:book.mixed?'mixed':'only'})}">לסיפור אחר</a>
      <a href="${address(lang,id,1)}">מההתחלה</a>
      ${saved.length?`<button data-saved>${icon('heart')} הביטויים שלי (${saved.length})</button>`:''}</div>`;
}

export function exploreSheet(info) {
  const {book,page,lang} = info;
  return `<div class="dx-tools">${languages(info)}
    <a href="${address(lang,'express',book.id)+'/'+page}" data-express>${icon('mail')} דואר הקומיקס</a></div>
    <button data-guess>${icon('voice')}<span>של מי השורה?<small>משחק זיהוי קולות</small></span>${icon('left')}</button>
    <button data-phrase>${icon('chat')}<span>הביטוי בעמוד<small>${foreign(lang,book.pages[page-1].phrase[0])}</small></span>${icon('left')}</button>
    <button data-studio>${icon('mic')}<span>תורי לדבר<small>לשמוע משפט ולתרגל בקול</small></span>${icon('left')}</button>
    <button data-config>${icon('more')}<span>קול ותפקידים<small>קצב, דפדוף ומשחק תפקידים</small></span>${icon('left')}</button>`;
}

const quoted = ({book,lang},[line]) => book.mixed ? '״'+mixed(lang,line)+'״' : foreign(lang,'“'+escape(line)+'”');

// No recording or microphone here. The exact line also works as a
// reading-memory game when the sound is off or playback is unavailable.
export function guessSheet({book,id,page,lang},slot) {
  const [line] = book.pages[page-1].lines[slot];
  const choices = book.names.map((name,actor)=>`<button data-pick="${actor}">${portrait(id,actor)}${name}</button>`);
  return `<div class="dt-mystery">
      <p dir="${book.mixed?'rtl':'ltr'}" lang="${book.mixed?'he':lang}">${book.mixed?mixed(lang,line):escape(line)}</p>
      <button data-sample aria-label="לשמוע את השורה שוב">${icon('speaker')}</button>
    </div>
    <div class="dt-actions">${choices.join('')}</div>
    <p role="status">בחרי את הדמות שאמרה את המשפט.</p>
    <button data-return hidden>בחזרה לסיפור ${icon('left')}</button>`;
}
// A wrong guess shows the line that character does say on this page. A right
// one shows what the sentence means.
export function guessNote(info,slot,actor) {
  const {book,page} = info;
  const {lines} = book.pages[page-1];
  const name = book.names[actor];
  if (speakerAt(book.pages[page-1],slot) !== actor)
    return `זאת לא השורה של ${name}. בעמוד הזה ${name}: ${quoted(info,lines[1-slot])} נסי שוב.`;
  const meaning = lines[slot][1];
  return `נכון! זאת השורה של ${name}.${meaning?` בעברית: ״${meaning}״`:''}`;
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
    ${line[1]?`<details class="dt-in-context"><summary>מה אומר כל המשפט?</summary><p>${mixed(lang,line[1])}</p></details>`:''}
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

export function settingsSheet({book,lang}, {quiet,slow,role,continuous}, muted) {
  const control = (key,on,label) => `<button data-option="${key}" aria-pressed="${on}">${label}</button>`;
  const listening = role===2;
  const name = book.names[role], partner = book.names[1-role];
  const plan = !listening && muted ? 'הקול כבוי, אז השורות של '+partner+' יוארו מילה אחרי מילה. בתור של '+name+' אמרי את השורה ולחצי להמשך.' :
    !listening ? 'נעצור בתור של '+name+'. אמרי את השורה ולחצי להמשך. בלי הקלטה.' :
    muted ? 'הקול כבוי. אפשר להפעיל אותו, או לבחור תפקיד ולשחק בשקט.' :
    'שתי הדמויות ידברו ב'+(book.mixed?'עברית וב':'')+labels[lang]+'.';
  return `<div class="dt-settings">
    <h3>${quiet ? 'האזנה בלי דיבור' : 'איזה תפקיד תרצי?'}</h3>
    ${quiet?'':`<div class="dt-roles">${[...book.names,'רק להקשיב'].map((n,i)=>control('role-'+i, role===i,n)).join('')}</div>`}
    <p>${plan}</p>
    <div>${control('slow',slow,'לאט')}${control('continuous',continuous,'דפדוף אוטומטי')}</div>
    <div class="dt-actions"><button data-apply>${icon('play')} ${!listening?'לשחק בתפקיד '+name:muted?'להפעיל קול ולהאזין':'להאזין עכשיו'}</button></div>
    <div class="dt-preferences"><button data-option="quiet" aria-pressed="${quiet}">${quiet?'להחזיר תרגול דיבור':'בלי דיבור בביקור הזה'}</button>
      <button data-coach>${icon('speaker')} סודות באיור</button></div></div>`;
}
