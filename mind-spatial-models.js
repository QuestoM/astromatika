// Integer coordinates throughout. The drawing and accessible descriptions read
// the same data, and no hidden SVG transforms decide whether a choice is right.
const indices = n => Array.from({length:n}, (_, i) => i);
const gcd = (a,b) => b ? gcd(b,a%b) : a;

// Walk a finite set without replacement before wrapping. In particular the
// guided and the independent rounds cannot display the same starter layout.
function visit(size, level, seed) {
  let step = Math.floor(size * 0.618);
  while (gcd(step,size)!==1) step++;
  return ((seed%size)*step + level*7+3)%size;
}
const choose = (list, level, seed) => list[visit(list.length,level,seed)];
const compare = (a,b) => a-b;

function combinations(items,n) {
  if (n===0) return [[]];
  return items.flatMap((first,i)=>combinations(items.slice(i+1),n-1).map(more=>[first,...more]));
}

// The paper stays in a fixed frame. A fold folds one half onto the other,
// even when only a quarter of the original sheet is still visible.
const setups = [
  [4,4,1,'LR'], [4,4,1,'UD'], [6,6,1,'LRUD'],
  [4,4,2,'LR'], [4,4,2,'UD'], [6,6,3,'LRUD'],
  [4,4,1,'LR','UD'], [4,4,1,'UD','LR'], [6,6,1,'LR','UD'],
  [6,6,2,'UD','LR'], [8,4,2,'LR','LR'], [8,4,3,'LR','LR'],
];

export function foldModel(level, seed) {
  const [w,h,count,first,second='-'] = setups[level-1];
  const dirPairs = [...first].flatMap(a=>[...second].map(b=>[a,b].filter(d=>d!=='-')));
  const sets = combinations(indices((w*h)/(second==='-'?2:4)),count);
  const number = visit(sets.length*dirPairs.length, level, seed);
  const moves = dirPairs[number%dirPairs.length];
  const steps = [];
  let x=0, y=0, width=w, height=h;
  for (const dir of moves) {
    const vertical = dir==='L' || dir==='R';
    const axis = vertical ? x+width/2 : y+height/2;
    steps.push({width,height,x,y,dir,vertical,axis});
    if (vertical) width/=2;
    else height/=2;
    if (dir==='R') x=axis;
    if (dir==='D') y=axis;
  }
  const held = {width,height,x,y};
  const cells = indices(width*height).map(i=>w*(y+Math.floor(i/width))+x+i%width);
  const punches = sets[Math.floor(number/dirPairs.length)].map(i=>cells[i]);
  function unfold(points,folds) {
    for (const {vertical,axis} of [...folds].reverse()) {
      points = points.concat(points.map(i=>vertical
        ? i+(2*axis-1-2*(i%w)) : i+w*(2*axis-1-2*Math.floor(i/w))));
    }
    return points.sort(compare);
  }
  const opened = unfold(punches,steps);
  // Move a single punch to the next free cell. Alternatives keep the
  // symmetry, so counting holes alone will not finish the later levels.
  const alternatives = cells.filter(i=>!punches.includes(i))
    .map(i=>unfold([i,...punches.slice(1)],steps));
  const oneLess = unfold(punches,steps.slice(1));
  const choices = [opened,alternatives[0],level<=3||level===7 ? oneLess : alternatives.at(-1)];
  const trace = steps.length===1 ? [punches,opened] : [punches,oneLess,opened];
  return {w,h,steps,held,punches,choices,trace};
}

export const heights = ['אפס','אחת','שתיים','שלוש','ארבע','חמש'];
const sides = ['bottom','left','top','right'];
const towerTasks = [
  [3,1,3,1],[4,1,3,1],[3,2,3,1],[4,2,3,1],
  [3,3,3,1],[3,3,4,2],[4,3,3,2],[3,3,4,3],
  [4,3,4,3],[4,4,3,4],[4,4,4,4],[4,4,5,4],
];

// Flat silhouettes hide whether the learner actually found the tallest
// column. A palindrome also hides left-right reversals on the side tasks.
const skylineCache = new Map();
function skylineProfiles(limit,cols,sideView) {
  const key = [limit,cols,sideView].join();
  if (!skylineCache.has(key)) {
    const profiles = indices(limit**cols)
      .map(rank=>indices(cols).map(i=>1+Math.floor(rank/(limit**i))%limit))
      .filter(row=>new Set(row).size>1 && (!sideView||row.some((v,i)=>v!==row.at(-1-i))));
    skylineCache.set(key,profiles);
  }
  return skylineCache.get(key);
}

export function towerModel(level,seed) {
  const [w,h,limit,n] = towerTasks[level-1];
  const side = n===1 ? 'bottom' : sides[(seed+level-1)%n];
  const cols = (side==='bottom'||side==='top') ? w : h;
  const depth = w*h/cols;
  const profiles = skylineProfiles(limit,cols,level>5);
  const profile = choose(profiles,level,Math.floor(seed/n));
  // Work from the camera backwards, then turn the floor beneath the camera.
  // Each column gets its highest point at a different depth. No solid cube
  // may be omitted just because another one hides it in the isometric view.
  const blocks = Array(w*h);
  const front = [];
  const layout = Math.floor(seed/(profiles.length*n));
  profile.forEach((peak,across)=>{
    const at = (level+across+layout)%depth;
    for (let d=0;d<depth;d++) {
      const cell = {
        bottom:(h-d-1)*w+across, left:across*w+d,
        top:d*w+w-across-1, right:(h-across-1)*w+w-d-1,
      }[side];
      const height = d===at || peak===1 ? peak : 1+(seed+d+across+layout)%(peak-1);
      blocks[cell]=height;
      if (!d) front.push(height);
    }
  });
  const change = slot => profile.map((h,i)=>slot===i ? h%limit+1 : h);
  const choices = [profile];
  for (const cand of [front,[...profile].reverse(),change(0),change(cols-1)]) {
    if (!choices.some(o=>o.join()===cand.join())) choices.push(cand);
    if (choices.length===3) break;
  }
  return {w,h,limit,blocks,side,choices};
}

// The four badges have quarter-turn symmetry. A symbol does not betray the
// answer by being upside down, and reversing their circular order is visible.
export const stampIcons = ['ניצוץ','פרח','טבעת','פלוס','מעוין','שמש'];
function shift(order,steps) {
  const offset = ((steps%4)+4)%4;
  return order.map((_,i)=>order[(i+4-offset)%4]);
}
const turns = [
  ['+'],['-'],['++','--'],['+++','---'],['+-','-+'],
  ['++-','-++','--+','+--'],['+--+','-++-','++--','--++'],
  ['+++-','-+++','---+','+---'],['++--+','--++-','+-++-','-+--+'],
  ['++++-','----+','++-++','--+--'],['+++--+','--+---','+-+---','+--+++'],
  ['-+++--+','+---++-','+--+---','-++-+++','+--+++-','-++---+'],
];
export function turnModel(level,seed) {
  // Remove one distinct icon on each draw. With one blank in the first two
  // levels, following the blank is a useful intermediate strategy.
  const pool = [...stampIcons];
  const input = [];
  let number = visit(level<=2 ? 120 : 360,level,seed);
  while(input.length < (level<=2 ? 3 : 4)) {
    const index = number%pool.length;
    number = Math.floor(number/pool.length);
    input.push(...pool.splice(index,1));
  }
  if(input.length===3) input.push('ריק');
  const arrows = [...choose(turns[level-1],level,seed)].map(s=>s==='+' ? 1 : -1);
  const offset = (8+arrows.reduce((s,i)=>s+i,0))%4;
  const correct = shift(input,offset);
  const backwards = shift(input,offset%2 ? -offset : offset+1);
  const reflected = [correct[0],correct[3],correct[2],correct[1]];
  return {input,arrows,choices:[correct,backwards,reflected],offset};
}

// A meshing pair reverses direction. Tooth counts in the intermediate
// gears cancel. Sizes have ratio 1:2 so every final turn count is integral.
export function cogsModel(level,seed) {
  const length = [2,3,4,5,2,2,3,4,4,5,5,6][level-1];
  const mixed = level>4;
  const fixed = level===5 || level===6;
  const rank = visit(fixed ? 16 : !mixed ? 24 : 24*(2**(length-2)), level, seed);
  const clockwise = (rank&1)===0;
  const sourceRight = (rank&2)===0;
  const inputSize = fixed ? (level===5 ? 16 : 8) : (rank&4 ? 8 : 16);
  const outputSize = !mixed || (level>=9 && rank&8) ? inputSize : 24-inputSize;
  const start = (inputSize<outputSize?2:1) * (1+(fixed ? rank>>2 : (rank>>3)%3));
  const sizes = [inputSize,...indices(length-2).map(i=>
    mixed ? ((Math.floor(rank/24)>>i)&1 ? 16 : 8) : inputSize), outputSize];
  const outputClockwise = length%2===1 ? clockwise : !clockwise;
  const turns = start*inputSize/outputSize;
  const offBy = turns===start ? (start===1?2:1) : start;
  // Sometimes both distractors share a feature. A majority vote on the two
  // arrows and two counts must not reveal the correct choice.
  const distractors = [
    {cw:!outputClockwise,turns}, {cw:outputClockwise,turns:offBy},
    {cw:!outputClockwise,turns:offBy},
  ];
  distractors.splice((seed+level)%3,1);
  return {sourceRight,clockwise,start,sizes,choices:[{cw:outputClockwise,turns},...distractors]};
}

// Representatives of the eleven free cube nets. Digits are x then y.
// Reflection and half-turns give all 32 distinct wide orientations.
const nets = [
  '00 01 02 11 21 31','00 01 11 12 21 31','00 01 11 21 22 31',
  '00 01 11 21 22 32','00 01 11 21 31 32','00 10 11 21 22 31',
  '00 10 11 21 22 32','00 10 20 21 31 41','00 10 11 12 21 31',
  '01 10 11 12 21 31','01 10 11 21 22 31',
];
export const faceNames = ['כוכב','לב','ירח','טיפה','ברק','פרח'];
const wide = new Map();
for(const net of nets) {
  const points = net.split(' ').map(p=>[+p[0],+p[1]]);
  const w = 1+Math.max(...points.map(([x])=>x));
  const h = 1+Math.max(...points.map(([,y])=>y));
  for (const flag of [0,1,2,3]) {
    const cells = points.map(([x,y])=>[(flag&1)?w-x-1:x,(flag&2)?h-y-1:y]).sort();
    wide.set(cells.join(),{cells,w,h});
  }
}

// Fold the paper in 3D. Signed integers stand for the three signed unit
// axes of each local frame (right, down, normal). Opposite normals give
// opposite faces even on nets that do not contain a straight line of three.
function opposite(cells,top) {
  function walk(i,from,u,v,n,path) {
    if(n===-3) return path;
    const [x,y] = cells[i];
    const steps = [[1,0,-n,v,u],[0,1,u,-n,v],[-1,0,n,v,-u],[0,-1,u,n,-v]];
    for (const [dx,dy,a,b,c] of steps) {
      const j = cells.findIndex(([xx,yy])=>xx===x+dx && yy===y+dy);
      if (j<0 || j===from) continue;
      const found = walk(j,i,a,b,c,[...path,j]);
      if(found) return found;
    }
  }
  return walk(top,-1,1,2,3,[]);
}
const paths = [...wide.values()].flatMap(net=>
  indices(6).map(top=>({...net,top,path:opposite(net.cells,top)})));
const byDistance = [
  paths.filter(n=>n.path.length===2&&n.cells[n.top][1]===n.cells[n.path[1]][1]),
  paths.filter(n=>n.path.length===2&&n.cells[n.top][0]===n.cells[n.path[1]][0]),
  paths.filter(n=>n.path.length===3),
  paths.filter(n=>n.path.length===4),
  paths.filter(n=>n.path.length===5),
];
export function netsModel(level,seed) {
  const group = byDistance[[0,0,1,1,2,2,2,3,3,4,4,4][level-1]];
  const net = choose(group,level,seed);
  const {cells,top,path} = net;
  const result = path.at(-1);
  const names = faceNames.slice(1);
  let code = visit(120,level,seed);
  const faces = cells.map((_,i)=>{
    if(i===top) return faceNames[0];
    const index = code%names.length;
    code = Math.floor(code/names.length);
    return names.splice(index,1)[0];
  });
  const wrong = indices(6).filter(i=>i!==top && i!==result);
  const choices = [faces[result],faces[wrong[seed%4]],faces[wrong[(seed+1)%4]]];
  return {...net,faces,choices};
}
