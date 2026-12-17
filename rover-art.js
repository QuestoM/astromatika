import { directions } from './rover-model.js';

// All positions are in the same map coordinates as the interpreter. One
// logical square has a shallow front face so the edges remain easy to count.
const X = x => 80*x+40;
const Y = y => 74*y+37;

function describe({start,goal,width,height,rocks,gems}) {
  const where = (x,y) => 'שורה '+(Number(y)+1)+' עמודה '+(Number(x)+1);
  const list = cells => cells.map(c=>where(...c.split(','))).join(', ');
  return ['לוח של '+height+' שורות מלמעלה ו־'+width+' עמודות משמאל',
    'הרובוט ב'+where(start.x,start.y)+' פונה '+directions[start.d], 'התחנה ב'+where(goal.x,goal.y),
    gems.length?'גבישים ב'+list(gems):'',rocks.length?'סלעים ב'+list(rocks):''].filter(Boolean).join('. ');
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
  return `<svg dir="ltr" viewBox="-10 -12 ${width*80+20} ${height*74+28}" role="img" aria-label="${describe(board)}">
    ${defs}${floor}
    <polyline class="rv-preview" points="" stroke="#165876" fill="none" stroke-width="6" stroke-dasharray="2 11" stroke-linecap="round"/>
    <polyline class="rv-track" points="" stroke="#6a3474" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline class="rv-track" points="" stroke="#fff" fill="none" stroke-width="3" stroke-dasharray="4 9" stroke-linecap="round"/>
    <use href="#rv-station" x="${X(goal.x)}" y="${Y(goal.y)}"/>
    ${pieces(rocks,'boulder')}${pieces(gems,'gem')}
    <g class="rv-car" style="transform:translate(${X(start.x)}px,${Y(start.y)}px)">
      <g class="rv-heading" style="transform:rotate(${start.d*90}deg)"><use href="#rv-bot"/></g>
    </g>
    <g class="rv-projection" opacity="0">
      <circle r="30" stroke="#23677b" fill="none" stroke-width="3" stroke-dasharray="5 5"/>
      <path d="M0-37 10-23-10-23Z" stroke="#124564" stroke-width="5" stroke-linejoin="round"/>
      <path d="M0-37 10-23-10-23Z" stroke="#fff" stroke-width="2" stroke-linejoin="round" fill="#1ecdcc"/>
    </g>
  </svg>`;
}

export function drawStep(root, board, frames, i) {
  const car = frames[i] || board.start;
  const soFar = [board.start, ...frames.slice(0,i+1)];
  const trail = soFar.map(p=>X(p.x)+','+Y(p.y)).join(' ');
  for(const line of root.querySelectorAll('.rv-track')) line.setAttribute('points',trail);
  let angle=board.start.d;
  for(let n=1;n<soFar.length;n++) {
    const delta = (soFar[n].d - soFar[n-1].d + 4)%4;
    angle += delta===3 ? -1 : delta;
  }
  root.querySelector('.rv-car').style.transform=`translate(${X(car.x)}px,${Y(car.y)}px)`;
  root.querySelector('.rv-heading').style.transform=`rotate(${angle*90}deg)`;
  for(const obj of root.querySelectorAll('[data-cell]')) obj.classList.toggle('rv-picked',car.picked?.includes(obj.dataset.cell) || false);
}

// Only guided maps show the projected path. A learner can watch a turn
// change the arrow without moving the marker to a different square.
export function projection(root,board,frames) {
  const ghost=root.querySelector('.rv-projection');
  const path=root.querySelector('.rv-preview');
  const end=frames.at(-1);
  ghost.setAttribute('opacity',end?'1':'0');
  path.setAttribute('points',end?[board.start,...frames].map(p=>X(p.x)+','+Y(p.y)).join(' '):'');
  if (end) ghost.setAttribute('transform',`translate(${X(end.x)} ${Y(end.y)}) rotate(${end.d*90})`);
}
