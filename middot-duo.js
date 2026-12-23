import { duoActivities, duoPrompt, duoNarration, openings, twists, oddShapes, duoResultCue, radioLine } from './middot-duo-content.js';
import { prose } from './knowledge-prose.js';
import { restPointer } from './knowledge-style.js';

const base = '#knowledge/middot/together';
const positions = ['למעלה משמאל','למעלה מימין','למטה משמאל','למטה מימין'];
const stages = {map:['show','place','look'], odd:['first','second','look'], radio:['first','second','look']};
// Whose turn it is. The third step belongs to both players.
const turns = {
  map:['מציצה ומתארת','בונה מהתיאור','משוות יחד'],
  odd:['בחירה ראשונה','בחירה שנייה','פותחות יחד'],
  radio:['עורכת ראשונה','עורכת שנייה','משדרות יחד'],
};
const button = (action,label,cls='duo-quiet',extra='') => '<button type="button" class="'+cls+'" data-duo="'+action+'" '+extra+'>'+label+'</button>';
const drawing = (box, body, cls='') => '<svg aria-hidden="true" focusable="false" viewBox="0 0 '+box+'"'+(cls ? ' class="'+cls+'"' : '')+'>'+body+'</svg>';
// The two pins keep the outlines that the voice names: a circle and a triangle.
const blanket = '<circle cx="50" cy="50" r="42" fill="#d9573f"/><path fill="none" stroke="#fff1dc" stroke-width="7" opacity=".85" d="M30 14v72M50 9v82M70 14v72M14 30h72M9 50h82M14 70h72"/><circle cx="50" cy="50" r="42" fill="none" stroke="#9d3726" stroke-width="5"/>';
const tent = '<path fill="#23707b" stroke="#17505a" stroke-width="5" stroke-linejoin="round" d="M50 9 95 89H5z"/><path fill="#f7e2ac" d="m50 24 20 63H30z"/><path fill="none" stroke="#17505a" stroke-width="4" d="M50 24v63"/>';
const pin = kind => drawing('100 100', kind ? tent : blanket, 'duo-pin');
const speaker = drawing('24 24','<path d="M4 9.5h4L13 5v14l-5-4.5H4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>','duo-line-icon');
const envelope = drawing('48 34','<path fill="#fff6df" stroke="#a5793b" stroke-width="2" d="M2 2h44v30H2z"/><path fill="none" stroke="#a5793b" stroke-width="2" d="m2 3 22 17L46 3"/><circle cx="24" cy="20" r="6" fill="#b8452f"/>','duo-envelope');
const covers = {
  map:'<rect x="4" y="4" width="55" height="42" rx="7" fill="#d9ebc6"/><rect x="61" y="4" width="55" height="42" rx="7" fill="#cfe5bb"/><rect x="4" y="48" width="55" height="42" rx="7" fill="#cfe5bb"/><rect x="61" y="48" width="55" height="42" rx="7" fill="#d9ebc6"/><g transform="translate(14 7) scale(.36)">'+blanket+'</g><g transform="translate(71 50) scale(.36)">'+tent+'</g>',
  odd:'<rect x="4" y="4" width="112" height="86" rx="9" fill="#b98350"/><g fill="#fffaf0"><rect x="11" y="11" width="46" height="34" rx="5"/><rect x="63" y="11" width="46" height="34" rx="5"/><rect x="11" y="50" width="46" height="34" rx="5"/><rect x="63" y="50" width="46" height="34" rx="5"/></g><path fill="#9e3e2a" d="m34 19 9 17H25z"/><circle cx="86" cy="28" r="9" fill="#2460a7"/><circle cx="34" cy="67" r="7.5" fill="none" stroke="#9e3e2a" stroke-width="4"/><circle cx="86" cy="67" r="14" fill="#9e3e2a"/>',
  radio:'<rect x="4" y="4" width="112" height="86" rx="9" fill="#27345c"/><rect x="49" y="15" width="22" height="38" rx="11" fill="#f4cf87"/><path fill="none" stroke="#f4cf87" stroke-width="4" stroke-linecap="round" d="M40 41a20 20 0 0 0 40 0M60 62v14M47 78h26"/><path fill="none" stroke="#8fc6d8" stroke-width="4" stroke-linecap="round" d="M29 28a18 18 0 0 0 0 24M19 21a30 30 0 0 0 0 38M91 28a18 18 0 0 1 0 24M101 21a30 30 0 0 1 0 38"/>',
};

function chooseMap(previous = []) {
  const choices = positions.flatMap((_,circle) => positions.flatMap((__,triangle) =>
    circle === triangle || (circle === previous[0] && triangle === previous[1]) ? [] : [[circle,triangle]]));
  return choices[Math.floor(Math.random()*choices.length)];
}

function board(id, points, interactive=false) {
  const squares=positions.map((pos,i)=>{
    const kind=points.indexOf(i);
    const label = pos + (kind === 0 ? ', שמיכה, עיגול' : kind === 1 ? ', אוהל, משולש' : ', ריק');
    const tile = kind < 0 ? '' : pin(kind);
    return interactive ? '<button type="button" data-duo-cell="'+i+'" aria-label="'+label+'">'+tile+'</button>' :
      '<span role="img" aria-label="'+label+'">'+tile+'</span>';
  }).join('');
  return '<div class="duo-grid" dir="ltr" data-duo-board="'+id+'">'+squares+'</div>';
}
// Words for describing a corner, on the edges they name.
const compass = inner => '<div class="duo-field"><b class="up" aria-hidden="true">למעלה</b><b class="left" aria-hidden="true">שמאל</b>'+inner+
  '<b class="right" aria-hidden="true">ימין</b><b class="down" aria-hidden="true">למטה</b></div>';

function shape(i) { return '<i aria-hidden="true" class="duo-shape '+oddShapes[i].css+'"></i>'; }

export function renderMiddotDuo(root, parts=[], api={}) {
  const activity=duoActivities.find(a=>a.id===parts[0]), kind=activity?.id;
  let step=0, original=kind==='map' ? chooseMap() : [], picks=[], ideas=false, prompter;

  function draw(focusHeading=false) {
    clearTimeout(prompter);
    const suffix=stages[kind]?.[step];
    let scene=kind ? kind+'-'+suffix : 'hall';
    if (activity && step===2) scene=ideas ? 'odd-inspect' : duoResultCue(kind,original,picks);
    const {id,voice,text}=duoNarration(scene,picks[0]);
    api.setNarration?.({id,speaker:voice,text,auto:false});
    const heading=ideas ? 'החותמות מקרוב' : activity?.title || 'ניסוי בשניים';
    let prompt=duoPrompt(scene,picks[0]), play='', actions='';
    if (!activity) {
      play='<div class="duo-menu">'+duoActivities.map(a=>
        '<a href="'+base+'/'+a.id+'">'+drawing('120 94',covers[a.id])+'<span><strong>'+a.title+'</strong><small>'+a.hint+'</small></span></a>').join('')+'</div>';
    } else if (kind==='map') {
      if (step===0) {
        play=compass(board('original',original)); actions=button('pass','להסתיר ולמסור','duo-main');
      } else if (step===1) {
        const placed=Math.min(2,picks.length);
        play=compass(board('copy',picks,true));
        actions='<span class="duo-next" data-duo-status role="status">'+(placed<2 ? pin(placed) : '')+['בחרי תא לעיגול','עכשיו תא למשולש','שתי הצורות על הלוח'][placed]+'</span>'+
          button('compare','להניח מפה ליד מפה','duo-main',placed===2?'':'disabled');
      } else {
        play='<div class="duo-boards"><figure><figcaption>מפת המקור</figcaption>'+board('original',original)+'</figure><figure><figcaption>המפה מהתיאור</figcaption>'+board('copy',picks)+'</figure></div>';
      }
    } else if (kind==='odd') {
      if (step<2) {
        play='<div class="duo-shapes">'+oddShapes.map((s,i)=>'<button type="button" data-duo-pick="'+i+'" aria-label="'+s.label+'">'+shape(i)+'<span>'+s.name+'</span></button>').join('')+'</div>';
        if (step) actions='<span class="duo-next">'+envelope+'הבחירה הראשונה במעטפה סגורה</span>';
      } else {
        play='<div class="duo-pair">'+picks.map((i,n)=>{
          const order=n?'שנייה':'ראשונה', stamp=oddShapes[i];
          const label='<span class="duo-stamp-copy"><small>בחירה '+order+'</small><strong>'+stamp.name+'</strong>'+
            (ideas?'<span id="duo-detail-'+n+'">'+stamp.why+'</span>':'')+'</span>';
          return ideas?button('read-shape','<span class="duo-stamp">'+shape(i)+'</span>'+label+speaker,'duo-card','data-shape="'+i+'" aria-describedby="duo-detail-'+n+'" aria-label="הקראת הפרט בחותמת '+stamp.name+', בחירה '+order+'"'):
            '<div class="duo-card"><span class="duo-stamp">'+shape(i)+'</span>'+label+'</div>';
        }).join('')+'</div>';
        if (!ideas) actions=button('ideas','להציץ מקרוב בחותמות','duo-main');
      }
    } else if (kind==='radio') {
      if (step<2) {
        const options=step===0?openings:twists[picks[0]];
        play='<div class="duo-lines">'+options.map((line,i)=>'<button type="button" data-duo-pick="'+i+'">'+prose(line)+'</button>').join('')+'</div>';
        // The second editor continues the line that is already on air.
        if (step) prompt='<q class="duo-on-air">'+prose(openings[picks[0]])+'</q> '+prompt.slice(openings[picks[0]].length+1);
      } else {
        play='<div class="duo-script">'+[radioLine(picks[0]).text,radioLine(picks[0],picks[1]).text].map((line,n)=>'<div data-duo-line="'+n+'"><div><small>'+['הפתיח','התפנית'][n]+'</small><strong>'+prose(line)+'</strong></div>'+
          button('read',speaker,'duo-listen','data-line="'+n+'" aria-label="הקראת '+(n?'התפנית':'הפתיח')+'"')+'</div>').join('')+'</div>';
        actions=button('air','לשדר את המבזק','duo-main');
      }
    }
    if (activity && step===2) {
      const again=kind==='map'?'להחליף תפקידים עם מפה חדשה':'להחליף תפקידים ולנסות שוב';
      actions+=button('again',again,actions ? 'duo-quiet' : 'duo-main');
    }
    root.innerHTML='<section dir="rtl" class="duo-room" data-duo-game="'+(kind||'hall')+'" data-duo-stage="'+(suffix||'hall')+'" data-duo-cue="'+scene+'">'+
      '<nav class="duo-bar"><a href="'+(activity?base:'#knowledge/middot')+'">→ '+(activity?'לבחירת ניסוי':'בחזרה לסיפורים')+'</a>'+(activity?'<a href="#knowledge/middot">לסיים כאן</a>':'')+'</nav>'+
      '<div class="duo-paper'+(actions?'':' duo-solo')+'"><header>'+(activity?'<ol class="duo-turns" aria-label="התורות במשחק">'+turns[kind].map((name,i)=>
        '<li'+(i===step?' aria-current="step"':'')+'><i aria-hidden="true">'+(i<2?i+1:'1+2')+'</i>'+name+'</li>').join('')+'</ol>':'')+
      '<h1 tabindex="-1">'+heading+'</h1>'+(ideas?'':'<p data-duo-prompt>'+prompt+'</p>')+'</header><div class="duo-play">'+play+'</div>'+
      (actions?'<div class="duo-actions">'+actions+'</div>':'')+'</div></section>';
    if(focusHeading)root.querySelector('h1').focus({preventScroll:true});
  }

  // Asking to hear one line turns the sound on, like the speaker in the header.
  function soundOn() { if (window.AstroVoice?.muted) window.AstroVoice.enableSound(); }
  function onAir(line) {
    root.querySelectorAll('[data-duo-line]').forEach((el,n)=>el.toggleAttribute('data-on-air',n===line));
  }
  // One bulletin from the two editors, in one go. With the sound off, the light
  // moves from line to line so that they can read it aloud themselves.
  function broadcast() {
    const lines=[radioLine(picks[0]),radioLine(picks[0],picks[1])];
    clearTimeout(prompter);
    if (window.AstroVoice?.muted) {
      let line=-1;
      const turn=()=>{ line++; onAir(line); if (line<2) prompter=setTimeout(turn,1200+lines[line].text.length*75); };
      return turn();
    }
    window.AstroVoice?.play(false,{id:lines[0].id,speaker:'pip',text:lines.map(line=>line.text).join(' '),perform(audio,done) {
      let line=-1;
      const failed=()=>done('ההקלטה לא נטענה.');
      const next=()=>{
        const src=window.AstroVoiceLines?.[lines[++line]?.id]?.src;
        if (!src) return done();
        onAir(line);
        audio.onended=next;
        audio.onerror=failed;
        audio.src=src;
        audio.play()?.catch(failed);
      };
      next();
      return ()=>{ onAir(-1); audio.onended=audio.onerror=null; };
    }});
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
        soundOn();
        window.AstroVoice?.play(false,{id:line.id,speaker:line.voice,text:line.text});
        return;
      }
      case 'air': broadcast(); return;
      case 'read-shape': {
        const i=Number(el.dataset.shape);
        soundOn();
        window.AstroVoice?.play(false,{id:'middot-duo-odd-detail-'+(i+1),speaker:'kepler',text:oddShapes[i].why});
        return;
      }
      case 'pass': step=1; break;
      case 'compare': if(picks.length!==2)return;step=2;break;
      case 'ideas':
        ideas=true;draw();
        root.querySelector('[data-duo="read-shape"]')?.focus({preventScroll:true});return;
      case 'again': step=0;picks=[];ideas=false;if(kind==='map')original=chooseMap(original);break;
      default:return;
    }
    draw(true);
  }
  const wakePointer=restPointer(root);
  root.addEventListener('click',click);draw();
  const dispose=()=>{clearTimeout(prompter);wakePointer();root.removeEventListener('click',click);api.stopNarration?.();};
  dispose.refreshProgress=()=>{};
  return dispose;
}
