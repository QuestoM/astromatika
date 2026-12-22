import descriptions from './comic-alt.js';
import { diagram } from './comic-diagrams.js';
import { comicState, chooseComic, bookmarkComic, comicPageCount } from './comic-progress.js';
import { mountLab } from './comic-lab.js';
import { stories, chapterEnd, panelPath, storyEnd, nextRead, routeFor, experience, textRun } from './comic-shelf.js';

const voices = (speaker, id, text, afterId) => {
  const clip=window.AstroVoiceLines?.[id];
  window.AstroVoice.setNarration({ speaker:clip?.speaker || speaker, id, text:clip?.text || text, afterId, exactOnly:true });
};
const cover = (id, n) => './assets/comic/' + id + '-' + n + '.webp';
const art = (id, n, alt = '') => '<img class="cb-art" src="' + cover(id,n) + '" alt="' + alt + '">';
// Five drawings to a chapter, named after the order in which they were painted.
const pageArt = n => ['scene-','','p3-','p4-','p5-'][(n-1)%5] + Math.ceil(n/5);
// Fetch the drawing she will meet next, so a page and its picture turn together.
const fetched = new Set();
function fetchArt(src) {
  const link = navigator.connection;
  if (fetched.has(src) || link?.saveData || /(^|-)2g$/.test(link?.effectiveType || '')) return;
  fetched.add(src);
  new Image().src = src;
}
const button = (act, label, style='') => '<button class="cb-control ' + style + '" type="button" data-cb="' + act + '">' + label + '</button>';
const go = (href, label, style='') => '<a class="cb-control ' + style + '" href="' + href + '">' + label + '</a>';
// Neither the cover nor the lens should reveal a future episode.
const openings = {
  nitza:['טיפה נוחתת על הלשון של ניצה.','בפה הלווייתן מבריקות שלוש לשוניות. על שתיים יש טיפות.'],
  pip:['פיפ מתכופף לבחון פסי בוץ על הרצפה.','פיפ מרים את ראשו אל קורות העץ שבגג.'],
  kepler:['קפלר נתקל בקרע בדפי הספר הכחול.','קפלר תופס את המדף כשדף בודד חומק.'],
  lyra:['נקודת אור מעל הטבעות.','כתם אור על שפת הסהר.'],
  roni:['רוני מסיטה אוזנייה ומאזינה.','רוני מחברת חוט לרמקול. גלי קול יוצאים ממנו.'],
  luma:['לומה מקשיבה לחמנייה שעל הקיר.','פס אור ירוק בוקע מתחת לקיר ולידו עלה.'],
};
// Letter only the moments that actually make a sound. Leave the intervening
// panels quiet. A few sounds depend on the outcome (e.g. Button at the mic).
const lettering = {
  nitza:{1:'אפצ׳י!',2:'טק טק',4:'קשקש…',7:'קְרְרְ',10:'טק… טק',13:'ששש…',16:'קליק!',19:'חרררק',21:'הופּ!',23:'קליק!',26:'גְרְרְר',29:'קלינג!',31:'טק!',35:'טק…',38:'הופ!',41:'טק',44:'טין טין',46:'ששש…',49:'פששש!',50:'טק טק'},
  pip:{1:'?!',2:'שְׁלוֹפּ',7:'בְּררר!',9:'קְרַנְץ׳',13:'קְרָא!',15:'טיק טק',17:'וווו!',20:'פיו…',24:'קלינג!',27:'טוֹפּ טוֹפּ',28:'טיק טק',32:'טַח!',33:'בזזזז…',34:'מממ…',37:'רששש',39:'ברררר',42:'ווווש!',45:'יוּהוּ!',47:'הופ!',50:'קוּנְק'},
  kepler:{1:'אפצ׳י!',3:'ווווש!',6:'חררק',8:'הוֹפּ!',10:'צִיף!',13:'דינג!',16:'טַח!',19:'אפצ׳י!',21:'?!',24:'קליק!',26:'שווו!',32:'טיק טק',35:'צלצלצל!',37:'בוינג!',39:'רששש…',41:'קליק!',46:'ששש…',50:'ווווש!'},
  lyra:{1:'?!',3:'פְּרְרְ',6:['טיק טק','פְּפוּי!'],10:'ביפ!',14:'הופּ!',18:'טיק טק',20:'…',24:'…',27:'סווויש',31:'טַק!',36:'ששש…',39:'רששש',43:'?!',46:'רששש…',49:'!'},
  roni:{1:'שלוש!',5:'טאאאם!',7:'ששש…',9:'חרררק!',11:'קְרְרְ',13:'קְרַאש!',17:'טק… טקטק',20:'ביפ!',22:'ברררום!',25:'דינג!',29:'מיאו?',30:'דוּק.',33:'דונג!',36:'?!',40:'טַם!',42:'שששווו',44:'אהמ…',48:'טק טק',50:['שלוש!','מיאאאו!']},
  luma:{1:'טינג!',3:'ששש…',7:'טיפ…',11:'טיך!',14:'שְׁלוֹפּ',16:'חְששש',20:'טיפ טפ',22:'טפ טפ',25:'טיפ!',26:'טיפ…',31:'טין!',33:'שוווש',37:'חְררר…',38:'טונג!',42:'טיפ!',47:'ששש…',48:'טיך!',49:['טוק טוק','רששש']},
};
function soundMark(id,page,path) {
  const beat=lettering[id][page];
  const word=Array.isArray(beat)?beat[path]:beat;
  if(!word) return '';
  return '<span class="cb-beat" aria-hidden="true">'+word+'</span>';
}
// A cover shows another moment while the pointer rests on it.
const otherCover=(id,n)=>cover(id,n===1?'step-0':'scene-'+(n-1));
const toShelf = go('#comics','<span aria-hidden="true">→</span> לספרייה','cb-back');
const leaf = (id, n) => '#comics/' + id + '/' + n;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const invitation = 'בחרי ספר ודפדפי בקצב שלך. אפשר גם לבחור מה יקרה בסיפור.';
function library(state) {
  const cards = Object.entries(stories).map(([id, { book, tint, name }]) => {
    const { page, started } = nextRead(id, state);
    const ch = Math.ceil(page / 5);
    // The book she read last carries the one main action of the shelf.
    return '<a class="cb-volume' + (state.lastBook===id ? ' cb-last' : '') + '" style="--dye:' + tint + ';--read:' +
      (started ? page/comicPageCount*100 : 0) + '%" href="' + leaf(id,page) + '" data-other="' + otherCover(id,ch) + '">' +
      art(id,'scene-'+ch) +
      '<span class="cb-ribbon">' + name + '</span><div class="cb-volume-text"><h2>' + book.title + '</h2>' +
      '<p>' + book.teaser + '</p><span class="cb-stub">' +
      (!started ? 'לפתוח את הספר' : page===comicPageCount ? 'לעמוד האחרון' : '<span>להמשיך מ</span>עמוד ' + page) +
      '<b aria-hidden="true">←</b></span></div></a>';
  }).join('');
  return '<div class="cb-library"><header><div><h1>ספריית הקומיקס</h1><p>'+invitation+
    '</p></div><a class="cb-control cb-talk" href="#dialogue"><span>קומיקס מדבר</span><small>אנגלית ואיטלקית ←</small></a>' +
    '</header><div class="cb-shelves">' + cards + '</div></div>';
}

function indexView(id, state, chapter, current) {
  const {book} = stories[id];
  const chapters = book.chapters.map((name,i)=>
    '<button type="button" data-chapter="'+(i+1)+'" aria-label="פרק '+(i+1)+' · '+name+
    '" aria-pressed="'+(i+1===chapter)+'"><b>'+(i+1)+'</b><span>'+name+'</span></button>'
  ).join('');
  const picked = p => state.choices[id+'-'+p]!==undefined;
  const numbers = Array.from({length:5}, (_,i)=>(chapter-1)*5+i+1);
  const pages = numbers.map(p=>
    '<a href="'+leaf(id,p)+'" data-page="'+p+'"'+(p===current?' aria-current="page"':'')+'>' +
      '<bdi>'+p+'</bdi><span>'+book.pages[p-1][0]+'</span>' +
      (picked(p)?'<i aria-label="כבר בחרת בעמוד הזה">✓</i>':'')+'</a>'
  ).join('');
  return '<div class="cb-index"><nav class="cb-chapters" aria-label="בחירת פרק">'+chapters+'</nav>'+
    '<section><h2>פרק '+chapter+' · '+book.chapters[chapter-1]+'</h2><div class="cb-pages">'+pages+'</div>'+
    (numbers.some(picked) ? '<p class="cb-key">✓ כאן כבר בחרת איך להמשיך</p>' : '')+'</section></div>';
}

// The page she came from, so the next one can slide in from the side it lies on.
let shown;
export function mountComics(root, parts) {
  const {id, page} = routeFor(parts);
  // Write one bookmark on entry. Repainting a panel or receiving account updates
  // must never capture an old position over a newer one from a different device.
  let state = page ? bookmarkComic(id,page) : comicState();
  let stage = 'read', frame = 0, choice, chapter, chIndex, lab, drag, suppress = false, turn;
  let revealed = false, picking = false, alternate = false, swipe;
  const wrap = document.createElement('section');
  wrap.className = 'cb';
  wrap.dir = 'rtl';
  wrap.setAttribute('aria-label','קומיקס');
  root.classList.add('cb-host');
  root.replaceChildren(wrap);
  const story = page && stories[id];
  const key = id+'-'+page;
  const where = 'comic-'+key;
  const step = story && shown?.id===id ? Math.sign(page-shown.page) : 0;
  shown = story ? {id,page} : undefined;
  if (story) {
    chapter = chIndex = Math.ceil(page/5);
    choice = state.choices[key];
    wrap.style.setProperty('--dye',story.tint);
  }
  try { sessionStorage.removeItem('mishchuk.bookmark'); } catch {}

  function moveFrame(n) {
    frame = (n % 12 + 12) % 12;
    const reel = wrap.querySelector('[data-spin]');
    if (reel) reel.style.setProperty('--frame',(frame * 100/11)+'%');
  }
  function stopSpin() {
    cancelAnimationFrame(turn);
    turn = undefined;
  }
  // One full turn of the keepsake shows that it can be moved.
  function spin() {
    const from = frame, first = performance.now() + 260;
    const move = now => {
      const t = Math.min(1, Math.max(0, (now-first)/1600));
      moveFrame(from + Math.round(12 * (t<.5 ? 2*t*t : 1-2*(1-t)*(1-t))));
      turn = t<1 ? requestAnimationFrame(move) : undefined;
    };
    turn = requestAnimationFrame(move);
  }
  function stopMotion() {
    stopSpin();
    lab?.();
    lab = undefined;
  }
  function openLab() {
    const target = wrap.querySelector('.cb-lab-mount');
    const note = wrap.querySelector('.cb-lab-note');
    const report = () => voices(id,'comic-'+id+'-lab',target.firstElementChild.dataset.say);
    // Returning to the story becomes the main action once the puzzle is solved.
    const solved = yes => wrap.querySelector('[data-cb="back"]').classList.toggle('cb-gold',yes);
    lab = mountLab(target,{speaker:id, page, chapter, frame, onTurn:moveFrame,
      onReplay() {note.textContent=''; solved(false); report();},
      onSolved(message) {
        note.textContent = message;
        solved(true);
        voices(id,'comic-'+id+'-found',message);
      },
    });
  }
  function show(focus=false, animate=true, side=0) {
    stopMotion();
    revealed=false;
    document.title = 'משחוק · ' + (story ? story.book.title+' · עמוד '+page : 'ספריית הקומיקס');
    if (!story) {
      wrap.innerHTML = library(state);
      voices('kepler','comic-library',invitation);
    } else {
      const {book,prop} = story;
      const [title,caption,line,a,left,b,right] = book.pages[page-1];
      const path=panelPath(id,page,state);
      const result=path ? right : left;
      const resultCue=where+(path?'-b':'-a');
      const completed=chapterEnd(id,chapter,state);
      const final=page===comicPageCount;
      const preferred=completed || storyEnd(id,chapter,state);
      const other=1-preferred.variant;
      const end=alternate ? {variant:other,text:story.echo[chapter-1][other]} : preferred;
      const [href,goal] = experience(id,chapter);
      const index=stage==='index', extra=stage==='extra';
      const viewing=stage==='read' || stage==='result';
      // The last page of a chapter leads into its ending, and the ending into the next chapter.
      const pageLink=page%5 ? go(leaf(id,page+1),'הבא ←','cb-gold cb-next') :
        button('extra',final ? 'לסוף הסיפור ←' : 'לסוף הפרק ←','cb-gold cb-next');
      const draw = n => {
        const panel=diagram(id,n);
        const shot=pageArt(n);
        return {shot, title:book.pages[n-1][0], html:panel || art(id,shot,descriptions[id][n-1]), exact:Boolean(panel || id==='kepler' && n===14)};
      };
      // The narrow frame always matches the image behind the reveal. At
      // chapter boundaries use the actual ending, even on a straight read.
      const endingShot = (n,ending) => {
        const shot='end'+ending.variant+'-'+n;
        return {shot,title:n*5===comicPageCount?'סוף הסיפור':'סוף הפרק',html:art(id,shot,ending.text)};
      };
      function frames() {
        if(extra) return [endingShot(chapter,end), draw(chapter*5)];
        const now=draw(page);
        if(page===1) {
          const shot='step-'+path;
          const reaction={shot,title,html:art(id,shot,openings[id][path])};
          return choice===undefined || picking ? [now,reaction] : [reaction,now];
        }
        return [now, page%5===1 ? endingShot(chapter-1,storyEnd(id,chapter-1,state)) : draw(page-1)];
      }
      const layers=frames();

      // An epilogue is a living contact sheet of the five real choices.
      // Tap any panel to revisit that moment and try the other branch.
      const strip = extra && completed ? '<nav class="cb-strip" aria-label="לחצי על רגע בפרק כדי לבחור אחרת">'+
        Array.from({length:5},(_,i)=>{
          const n=chapter*5-4+i;
          const scene=book.pages[n-1];
          const label='עמוד '+n+' · '+scene[0]+' · בחרת '+scene[3+state.choices[id+'-'+n]*2];
          return '<a href="'+leaf(id,n)+'" aria-label="'+label+'">'+
            art(id,pageArt(n))+'<span>'+n+'</span></a>';
        }).join('')+'</nav>' : '';
      const expand = '<button type="button" class="cb-zoom" aria-label="להגדיל את האיור" aria-haspopup="dialog">'+
        '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">'+
        '<path d="M2 6V2H6 M12 2H16V6 M16 12V16H12 M6 16H2V12"/></svg></button>';
      const hero = '<figure data-exact="'+layers.map(f=>Number(Boolean(f.exact))).join('')+'" class="cb-picture'+(layers[0].exact?' cb-precise':'')+'">' + layers[0].html +
          '<div class="cb-reveal" aria-hidden="true">'+layers[1].html+'</div>' + expand +
          '<figcaption>'+layers[0].title+'</figcaption>' +
          (viewing?'<button type="button" class="cb-relic" data-cb="lab" data-spin style="--item:url(./assets/comic/'+id+'-relic.webp)" '+
          'aria-label="'+prop+' · גררי לסיבוב או לחצי לניסוי">לנסות בעצמי</button>':strip)+'</figure>';
      const preview=page===1&&!extra?'הצצה':'רגע קודם';
      const peek='<button class="cb-eye" type="button" aria-label="'+(page===1&&!extra?'לגלות פרט באיור':'להציץ ברגע הקודם בסיפור')+
        '" aria-pressed="false" data-peek data-first="'+layers[0].title+'" data-second="'+layers[1].title+'">'+
        '<img src="'+cover(id,layers[1].shot)+'" data-return="'+cover(id,layers[0].shot)+'" alt="">'+
        '<b><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">'+
        '<path d="M1 12Q12 -4 23 12Q12 28 1 12Z"/><circle cx="12" cy="12" r="4"/></svg><span>'+preview+'</span></b></button>';
      const speech = text => '<div class="cb-panel"><div class="cb-lines"><div class="cb-bubble">'+textRun(text)+'</div>'+
        (viewing && !picking ? soundMark(id,page,path) : '')+'</div>'+peek+'</div>';
      const head = '<header class="cb-mast" style="--read:'+page/comicPageCount*100+'%">'+toShelf+'<h1>'+book.title+'</h1>' +
          (viewing ? button('index','<span>פרקים · </span>עמוד '+page+' מתוך '+comicPageCount,'cb-page') : button('back','חזרה לעמוד '+page))+'</header>';
      let body, foot='', cue, say;
      if (index) {
        body=indexView(id,state,chIndex,page);
        cue='comic-index';say='בחרי פרק ואז עמוד. סימן וי מסמן עמוד שכבר בחרת בו.';
      } else if (stage==='lab') {
        body='<section class="cb-lab"><h2>'+prop+'</h2><div class="cb-lab-mount"></div><p class="cb-lab-note" role="status"></p></section>';
        foot=go(href,goal+' ←','cb-portal') + '<span>דרך ״כלים״ תוכלי לחזור לעמוד הזה</span>';
      } else if (extra) {
        const swap=button('alternate',alternate?'לסיום הראשון':'לגלות עוד סיום','cb-swap');
        const heading=alternate ? (final?'סיום אחר לסיפור':'סיום אחר לפרק '+chapter) :
          completed ? (final?'הסיום שיצרת לסיפור':'הסיום שיצרת לפרק '+chapter) : book.chapters[chapter-1];
        body='<div class="cb-spread">'+hero+'<section class="cb-story"><p class="cb-caption">' +
          heading + '</p>'+speech(end.text)+
          '<div class="cb-actions">'+swap+(final ? go('#comics','לבחור ספר נוסף ←','cb-gold cb-next') : go(leaf(id,chapter*5+1),'לפרק הבא ←','cb-gold cb-next'))+'</div></section></div>';
        if (strip) foot='<span>בחרי תמונה כדי לחזור לרגע הזה ולנסות בחירה אחרת.</span>';
        if (final) foot+=go(leaf(id,1),'לקרוא שוב מההתחלה','cb-change');
        say=end.text; cue='comic-'+id+'-echo-'+chapter+'-'+end.variant;
      } else {
        // A different choice can change the ending, so offer it right after one.
        const ending=completed && stage==='result' && page%5 ? button('extra','לסוף הפרק','cb-end') : '';
        const pick=button(picking?'cancel':'choose',picking?'חזרה לסיפור':'לשנות את הסיפור','cb-change');
        const response=picking ?
          '<div class="cb-actions">'+button('a',textRun(a),'cb-mint')+button('b',textRun(b),'cb-mint')+'</div>' :
          '<p class="cb-outcome"><b>'+textRun(path?b:a)+'</b> <span>'+textRun(result)+'</span></p>';
        body='<div class="cb-spread">'+hero+'<section class="cb-story"><p class="cb-caption">' +
          textRun(caption)+'</p>'+speech(line)+response+'</section></div>';
        const label='<span class="cb-ch-label">פרק '+chapter+' · '+book.chapters[chapter-1]+'</span>';
        const previous=page>1 ? go(leaf(id,page-1),'→ <span>הקודם</span>','cb-prev') : '';
        // While she chooses, only the two answers and the way back are on offer.
        foot=picking ? label+pick : previous+label+pick+ending+pageLink;
        if (picking) {cue=where+'-pick'; say=a+'. '+b;}
        else if (stage==='result') {cue=resultCue; say=result;}
        else {cue=where; say=caption+' '+line;}
      }
      wrap.innerHTML = '<article class="cb-reader" data-stage="'+stage+'">'+head+body+'<footer>'+foot+'</footer></article>';
      if (stage==='lab') {
        openLab(); say=wrap.querySelector('.cb-lab-mount').firstElementChild.dataset.say; cue='comic-'+id+'-lab';
      }
      if (viewing && picking && choice!==undefined) {
        wrap.querySelector('[data-cb="'+(choice?'b':'a')+'"]').setAttribute('aria-pressed','true');
      }
      voices(id, cue, say, cue===where ? resultCue : undefined);
      moveFrame(frame);
      if (viewing && !reduce.matches && animate && !focus && (!step || page%5===1)) spin();
      if (side && animate) wrap.firstElementChild.dataset.side=side>0 ? 'next' : 'prev';
      if (viewing || extra) {
        const following=extra ? (final ? '' : pageArt(chapter*5+1)) :
          page%5 ? pageArt(page+1) : 'end'+end.variant+'-'+chapter;
        const drawing=wrap.querySelector('.cb-picture > img.cb-art');
        const ahead=()=>following && fetchArt(cover(id,following));
        if (drawing && !drawing.complete) drawing.addEventListener('load',ahead,{once:true});
        else ahead();
      }
    }
    wrap.removeAttribute('aria-labelledby');
    if (focus) {
      const heading=wrap.querySelector(stage==='result'?'.cb-outcome':'.cb-caption,.cb-lab h2,.cb-index h2');
      if(heading) {
        heading.id='cb-focus-label';
        wrap.setAttribute('aria-labelledby',heading.id);
      }
      wrap.tabIndex=-1;
      wrap.focus({preventScroll:true});
    }
  }
  function back() { stage='read'; picking=false; alternate=false; }
  // Keep the entire drawing within the viewport, with the exit outside the art.
  // Namespacing the cloned SVG keeps gradients and clip paths local to the enlarged view.
  function enlarge() {
    const zoom = document.createElement('dialog');
    zoom.className='cb-large';
    const source=wrap.querySelector(revealed ? '.cb-reveal .cb-art' : '.cb-picture > .cb-art');
    const title=source.getAttribute('alt') || source.getAttribute('aria-label') || wrap.querySelector('.cb-bubble').textContent;
    zoom.setAttribute('aria-label',title);
    const copy=source.outerHTML.replaceAll('cb-'+id+'-', 'large-'+id+'-');
    zoom.innerHTML='<form method="dialog"><button type="submit" autofocus>× חזרה לסיפור</button></form>'+copy;
    zoom.addEventListener('close',()=>zoom.remove(),{once:true});
    zoom.addEventListener('click',e=>{if(e.target===zoom)zoom.close();});
    wrap.append(zoom);
    zoom.showModal();
  }
  function click(e) {
    if(e.target.closest('.cb-large')) return;
    if(e.target.closest('.cb-zoom')) {enlarge(); return;}
    if (e.target.closest('[data-peek]')) {
      revealed = !revealed;
      const peek=wrap.querySelector('[data-peek]');
      peek.setAttribute('aria-pressed', String(revealed));
      peek.setAttribute('aria-label',revealed?'לחזור לאיור הראשון':(page===1&&stage!=='extra'?'לגלות פרט באיור':'להציץ ברגע הקודם בסיפור'));
      peek.querySelector('span').textContent=revealed?'חזרה':(page===1&&stage!=='extra'?'הצצה':'רגע קודם');
      const frame=wrap.querySelector('.cb-picture');
      frame.classList.toggle('cb-precise',frame.dataset.exact[Number(revealed)]==='1');
      const photo=peek.querySelector('img');
      const previous=photo.getAttribute('src');
      photo.src=photo.dataset.return;
      photo.dataset.return=previous;
      wrap.querySelector('figcaption').textContent=revealed?peek.dataset.second:peek.dataset.first;
      const drawing=wrap.querySelector('.cb-reveal');
      drawing.classList.toggle('cb-uncovered',revealed);
      drawing.setAttribute('aria-hidden', String(!revealed));
      wrap.querySelector('.cb-picture > .cb-art')?.setAttribute('aria-hidden',String(revealed));
      return;
    }
    if (e.target.closest('.cb-strip a, .cb-pages a')?.hash===location.hash) {
      e.preventDefault();
      const side=stage==='extra' ? -1 : 0;
      back(); show(true,true,side); return;
    }
    if(e.target.closest('.cb-portal')) {
      try {sessionStorage.setItem('mishchuk.bookmark',JSON.stringify({scope:window.AstroAccounts.scope(),href:leaf(id,page)}));} catch {}
      return;
    }
    if (e.detail && e.target.closest('[data-spin]') && suppress) { suppress=false; return; }
    const ctl=e.target.closest('button');
    if (!ctl || !story) return;
    const act = ctl.dataset.cb;
    const side = act==='extra' ? 1 : act==='back' && stage==='extra' ? -1 : 0;
    if (ctl.dataset.chapter) chIndex=Number(ctl.dataset.chapter);
    else if (act==='index') { stage='index'; chIndex=chapter; picking=false; }
    else if (act==='choose') { stage='read'; picking=true; }
    else if (act==='a'||act==='b') {
      state=chooseComic(id,page,act==='a'?0:1);
      choice=state.choices[key];
      picking=false;
      stage='result';
    } else if(act==='lab'||act==='extra') { stage=act; picking=false; }
    else if(act==='alternate') alternate=!alternate;
    else if(act==='back'||act==='cancel') back();
    else return;
    show(true,!['choose','cancel','a','b'].includes(act),side);
    if (act==='alternate' && !e.detail) wrap.querySelector('[data-cb="alternate"]')?.focus({preventScroll:true});
    if (stage==='read' && picking && !e.detail) wrap.querySelector('[data-cb="a"]')?.focus({preventScroll:true});
    if (stage==='index' && !e.detail) wrap.querySelector('[data-chapter="'+chIndex+'"]')?.focus({preventScroll:true});
  }
  function start(e) {
    swipe=undefined;
    if (!e.isPrimary) return;
    if (e.target.matches('[data-spin]')) {
      stopSpin(); suppress=false; drag={id:e.pointerId,x:e.clientX,frame};
      e.target.setPointerCapture(e.pointerId);
    } else if (e.pointerType==='touch' && e.target.closest('.cb-spread') && !e.target.closest('a,button')) {
      swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
    }
  }
  function move(e) {
    if (!drag || e.pointerId!==drag.id) return;
    const delta = e.clientX-drag.x;
    if (Math.abs(delta)>5) {suppress=true; moveFrame(drag.frame+Math.round(delta/7));}
  }
  function up(e) {
    drag=undefined;
    const from=swipe;
    swipe=undefined;
    if (e.type!=='pointerup' || e.pointerId!==from?.id) return;
    const dx=e.clientX-from.x, dy=e.clientY-from.y;
    // A Hebrew page is pulled to the right to reveal the next one on the left.
    if (Math.abs(dx)>Math.max(48,Math.abs(dy)*1.6)) navigate(dx>0);
  }
  function navigate(forward) {
    const selector=forward?'.cb-next':'.cb-prev';
    const target=wrap.querySelector(selector);
    if (target) target.click();
    else if (stage==='extra' && !forward) {back();show(true,true,-1);}
  }
  function keypress(e) {
    if (!story || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.isComposing) return;
    if ((e.target!==document.body && !root.contains(e.target)) || document.querySelector('dialog[open]')) return;
    if(e.key==='Escape' && revealed) {wrap.querySelector('[data-peek]').click();return;}
    if(e.key==='Escape' && (picking || !['read','result'].includes(stage))) { back(); show(true); return; }
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || !['read','result','extra'].includes(stage)) return;
    e.preventDefault();
    if (e.target.matches('[data-spin]')) {
      stopSpin(); suppress=false; moveFrame(frame+(e.key==='ArrowRight'?1:-1));
    } else if (!e.repeat && !drag) navigate(e.key==='ArrowLeft');
  }
  function sync() {
    const latest=comicState();
    if(JSON.stringify(latest)===JSON.stringify(state)) return;
    const choicesChanged=JSON.stringify(latest.choices)!==JSON.stringify(state.choices);
    state=latest;
    choice=latest.choices[key];
    if (story && (!choicesChanged || stage==='lab')) return;
    if (stage==='extra' && page%5!==0 && !chapterEnd(id,chapter,state)) back();
    show(false,false);
  }
  // Interest in a book brings the page it opens on and, under a mouse or the
  // keyboard, a second drawing for its cover. Phones never load that one.
  function approach(e) {
    const book=e.target.closest?.('.cb-volume');
    if (!book) return;
    const [, name, number]=book.hash.split('/');
    fetchArt(cover(name,pageArt(Number(number))));
    if (!book.dataset.other || !matchMedia('(hover:hover)').matches) return;
    const other=new Image();
    other.className='cb-art cb-other';
    other.alt='';
    other.src=book.dataset.other;
    delete book.dataset.other;
    book.querySelector('.cb-art').after(other);
    other.decode().then(()=>book.classList.add('cb-alive'),()=>other.remove());
  }
  const events={click,pointerdown:start,pointermove:move,pointerup:up,pointercancel:up,pointerover:approach,focusin:approach};
  for(const [name,fn] of Object.entries(events)) wrap.addEventListener(name,fn);
  window.addEventListener('keydown',keypress);
  show(false,true,step);
  function dispose(){
    stopMotion();
    window.removeEventListener('keydown',keypress);
    root.classList.remove('cb-host');
    wrap.remove();
  }
  dispose.refreshProgress=sync;
  return dispose;
}
