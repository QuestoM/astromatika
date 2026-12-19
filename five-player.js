import { fiveGames } from './five-curriculum.js';
import { cleanSettings, initialSettings, makeFiveProblem, problemSignature, readFive, sampleBag, seedsForFlight, firstBalanceSeeds } from './five-model.js';
import { firstScale, scaleLessons, scaleResponses, firstStepVoices } from './five-first-steps.js';
import { scaleView } from './five-scale-view.js';
import { stepGuide, stepCues } from './five-step-guide.js';
import { drawFive, pointOnFiveMap } from './five-art.js';
import { fiveAlgebra, fiveSubstitution, fiveChoiceTask } from './five-algebra.js';
import { fiveWalkthrough, fiveLabCue, walkthroughVoiceLines } from './five-walkthrough.js';
import { balanceAlgebraView, balanceModelVoice, balanceVoiceLines } from './five-balance.js';
import { fiveVoices } from './five-voices.js';
import { fiveQuestionVoiceLines } from './five-question-voices.js';
import { fiveOrientation, orientationVoiceLines } from './five-orientation.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const math=s=>'<bdi dir="ltr">'+esc(s)+'</bdi>';
const button=(action,label,cls='')=>'<button type="button" data-five-act="'+action+'" class="'+cls+'">'+esc(label)+'</button>';
const entropy=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const phases=new Set(['intro','model','equation','operation','value','proof','summary']);
const voiceById=new Map([...fiveVoices,...fiveQuestionVoiceLines,...walkthroughVoiceLines,...balanceVoiceLines,...orientationVoiceLines,...firstStepVoices,...stepCues].map(line=>[line.id,line]));
// A changing seed selects quantities and shuffles buttons, never the clip.
// The prompt describes the same physical action across all valid values.
const equationCues = {
  linear:['fare','race','rate'], balance:['balance','balance','balance'],
  graph:['shift','shift','midpoint'], scale:['scale','scale','scale'],
  chance:['bag','bag','pair'], growth:['tiles','tiles','tiles']
};
const operationCues = {
  linear:['fare','race','rate'], balance:['weights','boxes','boxes'],
  graph:['shift','shift','midpoint'], scale:['scale','scale','area'],
  chance:['denominator','denominator','denominator'], growth:['start','corner','yard']
};
const valueCues = {balance:'balance', graph:'axis'};

export function fiveQuestionNarration(p, algebra, phase) {
  const choice = phase==='equation' || phase==='operation';
  const cue = choice ? (phase==='equation' ? equationCues : operationCues)[p.id][p.level] : valueCues[p.id];
  const recordingId = cue ? 'five-ask-'+phase+'-'+cue : 'five-phase-value';
  const line = voiceById.get(recordingId);
  // Keep the complete option order available for an explicit device read.
  // Automatic playback and normal replay use only Kepler's short recording.
  const text = choice ? fiveChoiceTask(algebra,phase,p.seed).text : line.text;
  return {
    id:'five-question-'+p.id+'-'+p.level+'-'+p.seed+'-'+phase,
    recordingId, guideId:recordingId, speaker:'kepler', exactOnly:true, text,
    ...(choice ? {deviceText:text} : {})
  };
}

const stages=['foundation','bridge','challenge'];
const taskStages = {
  model:'בניית הדגם', equation:'כתיבת משוואה', operation:'שינוי המשוואה', value:'מציאת הנעלם', proof:'בדיקה בהצבה'
};
const orientationScenes=['mission','legend','try','feedback'];
const firstOrientation=()=>({scene:'mission',choice:null,object:0,fromExample:false});
const equationReasons={
  linear:['דמי הפתיחה נספרו פעם אחת והתעריף נספר בכל קילומטר.','שני האגפים מתארים את אותו מקום באותו רגע.','תוספת המחיר קשורה למרחק הנוסף בין שתי הקבלות.'],
  balance:['מסת הקופסאות והמשקולות יחד שווה למסה שבכף השנייה.','כל אגף סופר את הקופסאות והמשקולות בכף המתאימה.','המשוואה מתארת את שתי הכפות לפני ההסרה.'],
  graph:['ההזזה מחברת בין שתי הכתובות.','ההזזה מחברת בין שתי הכתובות.','האמצע נמצא במרחק שווה משני הקצוות.'],
  scale:['המשוואה משווה בין רוחב התכנית לרוחב הדגם.','המשוואה משווה בין שני ההיקפים.','המשוואה מביאה בחשבון שגם הרוחב וגם הגובה גדלו.'],
  chance:['השבר משווה את מספר הכוכבים למספר האסימונים.','השבר משווה את מספר הכוכבים למספר האסימונים.','השבר משווה זוגות של כוכבים לכל הזוגות האפשריים.'],
  growth:['המשוואה סופרת את אריחי ההתחלה ואת מה שנוסף במעברים.','אריח הפינה נספר פעם אחת במסגרת.','מספר השורות כפול אורכן נותן את מספר האריחים.'],
};

function restoredOrientation(raw, firstPractice) {
  if(firstPractice)return firstOrientation();
  if(!orientationScenes.includes(raw?.scene))return null;
  const result={...firstOrientation(),scene:raw.scene,fromExample:raw.fromExample===true};
  if(Number.isInteger(raw.object)&&raw.object>=0&&raw.object<3)result.object=raw.object;
  if(raw.scene==='feedback'){
    if([0,1].includes(raw.choice))result.choice=raw.choice;
    else result.scene='try';
  }
  return result;
}

function initialRun(gameId,level,mode,input,familiar) {
  const free=mode==='free';
  const valid=input?.schema===1 && input.gameId===gameId && input.mode===mode && input.level===level &&
    Array.isArray(input.seeds) && input.seeds.length===(free?1:3) &&
    input.seeds.every(s=>Number.isInteger(s)&&s>=0&&s<=0xffffffff);
  const raw=valid?input:{};
  const gradual=gameId==='balance'&&level===0&&mode==='practice'&&(!valid||raw.gradual===true);
  const seeds=valid?raw.seeds.slice():free?[entropy()]:gradual?firstBalanceSeeds():seedsForFlight(gameId,level);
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
    ...(gradual?{gradual:true}:{}),
    exampleStep:Number.isSafeInteger(raw.exampleStep) ? Math.max(0,raw.exampleStep) : 0,
    reviewing:mode==='practice' && Object.hasOwn(taskStages,phase) && raw.reviewing===true,
    orientation:restoredOrientation(raw.orientation,!valid&&!familiar&&mode==='practice'),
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

export function mountFiveGame(root,api,{gameId,level=0,mode='practice',draft,familiar=false,onSave,onFinish,onExit}) {
  const game=fiveGames.find(item=>item.id===gameId);
  if(!game||!['free','practice','placement'].includes(mode)||![0,1,2].includes(level)) throw new RangeError('Unknown math course route');
  const free=mode==='free',run=initialRun(gameId,level,mode,draft,familiar);
  let p,algebra,help=null,message='',observation=null,disposed=false,saveTimer=0,completionSent=false,dragId=null;
  let raceTimer=0,earned=0;
  let smallStep=0, smallMiss='', fromLesson=false;
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const aborted=new AbortController(),opt={signal:aborted.signal};
  const qs=sel=>root.querySelector(sel);
  const current=()=>run.attempts[run.index];
  let example, orientation, steps=[];
  if(mode==='practice'){
    const taskSignatures=new Set(run.seeds.map(seed=>problemSignature(makeFiveProblem(gameId,level,seed))));
    let demoSeed=(run.seeds[0]^0xa67632e5)>>>0;
    do { example=makeFiveProblem(gameId,level,demoSeed++); }
    while(taskSignatures.has(problemSignature(example))||
      (run.gradual&&(example.g.leftBoxes!==1||example.g.leftUnits>3||example.g.mass>6)));
    steps=fiveWalkthrough(example);
    run.exampleStep=Math.min(steps.length-1,run.exampleStep);
  }
  const viewingExample=()=>run.phase==='intro'||run.reviewing;
  const frame=()=>steps[run.exampleStep];
  const frameView=()=>frame().view || readFive(example,frame().settings);
  function orientationView(){
    const {scene,object}=run.orientation;
    if(scene==='feedback')return orientation.after;
    return scene==='legend'&&orientation.legend[object]?.view || orientation.before;
  }
  function setProblem(){
    p=makeFiveProblem(gameId,level,run.seeds[run.index],free,run.variant);
    algebra=fiveAlgebra(p);
    orientation=null;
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
    if(help==='small')id=smallMiss?'five-try-'+smallMiss:'five-small-'+scaleLessons[smallStep][0];
    else if(run.orientation){
      const {scene,choice,object}=run.orientation;
      if(scene==='legend')id=orientation.legend[object].voiceId || orientation.voice.legend;
      else id=scene==='feedback'?orientation.voice.feedback[choice]:orientation.voice[scene];
    }
    else if(viewingExample())id=frame().voiceId;
    else if(help==='glossary')id=stepGuide(p,phase).voiceId;
    else if(help==='feedback'&&observation?.action)id='five-try-'+observation.action;
    else if(help==='peek'||help==='guided')id='five-phase-'+help;
    else if(help==='feedback')id='five-phase-retry';
    else if(help==='tip')id='five-phase-tip';
    else if(['equation','operation','value'].includes(phase)){
      api.setNarration?.(fiveQuestionNarration(p,algebra,phase));
      return;
    }
    else if(phase==='proof' && gameId==='balance')id='five-balance-step-verify';
    else if(phase==='proof'||phase==='summary')id='five-phase-'+phase;
    else if(free)id='five-'+gameId+'-intro';
    else id='five-'+gameId+'-'+stages[level];
    if(!run.orientation&&!viewingExample()&&phase==='model'){
      if(p.g.race&&!help)id='five-linear-race';
      if(!help&&gameId==='balance')id=balanceModelVoice(p);
    }
    const line=voiceById.get(id) || window.AstroVoiceLines?.[id];
    if(line)api.setNarration?.({id,speaker:'kepler',text:line.text,guideId:id,exactOnly:true});
  }
  function header() {
    const atTask=!run.orientation&&!viewingExample()&&!free&&Object.hasOwn(taskStages,run.phase);
    const detail=atTask?'משימה '+(run.index+1)+' מתוך 3 · '+taskStages[run.phase]:
      free?'התנסות חופשית':mode==='placement'?'אתגר קפיצה':'שלב '+(level+1)+' · '+game.levels[level].title;
    return '<header class="fl-head">'+button('exit','→ חזרה','fl-back')+
      '<div class="fl-heading"><span>'+esc(detail)+'</span><h1>'+esc(game.title)+'</h1></div>'+
      (!run.orientation&&run.phase!=='summary'&&help!=='small'?'<button type="button" class="fl-guide-entry" data-five-guide data-five-act="'+(mode==='practice'?'orientation-open':'guide')+'">מה עושים כאן?</button>':'')+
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
    const cue=free?'':fiveLabCue(p,'model');
    return '<p class="fl-prompt" data-five-focus tabindex="-1">'+esc(p.prompt)+'</p>'+
      '<div class="fl-work">'+display(readFive(p,run.settings))+
      '<section class="fl-controls" aria-label="כלי הניסוי">'+
      (cue?'<p class="fl-control-cue">'+esc(cue)+'</p>':'')+
      (free&&gameId==='linear'?'<div class="fl-variants" role="group" aria-label="בחירת דגם במעבדה">'+
        [['default','מחירונים'],['race','מרדף']].map(([key,title])=>'<button type="button" data-five-variant="'+key+'" aria-pressed="'+(run.variant===key)+'">'+title+'</button>').join('')+'</div>':'')+
      p.controls.map(knob).join('')+
      (p.g.race?'<div class="fl-sample">'+button('race',reduceMotion.matches?'התקדמי שנייה':'הריצי את המרדף')+'</div>':'')+
      (gameId==='chance'?'<div class="fl-sample">'+button('sample','הגרילי 10 פעמים')+'<output data-five-sample>'+esc(sampleText())+'</output></div>':'')+'</section></div>'+
      '<footer class="fl-foot">'+(mode==='practice'?button('review-example','חזרה לדוגמה'):'')+
      (free?button('reset','איפוס הדגם'):button('tip','רמז')+button('check','בדקי את הדגם','fl-primary'))+'</footer>';
  }
  function algebraBody(){
    const phase=run.phase;
    const idx=['equation','operation','value'].indexOf(phase);
    const {instruction,ordered}=idx<2?fiveChoiceTask(algebra,phase,p.seed):{instruction:'פתרי את המשוואה. מה הערך של x?'};
    const balance=gameId==='balance';
    const feedback=['הדגם נכון','המשוואה נכונה','הצעד נכון'][idx];
    const previous=idx===0?readFive(p,run.settings).reading:idx===1?equationReasons[gameId][level]:'השוויון נשמר גם בכתיבה החדשה.';
    const info=balance?[
      'כל קופסה מסומנת באות x. המספר על המשקולת מראה כמה היא שוקלת.',
      'כל צד של סימן השוויון נקרא אגף. כל אגף מתאר כף אחת במאזניים.',
      p.g.leftBoxes-p.g.rightBoxes===1?'נשארה קופסה אחת. מה המשקל שמולה?':'הקופסאות זהות. המספר שבצד ימין הוא המשקל של כולן יחד.'
    ][idx]:algebra.variable;
    return '<section class="fl-exercise">'+
      '<div class="fl-evidence"><div class="fl-visual">'+(balance?scaleView(p,phase):display(taskView()))+'</div>'+
      (idx!==0?'<div class="fl-expression">'+math(idx===1?algebra.equations[0]:algebra.reduced)+'</div>':'')+'</div>'+
      '<div class="fl-task"><div class="fl-note"><span data-five-verdict="correct" id="fl-verdict">✓ '+feedback+'<span class="fl-reason">. '+esc(previous)+'</span></span>'+
      '<h2 data-five-focus tabindex="-1" aria-describedby="fl-verdict">'+esc(instruction)+'</h2><p>'+esc(info)+'</p></div>'+
      (idx<2?'<div class="fl-options">'+ordered.map((choice,i)=>'<button type="button" data-five-option="'+i+'"'+
        (choice.spoken!==choice.text?' aria-description="'+esc(choice.spoken)+'"':'')+'>'+
        (idx===0?math(choice.text):esc(choice.text))+'</button>').join('')+'</div>':
        '<form class="fl-answer" data-five-form><label><bdi dir="ltr">x =</bdi> <input type="text" autocomplete="off" dir="ltr" inputmode="numeric" data-five-answer aria-label="ערך הנעלם x" maxlength="6" value="'+esc(run.answer)+'"></label>'+(gameId==='graph'?button('sign','±'):'')+'<button type="submit" data-five-act="answer" class="fl-primary">בדקי בהצבה</button>'+button('dismiss-keyboard','סגירת מקלדת','fl-dismiss-keyboard')+'</form>')+
      '</div></section><footer class="fl-foot fl-tools">'+
      button('glossary','הסבר ודוגמה','fl-expand')+
      (balance&&level===0?button('small','ניסוי קצר'):button('model-peek','עיון בדגם'))+
      button('tip','רמז')+'</footer>';
  }
  function guideBody(){
    const guide=stepGuide(p,run.phase);
    return '<section class="fl-explainer"><div class="fl-note"><span>'+esc(taskStages[run.phase])+'</span>'+
      '<h2 data-five-focus tabindex="-1">'+esc(guide.title)+'</h2><p>'+esc(guide.meaning)+'</p></div>'+
      '<p class="fl-term"><strong>'+esc(guide.term)+'</strong> · '+esc(guide.definition)+'</p>'+
      '<div class="fl-sample-box"><strong>דוגמה במספרים אחרים</strong><p>'+esc(guide.example)+'</p></div></section>'+
      '<footer class="fl-foot fl-tools">'+
      (gameId==='balance'&&level===0?button('small','ניסוי קצר'):'')+
      button('model-peek','עיון בדגם')+button('close-help','חזרה לשאלה','fl-primary')+'</footer>';
  }
  function smallBody(){
    const [key,title,description,action]=scaleLessons[smallStep];
    const final=key==='symbol';
    const picture=scaleView(firstScale,final?'operation':'concrete',final?'both':key);
    const choices=key==='left'?button('small-wrong','להוריד שתיים מימין')+button('small-next',action):
      key==='both'?button('small-next','יחידה אחת')+button('small-wrong','שתי יחידות'):
      final?button('small', 'לנסות שוב'):button('small-next',action,'fl-primary');
    return '<section class="fl-exercise fl-small"><div class="fl-evidence"><div class="fl-visual">'+picture+'</div></div>'+
      '<div class="fl-task"><div class="fl-note"><span>ניסוי קצר · צעד '+(smallStep+1)+' מתוך 4</span>'+
      '<h2 data-five-focus tabindex="-1">'+esc(title)+'</h2><p>'+esc(scaleResponses[smallMiss]||description)+'</p></div>'+
      '<div class="fl-options">'+choices+'</div></div></section>'+
      '<footer class="fl-foot">'+(smallStep?button('small-back','צעד אחורה'):'')+
      button('small-leave',fromLesson?'לדוגמה המודרכת':'חזרה לשאלה',final?'fl-primary':'')+'</footer>';
  }
  function proofBody(){
    return '<section class="fl-paper fl-proof"><div class="fl-note"><span data-five-verdict="correct">התשובה נכונה</span><h2 data-five-focus tabindex="-1">המספר שמצאת מתאים למשוואה</h2></div>'+
      '<div class="fl-expression">'+math(algebra.verify)+'</div><p>'+esc(proofExplanation())+'</p>'+
      '<p class="fl-token">'+(current().hint||current().mistakes?'פתרת את המשימה אחרי תרגול.':'פתרת את המשימה בכוחות עצמך.')+'</p></section>'+
      '<footer class="fl-foot">'+button('model-peek','ראי את הבדיקה בדגם')+button('next',run.index===2?'לסיכום':'למשימה הבאה','fl-primary')+'</footer>';
  }
  function proofExplanation(){
    if(gameId!=='balance')return readFive(p,p.solution).explanation;
    const {m,l}=balanceAlgebraView(p,'proof').result;
    return 'הצבנו '+m+' יחידות מסה בכל קופסה במאזניים המקוריים. בשתי הכפות התקבל אותו סכום, '+l+' יחידות בכל כף.';
  }
  function orientationBody(){
    const {scene,choice,object,fromExample}=run.orientation, lesson=orientation;
    const trial=scene==='try', outcome=scene==='feedback', mission=scene==='mission';
    const hasExample=viewingExample();
    // The prediction shows the unchanged instrument. Either choice performs
    // the same experiment, so feedback describes what the child actually saw.
    const heading=mission?lesson.question:scene==='legend'?'בחרי פריט להיכרות':trial?lesson.tryQuestion:
      choice===lesson.correct?'התחזית שלך התאימה לניסוי':'התחזית לא התאימה לניסוי';
    const eyebrow=mission?'קפלר, מדריך המעבדה':scene==='legend'?'מפתח לאיור':trial?'ניסוי קטן':'תוצאת הניסוי';
    let detail='';
    if(mission)detail='<p id="fl-orient-detail" data-five-orientation-goal><strong>המטרה שלך</strong> '+esc(lesson.goal)+'</p>';
    if(scene==='legend'){
      detail='<dl class="fl-orient-key">'+lesson.legend.map((item,i)=>
        '<div><dt><button type="button" data-five-orientation-object="'+i+'" aria-pressed="'+(i===object)+'" aria-controls="fl-key-'+i+'">'+
        '<i aria-hidden="true" class="fl-orient-mark" data-mark="'+esc(item.mark)+'" data-color="'+esc(item.color)+'"></i>'+
        '<span>'+esc(item.name)+'</span></button></dt><dd id="fl-key-'+i+'"'+(i===object?'':' hidden')+'>'+
        (item.future?'<small>'+(free?'במעבדה שלך':'במשימה שלך')+'</small>':'')+esc(item.meaning)+'</dd></div>').join('')+'</dl>';
    }
    if(trial){
      detail='<div class="fl-orient-options" role="group" aria-labelledby="fl-orient-title">'+lesson.choices.map((label,i)=>
        '<button type="button" data-five-orientation-choice="'+i+'">'+esc(label)+'</button>').join('')+'</div>';
    }
    if(outcome)detail='<p id="fl-orient-detail" data-five-orientation-response>'+esc(lesson.feedback[choice])+'</p>';
    const simple=outcome&&run.gradual&&hasExample&&!fromExample;
    const leave=hasExample?button('orientation-worked',fromExample?'חזרה לדוגמה':simple?'לאזן בעצמי':outcome?'לדוגמה המודרכת':'מעבר לדוגמה',outcome?'fl-primary':''):
      button('orientation-return',free?'חזרה למעבדה':mode==='placement'?'חזרה לאתגר':'חזרה למשימה שלי',outcome?'fl-primary':'');
    const controls=(outcome?button('orientation-retry','נסי שוב'):mission?'':button('orientation-back','חזרה'))+
      (mission&&hasExample?button('begin',run.reviewing?'חזרה למשימה שלי':'ישר לתרגול'):'')+leave+
      (mission?button('orientation-next','הכירי את הכלים','fl-primary'):scene==='legend'?button('orientation-next','נסי ניסוי קטן','fl-primary'):'');
    return '<div class="fl-lesson fl-orientation" data-five-orientation="'+scene+'">'+
      '<section class="fl-lesson-card fl-orient-card" aria-labelledby="fl-orient-title"><span class="fl-orient-label">'+eyebrow+'</span>'+
      '<h2 tabindex="-1" data-five-focus id="fl-orient-title"'+(mission?' data-five-orientation-question':'')+
      (mission||outcome?' aria-describedby="fl-orient-detail"':'')+'>'+esc(heading)+'</h2>'+detail+'</section>'+
      display(orientationView())+'</div><footer class="fl-foot fl-lesson-nav fl-orient-nav">'+controls+'</footer>';
  }
  function introBody(){
    const step=frame(),i=run.exampleStep,final=i===steps.length-1;
    const begin=run.reviewing?'חזרה למשימה שלי':final?'עכשיו תורך':'דלגי לתרגול';
    return '<div class="fl-lesson" data-five-example-step="'+i+'" data-five-example-count="'+steps.length+'" data-five-example-scene="'+esc(step.id)+'">'+
      '<section class="fl-lesson-card" aria-labelledby="fl-step-title"><div class="fl-lesson-position">'+
      '<span>דוגמה מודרכת</span><span id="fl-step-position">צעד '+(i+1)+' מתוך '+steps.length+'</span></div>'+
      '<div class="fl-lesson-meter" aria-hidden="true">'+steps.map((_,n)=>'<i'+(n<=i?' class="is-filled"':'')+'></i>').join('')+'</div>'+
      '<h2 id="fl-step-title" tabindex="-1" data-five-focus aria-describedby="fl-step-position fl-step-instruction">'+esc(step.title)+'</h2>'+
      '<p id="fl-step-instruction">'+esc(step.instruction)+'</p>'+
      (step.equation?'<div class="fl-lesson-equation">'+math(step.equation)+'</div>':'')+'</section>'+
      display(frameView())+'</div>'+
      '<footer class="fl-foot fl-lesson-nav">'+
      (i>0?button('demo-back','הצעד הקודם'):'')+
      (final?button('demo-replay','הדגמה מחדש')+button('begin',begin,'fl-primary'):
        button('begin',begin)+button('demo',step.action || 'הצעד הבא','fl-primary'))+'</footer>';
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
    if(help==='glossary')return guideBody();
    const observing=help==='peek', hint=help==='tip', guided=help==='guided', retry=help==='feedback';
    const showDiagram=observing||(guided&&run.phase==='model');
    const title=observing?'הדגם שלך':guided?'נפתור את הצעד יחד':
      retry?(observation?{model:'הדגם עדיין לא מתאים',equation:'המשוואה שבחרת לא מתאימה',operation:'הצעד שבחרת לא משיג את המטרה',value:'המספר הזה אינו הפתרון'}[run.phase]:'כדי להמשיך בבדיקה'):hint?'רמז למשימה':'איך חוקרות את הדגם?';
    const stageHint=run.phase==='model'?p.hint:fiveLabCue(p,run.phase);
    const guidedText=run.phase==='model'?readFive(p,p.solution).explanation:
      run.phase==='equation'?'בדגם הזה המשוואה המתאימה היא':run.phase==='operation'?algebra.actions[0]:'אלה ההצבה והבדיקה עבור x = '+algebra.target;
    const guidedEquation=!guided||run.phase==='model'?'':run.phase==='equation'?algebra.equations[0]:run.phase==='operation'?algebra.reduced:algebra.verify;
    const notes={
      peek:run.phase==='proof'?proofExplanation():algebra.variable,
      guided:guidedText, feedback:message, tip:stageHint
    };
    const note=notes[help];
    const showHint=retry&&observation&&!current().hint&&!free;
    const evidence=retry&&observation?'<div class="fl-observation"><strong>'+esc(observation.label)+'</strong> '+
      (observation.math?math(observation.text):esc(observation.text))+'</div>':'';
    const retryAction={model:'לשינוי הדגם',equation:'לבחירת משוואה אחרת',operation:'לבחירת צעד אחר',value:'לתיקון המספר'};
    const preview=retry&&observation?.action;
    if(preview)return '<section class="fl-exercise fl-small"><div class="fl-evidence"><div class="fl-visual">'+scaleView(p,'operation',preview)+'</div></div>'+
      '<div class="fl-task"><div class="fl-note"><h2 data-five-focus tabindex="-1" data-five-verdict="retry">'+(preview==='left'?'האיזון הופר':'נשארו עוד משקולות')+'</h2>'+
      evidence+'<p>'+esc(scaleResponses[preview])+'</p></div></div></section><footer class="fl-foot">'+
      button('small','ניסוי קצר')+button('close-help',retryAction.operation,'fl-primary')+'</footer>';
    return '<section class="fl-help"><div class="fl-note"><span>'+esc(game.title)+'</span><h2 data-five-focus tabindex="-1"'+(retry&&observation?' data-five-verdict="retry"':'')+'>'+title+'</h2>'+evidence+'<p>'+esc(note)+'</p></div>'+
      (showDiagram?display(taskView()):'')+(guidedEquation?'<div class="fl-expression">'+math(guidedEquation)+'</div>':'')+'</section><footer class="fl-foot">'+
      (showHint?button('tip','קבלי רמז'):hint?button('guided','הראי את הצעד'):'')+
      (mode==='practice'&&observing&&run.phase!=='proof'?button('review-example','חזרה לדוגמה'):'')+
      button('close-help',retry?retryAction[run.phase]:run.phase==='proof'?'חזרה לדרך הפתרון':'לחזור למשימה','fl-primary')+'</footer>';
  }
  function taskView(){
    return help==='peek'&&gameId==='balance'?balanceAlgebraView(p,run.phase):readFive(p,run.settings);
  }
  function render(focus=false) {
    if(disposed)return;
    if(run.orientation&&!orientation){
      const variant=free?(run.variant==='race'?'race':'free'):'default';
      orientation=fiveOrientation(gameId,level,variant);
      run.orientation.object=Math.min(run.orientation.object,orientation.legend.length-1);
    }
    const content=help==='small'?smallBody():run.orientation?orientationBody():viewingExample()?introBody():help?helpBody():run.phase==='model'?modelBody():
      run.phase==='proof'?proofBody():run.phase==='summary'?summaryBody():algebraBody();
    root.innerHTML='<section class="fl-lab" data-five-game="'+gameId+'" data-five-mode="'+mode+'" data-five-stage="'+run.phase+'"'+
      (help?' data-five-layer="'+help+'"':'')+'>'+header()+content+'</section>';
    updateDiagram();narration();
    if(focus)qs('[data-five-focus]')?.focus({preventScroll:true});
  }
  function fitKeyboard() {
    const lab=qs('.fl-lab'), field=qs('[data-five-answer]');
    const short=(window.visualViewport?.height || innerHeight)<=280;
    const editing=field && (field===document.activeElement || lab?.hasAttribute('data-five-keyboard'));
    lab?.toggleAttribute('data-five-keyboard',Boolean(editing && short));
  }
  function updateDiagram(){
    const canvas=qs('[data-five-canvas]');
    if(!canvas)return;
    if(run.orientation){
      const view=orientationView();
      drawFive(canvas,orientation.problem,view);
      canvas.setAttribute('aria-label',view.description || view.reading);
      qs('[data-five-reading]').textContent=view.reading;
      return;
    }
    const demo=viewingExample();
    const ex=demo?example:p, read=demo?frameView():taskView();
    drawFive(canvas,ex,read);
    const r=read.result;
    const facts=!demo&&gameId==='balance'?'בכף הכתומה '+r.lb+' קופסאות ו־'+r.lu+' יחידות מסה. בסגולה '+r.rb+' קופסאות ו־'+r.ru+' יחידות. ':
      gameId==='chance'?'בשק המכוון '+r.star+' כוכבים מתוך '+r.total+' אסימונים. ':
      gameId==='graph'?'ציר X עולה ימינה וציר Y עולה למעלה. ':gameId==='scale'?'הדגם שלך ברוחב '+r.w+' ובגובה '+r.h+'. ':'';
    canvas.setAttribute('aria-label',read.description || (demo?frame().title:ex.prompt)+' '+facts+read.reading);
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
    run.phase=phase;run.reviewing=false;run.orientation=null;help=null;message='';persist();render(true);
  }
  function miss(text, label, selected, isMath=false, action=null) {
    current().mistakes++;help='feedback';message=text;observation={label,text:selected,math:isMath,action};persist();render(true);
  }
  function completeAnswer() {
    if(run.phase!=='value'||help)return;
    const raw=run.answer.trim().replace(/−/g,'-');
    if(!/^[+-]?\d+$/.test(raw)){
      help='feedback';observation=null;message='כתבי מספר שלם בשדה של x. למספר שלילי הקדימי סימן מינוס.';render(true);return;
    }
    if(Number(raw)!==algebra.target){
      const [left,right]=fiveSubstitution(algebra.equations[0],Number(raw));
      const number=n=>'\u2066'+new Intl.NumberFormat('he-IL',{maximumFractionDigits:4}).format(n)+'\u2069';
      const why=left!==right?'בהצבה התקבל '+number(left)+' באגף השמאלי ו־'+number(right)+' בימני. נסי ערך שייתן אותה תוצאה בשניהם.':
        gameId==='scale'?'שני האגפים שווים, אבל גורם ההגדלה חייב להיות חיובי. נסי מספר חיובי.':
        'שני האגפים שווים, אבל שלבי הבנייה מתחילים בשלב 1. נסי מספר חיובי.';
      miss(why,'המספר שהצבת',raw,true);return;
    }
    current().complete=true;transition('proof');report();
  }
  function moveOrientation(scene,choice=null){
    run.orientation=scene?{...(run.orientation || firstOrientation()),scene,choice}:null;
    help=null;
    persist();render(true);
  }
  const on=(name,handler)=>root.addEventListener(name,handler,opt);
  on('focusin',fitKeyboard);
  window.visualViewport?.addEventListener('resize',fitKeyboard,opt);
  window.addEventListener('resize',fitKeyboard,opt);
  on('input',e=>{
    if(e.target.dataset.fiveKnob){stopRace();updateSettings({[e.target.dataset.fiveKnob]:Number(e.target.value)});}
    else if(e.target.hasAttribute('data-five-answer')){run.answer=e.target.value;scheduleSave();}
  });
  on('change',e=>{if(e.target.matches('[data-five-knob],[data-five-answer]'))persist();});
  on('submit',e=>{if(e.target.hasAttribute('data-five-form')){e.preventDefault();completeAnswer();}});
  on('click',e=>{
    const b=e.target.closest('button');if(!b||!root.contains(b))return;
    if(b.hasAttribute('data-five-orientation-choice')&&run.orientation?.scene==='try'){
      const i=Number(b.dataset.fiveOrientationChoice);
      if(i===0||i===1)moveOrientation('feedback',i);
      return;
    }
    if(b.hasAttribute('data-five-orientation-object')&&run.orientation?.scene==='legend'){
      const index=Number(b.dataset.fiveOrientationObject);
      if(!orientation.legend[index])return;
      run.orientation.object=index;
      persist();render();
      qs('[data-five-orientation-object="'+index+'"]')?.focus({preventScroll:true});return;
    }
    if(b.dataset.fiveVariant && free && gameId==='linear'){
      if(b.dataset.fiveVariant===run.variant)return;
      stopRace();run.views[run.variant]={...run.settings};run.variant=b.dataset.fiveVariant==='race'?'race':'default';
      setProblem();run.settings=cleanSettings(p,run.views[run.variant]);persist();render();
      qs('[data-five-variant="'+run.variant+'"]')?.focus({preventScroll:true});return;
    }
    if(b.hasAttribute('data-five-option')){
      if(help||!['equation','operation'].includes(run.phase))return;
      const eq=run.phase==='equation';
      const {ordered}=fiveChoiceTask(algebra,run.phase,p.seed);
      const choice=ordered[Number(b.dataset.fiveOption)];
      if(!choice)return;
      if(!choice.correct){
        let reason='';
        if(!eq){
          if(/רק מימין|רק משמאל|האגף הימני/.test(choice.text))reason='הפעולה משנה רק אגף אחד, ולכן השוויון עלול להישבר. ';
          else if(choice.text.includes('האגפים'))reason='הפעולה שומרת על השוויון, אבל אינה מבצעת את השינוי המבוקש. ';
        }
        const action=!eq&&gameId==='balance'&&level===0?(choice.text===algebra.actions[1]?'add':'left'):null;
        miss(reason+fiveLabCue(p,run.phase),'בחרת',choice.text,eq,action);return;
      }
      transition(eq?'operation':'value');return;
    }
    const act=b.dataset.fiveAct;
    if(!act)return;
    if(act==='race'&&p.g.race){toggleRace();return;}
    stopRace();
    if(act==='exit'){persist();onExit();return;}
    if(act==='small'||(act==='orientation-worked'&&run.gradual&&run.orientation?.scene==='feedback'&&!run.orientation.fromExample&&viewingExample())){
      fromLesson=viewingExample();smallStep=0;smallMiss='';help='small';render(true);return;
    }
    if(help==='small'){
      if(act==='small-leave'){moveOrientation(null);return;}
      smallMiss=act==='small-wrong'?(smallStep===1?'empty':'count'):'';
      if(act==='small-next')smallStep++;
      if(act==='small-back')smallStep--;
      render(true);return;
    }
    if(act==='answer')return; // The form submit also handles Enter and assistive input.
    if(act==='dismiss-keyboard'){
      qs('[data-five-answer]')?.blur();
      qs('.fl-lab')?.removeAttribute('data-five-keyboard');
      qs('[data-five-focus]')?.focus({preventScroll:true});return;
    }
    if(act==='begin'&&viewingExample()){transition(run.reviewing?run.phase:'model');return;}
    if(act==='orientation-open'||act==='guide'){
      run.orientation={...firstOrientation(),fromExample:viewingExample()};
      moveOrientation('mission');return;
    }
    if(run.orientation){
      const scene=run.orientation.scene;
      if(act==='orientation-next'&&scene==='mission')moveOrientation('legend');
      else if(act==='orientation-next'&&scene==='legend')moveOrientation('try');
      else if(act==='orientation-back')moveOrientation(scene==='try'?'legend':'mission');
      else if(act==='orientation-retry')moveOrientation('try');
      else if(act==='orientation-worked'||act==='orientation-return')moveOrientation(null);
      return;
    }
    if(act==='sign'){
      const field=qs('[data-five-answer]');
      run.answer=run.answer.startsWith('-')?run.answer.slice(1):'-'+run.answer;
      if(field){field.value=run.answer;field.focus();}
      persist();return;
    }
    if(act==='review-example'&&mode==='practice'){
      run.reviewing=true;run.exampleStep=0;help=null;persist();render(true);return;
    }
    if(viewingExample()){
      if(act==='demo')run.exampleStep=Math.min(steps.length-1,run.exampleStep+1);
      else if(act==='demo-back')run.exampleStep=Math.max(0,run.exampleStep-1);
      else if(act==='demo-replay')run.exampleStep=0;
      else return;
      persist();render(true);return;
    }
    if(act==='check'){
      const reading=readFive(p,run.settings);
      if(reading.correct)transition('equation');
      else miss(feedbackFor(p,reading),'המדידה שלך',reading.reading);
      return;
    }
    if(act==='next'){
      if(run.index===2){transition('summary');return;}
      run.index++;setProblem();run.answer='';run.settings=initialSettings(p);run.samples={draws:0,wins:0};transition('model');return;
    }
    if(act==='sample'){
      const res=sampleBag(p,run.settings,10);
      if(res){run.samples.draws+=res.draws;run.samples.wins+=res.wins;qs('[data-five-sample]').textContent=sampleText();persist();}
      else{help='feedback';observation=null;message='השק ריק. הוסיפי אסימון לפני ההגרלה.';render(true);}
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
    else if(act==='model-peek')help='peek';
    else if(act==='glossary')help='glossary';
    else if(act==='close-help')help=null;
    render(true);
  });
  function point(e){
    if(gameId!=='graph'||run.phase!=='model'||viewingExample()||run.orientation||help||!e.target.matches('[data-five-canvas]'))return false;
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
