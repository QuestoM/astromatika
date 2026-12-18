import descriptions from './comic-alt.js';
import { diagram } from './comic-diagrams.js';
import anime from './assets/vendor/anime/anime-3.2.2.js';
import { comicState, chooseComic, bookmarkComic, comicPageCount } from './comic-progress.js';
import { mountLab } from './comic-lab.js';
import { stories, chapterEnd, nextRead, routeFor, experience, textRun } from './comic-shelf.js';

const voices = (speaker, id, text, afterId) => {
  const clip=window.AstroVoiceLines?.[id];
  window.AstroVoice.setNarration({ speaker:clip?.speaker || speaker, id, text:clip?.text || text, afterId, exactOnly:true });
};
const cover = (id, n) => './assets/comic/' + id + '-' + n + '.webp';
const art = (id, n, alt = '') => '<img class="cb-art" src="' + cover(id,n) + '" alt="' + alt + '">';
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
const previousArt=(id,n)=>art(id,n===1?'step-0':'scene-'+(n-1));
const toShelf = go('#comics','<span aria-hidden="true">→</span> לספרייה','cb-back');
const leaf = (id, n) => '#comics/' + id + '/' + n;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const invitation = 'בחרי ספר ודפדפי בקצב שלך. אפשר גם לבחור מה יקרה בסיפור.';
function library(state) {
  const cards = Object.entries(stories).map(([id, { book, tint, name }]) => {
    const { page, started } = nextRead(id, state);
    const ch = Math.ceil(page / 5);
    return '<a class="cb-volume" style="--dye:' + tint + ';--read:' + (started ? page/comicPageCount*100 : 0) + '%" href="' + leaf(id,page) + '">' +
      art(id,'scene-'+ch) + previousArt(id,ch) +
      '<span class="cb-ribbon">' + name + '</span><div class="cb-volume-text"><h2>' + book.title + '</h2>' +
      '<p>' + book.teaser + '</p><span class="cb-stub">' +
      (started ? 'להמשיך מעמוד ' + page : 'לפתוח את הספר') +
      '<b aria-hidden="true">←</b></span></div></a>';
  }).join('');
  return '<div class="cb-library"><header><div><h1>ספריית הקומיקס</h1><p>'+invitation+
    '</p></div><a class="cb-control cb-gold cb-talk" href="#dialogue"><span>קומיקס מדבר</span><small>אנגלית ואיטלקית ←</small></a>' +
    '</header><div class="cb-shelves">' + cards + '</div></div>';
}

function indexView(id, state, chapter, current) {
  const {book} = stories[id];
  const block = Math.floor((chapter-1)/5);
  const numbers = Array.from({length:5},(_,i) => block*5+i+1);
  const chapters = numbers.map(n=>
    '<button type="button" data-chapter="'+n+'" aria-label="פרק '+n+' · '+book.chapters[n-1]+
    '" aria-pressed="'+(n===chapter)+'"><b>'+n+'</b><span>'+book.chapters[n-1]+'</span></button>'
  ).join('');
  const pages = Array.from({length:5}, (_,i)=>{
    const p=(chapter-1)*5+i+1;
    const picked=state.choices[id+'-'+p]!==undefined;
    return '<a href="'+leaf(id,p)+'" data-page="'+p+'"'+(p===current?' aria-current="page"':'')+'>' +
      '<bdi>'+p+'</bdi><span>'+book.pages[p-1][0]+'</span>' +
      (picked?'<i aria-label="כבר בחרת בעמוד הזה">✓</i>':'')+'</a>';
  }).join('');
  return '<div class="cb-index"><nav aria-label="בחירת פרק"><div class="cb-chapters">'+chapters+'</div>'+
    button('range',block?'פרקים 1 עד 5':'פרקים 6 עד 10')+'</nav><section><h2>פרק '+chapter+' · '+book.chapters[chapter-1]+'</h2>'+
    '<div class="cb-pages">'+pages+'</div></section></div>';
}

export function mountComics(root, parts) {
  const {id, page} = routeFor(parts);
  // Write one bookmark on entry. Repainting a panel or receiving account updates
  // must never capture an old position over a newer one from a different device.
  let state = page ? bookmarkComic(id,page) : comicState();
  let stage = 'read', frame = 0, choice, chapter, chIndex, lab, drag, suppress = false, turn, entry;
  let revealed = false, picking = false, swipe;
  const wrap = document.createElement('section');
  wrap.className = 'cb';
  wrap.dir = 'rtl';
  wrap.setAttribute('aria-label','קומיקס');
  root.classList.add('cb-host');
  root.replaceChildren(wrap);
  const story = page && stories[id];
  const key = id+'-'+page;
  const where = 'comic-'+key;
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
  function stopMotion() {
    turn?.pause();
    entry?.pause();

    lab?.();
    lab = undefined;
  }
  function openLab() {
    const target = wrap.querySelector('.cb-lab-mount');
    const note = wrap.querySelector('.cb-lab-note');
    const report = () => voices(id,'comic-'+id+'-lab',target.firstElementChild.dataset.say);
    lab = mountLab(target,{speaker:id, page, chapter, frame, onTurn:moveFrame,
      onReplay() {note.textContent=''; report();},
      onSolved(message) {
        note.textContent = message;
        voices(id,'comic-'+id+'-found',message);
      },
    });
  }
  function show(focus=false, animate=true) {
    stopMotion();
    revealed=false;
    document.title = 'משחוק · ' + (story ? story.book.title+' · עמוד '+page : 'ספריית הקומיקס');
    if (!story) {
      wrap.innerHTML = library(state);
      voices('kepler','comic-library',invitation);
    } else {
      const {book,name,prop} = story;
      const [title,caption,line,a,left,b,right] = book.pages[page-1];
      // The first branch is a complete story on its own. A reader's explicit
      // choice replaces it, without recording invented decisions as progress.
      const path=choice ?? 0;
      const result=path ? right : left;
      const resultCue=where+(path?'-b':'-a');
      const completed=chapterEnd(id,chapter,state);
      const final=page===comicPageCount;
      // On the last page an epilogue is always available, including a first
      // reading where no decisions have been saved.
      const end=completed || (final && {variant:path,text:story.echo[chapter-1][path]});
      const [href,goal] = experience(id,chapter);
      const index=stage==='index', extra=stage==='extra';
      const viewing=stage==='read' || stage==='result';
      const pageLink=final ? button('extra','לסיום הסיפור ←','cb-gold cb-next') :
        go(leaf(id,page+1),'הבא ←','cb-gold cb-next');
      const draw = n => {
        const slot=(n-1)%5;
        const panel=diagram(id,n);
        const image=art(id,(slot===0?'scene-':slot===1?'':'p'+(slot+1)+'-')+Math.ceil(n/5), descriptions[id][n-1]);
        return { html:panel || image, exact:Boolean(panel || id==='kepler' && n===14) };
      };
      const opening = side => ({html:art(id,'step-'+side,openings[id][side])});
      const clue = page===1 ? opening(path) : draw(page-1);
      const layers = extra ? [{html:art(id,'end'+end.variant+'-'+chapter,end.text)},draw(chapter*5)] :
        page===1 && !picking ? [clue,draw(page)] : [draw(page),clue];
      const precise=layers.some(layer=>layer.exact);
      // An epilogue is a living contact sheet of the five real choices.
      // Tap any panel to revisit that moment and try the other branch.
      const strip = extra && completed ? '<nav class="cb-strip" aria-label="לחצי על רגע בפרק כדי לבחור אחרת">'+
        Array.from({length:5},(_,i)=>{
          const n=chapter*5-4+i;
          const scene=book.pages[n-1];
          const label='עמוד '+n+' · '+scene[0]+' · בחרת '+scene[3+state.choices[id+'-'+n]*2];
          return '<a href="'+leaf(id,n)+'" aria-label="'+label+'">'+
            art(id,['scene-','','p3-','p4-','p5-'][i]+chapter)+'<span>'+n+'</span></a>';
        }).join('')+'</nav>' : '';
      const expand = '<button type="button" class="cb-zoom" aria-label="להגדיל את האיור" aria-haspopup="dialog">'+
        '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">'+
        '<path d="M2 6V2H6 M12 2H16V6 M16 12V16H12 M6 16H2V12"/></svg></button>';
      const hero = '<figure class="cb-picture'+(precise?' cb-precise':'')+'">' + layers[0].html +
          '<div class="cb-reveal" aria-hidden="true">'+layers[1].html+'</div>' + expand +
          '<button class="cb-eye" type="button" aria-label="'+(page===1&&!extra?'לגלות פרט באיור':'להציץ ברגע הקודם בסיפור')+'" aria-pressed="false" data-peek>' +
          '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8M10 6v8"/></svg><span>הצצה</span></button>' +
          '<figcaption>' + (extra?(final?'סוף הסיפור':'סוף הפרק'):title) + '</figcaption>' +
          (viewing?'<button type="button" class="cb-relic" data-cb="lab" data-spin style="--item:url(./assets/comic/'+id+'-relic.webp)" '+
          'aria-label="'+prop+' · גררי לסיבוב או לחצי לניסוי">לנסות בעצמי</button>':strip)+'</figure>';
      const speech = (text) => '<div class="cb-panel"><img src="./assets/crew-'+id+'.webp" alt="'+name+'"><div class="cb-bubble">'+textRun(text)+'</div></div>';
      const head = '<header class="cb-mast">'+toShelf+'<h1>'+book.title+'</h1>' +
          (viewing? button('index','פרקים · עמוד '+page+' מתוך '+comicPageCount,'cb-page'):button('back','חזרה לעמוד '+page,'cb-gold'))+'</header>';
      let body, foot='', cue, say;
      if (index) {
        body=indexView(id,state,chIndex,page);
        foot='<span>✓ כאן כבר בחרת איך להמשיך</span>';
        cue='comic-index';say='בחרי פרק ואז עמוד. סימן וי מסמן עמוד שכבר בחרת בו.';
      } else if (stage==='lab') {
        body='<section class="cb-lab"><h2>'+prop+'</h2><div class="cb-lab-mount"></div><p class="cb-lab-note" role="status"></p></section>';
        foot=go(href,goal+' ←','cb-portal cb-gold') + '<span>דרך ״כלים״ תוכלי לחזור לעמוד הזה</span>';
      } else if (extra) {
        body='<div class="cb-spread">'+hero+'<section class="cb-story"><p class="cb-caption">' +
          (completed ? 'הסיום שיצרת לפרק '+chapter : book.title) + '</p>'+speech(end.text)+
          '<div class="cb-actions">'+(final ? go('#comics','לספר הבא ←','cb-gold cb-next') : pageLink)+'</div></section></div>';
        if (strip) foot='<span>בחרי תמונה כדי לחזור לרגע הזה ולנסות בחירה אחרת.</span>';
        say=end.text; cue='comic-'+id+'-echo-'+chapter+'-'+end.variant;
      } else {
        const ending=completed && !final ? button('extra','סוף הפרק ✦','cb-end') : '';
        const pick=button(picking?'cancel':'choose',picking?'חזרה לסיפור':'לשנות את הסיפור','cb-change');
        const response=picking ?
          '<div class="cb-actions">'+button('a',textRun(a),'cb-mint')+button('b',textRun(b),'cb-mint')+'</div>' :
          '<p class="cb-outcome"><b>'+textRun(path?b:a)+'</b> <span>'+textRun(result)+'</span></p>';
        body='<div class="cb-spread">'+hero+'<section class="cb-story"><p class="cb-caption">' +
          textRun(caption)+'</p>'+speech(line)+response+'</section></div>';
        foot=(page>1 ? go(leaf(id,page-1),'→ הקודם','cb-prev') : '<span class="cb-first"></span>') +
          '<span class="cb-ch-label">פרק '+chapter+' · '+book.chapters[chapter-1]+'</span>' +
          pick+ending+pageLink;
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
      if (viewing && !reduce.matches && animate && !focus) {
        const wheel={f:frame};
        turn=anime({targets:wheel, f:frame+12, duration:1600,delay:260, easing:'easeInOutQuad',update(){moveFrame(Math.round(wheel.f));}});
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
    if (!reduce.matches && animate) {
      entry=anime({targets:wrap.querySelectorAll('.cb-volume,.cb-picture,.cb-caption,.cb-panel,.cb-actions,.cb-outcome,.cb-strip a'),
        opacity:[0.25,1], translateY:[8,0], duration:270, delay:anime.stagger(38), easing:'easeOutQuad'});
    }
  }
  function back() { stage='read'; picking=false; }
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
      peek.querySelector('span').textContent=revealed?'חזרה':'הצצה';
      const drawing=wrap.querySelector('.cb-reveal');
      drawing.classList.toggle('cb-uncovered',revealed);
      drawing.setAttribute('aria-hidden', String(!revealed));
      wrap.querySelector('.cb-picture > .cb-art')?.setAttribute('aria-hidden',String(revealed));
      return;
    }
    if (e.target.closest('.cb-strip a, .cb-pages a')?.hash===location.hash) {
      e.preventDefault(); back(); show(true); return;
    }
    if(e.target.closest('.cb-portal')) {
      try {sessionStorage.setItem('mishchuk.bookmark',JSON.stringify({scope:window.AstroAccounts.scope(),href:leaf(id,page)}));} catch {}
      return;
    }
    if (e.detail && e.target.closest('[data-spin]') && suppress) { suppress=false; return; }
    const ctl=e.target.closest('button');
    if (!ctl || !story) return;
    const act = ctl.dataset.cb;
    if (ctl.dataset.chapter) {
      chIndex=Number(ctl.dataset.chapter);
    } else if (act==='range') chIndex=chIndex>5 ? 1:6;
    else if (act==='index') { stage='index'; chIndex=chapter; picking=false; }
    else if (act==='choose') { stage='read'; picking=true; }
    else if (act==='a'||act==='b') {
      state=chooseComic(id,page,act==='a'?0:1);
      choice=state.choices[key];
      picking=false;
      stage='result';
    } else if(act==='lab'||act==='extra') { stage=act; picking=false; }
    else if(act==='back'||act==='cancel') back();
    else return;
    show(true,!['choose','cancel','a','b'].includes(act));
    if (stage==='read' && picking && !e.detail) wrap.querySelector('[data-cb="a"]')?.focus({preventScroll:true});
    if (stage==='index' && !e.detail) wrap.querySelector('[data-chapter="'+chIndex+'"]')?.focus({preventScroll:true});
  }
  function start(e) {
    swipe=undefined;
    if (!e.isPrimary) return;
    if (e.target.matches('[data-spin]')) {
      turn?.pause(); suppress=false; drag={id:e.pointerId,x:e.clientX,frame};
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
    else if (stage==='extra' && !forward) {back();show(true);}
  }
  function keypress(e) {
    if (!story || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.isComposing) return;
    if ((e.target!==document.body && !root.contains(e.target)) || document.querySelector('dialog[open]')) return;
    if(e.key==='Escape' && revealed) {wrap.querySelector('[data-peek]').click();return;}
    if(e.key==='Escape' && (picking || !['read','result'].includes(stage))) { back(); show(true); return; }
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || !['read','result','extra'].includes(stage)) return;
    e.preventDefault();
    if (e.target.matches('[data-spin]')) {
      turn?.pause(); suppress=false; moveFrame(frame+(e.key==='ArrowRight'?1:-1));
    } else if (!e.repeat && !drag) navigate(e.key==='ArrowLeft');
  }
  function sync() {
    const latest=comicState();
    if(JSON.stringify(latest)===JSON.stringify(state)) return;
    const choicesChanged=JSON.stringify(latest.choices)!==JSON.stringify(state.choices);
    state=latest;
    choice=latest.choices[key];
    if (story && (!choicesChanged || stage==='lab')) return;
    if (stage==='extra' && page!==comicPageCount && !chapterEnd(id,chapter,state)) back();
    show(false,false);
  }
  const events={click,pointerdown:start,pointermove:move,pointerup:up,pointercancel:up};
  for(const [name,fn] of Object.entries(events)) wrap.addEventListener(name,fn);
  window.addEventListener('keydown',keypress);
  show();
  function dispose(){
    stopMotion();
    window.removeEventListener('keydown',keypress);
    root.classList.remove('cb-host');
    wrap.remove();
  }
  dispose.refreshProgress=sync;
  return dispose;
}
