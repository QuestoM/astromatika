import descriptions from './comic-alt.js';
import { diagram } from './comic-diagrams.js';
import anime from './assets/vendor/anime/anime-3.2.2.js';
import { comicState, chooseComic } from './comic-progress.js';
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

function library(state, available) {
  const cards = Object.entries(stories).map(([id, { book, tint, name }]) => {
    const { page, done } = nextRead(id, state);
    const ch = Math.ceil(page / 5);
    return '<a class="cb-volume" style="--dye:' + tint + '" href="' + leaf(id,page) + '">' +
      art(id,'scene-'+ch) + previousArt(id,ch) +
      '<span class="cb-ribbon">' + name + '</span><div class="cb-volume-text"><h2>' + book.title + '</h2>' +
      '<p>' + book.teaser + '</p><span class="cb-stub">' +
      (done === 50 ? 'לקריאה חוזרת' : done === available ? 'חזרה לעמוד ' + page : page === 1 ? 'לפתוח את הספר' : 'להמשיך לעמוד ' + page) +
      '<b aria-hidden="true">←</b></span></div></a>';
  }).join('');
  return '<div class="cb-library"><header><div><h1>קומיקס יומי</h1><p>' +
    (available < 50 ? 'בכל יום שתיכנסי ייפתח עמוד נוסף בכל ספר.' : 'כל העמודים פתוחים. אפשר לחזור ולבחור סוף אחר.') +
    '</p></div><a class="cb-control cb-gold cb-talk" href="#dialogue"><span>קומיקס מדבר</span><small>אנגלית ואיטלקית ←</small></a>' +
    '</header><div class="cb-shelves">' + cards + '</div></div>';
}

function indexView(id, state, chapter, current) {
  const {book} = stories[id];
  const block = Math.floor((chapter-1)/5);
  const numbers = Array.from({length:5},(_,i) => block*5+i+1);
  const chapters = numbers.map(n=>{
    const locked = (n-1)*5 >= state.days.length;
    return '<button type="button" data-chapter="'+n+'" aria-label="פרק '+n+' · '+book.chapters[n-1]+
      (locked?' · נעול':'')+'" aria-pressed="'+(n===chapter)+'"><b>'+n+'</b><span>'+book.chapters[n-1]+'</span></button>';
  }).join('');
  const pages = Array.from({length:5}, (_,i)=>{
    const p=(chapter-1)*5+i+1;
    const label = '<bdi>'+p+'</bdi>' + (p>state.days.length ? '<span>נעול</span>' :
      '<span>'+book.pages[p-1][0]+'</span><i>'+(state.choices[id+'-'+p] !== undefined?'✓':p===current?'◀':'')+'</i>');
    return p<=state.days.length ? '<a href="'+leaf(id,p)+'" data-page="'+p+'"'+(p===current?' aria-current="page"':'')+'>'+label+'</a>' :
      '<div aria-label="עמוד '+p+' נעול">'+label+'</div>';
  }).join('');
  return '<div class="cb-index"><nav aria-label="בחירת פרק"><div class="cb-chapters">'+chapters+'</div>'+
    button('range',block?'פרקים 1 עד 5':'פרקים 6 עד 10')+'</nav><section><h2>פרק '+chapter+' · '+book.chapters[chapter-1]+'</h2>'+
    '<div class="cb-pages">'+pages+'</div></section></div>';
}

export function mountComics(root, parts) {
  let state = comicState();
  let {id, page, locked} = routeFor(parts,state.days.length);
  let stage = 'read', frame = 0, choice, chapter, chIndex, lab, drag, suppress = false, turn, entry;
  let revealed = false;
  const wrap = document.createElement('section');
  wrap.className = 'cb';
  wrap.dir = 'rtl';
  wrap.setAttribute('aria-label','קומיקס');
  root.classList.add('cb-host');
  root.replaceChildren(wrap);
  const story = stories[id];
  const key = id+'-'+page;
  const where = 'comic-'+key;
  if (story) {
    chapter = chIndex = Math.ceil(page/5);
    choice = state.choices[key];
    stage = choice === undefined ? 'read' : 'result';
    wrap.style.setProperty('--dye',story.tint);
  }
  try { sessionStorage.removeItem('mishchuk.bookmark'); } catch {}

  function moveFrame(n) {
    frame = (n % 12 + 12) % 12;
    const reel = wrap.querySelector('[data-spin]');
    if (reel) reel.style.backgroundPositionX = (frame * 100/11)+'%';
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
    const count = Math.min(50,state.days.length);
    document.title = 'משחוק · ' + (story ? story.book.title+' · עמוד '+page : 'ספריית הקומיקס');
    if (!count || locked) {
      const note = !count ? 'מחכות לחשבון כדי לפתוח את העמודים שלך.' : 'בכל יום שבו תיכנסי ייפתח עוד עמוד בכל ספר. כל מה שכבר פתחת יישמר.';
      wrap.innerHTML = '<div class="cb-notyet"><h1>' + (!count ? 'הספרייה שלך' : 'העמוד הזה עוד סגור')+'</h1><p>'+note+'</p>'+
        (count && story ? go(leaf(id,nextRead(id,state).page),'לעמוד הפתוח שלי','cb-gold') : go('#home','למפת המשחקים')) + (count ? toShelf : '')+'</div>';
      voices('kepler','comic-wait', note);
      return;
    }
    if (!story) {
      wrap.innerHTML = library(state,count);
      voices('kepler','comic-library',wrap.querySelector('header').innerText);
    } else {
      const {book,name,prop} = story;
      const [title,caption,line,a,left,b,right] = book.pages[page-1];
      const result = choice === 1 ? right : left;
      const previous = state.choices[id+'-'+(page-1)];
      const end = chapterEnd(id, chapter, state);
      const [href,goal] = experience(id,chapter);
      const read = stage==='read', answered = stage==='result', index=stage==='index', extra=stage==='extra', before=stage==='before';
      const viewing = read || answered;

      const pageLink = page < count ? go(leaf(id,page+1),'לעמוד הבא ←','cb-gold') :
        page===50 ? go('#comics','לספר הבא','cb-gold') : '<span class="cb-nextday">עמוד '+(page+1)+' ייפתח ביום הביקור הבא</span>';
      const past = before && book.pages[page-2];
      const shown = before ? page-1 : page;
      const draw = n => {
        const slot=(n-1)%5;
        const panel=diagram(id,n);
        const image=art(id,(slot===0?'scene-':slot===1?'':'p'+(slot+1)+'-')+Math.ceil(n/5), descriptions[id][n-1]);
        return { html:panel || image, exact:Boolean(panel || id==='kepler' && n===14) };
      };
      const opening = side => ({html:art(id,'step-'+side,openings[id][side])});
      const moment = before ? previous : answered ? choice : undefined;
      const clue = shown===1 ? opening(moment ?? 0) : draw(shown-1);
      const layers = extra ? [{html:art(id,'end'+end.variant+'-'+chapter)},draw(chapter*5)] :
        shown===1 && moment!==undefined ? [clue,draw(shown)] : [draw(shown),clue];
      const precise=layers.some(layer=>layer.exact);
      // An epilogue is a living contact sheet of the five real choices.
      // Tap any panel to revisit that moment and try the other branch.
      const strip = extra ? '<nav class="cb-strip" aria-label="לחצי על רגע בפרק כדי לבחור אחרת">'+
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
          '<button class="cb-eye" type="button" aria-label="'+(shown===1&&read?'לגלות פרט באיור':'להציץ ברגע הקודם בסיפור')+'" aria-pressed="false" data-peek>' +
          '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8M10 6v8"/></svg><span>הצצה</span></button>' +
          '<figcaption>' + (before?'בפעם הקודמת':extra?'אחרי הקלעים':title) + '</figcaption>' +
          (viewing?'<div class="cb-relic"><button type="button" style="background-image:url(./assets/comic/'+id+'-relic.webp)" '+
          'data-spin aria-label="'+prop+' · גררי לסיבוב או לחצי לניסוי"></button>' +
          button('lab','לנסות בעצמי','cb-try')+'</div>':strip)+'</figure>';
      const speech = (text) => '<div class="cb-panel"><img src="./assets/crew-'+id+'.webp" alt="'+name+'"><div class="cb-bubble">'+textRun(text)+'</div></div>';
      const head = '<header class="cb-mast">'+toShelf+'<h1>'+book.title+'</h1>' +
          (viewing? button('index','<span>מפת הפרקים · </span>עמוד '+page+' מתוך 50','cb-page'):button('back','חזרה לעמוד '+page,'cb-gold'))+'</header>';
      let body, foot='', cue, say;
      if (index) {
        body=indexView(id,state,chIndex,page);
        foot='<span>'+(count===50?'כל הספר פתוח':'עוד עמוד נפתח בכל יום ביקור. עמודים שכבר פתחת נשארים שלך.')+'</span>';
        cue='comic-index';say='בחרי פרק ואז עמוד. סימן וי מסמן עמוד שכבר בחרת בו.';
      } else if (stage==='lab') {
        body='<section class="cb-lab"><h2>'+prop+'</h2><div class="cb-lab-mount"></div><p class="cb-lab-note" role="status"></p></section>';
        foot=go(href,goal+' ←','cb-portal cb-gold') + '<span>דרך ״כלים״ תוכלי לחזור לעמוד הזה</span>';
      } else if (before || extra) {
        const text = before ? past[4+2*previous] : end.text;
        body='<div class="cb-spread">'+hero+'<section class="cb-story"><p class="cb-caption">' +
          (before ? 'בחרת '+textRun(past[3+2*previous]) : 'זה הסיום שיצרו חמש הבחירות שלך בפרק '+chapter) +
          '</p>'+speech(text)+'<div class="cb-actions">'+button('back','חזרה לעמוד '+page,'cb-gold')+(extra?pageLink:'')+'</div></section></div>';
        if(extra) foot='<span>בחרי תמונה כדי לחזור לרגע הזה ולנסות בחירה אחרת.</span>';
        say=text; cue=before ? 'comic-'+id+'-'+(page-1)+(previous?'-b':'-a') : 'comic-'+id+'-echo-'+chapter+'-'+end.variant;
      } else {
        body='<div class="cb-spread">'+hero+'<section class="cb-story"><p class="cb-caption">' +
          (read?textRun(caption):'<b>בחרת</b> '+textRun(choice?b:a))+'</p>' + speech(read?line:result) +
          '<div class="cb-actions">'+(read?button('a',textRun(a),'cb-gold')+button('b',textRun(b),'cb-mint'):
          button('retry','לבחור אחרת')+(end?button('extra','הסיום של הפרק ✦','cb-gold'):pageLink))+'</div></section></div>';
        foot = (page>1?go(leaf(id,page-1),'→ הקודם'):'') + (previous!==undefined?button('before','מה קרה קודם?'):'') +
          '<span class="cb-ch-label">פרק '+chapter+' · '+book.chapters[chapter-1]+'</span>' +
          (answered || read && page < count ? go(href, goal+' ←','cb-portal'):'') +
          (page<count && (read || end) ? go(leaf(id,page+1),'הבא ←') : '');
        say=read ? caption+' '+line : result;
        cue=read ? where : where+(choice?'-b':'-a');
      }
      wrap.innerHTML = '<article class="cb-reader" data-stage="'+stage+'">'+head+body+'<footer>'+foot+'</footer></article>';
      if (stage==='lab') {
        openLab(); say=wrap.querySelector('.cb-lab-mount').firstElementChild.dataset.say; cue='comic-'+id+'-lab';
      }
      voices(id, cue, say, read ? where+'-pick' : undefined);
      moveFrame(frame);
      if (viewing && !reduce.matches && animate) {
        const wheel={f:frame};
        turn=anime({targets:wheel, f:frame+12, duration:1600,delay:260, easing:'easeInOutQuad',update(){moveFrame(Math.round(wheel.f));}});
      }
    }
    if (focus) {
      const heading=wrap.querySelector('.cb-caption,.cb-lab h2,.cb-index h2,h1');
      if(heading) {
        heading.id='cb-focus-label';
        wrap.setAttribute('aria-labelledby',heading.id);
      }
      wrap.tabIndex=-1;
      wrap.focus({preventScroll:true});
    }
    if (!reduce.matches && animate) {
      entry=anime({targets:wrap.querySelectorAll('.cb-volume,.cb-picture,.cb-caption,.cb-panel,.cb-actions,.cb-strip a'),
        opacity:[0.25,1], translateY:[8,0], duration:270, delay:anime.stagger(38), easing:'easeOutQuad'});
    }
  }
  function back() { stage = choice===undefined?'read':'result'; }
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
      peek.setAttribute('aria-label',revealed?'לחזור לאיור הראשון':(page===1&&stage==='read'?'לגלות פרט באיור':'להציץ ברגע הקודם בסיפור'));
      peek.querySelector('span').textContent=revealed?'חזרה':'הצצה';
      const drawing=wrap.querySelector('.cb-reveal');
      drawing.classList.toggle('cb-uncovered',revealed);
      drawing.setAttribute('aria-hidden', String(!revealed));
      wrap.querySelector('.cb-picture > .cb-art')?.setAttribute('aria-hidden',String(revealed));
      return;
    }
    if (e.target.closest('.cb-strip a')?.hash===location.hash) {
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
    else if (act==='index') { stage='index'; chIndex=chapter; }
    else if (act==='a'||act==='b') {
      state=chooseComic(id,page,act==='a'?0:1);
      choice=state.choices[key];
      back();
    } else if(act==='retry') stage='read';
    else if(act==='lab' || ctl.hasAttribute('data-spin')) stage='lab';
    else if(act==='before'||act==='extra') stage=act;
    else if(act==='back') back();
    else return;
    show(true);
    if (stage==='index') wrap.querySelector('[data-chapter="'+chIndex+'"]')?.focus({preventScroll:true});
  }
  function start(e) {
    if (!e.isPrimary || !e.target.matches('[data-spin]')) return;
    turn?.pause(); suppress=false; drag={id:e.pointerId,x:e.clientX,frame};
    e.target.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (e.pointerType==='mouse' && !drag && !reduce.matches && !revealed && e.target.matches('.cb-picture,.cb-picture > .cb-art')) {
      const picture=e.target.closest('.cb-picture'), r=picture.getBoundingClientRect();
      picture.style.setProperty('--lens-x',(e.clientX-r.left)+'px');
      picture.style.setProperty('--lens-y',(e.clientY-r.top)+'px');
    }
    if (!drag || e.pointerId!==drag.id) return;
    const delta = e.clientX-drag.x;
    if (Math.abs(delta)>5) {suppress=true; moveFrame(drag.frame+Math.round(delta/7));}
  }
  function up(){ drag=undefined; }
  function keypress(e) {
    if(e.target.closest('.cb-large')) return;
    if (e.key==='Escape' && revealed) {wrap.querySelector('[data-peek]').click();return;}
    if(e.key==='Escape' && !['read','result'].includes(stage)) { back(); show(true); return; }
    if(!e.target.matches('[data-spin]') || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault(); turn?.pause(); suppress=false; moveFrame(frame+(e.key==='ArrowRight'?1:-1));
  }
  function sync() {
    const latest=comicState();
    if(JSON.stringify(latest)===JSON.stringify(state)) return;
    const changed=latest.choices[key]!==state.choices[key];
    state=latest;
    locked=routeFor(parts,state.days.length).locked;
    if (changed || stage==='extra') {choice=state.choices[key];back();}
    if(stage!=='lab') show(false,false);
  }
  const events={click,keydown:keypress,pointerdown:start,pointermove:move,pointerup:up,pointercancel:up};
  for(const [name,fn] of Object.entries(events)) wrap.addEventListener(name,fn);
  window.addEventListener('academy-comic-day',sync);
  show();
  function dispose(){
    stopMotion();
    window.removeEventListener('academy-comic-day',sync);
    root.classList.remove('cb-host');
    wrap.remove();
  }
  dispose.refreshProgress=sync;
  return dispose;
}
