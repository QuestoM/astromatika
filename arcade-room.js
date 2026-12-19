import { arcadeVoiceLines } from './arcade-prompts.js';
import { createClock } from './arcade-time.js';

// Keep physics, visual effects and input local. Only elapsed play time and
// the personal record go to the shared account clock.
export const games = {
  sky: {
    title:'מרוץ העננים', load:()=>import('./arcade-sky.js'),
    goal:arcadeVoiceLines.find(line => line.id === 'arcade-sky').text,
    pace:'מהירות',
    modes:{easy:'מחסומים בודדים ומרווחים',normal:'שש טבעות ברצף מחזקות את הטורבו',hard:'זינוק מהיר ומעברים צרים'},
    labels:['שמאלה','ימינה','בלימה','טורבו'], meter:'טורבו',
  },
  cat: {
    title:'חתולה על הגגות', load:()=>import('./arcade-cat.js'),
    goal:arcadeVoiceLines.find(line => line.id === 'arcade-cat').text,
    pace:'קצב ריצה',
    modes:{easy:'קפיצה אוטומטית בשלושת הפערים הראשונים',normal:'קפיצה אוטומטית רק בפער הראשון',hard:'כל הקפיצות בידיים שלך מהגג הראשון'},
    labels:['לאט','מהר','נחיתה','קפיצה'],
  },
  reef: {
    title:'סודות השונית', load:()=>import('./arcade-reef.js'),
    goal:arcadeVoiceLines.find(line => line.id === 'arcade-reef').text,
    pace:'קצב המדוזות',
    modes:{easy:'מדוזות איטיות ומגן ל־8 שניות',normal:'מגן ל־6 שניות ומדוזות שמאיצות',hard:'מדוזות מזנקות ומגן ל־4 שניות'},
    labels:['שמאלה','ימינה','למטה','למעלה'], meter:'פנינים',
  },
};
const dirs = ['left','right','down','up'];
const modes = {easy:'רגוע',normal:'מהיר',hard:'מאתגר'};
const preferences = new Map();
const keys = {ArrowLeft:'left', ArrowRight:'right', ArrowDown:'down', ArrowUp:'up',
  KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Space:'up'};
const glyph = d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const arrow = glyph('M12 20V4m-7 7 7-7 7 7');
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 22 2 12C-3 5 6-2 12 5 18-2 27 5 22 12Z"/></svg>';
function clockText(ms) {
  const seconds = Math.ceil(Math.max(0,ms)/1000);
  return [Math.floor(seconds/60), seconds%60].map(t=>String(t).padStart(2,'0')).join(':');
}
function sounds() {
  let audio;
  const notes = {coin:[660,990,.14], crash:[195,42,.26], boost:[330,990,.28],
    jump:[260,620,.16], level:[495,1320,.32], bounce:[430,240,.14]};
  function enable() {
    if (window.AstroVoice.muted || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state==='suspended') audio.resume().catch(()=>{});
    } catch { /* The games are also playable without a sound device. */ }
  }
  function play(name) {
    if (window.AstroVoice.muted || audio?.state!=='running' || !notes[name]) return;
    const [a,b,length]=notes[name], t=audio.currentTime;
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.type=name==='crash'?'triangle':'sine';
    osc.frequency.setValueAtTime(a,t);
    osc.frequency.exponentialRampToValueAtTime(b,t+length*.64);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.105,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t+length);
  }
  function close() {audio?.close().catch(()=>{});audio=null;}
  return {enable,play,close};
}

const interruptions = {
  busy:['המשחק פתוח במקום אחר','עצרי את המשחק בחלון או במכשיר האחר. אם כבר סגרת אותו, נסי שוב בעוד כמה שניות.'],
  offline:['צריך חיבור למשחקי האקשן','כשיש חיבור אפשר לבדוק כמה זמן נשאר ולהמשיך.'],
  day:['התחיל יום חדש','יש לך רבע שעה חדשה למשחקי האקשן.'],
  limit:['סיימת להיום','שיחקת היום רבע שעה במשחקי האקשן. מחר תוכלי לשחק שוב. שאר המשחקים במפה פתוחים כרגיל.'],
};
function frame(id, cfg) {
  const choices=Object.entries(modes).map(([key,label],i)=>`
    <button type="button" data-mode="${key}" aria-label="${label}" aria-description="${cfg.modes[key]}">
      <span aria-hidden="true">${'<i></i>'.repeat(i+1)}</span>${label}
    </button>`).join('');
  const pads=dirs.map((dir,i)=>`<button type="button" data-pad="${dir}" aria-label="${cfg.labels[i]}" aria-keyshortcuts="Arrow${dir[0].toUpperCase()+dir.slice(1)}">
    ${arrow}<span>${cfg.labels[i]}</span></button>`);
  return `<section class="ar-room" data-game="${id}" aria-label="${cfg.title}" data-state="ready">
    <div class="ar-bar">
      <a class="ar-back" href="#home/arcade/${id}" aria-label="חזרה למשחקי אקשן">${glyph('M4 12h16m-7-7 7 7-7 7')}<span>${cfg.title}</span></a>
      <div class="ar-score"><span>ניקוד</span><bdi>0</bdi></div>
      <div class="ar-lives" role="img">${heart.repeat(3)}</div>
      <div class="ar-pace"><span>${cfg.pace}</span> <bdi dir="ltr"></bdi></div>
      <div class="ar-extra"><span class="ar-level"></span> <b class="ar-streak"></b></div>
      <div class="ar-time" title="הזמן שנותר היום לכל משחקי האקשן">${glyph('M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 7v5l3 2')}<bdi dir="ltr">––:––</bdi></div>
      <button type="button" class="ar-pause" aria-label="הפסקה" aria-keyshortcuts="Escape P" disabled>${glyph('M8 5v14M16 5v14')}</button>
    </div>
    <div class="ar-field">
      <canvas class="ar-canvas" aria-label="${cfg.title}. ${cfg.goal}" role="img"></canvas>
      <div class="ar-impact" role="status" aria-atomic="true"></div>
      <div class="ar-curtain">
        <div class="ar-sheet">
          <div class="ar-caption"><img src="${AstroCrew.portrait('skills')}" alt=""><span>משחקי אקשן</span><b class="ar-best"></b></div>
          <div role="status" aria-atomic="true"><h1></h1><p></p></div>
          <div class="ar-modes" role="group" aria-label="בחירת רמת קושי">
            <div>${choices}</div>
            <span id="ar-mode-hint" aria-live="polite"></span>
          </div>
          <div class="ar-acts"><button type="button" class="ar-start"></button><button type="button" class="ar-demo">הדגמה</button><a href="#home/arcade/${id}">למפה</a></div>
          <div class="ar-cap">3 לבבות בסיבוב · 15 דקות ביום למשחקי אקשן</div>
        </div>
      </div>
    </div>
    <div class="ar-pad ar-lr" dir="ltr">${pads[0]}${pads[1]}</div>
    <div class="ar-feedback"><span class="ar-note"></span>${cfg.meter?`<meter min="0" max="1" value="0" aria-label="${cfg.meter}"></meter>`:''}</div>
    <div class="ar-pad ar-ud" dir="ltr">${pads[2]}${pads[3]}</div>
  </section>`;
}

export function mountArcade(root,id,createGame) {
  const cfg=games[id], clock=createClock(id), fx=sounds(), voice=window.AstroVoice;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const preferenceKey=window.AstroAccounts.scope()+':'+id;
  let difficulty=preferences.get(preferenceKey)||'normal';
  const newRun=()=>createGame({sound:fx.play,reduced,difficulty});
  root.innerHTML=frame(id,cfg);
  const $=s=>root.querySelector(s);
  const room=$('.ar-room'), canvas=$('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  const curtain=$('.ar-curtain'), start=$('.ar-start'), pause=$('.ar-pause');
  const title=$('.ar-sheet h1'), desc=$('.ar-sheet p'), best=$('.ar-best'), timer=$('.ar-time bdi');
  const lives=$('.ar-lives'), score=$('.ar-score bdi'), level=$('.ar-level'), streak=$('.ar-streak');
  const note=$('.ar-note'), meter=$('meter'), pads=[...room.querySelectorAll('[data-pad]')];
  const choices=[...room.querySelectorAll('[data-mode]')], pace=$('.ar-pace bdi'), impact=$('.ar-impact');
  const ctrl=new AbortController();
  const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:ctrl.signal});
  const held=new Map(), taps=new Set(), input={};
  let state='ready', run=newRun(), width,height, token=0, raf, previous, bank=0;
  const demo=$('.ar-demo');
  let preview, previewFrame;
  let inspected=false, wasPlaying=false, openingBest=0, lastLives, impactTimer;
  const active=()=>state==='running'||state==='waiting';
  const text=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
  const stopped=()=>ctrl.signal.aborted;
  function clearImpact(){
    clearTimeout(impactTimer);
    text(impact,'');
    room.classList.remove('ar-hit');
  }
  function hud(){
    const current=preview||run;
    text(score,String(current.score));
    text(level,'שלב '+current.level);
    text(streak,current.streak>1?'רצף '+current.streak:'');
    if(pace.textContent!==current.speedLabel){
      text(pace,current.speedLabel);
      pace.setAttribute('aria-label',cfg.pace+' פי '+current.speedLabel.slice(1));
    }
    if(lastLives!==current.lives){
      if(state==='running' && lastLives>current.lives && !current.over){
        clearImpact();
        text(impact,current.damageReason+(current.lives===1?' נשאר לב אחד.':' נשארו שני לבבות.'));
        room.classList.add('ar-hit');
        impactTimer=setTimeout(clearImpact,1750);
      }
      lastLives=current.lives;
      [...lives.children].forEach((icon,i)=>icon.classList.toggle('spent',i>=lastLives));
      lives.setAttribute('aria-label','לבבות שנותרו '+lastLives);
    }
    text(timer,inspected?clockText(clock.remaining):'––:––');
    timer.parentElement.classList.toggle('short',clock.remaining<=60000);
    text(note,current.note || cfg.meter || 'אספי פנסים ברצף');
    if(meter && meter.value!==current.meter)meter.value=current.meter;
    text(best,clock.best?'שיא אישי '+clock.best:'');
  }
  function draw(){
    if(!width || !height)return;
    ctx.save();
    (preview || run).draw(ctx,width,height);
    ctx.restore();
    hud();
  }
  // A short, silent rehearsal with the real game engine. Its controls light up
  // on screen, but it never owns a clock lease or writes to the player's run.
  function finishPreview(){
    if (!preview) return;
    cancelAnimationFrame(previewFrame);
    preview=undefined;
    room.classList.remove('ar-showing');
    text(demo,'הדגמה');
    for(const pad of pads)pad.classList.remove('example');
    resize();
  }
  function demonstrate(){
    if (preview) return finishPreview();
    if (state!=='ready' || document.hidden) return;
    voice.stop();
    preview=createGame({reduced,difficulty});
    room.classList.add('ar-showing');
    text(demo,'סיום הדגמה');
    resize();
    let frame=0, last=performance.now(), elapsed=0;
    const length=252;
    const tick=now=>{
      if(!preview || stopped())return;
      if(document.hidden || frame>=length)return finishPreview();
      elapsed+=Math.min(100,now-last);
      last=now;
      while (elapsed>=1000/60) {
        frame++;
        const move=preview.demoInput();
        for(const pad of pads)pad.classList.toggle('example',!!move[pad.dataset.pad]);
        preview.update(1/60,move);
        elapsed-=1000/60;
      }
      draw();
      previewFrame=requestAnimationFrame(tick);
    };
    previewFrame=requestAnimationFrame(tick);
  }
  on(demo,'click',demonstrate);
  function showMode(){
    for(const button of choices)button.setAttribute('aria-pressed',String(difficulty===button.dataset.mode));
    text($('#ar-mode-hint'),cfg.modes[difficulty]);
  }
  for(const button of choices)on(button,'click',()=>{
    if(preview||!['ready','end'].includes(state)||difficulty===button.dataset.mode)return;
    difficulty=button.dataset.mode;
    preferences.set(preferenceKey,difficulty);
    showMode();
    if(state==='ready'){
      run=newRun();
      draw();
    }
  });
  showMode();
  function resize(){
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width||!height)return;
    const dpi=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1_900_000/(width*height)));
    canvas.width=Math.round(width*dpi);
    canvas.height=Math.round(height*dpi);
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    draw();
  }
  function overlay(next,speak=true) {
    if(next!=='ready')finishPreview();
    clearImpact();
    $('.ar-modes').hidden=next!=='ready' && next!=='end';
    demo.hidden=next!=='ready';
    state=room.dataset.state=next;
    curtain.hidden=next==='running';
    pause.disabled=next!=='running';
    if(next==='running') {
      voice.setNarration({id:'arcade-live',speaker:'roni',silent:true,auto:false});
      return;
    }
    const ended=next==='end', paused=next==='paused', locked=next==='limit';
    const message=interruptions[next];
    text(title,message?.[0] || (ended ? (run.score>openingBest?'שיא אישי חדש!':'הסיבוב הסתיים') : paused?'המשחק בהפסקה':cfg.title));
    text(desc,message?.[1] || (ended ? `${run.damageReason} זה היה הלב האחרון. צברת ${run.score} נקודות בשלב ${run.level}.` : cfg.goal));
    start.hidden=locked;
    start.disabled=next==='waiting';
    text(start,next==='waiting'?'מתחברות…':paused||next==='day'?'המשך':ended?'עוד סיבוב':message?'ניסיון נוסף':'לשחק');
    $('.ar-acts a').hidden=next==='ready'||next==='waiting';
    $('.ar-cap').hidden=locked || !!message;
    hud();
    const cue='arcade-'+(ended?id+'-end':message||paused?next:id);
    if(next==='waiting')voice.stop();
    else voice.setNarration({id:cue,guideId:cue,speaker:'roni',text:message&&!locked?message.join('. '):window.AstroVoiceLines?.[cue]?.text,
      auto:speak && (!message || locked), exactOnly:true});
  }
  function resetInput(){
    held.clear();taps.clear();
    for(const pad of pads)pad.classList.remove('pressed');
  }
  function hold(source,dir){
    if(held.get(source)===dir)return;
    if(dir) {held.set(source,dir);taps.add(dir);} else held.delete(source);
    const down=new Set(held.values());
    for(const pad of pads)pad.classList.toggle('pressed',down.has(pad.dataset.pad));
  }
  function stop(next='paused',speak=true) {
    if(!active())return;
    ++token;
    cancelAnimationFrame(raf);
    resetInput();
    clock.pause(run.score);
    overlay(next,speak);
  }
  function loop(now){
    if(state!=='running')return;
    const elapsed=Math.max(0,now-previous);
    previous=now;
    // A frozen background tab cannot turn into a burst of simulated moves.
    if(document.hidden || elapsed>1500)return stop('paused',false);
    if(!clock.tick(elapsed,run.score))return stop(clock.reason||'offline');
    bank+=Math.min(elapsed,100);
    while(bank>=1000/60 && !run.over) {
      for(const dir of dirs)input[dir]=taps.has(dir);
      for(const dir of held.values())input[dir]=true;
      taps.clear();
      run.update(1/60,input);
      bank-=1000/60;
    }
    draw();
    if(run.over)return stop('end');
    raf=requestAnimationFrame(loop);
  }
  async function begin(){
    if(active()||state==='limit'||stopped()||document.hidden)return;
    const turn=++token;
    const fresh=!wasPlaying||run.over;
    fx.enable();
    overlay('waiting');
    if(!await clock.start()){
      if(turn===token&&!stopped())stop(clock.reason||'offline');
      return;
    }
    if(turn!==token||stopped())return;
    if(fresh){
      openingBest=clock.best;
      if(run.over)run=newRun();
      bank=0;
      draw();
    }
    wasPlaying=inspected=true;
    overlay('running');
    root.focus({preventScroll:true});
    previous=performance.now();
    raf=requestAnimationFrame(loop);
  }
  async function inspect(){
    if(active()||stopped()||document.hidden)return;
    const turn=token;
    const ok=await clock.inspect();
    if(turn!==token||stopped()||active())return;
    inspected=ok;
    const status=clock.reason;
    if(status && status!==state)overlay(status);
    else if(!status && interruptions[state])overlay(wasPlaying?(run.over?'end':'paused'):'ready',false);
    else hud();
  }
  on(start,'click',begin);
  on(pause,'click',()=>stop());
  for(const pad of pads) {
    const key=e=>'touch'+e.pointerId;
    on(pad,'pointerdown',e=>{
      if(e.button!==0||!['ready','waiting','running','paused'].includes(state))return;
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      hold(key(e),pad.dataset.pad);
      if(!active())begin();
    });
    on(pad,'pointermove',e=>{
      if(!held.has(key(e)))return;
      const dir=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pad]')?.dataset.pad;
      if(dir)hold(key(e),dir);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])on(pad,event,e=>hold(key(e),null));
    on(pad,'contextmenu',e=>e.preventDefault());
    on(pad,'click',e=>{
      if(e.detail || !['ready','running','paused'].includes(state))return;
      taps.add(pad.dataset.pad);
      if(!active())begin();
    });
  }
  on(window,'keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||e.target.closest?.('input,textarea,dialog,.ac-menu,.ac-trigger,[contenteditable]'))return;
    const code=e.code||e.key;
    if(code==='Escape'&&preview){e.preventDefault();finishPreview();return;}
    if((code==='Escape'||code==='KeyP') && (active()||state==='paused')){
      e.preventDefault();
      if(!e.repeat)active()?stop():begin();
      return;
    }
    if((code==='Space'||code==='Enter')&&e.target.closest?.('button,a'))return;
    if(code==='Enter'&&!active()&&!e.repeat){e.preventDefault();begin();return;}
    const dir=keys[code];
    if(!dir||!['ready','waiting','running','paused'].includes(state))return;
    e.preventDefault();
    if(e.repeat)return;
    hold(code,dir);
    if(!active())begin();
  });
  on(window,'keyup',e=>hold(e.code||e.key,null));
  const suspend=()=>{finishPreview();stop('paused',false);};
  for(const event of ['blur','pagehide','academy-account-checkpoint'])on(window,event,suspend);
  on(window,'offline',()=>stop('offline',false));
  for(const event of ['focus','pageshow','online'])on(window,event,inspect);
  on(document,'visibilitychange',()=>document.hidden?suspend():inspect());
  on(document,'focusin',e=>{if(e.target.closest('dialog,academy-header .ac-menu'))suspend();});
  on(document,'click',e=>{if(e.target.closest('academy-header .ac-trigger,academy-header .ac-account'))suspend();});
  on(window,'academy-audio-mute',e=>{if(e.detail.muted)fx.close();else if(active())fx.enable();});
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  overlay('ready');
  inspect();
  // A completed day can become available while the stop screen is still open.
  const midnight=setInterval(()=>{if(state==='limit')inspect();},60000);
  return ()=>{
    ++token;ctrl.abort();cancelAnimationFrame(previewFrame);clearInterval(midnight);clearImpact();
    observer.disconnect();cancelAnimationFrame(raf);fx.close();
    if(active())clock.pause(run.score);
  };
}
