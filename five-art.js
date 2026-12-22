import { mapMove } from './five-model.js';
import { signed } from './five-frame.js';

// Illustrations read the same numerical state as the answer check. Sizes below are
// CSS pixels; backing-store scaling is handled once to keep text sharp on phones.
// With `equation` a picture also marks the quantities that the equation is about.
const ink='#eaf4f2', soft='#b7ced5', amber='#ffbd70', violet='#d6b4ff', mint='#8be4c2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Lettering may shrink below 12px only in the little pictures of the summary.
const lettering=(w,size,most)=>clamp(size,w<200?10.5:12,most);
function stroke(c, points, color=soft, width=1, dash=[]) {
  c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
}
function label(c,content,x,y,{size=12,color=ink,align='center',weight=600,ltr=false}={}) {
  c.font=weight+' '+size+'px Rubik, system-ui, sans-serif';
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  // Keep a leading minus on the left of an axis value in the Hebrew canvas.
  const direction=c.direction;
  if(ltr||typeof content==='number')c.direction='ltr';
  c.fillText(signed(content),x,y);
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
function arrow(c,[x,y],[toX,toY],color,width) {
  const turn=Math.atan2(toY-y,toX-x),head=width*3.2,long=Math.hypot(toX-x,toY-y);
  stroke(c,[[x,y],[x+(long-head*.8)*Math.cos(turn),y+(long-head*.8)*Math.sin(turn)]],color,width);
  c.save();c.translate(toX,toY);c.rotate(turn);
  c.beginPath();c.moveTo(0,0);c.lineTo(-head,-head*.6);c.lineTo(-head,head*.6);c.closePath();
  c.fillStyle=color;c.fill();c.restore();
}
// Words beside a line take the first of the offered places that is free. A
// picture without room for them goes without; needed words take the last place.
function caption(c,text,places,free,{size,color,weight=700,ltr=false,needed=false}) {
  c.font=weight+' '+size+'px Rubik, system-ui, sans-serif';
  const width=c.measureText(text).width,below=/[קךןףץ]/.test(text)?.55:.4;
  const areas=places(width).map(([left,middle])=>({left,middle,right:left+width,top:middle-size*.4,bottom:middle+size*below}));
  const area=areas.find(free)||needed&&areas.at(-1)||null;
  if(area)label(c,text,area.left,area.middle,{size,color,align:'left',weight,ltr});
  return area;
}
const apart=(a,b)=>a.right<b.left||b.right<a.left||a.bottom<b.top||b.bottom<a.top;
function crosses([[x1,y1],[x2,y2]],area) {
  // What is left of 0..1 is the part of the line inside the area.
  let from=0,to=1;
  for(const [start,step,low,high] of [[x1,x2-x1,area.left,area.right],[y1,y2-y1,area.top,area.bottom]]){
    if(!step){if(start<=low||start>=high)return false;continue;}
    const ends=[(low-start)/step,(high-start)/step];
    from=Math.max(from,Math.min(...ends));to=Math.min(to,Math.max(...ends));
  }
  return from<to;
}
function star(c,x,y,r) {
  c.beginPath();for(let i=0;i<10;i++){
    const t=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;
    if(i)c.lineTo(x+rr*Math.cos(t),y+rr*Math.sin(t));else c.moveTo(x+rr*Math.cos(t),y+rr*Math.sin(t));
  }
  c.closePath();c.fillStyle=amber;c.fill();
}
function priceChart(c,w,h,p,r,{goal,equation}={}) {
  const race=p.g.race;
  const font=lettering(w,Math.min(w*.034,h*.078),17);
  const mark=clamp(Math.min(w*.019,h*.052),4,10);
  // A low picture keeps the two lines, which already tell who is ahead and when.
  const lanes=race&&h>=100?clamp(h*.24,24,80):0;
  // Units stand at the ends of the axes; the little pictures leave them out.
  const units=w>=200;
  const padL=2.6*font,padR=font*(units?3.15:1.2),top=font*(units?1:.6)+5+lanes,bottom=h-font*1.5,xd=12;
  const configure=!race&&(p.free||p.level===2);
  // Two receipts set the scale, so that a difference of one shekel is visible.
  // It stays put while she tries prices; a line that is too steep leaves on top.
  const maxValue=p.free?108:configure?1.5*p.g.y2:Math.max(p.g.base+p.g.rate*xd,(r.head||0)+(p.g.otherRate||0)*xd);
  const round=configure&&!p.free?20:10,maxY=round*Math.ceil(maxValue/round);
  const X=x=>padL+(w-padL-padR)*x/xd,Y=y=>bottom-(bottom-top)*y/maxY;
  if(lanes){
    const finish=Math.max(r.r*xd,r.head+p.g.otherRate*xd);
    for(const [i,d,color] of [[0,r.value,amber],[1,r.other,violet]]){
      const y=Math.max(mark+3,font*.7)+i*lanes*.51, from=padL, to=w-padR;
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
  const numbered=[2,4,6].find(step=>X(step)-X(0)>=font*1.6)||xd;
  for(let x=0;x<=xd;x+=2){
    stroke(c,[[X(x),top],[X(x),bottom]],'#8aafc233');
    if(x%numbered===0)label(c,x,X(x),bottom+font*.68,{size:font,color:soft});
  }
  stroke(c,[[padL,top],[padL,bottom],[w-padR,bottom]],'#b3cbd0',1.7);
  if(r.highlight==='bottom-axis')stroke(c,[[padL,bottom],[w-padR,bottom]],'#f2edac',4);
  const end=Math.min(xd,(maxY-r.f)/r.r),priceLine=[[X(0),Y(r.f)],[X(end),Y(r.f+r.r*end)]];
  const free=area=>area.left>padL&&area.right<w&&area.bottom<bottom&&!crosses(priceLine,area);
  let goalArea=null;
  if(goal&&p.level===0&&!race&&!configure){
    // The amount she was asked to reach, at its own height on the price axis.
    const amount=p.g.base+p.g.rate*p.g.dist,y=Y(amount);
    stroke(c,[[padL,y],[w-padR,y]],mint,1.8,[8,6]);
    goalArea=caption(c,'היעד '+amount+' ₪',width=>[[padL+font*.5,y-font*.85],[w-padR-width,y-font*.85],[w-padR-width,y+font*.8]],
      free,{size:font,color:mint,needed:true});
  }
  if(units){
    label(c,race?'שנ׳':'ק״מ',X(xd)+font*.9,bottom+font*.68,{size:font,color:soft,align:'left'});
    // A goal at the top of the scale already names the shekels there.
    caption(c,race?'מ׳':'₪',()=>[[padL+font*.45,top-font*.5]],area=>!goalArea||apart(area,goalArea),{size:font,color:soft,weight:600});
  }
  if(equation&&p.level===0){
    // The bill in its two parts: what she pays once, and what the road adds.
    const x=X(r.d),width=clamp(mark*1.5,6,14),side=r.d<10?1:-1;
    // A small first payment still gets its number, just above the axis.
    const both=Y(0)-Y(r.value)>=font*2.4;
    let lowest=bottom-font*.6;
    for(const [from,to,color,name] of [[0,r.f,soft,r.f],[r.f,r.value,mint,(r.r===1?'':r.r)+'x']]){
      c.fillStyle=color+'cc';c.fillRect(x-width/2,Y(to),width,Y(from)-Y(to)-1);
      if(!both&&Y(from)-Y(to)<font*.9)continue;
      const y=Math.min((Y(from)+Y(to))/2,lowest),away=width/2+5;
      if(caption(c,String(name),wide=>side>0?[[x+away,y],[x-away-wide,y]]:[[x-away-wide,y],[x+away,y]],
        free,{size:font*1.1,color,ltr:true}))lowest=y-font*1.05;
    }
  }else if(!configure)stroke(c,[[X(r.d),bottom],[X(r.d),Y(r.value)]],soft,2,[4,4]);
  if(r.highlight==='price-line'||r.highlight==='both-lines')stroke(c,priceLine,'#f2edac',8);
  if(r.highlight==='rate')stroke(c,[[X(0),Y(r.f)],[X(1),Y(r.f+r.r)]],'#f2edac',9);
  stroke(c,priceLine,amber,clamp(mark*.55,3,5));
  if(r.other!==null){
    const otherLine=[[X(0),Y(r.head)],[X(xd),Y(r.head+p.g.otherRate*xd)]];
    if(r.highlight==='both-lines')stroke(c,otherLine,'#f2edac',8,[7,4]);
    stroke(c,otherLine,violet,clamp(mark*.55,3,5),[7,4]);
    disk(c,X(r.d),Y(r.other),mark*1.3,violet,'#182e43');
  }
  if(equation&&p.level===2){
    // Between the receipts: how much farther, and how much more it cost.
    const [x,far,y,high]=[X(p.g.x1),X(p.g.x2),Y(p.g.y1),Y(p.g.y2)];
    stroke(c,[[x,y],[far,y],[far,high]],mint,2,[5,4]);
    const across=caption(c,'עוד '+(p.g.x2-p.g.x1)+' ק״מ',width=>[[Math.max(x+mark+4,(x+far-width)/2),y+font*.85],[far-width-6,y-font*.75]],free,{size:font,color:mint});
    const beside=Math.max((y+high)/2,high+mark+font*.45);
    caption(c,'עוד '+(p.g.y2-p.g.y1)+' ₪',width=>[[far+6,beside],[far-width-6,beside]],
      area=>free(area)&&(!across||apart(area,across)),{size:font,color:mint});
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
const brassStops=['#8a4f2c','#e0954a','#ffe09a','#e0954a','#8a4f2c'];
// Parcel seams and the handled, sloped masses stay distinguishable in monochrome.
function parcel(c,x,y,size,value) {
  const left=x-size*.43, top=y-size*.84, width=size*.86, height=size*.82;
  box(c,left,top,width,height,size*.08,'#bb8354','#ffdc9e');
  const band=Math.max(2,size*.1);
  c.fillStyle='#eed19c';c.fillRect(x-band/2,top+1,band,height*.20);
  stroke(c,[[left+2,top+height*.25],[left+width-2,top+height*.25]],'#805538',Math.max(1,size*.026));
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
  const pivotWidth=Math.min(33,w*.061,h*.13);
  const brass=(x0,x1)=>{const fill=c.createLinearGradient(x0,0,x1,0);brassStops.forEach((color,i)=>fill.addColorStop(i/(brassStops.length-1),color));return fill;};
  c.beginPath();c.moveTo(cx-pivotWidth*.3,axisY);c.lineTo(cx-pivotWidth,footY-2);
  c.lineTo(cx+pivotWidth,footY-2);c.lineTo(cx+pivotWidth*.3,axisY);c.closePath();c.fillStyle=brass(cx-pivotWidth,cx+pivotWidth);c.fill();
  stroke(c,[[cx-pivotWidth*1.35,footY-2],[cx+pivotWidth*1.35,footY-2]],'#ffc366',clamp(h*.021,2,6));
  if(r.beginner && delta)stroke(c,[[cx-span-panWidth*.14,axisY],[cx+span+panWidth*.14,axisY]],'#b3c6c7',Math.max(1,armWidth*.25),[3,5]);
  stroke(c,[[cx-span,axisY+delta],[cx+span,axisY-delta]],'#7a4528',armWidth*1.35);
  stroke(c,[[cx-span,axisY+delta],[cx+span,axisY-delta]],'#ffc366',armWidth*.8);
  if(r.highlight==='beam')focusBrackets(c,cx-span-3,axisY-armWidth*.85-2,span*2+6,armWidth*1.7+4);
  disk(c,cx,axisY,Math.max(4,armWidth*1.35),'#19475a','#fff1b9');
  const pan=(x,tilt,boxes,weights,labelText,accent)=>{
    balanceText(c,labelText,x,headerY,panWidth*.95,headerSize,accent);
    const y=axisY+tilt-post;
    stroke(c,[[x,y],[x,axisY+tilt]],'#c77a35',Math.max(2,armWidth*.8));
    const depth=clamp(h*.035,2,10);
    const left=x-panWidth*.5, right=x+panWidth*.5;
    c.beginPath();c.moveTo(left,y-depth);c.lineTo(right,y-depth);
    c.lineTo(right-panWidth*.085,y+1);c.lineTo(left+panWidth*.085,y+1);c.closePath();
    c.fillStyle=brass(left,right);c.fill();stroke(c,[[left,y-depth],[right,y-depth]],accent,Math.max(2,armWidth*.5));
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
  const font=lettering(w,Math.min(w*.033,h*.072),17);
  const left=font*2.3,right=w-font*1.65,top=font*1.4,bottom=h-font*1.8;
  return {font,X:x=>left+(right-left)*(x+5)/10,Y:y=>bottom-(bottom-top)*(y+5)/10,
    xValue:x=>clamp(Math.round((x-left)*10/(right-left)-5),-5,5),
    yValue:y=>clamp(Math.round((bottom-y)*10/(bottom-top)-5),-5,5)};
}
function gridMap(c,w,h,p,r,{equation}={}) {
  const {X,Y,font}=mapGeometry(w,h);
  for(let n=-5;n<=5;n++){
    const key=n===0;
    stroke(c,[[X(n),Y(-5)],[X(n),Y(5)]],key?'#c2dfe0':'#88b4c244',key?2:1);
    stroke(c,[[X(-5),Y(n)],[X(5),Y(n)]],key?'#c2dfe0':'#88b4c244',key?2:1);
    // Every line is numbered once there is room to read the numbers.
    if(n%5===0||Math.abs(n)===2&&X(2)-X(0)>=font*1.6||Math.min(X(1)-X(0),Y(0)-Y(1))>=font*1.5){
      label(c,n,X(n),h-font*.61,{size:font,color:soft});
      if(n&&(Math.abs(n)===5||h>=105))label(c,n,font,Y(n),{size:font,color:soft});
    }
  }
  if(r.highlight==='x-axis')stroke(c,[[X(-5),Y(0)],[X(5),Y(0)]],'#f2edac',4);
  if(r.highlight==='y-axis')stroke(c,[[X(0),Y(-5)],[X(0),Y(5)]],'#f2edac',4);
  const G=([x,y])=>[X(x),Y(y)];
  const radius=clamp(Math.min(w*.018,h*.049),4,11);
  // The names of the axes, which the little pictures leave out.
  const names=w<200?[]:[['X',w-font*.6,Y(0)-font*.6],['Y',X(0)-font*.8,font*.6]];
  const named=names.map(([,x,y])=>({left:x-font*.4,right:x+font*.4,top:y-font*.45,bottom:y+font*.45}));
  // One equation takes one number from each address: both ends on that axis.
  const byHeight=p.seed%2, foot=([x,y])=>byHeight?[X(0),Y(y)]:[X(x),Y(0)], feet=equation&&p.level===2;
  const x=X(r.x),y=Y(r.y),reading=[[[x,y],[x,Y(0)]],[[x,y],[X(0),y]]];
  const station=(point,letter,color,end)=>{
    // While the marker is being moved, only the route may push the letter aside.
    const from=G(point),lines=[[from,G(end)],...(feet?[[from,foot(point)],...reading]:[])];
    disk(c,...from,radius*.82,color);
    // The letter stands diagonally behind the station, where neither the route
    // nor a dotted line to an axis passes, and away from the numbers of the map.
    const side=point[0]===end[0]?(point[0]<5?1:-1):Math.sign(point[0]-end[0]),up=Math.sign(point[1]-end[1])||1;
    const {left,right,middle}=caption(c,letter,width=>[[side,up],[side,-up],[-side,up],[side,0],[side*.3,-up],[-side,up*.5]].map(([sx,sy])=>
      [from[0]+sx*(radius*.8+font*.55)-width/2,from[1]-sy*(radius*.6+font*.55)]),
      area=>area.left>font*1.6&&area.right<w&&area.top>2&&area.bottom<h-font*.95&&
        !lines.some(line=>crosses(line,area))&&named.every(name=>apart(area,name)),{size:font+2,color,weight:750,needed:true});
    if(r.highlight==='station'||r.highlight==='segment')
      focusBrackets(c,(left+right)/2-font*.65,middle-font*.75,font*1.3,font*1.5);
  };
  if(p.level>0&&!p.free){
    if(p.level===2){
      if(r.highlight==='segment')stroke(c,[G(p.g.start),G(p.g.far)],'#f2edac',6,[5,4]);
      stroke(c,[G(p.g.start),G(p.g.far)],amber,2,[5,4]);
      station(p.g.far,'ב',violet,p.g.start);
    } else stroke(c,[G(p.g.start),[X(r.x),Y(r.y)]],amber,2,[5,4]);
    station(p.g.start,'א',amber,p.level===2?p.g.far:[r.x,r.y]);
  }
  // Drop the marker on both axes, where its two numbers are read.
  for(const line of reading)stroke(c,line,mint,1.6,[3,4]);
  if(feet){
    for(const [point,color] of [[p.g.start,amber],[p.g.far,violet]]){
      stroke(c,[G(point),foot(point)],color,1.8,[3,4]);disk(c,...foot(point),radius*.5,color);
    }
    disk(c,...foot([r.x,r.y]),radius*.5,mint);
  }else if(equation){
    const {axis,step}=mapMove(p),end=axis?[r.x,r.y+step]:[r.x+step,r.y],[ex,ey]=G(end);
    stroke(c,[[ex,ey],axis?[X(0),ey]:[ex,Y(0)]],violet,1.8,[3,4]);
    disk(c,ex,ey,radius*.62,'#2a2c49',violet);
    const gap=radius*1.05*Math.sign(step),stop=radius*.85*Math.sign(step);
    arrow(c,axis?[x,y-gap]:[x+gap,y],axis?[ex,ey+stop]:[ex-stop,ey],violet,clamp(radius*.36,2.4,4));
  }
  disk(c,x,y,radius,'#275151',mint);disk(c,x,y,Math.max(2,radius*.32),mint);
  if(r.highlight==='marker')focusBrackets(c,x-radius-4,y-radius-4,2*radius+8,2*radius+8);
  for(const [name,...place] of names)label(c,name,...place,{size:font,color:ink});
}
function tiles(c,x,y,cols,rows,unit,fill,inkEdge,highlight) {
  if(!cols||!rows||unit<=0)return;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    c.fillStyle=highlight?.(i,j)||fill;c.fillRect(x+i*unit+.5,y+j*unit+.5,Math.max(.6,unit-1),Math.max(.6,unit-1));
  }
  c.strokeStyle=inkEdge;c.lineWidth=1.4;c.strokeRect(x,y,cols*unit,rows*unit);
}
function scalePlan(c,w,h,p,r,{equation}={}){
  const font=lettering(w,Math.min(w*.036,h*.093),20);
  const left=w*.20,right=w*.70,base=h-font*2.15;
  // Keep the plan and the expanding model on one unit grid, even as the child
  // changes a slider. A fixed reference is crucial when comparing perimeter.
  const maxW=p.free?Math.max(r.w,p.g.w):Math.max(r.w,p.solution.width);
  const maxH=p.free?Math.max(r.h,p.g.h):Math.max(r.h,p.solution.height);
  const unit=Math.max(.65,Math.min((w*.35-8)/p.g.w,(w*.56-8)/maxW,(base-7)/maxH,64));
  const original={x:left-p.g.w*unit/2,y:base-p.g.h*unit},newX=right-r.w*unit/2;
  tiles(c,original.x,original.y,p.g.w,p.g.h,unit,'#af844e',amber);
  tiles(c,newX,base-r.h*unit,r.w,r.h,unit,'#4d9691',mint);
  if(equation&&r.similar){
    const top=base-r.h*unit,rightEdge=newX+r.w*unit,light='#f2edac';
    if(p.level===1){
      // The ribbon: one trip around each shape.
      c.strokeStyle=light;c.lineWidth=3;
      c.strokeRect(original.x,original.y,p.g.w*unit,p.g.h*unit);c.strokeRect(newX,top,r.w*unit,r.h*unit);
    }else{
      // The plan itself, laid out again and again until it covers the model.
      tiles(c,newX,base-p.g.h*unit,p.g.w,p.g.h,unit,'#af844e',amber);
      for(let i=1;i<r.w/p.g.w;i++)stroke(c,[[newX+i*p.g.w*unit,top],[newX+i*p.g.w*unit,base]],light,2.4);
      for(let j=1;j<r.h/p.g.h;j++)stroke(c,[[newX,base-j*p.g.h*unit],[rightEdge,base-j*p.g.h*unit]],light,2.4);
    }
  }
  if(r.highlight==='plan')focusBrackets(c,original.x-3,original.y-3,p.g.w*unit+6,p.g.h*unit+6);
  if(r.highlight==='tile')focusBrackets(c,newX,base-r.h*unit,unit,unit);
  if(r.highlight==='model')focusBrackets(c,newX-3,base-r.h*unit-3,r.w*unit+6,r.h*unit+6);
  if(r.highlight==='perimeter'){
    const rightEdge=newX+r.w*unit,topEdge=base-r.h*unit;
    stroke(c,[[newX,base],[rightEdge,base],[rightEdge,topEdge],[newX,topEdge],[newX,base]],'#f2edac',4);
  }
  // In the smallest pictures the two colours are enough to tell them apart.
  const caption=(name,a,b)=>(w<font*17?'':name+' ')+'\u2066'+a+' × '+b+'\u2069';
  label(c,caption('תכנית',p.g.w,p.g.h),left,h-font*.78,{size:font,color:amber});
  label(c,caption('דגם',r.w,r.h),right,h-font*.78,{size:font,color:mint});
  stroke(c,[[w*.39,7],[w*.39,base]],'#adc2ca7a',1,[3,5]);
}
function bags(c,w,h,p,r) {
  const font=lettering(w,Math.min(w*.036,h*.095),20);
  const draw=(x,ww,stars,total,[name,short=name],side)=>{
    const top=5,bottom=h-font*1.9;
    box(c,x,top,ww,bottom-top,10,'#253b50','#9bb0be');
    if(r.highlight==='bag'||r.highlight===side)
      focusBrackets(c,x-3,top-3,ww+6,bottom-top+6);
    // As many tokens in a row as lets each of them be drawn largest.
    let cols=1,room=0;
    for(let n=1;n<=total;n++){
      const fits=Math.min((ww-12)/n*.4,(bottom-top-10)/Math.ceil(total/n)*.41);
      if(fits>room){cols=n;room=fits;}
    }
    const rows=Math.max(1,Math.ceil(total/cols)),dx=(ww-12)/cols,dy=(bottom-top-10)/rows;
    const radius=clamp(room,2,74);
    for(let i=0;i<total;i++){
      const xx=x+6+(i%cols+.5)*dx, yy=top+5+(Math.floor(i/cols)+.5)*dy;
      if(i<stars)star(c,xx,yy,radius);else{disk(c,xx,yy,radius*.72,'#967bad',violet);}
      if(r.highlight==='stars'&&i<stars||r.highlight==='tokens'&&(i===0||i===stars))
        focusBrackets(c,xx-radius-2,yy-radius-2,2*radius+4,2*radius+4);
    }
    label(c,ww<font*5?short:name,x+ww/2,h-font*.71,{size:font,color:ink});
  };
  if(r.dual || p.level===1&&!p.free){
    const refStars=r.dual?p.g.a:p.g.unitStar,refTotal=r.dual?p.g.aN:p.g.unitStar+p.g.unitDot;
    draw(w*.04,w*.44,refStars,refTotal,r.dual?['שק א׳']:['שק לדוגמה','דוגמה'],'left-bag');
    draw(w*.52,w*.44,r.star,r.total,r.dual?['שק ב׳']:['השק שלך','שלך'],'right-bag');
  } else draw(w*.13,w*.74,r.star,r.total,['שק ההגרלה'],'bag');
}
function tileWorkshop(c,w,h,p,r,{equation}={}) {
  const N=r.n,rect=r.rect,lin=p.level===0&&!p.free;
  const cols=rect?N+r.k:lin?Math.max(p.g.start,p.g.step):r.side;
  const rows=rect||lin?N:r.side;
  const font=lettering(w,Math.min(w*.035,h*.095),20);
  const availableH=h-font*2.1-5;
  // The equation counts parts of the floor, so each part gets its own number
  // along the edge. Room for them is left on every side to keep it centred.
  const margin=equation?font*1.7:0;
  const unit=Math.max(.65,Math.min((w*.88-2*margin)/cols,(availableH-2*margin)/rows,96));
  const left=(w-cols*unit)/2,top=5+(availableH-rows*unit)/2;
  const beside=(text,y,color)=>label(c,text,left-margin*.5,y,{size:font,color,weight:700,ltr:true});
  const below=(text,x,color)=>label(c,text,x,top+rows*unit+margin*.52,{size:font,color,weight:700,ltr:true});
  if(lin){
    for(let row=0;row<rows;row++) tiles(c,left,top+row*unit,row===0?p.g.start:p.g.step,1,unit,
      equation&&row===0?'#7d6aa6':row===rows-1?'#ae8254':'#4e928e',equation&&row===0?violet:row===rows-1?amber:mint);
    if(equation&&unit>=font*.95)for(let row=0;row<rows;row++)
      label(c,row===0?p.g.start:'+'+p.g.step,left-margin*.5,top+(row+.5)*unit,{size:font,color:row===0?violet:mint,weight:700,ltr:true});
  }else if(equation&&rect){
    // A square of x by x, and beside it the columns that make it wider.
    tiles(c,left,top,cols,rows,unit,'#4e928e',mint,x=>x>=N?'#c08a4c':'');
    beside(N,top+rows*unit/2,mint);below(N,left+N*unit/2,mint);
    below('+'+r.k,left+N*unit/2+Math.max(cols*unit/2,font*1.4),amber);
  }else if(equation){
    // The corner tile belongs to the new row. The column is one tile shorter.
    tiles(c,left,top,cols,rows,unit,'#4e928e',mint,(x,y)=>y===rows-1?'#c08a4c':x===cols-1?'#e3bd80':'');
    below(cols,left+cols*unit/2,amber);
    label(c,rows-1,left+cols*unit+margin*.5,top+(rows-1)*unit/2,{size:font,color:'#ffdca6',weight:700});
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
const pixelRatio=()=>Math.min(devicePixelRatio||1,2);
export function fiveCanvasFits(canvas) {
  const ratio=pixelRatio();
  return canvas.width===Math.round(canvas.clientWidth*ratio)&&canvas.height===Math.round(canvas.clientHeight*ratio);
}
export function drawFive(canvas,p,reading,options) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w<15||h<15)return;
  const ratio=pixelRatio();
  if(!fiveCanvasFits(canvas)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  const c=canvas.getContext('2d');
  if(!c)return;
  c.setTransform(ratio,0,0,ratio,0,0);
  const gradient=c.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,'#18374a');gradient.addColorStop(1,'#242b43');
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  c.save();c.lineJoin='round';c.lineCap='round';
  diagrams[p.id](c,w,h,p,reading.result,options);c.restore();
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
