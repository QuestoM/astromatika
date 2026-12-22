// The bookshelf and what it says about each story. The stories themselves
// arrive only when a book is opened, so this page stays quick to reach.
import { editions, image, labels } from './dialogue-catalog.js';
import { address } from './dialogue-stories.js';
import { getBookmark, nextBook, resumePage } from './dialogue-progress.js';
import { foreign, icon } from './dialogue-markup.js';

// Cover page, a second panel to peek at, and the genre on the badge.
export const covers = {frame:[3,9,'פנטזיה'],runway:[3,4,'קומדיה'],midnight:[2,1,'תעלומה'],
  scoop:[8,1,'הרפתקה'],radio:[4,7,'מסתורין'],balloon:[6,4,'הרפתקה']};
export const invitations = {
  frame:{title:{en:'Out of Frame',it:'Fuori dal fumetto'},
    hook:'מאיה וליב רוצות תמונה אחרונה לפני המעבר. לחתול הדיו יש תוכניות אחרות.',
    skill:'לתאם פעולה ולבקש עזרה ברגע הנכון'},
  runway:{title:{en:'One Little Spin',it:'Solo una piroetta'},
    hook:'כובע ענק, תצוגת אופנה וסיבוב אחד יותר מדי. איפה הכובע ינחת?',
    skill:'לבקש ליווי ולהציע להצטרף'},
  midnight:{title:{en:'The Missing Moon',it:"Dov'è finita la luna?"},
    hook:'הירח נעלם, ועל האף של מישו נוחת רמז זוהר.',
    skill:'לשאול איך מגיעים ולהסביר את הדרך'},
  scoop:{title:{en:'The Runaway Cone',it:'Il cono in fuga'},
    hook:'תמר בסך הכול ביקשה גלידה לקחת. אז למה היא צריכה לרוץ?',
    skill:'להזמין גלידה ולהציע החלפה'},
  radio:{title:{en:'Five Minutes Ahead',it:'Cinque minuti avanti'},
    hook:'הרדיו הישן משדר את העתיד. למה נטע עומדת לצעוק הצילו?',
    skill:'להזהיר, לבקש עזרה ולתאר מקום'},
  balloon:{title:{en:'A Mom in Stripes',it:'Una mamma a righe'},
    hook:'מישהי החליטה שהכדור הפורח של גלי ורומי הוא אמא שלה.',
    skill:'לנווט יחד ולבקש עזרה'},
};

const perShelf = 4;
const shelfUrl = (lang,mode,n) => n>1 ? address(lang,mode,n) : address(lang,mode==='mixed'?mode:null);
// The shelf that holds this book, so that going back lands beside it.
export function shelfOf(lang,{id,mode}) {
  return shelfUrl(lang,mode,1+Math.floor(editions(mode).findIndex(book=>book.id===id)/perShelf));
}
export const languages = ({lang,id,page}) => `<nav class="dt-langs" aria-label="שפת הקומיקס">${Object.entries(labels).map(([key,label]) =>
  `<a href="${address(key,id,page)}" ${key===lang?'aria-current="true"':''}>${label}</a>`).join('')}</nav>`;

export function shelf(lang,bridge=false,leaf) {
  const mode = bridge ? 'mixed' : 'only';
  const list = editions(mode);
  const count = Math.ceil(list.length/perShelf);
  const index = /^[1-9]\d*$/.test(leaf) && +leaf<=count ? +leaf : 1;
  const selected = list.slice((index-1)*perShelf,index*perShelf);
  const next = nextBook(lang,list.map(({id}) => id));
  const elsewhere = next && !selected.some(({id}) => id===next);
  const cards = selected.map(({id,he,pages}) => {
    const {title,hook,skill} = invitations[id];
    const [cover,peek,genre] = covers[id];
    const {seen,saved} = getBookmark(lang,id);
    const page = resumePage(lang,id);
    const action = !seen.length ? 'לפתוח<i> את הספר</i>' : page===1 ? 'מההתחלה' : `להמשיך<i> מעמוד ${page}</i>`;
    return `<a class="dt-volume" data-book="${id}" ${id===next?'data-next':''} href="${address(lang,id,page)}">
      <div class="dt-cover"><img src="${image(id,cover)}" alt=""><img src="${image(id,peek)}" alt="" class="dt-peek" loading="lazy">
        <span class="dt-badge">${genre}</span><strong>${foreign(lang,title[lang])}</strong></div>
      <div class="dt-invitation">
        <h2>${he}</h2><p>${hook}</p><small>${icon('chat')} ${skill}</small>
        <div class="dt-open"><b><span>${action}</span>${icon('left')}</b><em>${saved.length? icon('heart') + ' ' + saved.length : pages+' עמודים'}</em></div>
      </div></a>`;
  }).join('');
  return `<header class="dt-shelf-head"><a class="dt-link" href="#area/english" aria-label="למפת השפות">${icon('right')} <span>למפת השפות</span></a>
    <div><h1>קומיקס מדבר</h1>
      <p>${bridge?'סיפור בעברית עם ביטויים צבעוניים בשפה חדשה. נסי לנחש מה הם אומרים לפי הציור.':'הקשיבי לשיחה. נגיעה במילה תגלה את הפירוש שלה. בכל ציור מסתתר גם צליל סודי.'}</p></div>
    ${languages({lang,id:index>1||bridge?mode:null,page:index>1?index:null})}</header>
    <nav class="dt-modes" aria-label="סוג השיחה">
      <a href="${address(lang)}" ${bridge?'':'aria-current="page"'}>רק ${labels[lang]} <b>${editions('only').length}</b></a>
      <a href="${address(lang,'mixed')}" ${bridge?'aria-current="page"':''}>עברית ו${labels[lang]} <b>${editions('mixed').length}</b></a>
      <a href="${address(lang,'express')}" data-express aria-label="למשחק דואר הקומיקס">${icon('mail')} דואר<span> הקומיקס</span></a>
      ${count>1?`<a class="dt-pager" ${elsewhere?'data-next':''} href="${shelfUrl(lang,mode,index%count+1)}" aria-label="למדף הבא"> <bdi dir="ltr">${index}/${count}</bdi>${icon('left')}</a>`:''}
    </nav>
    <div class="dt-shelf" data-count="${selected.length}">${cards}</div>`;
}
