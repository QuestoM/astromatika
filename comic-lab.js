// The six keepsakes teach through their moving parts. Every step is reversible
// or retryable and lives only while the reader has the contraption open.
const tau = Math.PI * 2;
const wrap = (value, count) => ((value % count) + count) % count;
const polar = (x,y,r,t) => [x + r*Math.sin(t), y - r*Math.cos(t)];
const ink = '#17263b', gold = '#ffd553', cream = '#fff7dc', mint = '#69f2d3', coral = '#ff896e';
const text = (x,y,s,size=20,fill=cream) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle">${s}</text>`;
const circle = (x,y,r,fill,stroke='none',w=2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const line = (x,y,u,v,color,width=3) =>
  `<path d="M${x},${y}L${u},${v}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const star = (x,y,r,color) => '<polygon fill="' + color + '" points="' +
  Array.from({length:10},(_,i) => polar(x,y,r*(i%2 ? .62 : 1),tau*i/10).join(',')).join(' ') + '"/>';
const moving = (transform,parts) =>
  '<g data-cxl-motion style="transform:'+transform+'">'+parts+'</g>';
const rotate = (x,y,angle,parts) => '<g transform="translate('+x+' '+y+')">'+
  moving('rotate('+angle+'deg)',parts)+'</g>';
const button = (label,key,icon='') => ({label,key,icon});
const success = (result,turn=1) => ({result,turn});
const retry = hint => ({hint,turn:0});
const shift = turn => ({turn});

function kepler(chapter, seed) {
  // Light two missing stars, not just the first guess.
  const reverse = chapter >= 5 && chapter < 8;
  const double = chapter >= 8;
  const stride = 1 + (chapter + seed) % Math.min(chapter + 2,8);
  const start = double ? 1 + seed % 9 : 1 + seed % 12;
  const series = Array.from({length:4},(_,i) =>
    double ? start * 2**i : start + (reverse ? 3-i : i) * stride);
  const rule = double ? 'כופלים ב־2' : (reverse ? 'מחסירים ' : 'מוסיפים ') + stride;
  let lit = 2;
  const choices = () => {
    const n = series[Math.min(lit,3)];
    const wrong = Math.max(1, Math.min(n-1, Math.ceil(stride/2)));
    const list = [n, n+wrong, n>wrong ? n-wrong : n+wrong+1];
    return list.map((_,i) => list[(i+seed+lit)%3]);
  };
  return {
    draw() {
      const coords = [[28,63],[82,33],[136,65],[190,33]];
      let scene = '';
      for (let i=1;i<4;i++) {
        scene += line(...coords[i-1],...coords[i],i<lit ? gold : '#94a8bf',3);
      }
      coords.forEach(([x,y],i) => {
        scene += star(x,y,28,i<lit ? gold : i===lit ? mint : '#7187a1') +
          text(x,y+6,i<lit ? series[i] : i===lit ? '?' : '·',20,ink);
      });
      return {
        prompt:lit===2 ? 'בכל צעד ' + rule + '. מה יבוא אחרי ' + series[1] + '?' :
          'עוד כוכב אחד. מה יגיע אחרי ' + series[2] + '?',
        scene, alt:'סדרת הכוכבים מתחילה ב־' + series.slice(0,lit).join(', '),
        controls:choices().map(n => button(String(n))),
      };
    },
    act(i) {
      if (choices()[i] !== series[lit]) return retry('מ־' + series[0] + ' ל־' + series[1] + ' ' + rule + '. נסי אותו צעד.');
      lit++;
      return lit===4 ? success('בכל צעד ' + rule + ' עד שמגיעים ל־' + series[3] + '.',2) : shift(2);
    },
  };
}

function wheel(x,r,n,t,color,marker) {
  const pts = [];
  for (let i=0; i<n; i++) {
    for (const [f,d] of [[-.5,-3],[-.33,-3],[-.21,3],[.21,3],[.33,-3]]) {
      pts.push(polar(0,0,r+d,tau*(i+f)/n).join(','));
    }
  }
  let body = '<polygon points="'+pts.join(' ')+'" stroke="'+ink+'" stroke-width="1" fill="'+color+'"/>';
  body += circle(0,0,r-7,ink) + circle(0,0,7,color);
  for (let i=0;i<4;i++) {
    body += line(0,0,...polar(0,0,r-5,tau*i/4),color,4);
  }
  body += circle(0,0,3,cream);
  body += marker ? star(0,-r+7,9,gold) : circle(0,-r+8,5,coral,ink,1.3);
  // Use the accumulated turn, keeping the last tooth one step from the first.
  return rotate(x,53,t*360/n,body);
}

function nitza(chapter,seed) {
  const n = [6,8,10][(chapter+seed)%3];
  const distance = 1+seed%(n-1);
  let turns = 0;
  const controls = [button('שמאלה','ArrowLeft','↶'),button('ימינה','ArrowRight','↷')];
  return {
    draw() {
      const x = 76+36+3*n;
      const apart = wrap(distance-turns,n);
      return {
        prompt:'סובבי את הגלגל הזהוב עד שהכוכב יגיע לסימן המשולש.',
        scene:wheel(76,36,12,turns+(n%4===0 ? .5 : 0),gold,false) + wheel(x,n*3,n,distance-turns,'#4ccaff',true) +
          '<path d="M'+(x-8)+','+(34-3*n)+'h16l-8,13Z" fill="'+gold+'"/>',
        alt:'לגלגל הזהוב 12 שיניים ולכחול '+n+'. הכוכב נמצא '+apart+' שיניים מימין לחץ, בספירה עם כיוון השעון.',
        controls,
      };
    },
    act(i) {
      const delta = i ? 1 : -1;
      turns += delta;
      return wrap(distance-turns,n) ? shift(-delta) :
        success('כשגלגל אחד מסתובב ימינה, הגלגל שלידו מסתובב שמאלה.',-delta);
    },
  };
}

function pip(chapter,seed) {
  const moves = [
    ['LEFT','שמאלה','ArrowLeft','←',-1,0],['UP','למעלה','ArrowUp','↑',0,-1],
    ['DOWN','למטה','ArrowDown','↓',0,1],['RIGHT','ימינה','ArrowRight','→',1,0],
  ];
  const length = 2 + Math.floor((chapter-1)/3);
  const cells = [[1+seed%2,1]];
  const route = [];
  for (let i=0;i<length;i++) {
    const [x,y] = cells.at(-1);
    const possible = moves.filter(([, , , ,dx,dy]) =>
      x+dx>=0 && x+dx<4 && y+dy>=0 && y+dy<3 && !cells.some(([u,v]) => u===x+dx && v===y+dy));
    if (!possible.length) break;
    const move = possible[(seed+i*chapter)%possible.length];
    route.push(move);
    cells.push([x+move[4],y+move[5]]);
  }
  let at = 0;
  const pixel = ([x,y]) => [32+x*50,19+y*31];
  return {
    draw() {
      const next = route[at];
      const visited = cells.slice(0,at+1).map(pixel);
      let scene = '';
      for (let j=0;j<12;j++) scene += circle(...pixel([j%4,Math.floor(j/4)]),5,'#607597');
      for (let j=1;j<visited.length;j++) scene += line(...visited[j-1],...visited[j],mint,4);
      scene += star(...pixel(cells.at(-1)),14,gold);
      const [x,y] = visited.at(-1);
      if(at<route.length) scene += moving('translate('+x+'px,'+y+'px)',circle(0,0,13,coral,cream,2) +
        `<path fill="${ink}" d="M-2-6Q0-11 2-6L2-2 9 2V4L2 2 1 6 4 8H-4L-1 6 -2 2 -9 4V2L-2-2Z"/>`);
      else scene+=circle(x,y,16,'none',mint,3);
      return {
        prompt: next ? 'פיפ קיבל הוראה. לאן טסים? <bdi lang="en">'+next[0]+'</bdi>' : 'הגענו!',
        scene, alt:'טיסה '+Math.min(at+1,route.length)+' מתוך '+route.length,
        controls:moves.map(([word,label,key,icon]) => button(label,key,icon)),
      };
    },
    act(i) {
      const next = route[at];
      if (next !== moves[i]) return retry('<bdi lang="en">'+next[0]+'</bdi> זה '+next[1]+'. בחרי את החץ המתאים.');
      at++;
      const by = [-2,1,-1,2][i];
      return at===route.length ? success(next[0]+' פירושו '+next[1]+'.',by) : shift(by);
    },
  };
}

// The right side fills during waxing as seen from northern latitudes.
// Orthographic projection of the terminator gives a half-ellipse.
function moon(x,y,r,phase) {
  let lit = '';
  if (phase===4) lit = circle(x,y,r,cream);
  else if (phase!==0) {
    const side = phase>4 ? -1 : 1;
    const width = Math.cos(phase*Math.PI/4);
    const points = [];
    for (const half of [1,width]) {
      for (let i=0;i<=36;i++) {
        const t = Math.PI*(half===1 ? i : 36-i)/36;
        points.push([x+side*r*half*Math.sin(t),y-r*Math.cos(t)].join(','));
      }
    }
    lit = '<polygon points="'+points.join(' ')+'" fill="'+cream+'"/>';
  }
  return circle(x,y,r,'#344968','#bdd3e5') + lit;
}

function lyra(chapter,seed) {
  const names=['מולד','סהר מתמלא','רבע ראשון','לקראת ירח מלא','ירח מלא','אחרי ירח מלא','רבע אחרון','סהר מתמעט'];
  const target=chapter<=2 ? (seed%2)*4 : (seed+chapter)%8;
  let sun=circle(143,48,5,gold);
  for (let i=0;i<8;i++) {
    sun+=line(...polar(143,48,7,i*tau/8),...polar(143,48,9,i*tau/8),gold,1.5);
  }
  let position = (target+2+seed%5)%8;
  return {
    draw() {
      const phase=wrap(position,8);
      return {
        prompt:'הזיזי את הירח סביב הארץ עד שתראי את הצורה שבדוגמה.',
        scene:moon(35,40,26,target)+text(35,89,'דוגמה',17,gold)+moon(181,40,26,phase)+text(181,89,'אצלך',17,mint)+
          sun+circle(101,48,24,'none','#7f9eb2',1.5)+circle(101,48,11,'#65cbe7')+
          circle(98,44,5,'#4fcb94')+rotate(101,48,-position*45,circle(24,0,6,cream)),
        alt:'השמש מימין. בדוגמה '+names[target]+'. אצלך '+names[phase]+'.',
        controls:[button('שלב אחורה','ArrowLeft','←'),button('שלב קדימה','ArrowRight','→')],
      };
    },
    act(i) {
      const d = i ? 1 : -1;
      position+=d;
      return wrap(position,8)===target ? success(names[target]+'. כשהירח מקיף את הארץ משתנה החלק המואר שרואים מכאן.',d) : shift(d);
    },
  };
}

const signals = [
  ['HI','היי','....','..'],['GO','קדימה','--.','---'],['OK','בסדר','---','-.-'],
  ['UP','למעלה','..-','.--.'],['NO','לא','-.','---'],['ON','פועל','---','-.'],
  ['CAT','חתול','-.-.','.-','-'],['YES','כן','-.--','.','...'],['SUN','שמש','...','..-','-.'],
  ['MAP','מפה','--','.-','.--.'],
];
// The messages in the rooftop story can be tapped out as soon as
// their words have been revealed, then reappear as practice.
const storySignals = {
  9:['TEN','עשר','-','.','-.'],
  21:['BUS','אוטובוס','-...','..-','...'],
  47:['RONI','רוני','.-.','---','-.','..'],
  48:signals[0],
};
function roni(chapter,seed,page,round) {
  const review = page>21 && page%7===2 ? storySignals[21] : page>9 && page%7===5 ? storySignals[9] : null;
  const message = round===0 && (storySignals[page] || review);
  const [word,meaning,...parts] = message || signals[chapter<6 ? seed%6 : 6+seed%4];
  let letter=0, sent=0;
  return {
    draw() {
      const code=parts[letter] || '';
      let scene='';
      [...word].forEach((c,i) => {
        const received=letter===word.length;
        const x=108+(i-(word.length-1)/2)*(received ? 50 : 33);
        scene+=text(x,35,c,30,i===letter ? gold : i<letter ? mint : '#95acc7');
        if (received) {
          const part=parts[i];
          [...part].forEach((symbol,j)=>{
            const u=x+(j-(part.length-1)/2)*11;
            scene+=symbol==='.' ? circle(u,61,3,cream) : line(u-3,61,u+3,61,cream,3);
          });
        }
      });
      [...code].forEach((c,i) => {
        const x=108+(i-(code.length-1)/2)*45;
        const color = i<sent ? mint : i===sent ? gold : cream;
        scene+=c==='.' ? circle(x,65,9,color) : '<rect y="57" x="'+(x-17)+'" width="34" height="16" rx="5" fill="'+color+'"/>';
        if(i===sent) scene += line(x-8,86,x+8,86,gold);
      });
      return {
        prompt:'שדרי את הסימנים משמאל לימין. התחילי בצהוב.',
        scene,alt:'מורס לאות '+(word[letter]||'')+'. '+[...code].map(c=>c==='.'?'נקודה':'קו').join(', ')+'. שודרו '+sent+'.',
        controls:[button('נקודה','.','•'),button('קו','-','━')],
      };
    },
    act(i) {
      if(parts[letter][sent] !== (i ? '-' : '.'))return retry('הסימן הצהוב הוא '+(i?'נקודה קצרה':'קו ארוך')+'. נסי שוב.');
      if (++sent===parts[letter].length) { sent=0;letter++; }
      const by=i ? 3 : 1;
      return letter===word.length ? success(word==='RONI' ? 'ארבע האותיות של השם רוני עברו בנקודות ובקווים.' : word+' באנגלית זה '+meaning+'.',by) : shift(by);
    },
  };
}

function luma(chapter,seed) {
  const time = m => Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
  const start=60*(8+seed%4)+5*(seed%5+7);
  const wait=5*(2 + (chapter+seed) % Math.min(chapter+2,9));
  const target = start+wait;
  let now=start;
  return {
    draw() {
      let scene=circle(53,50,44,cream,gold,3);
      for(let i=0;i<12;i++) {
        if(i%3)scene+=circle(...polar(53,50,37,tau*i/12),1.3,ink);
        else {
          const [x,y]=polar(53,50,34,tau*i/12);
          scene+=text(x,y+5,i||12,14,ink);
        }
      }
      scene+=rotate(53,50,now/2,line(0,0,0,-22,ink,5))+
        rotate(53,50,now*6,line(0,0,0,-30,'#c3273f',4))+circle(53,50,4,ink)+
        text(154,43,time(now),30,gold)+text(154,72,'על השעון',16);
      return {
        prompt:chapter<=3 ? 'כווני את השעון לתחילת הקונצרט ב־<bdi>'+time(target)+'</bdi>.' :
          'השעה <bdi>'+time(start)+'</bdi>. כווני את השעון לעוד '+wait+' דקות.',
        scene,alt:'עכשיו '+time(now)+' על השעון.',
        controls:[button('−5','ArrowLeft'),button('+5','ArrowRight'),button('+15','ArrowUp')],
        unit:'דקות',
      };
    },
    act(i) {
      const by=[-5,5,15][i];
      if(now+by<start) return retry('זו שעת ההתחלה. הוסיפי דקות כדי להתקדם.');
      if(now>target && by>0)return retry('עברנו את השעה המבוקשת. החזירי חמש דקות.');
      now+=by;
      const byFrame = -by/5;
      return now===target ? success(time(start)+' ועוד '+wait+' דקות הן '+time(target)+'.',byFrame) : shift(byFrame);
    },
  };
}

const makers = {kepler,nitza,pip,lyra,roni,luma};
const cheers = {
  kepler:'שביל הכוכבים מואר!', nitza:'הכוכב בדיוק במקום!', pip:'פיפ נחת!',
  lyra:'שתי התמונות זהות!', roni:'השידור נקלט!', luma:'בדיוק בזמן לקונצרט!',
};
const names = {kepler:'מצפן הכוכבים',nitza:'גלגל השיניים',pip:'מטוס הדואר',lyra:'כוכב הלכת',roni:'מקלט הרדיו',luma:'שעון החול'};

// All inputs use one-based chapter and story page numbers, zero-based frames.
export function mountLab(root, {speaker,page,chapter,frame=0,onTurn,onSolved,onReplay}) {
  if (!Object.hasOwn(makers,speaker)) throw new RangeError('Unknown comic guide');
  const level = Math.min(10,Math.max(1,Math.trunc(chapter) || 1));
  const number = Math.max(1,Math.trunc(page) || 1);
  const lab = document.createElement('div');
  lab.className='cxl';
  lab.dir='rtl';
  lab.dataset.guide=speaker;
  lab.innerHTML='<section class="cxl-inside" aria-label="'+names[speaker]+'">' +
    '<div class="cxl-prompt"></div>' +
    '<div class="cxl-bench"><div class="cxl-figure" role="img" aria-label="'+names[speaker]+'">' +
    '<div class="cxl-turner"></div></div>' +
    '<svg viewBox="0 0 216 100" class="cxl-screen" dir="ltr" aria-hidden="true"></svg></div>' +
    '<div class="cxl-keys" dir="ltr"></div><span class="cxl-status" role="status" aria-atomic="true"></span></section>';
  root.replaceChildren(lab);
  const prompt=lab.querySelector('.cxl-prompt');
  const display=lab.querySelector('.cxl-screen');
  const dial=lab.querySelector('.cxl-turner');
  const keys=lab.querySelector('.cxl-keys');
  const status=lab.querySelector('.cxl-status');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  dial.style.backgroundImage='url("./assets/comic/'+speaker+'-relic.webp")';
  let puzzle, controls, done='', round=0, active=wrap(Math.trunc(frame)||0,12);
  const makeButton = i => {
    const b=document.createElement('button');
    b.type='button';
    b.dataset.cxl=String(i);
    return b;
  };
  function paint(hint='',turn=0) {
    const view=puzzle.draw();
    controls=done ? [button('לנסות שוב',null,'↻')] : view.controls;
    lab.dataset.state=done ? 'won' : hint ? 'retry' : 'active';
    prompt.innerHTML=done ? cheers[speaker] : hint || view.prompt;
    const animate=turn && !reduced.matches && dial.animate;
    const previous=animate && [...display.querySelectorAll('[data-cxl-motion]')].map(el=>el.style.transform);
    display.innerHTML=view.scene;
    dial.style.backgroundPosition=(active*100/11)+'% 50%';
    if (animate) {
      // Crossing the edge of a strip must not rewind past all twelve frames.
      const n=Math.abs(turn);
      const stops=Array.from({length:n+1},(_,i)=>wrap(active-turn+Math.sign(turn)*i,12)*100/11+'% 50%');
      dial.animate({backgroundPosition:stops},{duration:110*n,easing:'steps('+n+',end)'});
      display.querySelectorAll('[data-cxl-motion]').forEach((el,i)=>{
        if(previous[i]) el.animate({transform:[previous[i],el.style.transform]},{duration:230,easing:'ease-out'});
      });
    }
    const restore=keys.contains(document.activeElement);
    if (keys.childElementCount!==controls.length) keys.replaceChildren(...controls.map((_,i)=>makeButton(i)));
    controls.forEach(({label,icon,key},i)=>{
      const unit=!done && view.unit;
      const b=keys.children[i];
      b.setAttribute('aria-keyshortcuts', [i+1,key].filter(Boolean).join(' '));
      b.innerHTML=(icon ? '<span aria-hidden="true">'+icon+'</span>' : '') + '<bdi>'+label+'</bdi>'+
        (unit ? '<small>'+unit+'</small>' : '');
    });
    if (restore && !keys.contains(document.activeElement)) keys.firstElementChild.focus({preventScroll:true});
    lab.dataset.say=prompt.textContent+(done ? '' : ' '+view.alt);
    status.textContent=lab.dataset.say;
  }
  function next() {
    puzzle=makers[speaker](level,(number*13+level*7+round*19)%997,number,round);
    done='';
    paint();
  }
  function play(i) {
    if (!controls[i]) return;
    if (done) { round++; next(); onReplay?.(); return; }
    const step=puzzle.act(i);
    done=step.result || '';
    active=wrap(active+step.turn,12);
    paint(step.hint,step.turn);
    if (step.turn) onTurn?.(active);
    if (done) onSolved?.(done);
  }
  function click(event) {
    const action=event.target.closest('button[data-cxl]');
    if (!action || !keys.contains(action)) return;
    event.stopPropagation();
    play(Number(action.dataset.cxl));
  }
  function key(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const i=/^[1-4]$/.test(event.key) ? Number(event.key)-1 :
      controls.findIndex(control=>control.key===event.key);
    if (i>=0 && i<controls.length) {
      event.preventDefault();
      event.stopPropagation();
      if(!event.repeat) play(i);
    } else if (event.key.startsWith('Arrow') || ['Enter',' '].includes(event.key)) {
      event.stopPropagation();
    }
  }
  lab.addEventListener('click',click);
  lab.addEventListener('keydown',key);
  next();
  return () => {
    lab.removeEventListener('click',click);
    lab.removeEventListener('keydown',key);
    lab.remove();
  };
}
