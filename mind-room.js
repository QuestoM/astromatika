import { spatial } from './mind-spatial.js';
import { rules } from './mind-rules.js';
import { primer } from './mind-primer.js';
import { guideOf, club } from './mind-prompts.js';
import { mindLevels, levelState, updateLevel, resumeHref, summary } from './mind-progress.js';
import { arrange, between, planBoard } from './mind-board.js';
import { spokenChoices } from './spoken-choices.js';
import { icon } from './icons.js';

const routes = {spatial, rules};
const games = [...spatial, ...rules];
const number = (n, total) => `<bdi dir="ltr">${n} / ${total}</bdi>`;
const title = id => id==='rules' ? 'חוקים ורמזים' : 'דמיון מרחבי';
const groupOf = g => spatial.includes(g) ? 'spatial' : 'rules';
const route = (g,n) => '#mind/'+g.id+'/'+n;
const safe = s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const mapRoute = g => '#mind/map/'+groupOf(g)+'/'+g.id;
const allLevels = Array.from({length:mindLevels},(_,i)=>i+1);
const starLabel = ['שתי חידות בלי רמז עד הכוכב','עוד חידה אחת בלי רמז עד הכוכב','יש לך כוכב בשלב הזה'];
const pips = hits => `<small class="mc-stars" data-hits="${hits}" role="img" aria-label="${starLabel[hits]}"><i></i><i></i><b>★</b></small>`;

// Show only the parts of a drawing that have something on them. The drawing
// itself is never changed: the saved proof of a star is a hash of it.
const then = '<i class="mc-then"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8.6h-8.4V3L2 12l10.6 9v-5.6H21Z"/></svg></i>';
function pieces(art,parts,steps) {
  const whole = art.replace(/viewBox="0 0 (\d+) (\d+)"/,'width="$1" height="$2" $&');
  return parts.map(([x,y,w,h])=>`<span class="mc-piece"><svg viewBox="${x} ${y} ${w} ${h}" aria-hidden="true">${whole}</svg></span>`).join(steps?then:'');
}
const miniBoard = [0,0,460,190];
const cropped = (art,frame) => art.replace(/viewBox="[^"]+"/,`viewBox="${frame.join(' ')}"`);

// The seeded drawing belongs to the question. Reordering the choices can't create a new proof.
export function challenge(game,level,seed) {
  const p = game.make(level,seed);
  let h = 2166136261;
  for(const c of game.id+'/'+level+'/'+seed) h=Math.imul(h^c.charCodeAt(0),16777619);
  const order = [[0,1,2],[2,0,1],[1,2,0],[2,1,0],[0,2,1],[1,0,2]][(h>>>0)%6];
  return {...p, options:order.map(i=>p.options[i]), answer:order.indexOf(p.answer)};
}

export function mountMind(panel, api) {
  const [id,part,selected,open] = api.path;
  const level = Number(part);
  const game = games.find(g=>g.id===id);
  const controller = new AbortController();
  const {signal} = controller;
  const $ = s=>panel.querySelector(s);
  const tried = new Set();
  let busy=false, mistake=-1, warmup=null, state, puzzle, current, scene, settle, closePicker;
  const goMap=!(game && allLevels.includes(level));
  let picking=open==='levels';
  panel.classList.add('mc');
  const upright = () => panel.dataset.shape==='tall';
  // The stylesheet works in hundredths of this room, whatever surrounds it.
  function measure() {
    const {clientWidth:w,clientHeight:h} = panel;
    if (!w || !h) return;
    panel.style.setProperty('--w',(w/100).toFixed(2)+'px');
    panel.style.setProperty('--h',(h/100).toFixed(2)+'px');
    panel.dataset.shape = h>w*.84 ? 'tall' : h<480 ? 'low' : 'wide';
  }
  // New sizes wait for the next frame. Changing them inside the report itself
  // makes the browser complain about a loop.
  let frame = 0;
  const watch = new ResizeObserver(()=>{
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(()=>{measure();goMap?settle?.():fit()});
  });
  function observe(...items) {
    watch.disconnect();
    for (const item of [panel,...items]) if (item) watch.observe(item);
  }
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
    const held = panel.contains(document.activeElement) && document.activeElement.getAttribute('href');
    const coords=key==='rules'? [[84,71],[71,31],[49,64],[25,30],[14,66]]:[[84,72],[74,32],[49,68],[27,30],[14,68]];
    panel.innerHTML=`<div class="mc-shell mc-map" data-region="${key}">
      <header><a class="mc-back" href="#home/thinking/mind" aria-label="חזרה לחידות והיגיון">${icon('right')}<span>חידות והיגיון</span></a>
        <h1>מועדון החידות</h1><nav aria-label="איים במועדון">${Object.keys(routes).map(k=>`<a href="#mind/map/${k}" ${k===key?'aria-current="page"':''}>${title(k)}</a>`).join('')}</nav>
        <small role="img" aria-label="${summary(raw).label}">★ ${summary(raw).done}</small>
      </header>
      <div class="mc-trip"><div class="mc-islands"><div class="mc-sky">
        <img src="./assets/journeys/mind-${key}.webp" alt="">
        ${info.map(({g,done,n},i)=>`<a href="${route(g,n)}" data-stop="${i}" style="left:${coords[i][0]}%;top:${coords[i][1]}%" aria-label="${g.title}, שלב ${n}. ${done} כוכבים"><b>${done===mindLevels?'★':i+1}</b><span>${g.title}</span></a>`).join('')}
      </div></div>
      <aside><div class="mc-host"></div><div class="mc-stop"></div></aside></div></div>`;
    api.showCrew($('.mc-host'),'welcome','mind-'+key);
    let roomy = false;
    function levels() {
      const pick = $('.mc-pick'), focused = document.activeElement;
      $('.mc-picker').hidden = !roomy && !picking;
      $('.mc-preview').hidden = !roomy && picking;
      pick.hidden = roomy;
      $('.mc-stop').toggleAttribute('data-picking',picking && !roomy);
      pick.setAttribute('aria-expanded',String(picking));
      pick.firstElementChild.textContent = picking ? 'חזרה' : 'כל השלבים';
      if (focused?.closest('.mc-stop [hidden]')) (roomy ? $('[data-start]') : pick).focus({preventScroll:true});
    }
    // All twelve stages stay in view when they fit beside the islands. The art
    // keeps its proportions, and only open sky may leave the frame.
    settle = () => {
      const trip = $('.mc-trip'), host = $('.mc-host');
      const {clientWidth:width,clientHeight:height} = trip;
      if (!width || !height) return;
      const tall = upright();
      const px = (element,name)=>parseFloat(getComputedStyle(element)[name]) || 0;
      const aside = $('.mc-trip aside'), stop = $('.mc-stop'), islands = $('.mc-islands');
      // Measure the plain arrangement, also while the list of stages is open.
      stop.removeAttribute('data-picking');
      // Six stages in a row, or four where six would be too narrow for a finger.
      // On an upright phone a third row would cost the islands their names.
      stop.style.setProperty('--row',stop.clientWidth<(tall ? 266 : 289) ? 4 : 6);
      const gap = px(stop,'rowGap');
      // The stylesheet keeps the size of hidden parts, so all can be compared.
      const [heading,preview,pick,picker] = ['h2','.mc-preview','.mc-pick','.mc-picker'].map(part=>$('.mc-stop '+part).offsetHeight);
      const rest = 2*px(aside,'paddingTop')+heading+gap;
      let used = rest+preview+gap+picker;
      roomy = used+(tall ? width*.64 : 0)<=height;
      if (!roomy) used = rest+Math.max(preview,picker)+gap+pick;
      levels();
      // The host joins when there is room for him and for the islands.
      const guest = host.offsetHeight+px(aside,'rowGap');
      host.hidden = height-used-guest<(tall ? width*.7 : 0);
      if (!host.hidden) used += guest;
      trip.style.setProperty('--map',tall ? Math.max(height*.3,Math.min(width*.82,height-used))+'px' : '100%');
      const sky = $('.mc-sky'), w = islands.clientWidth, h = islands.clientHeight;
      islands.toggleAttribute('data-crowded',tall && h<w*.5);
      const across = Math.max(w,Math.min(w*1.08,h*1.5));
      sky.style.cssText = `width:${across}px;height:${Math.max(h,Math.min(h*1.16,w/1.5))}px;left:${(w-across)/2}px`;
      // A name beside the edge moves inwards. Its island stays in place.
      const edge = islands.getBoundingClientRect();
      for (const name of panel.querySelectorAll('[data-stop] span')) {
        name.style.transform = '';
        const {left,right} = name.getBoundingClientRect();
        const shift = Math.max(edge.left+5-left,0)+Math.min(edge.right-5-right,0);
        if (shift) name.style.transform = `translateX(${shift}px)`;
      }
    };
    function choose(item, speak) {
      if (current===item) return;
      current=item;
      const {g,marks,n}=item;
      for(const el of panel.querySelectorAll('[data-stop]')) {
        if (info[el.dataset.stop]===item) el.setAttribute('aria-current','true');
        else el.removeAttribute('aria-current');
      }
      if (speak) picking = false;
      $('.mc-stop').innerHTML=`<h2>${g.title}</h2>
        <div class="mc-preview">
          <p>${g.hook}</p>
          <a class="mc-go" data-start href="${route(g,n)}">${marks[n-1].demo?'להתחיל':marks[n-1].hits===2?'לשחק שוב':'להמשיך'} בשלב ${n} ${icon('left')}</a>
        </div>
        <button class="mc-pick" aria-controls="mc-all" aria-expanded="false">
          <span>כל השלבים</span><span>${number(item.done,mindLevels)} ★</span>
        </button>
        <div id="mc-all" class="mc-picker" hidden>
          <div class="mc-levels" role="group" aria-label="כל השלבים במשחק. מומלץ להתחיל לפי הסדר">${marks.map((m,i)=>`<a href="${route(g,i+1)}" data-hits="${m.hits}" aria-label="שלב ${i+1}${m.hits===2?', הושלם':m.seed?', בתהליך':''}" ${i+1===n?'aria-current="step"':''}>${i+1}${m.hits?`<i>${m.hits===2?'★':''}</i>`:''}</a>`).join('')}</div>
          <p>★ שתי חידות שונות בלי רמז באותו שלב.</p>
        </div>`;
      $('.mc-pick').onclick=()=>{picking=!picking;levels();};
      settle();
      if(speak) narrate(guideOf(g)+'-pin',g.hook);
    }
    closePicker = () => {
      if (!picking || roomy) return;
      picking=false;
      levels();
      $('.mc-pick').focus({preventScroll:true});
    };
    measure();
    choose(target,false);
    observe($('.mc-stop'));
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
    if (held) $(`[href="${held}"]`)?.focus({preventScroll:true});
  }
  // Size the drawing and the answers for the room that this question leaves.
  function fit() {
    const board = $('.mc-board'), task = $('.mc-task');
    if (!scene || !board) return;
    const style = getComputedStyle(board), px = name=>parseFloat(style[name]) || 0;
    const width = board.clientWidth-px('paddingLeft')-px('paddingRight');
    let height, plan;
    const measured = () => {
      height = board.clientHeight-px('paddingTop')-px('paddingBottom')-2*px('rowGap')-$('.mc-board h2').offsetHeight;
      plan = height<40 || width<40 ? null : planBoard({...scene,width,height,upright:upright()});
      return plan;
    };
    // A wide drawing leaves height over on a phone. The question takes some.
    delete board.dataset.airy;
    if (!measured()) return;
    const split = plan.form==='split';
    if (height-(split ? Math.max(plan.answers,plan.tall) : plan.answers+plan.tall)>60) {
      board.dataset.airy = '';
      measured();
    }
    const {form,answers,side=0} = plan, apart = between(scene.steps,width);
    // A solution with other parts stays inside the place of the question.
    const view = scene.parts===scene.question ? plan :
      arrange(scene.parts,width-(split ? side+14 : 0),plan.tall,apart,upright());
    const round = n=>Math.floor(n*10)/10+'px';
    for (const [name,size] of Object.entries({apart,answers,side,task:plan.tall})) board.style.setProperty('--'+name,round(size));
    board.dataset.form = form;
    task.dataset.stacked = view.stacked;
    for (const [i,piece] of task.querySelectorAll('.mc-piece').entries()) {
      piece.style.width = round(scene.parts[i][2]*view.scale);
      piece.style.height = round(scene.parts[i][3]*view.scale);
    }
  }
  // The question and its solution share places when they have the same parts,
  // so nothing moves when she switches between them to compare.
  function draw(solved) {
    const {art,parts,solutionArt,solutionParts=parts,frame,steps,strips} = puzzle;
    const slots = solutionParts.length!==parts.length ? null :
      parts.map((p,i)=>[0,0,Math.max(p[2],solutionParts[i][2]),Math.max(p[3],solutionParts[i][3])]);
    scene = {frame,steps,strips,question:slots || parts,parts:slots || (solved?solutionParts:parts)};
    const task = $('.mc-task');
    task.innerHTML = solved ? pieces(solutionArt,solutionParts,steps) : pieces(art,parts,steps);
    task.setAttribute('aria-label',solved ? puzzle.solutionAlt : puzzle.alt);
    fit();
  }
  function render(focus) {
    const {demo,seed,solved,assisted,hits} = state;
    puzzle=challenge(game,level,seed);
    const {ask,options,answer,hint,why,frame} = puzzle;
    const shown=demo || solved;
    const alt=shown ? puzzle.solutionAlt : puzzle.alt;
    const complete=hits===2 && solved;
    const wrong=mistake>=0;
    const phase=demo?'דוגמה פתורה':solved?(complete?'הכוכב שלך!':assisted?'פיצחת! עכשיו לבד':'פיצחת! עוד אחת לכוכב'):
      wrong?'מה אפשר לשנות?':seed===1?'חידה לאימון':assisted?'רמז קטן':'החידה שלך';
    const goal=['בחרי תמונה. שתי חידות שתפתרי בלי רמז יזכו אותך בכוכב.','עוד חידה אחת בלי רמז, והכוכב שלך.','הכוכב כבר שלך. אפשר להמשיך להתאמן.'][hits];
    const guidance=shown?why:wrong ? options[mistake].retry || hint : assisted?hint:goal;
    const tip = wrong?'עוד לא. ':'';
    const prompt = demo?guideOf(game):solved? (complete ? level===mindLevels?'mind-finish':'mind-win' : assisted?'mind-ok':'mind-one')
      : wrong?'mind-wrong':assisted?(seed===1?'mind-guided':'mind-hint'):'mind-try';
    const optionsHtml=options.map(({art,label},i)=>{
      const correct=shown&&answer===i, bad=tried.has(i);
      if(shown && !correct)return '';
      const tag=correct?'✓':bad?'×':i+1;
      return `<button class="mc-option" data-answer="${i}" ${shown || bad?'disabled':''} data-mark="${correct?'ok':bad?'retry':''}" ${i===mistake?'data-last':''}
        aria-label="אפשרות ${i+1}, ${safe(label)}${correct?', התשובה הנכונה':bad?', נסי שוב':''}"><b>${tag}</b><span aria-hidden="true">${cropped(art,frame)}</span></button>`;
    }).join('');
    const go=complete ? `<a class="mc-go" href="${level===mindLevels?mapRoute(game):route(game,level+1)}">${level===mindLevels?'בחזרה למפה':'לשלב הבא'} ${icon('left')}</a>` :
      shown ? `<button class="mc-go" data-step="${demo?'demo':'next'}">${demo?'לחידה הראשונה':'לחידה הבאה'} ${icon('left')}</button>` :
      !assisted?'<button class="mc-tip" data-step="hint">רמז קטן</button>':'';
    panel.innerHTML=`<div class="mc-shell mc-play">
      <header><a class="mc-back" href="${mapRoute(game)}" aria-label="מפת המועדון">${icon('right')}<span>למפה</span></a>
      <h1>${game.title}</h1><a class="mc-round" href="${mapRoute(game)}/levels" aria-label="בחירת שלב, שלב ${level} מתוך ${mindLevels}">שלב ${level}<span>מתוך ${mindLevels}</span></a>
      ${pips(hits)}</header>
      <div class="mc-work">
        <div class="mc-board">
          <h2>${ask}</h2>
          <div class="mc-task" data-rules="${rules.includes(game)}" role="img"></div>
          <div role="group" aria-label="${shown?'הפתרון':'בחרי את הציור המתאים'}" class="mc-answers${shown?' mc-solution':''}">
            ${optionsHtml}${shown?'<button class="mc-compare">להשוות לחידה</button>':''}
          </div>
        </div>
        <aside class="mc-notes" data-status="${solved?'solved':wrong?'wrong':'active'}">
          ${demo||complete?'<div class="mc-host"></div>':''}
          <div class="mc-copy" role="status"><h3>${phase}</h3>
          <p>${tip}${guidance}</p>
          ${!shown&&!assisted?'<div class="mc-keys">אפשר גם במקשים <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></div>':''}</div>
          <div class="mc-actions">${go}
          ${complete?'<button class="mc-tip" data-step="next">עוד חידה</button>':''}
          ${solved?'':`<button data-explain aria-label="איך משחקים? דוגמה קטנה ותרגול">דוגמה קטנה ${icon('left')}</button>`}</div>
        </aside>
      </div>
    </div>`;
    measure();
    draw(shown);
    observe($('.mc-board'),$('.mc-board h2'));
    if (demo||complete) {
      const event = 'mind-'+id+'-'+level;
      if (panel.dataset.shape==='wide') api.showCrew($('.mc-host'),demo?'welcome':'complete',event);
      else if (complete) {
        const postcard = api.postcardForResult?.(event);
        if (postcard) {
          postcard.setAttribute('aria-label',postcard.textContent);
          postcard.textContent = 'גלויה חדשה ✉';
          $('.mc-actions').lastElementChild.replaceWith(postcard);
        }
      }
    }
    // Compare the *same* diagram before and after the move, even if motion
    // is reduced. Re-inserting the solution also replays the worked steps.
    if (shown) {
      const compare=$('.mc-compare');
      let before=false;
      compare.onclick=()=>{
        before=!before;
        draw(!before);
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
        <div class="mc-task" data-rules="true" role="img" aria-label="${safe(label)}">${pieces(shown?worked:art,[miniBoard])}</div>
        <div class="mc-answers${example&&shown?' mc-worked':''}" role="group" aria-label="${shown?'פתרון':example?'דוגמה':'בחרי תשובה'}">${task}</div>
      </div>
      <aside class="mc-notes" data-status="${solved?'solved':wrong?'wrong':'active'}">
        <div class="mc-copy" role="status"><h3>${heading}</h3><p>${explanation}</p></div>
        <div class="mc-actions">${actions}<button class="${solved?'mc-go':'mc-tip'}" data-mini="return">חזרה לחידה</button></div>
      </aside>`;
    const parts=[miniBoard];
    scene={parts,question:parts};
    fit();
    observe($('.mc-board'),$('.mc-board h2'));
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
  if(goMap) {
    map();
    window.addEventListener('keydown',e=>{
      if (e.key==='Escape' && !document.querySelector('dialog[open]')) closePicker();
    },{signal});
  }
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
  function dispose(){controller.abort();watch.disconnect();cancelAnimationFrame(frame)}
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
