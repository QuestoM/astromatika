import { fiveGames } from './five-curriculum.js';
import { cleanSettings, initialSettings, makeFiveProblem, problemSignature, readFive, sampleBag, seedsForFlight } from './five-model.js';
import { drawFive, pointOnFiveMap } from './five-art.js';
import { fiveAlgebra, orderedFiveChoices } from './five-algebra.js';
import { fiveVoices } from './five-voices.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math=s=>'<bdi dir="ltr">'+esc(s)+'</bdi>';
const button=(action,label,cls='')=>'<button type="button" data-five-act="'+action+'" class="'+cls+'">'+esc(label)+'</button>';
const entropy=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const phases=new Set(['intro','model','equation','operation','value','proof','summary']);
const voiceById=new Map(fiveVoices.map(line=>[line.id,line]));
const stages=['foundation','bridge','challenge'];

function initialRun(gameId,level,mode,input) {
  const free=mode==='free';
  const valid=input?.schema===1 && input.gameId===gameId && input.mode===mode && input.level===level &&
    Array.isArray(input.seeds) && input.seeds.length===(free?1:3) &&
    input.seeds.every(s=>Number.isInteger(s)&&s>=0&&s<=0xffffffff);
  const raw=valid?input:{};
  const seeds=valid?raw.seeds.slice():free?[entropy()]:seedsForFlight(gameId,level);
  const index=!free&&Number.isInteger(raw.index)?Math.max(0,Math.min(2,raw.index)):0;
  const variant=free&&gameId==='linear'&&raw.variant==='race'?'race':'default';
  const p=makeFiveProblem(gameId,level,seeds[index],free,variant);
  const views={};
  if(free&&gameId==='linear'){
    for(const key of ['default','race']){
      if(raw.views?.[key]&&typeof raw.views[key]==='object')views[key]=cleanSettings(makeFiveProblem(gameId,level,seeds[index],true,key),raw.views[key]);
    }
  }
  const phase=free?'model':valid&&phases.has(raw.phase)?raw.phase:mode==='practice'?'intro':'model';
  const attempts=seeds.map((_,i)=>{
    const a=raw.attempts?.[i]||{};
    return {mistakes:Math.min(1000,Math.max(0,Number(a.mistakes)||0)),hint:a.hint===true,complete:a.complete===true};
  });
  const samples=raw.samples;
  return {schema:1,gameId,level,mode,seeds,index,phase,attempts,variant,views,settings:cleanSettings(p,raw.settings),
    answer:typeof raw.answer==='string'?raw.answer.slice(0,6):'',
    samples:samples&&Number.isSafeInteger(samples.draws)&&Number.isSafeInteger(samples.wins)&&
      samples.draws>=0&&samples.wins>=0&&samples.wins<=samples.draws?{draws:samples.draws,wins:samples.wins}:{draws:0,wins:0}};
}
function feedbackFor(p,read) {
  const r=read.result;
  switch(p.id){
    case 'linear': return p.level===2?'בדקי את המחיר בשתי הקבלות. תעריף שמתאים רק לאחת עדיין דורש כיוון.':p.level===1?'השווי את מיקום הרצות באותו רגע. נסי להזיז את הזמן עד שהמרחקים שווים.':'המחיר המוצג עדיין שונה מן המחיר המבוקש. בדקי את מספר הקילומטרים.';
    case 'balance': return p.level===2?'המשוואה שווה גם עכשיו. כדי לפשט, השאירי סוג אחר של חפץ בכל כף.':'הכף הכבדה נוטה למטה. שני צדי הדגם צריכים להראות אותה מסה.';
    case 'graph': return 'הכתובת עדיין שונה. בדקי את הציר האופקי ואחריו את האנכי.';
    case 'scale': return r.similar?'הצורה נשמרת. בדקי גם את הגודל שהתבקשת לבנות.':'הממדים השתנו ביחס שונה. השווי את רוחב הדגם לרוחב התכנית, ואת הגובה לגובה.';
    case 'chance': return p.level===1&&r.total!==p.g.total?'בדקי קודם את המספר הכולל של האסימונים בשק החדש.':'ספרי כמה תוצאות מוצלחות יש מתוך כל האפשרויות. ההגרלות עצמן אינן משנות את הסיכוי.';
    case 'growth': return p.level===1?'בדקי את האריחים שנוספו בשוליים, ולא את כל האריחים.':'הכמות בדגם עוד לא מתאימה. השווי שני שלבים סמוכים ונסי שוב.';
  }
}

export function mountFiveGame(root,api,{gameId,level=0,mode='practice',draft,onSave,onFinish,onExit}) {
  const game=fiveGames.find(item=>item.id===gameId);
  if(!game||!['free','practice','placement'].includes(mode)||![0,1,2].includes(level)) throw new RangeError('Unknown math course route');
  const free=mode==='free',run=initialRun(gameId,level,mode,draft);
  let p,algebra,help=null,demoSolution=false,message='',disposed=false,saveTimer=0,completionSent=false,dragId=null;
  let raceTimer=0,earned=0;
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const aborted=new AbortController(),opt={signal:aborted.signal};
  const qs=sel=>root.querySelector(sel);
  const current=()=>run.attempts[run.index];
  const lesson=makeFiveProblem(gameId,level,run.seeds[0]);
  let demoSeed=(run.seeds[0]^0xa67632e5)>>>0;
  let example=makeFiveProblem(gameId,level,demoSeed);
  while(problemSignature(example)===problemSignature(lesson)) example=makeFiveProblem(gameId,level,++demoSeed);
  const worked=()=>example;
  function setProblem(){
    p=makeFiveProblem(gameId,level,run.seeds[run.index],free,run.variant);
    algebra=fiveAlgebra(p);
  }
  function persist() {
    clearTimeout(saveTimer);saveTimer=0;
    if(!disposed)onSave?.(structuredClone(run));
  }
  function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(persist,110);}
  function completed() {
    return {correct:run.attempts.filter(a=>a.complete&&a.mistakes===0&&!a.hint).length,total:3,
      solved:run.attempts.filter(a=>a.complete).length};
  }
  function report(){
    if(!free&&!completionSent&&run.attempts.every(a=>a.complete)){
      completionSent=true;
      Promise.resolve(onFinish?.(completed())).then(progress=>{
        if(disposed||!progress?.awarded)return;
        earned=progress.awarded;
        const note=qs('[data-five-earned]');
        if(note)note.textContent='נוספו '+earned+' כוכבים לאוסף שלך.';
      }).catch(()=>{ completionSent=false; });
    }
  }
  function narration() {
    const phase=run.phase;
    let id;
    if(help==='glossary')id='five-symbols-guide';
    else if(help==='tip')id='five-'+gameId+'-'+stages[level];
    else if(help==='guide'||phase==='intro'||free)id='five-'+gameId+'-intro';
    else if(['equation','operation','value'].includes(phase))id='five-symbols';
    else if(phase==='proof'||phase==='summary')id='five-'+gameId+'-discovery';
    else id='five-'+gameId+'-'+stages[level];
    if(gameId==='linear'&&free&&help==='guide'&&!p.g.race)id='five-linear-bridge';
    if(p.g.race&&(phase==='intro'||phase==='model'||help==='tip'||help==='guide'))id='five-linear-race';
    const line=voiceById.get(id);
    if(line)api.setNarration?.({id,speaker:line.character,text:line.text,guideId:'five-'+gameId+'-intro',auto:false});
  }
  function header() {
    return '<header class="fl-head">'+button('exit','→ חזרה','fl-back')+
      '<div class="fl-heading"><span>'+esc(free?'התנסות חופשית':mode==='placement'?'אתגר קפיצה':'שלב '+(level+1)+' · '+game.levels[level].title)+'</span><h1>'+esc(game.title)+'</h1></div>'+
      (!free&&run.phase!=='intro'&&run.phase!=='summary'?'<b class="fl-count" aria-label="משימה '+(run.index+1)+' מתוך 3">'+(run.index+1)+' / 3</b>':'')+
      '<academy-voice class="fl-voice"></academy-voice></header>';
  }
  function knob(c) {
    const n=run.settings[c.key];
    return '<label class="fl-knob"><span>'+esc(c.label)+' <output data-five-output="'+c.key+'">'+n+'</output></span>'+
      '<input data-five-knob="'+c.key+'" dir="ltr" type="range" min="'+c.min+'" max="'+c.max+'" step="1" value="'+n+'"></label>';
  }
  function display(sim) {
    return '<figure class="fl-monitor"><div class="fl-glass"><canvas data-five-canvas role="img" aria-label="'+esc(sim.reading)+'"></canvas></div>'+
      '<figcaption data-five-reading>'+esc(sim.reading)+'</figcaption></figure>';
  }
  function sampleText(){
    if(!run.samples.draws)return '';
    return 'התקבלו '+run.samples.wins+' הצלחות ב־'+run.samples.draws+' הגרלות.';
  }
  function modelBody(){
    return '<p class="fl-prompt" data-five-focus tabindex="-1">'+esc(p.prompt)+'</p>'+
      '<div class="fl-work">'+display(readFive(p,run.settings))+
      '<section class="fl-controls" aria-label="כלי הניסוי">'+
      (free&&gameId==='linear'?'<div class="fl-variants" role="group" aria-label="בחירת דגם במעבדה">'+
        [['default','מחירונים'],['race','מרדף']].map(([key,title])=>'<button type="button" data-five-variant="'+key+'" aria-pressed="'+(run.variant===key)+'">'+title+'</button>').join('')+'</div>':'')+
      p.controls.map(knob).join('')+
      (p.g.race?'<div class="fl-sample">'+button('race',reduceMotion.matches?'התקדמי שנייה':'הריצי את המרדף')+'</div>':'')+
      (gameId==='chance'?'<div class="fl-sample">'+button('sample','הגרילי 10 פעמים')+'<output data-five-sample>'+esc(sampleText())+'</output></div>':'')+'</section></div>'+
      '<footer class="fl-foot">'+button('guide','איך משחקות?')+(free?button('reset','איפוס הדגם'):button('tip','רמז')+button('check','בדקי את הדגם','fl-primary'))+'</footer>';
  }
  function algebraBody(){
    const phase=run.phase;
    const idx=['equation','operation','value'].indexOf(phase);
    const instruction=idx===0?'איזו משוואה מתארת את הדגם?':idx===1?algebra.goal:'פתרי את המשוואה. מה הערך של x?';
    const expressions=idx===0?algebra.equations:algebra.actions;
    const ordered=idx<2?orderedFiveChoices(expressions,(p.seed+(idx?13:0))>>>0):[];
    return '<section class="fl-paper"><div class="fl-note"><span>מהדגם לסימנים · '+(idx+1)+' / 3</span>'+
      '<h2 data-five-focus tabindex="-1">'+esc(instruction)+'</h2><p>'+esc(algebra.variable)+'</p></div>'+
      (idx!==0?'<div class="fl-expression">'+math(idx===1?algebra.equations[0]:algebra.reduced)+'</div>':'')+
      (idx<2?'<div class="fl-options">'+ordered.map((choice,i)=>'<button type="button" data-five-option="'+i+'">'+
        (idx===0?math(choice.text):esc(choice.text))+'</button>').join('')+'</div>':
        '<form class="fl-answer" data-five-form><label><bdi dir="ltr">x =</bdi> <input type="text" autocomplete="off" dir="ltr" inputmode="numeric" data-five-answer aria-label="ערך הנעלם x" maxlength="6" value="'+esc(run.answer)+'"></label>'+(gameId==='graph'?button('sign','±'):'')+'<button type="submit" data-five-act="answer" class="fl-primary">בדקי בהצבה</button></form>')+
      '</section><footer class="fl-foot">'+button('model-peek','בחזרה לאיור')+button('glossary','מילון הסימנים')+button('tip','רמז')+'</footer>';
  }
  function proofBody(){
    return '<section class="fl-paper fl-proof"><div class="fl-note"><span>בדיקה בהצבה</span><h2 data-five-focus tabindex="-1">הדגם והמשוואה מתאימים!</h2></div>'+
      '<div class="fl-expression">'+math(algebra.verify)+'</div><p>'+esc(readFive(p,p.solution).explanation)+'</p>'+
      '<p class="fl-token">'+(current().hint||current().mistakes?'פתרת את המשימה אחרי תרגול.':'פתרת את המשימה בכוחות עצמך.')+'</p></section>'+
      '<footer class="fl-foot">'+button('next',run.index===2?'לסיכום':'למשימה הבאה','fl-primary')+'</footer>';
  }
  function introBody(){
    const ex=worked(),snapshot=demoSolution?ex.solution:initialSettings(ex);
    return '<p class="fl-prompt" data-five-focus tabindex="-1">'+(demoSolution?'בדוגמה הזאת: '+esc(readFive(ex,ex.solution).explanation):'דוגמה לפני שמתחילות · '+esc(ex.prompt))+'</p>'+
      '<div class="fl-demo">'+display(readFive(ex,snapshot))+'</div>'+
      '<footer class="fl-foot">'+button('demo',demoSolution?'להחזיר לנקודת ההתחלה':'הראי לי דוגמה')+button('begin','למשימה שלי','fl-primary')+'</footer>';
  }
  function summaryBody(){
    const r=completed();
    const transfer=mode==='practice'?'<a class="fl-primary" href="#five/'+gameId+'/transfer/'+(level+1)+'">אתגר מהחיים ←</a>':'';
    return '<section class="fl-paper fl-proof"><div class="fl-note"><span>שלושה דגמים ושלוש משוואות</span><h2 data-five-focus tabindex="-1">פיצחת את כל 3 המשימות</h2></div>'+
      '<p>ב־'+r.correct+' מתוך 3 המשימות הגעת לפתרון בניסיון הראשון ובכוחות עצמך.</p><p>'+
      (r.correct>=2?'השלמת את היעד לשלב הזה.':'אפשר להתאמן שוב בדוגמאות חדשות עד ששתי משימות ייפתרו בכוחות עצמך.')+'</p><p data-five-earned role="status">'+(earned?'נוספו '+earned+' כוכבים לאוסף שלך.':'')+'</p></section>'+
      '<footer class="fl-foot">'+button('exit','למפת השלבים')+transfer+'<middot-invitation data-mid-slot="thinking" data-mid-context="'+(run.attempts.some(item=>item.hint) ? 'after-help' : 'after-round')+'" data-mid-return="#five/'+gameId+'"></middot-invitation></footer>';
  }
  function helpBody(){
    const observing=help==='peek', glossary=help==='glossary', hint=help==='tip', guided=help==='guided', retry=help==='feedback';
    const title=glossary?'מה אומרים הסימנים?':observing?'הדגם שלך':guided?'נפתור את הצעד יחד':retry?'ננסה צעד אחר':hint?'רמז למשימה':'איך חוקרות את הדגם?';
    const stageHint=run.phase==='equation'?algebra.variable+' חפשי משוואה שבה לכל מספר יש תפקיד שמתאים לדגם.':
      run.phase==='operation'?algebra.goal+' חשבי איזו פעולה הפוכה לפעולה שמופיעה במשוואה.':
      run.phase==='value'?'בדקי איזה מספר מקיים את השוויון אחרי הפעולה. אפשר לחזור לאיור ולנסות להציב מספר.':p.hint;
    const guidedText=run.phase==='model'?readFive(p,p.solution).explanation:
      run.phase==='equation'?'בדגם הזה המשוואה המתאימה היא':run.phase==='operation'?algebra.actions[0]:'אלה ההצבה והבדיקה עבור x = '+algebra.target;
    const guidedEquation=!guided||run.phase==='model'?'':run.phase==='equation'?algebra.equations[0]:run.phase==='operation'?algebra.reduced:algebra.verify;
    const note=glossary?'האות x מייצגת את המספר שמחפשות. כשמספר כתוב צמוד לאות הוא מכפיל אותה. סימן השוויון אומר שלשני הצדדים יש אותו ערך.':observing?p.prompt:guided?guidedText:retry?message:hint?stageHint:free?voiceById.get('five-'+gameId+'-intro').text:
      'הזיזי את המחוונים ובדקי את התוצאה באיור. אחרי שהדגם מתאים, נבנה משוואה ונבדוק אותה בהצבה. המחוונים פועלים גם בחצים של המקלדת.';
    const showHint=retry&&!current().hint&&!free;
    return '<section class="fl-help"><div class="fl-note"><span>'+esc(game.title)+'</span><h2 data-five-focus tabindex="-1">'+title+'</h2><p>'+esc(note)+'</p></div>'+
      (glossary?'<div class="fl-expression">'+math('2x = 2 × x')+'<br>'+math('x² = x × x')+'</div>':'')+(observing?display(readFive(p,run.settings)):'')+(guidedEquation?'<div class="fl-expression">'+math(guidedEquation)+'</div>':'')+'</section><footer class="fl-foot">'+
      (showHint?button('tip','קבלי רמז'):hint?button('guided','הראי את הצעד'):'')+button('close-help','לחזור למשימה','fl-primary')+'</footer>';
  }
  function render(focus=false) {
    if(disposed)return;
    const content=help?helpBody():run.phase==='intro'?introBody():run.phase==='model'?modelBody():
      run.phase==='proof'?proofBody():run.phase==='summary'?summaryBody():algebraBody();
    root.innerHTML='<section class="fl-lab" data-five-game="'+gameId+'" data-five-mode="'+mode+'" data-five-stage="'+run.phase+'"'+
      (help?' data-five-layer="'+help+'"':'')+'>'+header()+content+'</section>';
    updateDiagram();narration();
    if(focus)qs('[data-five-focus]')?.focus({preventScroll:true});
  }
  function updateDiagram(){
    const canvas=qs('[data-five-canvas]');
    if(!canvas)return;
    const ex=!help&&run.phase==='intro'?worked():p;
    const s=ex!==p?(demoSolution?ex.solution:initialSettings(ex)):run.settings;
    const read=readFive(ex,s);
    drawFive(canvas,ex,read);
    const r=read.result;
    const facts=gameId==='balance'?'בכף הכתומה '+r.lb+' קופסאות ו־'+r.lu+' יחידות מסה. בסגולה '+r.rb+' קופסאות ו־'+r.ru+' יחידות. ':
      gameId==='chance'?'בשק המכוון '+r.star+' כוכבים מתוך '+r.total+' אסימונים. ':
      gameId==='graph'?'ציר X עולה ימינה וציר Y עולה למעלה. ':gameId==='scale'?'הדגם שלך ברוחב '+r.w+' ובגובה '+r.h+'. ':'';
    canvas.setAttribute('aria-label',ex.prompt+' '+facts+read.reading);
    qs('[data-five-reading]').textContent=read.reading;
  }
  function updateSettings(patch,save=true) {
    const next=cleanSettings(p,{...run.settings,...patch});
    if(!Object.keys(patch).some(k=>next[k]!==run.settings[k]))return;
    run.settings=next;run.samples={draws:0,wins:0};
    for(const [k,v] of Object.entries(next)){
      const field=qs('[data-five-knob="'+k+'"]'),out=qs('[data-five-output="'+k+'"]');
      if(field){field.value=String(v);field.setAttribute('aria-valuetext',String(v));}
      if(out)out.textContent=v;
    }
    const sample=qs('[data-five-sample]');if(sample)sample.textContent='';
    updateDiagram();if(save)scheduleSave();
  }
  function stopRace(){
    clearInterval(raceTimer);raceTimer=0;
    const control=qs('[data-five-act=race]');
    if(control)control.textContent=reduceMotion.matches?'התקדמי שנייה':'הריצי את המרדף';
  }
  function stepRace(){
    updateSettings({dist:run.settings.dist+1});
    if(run.settings.dist>=12){stopRace();persist();}
  }
  function toggleRace(){
    if(raceTimer){stopRace();persist();return;}
    if(run.settings.dist>=12)updateSettings({dist:0});
    if(reduceMotion.matches){stepRace();return;}
    stepRace();
    if(run.settings.dist>=12)return;
    qs('[data-five-act=race]').textContent='השהי את המרדף';
    raceTimer=setInterval(stepRace,600);
  }
  function transition(phase) {
    stopRace();
    run.phase=phase;help=null;message='';persist();render(true);
  }
  function miss(text) {
    current().mistakes++;help='feedback';message=text;persist();render(true);
  }
  function completeAnswer() {
    if(run.phase!=='value'||help)return;
    const raw=run.answer.trim().replace(/−/g,'-');
    if(!/^[+-]?\d+$/.test(raw)){
      help='feedback';message='כתבי מספר שלם בשדה של x. למספר שלילי הקדימי סימן מינוס.';render(true);return;
    }
    if(Number(raw)!==algebra.target){
      miss('המספר עדיין אינו מקיים את המשוואה. נסי להציב אותו באגף עם x ולבדוק מה מתקבל.');return;
    }
    current().complete=true;transition('proof');report();
  }
  const on=(name,handler)=>root.addEventListener(name,handler,opt);
  on('input',e=>{
    if(e.target.dataset.fiveKnob){stopRace();updateSettings({[e.target.dataset.fiveKnob]:Number(e.target.value)});}
    else if(e.target.hasAttribute('data-five-answer')){run.answer=e.target.value;scheduleSave();}
  });
  on('change',e=>{if(e.target.matches('[data-five-knob],[data-five-answer]'))persist();});
  on('submit',e=>{if(e.target.hasAttribute('data-five-form')){e.preventDefault();completeAnswer();}});
  on('click',e=>{
    const b=e.target.closest('button');if(!b||!root.contains(b))return;
    if(b.dataset.fiveVariant && free && gameId==='linear'){
      if(b.dataset.fiveVariant===run.variant)return;
      stopRace();run.views[run.variant]={...run.settings};run.variant=b.dataset.fiveVariant==='race'?'race':'default';
      setProblem();run.settings=cleanSettings(p,run.views[run.variant]);persist();render();
      qs('[data-five-variant="'+run.variant+'"]')?.focus({preventScroll:true});return;
    }
    if(b.hasAttribute('data-five-option')){
      if(help||!['equation','operation'].includes(run.phase))return;
      const eq=run.phase==='equation';
      const ordered=orderedFiveChoices(eq?algebra.equations:algebra.actions,(p.seed+(eq?0:13))>>>0);
      const choice=ordered[Number(b.dataset.fiveOption)];
      if(!choice?.correct){miss(eq?'בדקי מה כל איבר מייצג, והאם המשוואה מקשרת בין אותם גדלים כמו באיור.':'בדקי מה הפעולה עושה בשני האגפים והאם היא משיגה את המטרה שבכותרת.');return;}
      transition(eq?'operation':'value');return;
    }
    const act=b.dataset.fiveAct;
    if(!act)return;
    if(act==='race'&&p.g.race){toggleRace();return;}
    stopRace();
    if(act==='exit'){persist();onExit();return;}
    if(act==='answer')return; // The form submit also handles Enter and assistive input.
    if(act==='begin'){transition('model');return;}
    if(act==='sign'){
      const field=qs('[data-five-answer]');
      run.answer=run.answer.startsWith('-')?run.answer.slice(1):'-'+run.answer;
      if(field){field.value=run.answer;field.focus();}
      persist();return;
    }
    if(act==='demo'){demoSolution=!demoSolution;render();qs('[data-five-act=demo]')?.focus({preventScroll:true});return;}
    if(act==='check'){
      if(readFive(p,run.settings).correct)transition('equation');
      else miss(feedbackFor(p,readFive(p,run.settings)));
      return;
    }
    if(act==='next'){
      if(run.index===2){transition('summary');return;}
      run.index++;setProblem();run.answer='';run.settings=initialSettings(p);run.samples={draws:0,wins:0};transition('model');return;
    }
    if(act==='sample'){
      const res=sampleBag(p,run.settings,10);
      if(res){run.samples.draws+=res.draws;run.samples.wins+=res.wins;qs('[data-five-sample]').textContent=sampleText();persist();}
      else{help='feedback';message='השק ריק. הוסיפי אסימון לפני ההגרלה.';render(true);}
      return;
    }
    if(act==='reset'){updateSettings(initialSettings(p));run.samples={draws:0,wins:0};persist();render();return;}
    if(act==='tip'){current().hint=true;help='tip';persist();}
    else if(act==='guided'){
      current().hint=true;help='guided';
      if(run.phase==='model')updateSettings(p.solution,false);
      else if(run.phase==='value')run.answer=String(algebra.target);
      persist();
    }
    else if(act==='guide')help='guide';
    else if(act==='model-peek')help='peek';
    else if(act==='glossary')help='glossary';
    else if(act==='close-help')help=null;
    render(true);
  });
  function point(e){
    if(gameId!=='graph'||run.phase!=='model'||help||!e.target.matches('[data-five-canvas]'))return false;
    updateSettings(pointOnFiveMap(e.target,e));return true;
  }
  on('pointerdown',e=>{
    if(e.isPrimary&&e.button===0&&point(e)){dragId=e.pointerId;e.target.setPointerCapture(e.pointerId);}
  });
  on('pointermove',e=>{if(dragId===e.pointerId)point(e);});
  function release(e){if(dragId===e.pointerId){dragId=null;persist();}}
  on('pointerup',release);on('pointercancel',release);
  window.addEventListener('pagehide',()=>{stopRace();persist();},opt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&raceTimer){stopRace();persist();}},opt);
  reduceMotion.addEventListener('change',stopRace,opt);
  const resize=new ResizeObserver(updateDiagram);resize.observe(root);
  setProblem();persist();render();report();
  return ()=>{if(saveTimer)persist();disposed=true;stopRace();aborted.abort();resize.disconnect();api.stopNarration?.();};
}
