// Illustrations read the same numerical state as the answer check. Sizes below are
// CSS pixels; backing-store scaling is handled once to keep text sharp on phones.
const ink='#eaf4f2', soft='#b7ced5', amber='#ffbd70', violet='#d6b4ff', mint='#8be4c2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function stroke(c, points, color=soft, width=1, dash=[]) {
  c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
}
function label(c,content,x,y,{size=12,color=ink,align='center',weight=600}={}) {
  c.font=weight+' '+size+'px Rubik, system-ui, sans-serif';
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(content),x,y);
}
function disk(c,x,y,r,color,edge) {
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
  if(edge){c.lineWidth=2;c.strokeStyle=edge;c.stroke();}
}
function box(c,x,y,w,h,r,bg,edge) {
  c.beginPath();c.roundRect(x,y,Math.max(0,w),Math.max(0,h),Math.min(r,w/2,h/2));c.fillStyle=bg;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke();}
}
function star(c,x,y,r) {
  c.beginPath();for(let i=0;i<10;i++){
    const t=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;
    if(i)c.lineTo(x+rr*Math.cos(t),y+rr*Math.sin(t));else c.moveTo(x+rr*Math.cos(t),y+rr*Math.sin(t));
  }
  c.closePath();c.fillStyle=amber;c.fill();
}
function priceChart(c,w,h,p,r) {
  const race=p.g.race;
  const lanes=race?Math.min(58,Math.max(24,h*.23)):0;
  const padL=30,padR=12,top=17+lanes,bottom=h-27,xd=12;
  const configure=!race&&(p.free||p.level===2);
  const maxValue=configure?108:Math.max(p.g.base+p.g.rate*xd,(r.head||0)+(p.g.otherRate||0)*xd);
  const maxY=10*Math.ceil(maxValue/10);
  const X=x=>padL+(w-padL-padR)*x/xd,Y=y=>bottom-(bottom-top)*y/maxY;
  if(race){
    const head=r.head;
    const finish=Math.max(r.r*xd,head+p.g.otherRate*xd);
    for(const [i,d,color] of [[0,r.value,amber],[1,r.other,violet]]){
      const y=7+i*lanes*.43, from=padL, to=w-padR;
      stroke(c,[[from,y+2],[to,y+2]],'#99afb466',1.5);
      for(let j=0;j<=4;j++){const x=from+(to-from)*j/4;stroke(c,[[x,y],[x,y+4]],'#bbcaca',1);}
      // Distinct player markers and lane names support monochrome vision.
      const x=from+(to-from)*d/finish;
      if(i===0)disk(c,x,y+1,4.7,color,'#253448');
      else{c.fillStyle=color;c.save();c.translate(x,y+1);c.rotate(Math.PI/4);c.fillRect(-4,-4,8,8);c.restore();}
      label(c,i?'ב׳':'א׳',padL-13,y+2,{size:10,color});
    }
  }
  for(let j=0;j<=4;j++){
    const y=maxY*j/4;
    stroke(c,[[padL,Y(y)],[w-padR,Y(y)]],'#8aafc233');
    if(j===0||j===4||j===2)label(c,Number(y.toFixed(1)),padL-5,Y(y),{size:10,color:soft,align:'right'});
  }
  for(let x=0;x<=xd;x+=2){
    stroke(c,[[X(x),top],[X(x),bottom]],'#8aafc222');
    label(c,x,X(x),bottom+10,{size:10,color:soft});
  }
  stroke(c,[[padL,top],[padL,bottom],[w-padR,bottom]],'#b3cbd0',1.4);
  label(c,race?'מ׳':'₪',padL-13,top-8,{size:10,color:soft});label(c,race?'שנ׳':'ק״מ',w-12,h-7,{size:10,color:soft});
  stroke(c,[[X(0),Y(r.f)],[X(xd),Y(r.f+r.r*xd)]],amber,3);
  if(r.other!==null){
    stroke(c,[[X(0),Y(r.head)],[X(xd),Y(r.head+p.g.otherRate*xd)]],violet,3,[7,3]);
    disk(c,X(r.d),Y(r.other),4,violet,'#182e43');
  }
  if(configure && !p.free){
    for(const [x,y] of [[p.g.x1,p.g.y1],[p.g.x2,p.g.y2]]){
      stroke(c,[[X(x)-5,Y(y)-5],[X(x)+5,Y(y)+5]],mint,2.5);
      stroke(c,[[X(x)+5,Y(y)-5],[X(x)-5,Y(y)+5]],mint,2.5);
    }
  }
  if(!configure){stroke(c,[[X(r.d),bottom],[X(r.d),Y(r.value)]],soft,1,[3,3]);disk(c,X(r.d),Y(r.value),5,amber,'#263448');}
}
function balances(c,w,h,p,r){
  const cx=w/2,half=Math.min(w*.27,150),cy=h*.57;
  const delta=clamp((r.l-r.r)/Math.max(9,(r.l+r.r)/3),-1,1)*Math.min(h*.13,22);
  const base=h-9;
  stroke(c,[[cx,cy-3],[cx,base-3]],'#8aa5ba',7);
  stroke(c,[[cx-26,base],[cx+26,base]],'#bbcbcf',5);
  stroke(c,[[cx-half,cy+delta],[cx+half,cy-delta]],'#f0d19d',5);
  disk(c,cx,cy,5,'#b7a183','#2b4156');
  const drawPan=(x,y,boxes,units,color,side)=>{
    const panW=Math.min(w*.39,165),panY=y-7,itemsY=panY-18;
    stroke(c,[[x,y+2],[x,panY]],color,3);
    stroke(c,[[x-panW/2,panY-4],[x-panW*.40,panY+1],[x+panW*.40,panY+1],[x+panW/2,panY-4]],color,3);
    const itemW=Math.min(17,(panW-37)/Math.max(1,boxes));
    const totalW=boxes*itemW+(units?27:0);
    const left=x-totalW/2;
    for(let i=0;i<boxes;i++) {
      const xx=left+i*itemW;
      box(c,xx,itemsY,itemW-2,17,2,'#946a4f',amber);
      stroke(c,[[xx+2,itemsY+3],[xx+itemW-4,itemsY+13]],'#e5ba83',1);
    }
    if(units){
      const xx=left+boxes*itemW;
      box(c,xx,itemsY+1,26,16,4,'#5a6285',violet);
      label(c,units,xx+13,itemsY+9,{size:11});
    }
    label(c,side,x,h-13,{size:12,color});
  };
  drawPan(cx-half,cy+delta,r.lb,r.lu,amber,'כתום');
  drawPan(cx+half,cy-delta,r.rb,r.ru,violet,'סגול');
}
function mapGeometry(w,h) {
  const left=22,right=w-18,top=14,bottom=h-16;
  return {X:x=>left+(right-left)*(x+5)/10,Y:y=>bottom-(bottom-top)*(y+5)/10,
    xValue:x=>clamp(Math.round((x-left)*10/(right-left)-5),-5,5),
    yValue:y=>clamp(Math.round((bottom-y)*10/(bottom-top)-5),-5,5)};
}
function gridMap(c,w,h,p,r) {
  const {X,Y}=mapGeometry(w,h);
  for(let n=-5;n<=5;n++){
    const key=n===0;
    stroke(c,[[X(n),Y(-5)],[X(n),Y(5)]],key?'#b4d8d9':'#88b4c23b',key?1.6:1);
    stroke(c,[[X(-5),Y(n)],[X(5),Y(n)]],key?'#b4d8d9':'#88b4c23b',key?1.6:1);
    if(n===-5||n===0||n===5||n===-2||n===2){
      label(c,n,X(n),h-6,{size:10,color:soft});
      if(n)label(c,n,11,Y(n),{size:10,color:soft});
    }
  }
  const G=([x,y])=>[X(x),Y(y)];
  if(p.level>0&&!p.free){
    if(p.level===2){
      stroke(c,[G(p.g.start),G(p.g.far)],amber,2,[5,4]);
      disk(c,...G(p.g.far),5,violet); label(c,'ב',X(p.g.far[0])+7,Y(p.g.far[1])-4,{color:violet,size:13});
    } else stroke(c,[G(p.g.start),[X(r.x),Y(r.y)]],amber,2,[5,4]);
    disk(c,...G(p.g.start),5,amber);label(c,'א',X(p.g.start[0])+8,Y(p.g.start[1])-4,{color:amber,size:13});
  }
  const x=X(r.x),y=Y(r.y);
  disk(c,x,y,7,'#275151',mint);disk(c,x,y,2,mint);
  label(c,'X',w-6,Y(0)-7,{size:10,color:ink});label(c,'Y',X(0)-8,8,{size:10,color:ink});
}
function tiles(c,x,y,cols,rows,unit,fill,inkEdge,highlight) {
  if(!cols||!rows||unit<=0)return;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    c.fillStyle=highlight?.(i,j)||fill;c.fillRect(x+i*unit+.5,y+j*unit+.5,Math.max(.6,unit-1),Math.max(.6,unit-1));
  }
  c.strokeStyle=inkEdge;c.lineWidth=1.4;c.strokeRect(x,y,cols*unit,rows*unit);
}
function scalePlan(c,w,h,p,r){
  const left=w*.21,right=w*.70,base=h-25;
  const unit=Math.max(2,Math.min((w*.54-14)/Math.max(7,r.w),(h-48)/Math.max(6,r.h),16));
  const original={x:left-p.g.w*unit/2,y:base-p.g.h*unit},newX=right-r.w*unit/2;
  tiles(c,original.x,original.y,p.g.w,p.g.h,unit,'#af844e',amber);
  tiles(c,newX,base-r.h*unit,r.w,r.h,unit,'#4d9691',mint);
  label(c,'תכנית '+p.g.w+' × '+p.g.h,left,h-11,{size:11,color:amber});
  label(c,'דגם '+r.w+' × '+r.h,right,h-11,{size:11,color:mint});
  stroke(c,[[w*.38,14],[w*.38,h-20]],'#adc2ca7a',1,[3,5]);
}
function bags(c,w,h,p,r) {
  const draw=(x,ww,stars,total,name)=>{
    const top=12,bottom=h-22;
    box(c,x,top,ww,bottom-top,10,'#253b50','#9bb0be');
    const cols=Math.max(1,Math.ceil(Math.sqrt(Math.max(1,total)*ww/Math.max(16,bottom-top))));
    const rows=Math.max(1,Math.ceil(total/cols)),dx=(ww-12)/cols,dy=(bottom-top-10)/rows;
    const radius=Math.max(2,Math.min(dx*.32,dy*.36,12));
    for(let i=0;i<total;i++){
      const xx=x+6+(i%cols+.5)*dx, yy=top+5+(Math.floor(i/cols)+.5)*dy;
      if(i<stars)star(c,xx,yy,radius);else{disk(c,xx,yy,radius*.72,'#856da2',violet);}
    }
    label(c,name,x+ww/2,h-10,{size:12,color:soft});
  };
  if(r.dual || p.level===1&&!p.free){
    const refStars=r.dual?p.g.a:p.g.unitStar,refTotal=r.dual?p.g.aN:p.g.unitStar+p.g.unitDot;
    draw(w*.05,w*.42,refStars,refTotal,r.dual?'שק א׳':'שק לדוגמה');
    draw(w*.53,w*.42,r.star,r.total,r.dual?'שק ב׳':'השק שלך');
  } else draw(w*.20,w*.60,r.star,r.total,'שק ההגרלה');
}
function tileWorkshop(c,w,h,p,r) {
  const N=r.n,rect=r.rect,lin=p.level===0&&!p.free;
  const cols=rect?N+r.k:lin?Math.max(p.g.start,p.g.step):r.side;
  const rows=rect||lin?N:r.side;
  const unit=Math.max(2,Math.min((w*.78)/cols,(h-42)/rows,20));
  const left=(w-cols*unit)/2,top=(h-rows*unit)/2-4;
  if(lin){
    for(let row=0;row<rows;row++) tiles(c,left,top+row*unit,row===0?p.g.start:p.g.step,1,unit,row===rows-1?'#ae8254':'#4e928e',row===rows-1?amber:mint);
  }else{
    tiles(c,left,top,cols,rows,unit,'#4e928e',mint,(x,y)=>(x===cols-1||y===rows-1)?'#c08a4c':'');
  }
  label(c,'שלב '+N,w/2,h-10,{color:soft,size:11});
}
const diagrams={linear:priceChart,balance:balances,graph:gridMap,scale:scalePlan,chance:bags,growth:tileWorkshop};
export function drawFive(canvas,p,reading) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w<15||h<15)return;
  const ratio=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  const c=canvas.getContext('2d');
  if(!c)return;
  c.setTransform(ratio,0,0,ratio,0,0);
  const gradient=c.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,'#18374a');gradient.addColorStop(1,'#242b43');
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  c.save();c.lineJoin='round';c.lineCap='round';
  diagrams[p.id](c,w,h,p,reading.result);c.restore();
}
export function pointOnFiveMap(canvas,event) {
  const bounds=canvas.getBoundingClientRect(),m=mapGeometry(bounds.width,bounds.height);
  return {x:m.xValue(event.clientX-bounds.x),y:m.yValue(event.clientY-bounds.y)};
}
