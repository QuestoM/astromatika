import { replyBefore } from './answer-voices.js';
import { caseReasons } from './knowledge-reasons.js';
import { facts } from './knowledge-bank.js';
import { everyday, places } from './knowledge-everyday.js';
import { topics } from './knowledge-meta.js';
import { cases, timelines, gameOptions, knowledgeGuideLines } from './knowledge-games.js';
import { knowledgeNarration, topicSpeakers } from './knowledge-narration.js';
import { readKnowledge, recordKnowledge } from './knowledge-progress.js';
import { firstGames, gameClues, knowledgeFirstVoiceLines, firstTable, nextFirstStep, canReplayWorkshop } from './knowledge-first.js';
import { fieldNote, trailSample, trailTable } from './knowledge-trail-art.js';
import { createKnowledgeLayout } from './knowledge-layout.js';
import { escapeHtml as escape, prose } from './knowledge-prose.js';
import { restPointer } from './knowledge-style.js';
import { prepareDoors, thrifty } from './knowledge-doors.js';

const byId = new Map([...facts, ...cases, ...timelines].map(item => [item.id, item]));
const guides = new Map([...knowledgeGuideLines,...knowledgeFirstVoiceLines].map(line => [line.id, line]));
const homes = { luma:'classroom', nitza:'physics', lyra:'astronomy', roni:'skills', kepler:'thinking', pip:'english' };
const names = { luma:'לומה', nitza:'ניצה', lyra:'לירה', roni:'רוני', kepler:'קפלר', pip:'פיפ' };
const button = (action, text, cls = '', extra = '') => '<button type="button" class="' + cls + '" data-kn="' + action + '" ' + extra + '>' + escape(text) + '</button>';
const link = (href,text) => '<a class="kn-link" href="'+escape(href)+'">'+escape(text)+'</a>';
const topicArt = topic => './assets/knowledge/' + topic + '.webp';
const exhibitArt = item => topicArt(item.id==='nat-gecko-feet' ? 'gecko-cover' : item.topic);
const variants = { cards:facts, time:timelines, case:cases };
const modeNames = { cards:'אולם התגליות', time:'מכונת הזמן', case:'בלשיות הראיות' };
const trailNames = { time:'רצף האירועים', case:'לוח הראיות' };
const onward = { cards:'לתגלית הבאה ←', time:'למסע הבא ←', case:'לתיק הבא ←' };
const firstStage = { cards:'intro', time:'order', case:'investigate' };
const validStages = { cards:['intro','read','try','quiz','correct','learn'], time:['order','finish'], case:['investigate','interpret','finish'] };
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const pageNav = '<nav class="kn-page-nav" aria-label="עמודי התרגיל" hidden><button type="button" data-kn-page="-1" aria-label="לעמוד הקודם בתרגיל">→ הקודם</button><small role="status"></small><button type="button" data-kn-page="1" aria-label="לעמוד הבא בתרגיל">המשך ←</button></nav>';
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
    clue:!!gameClues[raw.id] && raw.clue===true,
    // A solution that was on the screen stays known after a break.
    misses:Math.max(raw.stage==='learn' ? 2 : 0, Number(raw.misses)||0),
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
  let progress=readKnowledge(), state=null, screen='hub', notice=null, pending=false, disposed=false;
  // A placement is playable immediately, even while another tab holds the save
  // lock. The hall must offer that same bookmark until the newest write finishes.
  let pendingBookmark = null, attempt;
  // A riddle whose solution she saw returns after three other discoveries, so
  // the next answer can be her own. The list lasts for this visit only.
  const later = [];
  let place = null;
  const bookmark = () => pendingBookmark ?? progress.resume;
  const history=restore(bookmark());
  const [path, id]=api.path || [];
  const go = (hash, push=false) => {
    if (location.hash !== hash) window.history[push?'pushState':'replaceState'](window.history.state,'',hash);
  };
  function start(mode,filter='all',target) {
    place=null;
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
  // Everything she marked with a heart, in one place. A shelf is only looked at,
  // so the game she left keeps its bookmark.
  let lastBook;
  const onShelf = () => progress.favorites.map(id=>byId.get(id)).filter(Boolean);
  function openShelf(book=state?.id) {
    lastBook=book;
    state=null;
    screen=onShelf().length ? 'shelf' : 'empty';
  }
  if (path==='resume' && history) {state=history; screen='play';}
  else if (path==='card' && facts.some(f=>f.id===id)) {
    if (history?.id===id) {state=history;screen='play';} else start('cards','all',byId.get(id));
  } else if (path==='favorites') openShelf(history?.filter==='favorites' ? history.id : undefined);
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
      button('favorites','♡ המדף שלי · '+onShelf().length,'kn-shelf')+'</header>'+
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
  function shelf(books) {
    return '<div class="kn-bar">'+button('hub','בית הסקרנות','kn-back')+'</div><section class="kn-paper kn-saved"><div class="kn-window"><div class="kn-passage">'+
      '<h1 tabindex="-1">המדף שלי</h1><p>'+escape(guides.get('knowledge-shelf').text)+'</p>'+
      books.map(item=>'<button type="button" class="kn-book" data-kn="book" data-n="'+item.id+'" data-book="'+item.id+'">'+
        '<img src="'+exhibitArt(item)+'" alt=""><span><small>'+escape(topics[item.topic])+(progress.solved.includes(item.id)?' <b>✓ פתרת</b>':'')+'</small>'+
        '<strong>'+prose(item.title)+'</strong></span></button>').join('')+
      '</div></div>'+pageNav+'</section>';
  }
  const say = (text, tone='ok') => { notice={text,tone}; };
  function note() {
    const {text,tone}=notice ?? {text:'',tone:'ok'};
    return '<div class="kn-feedback" role="status" aria-live="polite" aria-atomic="true" data-tone="'+tone+'">'+
      (text ? '<span aria-hidden="true">'+(tone==='ok'?'✓':'↻')+'</span><p>'+prose(text)+'</p>' : '')+'</div>';
  }
  function selectTopic() {
    return '<label class="kn-select">אוסף <select data-kn-filter><option value="all">כל הנושאים</option>'+
      '<optgroup label="איפה ננסה?">'+Object.entries(places).map(([key,name])=>'<option value="'+key+'" '+(state.filter===key?'selected':'')+'>'+name+'</option>').join('')+'</optgroup><optgroup label="נושאים">'+
      Object.entries(topics).map(([key,name])=>'<option value="'+key+'" '+(state.filter===key?'selected':'')+'>'+name+'</option>').join('')+
      '</optgroup>'+(state.filter==='favorites'?'<option value="favorites" selected>המדף שלי</option>':'')+'</select></label>';
  }
  // With one discovery on the shelf, the way onward leads to a new one.
  const onlyBook = () => state.filter==='favorites' && onShelf().length===1 && onShelf()[0].id===state.id;
  const newDiscovery = 'לתגלית חדשה ←';
  const discovery = f => '<div class="kn-found"><strong>מתוך התגלית</strong><p>'+prose(f.body)+'</p></div>';
  // The solution has been on the screen, so an answer to this card is practice.
  const practised = () => state?.mode==='cards' && state.misses>1;
  function choices(options, selected = []) {
    return '<div class="kn-options">'+options.map(({label,i},position) => {
      const rank=selected.indexOf(i)+1;
      let attrs='data-n="'+i+'"';
      if (state.stage==='quiz') attrs+=' data-kn-option="'+(position+1)+'"';
      if (rank) {
        attrs+=' disabled';
        if (state.stage==='order') attrs+=' data-kn-position="'+rank+'" aria-label="'+escape('תחנה '+rank+' · '+label)+'"';
      }
      if ((rank && state.mode!=='time') || (attempt?.status==='retry' && attempt.index===i))
        attrs+=' data-kn-revisit aria-label="'+escape('נסי בחירה אחרת · '+label)+'"';
      return button('answer',label,'kn-answer',attrs);
    }).join('')+'</div>';
  }
  function factView(f) {
    const favorite=progress.favorites.includes(f.id);
    const fav=button('favorite',favorite?'♥ שמורה':'♡ לשמור','kn-heart','aria-pressed="'+favorite+'" aria-label="'+(favorite?'הסרה מהמדף':'שמירה במדף')+'"');
    const choice=state.stage==='quiz', finished=['learn','correct'].includes(state.stage);
    const speaker=topicSpeakers[f.topic], missed=choice && state.picks.length>0;
    let title=f.title, copy='', actions='', play='', lead='';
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
      if (place && !missed) lead='<div class="kn-again">↻ החידה חזרה אלייך</div>';
      if (missed) {
        // The discovery opens on the picture, or on a page before the question where
        // the window is too small for both. The solution stays hidden while she can
        // still work it out.
        lead=discovery(f);
        attempt={status:'retry',index:state.picks.at(-1)};
        say('עוד לא. קראי את התגלית ונסי שוב.','retry');
      } else actions=button('read-again','להציץ בתגלית','kn-quiet');
      play=choices(f.answers.map((label,i)=>({label,i})),state.picks);
    } else if (finished) {
      const hit=state.stage==='correct';
      title=hit?(practised()?'נכון! זכרת את התשובה':'נכון! פיצחת את החידה'):'התשובה לא נכונה הפעם';
      const picked=f.answers[state.picks.at(-1)];
      play=(!hit && picked ? '<div class="kn-compared"><b>בחרת</b> '+escape(picked)+'</div>' : '')+
        '<div class="kn-result-answer"><b>'+(hit?'✓ בחרת':'התשובה הנכונה')+'</b> '+escape(f.answers[f.correct])+'</div>'+
        '<p>'+prose(f.why)+'</p>';
      actions=(onlyBook() ? button('cards',newDiscovery,'kn-primary') : button('next',onward.cards,'kn-primary'))+
        (hit ? button('read-again','חזרה לתגלית','kn-quiet') : button('quiz','לענות שוב','kn-quiet'));
    }
    const narration=state.stage==='intro' ? guideById('knowledge-explore') :
      state.stage==='try' ? {id:'try-'+f.id,speaker,text:copy} :
      finished ? replyBefore(speaker,state.stage==='correct'?'right':'miss',knowledgeNarration(f,'why')) :
      missed ? replyBefore(speaker,'again',knowledgeNarration(f,'know')) : knowledgeNarration(f,choice?'quiz':'know');
    return {title,copy,play,lead,actions,pin:fav,narration,found:missed};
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
    const table=trailTable(state.mode,item,state.stage,state.picks);
    if (state.clue) return {title:'רמז ל'+modeNames[state.mode],copy:gameClues[item.id],table,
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
        play='<div class="kn-result-answer">'+escape(item.inference)+'</div><p>'+prose(reason.whyClaim)+'</p>'+
          '<p class="kn-look-again">'+prose(item.why)+'</p>';
      }
      actions=button('next',onward[state.mode],'kn-primary')+'<middot-invitation data-mid-slot="thinking" data-mid-context="explore" data-mid-return="#knowledge"></middot-invitation>';
    } else if (timeline) {
      copy=item.prompt;
      play='<p class="kn-prompt">'+['מה קרה קודם? בחרי את האירוע הראשון.','מה קרה מיד אחר כך?','מה קרה בסוף?'][state.picks.length]+'</p>'+
        choices(gameOptions(item,'order'),state.picks);
    } else {
      const last = state.picks.at(-1);
      const retry = investigating ? reason.tries[last] : last===1 ? reason.overreach : null;
      if(retry) {
        say('עוד לא. '+retry+' נסי שוב.','retry');
        attempt={status:'retry',index:last};
      }
      title=investigating?item.question:'מה אפשר להסיק ממה שראינו?';
      const step=investigating?'שלב 1 מתוך 2 · בוחרות בדיקה':'שלב 2 מתוך 2 · מסיקות מסקנה';
      lead='<div class="kn-case-step">'+step+'</div>';
      if (!investigating && !retry) lead+='<div class="kn-test-receipt"><strong>✓ בחרת בדיקה מתאימה!</strong> '+escape(reason.whyTest)+'</div>';
      lead+=fieldNote(item,state.stage);
      play=choices(gameOptions(item,state.stage),state.picks);
    }
    return {title,copy,play,lead,actions,table,narration};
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
    else if (screen==='shelf') {
      body=shelf(onShelf());reading=guideById('knowledge-shelf');
    }
    else if (screen==='empty') {
      body='<div class="kn-bar">'+button('hub','בית הסקרנות','kn-back')+'</div><div class="kn-exhibit kn-empty">'+
        '<aside class="kn-plate"><img src="'+topicArt('patterns')+'" alt=""></aside><section class="kn-paper"><h1 tabindex="-1">המדף שלי</h1>'+
        '<p>לב ליד תגלית שומר אותה כאן. מה תרצי לחקור קודם?</p><div class="kn-controls">'+button('cards','לבחירת תגלית','kn-primary')+'</div></section></div>';
      reading=guideById('knowledge-shelf');
    } else {
      const item=byId.get(state.id), speaker=topicSpeakers[item.topic];
      const {title,copy,play,lead,actions,pin,narration,table,found}=state.mode==='cards' ? factView(item) : gameView(item);
      reading=narration;
      const game=state.mode!=='cards' && !state.workshop, over=state.stage==='finish';
      const eligible = state.mode==='cards' ? !progress.solved.includes(item.id) && !practised() : !progress.proofs[item.id]?.length;
      const earning = state.stage==='intro' && !progress.explored.includes(item.id) ? 'כוכב בקריאה ראשונה' :
        eligible && state.stage==='quiz' ? 'שני כוכבים על פתרון ראשון' : eligible && ['order','investigate','interpret'].includes(state.stage) ? 'שלושה כוכבים על השלמה ראשונה' : '';
      const picture='<img src="'+exhibitArt(item)+'" alt="">';
      const plate=found ? '<aside class="kn-plate" data-open>'+picture+discovery(item)+'</aside>' :
        '<aside class="kn-plate">'+picture+'<div><span>'+escape(topics[item.topic])+'</span><small>'+names[speaker]+'</small></div>'+
        (['intro','read','correct','learn'].includes(state.stage)?host(speaker):'')+'</aside>';
      body='<div class="kn-bar">'+(state.filter==='favorites' ? button('favorites','→ למדף שלי','kn-back') : button('hub','בית הסקרנות','kn-back'))+
        (state.mode==='cards' ? selectTopic() : '<b>'+modeNames[state.mode]+'</b>')+
        (game ? button('view-trail',trailNames[state.mode],'kn-trail-toggle kn-quiet','aria-expanded="false" aria-controls="kn-trail"') : '')+
        (game && !state.clue && !over ? button('clue','רמז','kn-quiet') : '')+(pin||'')+'</div>'+
        '<div class="kn-exhibit">'+(table || plate)+
        '<section class="kn-paper" aria-label="'+escape(title)+'">'+
        (game ? '<div class="kn-specimen" hidden aria-hidden="true">'+trailSample(state.mode,item,state.stage,state.picks)+'</div>' : '')+
        '<div class="kn-window"><div class="kn-passage">'+(lead||'')+'<h1 tabindex="-1">'+escape(title)+'</h1>'+
        (copy?'<p>'+prose(copy)+'</p>':'')+(play||'')+'</div></div>'+pageNav+note()+(actions?'<div class="kn-controls">'+actions+'</div>':'')+'</section></div>'+
        '<nav class="kn-footer" aria-label="ניווט במשחק">'+(state.workshop ?
          '<span class="kn-demo-caption">'+firstGames[state.mode].name+'</span>'+
          (canReplayWorkshop(state.mode,state.workshop) ? button('replay-scene','↻ שוב','kn-replay kn-quiet','aria-label="הצגה חוזרת של ההדגמה"') : '')+
          button('demo-skip','ישר למשחק ←','kn-quiet') :
          link('#log/stars',earning||'יומן הכוכבים')+(game && over ? host(speaker) : '')+
          // After an answer, the way onward is the main action on the sheet.
          (over || ['correct','learn'].includes(state.stage) ? '' : onlyBook() ? button('cards',newDiscovery,'kn-next') :
            button('next',state.stage==='read'?'הבאה ←':'דלגי להבא ←','kn-next')))+'</nav>';
    }
    const attrs=screen==='play' ? ' data-kn-id="'+escape(state.id)+'" data-kn-mode="'+escape(state.mode)+'"' :
      screen==='shelf' && onShelf().length<7 ? ' data-few="'+[2,4,6].find(most=>onShelf().length<=most)+'"' : '';
    root.innerHTML='<div class="kn-room" data-stage="'+visibleStage()+'"'+attrs+'>'+body+'</div>';
    layout.attach(root.firstElementChild);
    // The shelf opens at the discovery she has just put back.
    const book=screen==='shelf' && lastBook && '[data-book="'+lastBook+'"]';
    if (book) layout.show(book);
    lastBook=undefined;
    prepareNext();
    if (reading) api.setNarration(reading);
    if (focus) ((book && root.querySelector(book)) || root.querySelector('h1'))?.focus({preventScroll:true});
  }
  // On a small screen the answers may wait on the next page.
  function focusAnswer() {
    (root.querySelector('[data-kn=answer]:enabled') ?? root.querySelector('.kn-page-nav:not([hidden]) button:enabled'))
      ?.focus({preventScroll:true});
  }
  async function persist(change={}) {
    if (!state) return;
    const resume = {...state,picks:[...state.picks]};
    pendingBookmark = resume;
    const result=await recordKnowledge(state.id,{...change,resume});
    progress=result;
    if (pendingBookmark === resume) pendingBookmark = null;
    if (result.awarded) say(result.awarded===1?'נוסף כוכב ליומן שלך.':'נוספו '+result.awarded+' כוכבים ליומן שלך.');
  }
  async function placeTimelineEvent(number) {
    const run=state;
    if (!Number.isInteger(number) || number<0 || number>=3 || run.picks.includes(number)) return;
    if (number===run.picks.length) {
      run.picks.push(number);
      attempt={status:'placed',index:number};
      say(number===0?'נכון! זו ההתחלה.':'נכון! זה האירוע השני.');
    } else {
      run.misses++;
      attempt={status:'retry',index:number};
      say('עוד לא. זה קורה בהמשך. מה צריך לקרות קודם?','retry');
    }
    const complete=run.picks.length===3;
    if (complete) {
      run.stage='finish';
      pending=true;
      notice=null;
    }
    try {
      // Capture each prefix as it is played, before the account's Web Lock.
      // Its FIFO writes keep the snapshot and the final proof in order even
      // when another tab is saving. Each accepted placement is usable at once.
      const writing=persist(complete ? {proof:'timeline'} : {});
      if (!complete) {
        render();
        focusAnswer();
      }
      await writing;
      if (complete && !disposed && state===run) render(true);
    } finally {
      if (complete) pending=false;
    }
  }
  function following() {
    const list=deck(state.mode,state.filter,state.seed,progress);
    return list[(list.findIndex(item=>item.id===(place || state.id))+1)%list.length];
  }
  function advance() {
    const next=following();
    if (!next) {state=null;screen='empty';return;}
    if (state.mode==='cards') {
      for (const riddle of later) riddle.wait--;
      const inDeck=new Set(deck('cards',state.filter,state.seed,progress).map(item=>item.id));
      const due=later.findIndex(({id,wait})=>wait<0 && id!==state.id && inDeck.has(id));
      if (due>=0) {
        // The deck waits where it was while the riddle has its turn.
        place ??= state.id;
        state={...makeState('cards',state.filter,state.seed,later.splice(due,1)[0].id),stage:'quiz'};
        return;
      }
    }
    place=null;
    state=makeState(state.mode,state.filter,state.seed,next.id);
  }
  function comesBack(item) {
    if (progress.solved.includes(item.id) || deck('cards',state.filter,state.seed,progress).length<5) return false;
    if (!later.some(riddle=>riddle.id===item.id)) later.push({id:item.id,wait:3});
    return true;
  }
  // The next discovery opens with its picture already here.
  const drawn=new Set();
  function prepareNext() {
    if (screen!=='play' || state.workshop || state.mode==='case' || thrifty()) return;
    const art=exhibitArt(following() ?? byId.get(state.id));
    if (drawn.has(art)) return;
    drawn.add(art);
    new Image().src=art;
  }
  async function act(action,number,book) {
    notice=null;attempt=undefined;
    if (action==='hub') {state=null;screen='hub';go('#knowledge');return;}
    if (action==='resume') {state=restore(bookmark()); if(state){screen='play';go('#knowledge/resume',true);}return;}
    if (action==='favorites') {openShelf();go('#knowledge/favorites',true);return;}
    if (['cards','case','time','book'].includes(action)) {
      if (action==='book') start('cards','favorites',byId.get(book));
      else start(action,'all',action==='cards' && book ? byId.get(book) : null);
      go('#knowledge/resume',true);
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
      if (!item.answers[number] || state.picks.includes(number)) return;
      if (number===item.correct) {
        const own=!practised();
        state.picks=[number];
        state.stage='correct';
        await persist({solved:own});
        if (!own && !progress.solved.includes(item.id))
          say('כבר ראית את התשובה, אז זה היה תרגול.'+(comesBack(item) ? ' החידה תחזור אלייך.' : ''),'later');
        return;
      }
      state.misses++;
      state.picks.push(number);
      if (practised()) {
        state.stage='learn';
        if (comesBack(item)) say('החידה הזאת תחזור אלייך בעוד כמה תגליות.','later');
      }
      return persist();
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
      target.textContent = open ? (state.clue ? 'חזרה לרמז' : state.stage === 'finish' ? 'חזרה לתוצאה' : 'חזרה לשאלה') : trailNames[state.mode];
      return;
    }
    if (action==='answer' && state?.stage==='order' && !state.workshop && !state.clue)
      return placeTimelineEvent(Number(target.dataset.n));
    pending=true;
    try {
      if (isFilter) {notice=null;attempt=undefined;start('cards',target.value);await persist();}
      else await act(action,Number(target.dataset.n),target.dataset.featuredId ?? target.dataset.book);
      if (!disposed) {
        render(!['favorite','answer'].includes(action) || ['learn','correct','finish','interpret'].includes(state?.stage));
        if (action==='favorite') root.querySelector('[data-kn=favorite]')?.focus({preventScroll:true});
        else if (action==='answer' && !['learn','correct','finish','interpret'].includes(state?.stage)) focusAnswer();
      }
    } finally {pending=false;}
  }
  const closeDoors=prepareDoors(root,'.kn-hall a[href^="#knowledge/"]');
  // After a miss the sheet moves, and the hover colour would land on another answer.
  const wakePointer=restPointer(root);
  root.addEventListener('click',handle);root.addEventListener('change',handle);
  if (state && path!=='resume') {
    go('#knowledge/resume');
    persist().catch(() => {});
  }
  render();
  function dispose() {disposed=true;closeDoors();wakePointer();layout.destroy();root.removeEventListener('click',handle);root.removeEventListener('change',handle);}
  dispose.refreshProgress=()=>{
    const shown=()=>JSON.stringify([progress.explored,progress.solved,progress.proofs,progress.favorites,screen==='hub' && progress.resume]);
    const before=shown();
    progress=readKnowledge();
    // Keep the active demonstration and keyboard focus when a cloud save arrives.
    if (shown()===before || pending || state?.workshop || root.querySelector('.kn-room[data-view-trail]')) return;
    const controls=()=>[...root.querySelectorAll('h1,a,button,select')], held=controls().indexOf(document.activeElement);
    render();
    if (held>=0) controls()[held]?.focus({preventScroll:true});
  };
  return dispose;
}
