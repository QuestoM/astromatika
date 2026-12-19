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
  // In the second half J leaps over one intervening tile; S reads the
  // arrow on the current tile, and G runs while the next tile is open.
  // After ":" give each S a relative bend (or "." for no arrow) and
  // each G the number of open tiles before its physical stopper.
  { title:'מעבר לסלע', prompt:'jump', limit:3, moves:'FJ', paths:['FJ','JF','FFJ','JFF','FJF'] },
  { title:'מסלול המכשולים', prompt:'jump', limit:5, moves:'LFJR', paths:['FRJ','JLF','LFFJ','FJRF','JFLLF','LJRF','JFRJ'] },
  { title:'מצנח תקול', prompt:'bug', limit:6, moves:'LFJR', paths:['FJLJ','RJF','JLFJ','FJRJF','JLFLF','JFRJF'] },
  { title:'נבחרת הקפיצה', prompt:'jumploop', repeat:true, limit:4, moves:'LFJR', paths:['JR2','JFL2','FRJ2','JL3','JRFL2','FJRF2'] },
  { title:'מי סובב את השלט?', prompt:'sign', limit:5, moves:'FS', paths:['FFSF:R','FSFF:L','FFSFF:L','FSFFF:R','FFFSF:L'] },
  { title:'אם יש חץ', prompt:'signloop', repeat:true, limit:4, moves:'FS', paths:['FSF3:R.L','FFS3:.R.','FSFF2:.L','FFSF2:R.','FSF2:.R'] },
  { title:'נוחתות על חץ', prompt:'sign', limit:6, moves:'FJS', paths:['JSFF:R','FFSJ:L','FJSJ:R','JSFFSF:LR','FJSFJ:L','JSFFSJ:RR'] },
  { title:'קפיצה לפי תנאי', prompt:'signloop', repeat:true, limit:4, moves:'FJS', paths:['JSF2:R.','FSJ2:.L','FJS3:LR.','JFS2:L.','JSF3:R.L','JSJ2:.R'] },
  { title:'קרח חלקלק', prompt:'glide', limit:4, moves:'LFGR', paths:['GRF:3','GLF:2','GRFF:4','GLFF:3','RGLF:3','LGRF:4'] },
  { title:'עד הסלע הבא', prompt:'glide', limit:5, moves:'LFGR', paths:['GRG:23','GLG:32','GRGLG:322','GLGRG:232','GRGRF:32','GLGLG:423'] },
  { title:'החץ שעל הקרח', prompt:'glide', repeat:true, limit:4, moves:'FSG', paths:['GSF2:2R3L','FGS3:3L2L2.','GSFF2:2R2R','FGSF2:2L3R','GSF3:2R2R2R'] },
  { title:'הקפיצה הביתה', prompt:'mix', repeat:true, limit:5, moves:'FJSG', paths:['GSJ2:2R2L','JGS2:2L3.','JGSF2:2R2L','FGSJ2:2R2R','GSJF2:2L2L','GSJ3:2R2R2R'] },
];

const vectors = [[0,-1],[1,0],[0,1],[-1,0]];
export const directions = ['למעלה','ימינה','למטה','שמאלה'];
export const commands = {F:'צעד',L:'שמאלה',R:'ימינה',J:'קפיצה',S:'כיוון',G:'גלישה'};
const point = (x,y) => x+','+y;

function step({x,y,d},cmd) {
  if (cmd==='F') return {x:x+vectors[d][0], y:y+vectors[d][1], d};
  return {x,y,d:(d+(cmd==='R'?1:3))%4};
}

// Build the landscape from a valid flight plan. Keep this generator
// independent of execute(), which uses only the visible board.
function expedition(mission,level,seed,variant,hints,code,times,d) {
  const route=[{x:0,y:0,d}],boulders=[],arrows=[];
  let p=route[0], marker=0;
  const forward=()=>{p=step(p,'F');route.push(p);};
  for(const cmd of code.repeat(times)) {
    if(cmd==='F') forward();
    else if(cmd==='J') {
      p=step(p,'F'); boulders.push(p); forward();
    } else if(cmd==='G') {
      const count=Number(hints[marker++]);
      for(let k=0;k<count;k++) forward();
      boulders.push(step(p,'F'));
    } else if(cmd==='S') {
      const bend=hints[marker++];
      if(bend!=='.') {p=step(p,bend);arrows.push(p);}
    } else p=step(p,cmd);
  }
  const all=[...route,...arrows,...boulders];
  const min=k=>Math.min(...all.map(p=>p[k]));
  const span=k=>Math.max(...all.map(p=>p[k]))-min(k)+1;
  if(span('y')>span('x')) for(const p of all) [p.x,p.y,p.d]=[-p.y,p.x,(p.d+1)%4];
  const width=Math.max(4,span('x')),height=Math.max(3,span('y'));
  const dx=Math.floor((width-span('x'))/2)-min('x'),dy=Math.floor((height-span('y'))/2)-min('y');
  for(const item of all){item.x+=dx;item.y+=dy;}
  const key=({x,y})=>point(x,y);
  const start=route[0],goal=route.at(-1);
  const signs=Object.fromEntries(arrows.map(p=>[key(p),p.d]));
  const rocks=[...new Set(boulders.map(key))];
  const lane=new Set(route.map(key));
  const open=route.slice(1,-1).filter(p=>signs[key(p)]===undefined);
  // Crystals at separated points encourage planning more than one segment.
  const n=Math.min(open.length,Math.ceil(route.length/4));
  const gems=Array.from({length:n},(_,i)=>key(open[Math.floor((i+.5)*open.length/n)]));
  for(let i=0;i<width*height;i++){
    const cell=point(i%width,Math.floor(i/width));
    if(!lane.has(cell)&&!rocks.includes(cell)&&(seed*5+i*3+level)%7===0) rocks.push(cell);
  }
  const broken=mission.prompt==='bug' ? code.replace(/[LR]/,'F$&') : '';
  const limit = mission.repeat || code.includes('G') ? code.length : mission.limit;
  return {...mission,level,seed,variant,code,times,broken,width,height,rocks,gems,signs,start,goal,limit};
}

export function missionAt(level, seed) {
  const mission = missions[level-1];
  if (!mission || !Number.isSafeInteger(seed) || seed < 1) throw Error('Unknown rover mission');
  // Variants that just rotate the board still have the same proof ID.
  const variant = (seed-1) % mission.paths.length;
  const [recipe,hints=''] = mission.paths[variant].split(':');
  const code = recipe.replace(/\d$/, '');
  const times = Number(recipe.slice(code.length)) || 1;
  const d = (seed-1+Math.floor((seed-1)/mission.paths.length))%4;
  if(mission.moves)return expedition(mission,level,seed,variant,hints,code,times,d);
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
    start:path[0],goal:path.at(-1),moves:level===1?'F':'LFR',repeat:level>=8,signs:{}};
}

export function execute(board, code, times) {
  const {width,height,start,goal,rocks,gems,limit,moves,signs} = board;
  if (!code || code.length>limit || [...code].some(cmd=>!moves.includes(cmd)) ||
    !Number.isInteger(times) || times<1 || times>3 || !board.repeat && times!==1) throw Error('Invalid rover program');
  const frames = [];
  const picked = new Set();
  const open = p=>p.x>=0 && p.x<width && p.y>=0 && p.y<height && !rocks.includes(point(p.x,p.y));
  let car = start;
  for(let lap=1; lap<=times; lap++) {
    for(let i=0; i<code.length; i++) {
      const cmd=code[i];
      const record=(info={})=>frames.push({...car,i,lap,cmd,picked:[...picked],blocked:false,...info});
      const move=to=>{
        car=to;
        const cell=point(car.x,car.y);
        if(gems.includes(cell))picked.add(cell);
      };
      if(cmd==='S'){
        const heading=signs[point(car.x,car.y)];
        if(heading!==undefined)car={...car,d:heading};
        record({arrow:heading!==undefined});
      } else if(cmd==='G'){
        // A finite straight line with no wrapping. Record every pass through
        // a tile so the animation, cargo counter and execution agree.
        let distance=0;
        while(open(step(car,'F'))){
          move(step(car,'F'));
          record({distance:++distance});
        }
        if(!distance)record({distance:0});
      } else {
        const first=step(car,cmd==='J'?'F':cmd);
        const next=cmd==='J'?step(first,'F'):first;
        if(!open(next)){
          record({blocked:true,target:next});
          return {frames,result:cmd==='J'?'landing':'blocked'};
        }
        move(next);
        record(cmd==='J'?{over:point(first.x,first.y)}:{});
      }
    }
  }
  const docked = car.x===goal.x && car.y===goal.y;
  if(docked && picked.size===gems.length)return {frames,result:'ok'};
  const skipped=frames.some(f=>gems.includes(f.over)&&!picked.has(f.over));
  const result=skipped?'skipped':docked?'missing':
    frames.at(-1).distance===0?'stalled':frames.at(-1).arrow===false?'ignore':'short';
  return {frames,result};
}
