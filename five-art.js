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
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  // Keep a leading minus on the left of an axis value in the Hebrew canvas.
  const direction=c.direction;
  if(typeof content==='number')c.direction='ltr';
  c.fillText(String(content),x,y);
  c.direction=direction;
}
function disk(c,x,y,r,color,edge) {
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
  if(edge){c.lineWidth=2;c.strokeStyle=edge;c.stroke();}
}
function box(c,x,y,w,h,r,bg,edge) {
  c.beginPath();c.roundRect(x,y,Math.max(0,w),Math.max(0,h),Math.max(0,Math.min(r,w/2,h/2)));c.fillStyle=bg;c.fill();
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
  const race=p.g.race, compact=h<140;
  const font=clamp(Math.min(w*.034,h*.078),10,17);
  const mark=clamp(Math.min(w*.019,h*.052),4,10);
  const lanes=race?clamp(h*.24,22,80):0;
  const padL=2.6*font,padR=1.55*font,top=font+5+lanes,bottom=h-(compact?font*1.95:font*2.6),xd=12;
  const configure=!race&&(p.free||p.level===2);
  const maxValue=configure?108:Math.max(p.g.base+p.g.rate*xd,(r.head||0)+(p.g.otherRate||0)*xd);
  const maxY=10*Math.ceil(maxValue/10);
  const X=x=>padL+(w-padL-padR)*x/xd,Y=y=>bottom-(bottom-top)*y/maxY;
  if(race){
    const finish=Math.max(r.r*xd,r.head+p.g.otherRate*xd);
    for(const [i,d,color] of [[0,r.value,amber],[1,r.other,violet]]){
      const y=mark+2+i*lanes*.51, from=padL, to=w-padR;
      stroke(c,[[from,y],[to,y]],'#99afb499',2);
      for(let j=0;j<=4;j++){const x=from+(to-from)*j/4;stroke(c,[[x,y-2],[x,y+2]],'#bbcaca',1);}
      // A circle and a diamond identify each runner even in monochrome.
      const x=from+(to-from)*d/finish;
      if(r.highlight==='runners'||r.highlight==='lead'&&i===1)
        focusBrackets(c,x-mark-3,Math.max(1,y-mark-3),mark*2+6,mark*2+6);
      if(i===0)disk(c,x,y,mark,color,'#253448');
      else{c.fillStyle=color;c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillRect(-mark*.78,-mark*.78,mark*1.56,mark*1.56);c.restore();}
      label(c,i?'ב׳':'א׳',font,y,{size:font,color});
    }
  }
  for(let j=0;j<=4;j++){
    const y=maxY*j/4;
    stroke(c,[[padL,Y(y)],[w-padR,Y(y)]],'#8aafc244');
    if(j===0||j===4||j===2&&bottom-top>=4*font) label(c,Number(y.toFixed(1)),padL-5,Y(y),{size:font,color:soft,align:'right'});
  }
  for(let x=0;x<=xd;x+=2){
    stroke(c,[[X(x),top],[X(x),bottom]],'#8aafc233');
    label(c,x,X(x),bottom+font*.68,{size:font,color:soft});
  }
  stroke(c,[[padL,top],[padL,bottom],[w-padR,bottom]],'#b3cbd0',1.7);
  if(r.highlight==='bottom-axis')stroke(c,[[padL,bottom],[w-padR,bottom]],'#f2edac',4);
  label(c,race?'מ׳':'₪',padL-4,top-font*.68,{size:font,color:soft});
  label(c,race?'שנ׳':'ק״מ',w-padR,compact?h-font*.4:h-font*.55,{size:font,color:soft});
  if(!configure)stroke(c,[[X(r.d),bottom],[X(r.d),Y(r.value)]],soft,2,[4,4]);
  const priceLine=[[X(0),Y(r.f)],[X(xd),Y(r.f+r.r*xd)]];
  if(r.highlight==='price-line'||r.highlight==='both-lines')stroke(c,priceLine,'#f2edac',8);
  if(r.highlight==='rate')stroke(c,[[X(0),Y(r.f)],[X(1),Y(r.f+r.r)]],'#f2edac',9);
  stroke(c,priceLine,amber,clamp(mark*.55,3,5));
  if(r.other!==null){
    const otherLine=[[X(0),Y(r.head)],[X(xd),Y(r.head+p.g.otherRate*xd)]];
    if(r.highlight==='both-lines')stroke(c,otherLine,'#f2edac',8,[7,4]);
    stroke(c,otherLine,violet,clamp(mark*.55,3,5),[7,4]);
    disk(c,X(r.d),Y(r.other),mark*1.3,violet,'#182e43');
  }
  if(configure && !p.free){
    for(const [x,y] of [[p.g.x1,p.g.y1],[p.g.x2,p.g.y2]]){
      const cx=X(x),cy=Y(y);
      if(r.highlight==='receipts')focusBrackets(c,cx-mark-4,cy-mark-4,2*mark+8,2*mark+8);
      for(const [color,width] of [['#163542',5],[mint,2.8]]){
        stroke(c,[[cx-mark,cy-mark],[cx+mark,cy+mark]],color,width);
        stroke(c,[[cx+mark,cy-mark],[cx-mark,cy+mark]],color,width);
      }
    }
  }
  if(!configure)disk(c,X(r.d),Y(r.value),mark*.82,amber,'#263448');
  if(r.highlight==='price-dot'||r.highlight==='opening') {
    const opening=r.highlight==='opening', x=X(opening?0:r.d), y=Y(opening?r.f:r.value);
    focusBrackets(c,x-mark-4,y-mark-4,2*mark+8,2*mark+8);
  }
}
// Parcel seams and the handled, sloped masses stay distinguishable in monochrome.
function parcel(c,x,y,size,value) {
  const left=x-size*.43, top=y-size*.84, width=size*.86, height=size*.82;
  box(c,left,top,width,height,size*.08,'#bb8354','#ffdc9e');
  const band=Math.max(2,size*.1);
  c.fillStyle='#eed19c';c.fillRect(x-band/2,top+1,band,height*.20);
  stroke(c,[[left+2,top+height*.22],[left+width-2,top+height*.22]],'#805538',Math.max(1,size*.026));
  label(c,value,x,top+height*.6,{size:Math.max(9,size*.42),color:'#182a39',weight:750});
}
function massWeight(c,x,y,size,amount) {
  const top=y-size*.84;
  c.beginPath();c.ellipse(x,top+size*.17,size*.14,size*.12,0,0,Math.PI*2);
  c.strokeStyle='#d0e5e6';c.lineWidth=Math.max(1.5,size*.042);c.stroke();
  c.beginPath();c.moveTo(x-size*.28,top+size*.22);c.lineTo(x+size*.28,top+size*.22);
  c.lineTo(x+size*.45,y-size*.035);c.lineTo(x-size*.45,y-size*.035);c.closePath();
  c.fillStyle='#bed7d5';c.fill();c.strokeStyle='#e1eeec';c.lineWidth=1;c.stroke();
  label(c,amount,x,top+size*.59,{size:Math.max(9,size*.36),color:'#193844',weight:750});
}
function focusBrackets(c,x,y,w,h) {
  // Open corners pick out existing objects without covering labels or
  // suggesting there is an extra object counted in the experiment.
  const k=Math.min(w*.20,h*.27,12);
  for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
    const xx=sx>0?x:x+w, yy=sy>0?y:y+h;
    stroke(c,[[xx+k*sx,yy],[xx,yy],[xx,yy+k*sy]],'#f2edac',Math.max(1.4,Math.min(3,k*.35)));
  }
}
function balanceCargo(c,x,bottom,width,height,boxes,weights,groups,opened,mass,beginner,addedDisk,highlight) {
  const items=[...Array.from({length:boxes},()=>({parcel:true})),...weights.map(value=>({value}))];
  if(!items.length)return;
  let cols=1,size=0;
  for(let n=1;n<=items.length;n++) {
    // Each outlined division corresponds to exactly one matched portion.
    if(groups && n!==groups)continue;
    const rows=Math.ceil(items.length/n);
    const candidate=Math.min(width/(n+.14),height/(rows*.89+.08),112);
    // When equally large parcels fit side by side, put them on the pan
    // itself. Keep vertical stacking for narrower instruments.
    if(candidate>=size){cols=n;size=candidate;}
  }
  const dx=groups?width/cols:size;
  items.forEach((item,i)=>{
    const row=Math.floor(i/cols),at=i%cols,rowLength=Math.min(cols,items.length-row*cols);
    const px=x+(at-(rowLength-1)/2)*dx,py=bottom-row*size*.89;
    if(groups) {
      const bandW=Math.min(dx*.95,size*1.04);
      box(c,px-bandW/2,py-size*.94,bandW,size*.94,Math.min(7,size*.13),'#2b4b57','#7cafa6');
    }
    if(item.parcel){
      parcel(c,px,py,size,opened?mass:beginner?'?':'x');
      if(highlight==='box')focusBrackets(c,px-size*.46,py-size*.87,size*.92,size*.86);
      if(addedDisk){
        // One physical washer per parcel, with a hole and a rim distinguishable
        // without colour; leave both the '?' and the cardboard seam visible.
        const radius=Math.max(2.2,size*.108);
        disk(c,px+size*.22,py-size*.79,radius,'#a4ded3','#e2fbeb');
        disk(c,px+size*.22,py-size*.79,radius*.4,'#27545b');
      }
    }
    else {
      const weightSize=beginner?size*Math.min(1,.70+.035*item.value):size;
      massWeight(c,px,py,weightSize,item.value);
      if(highlight==='weight')focusBrackets(c,px-weightSize*.47,py-weightSize*.85,weightSize*.94,weightSize*.84);
    }
  });
}
function balanceText(c,text,x,y,maxWidth,size,color=ink) {
  c.font='650 '+size+'px Rubik, system-ui, sans-serif';
  const fitted=Math.min(size,size*maxWidth/Math.max(1,c.measureText(text).width));
  label(c,text,x,y,{size:fitted,color,weight:650});
}
function balances(c,w,h,p,r){
  const cx=w/2, span=w*.235, panWidth=w*.435, compact=h<110;
  const legendH=compact?0:clamp(h*.11,19,35);
  if(legendH) {
    c.fillStyle='#20333f';c.fillRect(0,0,w,legendH);
    const legend=r.beginner?'? על קופסה סגורה   ·   מספר על משקולת':r.substituted?'המספר על הקופסה הוא המסה שמצאנו':'קופסה סגורה: x   ·   משקולת: מסה ביחידות';
    balanceText(c,legend,cx,legendH/2,w-14,clamp(w*.027,12,18),'#e8efee');
  }
  const headerSize=clamp(Math.min(h*.10,w*.042),11,22);
  const headerY=legendH+headerSize*.76, cargoTop=headerY+headerSize*.7+2;
  const axisY=h*(compact ? .79 : .78), footY=h-2;
  const maxTilt=Math.max(2,Math.min(h*.085,23));
  const delta=r.beginner?Math.sign(r.l-r.r)*Math.min(h*.12,32):
    clamp((r.l-r.r)/Math.max(7,(r.l+r.r)/3),-1,1)*maxTilt;
  const armWidth=clamp(w*.009,3.5,9);
  const post=clamp(h*.062,4,20);
  const metal='#aac4c7';
  const pivotWidth=Math.min(33,w*.061,h*.13);
  c.beginPath();c.moveTo(cx,axisY-2);c.lineTo(cx-pivotWidth,footY-2);
  c.lineTo(cx+pivotWidth,footY-2);c.closePath();c.fillStyle='#77969d';c.fill();
  stroke(c,[[cx-pivotWidth*1.35,footY-2],[cx+pivotWidth*1.35,footY-2]],'#d0dcda',clamp(h*.021,2,6));
  if(r.beginner && delta)stroke(c,[[cx-span-panWidth*.14,axisY],[cx+span+panWidth*.14,axisY]],'#b3c6c7',Math.max(1,armWidth*.25),[3,5]);
  stroke(c,[[cx-span,axisY+delta],[cx+span,axisY-delta]],'#dfbc89',armWidth);
  if(r.highlight==='beam')focusBrackets(c,cx-span-3,axisY-armWidth*.85-2,span*2+6,armWidth*1.7+4);
  disk(c,cx,axisY,Math.max(3,armWidth*.8),'#e1d7b2','#425766');
  const pan=(x,tilt,boxes,weights,labelText,accent)=>{
    balanceText(c,labelText,x,headerY,panWidth*.95,headerSize,accent);
    const y=axisY+tilt-post;
    stroke(c,[[x,y],[x,axisY+tilt]],metal,Math.max(2,armWidth*.6));
    const depth=clamp(h*.035,2,10);
    const left=x-panWidth*.5, right=x+panWidth*.5;
    c.beginPath();c.moveTo(left,y-depth);c.lineTo(right,y-depth);
    c.lineTo(right-panWidth*.085,y+1);c.lineTo(left+panWidth*.085,y+1);c.closePath();
    c.fillStyle='#68858d';c.fill();stroke(c,[[left,y-depth],[right,y-depth]],accent,Math.max(2,armWidth*.45));
    const bottom=y-depth-2;
    balanceCargo(c,x,bottom,panWidth*.91,Math.max(11,bottom-cargoTop),boxes,weights,r.groups,r.substituted,r.m,r.beginner,r.addedDisk,r.highlight);
  };
  pan(cx-span,delta,r.lb,r.knownLeft,'כף שמאל',amber);
  pan(cx+span,-delta,r.rb,r.knownRight,'כף ימין',mint);
  if(r.beginner)return;
  const sign=r.l===r.r?'=':r.l>r.r?'>':'<';
  const size=clamp(Math.min(w*.049,h*.13),12,32), signY=axisY-post-size*.92;
  disk(c,cx,signY,size*.58,'#162b37','#637e88');
  label(c,sign,cx,signY,{size,color:r.l===r.r?mint:amber,weight:750});
}
function mapGeometry(w,h) {
  const font=clamp(Math.min(w*.033,h*.072),10,17);
  const left=font*2.3,right=w-font*1.65,top=font*1.4,bottom=h-font*1.8;
  return {font,X:x=>left+(right-left)*(x+5)/10,Y:y=>bottom-(bottom-top)*(y+5)/10,
    xValue:x=>clamp(Math.round((x-left)*10/(right-left)-5),-5,5),
    yValue:y=>clamp(Math.round((bottom-y)*10/(bottom-top)-5),-5,5)};
}
function gridMap(c,w,h,p,r) {
  const {X,Y,font}=mapGeometry(w,h);
  for(let n=-5;n<=5;n++){
    const key=n===0;
    stroke(c,[[X(n),Y(-5)],[X(n),Y(5)]],key?'#c2dfe0':'#88b4c244',key?2:1);
    stroke(c,[[X(-5),Y(n)],[X(5),Y(n)]],key?'#c2dfe0':'#88b4c244',key?2:1);
    if(n===-5||n===0||n===5||n===-2||n===2){
      label(c,n,X(n),h-font*.61,{size:font,color:soft});
      if(n&&(Math.abs(n)===5||h>=105))label(c,n,font,Y(n),{size:font,color:soft});
    }
  }
  if(r.highlight==='x-axis')stroke(c,[[X(-5),Y(0)],[X(5),Y(0)]],'#f2edac',4);
  if(r.highlight==='y-axis')stroke(c,[[X(0),Y(-5)],[X(0),Y(5)]],'#f2edac',4);
  const G=([x,y])=>[X(x),Y(y)];
  const radius=clamp(Math.min(w*.018,h*.049),4,11);
  const station=(point,letter,color)=>{
    const [x,y]=G(point);
    disk(c,x,y,radius*.82,color);
    const nameX=x+(point[0]<5?1:-1)*(radius+font*.48);
    label(c,letter,nameX,y-radius*.55,{color,size:font+2,weight:750});
    if(r.highlight==='station'||r.highlight==='segment')
      focusBrackets(c,nameX-font*.65,y-radius*.55-font*.75,font*1.3,font*1.5);
  };
  if(p.level>0&&!p.free){
    if(p.level===2){
      if(r.highlight==='segment')stroke(c,[G(p.g.start),G(p.g.far)],'#f2edac',6,[5,4]);
      stroke(c,[G(p.g.start),G(p.g.far)],amber,2,[5,4]);
      station(p.g.far,'ב',violet);
    } else stroke(c,[G(p.g.start),[X(r.x),Y(r.y)]],amber,2,[5,4]);
    station(p.g.start,'א',amber);
  }
  const x=X(r.x),y=Y(r.y);
  disk(c,x,y,radius,'#275151',mint);disk(c,x,y,Math.max(2,radius*.32),mint);
  if(r.highlight==='marker')focusBrackets(c,x-radius-4,y-radius-4,2*radius+8,2*radius+8);
  label(c,'X',w-font*.6,Y(0)-font*.6,{size:font,color:ink});label(c,'Y',X(0)-font*.8,font*.6,{size:font,color:ink});
}
function tiles(c,x,y,cols,rows,unit,fill,inkEdge,highlight) {
  if(!cols||!rows||unit<=0)return;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    c.fillStyle=highlight?.(i,j)||fill;c.fillRect(x+i*unit+.5,y+j*unit+.5,Math.max(.6,unit-1),Math.max(.6,unit-1));
  }
  c.strokeStyle=inkEdge;c.lineWidth=1.4;c.strokeRect(x,y,cols*unit,rows*unit);
}
function scalePlan(c,w,h,p,r){
  const font=clamp(Math.min(w*.036,h*.093),11,20);
  const left=w*.20,right=w*.70,base=h-font*2.15;
  // Keep the plan and the expanding model on one unit grid, even as the child
  // changes a slider. A fixed reference is crucial when comparing perimeter.
  const maxW=p.free?Math.max(r.w,p.g.w):Math.max(r.w,p.solution.width);
  const maxH=p.free?Math.max(r.h,p.g.h):Math.max(r.h,p.solution.height);
  const unit=Math.max(.65,Math.min((w*.35-8)/p.g.w,(w*.56-8)/maxW,(base-7)/maxH,64));
  const original={x:left-p.g.w*unit/2,y:base-p.g.h*unit},newX=right-r.w*unit/2;
  tiles(c,original.x,original.y,p.g.w,p.g.h,unit,'#af844e',amber);
  tiles(c,newX,base-r.h*unit,r.w,r.h,unit,'#4d9691',mint);
  if(r.highlight==='plan')focusBrackets(c,original.x-3,original.y-3,p.g.w*unit+6,p.g.h*unit+6);
  if(r.highlight==='tile')focusBrackets(c,newX,base-r.h*unit,unit,unit);
  if(r.highlight==='model')focusBrackets(c,newX-3,base-r.h*unit-3,r.w*unit+6,r.h*unit+6);
  if(r.highlight==='perimeter'){
    const rightEdge=newX+r.w*unit,topEdge=base-r.h*unit;
    stroke(c,[[newX,base],[rightEdge,base],[rightEdge,topEdge],[newX,topEdge],[newX,base]],'#f2edac',4);
  }
  const dimensions=(a,b)=>'\u2066'+a+' × '+b+'\u2069';
  label(c,'תכנית '+dimensions(p.g.w,p.g.h),left,h-font*.78,{size:font,color:amber});
  label(c,'דגם '+dimensions(r.w,r.h),right,h-font*.78,{size:font,color:mint});
  stroke(c,[[w*.39,7],[w*.39,base]],'#adc2ca7a',1,[3,5]);
}
function bags(c,w,h,p,r) {
  const font=clamp(Math.min(w*.036,h*.095),11,20);
  const draw=(x,ww,stars,total,name,side)=>{
    const top=5,bottom=h-font*1.9;
    box(c,x,top,ww,bottom-top,10,'#253b50','#9bb0be');
    if(r.highlight==='bag'||r.highlight===side)
      focusBrackets(c,x-3,top-3,ww+6,bottom-top+6);
    const cols=Math.max(1,Math.min(Math.max(1,total),Math.ceil(Math.sqrt(Math.max(1,total)*ww/Math.max(16,bottom-top)))));
    const rows=Math.max(1,Math.ceil(total/cols)),dx=(ww-12)/cols,dy=(bottom-top-10)/rows;
    const radius=Math.max(2,Math.min(dx*.4,dy*.41,42));
    for(let i=0;i<total;i++){
      const xx=x+6+(i%cols+.5)*dx, yy=top+5+(Math.floor(i/cols)+.5)*dy;
      if(i<stars)star(c,xx,yy,radius);else{disk(c,xx,yy,radius*.72,'#967bad',violet);}
      if(r.highlight==='stars'&&i<stars||r.highlight==='tokens'&&(i===0||i===stars))
        focusBrackets(c,xx-radius-2,yy-radius-2,2*radius+4,2*radius+4);
    }
    label(c,name,x+ww/2,h-font*.71,{size:font,color:ink});
  };
  if(r.dual || p.level===1&&!p.free){
    const refStars=r.dual?p.g.a:p.g.unitStar,refTotal=r.dual?p.g.aN:p.g.unitStar+p.g.unitDot;
    draw(w*.04,w*.44,refStars,refTotal,r.dual?'שק א׳':'שק לדוגמה','left-bag');
    draw(w*.52,w*.44,r.star,r.total,r.dual?'שק ב׳':'השק שלך','right-bag');
  } else draw(w*.13,w*.74,r.star,r.total,'שק ההגרלה','bag');
}
function tileWorkshop(c,w,h,p,r) {
  const N=r.n,rect=r.rect,lin=p.level===0&&!p.free;
  const cols=rect?N+r.k:lin?Math.max(p.g.start,p.g.step):r.side;
  const rows=rect||lin?N:r.side;
  const font=clamp(Math.min(w*.035,h*.095),11,20);
  const availableH=h-font*2.1-5;
  const unit=Math.max(.65,Math.min((w*.88)/cols,availableH/rows,75));
  const left=(w-cols*unit)/2,top=5+(availableH-rows*unit)/2;
  if(lin){
    for(let row=0;row<rows;row++) tiles(c,left,top+row*unit,row===0?p.g.start:p.g.step,1,unit,row===rows-1?'#ae8254':'#4e928e',row===rows-1?amber:mint);
  }else{
    tiles(c,left,top,cols,rows,unit,'#4e928e',mint,(x,y)=>(x===cols-1||y===rows-1)?'#c08a4c':'');
  }
  const width=(lin&&rows===1?p.g.start:cols)*unit, height=rows*unit;
  if(r.highlight==='floor')focusBrackets(c,left-2,top-2,width+4,height+4);
  if(r.highlight==='tile')focusBrackets(c,left,top,unit,unit);
  if(r.highlight==='last-row')focusBrackets(c,left-2,top+height-unit-2,width+4,unit+4);
  if(r.highlight==='height')stroke(c,[[left-3,top],[left-3,top+height]],'#f2edac',4);
  if(r.highlight==='width')stroke(c,[[left,top-2],[left+width,top-2]],'#f2edac',4);
  if(r.highlight==='new-edge'){
    stroke(c,[[left,top+height],[left+width,top+height],[left+width,top]],'#f2edac',4);
  }
  label(c,'שלב '+N,w/2,h-font*.72,{color:ink,size:font});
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
  if(p.id==='balance') {
    const r=reading.result;
    Object.assign(canvas.dataset,{balanceStage:r.stage,balanceLeftBoxes:r.lb,balanceLeftUnits:r.lu,
      balanceRightBoxes:r.rb,balanceRightUnits:r.ru,balanceGroups:r.groups,balanceHighlight:r.highlight||''});
    canvas.setAttribute('aria-label',reading.description);
  }
}
export function pointOnFiveMap(canvas,event) {
  const bounds=canvas.getBoundingClientRect(),m=mapGeometry(bounds.width,bounds.height);
  return {x:m.xValue(event.clientX-bounds.x),y:m.yValue(event.clientY-bounds.y)};
}
