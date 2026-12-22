// The board is a schematic route, not a drawing of the actual position,
// length or branching of vessels. Keys are in physiological flow order.
export const stations=['ריאות','לב שמאל','תאים','לב ימין'];
export const destinations={
  leg:{label:'שריר ברגל',tour:'effort'},
  arm:{label:'שריר ביד',tour:'elbow'},
  brain:{label:'מוח',tour:'memory'},
};
export const circuits=[
  ['הכדורית שיצאה לדרך','leg',0,'0ooo1/o###o/o###o/3ooo2'],
  ['החבל מסתובב','leg',0,'0ooo1/o###o/o#2oo/3oo##'],
  ['הגביע באוויר','arm',1,'0oo1o/o###o/oo3#o/##oo2'],
  ['מתקפת דגדוגים','leg',2,'0o###/ooo3#/o1ooo/##oo2'],
  ['המילים של השיר','brain',0,'0ooo1/ooo3o/##ooo/##o2o'],
  ['מחיאות כפיים','arm',3,'0o#oo/ooo3o/o###2/o1ooo'],
  ['מה התשובה?','brain',2,'0o###/ooooo/o#1o2/o3ooo'],
  ['קפיצה כפולה','leg',1,'0oooo/ooo1o/oo##o/3ooo2'],
  ['סולו תופים','arm',2,'0oooo/o#oo2/ooo3o/#1ooo'],
  ['סיבוב מהזיכרון','brain',3,'0oooo/oo2o3/1oooo/ooo##'],
].map(([title,organ,start,rows],index)=>({title,organ,start,rows,index}));
export const circuitCount=circuits.length;
// Practice cycles through the ten layouts with two different rotations
// of the stops. Only variants 0–3 of an unfinished level are persisted.
export const practiceCount=circuitCount*2;
export const nextPracticeVariant=board=>(board.variant+1)%practiceCount;
export const side=5;
export const near=(a,b)=>Math.abs(a%side-b%side)+Math.abs(Math.floor(a/side)-Math.floor(b/side))===1;

// Rotate the stations between layouts and change obstacles after an assisted
// run so that repeating the sequence of taps can't complete a solo run.
export function boardFor(level,variant=0){
  const round=circuits[level];
  const shape=variant ? circuits[(level+variant*3)%circuitCount] : round;
  const rows=shape.rows.split('/').map(s=>variant%2?[...s].reverse().join(''):s);
  if(variant%4>1)rows.reverse();
  const tiles=rows.join('').split('').map(x=>x==='#'?-2:x==='o'?-1:(Number(x)+level+variant)%4);
  const stops=[0,1,2,3,4].map(offset=>tiles.indexOf((round.start+offset)%4));
  const names=stations.slice();
  names[2]=destinations[round.organ].label;
  return {...round,variant,stops,tiles,names};
}
export function legFor(board,trail){
  return trail.slice(1).filter(pos=>board.tiles[pos]>=0).length;
}
export function obstruction(board,trail,target){
  if(!Number.isInteger(target)||!near(trail.at(-1),target)||!(board.tiles[target]>=-1))return 'gap';
  const next=board.stops[legFor(board,trail)+1];
  if(target===next)return '';
  if(trail.includes(target)&&target!==trail[0])return 'crossed';
  return board.tiles[target]>=0?'wrong':'';
}
// The way to a site further along the same row or column. Only free dots may
// lie between, so a station is never passed without choosing it.
export function stretch(board,trail,target){
  const from=trail.at(-1),row=Math.floor(from/side)===Math.floor(target/side);
  if(from===target||!(board.tiles[target]>=-1)||!row&&from%side!==target%side)return [];
  const step=Math.sign(target-from)*(row?1:side),way=[];
  for(let n=from+step;n!==target;n+=step){
    if(board.tiles[n]!==-1||trail.includes(n))return [];
    way.push(n);
  }
  return [...way,target];
}
export function validTrail(board,trail){
  return Array.isArray(trail)&&trail.length<=20&&trail[0]===board.stops[0]&&
    trail.every((n,i)=>i===0||!obstruction(board,trail.slice(0,i),n))&&legFor(board,trail)<4;
}

// Look ahead through the whole circuit. A locally shortest line can trap
// the courier behind its own trail, so a hint must leave a way back too.
export function guide(board,trail){
  const visited=new Set(trail);
  function walk(at,leg){
    if(leg===4)return [];
    const next=board.stops[leg+1];
    const distance=n=>Math.abs(n%side-next%side)+Math.abs(Math.floor(n/side)-Math.floor(next/side));
    for(const n of [at+1,at-1,at+side,at-side].sort((a,b)=>distance(a)-distance(b))){
      if(!near(n,at)||!(board.tiles[n]>=-1))continue;
      if(n!==next && (visited.has(n)||board.tiles[n]>=0))continue;
      visited.add(n);
      const part=walk(n,leg+Number(n===next));
      if(part)return [n,...part];
      visited.delete(n);
    }
  }
  return walk(trail.at(-1),legFor(board,trail));
}

export function oxygenTurn(board,trail,attempt){
  if(attempt===trail.at(-2))return {trail:trail.slice(0,-1),event:'undo'};
  const error=obstruction(board,trail,attempt);
  if(error)return {trail,event:error};
  const path=[...trail,attempt];
  if(legFor(board,path)===4)return {trail:path,event:'finish'};
  if(!guide(board,path))return {trail:path,event:'trapped'};
  return {trail:path,event:board.tiles[attempt]>=0?'stop'+board.tiles[attempt]:''};
}
