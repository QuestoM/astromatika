import { duoActivities, duoSpeech, openings, twists, oddShapes, duoResultCue, radioLine } from './middot-duo-content.js';

const base = '#knowledge/middot/together';
const positions = ['למעלה משמאל','למעלה מימין','למטה משמאל','למטה מימין'];
const button = (action,label,extra='') => '<button type="button" data-duo="'+action+'" '+extra+'>'+label+'</button>';
const actions = html => '<div class="duo-actions">'+html+'</div>';

function chooseMap(previous = []) {
  const choices = positions.flatMap((_,circle) => positions.flatMap((__,triangle) =>
    circle === triangle || (circle === previous[0] && triangle === previous[1]) ? [] : [[circle,triangle]]));
  return choices[Math.floor(Math.random()*choices.length)];
}

function board(id, points, interactive=false) {
  const squares=positions.map((pos,i)=>{
    const symbol = points[0] === i ? '●' : points[1] === i ? '▲' : '';
    const label = pos + (symbol === '●' ? ', שמיכה, עיגול' : symbol === '▲' ? ', אוהל, משולש' : ', ריק');
    const tile = '<span aria-hidden="true">'+symbol+'</span>';
    return interactive ? '<button type="button" data-duo-cell="'+i+'" aria-label="'+label+'">'+tile+'</button>' :
      '<span role="img" aria-label="'+label+'">'+tile+'</span>';
  }).join('');
  return '<div class="duo-grid" dir="ltr" data-duo-board="'+id+'">'+squares+'</div>';
}

function shape(i) { return '<i aria-hidden="true" class="duo-shape '+oddShapes[i].css+'"></i>'; }

export function renderMiddotDuo(root, parts=[], api={}) {
  if (!document.querySelector('link[data-middot-duo-css]')) {
    const css = document.createElement('link');
    css.rel='stylesheet'; css.dataset.middotDuoCss=''; css.href=new URL('./middot-duo.css?v=2',import.meta.url).href;
    document.head.append(css);
  }
  const activity=duoActivities.find(a=>a.id===parts[0]);
  let step=0, original=activity?.id==='map' ? chooseMap() : [], picks=[], ideas=false;

  function draw(focusHeading=false) {
    const kind=activity?.id, suffix=({map:['show','place','look'],odd:['first','second','look'],radio:['first','second','look']})[kind]?.[step];
    let scene=kind ? kind+'-'+suffix : 'hall';
    if (activity && step===2) scene=ideas ? 'odd-inspect' : duoResultCue(kind,original,picks);
    const [speaker,text]=duoSpeech[scene];
    api.setNarration?.({id:'middot-duo-'+scene,speaker,text,auto:false});
    const heading=ideas ? 'החותמות מקרוב' : activity?.title || 'ניסוי בשניים';
    let prompt=text, play='', footer='';
    if (!activity) {
      play='<div class="duo-menu">'+duoActivities.map((a,i)=>
        '<a href="'+base+'/'+a.id+'"><span class="duo-mark" aria-hidden="true">'+['▦','◐','◖'][i]+'</span><span><strong>'+a.title+'</strong><small>'+a.hint+'</small></span></a>').join('')+'</div>';
    } else if (kind==='map') {
      if (step===0) {
        play=board('original',original); footer=button('pass','להסתיר ולמסור');
      } else if (step===1) {
        play=board('copy',picks,true);
        footer='<span data-duo-status role="status">'+['בחרי תא לעיגול','עכשיו תא למשולש','שתי הצורות על הלוח'][Math.min(2,picks.length)]+'</span>'+button('compare','להניח מפה ליד מפה',picks.length===2?'':'disabled');
      } else {
        play='<div class="duo-boards"><figure><figcaption>מפת המקור</figcaption>'+board('original',original)+'</figure><figure><figcaption>המפה מהתיאור</figcaption>'+board('copy',picks)+'</figure></div>';
      }
    } else if (kind==='odd') {
      if (step<2) {
        play='<div class="duo-shapes">'+oddShapes.map((s,i)=>'<button type="button" data-duo-pick="'+i+'" aria-label="'+['משולש אדום קטן מלא','עיגול כחול קטן מלא','עיגול אדום קטן חלול','עיגול אדום גדול מלא'][i]+'">'+shape(i)+'<span>'+s.name+'</span></button>').join('')+'</div>';
      } else {
        play='<div class="duo-pair">'+picks.map((i,n)=>{
          const order=n?'שנייה':'ראשונה', stamp=oddShapes[i];
          const label='<span><small>בחירה '+order+'</small><strong>'+stamp.name+'</strong>'+
            (ideas?'<span id="duo-detail-'+n+'">'+stamp.why+'</span>':'')+'</span>';
          return ideas?button('read-shape',shape(i)+label+'<i class="duo-read-mark" aria-hidden="true"></i>','data-shape="'+i+'" aria-describedby="duo-detail-'+n+'" aria-label="הקראת הפרט בחותמת '+stamp.name+', בחירה '+order+'"'):
            '<div>'+shape(i)+label+'</div>';
        }).join('')+'</div>';
        if (!ideas) footer=button('ideas','להציץ מקרוב בחותמות');
      }
    } else if (kind==='radio') {
      if (step<2) {
        if (step===1) prompt=openings[picks[0]]+' איזה פרט תוסיף העורכת השנייה?';
        const options=step===0?openings:twists[picks[0]];
        play='<div class="duo-lines">'+options.map((line,i)=>'<button type="button" data-duo-pick="'+i+'">'+line+'</button>').join('')+'</div>';
      } else {
        play='<div class="duo-script">'+[radioLine(picks[0]).text,radioLine(picks[0],picks[1]).text].map((line,n)=>'<div><div><small>'+['הפתיח','התפנית'][n]+'</small><strong>'+line+'</strong></div>'+button('read','◖))','data-line="'+n+'" aria-label="הקראת '+(n?'התפנית':'הפתיח')+'"')+'</div>').join('')+'</div>';
      }
    }
    if (activity && step===2) footer+=button('again',kind==='map'?'להחליף תפקידים עם מפה חדשה':'להחליף תפקידים ולנסות שוב');
    const href=activity?base:'#knowledge/middot';
    root.innerHTML='<section dir="rtl" class="duo-room" data-duo-stage="'+(suffix||'hall')+'" data-duo-cue="'+scene+'">'+
      '<nav><a href="'+href+'">→ '+(activity?'לבחירת ניסוי':'בחזרה לסיפורים')+'</a>'+(activity?'<a href="#knowledge/middot">לסיים כאן</a>':'')+'</nav>'+
      '<div class="duo-paper"><header><h1 tabindex="-1">'+heading+'</h1>'+(ideas?'':'<p data-duo-prompt>'+prompt+'</p>')+'</header><div class="duo-play">'+play+'</div></div>'+
      (footer?actions(footer):'')+'</section>';
    if(focusHeading)root.querySelector('h1').focus({preventScroll:true});
  }

  function click(event) {
    const el=event.target.closest('button');
    if(!el || !root.contains(el))return;
    if(el.dataset.duoCell!==undefined) {
      const i=Number(el.dataset.duoCell);
      if(picks.length===2 || picks[0]===i)picks=[];
      picks.push(i);
      // Keep the tapped cell focused when only the board changes.
      draw();root.querySelector('[data-duo-cell="'+i+'"]')?.focus({preventScroll:true});return;
    }
    if(el.dataset.duoPick!==undefined) {
      picks.push(Number(el.dataset.duoPick));step++;draw(true);return;
    }
    switch(el.dataset.duo) {
      case 'read': {
        const line=radioLine(picks[0],el.dataset.line==='1'?picks[1]:undefined);
        window.AstroVoice?.play(false,{id:line.id,speaker:line.voice,text:line.text});
        return;
      }
      case 'read-shape': {
        const i=Number(el.dataset.shape);
        window.AstroVoice?.play(false,{id:'middot-duo-odd-detail-'+(i+1),speaker:'kepler',text:oddShapes[i].why});
        return;
      }
      case 'pass': step=1; break;
      case 'compare': if(picks.length!==2)return;step=2;break;
      case 'ideas':
        ideas=true;draw();
        root.querySelector('[data-duo="read-shape"]')?.focus({preventScroll:true});return;
      case 'again': step=0;picks=[];ideas=false;if(activity?.id==='map')original=chooseMap(original);break;
      default:return;
    }
    draw(true);
  }
  root.addEventListener('click',click);draw();
  const dispose=()=>{root.removeEventListener('click',click);api.stopNarration?.();};
  dispose.refreshProgress=()=>{};
  return dispose;
}
