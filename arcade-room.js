import { arcadeVoiceLines } from './arcade-prompts.js';
import { createClock } from './arcade-time.js';
import { warmLater } from './warm-up.js';

const line = id => arcadeVoiceLines.find(cue => cue.id === 'arcade-' + id).text;
const lastSentence = text => text.slice(text.lastIndexOf('. ') + 2);
// Why a run ended and what to try next. A game that knows what went wrong gives
// its own advice. No recording can say it, so the recorded line stays neutral
// and the device voice can read the reason and the advice on request.
export function ending(id, {damageReason, lesson}) {
  const reason = damageReason + ' זה היה הלב האחרון.';
  return lesson ? {reason, advice:lesson, cue:'arcade-end', deviceText:reason + ' ' + lesson}
    : {reason, advice:lastSentence(line(id + '-end')), cue:'arcade-' + id + '-end'};
}
// Keep physics, visual effects and input local. Only elapsed play time and
// the personal record go to the shared account clock.
export const games = {
  sky: {
    title:'מרוץ העננים', load:()=>import('./arcade-sky.js'),
    goal:line('sky'),
    pace:'מהירות',
    modes:{easy:'מחסומים בודדים ומרווחים',normal:'שש טבעות ברצף מחזקות את הטורבו',hard:'זינוק מהיר ומעברים צרים'},
    labels:['שמאלה','ימינה','בלימה','טורבו'], meter:'טורבו',
    touch:'אפשר גם לגעת במסך, בצד שאליו רוצים לטוס.',
    // Messages start below the panel that shows the next ring.
    clear:(w,h)=>Math.min(w/9,h*.18,58)*1.05+14,
  },
  cat: {
    title:'חתולה על הגגות', load:()=>import('./arcade-cat.js'),
    goal:line('cat'),
    pace:'קצב ריצה',
    modes:{easy:'קפיצה אוטומטית בשלושת הפערים הראשונים',normal:'קפיצה אוטומטית רק בפער הראשון',hard:'כל הקפיצות בידיים שלך מהגג הראשון'},
    labels:['לאט','מהר','נחיתה','קפיצה'],
    touch:'אפשר גם להקיש על המסך כדי לקפוץ.',
  },
  reef: {
    title:'סודות השונית', load:()=>import('./arcade-reef.js'),
    goal:line('reef'),
    pace:'קצב המדוזות',
    modes:{easy:'מדוזות איטיות ומגן ל־8 שניות',normal:'מגן ל־6 שניות ומדוזות שמאיצות',hard:'מדוזות מזנקות ומגן ל־4 שניות'},
    labels:['שמאלה','ימינה','למטה','למעלה'], meter:'פנינים',
    touch:'אפשר גם לגעת במסך, והצב ישחה אל האצבע.',
  },
};
const dirs = ['left','right','down','up'];
const modes = {easy:'רגוע',normal:'מהיר',hard:'מאתגר'};
const preferences = new Map();
// A record from which the calm pace is no longer the natural place to start.
const seasoned = 300;
// Pixels per point that this device draws in time, found during a countdown
// and kept for the rest of the visit.
const sharpness = [2, 1.5, 1.15, .85];
const tuning = {step:0, from:0, before:0, settled:false};
const keys = {ArrowLeft:'left', ArrowRight:'right', ArrowDown:'down', ArrowUp:'up',
  KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Space:'up'};
const glyph = d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const arrow = glyph('M12 20V4m-7 7 7-7 7 7');
const bulb = glyph('M9 18h6m-5 3h4M12 3a6 6 0 0 1 3.6 10.8c-.7.5-.9 1.2-.9 2.2H9.3c0-1-.2-1.7-.9-2.2A6 6 0 0 1 12 3Z');
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 22 2 12C-3 5 6-2 12 5 18-2 27 5 22 12Z"/></svg>';
function clockText(ms) {
  const seconds = Math.ceil(Math.max(0,ms)/1000);
  return [Math.floor(seconds/60), seconds%60].map(t=>String(t).padStart(2,'0')).join(':');
}
function allowance(ms, known) {
  if(!known)return '15 דקות ביום לכל משחקי האקשן';
  const minutes=Math.floor(ms/60000);
  if(minutes>2)return (minutes===15?'יש':'נשארו')+` לך היום ${minutes} דקות לכל משחקי האקשן`;
  return ['נשארה לך היום פחות מדקה','נשארה לך היום דקה אחת','נשארו לך היום שתי דקות'][minutes]+' למשחקי האקשן';
}
function sounds() {
  let audio;
  const notes = {coin:[660,990,.14], crash:[195,42,.26], boost:[330,990,.28],
    jump:[260,620,.16], level:[495,1320,.32], bounce:[430,240,.14], beat:[520,500,.09]};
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
  busy:['המשחק פתוח במקום אחר','עצרי אותו בחלון או במכשיר האחר. אם כבר סגרת אותו, נמשיך כאן בעוד רגע.'],
  offline:['מחכות לחיבור','משחקי האקשן צריכים חיבור לאינטרנט, כדי לדעת כמה זמן נשאר לך היום.'],
  day:['התחיל יום חדש','יש לך רבע שעה חדשה למשחקי האקשן.'],
  limit:['סיימת להיום',line('limit')],
};
// These two pass on their own. Look again after so many seconds.
const recheck = {busy:[4,4,5,5,8,10], offline:[3,5,8,12,20,30]};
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
      <div class="ar-time" title="הזמן שנשאר היום לכל משחקי האקשן"><span>נשאר היום</span>${glyph('M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 7v5l3 2')}<bdi dir="ltr">––:––</bdi></div>
      <button type="button" class="ar-pause" aria-label="הפסקה" aria-keyshortcuts="Escape P" disabled>${glyph('M8 5v14M16 5v14')}</button>
    </div>
    <div class="ar-field">
      <canvas class="ar-canvas" aria-label="${cfg.title}. ${cfg.goal}" role="img"></canvas>
      <div class="ar-impact" role="status" aria-atomic="true"></div>
      <div class="ar-count" aria-hidden="true"></div>
      <div class="ar-curtain">
        <div class="ar-sheet">
          <div class="ar-caption"><img src="${AstroCrew.portrait('skills')}" alt=""><span>משחקי אקשן</span><b class="ar-best"></b></div>
          <div class="ar-words" role="status" aria-atomic="true">
            <h1></h1>
            <div class="ar-total" hidden><b dir="ltr"></b> <span></span></div>
            <p></p>
            <div class="ar-touch">${cfg.touch}</div>
            <div class="ar-tip" hidden>${bulb}<span></span></div>
          </div>
          <div class="ar-wait" hidden><i aria-hidden="true"></i>בודקות שוב מעצמנו כל כמה שניות</div>
          <div class="ar-modes" role="group" aria-label="בחירת רמת קושי">
            <div>${choices}</div>
            <span id="ar-mode-hint" aria-live="polite"></span>
          </div>
          <div class="ar-acts"><button type="button" class="ar-start"></button><button type="button" class="ar-demo">הדגמה</button><a></a></div>
          <div class="ar-cap"></div>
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
  let difficulty=preferences.get(preferenceKey)||'easy';
  const newRun=()=>createGame({sound:fx.play,reduced,difficulty});
  root.innerHTML=frame(id,cfg);
  const $=s=>root.querySelector(s);
  const room=$('.ar-room'), canvas=$('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  const curtain=$('.ar-curtain'), start=$('.ar-start'), pause=$('.ar-pause'), away=$('.ar-acts a');
  const title=$('.ar-sheet h1'), desc=$('.ar-sheet p'), best=$('.ar-best'), timer=$('.ar-time bdi');
  const total=$('.ar-total'), tip=$('.ar-tip'), count=$('.ar-count');
  const lives=$('.ar-lives'), score=$('.ar-score bdi'), level=$('.ar-level'), streak=$('.ar-streak');
  const note=$('.ar-note'), meter=$('meter'), pads=[...room.querySelectorAll('[data-pad]')];
  const choices=[...room.querySelectorAll('[data-mode]')], pace=$('.ar-pace bdi'), impact=$('.ar-impact');
  const ctrl=new AbortController();
  const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:ctrl.signal});
  // Arrows that are down, fingers on the stage, and presses the game has not
  // read yet. The last two keep a quick tap from getting lost between frames.
  const held=new Map(), fingers=new Map(), taps=new Set(), input={};
  let state='ready', run=newRun(), width,height, token=0, raf, previous, bank=0;
  const demo=$('.ar-demo');
  let preview, previewFrame, slow=0, frames=0, span=0;
  // "begun" means that the current run has moved at least once.
  let inspected=false, begun=false, warned=false, openingBest=0, lastLives, impactTimer, checkTimer, checks=0;
  const active=()=>state==='running'||state==='waiting';
  const text=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
  const stopped=()=>ctrl.signal.aborted;
  function clearImpact(){
    clearTimeout(impactTimer);
    text(impact,'');
    room.classList.remove('ar-hit','ar-cheer');
  }
  function toast(words,kind,time){
    clearImpact();
    text(impact,words);
    room.classList.add(kind);
    impactTimer=setTimeout(clearImpact,time);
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
      lastLives=current.lives;
      [...lives.children].forEach((icon,i)=>icon.classList.toggle('spent',i>=lastLives));
      lives.setAttribute('aria-label','לבבות שנותרו '+lastLives);
    }
    text(timer,inspected?clockText(clock.remaining):'––:––');
    timer.parentElement.classList.toggle('short',clock.remaining<=60000);
    // The message on the stage already says it while it is up.
    text(note,current.note && current.note===current.damageReason ? '' : current.note || cfg.meter || 'אספי פנסים ברצף');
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
  function setMode(value){
    difficulty=value;
    for(const button of choices)button.setAttribute('aria-pressed',String(difficulty===button.dataset.mode));
    text($('#ar-mode-hint'),cfg.modes[difficulty]);
    if(state==='ready'){
      run=newRun();
      draw();
    }
  }
  for(const button of choices)on(button,'click',()=>{
    if(preview||!['ready','end'].includes(state)||difficulty===button.dataset.mode)return;
    preferences.set(preferenceKey,button.dataset.mode);
    setMode(button.dataset.mode);
  });
  function resize(){
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width||!height)return;
    const dpi=Math.min(window.devicePixelRatio||1,sharpness[tuning.step],Math.sqrt(1_900_000/(width*height)));
    canvas.width=Math.round(width*dpi);
    canvas.height=Math.round(height*dpi);
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    room.style.setProperty('--clear',Math.round(cfg.clear?.(width,height)||0)+'px');
    draw();
  }
  // A phone that cannot fill the screen in time gets a softer picture instead
  // of a jerky one. When fewer pixels do not help, for example in a power
  // saving mode that halves the frame rate, the sharp picture comes back.
  function tune(mean){
    if(tuning.settled||!Number.isFinite(mean))return;
    if(tuning.before && mean>tuning.before*.9){
      tuning.step=tuning.from;
      tuning.settled=true;
      return resize();
    }
    const softer=sharpness.findIndex(ratio=>ratio<canvas.width/width*.95);
    tuning.before=0;
    if(mean<=24||softer<0)return;
    Object.assign(tuning,{from:tuning.step,step:softer,before:mean});
    resize();
  }
  function overlay(next,speak=true) {
    if(next!=='ready')finishPreview();
    clearImpact();
    clearTimeout(checkTimer);
    const live=next==='running'||next==='waiting', ended=next==='end', paused=next==='paused', locked=next==='limit';
    const message=interruptions[next], retry=recheck[next];
    state=room.dataset.state=next;
    // Before and after a run the prompt sits beside the stage, so the whole
    // scene stays visible. During one it only covers a canvas that keeps its
    // size, because the reef measures its distances by it.
    room.dataset.layout=next==='ready'||ended?'dock':'over';
    curtain.hidden=live;
    pause.disabled=!live;
    text(count,'');
    if(live){
      voice.stop();
      voice.setNarration({id:'arcade-live',speaker:'roni',silent:true,auto:false});
      return;
    }
    if(!retry)checks=0;
    $('.ar-modes').hidden=next!=='ready' && !ended;
    $('.ar-touch').hidden=next!=='ready';
    demo.hidden=next!=='ready';
    text(title,message?.[0] || (ended ? (run.score>openingBest?'שיא אישי חדש!':'הסיבוב הסתיים') : paused?'המשחק בהפסקה':cfg.title));
    const last=ended&&ending(id,run), advice=last?last.advice:'';
    text(desc,next==='offline'&&begun?'הסיבוב שלך שמור כאן. כשהחיבור יחזור, נמשיך מאותו מקום.'
      : message?.[1] || (last?last.reason : paused?line('paused').slice(line('paused').indexOf('. ')+2) : cfg.goal));
    total.hidden=!run.score || !(ended || (locked&&begun));
    text(total.querySelector('b'),String(run.score));
    text(total.querySelector('span'),'נקודות בשלב '+run.level);
    tip.hidden=!advice;
    text(tip.querySelector('span'),advice);
    $('.ar-wait').hidden=!retry;
    start.hidden=locked;
    start.disabled=false;
    text(start,retry?'לבדוק עכשיו':ended?'עוד סיבוב':begun?'המשך':'לשחק');
    away.hidden=next==='ready';
    // The club needs no arcade clock. The daily limit closes all three games,
    // so its way out leads to the whole map.
    away.href=retry?'#mind':locked?'#home':'#home/arcade/'+id;
    text(away,retry?'בינתיים, למועדון החידות':locked?'למפת המשחקים':'למפה');
    const cap=$('.ar-cap');
    cap.hidden=!!message;
    text(cap,allowance(clock.remaining,inspected));
    hud();
    const cue=last?last.cue:'arcade-'+(message||paused?next:id);
    voice.setNarration({id:cue,guideId:cue,speaker:'roni',text:message&&!locked?message.join('. '):window.AstroVoiceLines?.[cue]?.text,
      deviceText:last?.deviceText, auto:speak && (!message || locked), exactOnly:true});
    lookAgainLater();
  }
  function light(down){
    for(const pad of pads)pad.classList.toggle('pressed',down.has(pad.dataset.pad));
  }
  function resetInput(){
    held.clear();fingers.clear();taps.clear();
    light(taps);
  }
  function hold(source,dir){
    if(held.get(source)===dir)return;
    if(dir) {held.set(source,dir);taps.add(dir);} else held.delete(source);
    light(new Set(held.values()));
  }
  // What the game reads in its next step. An arrow beats a finger that pulls
  // the other way, and the newest finger beats the ones before it.
  function steer(){
    const down=new Set(held.values()), spot=[...fingers.values()].pop();
    const aim=spot?run.follow(spot.x,spot.y):{};
    input.heading=down.size?undefined:aim.heading;
    dirs.forEach((dir,i)=>{
      if(aim[dir] && !down.has(dirs[i^1]))down.add(dir);
      // A second thumb on an arrow that is already down is a new press.
      if(input[dir] && taps.has(dir))input[dir]=false;
      else input[dir]=taps.delete(dir)||down.has(dir);
    });
    if(spot)light(down);
  }
  function stop(next='paused',speak=true) {
    if(!active())return;
    ++token;
    cancelAnimationFrame(raf);
    resetInput();
    clock.pause(run.score);
    if(run.over)next='end';
    else if(next==='paused'&&!begun)next='ready';
    overlay(next,speak);
  }
  function loop(now){
    if(state!=='running')return;
    const elapsed=Math.max(0,now-previous);
    previous=now;
    span+=Math.min(elapsed,100);
    if(++frames===90){
      tune(span/frames);
      frames=span=0;
    }
    // A frozen background tab cannot turn into a burst of simulated moves.
    if(document.hidden || elapsed>1500)return stop('paused',false);
    if(!clock.tick(elapsed,run.score))return stop(clock.reason||'offline');
    // After a lost heart the scene slows down, long enough to read what
    // happened and to look for the way on.
    bank+=Math.min(elapsed,100)*(slow>0?.4:1);
    slow-=elapsed;
    const hearts=run.lives, stage=run.level;
    while(bank>=1000/60 && !run.over) {
      steer();
      run.update(1/60,input);
      bank-=1000/60;
    }
    draw();
    if(run.over)return finish();
    if(run.lives<hearts){
      slow=900;
      toast(run.damageReason+(run.lives===1?' נשאר לב אחד.':' נשארו שני לבבות.'),'ar-hit',2300);
    } else if(!room.classList.contains('ar-hit')){
      if(clock.remaining<=60000 && !warned){
        warned=true;
        toast('נשארה דקה אחרונה להיום','ar-cheer',2600);
      } else if(run.level>stage)toast('שלב '+run.level,'ar-cheer',1300);
    }
    raf=requestAnimationFrame(loop);
  }
  // Hold the last frame for a moment before the sheet explains it.
  function finish(){
    const turn=++token;
    resetInput();
    clock.pause(run.score);
    pause.disabled=true;
    toast(run.damageReason,'ar-hit',5000);
    setTimeout(()=>{if(turn===token&&!stopped())overlay('end');},800);
  }
  // Three beats to find the hero and put a thumb on the arrows. The answer
  // about today's time arrives meanwhile, and none of it is spent yet.
  async function countIn(turn){
    for(const beat of ['3','2','1']){
      text(count,beat);
      count.dataset.beat=beat;
      fx.play('beat');
      const from=performance.now();
      let drawn=0, now=from;
      while(now-from<430){
        now=await new Promise(requestAnimationFrame);
        if(turn!==token||stopped())return;
        draw();
        drawn++;
      }
      tune((now-from)/drawn);
    }
    delete count.dataset.beat;
    text(count,'מתחברות…');
  }
  async function begin(){
    if(active()||state==='limit'||stopped()||document.hidden)return;
    const turn=++token;
    if(run.over){
      run=newRun();
      begun=false;
    }
    fx.enable();
    overlay('waiting');
    const allowed=clock.start().then(ok=>{
      if(!ok&&turn===token&&!stopped())stop(clock.reason||'offline');
      return ok;
    });
    await countIn(turn);
    if(!await allowed||turn!==token||stopped())return;
    if(!begun)openingBest=clock.best;
    begun=inspected=true;
    warned=clock.remaining<=60000;
    bank=slow=frames=span=0;
    taps.clear();
    overlay('running');
    root.focus({preventScroll:true});
    previous=performance.now();
    raf=requestAnimationFrame(loop);
  }
  function lookAgainLater(){
    clearTimeout(checkTimer);
    const plan=recheck[state];
    if(plan)checkTimer=setTimeout(inspect,plan[Math.min(checks++,plan.length-1)]*1000);
  }
  async function inspect(){
    if(active()||stopped()||document.hidden)return;
    const turn=token;
    const ok=await clock.inspect();
    if(turn!==token||stopped()||active())return;
    inspected=ok;
    const status=clock.reason;
    if(status && status!==state)overlay(status);
    else if(!status && interruptions[state])overlay(begun?(run.over?'end':'paused'):'ready',false);
    else {
      hud();
      text($('.ar-cap'),allowance(clock.remaining,inspected));
      lookAgainLater();
    }
    // Someone who already flew far does not have to start from the calm pace.
    if(state==='ready' && !preview && !begun && !preferences.has(preferenceKey) && clock.best>=seasoned && difficulty==='easy')setMode('normal');
  }
  async function press(){
    if(!recheck[state])return begin();
    start.disabled=true;
    text(start,'בודקות…');
    await inspect();
    if(stopped()||!recheck[state])return;
    start.disabled=false;
    text(start,'לבדוק עכשיו');
  }
  on(start,'click',press);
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
  // A finger on the stage steers too. Each game decides what it means.
  const touch=e=>{
    const r=canvas.getBoundingClientRect(), spot={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
    fingers.set(e.pointerId,spot);
    return spot;
  };
  on(canvas,'pointerdown',e=>{
    if(e.button!==0||!active())return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const spot=touch(e), aim=run.follow(spot.x,spot.y);
    for(const dir of dirs)if(aim[dir])taps.add(dir);
  });
  on(canvas,'pointermove',e=>{if(fingers.has(e.pointerId))touch(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,e=>{
    if(fingers.delete(e.pointerId) && !fingers.size)light(new Set(held.values()));
  });
  on(canvas,'contextmenu',e=>e.preventDefault());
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
    if(code==='Enter'&&!active()&&!e.repeat){e.preventDefault();press();return;}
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
  // Turning the phone moves the arrows and reshapes the stage.
  const upright=matchMedia('(orientation: portrait)');
  on(upright,'change',suspend);
  on(window,'offline',()=>stop('offline',false));
  for(const event of ['focus','pageshow','online'])on(window,event,inspect);
  on(document,'visibilitychange',()=>document.hidden?suspend():inspect());
  on(document,'focusin',e=>{if(e.target.closest('dialog,academy-header .ac-menu'))suspend();});
  on(document,'click',e=>{if(e.target.closest('academy-header .ac-trigger,academy-header .ac-account'))suspend();});
  on(window,'academy-audio-mute',e=>{if(e.detail.muted)fx.close();else if(active())fx.enable();});
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  setMode(difficulty);
  overlay('ready');
  resize();
  inspect();
  // Have a game that needs no clock at hand in case the connection drops.
  warmLater('#mind');
  // A completed day can become available while the stop screen is still open.
  const midnight=setInterval(()=>{if(state==='limit')inspect();},60000);
  return ()=>{
    ++token;ctrl.abort();cancelAnimationFrame(previewFrame);clearInterval(midnight);clearImpact();clearTimeout(checkTimer);
    observer.disconnect();cancelAnimationFrame(raf);fx.close();
    if(active())clock.pause(run.score);
  };
}
