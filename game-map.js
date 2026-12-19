import { recentMathMission } from './catalog.js';
import { directory, parentOf } from './game-directory.js';
import { flightGameCover } from './flight-library.js';
import { academyStars } from './academy-stars.js';
import { load } from './storage.js';
import { icon } from './icons.js';

export const lastKey = 'astromatika.station.v1';
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const button = (step,text) => `<button type="button" data-home-step="${step}" aria-label="${text}">${icon(step===1?'left':'right')}</button>`;
const art = game=>'./assets/'+flightGameCover(game.id,game.cover);
const scope = ()=>window.AstroAccounts?.scope() || 'guest';

// Reading and free play can be the last place visited without a learning record.
// This is tab navigation only. Cross-device bookmarks come from each game.
export function rememberReading(hash) {
  try {
    const [room,section]=hash.split('/');
    const key='academy.reader.'+scope();
    if (room==='comics'||room==='dialogue') sessionStorage.setItem(key,room==='comics'?'comics':section==='it'?'it':'en');
    else if (room==='knowledge' && ['feelings','middot'].includes(section)) sessionStorage.setItem(key,section);
    else if (room==='arcade') sessionStorage.setItem(key,parentOf(section)?.id==='arcade'?section:'sky');
    else sessionStorage.removeItem(key);
  } catch {}
}
function lastGame() {
  try {const reading=sessionStorage.getItem('academy.reader.'+scope()); if(reading) return reading;} catch {}
  const id=load(lastKey).track;
  return id==='math' && recentMathMission(load('astromatika.progress.v1'))==='daily'?'daily':id;
}
export function mapSelection(route) {
  const rows=directory(load);
  const recent=lastGame();
  const saved=history.state?.mapChoice;
  const selection=saved?.scope===scope() && saved.hash===location.hash ? saved : {};
  const id=selection.topic || route[0] || parentOf(recent)?.id;
  const topic=rows.find(row=>row.id===id) || rows.find(row=>row.id==='classroom');
  const game=topic.games.find(g=>g.id===(selection.game || route[1])) || defaultGame(topic,recent);
  return {topic, game, rows, recent};
}
const defaultGame=(topic,recent)=>topic.games.find(g=>g.id===recent)||topic.games.find(g=>g.resumeHref)||topic.games[0];

function stage(topic,game) {
  const saved=!!game.resumeHref, label=saved?(game.id==='comics'?'להמשך הקריאה':'להמשיך'):game.id==='comics'||['en','it'].includes(game.id)?'לבחירת סיפור':
    ['physics','astronomy'].includes(game.id)?'למפת המסע':game.id==='body'?'לבחירת סיור':'לשחק';
  const secondary = game.id==='comics'?'לכל הספרים':['en','it'].includes(game.id)?'לכל הסיפורים':
    ['physics','astronomy','market','rover','five','math'].includes(game.id)?'למפת המשחק':'למסך הפתיחה';
  const sideGame = {market:['#market/pizza','לפיצרייה'],body:['#body/oxygen','למשחק החמצן'],
    en:['#dialogue/en/express','לדואר הקומיקס'],it:['#dialogue/it/express','לדואר הקומיקס']}[game.id];
  const entry = game.id==='rover'?'#rover/levels':game.href;
  const track=game.track?' data-track="'+game.track+'"':'';
  const note=topic.id==='arcade'?'15 דקות ביום לכל משחקי האקשן יחד':game.note;
  const portrait=['physics','astronomy','body','times','five','math','mind','typing','morse','daily','quant','class-clock','expedition'].includes(game.id);
  return `<div class="gm-picture" aria-hidden="true">
    <img class="home-backdrop" src="${art(game)}" fetchpriority="high" alt="">
    ${portrait?'<img class="gm-character" src="'+AstroCrew.portrait(topic.host)+'" alt="">':''}</div>
    <div class="gm-copy">
      <span class="gm-label">${topic.title}${topic.games.length>1?' <i></i> <bdi dir="ltr">'+(topic.games.indexOf(game)+1)+' / '+topic.games.length+'</bdi>':''}</span>
      <h1 id="home-scene-title">${game.title}</h1>
      <p>${game.description}</p>
      ${note?'<div class="gm-progress">'+(saved?'עצרת כאן · ':'')+esc(note.replace(/<\/?bdi>/g,''))+'</div>':''}
      <div class="gm-actions"><a class="st-jump" href="${esc(game.resumeHref||game.href)}"${track} aria-label="${label} · ${game.title}">
        <i aria-hidden="true"></i> ${label}</a>
        ${saved && game.resumeHref!==entry && game.id!=='daily'?'<a class="gm-base" href="'+entry+'"'+track+'>'+secondary+'</a>':
          !saved && sideGame?'<a class="gm-base" href="'+sideGame[0]+'"'+track+'>'+sideGame[1]+'</a>':''}
      </div>
    </div>`;
}
function shelf(topic,game) {
  if (topic.games.length===1) return '';
  return topic.games.map(g=>`<button type="button" data-game="${g.id}" aria-controls="gm-hero" aria-pressed="${game===g}"
    aria-label="${g.title}${g.resumeHref?', מחכה להמשך':''}">
    <img src="${art(g)}" alt=""><span>${g.title}</span>${g.resumeHref?'<i title="מחכה להמשך" aria-hidden="true"></i>':''}</button>`).join('');
}
export function home({topic, game, rows}) {
  const {stars}=academyStars(load);
  const starLink=`<a class="gm-stars" href="#log/stars" aria-label="יומן הכוכבים שלי, ${stars} כוכבים"><i aria-hidden="true">✦</i><bdi>${stars.toLocaleString('he-IL')}</bdi></a>`;
  const choices=rows.map(t=>`<button type="button" class="st-card home-world" data-home-world="${t.id}" aria-controls="gm-content"
      ${t===topic?'aria-current="true"':'tabindex="-1"'}>
      <span class="gm-seal"><img class="st-cast-portrait" data-crew-area="${t.host}" src="${AstroCrew.portrait(t.host)}" alt=""></span>
      <span>${t.title}</span>${icon('left')}</button>`).join('');
  return `<div class="st-home-view" data-feature="${topic.id}" data-choice="${game.id}">
    <div class="gm-rail">
      <div class="gm-rail-head"><h2>תחומי המשחק</h2>${starLink}</div>
      <nav class="st-grid home-worlds" aria-label="תחומי המשחק" role="toolbar" style="--subject-count:${rows.length}">${choices}</nav>
    </div>
    <div class="gm-compact">${button(-1,'התחום הקודם')}<button type="button" data-show-topics aria-haspopup="dialog" aria-expanded="false">
      <span>${topic.title}</span> <small>כל התחומים</small><i aria-hidden="true">⌄</i></button>${button(1,'התחום הבא')}${starLink}</div>
    <section id="gm-content" class="gm-content" aria-label="${topic.title}">
      <div id="gm-hero" class="home-stage" aria-labelledby="home-scene-title">${stage(topic,game)}</div>
      <div class="gm-games" role="group" aria-label="בחירת משחק בתחום" ${topic.games.length===1?'hidden':''}>${shelf(topic,game)}</div>
    </section>
    <dialog class="gm-dialog" aria-labelledby="gm-subjects"><header><h2 id="gm-subjects">מה מעניין אותך?</h2>
      <button type="button" aria-label="סגירת התחומים" data-hide-topics>×</button></header></dialog>
    <span role="status" class="gm-status"></span></div>`;
}
export function mountHome(view, {rows,recent}) {
  const choices=new Map();
  const $=s=>view.querySelector(s);
  const buttons=[...view.querySelectorAll('[data-home-world]')];
  const rail=$('.gm-rail'),nav=$('.home-worlds'),hero=$('.home-stage'),games=$('.gm-games');
  const dialog=$('dialog'),toggle=$('[data-show-topics]');
  const controller=new AbortController(), opt={signal:controller.signal};
  let topic=rows.find(t=>t.id===view.dataset.feature),game=topic.games.find(g=>g.id===view.dataset.choice);
  choices.set(topic.id,game.id);
  let timer;
  const byIndex=(i)=>rows[(i+rows.length)%rows.length];
  function announce(auto) {
    if (auto) $('.gm-status').textContent=topic.title+' · '+game.title+' · '+game.description;
    const line=window.AstroVoiceLines?.[game.cue];
    if(line)window.AstroVoice?.setNarration({id:game.cue,speaker:line.speaker,text:line.text,auto});
  }
  function remember(){
    choices.set(topic.id,game.id);
    const mapChoice={hash:location.hash,scope:scope(),topic:topic.id,game:game.id};
    const saved=history.state?.mapChoice;
    if(saved && Object.keys(mapChoice).every(k=>mapChoice[k]===saved[k]))return;
    // WebKit rate-limits history writes. A held arrow key should still
    // change the selection and announce it if Back can't be updated.
    try {history.replaceState({...history.state,mapChoice},'');}
    catch (error) {if(error.name!=='SecurityError')throw error;}
  }
  function select(next,child,spoken=false,commit=true) {
    clearTimeout(timer);
    const item=next.games.find(g=>g.id===(child || choices.get(next.id))) || defaultGame(next,recent);
    if (topic!==next) {
      topic=next;
      for (const b of buttons) {
        const active=b.dataset.homeWorld===topic.id;
        if (active)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
        b.tabIndex=active?0:-1;
      }
      view.dataset.feature=topic.id;
      toggle.querySelector('span').textContent=topic.title;
      $('.gm-content').setAttribute('aria-label',topic.title);
      games.innerHTML=shelf(topic,item);
      games.hidden=topic.games.length===1;
    }
    const changed=game!==item;
    if (changed) {
      game=item;
      view.dataset.choice=game.id;
      hero.innerHTML=stage(topic,game);
      for (const b of games.children) b.setAttribute('aria-pressed',String(b.dataset.game===game.id));
    }
    if (commit) remember();
    // A preview updates the Listen button without starting narration. Keep
    // keyboard focus following a click from cancelling that click's audio.
    if (changed || spoken) announce(spoken);
  }
  const close=()=>{dialog.close();rail.append(nav);toggle.setAttribute('aria-expanded','false');};
  toggle.onclick=()=>{
    dialog.append(nav);dialog.showModal();toggle.setAttribute('aria-expanded','true');
    nav.querySelector('[aria-current]').focus({preventScroll:true});
  };
  dialog.oncancel=()=>close();
  $('[data-hide-topics]').onclick=close;
  dialog.onclick=e=>{if(e.target===dialog) close();};
  for (const control of view.querySelectorAll('[data-home-step]')) {
    control.onclick=()=>select(byIndex(rows.indexOf(topic)+Number(control.dataset.homeStep)),null,true);
  }
  // Touch and keyboard selection stay put. A pointer passing over several
  // portraits on the way to the launch button must not redirect a click.
  for(const strip of [nav,games]) {
    const choose=(b,speak,commit)=>strip===nav?select(rows[buttons.indexOf(b)],null,speak,commit):select(topic,b.dataset.game,speak,commit);
    strip.addEventListener('pointerover',e=>{
      const b=e.target.closest('button');
      if (!b || e.pointerType!=='mouse' || b.contains(e.relatedTarget) || dialog.open || hero.contains(document.activeElement))return;
      clearTimeout(timer);
      timer=setTimeout(()=>choose(b,false,false),180);
    },opt);
    strip.addEventListener('pointerout',e=>{if(!e.target.closest('button')?.contains(e.relatedTarget))clearTimeout(timer);},opt);
    strip.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      choose(b,true,true);
      if (dialog.open)close();
    },opt);
    strip.addEventListener('focusin',e=>{
      const b=e.target.closest('button');
      if(b?.matches(':focus-visible')&&!dialog.open)choose(b,false,false);
    },opt);
    strip.addEventListener('keydown',e=>{
      const columns=dialog.open?getComputedStyle(nav).gridTemplateColumns.split(' ').length:1;
      const step={ArrowLeft:1,ArrowRight:-1,ArrowDown:columns,ArrowUp:-columns}[e.key];
      if(!step && !['Home','End'].includes(e.key))return;
      const list=[...strip.children];
      const i=e.key==='Home'?0:e.key==='End'?list.length-1:(list.indexOf(e.target)+step+list.length)%list.length;
      e.preventDefault();
      if(!dialog.open)choose(list[i],true,true);
      list[i].focus({preventScroll:true});
    },opt);
  }
  hero.addEventListener('click',remember,opt);
  const observer=new ResizeObserver(()=>{if(dialog.open&&!toggle.offsetWidth)close();});
  observer.observe(view);
  return ()=>{clearTimeout(timer);controller.abort();observer.disconnect();if(dialog.open)close();};
}
