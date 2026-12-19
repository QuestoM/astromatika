import { spatial } from './mind-spatial.js';
import { rules } from './mind-rules.js';
import { primer } from './mind-primer.js';
import { guideOf, club } from './mind-prompts.js';
import { mindLevels, levelState, updateLevel, resumeHref, summary } from './mind-progress.js';
import { spokenChoices } from './spoken-choices.js';
import { icon } from './icons.js';

const routes = {spatial, rules};
const games = [...spatial, ...rules];
const number = (n, total) => `<bdi dir="ltr">${n} / ${total}</bdi>`;
const stars = (hits) => hits===2 ? '★' : hits ? '◐' : '○';
const title = id => id==='rules' ? 'חוקים ורמזים' : 'דמיון מרחבי';
const groupOf = g => spatial.includes(g) ? 'spatial' : 'rules';
const route = (g,n) => '#mind/'+g.id+'/'+n;
const safe = s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const mapRoute = g => '#mind/map/'+groupOf(g)+'/'+g.id;
const allLevels = Array.from({length:mindLevels},(_,i)=>i+1);

// The seeded drawing belongs to the question. Reordering the choices can't create a new proof.
export function challenge(game,level,seed) {
  const p = game.make(level,seed);
  let h = 2166136261;
  for(const c of game.id+'/'+level+'/'+seed) h=Math.imul(h^c.charCodeAt(0),16777619);
  const order = [[0,1,2],[2,0,1],[1,2,0],[2,1,0],[0,2,1],[1,0,2]][(h>>>0)%6];
  return {...p, options:order.map(i=>p.options[i]), answer:order.indexOf(p.answer)};
}

export function mountMind(panel, api) {
  const [id,part,selected] = api.path;
  const level = Number(part);
  const game = games.find(g=>g.id===id);
  const controller = new AbortController();
  const {signal} = controller;
  const $ = s=>panel.querySelector(s);
  const tried = new Set();
  let busy=false, mistake=-1, warmup=null, state, puzzle, current;
  const goMap=!(game && allLevels.includes(level));
  panel.classList.add('mc');
  function narrate(id,text,guideId) {
    api.setNarration({id,text: text || club[id],speaker:'kepler',guideId:guideId || id,auto:true});
  }
  function map() {
    const raw = api.load();
    const [,lastGame,lastLevel] = resumeHref(raw).split('/');
    const recent = games.find(g=>g.id===lastGame);
    const key = id==='map' && Object.hasOwn(routes,part) ? part : recent ? groupOf(recent) : 'spatial';
    const list = routes[key];
    const stages = g => allLevels.map(n=>levelState(g.id,n,raw));
    const info = list.map(g=>{
      const marks=stages(g);
      const done=marks.filter(m=>m.hits===2).length;
      const n=g===recent ? +lastLevel : (marks.findIndex(m=>m.hits<2)+1 || 1);
      return {g,n,done,marks};
    });
    const target=info.find(x=>x.g===current?.g) || info.find(x=>x.g.id===selected) || info.find(x=>x.g===recent) || info.find(x=>x.done<mindLevels) || info[0];
    const keepPicker = !!$('.mc-picker:not([hidden])');
    const coords=key==='rules'? [[84,71],[71,31],[49,64],[25,30],[14,66]]:[[84,72],[74,32],[49,68],[27,30],[14,68]];
    panel.innerHTML=`<div class="mc-shell mc-map" data-region="${key}">
      <header><a class="mc-back" href="#home/thinking/mind" aria-label="חזרה לחידות והיגיון">${icon('right')}<span>חידות והיגיון</span></a>
        <h1>מועדון החידות</h1><nav aria-label="איים במועדון">${Object.keys(routes).map(k=>`<a href="#mind/map/${k}" ${k===key?'aria-current="page"':''}>${title(k)}</a>`).join('')}</nav>
        <small aria-label="${summary(raw).label}">★ ${summary(raw).done}</small>
      </header>
      <div class="mc-trip"><div class="mc-islands">
        <img src="./assets/journeys/mind-${key}.webp" alt="">
        ${info.map(({g,done,n},i)=>`<a href="${route(g,n)}" data-stop="${i}" style="left:${coords[i][0]}%;top:${coords[i][1]}%" aria-label="${g.title}, שלב ${n}. ${done} כוכבים"><b>${done===mindLevels?'★':i+1}</b><span>${g.title}</span></a>`).join('')}
      </div>
      <aside><div class="mc-host"></div><div class="mc-stop"></div></aside></div></div>`;
    api.showCrew($('.mc-host'),'welcome','mind-'+key);
    function choose(item, speak) {
      if (current===item) return;
      current=item;
      const {g,marks,n}=item;
      for(const el of panel.querySelectorAll('[data-stop]')) {
        if (info[el.dataset.stop]===item) el.setAttribute('aria-current','true');
        else el.removeAttribute('aria-current');
      }
      $('.mc-stop').innerHTML=`<h2>${g.title}</h2>
        <div class="mc-preview">
          <p>${g.hook}</p>
          <a class="mc-go" data-start href="${route(g,n)}">${marks[n-1].demo?'להתחיל':marks[n-1].hits===2?'לשחק שוב':'להמשיך'} בשלב ${n} ${icon('left')}</a>
        </div>
        <button class="mc-pick" aria-controls="mc-all" aria-expanded="false">
          <span>כל השלבים</span><span>${number(item.done,mindLevels)} ★</span>
        </button>
        <div id="mc-all" class="mc-picker" hidden>
          <div class="mc-levels" role="group" aria-label="כל השלבים במשחק. מומלץ להתחיל לפי הסדר">${marks.map((m,i)=>`<a href="${route(g,i+1)}" data-hits="${m.hits}" aria-label="שלב ${i+1}${m.hits===2?', הושלם':m.seed?', בתהליך':''}" ${i+1===n?'aria-current="step"':''}>${i+1}${m.hits?`<i>${stars(m.hits)}</i>`:''}</a>`).join('')}</div>
          <p>★ שתי חידות שונות בלי רמז באותו שלב.</p>
        </div>`;
      const pick = $('.mc-pick');
      function levels(open) {
        $('.mc-picker').hidden = !open;
        $('.mc-preview').hidden = open;
        pick.setAttribute('aria-expanded',String(open));
        pick.firstElementChild.textContent = open ? 'חזרה' : 'כל השלבים';
      }
      pick.onclick=()=>levels($('.mc-picker').hidden);
      $('.mc-stop').onkeydown=e=>{
        if (e.key==='Escape' && !$('.mc-picker').hidden) {
          levels(false);
          pick.focus({preventScroll:true});
        }
      };
      if(!speak && keepPicker) levels(true);
      if(speak) narrate(guideOf(g)+'-pin',g.hook);
    }
    choose(target,false);
    narrate('mind-'+key);
    for(const pin of panel.querySelectorAll('[data-stop]')){
      // A touch screen has no hover. Preview the selected station and its
      // stages on the first tap. The primary action and a second tap enter it.
      let preview = false;
      pin.onpointerdown=e=>{preview=e.pointerType!=='mouse' && current!==info[pin.dataset.stop]};
      pin.onclick=e=>{
        if(preview && e.detail) {
          e.preventDefault();
          choose(info[pin.dataset.stop],true);
        }
        preview=false;
      };
      pin.onpointerenter=e=>{if(e.pointerType==='mouse')choose(info[pin.dataset.stop],true)};
      pin.onfocus=()=>choose(info[pin.dataset.stop],true);
    }
  }
  function render(focus) {
    const {demo,seed,solved,assisted,hits} = state;
    puzzle=challenge(game,level,seed);
    const {ask,options,answer,hint,why} = puzzle;
    const shown=demo || solved;
    const art=shown && puzzle.solutionArt || puzzle.art;
    const alt=shown && puzzle.solutionAlt || puzzle.alt;
    const complete=hits===2 && solved;
    const wrong=mistake>=0;
    const phase=demo?'דוגמה פתורה':solved?(complete?'השלמת את השלב!':'פיצחת את החידה!'):
      wrong?'מה אפשר לשנות?':assisted?'רמז קטן':'החידה שלך';
    const guidance=shown?why:wrong ? options[mistake].retry || hint : assisted?hint:'בחרי את התמונה המתאימה.';
    const tip = wrong?'עוד לא. ':'';
    const prompt = demo?guideOf(game):solved? (complete ? level===mindLevels?'mind-finish':'mind-win' : assisted?'mind-ok':'mind-one')
      : wrong?'mind-wrong':assisted?(seed===1?'mind-guided':'mind-hint'):'mind-try';
    const optionsHtml=options.map(({art,label},i)=>{
      const correct=shown&&answer===i, bad=tried.has(i);
      if(shown && !correct)return '';
      const tag=correct?'✓':bad?'×':i+1;
      return `<button class="mc-option" data-answer="${i}" ${shown || bad?'disabled':''} data-mark="${correct?'ok':bad?'retry':''}"
        aria-label="אפשרות ${i+1}, ${safe(label)}${correct?', התשובה הנכונה':bad?', נסי שוב':''}"><b>${tag}</b><span aria-hidden="true">${art}</span></button>`;
    }).join('');
    const go=complete ? `<a class="mc-go" href="${level===mindLevels?mapRoute(game):route(game,level+1)}">${level===mindLevels?'בחזרה למפה':'לשלב הבא'} ${icon('left')}</a>` :
      shown ? `<button class="mc-go" data-step="${demo?'demo':'next'}">${demo?'לחידה הראשונה':'לחידה הבאה'} ${icon('left')}</button>` :
      !assisted?'<button class="mc-tip" data-step="hint">רמז קטן</button>':'';
    panel.innerHTML=`<div class="mc-shell mc-play">
      <header><a class="mc-back" href="${mapRoute(game)}" aria-label="מפת המועדון">${icon('right')}<span>למפה</span></a>
      <h1>${game.title}</h1><a class="mc-round" href="${mapRoute(game)}" aria-label="בחירת שלב, שלב ${level} מתוך ${mindLevels}">שלב ${number(level,mindLevels)}</a>
      <small aria-label="${hits} מתוך שתי חידות עצמאיות" class="mc-stars" data-hits="${hits}">${hits===2?'★':number(hits,2)+' ☆'}</small></header>
      <div class="mc-work">
        <div class="mc-board">
          <h2>${ask}</h2>
          <div class="mc-task" role="img" aria-label="${safe(alt)}">${art}</div>
          <div role="group" aria-label="${shown?'הפתרון':'בחרי את הציור המתאים'}" class="mc-answers${shown?' mc-solution':''}">
            ${optionsHtml}${shown?'<button class="mc-compare">להשוות לחידה</button>':''}
          </div>
        </div>
        <aside class="mc-notes" data-status="${solved?'solved':wrong?'wrong':'active'}">
          <div class="mc-copy" role="status"><h3>${phase}</h3>
          <p>${tip}${guidance}</p>
          ${!shown&&!assisted?'<div class="mc-keys">אפשר גם במקשים <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></div>':''}</div>
          <div class="mc-actions">${go}
          ${complete?'<button class="mc-tip" data-step="next">עוד חידה</button>':''}
          <button data-explain aria-label="איך משחקים? דוגמה קטנה ותרגול">דוגמה קטנה ${icon('left')}</button></div>
        </aside>
      </div>
    </div>`;
    // Compare the *same* diagram before and after the move, even if motion
    // is reduced. Re-inserting the solution also replays the worked steps.
    if (shown) {
      const compare=$('.mc-compare'), task=$('.mc-task');
      let before=false;
      compare.onclick=()=>{
        before=!before;
        task.innerHTML=before?puzzle.art:art;
        task.setAttribute('aria-label',before?puzzle.alt:alt);
        compare.textContent=before?'לראות שוב את הפתרון':'להשוות לחידה';
        compare.closest('.mc-solution').classList.toggle('mc-before',before);
        api.setNarration({id:'mind-compare-'+game.id+'-'+level+'-'+seed+'-'+before,text:before?puzzle.alt:alt,speaker:'kepler',auto:true,exactOnly:true});
      };
    }
    if(focus) $(focus)?.focus({preventScroll:true});
    const narration = [tip,shown?phase:ask,shown?'':alt,shown||assisted?guidance:'',shown?'':spokenChoices(options.map((x,i)=>tried.has(i)?'את זו כבר בדקנו':x.label),'בחרי את הציור המתאים')].filter(Boolean).join(' ');
    if(demo) api.setNarration({id:prompt,speaker:'kepler',text:game.intro,spokenAfter:ask+' '+why,auto:true});
    else api.setNarration({id:'mind-round-'+game.id+'-'+level+'-'+seed+'-'+prompt+'-'+mistake,
      speaker:'kepler', guideId:prompt, recordingId:complete?prompt:undefined,
      text:narration, deviceText:narration, auto:true});
  }
  // A short detour into a different diagram. Keep attempts, seed, saved
  // achievements and the original answer order entirely outside this flow.
  function mini(action,choice) {
    if (action==='return') {
      warmup=null;
      render('[data-explain]');
      return;
    }
    if (action==='open') warmup={round:0,stage:'watch'};
    else if (action==='again') warmup={round:warmup.round+2,stage:'watch'};
    else if (action==='try') warmup.stage='try';
    else if (action==='watch') warmup.stage='watch';
    else if (action==='compare') warmup.stage=warmup.stage==='watch'?'before':'watch';

    const {round,stage}=warmup;
    const example=stage==='watch'||stage==='before';
    const step=primer(game.id,level,round+Number(!example));
    const {rule,ask,why,retry,art,worked,alt,options,answer}=step;
    if (action==='pick') warmup.stage=choice===answer?'solved':'retry';
    const solved=warmup.stage==='solved', wrong=warmup.stage==='retry';
    const shown=warmup.stage==='watch'||solved;
    const heading=example?'דוגמה קטנה':solved?'בדיוק!':wrong?'נבדוק שוב':'עכשיו תורך';
    const explanation=shown?why:wrong?retry:rule;
    const label=shown?alt+' התשובה היא '+options[answer]+'. '+why:alt;
    const buttons=options.map((option,i)=>{
      const missed=wrong&&i!==answer;
      return `<button class="mc-option" data-mini="pick" data-pick="${i}" ${missed?'disabled':''} data-mark="${missed?'retry':''}" aria-label="אפשרות ${i+1}, ${safe(option)}">
        <b aria-hidden="true">${missed?'×':i+1}</b><span>${option}</span></button>`;
    }).join('');
    const answerCard=shown?`<div class="mc-final"><b aria-hidden="true">✓</b> ${options[answer]}</div>`:'';
    const task=example?`${answerCard}<button class="mc-compare" data-mini="compare">${shown?'לפני הפתרון':'הצגת הפתרון'}</button>`:solved?answerCard:buttons;
    const actions=example?`<button class="mc-go" data-mini="try">לנסות חידה קטנה ${icon('left')}</button>`:
      solved?'<button class="mc-tip" data-mini="again">עוד דוגמה</button>':
        '<button class="mc-tip" data-mini="watch">שוב לדוגמה</button>';
    const work=$('.mc-work');
    work.classList.add('mc-mini');
    work.innerHTML=`<div class="mc-board">
        <h2>${ask}</h2>
        <div class="mc-task" role="img" aria-label="${safe(label)}">${shown?worked:art}</div>
        <div class="mc-answers" role="group" aria-label="${shown?'פתרון':example?'דוגמה':'בחרי תשובה'}">${task}</div>
      </div>
      <aside class="mc-notes" data-status="${solved?'solved':wrong?'wrong':'active'}">
        <div class="mc-copy" role="status"><h3>${heading}</h3><p>${explanation}</p></div>
        <div class="mc-actions">${actions}<button class="${solved?'mc-go':'mc-tip'}" data-mini="return">חזרה לחידה</button></div>
      </aside>`;
    const target=action==='compare'?'compare':example?'try':solved?'return':'pick';
    $('[data-mini="'+target+'"]:enabled').focus({preventScroll:true});
    const speak=[heading,ask,alt,explanation,
      example||solved?'':spokenChoices(options,'בחרי תשובה')].join(' ');
    api.setNarration({id:`mind-mini-${id}-${level}-${round}-${warmup.stage}`,
      guideId:example?'mind-demo':solved?'mind-ok':wrong?guideOf(game):'mind-hint',
      text:speak,deviceText:speak,speaker:'kepler',auto:true});
  }
  async function act(e){
    const btn=e.target.closest('button');
    if(!btn || busy || btn.disabled)return;
    const d=btn.dataset;
    if ('explain' in d) {mini('open');return;}
    if (warmup) {if (d.mini) mini(d.mini,Number(d.pick));return;}
    if(!('answer' in d || d.step))return;
    const action=d.step || (Number(d.answer)===puzzle.answer?'correct':'wrong');
    busy=true;
    try {
      const previous=state.seed;
      const saved=await updateLevel(id,level,action,previous,puzzle.ask+' '+puzzle.art,api.save);
      if(signal.aborted)return;
      state=saved;
      mistake=action==='wrong' && previous===state.seed && !state.solved?Number(d.answer):-1;
      if(mistake>=0)tried.add(mistake);
      else tried.clear();
      warmup=null;
      render(e.detail===0 ? (state.solved?'.mc-go':'.mc-option:enabled'):null);
    } finally {busy=false}
  }
  if(goMap)map();
  else {
    state=levelState(id,level);
    updateLevel(id,level,'enter',state.seed);
    render();
    panel.addEventListener('click',act,{signal});
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||document.querySelector('dialog[open]')||!panel.contains(document.activeElement)&&document.activeElement!==document.body)return;
      if (warmup && e.key==='Escape') {e.preventDefault();mini('return');return;}
      if(/^[123]$/.test(e.key))panel.querySelectorAll(warmup?'[data-pick]':'[data-answer]')[+e.key-1]?.click();
    },{signal});
  }
  function dispose(){controller.abort()}
  dispose.refreshProgress=()=>{
    if(busy || signal.aborted)return;
    if(goMap){map();return}
    const latest=levelState(id,level);
    if(JSON.stringify(latest)!==JSON.stringify(levelStateFromView(state))){
      state=latest; mistake=-1; tried.clear(); warmup=null; render();
    }
  };
  return dispose;
}

function levelStateFromView({seed,hits,assisted,demo,solved}) {
  return {seed,hits,assisted,demo,solved};
}
