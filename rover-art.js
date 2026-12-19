import { directions } from './rover-model.js';

// All positions are in the same map coordinates as the interpreter. One
// logical square has a shallow front face so the edges remain easy to count.
const X = x => 80*x+40;
const Y = y => 74*y+37;

function describe({start,goal,width,height,rocks,gems,signs={}}) {
  const where = (x,y) => 'שורה '+(Number(y)+1)+' עמודה '+(Number(x)+1);
  const list = cells => cells.map(c=>where(...c.split(','))).join(', ');
  return ['לוח של '+height+' שורות מלמעלה ו־'+width+' עמודות משמאל',
    'הרובוט ב'+where(start.x,start.y)+' פונה '+directions[start.d], 'התחנה ב'+where(goal.x,goal.y),
    gems.length?'גבישים ב'+list(gems):'',rocks.length?'סלעים ב'+list(rocks):'',
    ...Object.entries(signs).map(([cell,d])=>'חץ '+directions[d]+' ב'+list([cell]))].filter(Boolean).join('. ');
}

const defs = `<defs>
  <linearGradient id="rv-tile" x2=".2" y2="1"><stop stop-color="#fff4b5"/><stop offset=".25" stop-color="#ffdc9d"/><stop offset="1" stop-color="#eaa279"/></linearGradient>
  <linearGradient id="rv-hull" x1=".2" y1="0" x2=".7" y2=".9"><stop stop-color="#fff"/><stop offset=".5" stop-color="#ffecd1"/><stop offset="1" stop-color="#c97954"/></linearGradient>
  <radialGradient id="rv-helmet" cx=".5" cy="0" r="1"><stop stop-color="#396275"/><stop offset=".54" stop-color="#102440"/><stop offset="1" stop-color="#1d152c"/></radialGradient>
  <g id="rv-cell">
    <path d="M2 30h76v36q0 12-12 12H14Q2 78 2 66Z" fill="#ad5945" stroke="#743844" stroke-width="2"/>
    <rect x="2" y="2" width="76" height="69" rx="11" fill="url(#rv-tile)" stroke="#ffe9a7" stroke-width="2"/>
    <path d="M7 20v-4q0-8 8-8h20" stroke="#fff9d7" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M67 64h-9l11-10Z" fill="#b56752" opacity=".38"/>
  </g>
  <g id="rv-boulder">
    <ellipse cy="16" rx="31" ry="14" fill="#622f42" opacity=".53"/>
    <path d="M-30 11-21-12-9-22 13-26 24-12 29 13 9 23-12 21Z" fill="#4d3354" stroke="#392941" stroke-width="2"/>
    <path d="M-30 11-21-12-9-22 13-26 24-12 10-6 0 8Z" fill="#856183"/>
    <path d="m-21-12 13-10 21-4-8 10Z" fill="#cc9f99"/>
    <path d="m10-6 14-6 5 25-15 6Z" fill="#372845"/>
    <path d="m-14 2 12-13 7 4-9 12Z" fill="#634065"/>
  </g>
  <g id="rv-gem">
    <ellipse cy="20" rx="17" ry="6" fill="#5c3547" opacity=".58"/>
    <g class="rv-glint">
      <path d="M0-28 18-9 13 9 0 23-13 9-18-9Z" stroke="#124668" stroke-width="3" fill="#00ddd8"/>
      <path d="M0-28-6-7 0 23 6-7Z" fill="#e5ffff"/>
      <path d="M-18-9-6-7 0 23-13 9ZM18-9 6-7 0 23 13 9Z" fill="#007aa8"/>
      <path d="M0-28-18-9-6-7Z" fill="#9effff"/>
      <path d="M13-29l2 6 7 3-7 2-2 6-2-6-7-2 7-3Z" fill="white"/>
    </g>
  </g>
  <g id="rv-station">
    <ellipse cy="9" rx="34" ry="25" fill="#773a28" stroke="#fff4bb" stroke-width="2"/>
    <ellipse cy="6" rx="31" ry="22" fill="#ffab35" stroke="#fff9af" stroke-width="4"/>
    <ellipse cy="6" rx="26" ry="17" fill="#514065" stroke="#ffe263" stroke-width="2.5" stroke-dasharray="6 4"/>
    <path d="M-12 10H12L6 4H3V-11H-3V4H-6Z" fill="#fff1c1" stroke="#432b47" stroke-width="2"/>
    <g transform="rotate(-38 0 -13)">
      <path d="M-19-22a19 19 0 0 0 38 0Z" fill="#fff9d5" stroke="#53354a" stroke-width="2.5"/>
      <path d="M-15-19q3 9 13 10" stroke="#f5b454" stroke-width="4" fill="none"/>
      <path d="M0-20v-11" stroke="#382941" stroke-width="3"/><circle cy="-29" r="4" fill="#ffa323" stroke="#633447" stroke-width="2"/>
      <path d="M-9-35Q0-43 9-35" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>
    </g>
  </g>
  <g id="rv-wheel">
    <rect width="12" height="20" rx="4" fill="#282039" stroke="#180f22" stroke-width="2"/>
    <path d="M0 5h12M0 10h12M0 15h12" stroke="#72617c" stroke-width="2.5"/>
  </g>
  <g id="rv-bot">
    <ellipse rx="31" ry="25" cy="5" fill="#572e41" opacity=".55"/>
    <use href="#rv-wheel" x="-31" y="-18"/><use href="#rv-wheel" x="19" y="-18"/>
    <use href="#rv-wheel" x="-30" y="6"/><use href="#rv-wheel" x="18" y="6"/>
    <rect x="-24" y="-24" width="48" height="49" rx="20" fill="url(#rv-hull)" stroke="#632f33" stroke-width="2.4"/>
    <rect x="-21" y="-21" width="42" height="29" rx="12" fill="url(#rv-helmet)" stroke="#ca884f" stroke-width="2"/>
    <path d="M-11 11H11L8 24H-8Z" fill="#f86824"/>
    <path d="M-15 15-19 23" stroke="#402036" stroke-width="3"/><circle cx="-19" cy="23" r="5" fill="#ff8d19" stroke="#77302f" stroke-width="2"/>
    <g fill="#54f8f6">
      <ellipse cx="-9" cy="-8" rx="4.3" ry="8"/><ellipse cx="9" cy="-8" rx="4.3" ry="8"/>
    </g>
    <path d="M-14-13 -11-15M5-13 8-15" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M0-35 11-20-11-20Z" stroke="#632f33" stroke-width="5" stroke-linejoin="round"/>
    <path d="M0-35 11-20-11-20Z" stroke="#fffbdc" stroke-width="2.5" stroke-linejoin="round" fill="#ff661d"/>
  </g>
</defs>`;

export function field(board) {
  const {width,height,start,goal,rocks,gems} = board;
  let floor='';
  for (let row=0; row<height; row++) for(let col=0; col<width; col++)
    floor += `<use href="#rv-cell" x="${col*80}" y="${row*74}"/>`;
  function pieces(names,id) {
    return names.map(name=>{
      const [x,y]=name.split(',');
      return `<use href="#rv-${id}" x="${X(x)}" y="${Y(y)}" data-cell="${name}"/>`;
    }).join('');
  }
  const arrows=Object.entries(board.signs || {}).map(([cell,d])=>{
    const [x,y]=cell.split(',');
    return `<g transform="translate(${X(x)} ${Y(y)}) rotate(${d*90})"><rect x="-30" y="-30" width="60" height="60" rx="12" fill="#243053" stroke="#fff" stroke-width="2"/><path d="M-7 22H7V-1H22L0-24-22-1H-7Z" fill="#ffe884"/></g>`;
  }).join('');
  return `<svg dir="ltr" viewBox="-10 -12 ${width*80+20} ${height*74+28}" role="img" aria-label="${describe(board)}">
    ${defs}<g class="rv-floor">${floor}</g>${arrows}
    <path class="rv-preview" d="" stroke="#165876" fill="none" stroke-width="6" stroke-dasharray="2 11" stroke-linecap="round"/>
    <path class="rv-track" d="" stroke="#6a3474" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="rv-track" d="" stroke="#fff" fill="none" stroke-width="3" stroke-dasharray="4 9" stroke-linecap="round"/>
    <use href="#rv-station" x="${X(goal.x)}" y="${Y(goal.y)}"/>
    ${pieces(rocks,'boulder')}${pieces(gems,'gem')}
    <g class="rv-car" style="transform:translate(${X(start.x)}px,${Y(start.y)}px)">
      <g class="rv-hop"><g class="rv-heading" style="transform:rotate(${start.d*90}deg)"><use href="#rv-bot"/></g></g><g class="rv-event"></g>
      <g class="rv-sensor" opacity="0">
        <rect x="-14" y="-14" width="28" height="28" rx="7" fill="#ffe884" stroke="#203456" stroke-width="2"/>
        <path d="M0 9V-9M-8-1L0-9 8-1" fill="none" stroke="#203456" stroke-linejoin="round" stroke-width="4"/>
      </g>
    </g>
    <g class="rv-projection" opacity="0">
      <circle r="31" stroke="#143668" fill="#65eaff48" stroke-width="3" stroke-dasharray="5 5"/>
      <rect x="-23" y="-13" width="46" height="26" rx="6" fill="#17497d" stroke="#cafaff" stroke-width="2"/>
      <rect x="-17" y="-19" width="34" height="37" rx="11" fill="#5dd9ff" stroke="#143668" stroke-width="3"/>
      <rect x="-14" y="-16" width="28" height="20" rx="8" fill="#123461"/>
      <path d="M-6-9v6M6-9v6M-6 12H6" stroke="#e6ffff" stroke-width="5" stroke-linecap="round"/>
      <path d="M0-39 13-22-13-22Z" stroke="#123461" stroke-width="6" stroke-linejoin="round"/>
      <path d="M0-39 13-22-13-22Z" stroke="white" stroke-width="2" stroke-linejoin="round" fill="#00bbf0"/>
      <g class="rv-obstruction" opacity="0" transform="translate(0 -32)">
        <circle r="13" fill="#b22241" stroke="white" stroke-width="3"/>
        <path d="M-5-5 5 5M-5 5 5-5" stroke="white" stroke-width="4" stroke-linecap="round"/>
      </g>
    </g>
  </svg>`;
}

function pathFor(board, frames) {
  let points = `M${X(board.start.x)} ${Y(board.start.y)}`;
  for (const f of frames) {
    if(f.over){
      const [x,y]=f.over.split(',');
      points+=`Q${X(x)+(f.d%2?0:54)} ${Y(y)-(f.d%2?54:0)} `;
    } else points+='L';
    points+=X(f.x)+' '+Y(f.y);
  }
  return points;
}

function ripple(car) {
  if (car.blocked) {
    const unit=car.d*90;
    return `<g transform="rotate(${unit}) translate(0 -31)">
      <circle r="13" fill="#b22241" stroke="#fff" stroke-width="3"/>
      <path d="M-6 -6L6 6M-6 6L6 -6" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;
  }
  if (car.arrow || car.over || car.distance || car.justPicked) return `<circle class="rv-pulse" r="28" stroke="${car.arrow?'#ffef39':'#5bfff8'}" stroke-width="6" fill="none"/>`;
  return '';
}

export function drawStep(root, board, frames, i) {
  const car = frames[i] || board.start;
  const soFar = frames.slice(0,i+1);
  const trail = pathFor(board,soFar);
  for(const line of root.querySelectorAll('.rv-track')) line.setAttribute('d',trail);
  let angle=board.start.d;
  for(const step of soFar) {
    const delta = (step.d - angle % 4 + 4)%4;
    angle += delta===3 ? -1 : delta;
  }
  const bot = root.querySelector('.rv-car');
  bot.style.transform=`translate(${X(car.x)}px,${Y(car.y)}px)`;
  root.querySelector('.rv-heading').style.transform=`rotate(${angle*90}deg)`;
  // Keep the floor arrow readable while the rover is parked on top of it.
  const sign=board.signs[car.x+','+car.y];
  const sensor=root.querySelector('.rv-sensor');
  sensor.setAttribute('opacity',sign===undefined?'0':'1');
  if(sign!==undefined)sensor.setAttribute('transform',`translate(-26 22) rotate(${sign*90})`);
  const burst=root.querySelector('.rv-event');
  const previous=frames[i-1]?.picked?.length || 0;
  burst.innerHTML=ripple({...car,justPicked:car.picked?.length>previous});
  const jump=root.querySelector('.rv-hop');
  jump.getAnimations?.().forEach(a=>a.cancel());
  if (car.over && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const lift=car.d%2?'translateY(-27px)':'translateX(27px)';
    jump.animate([{transform:'none'},{transform:lift+' scale(1.22)'},{transform:'none'}],
      {duration:340,easing:'ease-in-out'});
  }
  for(const obj of root.querySelectorAll('[data-cell]')) obj.classList.toggle('rv-picked',car.picked?.includes(obj.dataset.cell) || false);
  const count=root.querySelector('.rv-cargo');
  if(count)count.textContent=(car.picked?.length || 0)+' / '+board.gems.length;
}

// Rewind the changed suffix and play the new one. Matching frame coordinates
// alone is insufficient when a loop, jump or turn ends on a familiar cell.
// CSS angles stay unwrapped so north -> west is a left turn of 90 degrees.
export function previewMotion(start, previous, frames) {
  let prefix=0;
  while(prefix<previous.length && prefix<frames.length) {
    const a=previous[prefix], b=frames[prefix];
    if(a.cmd!==b.cmd || a.lap!==b.lap || a.i!==b.i) break;
    prefix++;
  }
  const original=[start,...previous];
  let from=original.at(-1), angle=from.d;
  const pose=(x,y)=>({transform:`translate(${x}px,${y}px) rotate(${angle*90}deg)`});
  const keys=[pose(X(from.x),Y(from.y))];
  function add(to,jump) {
    const delta=(to.d-from.d+4)%4;
    angle+=delta===3 ? -1 : delta;
    if(jump) {
      const [x,y]=jump.split(',');
      keys.push(pose(X(x)+(to.d%2?0:27),Y(y)-(to.d%2?27:0)));
    }
    keys.push(pose(X(to.x),Y(to.y)));
    from=to;
  }
  for(let i=previous.length; i>prefix; i--) add(original[i-1],original[i].over);
  for(const frame of frames.slice(prefix)) add(frame,frame.over);
  return keys;
}

// Show only the learner's program. Neither the target program nor a success
// verdict is needed for this layer. The actual rover and cargo stay untouched.
export function projection(root,board,frames,previous) {
  const ghost=root.querySelector('.rv-projection');
  ghost.getAnimations?.().forEach(a=>a.cancel());
  const end=frames.at(-1);
  ghost.setAttribute('opacity',end?'1':'0');
  root.querySelector('.rv-preview').setAttribute('d',end?pathFor(board,frames):'');
  root.querySelector('.rv-field').classList.toggle('rv-planning',!!end);
  if(!end) return;
  ghost.setAttribute('transform',`translate(${X(end.x)} ${Y(end.y)}) rotate(${end.d*90})`);
  ghost.querySelector('.rv-obstruction').setAttribute('opacity',end.blocked?'1':'0');
  if(previous && ghost.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const keys=previewMotion(board.start,previous,frames);
    if(keys.length>1) ghost.animate(keys,{duration:Math.min(850,180*(keys.length-1)),easing:'ease-in-out'});
  }
}

// Four stars restore one channel of the radio. Each broadcast is replayable
// from the map and survives device changes through the existing stage proofs.
export const channels = [
  {name:'ביפּ', skill:'צעדים ופניות', color:'#ffc460', wish:'יש פה מישהו? אפילו גרב?',
    parts:['קלטתי רשרוש קטן.','מישהו החזיר לי נפנוף!','״אני … רגע … שומעים?״']},
  {name:'נוֹבָה', skill:'איסוף גבישים', color:'#fc95bb', wish:'למה הגביש הזה עושה קולות?',
    parts:['הגביש מתנדנד.','משהו דופק מבפנים!','נפתח סדק קטנטן…']},
  {name:'לוּלָה', skill:'לולאות', color:'#a9e8b4', wish:'הלו? הלו? הלו?',
    parts:['״יש כאן הד!״','״הד, הד, הד…״','״תעצרו את הלולאה!״']},
  {name:'קְפִיץ', skill:'קפיצות', color:'#a7baff', wish:'יש לי מזל. הבאתי מצנח!',
    parts:['מצאתי את המצנח!','פרשתי אותו!','רגע. איך נוחתים?']},
  {name:'פִּיקְסֶל', skill:'תנאים', color:'#64efed', wish:'יש פה ריח של משהו טעים…',
    parts:['שלט בצורת משולש.','יש עליו עיגולי זיתים!','מתקרבת לתנור…']},
  {name:'שֶׁלֶג', skill:'גלישה', color:'#fff4c5', wish:'מישהו הזמין החלקה על הקרח?',
    parts:['אני גולש!','עוד קצת…','איפה הבלמים?!']},
];

const hats = [
  '<path d="M40 23V10"/><circle cx="40" cy="9" r="6" fill="#ff8869"/><circle cx="38" cy="7" r="2" fill="white" stroke="none"/>',
  '<path d="M36 24C4 32 4 2 15 5Q27 7 36 24ZM44 24C76 32 76 2 65 5Q53 7 44 24Z"/><circle cx="40" cy="20" r="8"/>',
  '<path d="M40 24V10M13 8L66 12"/><ellipse cx="22" cy="9" rx="16" ry="5"/><ellipse cx="57" cy="11" rx="16" ry="5"/>',
  '<path d="M23 27L18 6L35 20M57 27L62 6L45 20"/><path d="M26 26L23 16L30 23M54 26L57 16L50 23" stroke="#fff5d5"/>',
  '<path d="M30 26Q18 26 19 10L38 15L53 3L55 16L68 11L54 28Z"/>',
  '<path d="M16 28Q18 6 40 7T64 28Z" fill="#51ceff"/><circle cx="40" cy="7" r="6"/><path d="M31 19L28 13M43 17V10M54 21L56 16" stroke="white"/>',
];

export function robot(index, lit) {
  return `<svg class="rv-friend" viewBox="0 0 80 78" aria-hidden="true" stroke="#14213f" stroke-linejoin="round" stroke-width="2.5" fill="${channels[index].color}">
    <ellipse cx="40" cy="73" rx="22" ry="4" fill="#101931" opacity=".45" stroke="none"/>
    <g class="rv-float">
      <rect x="3" y="31" width="74" height="21" rx="7"/>
      ${hats[index]}
      <rect x="10" y="18" width="60" height="49" rx="${[18,24,13,19,8,21][index]}"/>
      <path d="M18 54Q40 64 63 54L59 61Q39 70 21 61Z" fill="#653d72" opacity=".35" stroke="none"/>
      <rect x="16" y="26" width="48" height="31" rx="14" fill="#132441"/>
      <path d="M17 30Q20 22 31 22H45" fill="none" stroke="#fffdf4" stroke-linecap="round" stroke-width="3"/>
      <g fill="#9cfcfa" stroke="none">
        ${lit ? '<path d="M24 41q5-10 10 0M46 41q5-10 10 0" stroke="#a0fffe" stroke-linecap="round" stroke-width="4" fill="none"/>' :
          '<g class="rv-blink"><ellipse cx="29" cy="39" rx="4" ry="6"/><ellipse cx="51" cy="39" rx="4" ry="6"/></g>'}
        <path d="${lit?'M33 46H47Q40 59 33 46':'M37 48Q40 51 43 48'}" stroke="#a0fffe" stroke-linecap="round" stroke-width="2"/>
      </g>
    </g>
  </svg>`;
}
