import { replyBefore } from './answer-voices.js';
import { caseReasons } from './knowledge-reasons.js';
import { facts } from './knowledge-bank.js';
import { everyday, places } from './knowledge-everyday.js';
import { topics } from './knowledge-meta.js';
import { cases, timelines, gameOptions, knowledgeGuideLines } from './knowledge-games.js';
import { knowledgeNarration, topicSpeakers } from './knowledge-narration.js';
import { readKnowledge, recordKnowledge } from './knowledge-progress.js';
import { firstGames, gameClues, knowledgeFirstVoiceLines, firstTable, nextFirstStep, canReplayWorkshop } from './knowledge-first.js';
import { trailTable } from './knowledge-trail-art.js';
import { createKnowledgeLayout } from './knowledge-layout.js';

const byId = new Map([...facts, ...cases, ...timelines].map(item => [item.id, item]));
const guides = new Map([...knowledgeGuideLines,...knowledgeFirstVoiceLines].map(line => [line.id, line]));
const homes = { luma:'classroom', nitza:'physics', lyra:'astronomy', roni:'skills', kepler:'thinking', pip:'english' };
const names = { luma:'לומה', nitza:'ניצה', lyra:'לירה', roni:'רוני', kepler:'קפלר', pip:'פיפ' };
const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (action, text, cls = '', extra = '') => '<button type="button" class="' + cls + '" data-kn="' + action + '" ' + extra + '>' + escape(text) + '</button>';
const link = (href,text) => '<a class="kn-link" href="'+escape(href)+'">'+escape(text)+'</a>';
const topicArt = topic => './assets/knowledge/' + topic + '.webp';
const exhibitArt = item => topicArt(item.id==='nat-gecko-feet' ? 'gecko-cover' : item.topic);
const variants = { cards:facts, time:timelines, case:cases };
const modeNames = { cards:'אולם התגליות', time:'מכונת הזמן', case:'בלשיות הראיות' };
const firstStage = { cards:'intro', time:'order', case:'investigate' };
const validStages = { cards:['intro','read','try','quiz','correct','learn'], time:['order','finish'], case:['investigate','interpret','finish'] };
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
// Give each topic a turn on the cover, using the actual titles of playable cards.
const coverDeck = [
  'nat-gecko-feet', 'inv-moon-tracks', 'hum-shadow-theatre', 'nat-ocean-colors',
  'inv-vanishing-puddle', 'hum-bus-stop-id', 'inv-honeycomb-fit', 'nat-flash-sound',
  'hum-chronology-scholars',
].map(id => byId.get(id));

function hash(text) {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return n >>> 0;
}
function mix(items, salt, key) {
  return items.map(item=>({item,r:hash(salt+'/'+key(item))})).sort((a,b)=>a.r-b.r).map(x=>x.item);
}
// Interleave topics in the mixed deck so one collection cannot occupy every early turn.
function deck(mode, filter, salt, progress) {
  let cards = variants[mode];
  if (filter === 'favorites') cards = cards.filter(item=>progress.favorites.includes(item.id));
  else if (Object.hasOwn(places,filter)) cards = cards.filter(item=>everyday[item.id]?.place===filter);
  else if (filter !== 'all') cards = cards.filter(item=>item.topic===filter);
  const buckets = new Map();
  for (const item of mix(cards,salt,x=>x.id)) {
    if (!buckets.has(item.topic)) buckets.set(item.topic,[]);
    buckets.get(item.topic).push(item);
  }
  const ordered=[];
  const groups=mix([...buckets.keys()],String(salt)+'g',x=>x);
  const longest=Math.max(0,...[...buckets.values()].map(a=>a.length));
  for (let i=0;i<longest;i++) for (const topic of groups) {
    const item=buckets.get(topic)[i]; if (item) ordered.push(item);
  }
  return ordered;
}
function makeState(mode, filter, salt, id) {
  // Start a place-based collection with an observation before the explanation.
  const handsOn=mode==='cards' && Object.hasOwn(places,filter) && everyday[id]?.place===filter;
  return {mode, filter, seed:salt, id, stage:handsOn?'try':firstStage[mode], picks:[], misses:0};
}
function restore(raw) {
  if (!raw || !Object.hasOwn(variants,raw.mode) || !variants[raw.mode].some(i=>i.id===raw.id) ||
      !validStages[raw.mode].includes(raw.stage) || !Number.isInteger(raw.seed)) return null;
  return {...makeState(raw.mode, Object.hasOwn(topics,raw.filter) || Object.hasOwn(places,raw.filter) || raw.filter==='favorites' ? raw.filter : 'all', raw.seed, raw.id),
    stage:raw.stage,
    workshop:firstGames[raw.mode] && Object.hasOwn(firstGames[raw.mode].steps,raw.workshop) ? raw.workshop : null,
    clue:!!gameClues[raw.id] && raw.clue===true, misses:Math.max(0,Number(raw.misses)||0),
    picks:Array.isArray(raw.picks) ? raw.picks.filter(Number.isInteger).slice(0,3) : []};
}
function bookshelfDoor({action, href, title, task, art}) {
  const open = href ? '<a class="kn-gate" href="'+escape(href)+'">' :
    '<button class="kn-gate" type="button" data-kn="'+action+'">';
  return open+'<img src="'+topicArt(art)+'" alt=""><span><strong>'+escape(title)+'</strong><small>'+
    escape(task)+'</small></span>'+(href ? '</a>' : '</button>');
}
function unfinished(raw) {
  const saved = restore(raw);
  return saved && !['finish','correct','learn'].includes(saved.stage) ? saved : null;
}
function coverFact(progress, skip) {
  const unread = item => item.id!==skip && !progress.explored.includes(item.id) && !progress.solved.includes(item.id);
  return coverDeck.find(unread) || facts.find(item => item.title.endsWith('?') && unread(item)) ||
    facts.find(unread) || coverDeck.find(item => item.id!==skip);
}
function guideById(id) {
  const line=guides.get(id);
  return line ? {id:line.id,speaker:line.character,text:line.text} : undefined;
}

// Saved picks also determine what to read after a reload or a visit to the
// hint. Only announce a *new* placement when it was made on this screen.
export function gameNarration(item, {stage, mode, picks}, attempt) {
  const speaker=topicSpeakers[item.topic];
  if (stage==='finish') {
    const result=guideById(item.id+'-result');
    return mode==='time' ? replyBefore(speaker,'ordered',result) : result;
  }
  if (stage==='order') {
    if (picks.length===2) return replyBefore(speaker,'third');
    const prompt=guideById(item.id+(picks.length ? '-next' : ''));
    return attempt ? replyBefore(speaker,attempt.status==='retry'?'later':'second',prompt) : prompt;
  }
  if (stage==='interpret') return guideById(item.id+(picks.includes(1)?'-overreach':'-interpret'));
  const last=picks.at(-1);
  if (!caseReasons[item.id].tries[last]) return guideById(item.id);
  const hint=guideById(item.id+'-retry-'+last);
  // With only one button left, playing its text would give away the answer.
  if (picks.length!==1) return hint;
  const pair=guideById(item.id+'-remaining-'+last);
  return {...hint, text:hint.text+' '+pair.text, afterId:pair.id};
}

export function mountKnowledge(root, api) {
  const layout = createKnowledgeLayout();
  let progress=readKnowledge(), state=null, screen='hub', feedback='', pending=false, disposed=false;
  // A placement is playable immediately, even while another tab holds the save
  // lock. The hall must offer that same bookmark until the newest write finishes.
  let pendingBookmark = null, attempt;
  const bookmark = () => pendingBookmark ?? progress.resume;
  const history=restore(bookmark());
  const [path, id]=api.path || [];
  const go = (hash, push=false) => {
    if (location.hash !== hash) window.history[push?'pushState':'replaceState'](window.history.state,'',hash);
  };
  function start(mode,filter='all',target) {
    const salt=seed(), options=deck(mode,filter,salt,progress);
    const first=target || options.find(c=>mode==='cards' ? !progress.explored.includes(c.id) : !progress.proofs[c.id]?.length) || options[0];
    if (!first) { screen='empty'; state=null; return; }
    screen='play'; state=makeState(mode,filter,salt,first.id);
    if (firstGames[mode] && !options.some(item=>progress.proofs[item.id]?.length)) {
      // An explicit skip or a return to an active case must keep its place.
      const previous=restore(bookmark());
      if (previous?.mode===mode && previous.stage!=='finish') state=previous;
      else state.workshop='show';
    }
  }
  if (path==='resume' && history) {state=history; screen='play';}
  else if (path==='card' && facts.some(f=>f.id===id)) {
    if (history?.id===id) {state=history;screen='play';} else start('cards','all',byId.get(id));
  } else if (path==='favorites') start('cards','favorites');
  else if (firstGames[path] && (id === 'workshop' || variants[path].some(item => item.id === id))) {
    const item = id === 'workshop' ? variants[path][0] : byId.get(id);
    state = makeState(path,'all',seed(),item.id);
    if (id === 'workshop') state.workshop = 'show';
    screen = 'play';
  } else if (path==='explore' || path==='time' || path==='case') start(path==='explore'?'cards':path);
  const host = speaker => '<span class="kn-host" data-companion-area="'+homes[speaker]+'" data-companion-topic="knowledge"></span>';
  function hub(saved) {
    const featured=saved ? byId.get(saved.id) : coverFact(progress);
    const coverArt=exhibitArt(featured);
    const coverTitle=saved?.workshop ? firstGames[saved.mode].steps[saved.workshop].title : featured.title;
    const coverAction=saved ? button('resume','המשך המשחק ←','kn-cover-open') :
      button('cards','לחקור יחד ←','kn-cover-open','data-featured-id="'+escape(featured.id)+'"');
    const otherFacts=saved ? button('cards','לתגלית אחרת','kn-cover-other',
      'data-featured-id="'+escape(coverFact(progress,saved.id).id)+'"') : '';
    return '<div class="kn-hall"><header class="kn-house-head"><h1 tabindex="-1">בית הסקרנות</h1>'+
      button('favorites','♡ המדף שלי · '+progress.favorites.length,'kn-shelf')+'</header>'+
      '<section class="kn-cover" data-cover-id="'+escape(featured.id)+'" aria-labelledby="kn-cover-title">'+
      '<img class="kn-cover-art" src="'+coverArt+'" alt="">'+host('kepler')+
      '<div class="kn-cover-copy"><span class="kn-bookmark">'+escape(saved ? 'הסימנייה שלך · '+modeNames[saved.mode] : 'אולם התגליות · '+topics[featured.topic])+
      '</span><h2 id="kn-cover-title">'+escape(coverTitle)+'</h2><div class="kn-cover-actions">'+coverAction+otherFacts+'</div></div></section>'+
      '<div class="kn-wings"><section class="kn-wing kn-lab" aria-labelledby="kn-lab-title"><h2 id="kn-lab-title">חדר החקירות</h2><div class="kn-doors">'+
      bookshelfDoor({action:'time',title:'מכונת הזמן',task:'סדרי שלושה רגעים בזמן',art:'heritage'})+
      bookshelfDoor({action:'case',title:'בלשיות הראיות',task:'בחרי בדיקה וגלי מה אפשר להסיק',art:'invention'})+
      '</div></section><section class="kn-wing kn-stories" aria-labelledby="kn-stories-title"><h2 id="kn-stories-title">חדר הסיפורים</h2><div class="kn-doors">'+
      bookshelfDoor({href:'#knowledge/feelings',title:'מחליפות עדשה',task:'נסי לראות רגע מעוד זווית',art:'feelings'})+
      bookshelfDoor({href:'#knowledge/middot',title:'מה קרה אחר כך?',task:'בחרי לאן הסיפור ימשיך',art:'middot'})+
      '</div></section></div></div>';
  }
  function note() {
    const miss = attempt?.status === 'retry';
    return '<div class="kn-feedback" role="status" aria-live="polite" aria-atomic="true" data-tone="'+(miss?'retry':'ok')+'">'+
      (feedback ? '<span aria-hidden="true">'+(miss?'↻':'✓')+'</span>'+escape(feedback) : '')+'</div>';
  }
  function selectTopic() {
    return '<label class="kn-select">אוסף <select data-kn-filter><option value="all">כל הנושאים</option>'+
      '<optgroup label="איפה ננסה?">'+Object.entries(places).map(([key,name])=>'<option value="'+key+'" '+(state.filter===key?'selected':'')+'>'+name+'</option>').join('')+'</optgroup><optgroup label="נושאים">'+
      Object.entries(topics).map(([key,name])=>'<option value="'+key+'" '+(state.filter===key?'selected':'')+'>'+name+'</option>').join('')+
      '</optgroup>'+(state.filter==='favorites'?'<option value="favorites" selected>המדף שלי</option>':'')+'</select></label>';
  }
  function choices(options, selected = []) {
    return '<div class="kn-options">'+options.map(({label,i},position) => {
      const rank=selected.indexOf(i)+1;
      let attrs='data-n="'+i+'"';
      if (state.stage==='quiz') attrs+=' data-kn-option="'+(position+1)+'"';
      if (rank) {
        attrs+=' disabled';
        if (state.stage==='order') attrs+=' data-kn-position="'+rank+'" aria-label="'+escape('תחנה '+rank+' · '+label)+'"';
      }
      if ((rank && state.mode==='case') || (attempt?.status==='retry' && attempt.index===i))
        attrs+=' data-kn-revisit aria-label="'+escape('נסי בחירה אחרת · '+label)+'"';
      return button('answer',label,'kn-answer',attrs);
    }).join('')+'</div>';
  }
  function factView(f) {
    const favorite=progress.favorites.includes(f.id);
    const fav=button('favorite',favorite?'♥ שמורה':'♡ לשמור','kn-heart','aria-pressed="'+favorite+'" aria-label="'+(favorite?'הסרה מהמדף':'שמירה במדף')+'"');
    const choice=state.stage==='quiz', finished=['learn','correct'].includes(state.stage);
    let title=f.title, copy='', actions='', play='';
    if (state.stage==='intro') {
      const opened = progress.explored.includes(f.id), solved = progress.solved.includes(f.id);
      copy=opened ? 'נחזור לתגלית או ננסה את החידה?' : 'אפשר לקרוא מה גילינו או לנסות לפתור את החידה לבד.';
      actions=button('reveal',opened?'לקרוא שוב':'מה גילינו?','kn-primary')+button('quiz',solved?'לתרגל שוב':'ישר לחידה','kn-quiet');
    } else if (state.stage==='read') {
      copy=f.body; actions=button('quiz','לנסות את החידה','kn-primary')+(everyday[f.id]?button('try','לנסות '+places[everyday[f.id].place],'kn-quiet'):'');
    } else if (state.stage==='try' && everyday[f.id]) {
      copy=everyday[f.id].text;
      if (Object.hasOwn(places,state.filter) && !progress.explored.includes(f.id)) {
        actions=button('read-again','מה גילינו?','kn-primary')+button('quiz','ישר לחידה','kn-quiet');
      } else {
        title='לנסות '+places[everyday[f.id].place];
        actions=button('quiz','לנסות את החידה','kn-primary')+button('read-again','חזרה לתגלית','kn-quiet');
      }
    } else if (choice) {
      title=f.question;
      play=choices(f.answers.map((label,i)=>({label,i})));
      actions=button('read-again','להציץ בתגלית','kn-quiet');
    } else if (finished) {
      const hit=state.stage==='correct';
      title=hit?'נכון! פיצחת את החידה':'התשובה לא נכונה הפעם';
      play=(!hit && f.answers[state.picks[0]] ? '<div class="kn-compared"><b>בחרת</b> '+escape(f.answers[state.picks[0]])+'</div>' : '')+
        '<div class="kn-result-answer"><b>'+(hit?'✓ בחרת':'התשובה הנכונה')+'</b> '+escape(f.answers[f.correct])+'</div>'+
        '<p>'+escape(f.why)+'</p>';
      const loop=state.filter==='favorites' && progress.favorites.length===1 && favorite;
      actions=hit ? button('next',loop?'להתחלה':'לתגלית הבאה ←','kn-primary') : button('quiz','לנסות שוב','kn-primary');
      actions+=button('read-again','חזרה לתגלית','kn-quiet');
    }
    return {title,copy,play,actions,pin:fav,narration:state.stage==='intro'?guideById('knowledge-explore'):state.stage==='try'?{id:'try-'+f.id,speaker:topicSpeakers[f.topic],text:copy}:
      finished?replyBefore(topicSpeakers[f.topic],state.stage==='correct'?'right':'miss',knowledgeNarration(f,'why')):knowledgeNarration(f,choice?'quiz':'know')};
  }
  function workshopView() {
    const game=firstGames[state.mode], step=game.steps[state.workshop];
    const options=step.choices ? '<div class="kn-options">'+step.choices.map((label,i)=>
      button('demo-pick',label,'kn-answer','data-n="'+i+'"')).join('')+'</div>' : '';
    return {title:step.title,copy:step.copy,play:options,
      actions:step.action ? button('demo-next',step.action,'kn-primary') : '',
      narration:guideById('knowledge-first-'+state.mode+'-'+state.workshop),
      table:firstTable(step.scene, state.workshop)};
  }
  function gameView(item) {
    if (state.workshop) return workshopView();
    if (state.clue) return {title:'רמז ל'+modeNames[state.mode],copy:gameClues[item.id],
      actions:button('clue-back','בחזרה לחידה','kn-primary')+button('demo-again','לשחק בדוגמה','kn-quiet'),narration:guideById(item.id+'-clue')};
    const end=state.stage==='finish';
    let title=item.title, copy='', play='', actions='', lead='';
    const narration=gameNarration(item,state,attempt);
    const investigating=state.stage==='investigate';
    const timeline=state.mode==='time';
    const reason=caseReasons[item.id];
    if (end) {
      title=timeline?'נכון! כל האירועים במקום':'נכון! המסקנה מתאימה לראיות';
      if (timeline) {
        copy=item.why;
      } else {
        play='<div class="kn-result-answer">'+escape(item.inference)+'</div><p>'+escape(reason.whyClaim)+'</p>'+
          '<p class="kn-look-again">'+escape(item.why)+'</p>';
      }
      actions='<middot-invitation data-mid-slot="thinking" data-mid-context="explore" data-mid-return="#knowledge"></middot-invitation>';
    } else if (timeline) {
      copy=item.prompt;
      play='<p class="kn-prompt">'+['מה קרה קודם? בחרי את האירוע הראשון.','מה קרה מיד אחר כך?','מה קרה בסוף?'][state.picks.length]+'</p>'+
        choices(gameOptions(item,'order'),state.picks);
    } else {
      const last = state.picks.at(-1);
      const retry = investigating ? reason.tries[last] : last===1 ? reason.overreach : null;
      if(retry) {
        feedback='עוד לא. '+retry+' נסי שוב.';
        attempt={status:'retry',index:last};
      }
      title=investigating?item.question:'מה אפשר להסיק ממה שראינו?';
      const step=investigating?'שלב 1 מתוך 2 · בוחרות בדיקה':'שלב 2 מתוך 2 · מסיקות מסקנה';
      lead='<div class="kn-case-step">'+step+'</div>';
      if (!investigating && !retry) lead+='<div class="kn-test-receipt"><strong>✓ בחרת בדיקה מתאימה!</strong> '+escape(reason.whyTest)+'</div>';
      lead+='<blockquote class="kn-evidence"><strong>'+(investigating?'התעלומה':'מתוך יומן החקירה')+'</strong><p>'+
        (investigating?escape(item.story):'״'+escape(item.observation)+'״')+'</p></blockquote>';
      play=choices(gameOptions(item,state.stage),state.picks);
    }
    return {title,copy,play,lead,actions,pin:'',table:trailTable(state.mode,item,state.stage,state.picks),narration};
  }
  function visibleStage() {
    if (screen!=='play') return screen;
    if (state.workshop) return 'first-'+({hit:'observe',miss:'observe'}[state.workshop] || state.workshop);
    return state.clue ? 'clue' : state.stage;
  }
  function render(focus=false) {
    if (disposed) return;
    let body, reading;
    if (screen==='hub') {
      const saved=unfinished(bookmark());
      body=hub(saved);reading=guideById(saved ? 'knowledge-return' : 'knowledge');
    }
    else if (screen==='empty') {
      body='<section class="kn-empty"><h1 tabindex="-1">המדף שלי</h1><p>לב ליד תגלית שומר אותה כאן. מה תרצי לחקור קודם?</p>'+button('cards','לבחירת תגלית','kn-primary')+button('hub','לבית הסקרנות','kn-quiet')+'</section>';
      reading=guideById('knowledge-shelf');
    } else {
      const item=byId.get(state.id), speaker=topicSpeakers[item.topic];
      const {title,copy,play,lead,actions,pin,narration,table}=state.mode==='cards' ? factView(item) : gameView(item);
      reading=narration;
      const sub=state.mode==='cards'?topics[item.topic]:item.title;
      // Short phones keep the full scene a tap away. Taller ones have room
      // to put the actual specimen and labels right beside the observation.
      const specimen=table && !state.workshop && !state.clue && state.mode==='case'
        ? '<div class="kn-specimen" hidden aria-hidden="true"></div>' : '';
      const eligible = state.mode==='cards' ? !progress.solved.includes(item.id) : !progress.proofs[item.id]?.length;
      const earning = state.stage==='intro' && !progress.explored.includes(item.id) ? 'כוכב בקריאה ראשונה' :
        eligible && state.stage==='quiz' ? 'שני כוכבים על פתרון ראשון' : eligible && ['order','investigate','interpret'].includes(state.stage) ? 'שלושה כוכבים על השלמה ראשונה' : '';
      body='<div class="kn-bar">'+button('hub','בית הסקרנות','kn-back')+
        (state.mode==='cards' ? selectTopic() : '<b>'+modeNames[state.mode]+'</b>')+
        (table && !state.workshop ? button('view-trail', state.mode==='time' ? 'רצף האירועים' : 'לוח הראיות',
          'kn-trail-toggle kn-quiet','aria-expanded="false" aria-controls="kn-trail"') : '')+
        (state.mode!=='cards' && !state.workshop && !state.clue && state.stage!=='finish' ?
          button('clue','רמז','kn-quiet') : '')+(pin||'')+'</div>'+
        '<div class="kn-exhibit">'+(table || '<aside class="kn-plate"><img src="'+exhibitArt(item)+'" alt=""><div><span>'+escape(sub)+'</span><small>'+names[speaker]+'</small></div>'+
        (['intro','read','finish','correct','learn'].includes(state.stage)?host(speaker):'')+'</aside>')+
        '<section class="kn-paper" aria-label="'+escape(title)+'">'+specimen+'<div class="kn-window"><div class="kn-passage">'+(lead||'')+'<h1 tabindex="-1">'+escape(title)+'</h1>'+
        (copy?'<p>'+escape(copy)+'</p>':'')+(play||'')+'</div></div>'+
        '<nav class="kn-page-nav" aria-label="עמודי התרגיל" hidden><button type="button" data-kn-page="-1" aria-label="לעמוד הקודם בתרגיל">→ הקודם</button><small role="status"></small><button type="button" data-kn-page="1" aria-label="לעמוד הבא בתרגיל">המשך ←</button></nav>'+
        note()+(actions?'<div class="kn-controls">'+actions+'</div>':'')+'</section></div>'+
        '<nav class="kn-footer" aria-label="ניווט במשחק">'+(state.workshop ?
          '<span class="kn-demo-caption">'+firstGames[state.mode].name+'</span>'+
          (canReplayWorkshop(state.mode,state.workshop) ? button('replay-scene','↻ שוב','kn-replay kn-quiet','aria-label="הצגה חוזרת של ההדגמה"') : '')+
          button('demo-skip','ישר למשחק ←','kn-quiet') :
          link('#log/stars',earning||'יומן הכוכבים')+(table && state.stage==='finish' ? host(speaker) : '')+
          (state.stage==='correct'?'':button('next', ['learn','finish','read'].includes(state.stage)?'הבאה ←':'דלגי להבא ←','kn-next')))+'</nav>';
    }
    const attrs=screen==='play' ? ' data-kn-id="'+escape(state.id)+'" data-kn-mode="'+escape(state.mode)+'"' : '';
    root.innerHTML='<div class="kn-room" data-stage="'+visibleStage()+'"'+attrs+'>'+body+'</div>';
    const spare=root.querySelector('.kn-specimen');
    if(spare) {
      // Clone the drawing instructions only. Copying the existing canvas
      // would keep its dimensions but lose its painted pixels.
      const scene=root.querySelector('.kn-trail-specimen kn-trail-drawing');
      spare.append(scene.cloneNode(false),root.querySelector('.kn-trail-keys').cloneNode(true));
    }
    layout.attach(root.firstElementChild);
    if (reading) api.setNarration(reading);
    if (focus) root.querySelector('h1')?.focus({preventScroll:true});
  }
  async function persist(change={}) {
    if (!state) return;
    const resume = {...state,picks:[...state.picks]};
    pendingBookmark = resume;
    const result=await recordKnowledge(state.id,{...change,resume});
    progress=result;
    if (pendingBookmark === resume) pendingBookmark = null;
    if (result.awarded) feedback=result.awarded===1?'נוסף כוכב ליומן שלך.':'נוספו '+result.awarded+' כוכבים ליומן שלך.';
  }
  async function placeTimelineEvent(number) {
    const run=state;
    if (!Number.isInteger(number) || number<0 || number>=3 || run.picks.includes(number)) return;
    if (number===run.picks.length) {
      run.picks.push(number);
      attempt={status:'placed',index:number};
      feedback=number===0?'נכון! זו ההתחלה.':'נכון! זה האירוע השני.';
    } else {
      run.misses++;
      attempt={status:'retry',index:number};
      feedback='עוד לא. זה קורה בהמשך. מה צריך לקרות קודם?';
    }
    const complete=run.picks.length===3;
    if (complete) {
      run.stage='finish';
      pending=true;
      feedback='';
    }
    try {
      // Capture each prefix as it is played, before the account's Web Lock.
      // Its FIFO writes keep the snapshot and the final proof in order even
      // when another tab is saving. Each accepted placement is usable at once.
      const writing=persist(complete ? {proof:'timeline'} : {});
      if (!complete) {
        render();
        root.querySelector('[data-kn=answer]:not(:disabled)')?.focus({preventScroll:true});
      }
      await writing;
      if (complete && !disposed && state===run) render(true);
    } finally {
      if (complete) pending=false;
    }
  }
  function advance() {
    const list=deck(state.mode,state.filter,state.seed,progress);
    if (!list.length) {state=null;screen='empty';return;}
    const i=list.findIndex(item=>item.id===state.id);
    state=makeState(state.mode,state.filter,state.seed,list[(i+1)%list.length].id);
  }
  async function act(action,number,featuredId) {
    feedback='';attempt=undefined;
    if (action==='hub') {state=null;screen='hub';go('#knowledge');return;}
    if (action==='resume') {state=restore(bookmark()); if(state){screen='play';go('#knowledge/resume',true);}return;}
    if (['cards','case','time','favorites'].includes(action)) {
      start(action==='favorites'?'cards':action,action==='favorites'?'favorites':'all',
        action==='cards' && featuredId ? byId.get(featuredId) : null);
      go(screen==='empty'?'#knowledge/favorites':'#knowledge/resume',true);
      return persist();
    }
    if (!state) return;
    const item=byId.get(state.id);
    if (state.workshop) {
      state.workshop = action==='demo-skip' ? null : nextFirstStep(state.mode,state.workshop,action,number);
      return persist();
    }
    if (action==='clue' && gameClues[item.id] && state.stage!=='finish') {state.clue=true;return persist();}
    if (action==='demo-again' && state.clue) {state.clue=false;state.workshop='show';return persist();}
    if (action==='clue-back') {state.clue=false;return persist();}
    if (action==='next') {advance();return persist();}
    if (state.clue) return;
    if (action==='favorite') return persist({favorite:!progress.favorites.includes(item.id)});
    if (action==='reveal' && state.stage==='intro') {state.stage='read';return persist({explored:true});}
    if(action==='try' && state.stage==='read' && everyday[item.id]) {state.stage='try';return persist();}
    if(action==='read-again' && ['try','quiz','learn','correct'].includes(state.stage)) {state.stage='read';return persist({explored:true});}
    if (action==='quiz' && ['intro','read','try','learn'].includes(state.stage)) {state.picks=[];state.stage='quiz';return persist();}
    if (action!=='answer' || !Number.isInteger(number)) return;
    if (state.stage==='quiz') {
      if(!item.answers[number]) return;
      state.picks=[number];
      const right=number===item.correct;
      state.stage=right?'correct':'learn';return persist({solved:right});
    }
    if (!['investigate','interpret'].includes(state.stage) || state.picks.includes(number)) return;
    const correct=state.stage==='investigate'?item.correct:0;
    if (number!==correct) {
      state.misses++;
      state.picks.push(number);
      return persist();
    }
    if (state.stage==='investigate') {state.stage='interpret';state.picks=[];return persist();}
    state.stage='finish';return persist({proof:'case'});
  }
  async function handle(event) {
    const target=event.target.closest('button[data-kn],select[data-kn-filter]');
    if (!target || pending || disposed || (event.type==='change')!==(target.tagName==='SELECT')) return;
    const isFilter=target.tagName==='SELECT', action=target.dataset.kn;
    if (action==='replay-scene' && state?.workshop) {
      const scene = firstGames[state.mode].steps[state.workshop].scene;
      const table = root.querySelector('[data-first-table]');
      if (table) table.outerHTML = firstTable(scene,state.workshop);
      return;
    }
    if (action==='view-trail') {
      const room = target.closest('.kn-room');
      const open = room.toggleAttribute('data-view-trail');
      target.setAttribute('aria-expanded', String(open));
      target.textContent = open ? (state.stage === 'finish' ? 'חזרה לתוצאה' : 'חזרה לשאלה') : state.mode === 'time' ? 'רצף האירועים' : 'לוח הראיות';
      return;
    }
    if (action==='answer' && state?.stage==='order' && !state.workshop && !state.clue)
      return placeTimelineEvent(Number(target.dataset.n));
    pending=true;
    try {
      if (isFilter) {feedback='';attempt=undefined;start('cards',target.value);await persist();}
      else await act(action,Number(target.dataset.n),target.dataset.featuredId);
      if (!disposed) {
        render(!['favorite','answer'].includes(action) || ['learn','correct','finish','interpret'].includes(state?.stage));
        if (action==='favorite') root.querySelector('[data-kn=favorite]')?.focus({preventScroll:true});
        else if (action==='answer' && !['learn','correct','finish','interpret'].includes(state?.stage))
          root.querySelector('[data-kn=answer]:not(:disabled)')?.focus({preventScroll:true});
      }
    } finally {pending=false;}
  }
  root.addEventListener('click',handle);root.addEventListener('change',handle);
  if (state && path!=='resume') {
    go('#knowledge/resume');
    persist().catch(() => {});
  }
  render();
  function dispose() {disposed=true;layout.destroy();root.removeEventListener('click',handle);root.removeEventListener('change',handle);}
  dispose.refreshProgress=()=>{
    progress=readKnowledge();
    // Keep the active demonstration and keyboard focus when a cloud save arrives.
    if (!pending && !state?.workshop && !root.querySelector('.kn-room[data-view-trail]')) render();
  };
  return dispose;
}
