// Each recipe is a tested witness, never an answer key. A different program
// wins as long as it respects the same memory, terrain, cargo and end point.
// F = one cell forward, L/R = quarter turn in place. A loop replays its whole
// block, keeping both position and heading from the previous iteration.
export const missions = [
  { title:'צעד אחר צעד', prompt:'start', limit:4, paths:['FF','FFF','FFFF'] },
  { title:'פנייה במקום', prompt:'turn', limit:4, paths:['RF','LFF','RFF','LF','RFFF','LFFF'] },
  { title:'מאחורי הסלע', prompt:'turn', limit:5, paths:['FRF','FFLF','FRFF','FFLFF','FLFF','FFRF'] },
  { title:'פקודה מיותרת', prompt:'bug', limit:6, paths:['FLF','FRFF','FFLF','FFRFF'] },
  { title:'מטען כחול', prompt:'gems', limit:6, paths:['FFRFF','FFFLF','FRFFF','FFLFFF'] },
  { title:'בין המכתשים', prompt:'gems', limit:6, paths:['FRFLF','FLFFLF','FFRFLF','FLFRFF','FFLFLF','FRFFRF'] },
  { title:'תקלה במשלוח', prompt:'bug', limit:6, paths:['FLFRF','FRFRF','FLFLF','FRFLF'] },
  { title:'הלולאה הראשונה', prompt:'loop', limit:2, paths:['F3','FF2','FF3'] },
  { title:'מדרגות בחלל', prompt:'loop', limit:4, paths:['FRFL2','FLFR3','FRFL3','FLFR2'] },
  { title:'סיבוב סביב המכתש', prompt:'loop', limit:4, paths:['FFL3','FFFR3','FFR3','FFFL3'] },
  { title:'תקלה בלולאה', prompt:'bug', limit:5, paths:['FRFL2','FLFR3','FFR3','FFFL3'] },
  { title:'האות האחרון', prompt:'loop', limit:6, paths:['FFRFLF2','FLFFR3','FFRFL3','FFLFRF2','FRFFL3','FFLFR3'] },
];

const vectors = [[0,-1],[1,0],[0,1],[-1,0]];
export const directions = ['למעלה','ימינה','למטה','שמאלה'];
export const commands = {F:'צעד',L:'שמאלה',R:'ימינה'};
const point = (x,y) => x+','+y;

function step({x,y,d},cmd) {
  if (cmd==='F') return {x:x+vectors[d][0], y:y+vectors[d][1], d};
  return {x,y,d:(d+(cmd==='R'?1:3))%4};
}

export function missionAt(level, seed) {
  const mission = missions[level-1];
  if (!mission || !Number.isSafeInteger(seed) || seed < 1) throw Error('Unknown rover mission');
  // Variants that just rotate the board still have the same proof ID.
  const variant = (seed-1) % mission.paths.length;
  const recipe = mission.paths[variant];
  const code = recipe.replace(/\d$/, '');
  const times = Number(recipe.slice(code.length)) || 1;
  const d = (seed-1+Math.floor((seed-1)/mission.paths.length))%4;
  const trace = [{x:0,y:0,d}];
  let car = trace[0];
  for (const cmd of code.repeat(times)) {
    car = step(car,cmd);
    if (cmd==='F') trace.push(car);
  }
  // Keep the long side horizontal on the long-haul maps. This preserves
  // the same program and relative heading, while making each cell legible
  // above the control pad on a short phone.
  const span = key => Math.max(...trace.map(p=>p[key]))-Math.min(...trace.map(p=>p[key]));
  if (span('y')>3 && span('y')>span('x')) {
    for (const p of trace) [p.x,p.y,p.d]=[-p.y,p.x,(p.d+1)%4];
  }
  // The field follows the route, with room for alternative approaches.
  const xs = trace.map(p=>p.x), ys = trace.map(p=>p.y);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const width = Math.max(4,Math.max(...xs)-minX+1);
  const height = Math.max(3,Math.max(...ys)-minY+1);
  const dx = Math.floor((width-1-Math.max(...xs)-minX)/2);
  const dy = Math.floor((height-1-Math.max(...ys)-minY)/2);
  const path = trace.map(({x,y,d})=>({x:x+dx,y:y+dy,d}));
  const lane = new Set(path.map(p=>point(p.x,p.y)));
  // A crystal at the bend makes the intent of a route visible. Later missions
  // switch from single checkpoints to collecting one per loop or corner.
  const gems = [];
  if (level >= 5 && level !== 8) {
    for (let i=1; i<path.length-1; i++) {
      const {x,y,d} = path[i];
      if (path[i+1].d!==d && (level!==9 && level!==12 || i%2===1)) gems.push(point(x,y));
    }
  }
  const rocks = [];
  if (level >= 3) {
    const free = [];
    for(let y=0; y<height; y++) for(let x=0; x<width; x++) {
      const cell = point(x,y);
      if (!lane.has(cell)) free.push(cell);
    }
    // Place rocks only off the witness path. No retry-based random generation.
    for(let i=0; i<Math.ceil((width*height)/6) && free.length; i++) {
      rocks.push(...free.splice((seed*11+level*7+i*3)%free.length,1));
    }
  }
  // Debugging missions start with one spurious forward instruction before
  // the first turn. Learners may repair that program or write their own.
  const broken = mission.prompt==='bug' ? code.replace(/[LR]/, 'F$&') : '';
  return {...mission,level,seed,variant,code,times,broken,width,height,rocks,gems,
    start:path[0],goal:path.at(-1)};
}

export function execute(board, code, times) {
  const {width,height,start,goal,rocks,gems,limit,level} = board;
  if (!/^[FLR]+$/.test(code) || code.length>limit || level===1 && /[^F]/.test(code) ||
    !Number.isInteger(times) || times<1 || times>3 || level<8 && times!==1) throw Error('Invalid rover program');
  const frames = [];
  const picked = new Set();
  let car = start;
  for(let lap=1; lap<=times; lap++) {
    for(let i=0; i<code.length; i++) {
      const next = step(car,code[i]);
      const cell = point(next.x,next.y);
      const blocked = next.x<0 || next.x>=width || next.y<0 || next.y>=height || rocks.includes(cell);
      if (!blocked) {
        car = next;
        if (gems.includes(cell)) picked.add(cell);
      }
      frames.push({...car,i,lap,picked:[...picked],blocked});
      if (blocked) return {frames, result:'blocked'};
    }
  }
  const docked = car.x===goal.x && car.y===goal.y;
  return {frames,result:!docked?'short':picked.size<gems.length?'missing':'ok'};
}
