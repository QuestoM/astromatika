import assert from 'node:assert/strict';

// The isolates that keep a number in order inside Hebrew, removed for reading.
export const plain = text => String(text).replace(/[\u2066-\u2069]/g,'');

// A canvas that remembers where things were drawn, in screen pixels.
export function recorder(width, height) {
  const points = [], texts = [], lines = [], stack = [];
  let m = [1,0,0,1,0,0], path = [];
  const at = (x,y) => [m[0]*x+m[2]*y+m[4], m[1]*x+m[3]*y+m[5]];
  const mark = (...corners) => corners.forEach(([x,y]) => points.push(at(x,y)));
  const times = n => { const [a,b,c,d,e,f] = m; m = [a*n[0]+c*n[1],b*n[0]+d*n[1],a*n[2]+c*n[3],b*n[2]+d*n[3],a*n[4]+c*n[5]+e,b*n[4]+d*n[5]+f]; };
  const pixels = () => parseFloat(context.font.match(/[\d.]+(?=px)/)[0]);
  const context = {
    textAlign:'start', textBaseline:'alphabetic',
    save(){stack.push(m);}, restore(){m=stack.pop();}, resetTransform(){m=[1,0,0,1,0,0];}, setTransform(...n){m=n;},
    translate(x,y){times([1,0,0,1,x,y]);}, rotate(a){times([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]);},
    beginPath(){path=[];}, closePath(){}, setLineDash(){}, fill(){}, clearRect(){}, fillRect(){},
    createLinearGradient:() => ({addColorStop(){}}),
    stroke(){path.slice(1).forEach((end,i) => lines.push({from:path[i],to:end,color:context.strokeStyle}));},
    moveTo(x,y){path=[at(x,y)];mark([x,y]);}, lineTo(x,y){path.push(at(x,y));mark([x,y]);},
    roundRect(x,y,w,h){assert.ok(w>=0&&h>=0);mark([x,y],[x+w,y+h]);}, strokeRect(x,y,w,h){mark([x,y],[x+w,y+h]);},
    arc(x,y,r){mark([x-r,y-r],[x+r,y+r]);}, ellipse(x,y,rx,ry,turn){
      const w=Math.hypot(rx*Math.cos(turn),ry*Math.sin(turn)), h=Math.hypot(rx*Math.sin(turn),ry*Math.cos(turn));
      mark([x-w,y-h],[x+w,y+h]);},
    measureText(text){
      const ems=[...plain(text)].reduce((sum,letter)=>sum+(/[יוןז׳״·.,1 ]/.test(letter)?.32:.58),0);
      return {width:ems*pixels()};
    },
    fillText(text,x,y){
      const size=pixels(), wide=context.measureText(text).width, middle=context.textBaseline==='middle';
      const from={center:x-wide/2,left:x,right:x-wide}[context.textAlign], top=y-size*(middle?.36:.72);
      const [[left,up],[right,down]]=[at(from,top),at(from+wide,top+size*.72)];
      texts.push({text:String(text),pixels:size*m[0],left,top:up,right,bottom:down});
      mark([from,top],[from+wide,top+size*.82]);
    },
  };
  return {points,texts,lines,canvas:{width:0,height:0,clientWidth:width,clientHeight:height,dataset:{},
    getContext:() => context,getBoundingClientRect:() => ({width,height}),setAttribute(){}}};
}

// Does a straight line pass through the box of a word?
export function crosses({from,to}, box) {
  // Clip the line to the box: what is left of 0..1 lies inside it.
  let start = 0, end = 1;
  for (const [a,b,low,high] of [[from[0],to[0],box.left,box.right],[from[1],to[1],box.top,box.bottom]]) {
    if (a===b) { if (a<=low || a>=high) return false; continue; }
    const [near,far] = [(low-a)/(b-a),(high-a)/(b-a)].sort((x,y) => x-y);
    start = Math.max(start,near); end = Math.min(end,far);
  }
  return start<end;
}

// Pairs of words that were written over each other.
export const collisions = texts => texts.flatMap((a,i) => texts.slice(i+1)
  .filter(b => Math.min(a.right,b.right)-Math.max(a.left,b.left)>=1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>=1)
  .map(b => plain(a.text)+' / '+plain(b.text)));
