// Every position is computed from the trial value. Drawing in one coordinate space
// keeps the dial and its diagram aligned across pixel densities and viewport sizes.
const ink='#edf4e9', muted='#a5bfc0', teal='#79e0cf', gold='#ffc775', night='#143743';
const palette=[teal,gold,'#edb2e4'];
function path(c,points,color,width=2,dash=[]) {
  c.beginPath(); c.setLineDash(dash); c.strokeStyle=color; c.lineWidth=width;
  points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y)); c.stroke(); c.setLineDash([]);
}
function rect(c,x,y,w,h,color,r=4) {
  c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=color; c.fill();
}
function dot(c,x,y,r,color) {
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=color; c.fill();
}
// The drawing shrinks with the screen, but its words stay readable and whole.
let smallest=0, edges=[0,400];
const font=size=>'600 '+Math.max(size,smallest)+'px Rubik, system-ui, sans-serif';
function label(c,text,x,y,color=ink,size=14) {
  // Isolated, a negative number keeps its sign on the left inside Hebrew.
  text=String(text).replace(/[-−](\d+(?:\.\d+)?)/g,'\u2066−$1\u2069');
  c.save(); c.font=font(size); c.fillStyle=color; c.textAlign='center';
  c.direction=/[א-ת]/.test(text)?'rtl':'ltr';
  const half=c.measureText(text).width/2+2;
  c.fillText(text,Math.max(edges[0]+half,Math.min(edges[1]-half,x)),y); c.restore();
}
function runner(c,x,y,i,phase) {
  c.save();c.translate(x,y);
  const swing=Math.sin(phase*Math.PI*2), up=Math.abs(swing)*1.7;
  const skin=i?'#b77b5f':'#f4bf93', hair=i?'#4b3533':'#764338', jersey=palette[i];
  c.translate(0,-up);
  c.beginPath();c.ellipse(0,0,12,2.6,0,0,2*Math.PI);c.fillStyle='#183641';c.fill();
  // Opposing arms and bent knees keep the silhouette legible at phone size.
  [-1,1].forEach((side,leg)=>{
    const k=side*swing;
    const knee=[-2+7*k,-10-Math.max(0,k)*2], foot=[-3+10*k,-1-Math.max(0,-k)*6];
    path(c,[[-1,-16],knee,foot],leg?skin:'#b38471',4.8);
    path(c,[foot,[foot[0]+3.8,foot[1]-.5]],leg?'#e9ead2':'#a9bdbb',3);
  });
  path(c,[[4,-26],[-2,-16]],jersey,7.8);path(c,[[0,-19],[-2,-16]],'#52637a',7.5);
  path(c,[[3,-24],[-3-5*swing,-23],[-4-5*swing,-27]],skin,3);
  path(c,[[3,-25],[6+3*swing,-20],[10+3*swing,-23]],skin,3.1);
  dot(c,5,-32,4.8,skin);dot(c,2,-33,3.5,hair);
  path(c,[[2,-35],[-1,-34],[-5,-30]],hair,3.3);
  if(i) path(c,[[2,-35],[8,-35]],jersey,1.7);
  c.restore();
}
function track(c,s) {
  const positions=s.readings.map(r=>r.value), x=v=>38+320*v/s.limit;
  for(let i=0;i<2;i++) {
    const y=71+i*80,start=x(s.fixed[i]),now=x(positions[i]),color=palette[i];
    rect(c,25,y-4,348,20,'#315261',7);
    path(c,[[37,y+10],[360,y+10]],'#7a9297',1,[5,6]);
    path(c,[[start,y],[now,y]],color,3);
    path(c,[[start,y-5],[start,y+5]],color,1.4);
    runner(c,now,y-1,i,s.n*.78+i*.48);
    label(c,s.readings[i].label+' · '+Number(positions[i].toFixed(1))+' מ׳',Math.max(62,Math.min(335,now)),y-47,color,15);
  }
  // Where the two meet, both lanes carry the same white mark.
  if(positions[0]===positions[1]) for(const y of [81,161]) dot(c,x(positions[0]),y,3.6,ink);
  for(let n=0;n<=s.limit;n+=4) {
    path(c,[[x(n),170],[x(n),175]],muted,1.5);label(c,n,x(n),192,muted,12);
  }
}
function book(c,x,y,i){
  c.save();c.translate(x,y);c.rotate(-.15+i%3*.08);
  rect(c,-8,-31,17,31,'#c89758',2);rect(c,-6,-30,13,28,'#f0e2b8',1);
  rect(c,-8,-31,14,28,[teal,gold,'#96add5'][i%3],2);
  path(c,[[-5,-29],[-5,-5]],'#387079',1.2);path(c,[[-2,-22],[3,-22]],night,1.5);c.restore();
}
function cashScale(c,s) {
  // A mark on the till stays put while the trial advances beneath it.
  const y=146, x=v=>47+306*v/s.limit;
  const left=s.readings[0].value, right=s.readings[1].value;
  path(c,[[47,y],[353,y]],'#49666d',12);
  if(s.fixed[0]) path(c,[[47,y],[x(s.fixed[0]),y]],'#abc2c2',12);
  path(c,[[x(s.fixed[0]),y],[x(left),y]],teal,12);
  for(let i=1;i<s.n;i++) {
    const v=s.fixed[0]+(left-s.fixed[0])*i/s.n;
    path(c,[[x(v),y-6],[x(v),y+6]],night,1.4);
  }
  path(c,[[x(right),y-16],[x(right),y+14]],gold,3);
  label(c,'היעד '+right+' '+s.readings[1].unit,Math.max(63,Math.min(337,x(right))),180,gold,14);
  if(s.kind==='books'||s.kind==='laps') label(c,'בהתחלה '+s.fixed[0],67,126,muted,13);
}
function everyday(c,s) {
  const n=s.n;
  if(s.kind==='books') {
    rect(c,46,93,308,7,'#bb996b',3);
    for(let i=0;i<n;i++) book(c,70+i*31,92,i);
    for(const x of [61,337]) path(c,[[x,100],[x,109],[x+7,100]],'#9e8969',3);
    label(c,'הספרים של נעמה',200,43,ink,14);
  } else if(s.kind==='laps') {
    c.beginPath();c.roundRect(76,35,244,65,31);c.strokeStyle='#bd9170';c.lineWidth=9;c.stroke();
    c.strokeStyle=teal;c.lineWidth=2;c.stroke();
    const x=198,y=101;dot(c,x-9,y-9,6,teal);dot(c,x+9,y-9,6,teal);
    path(c,[[x-9,y-9],[x-3,y-19],[x+3,y-9],[x+9,y-9],[x+4,y-23]],gold,2);
    label(c,n===1?'סיבוב אחד':n+' סיבובים',198,73,ink,16);
  } else if(s.kind==='prints') {
    for(let i=0;i<4;i++) {
      const x=82+i*62;
      rect(c,x,41,47,54,'#f0e8d6',3);rect(c,x+4,45,39,32,['#728ca0','#628788','#849c8c','#907f9e'][i],1);
      dot(c,x+31,54,4,gold);path(c,[[x+7,72],[x+18,60],[x+32,73]],ink,2);
      label(c,'₪'+n,x+23,90,night,11);
    }
  } else if(s.kind==='seedling') {
    const xs=[142,258], vals=s.readings.map(r=>r.value);
    xs.forEach((x,i)=>{
      const y=106,h=75*vals[i]/s.limit,col=palette[i];
      rect(c,x-14,y,28,12,'#b78766');path(c,[[x,y],[x,y-h]],col,3);
      for(let a=0;a<Math.floor(h/14);a++){
        const side=a%2?1:-1,py=y-9-13*a;
        c.beginPath();c.ellipse(x+side*5,py,8,3,side*-.55,0,2*Math.PI);c.fillStyle=col;c.fill();
      }
      label(c,i?'המדידה':'השתיל בדגם',x,137,col,13);
    });
    const y=106-75*vals[1]/s.limit;path(c,[[110,y],[290,y]],gold,1,[4,5]);
    return;
  } else if(s.kind==='accounts') {
    const values=s.readings.map(r=>r.value);
    [122,278].forEach((x,i)=>{
      const w=79,h=73;
      rect(c,x-w/2,39,w,h,'#365c67');const height=values[i]/s.limit*(h-8);
      rect(c,x-w/2+3,39+h-height-3,w-6,height,['#77ace8','#82d1ac'][i]);
      path(c,[[x-w/2-1,38],[x+w/2+1,38]],ink,3);
      for(let k=10;k<s.limit;k+=10) {
        const y=39+h-3-(h-8)*k/s.limit;path(c,[[x-w/2+2,y],[x-w/2+9,y]],ink,1);
      }
      label(c,values[i]+' ₪',x,143,palette[i],21);
    });
    return;
  } else if(s.kind==='map'){
    const start=61,delta=34;
    for(let i=0;i<=8;i++) {
      const x=start+delta*i;
      path(c,[[x,46],[x,111]],'#44646c',3);
      rect(c,x+4,54,delta-8,16,i%2?'#4b7771':'#62746c',3);
    }
    path(c,[[start,88],[start+8*delta,88]],'#729294',6);
    if(n) path(c,[[start,88],[start+n*delta,88]],teal,4);
    dot(c,start+n*delta,88,6,teal);dot(c,start+6*delta,80,4,gold);
  }
  cashScale(c,s);
}

function balance(c,s) {
  const [left,right]=s.readings.map(r=>r.value);
  const tilt=26*(left-right)/Math.max(left,right,1);
  const yA=71+tilt,yB=71-tilt;
  path(c,[[84,yA],[316,yB]],gold,7);
  path(c,[[161,167],[200,73],[239,167],[161,167]],muted,5); dot(c,200,71,8,ink);
  [84,316].forEach((x,i)=>{
    const y=(i?yB:yA)+58;
    path(c,[[x-62,y],[x,y-56],[x+62,y]],'#96aeb0',2);
    rect(c,x-64,y,128,6,palette[i]);
    const groups=s.groups[i], count=groups+(s.loose[i]?1:0);
    const unit=Math.min(Math.max(s.n,s.loose[i])>99?34:26,100/count);
    for(let j=0;j<count;j++) {
      const bx=x+(j-count/2)*unit;
      const group=j<groups;
      rect(c,bx,y-22,unit-2,21,group?'#7bd6cb':'#f7c984',group?3:8);
      label(c,group?s.n:s.loose[i],bx+(unit-2)/2,y-6,night,12);
    }
    label(c,i?right:left,x,Math.min(182,y+22),palette[i],16);
  });
}
function lift(c,s) {
  const y=n=>26+(4-n)*13;
  const [origin,current]=s.pins;
  rect(c,125,y(4)-8,142,y(-6)-y(4)+16,'#304f61',8);
  rect(c,172,y(4)-6,45,y(-6)-y(4)+12,'#173541',3);
  for(let n=4;n>=-6;n--) {
    path(c,[[133,y(n)],[166,y(n)]],n===0?gold:muted,n===0?2.5:1);
    path(c,[[223,y(n)],[260,y(n)]],n===0?gold:muted,n===0?2.5:1);
    // Small glass has room for every second floor number.
    if(smallest<=13 || n%2===0) label(c,n,113,y(n)+4,n===0?gold:muted,11);
    if(n===0) label(c,'כניסה',294,y(n)+4,gold,13);
  }
  path(c,[[194,y(4)-7],[194,y(current)-6]],muted,1.5);
  rect(c,176,y(current)-6,37,12,teal,2);
  path(c,[[194,y(current)-5],[194,y(current)+5]],night,1.4);
  path(c,[[226,y(origin)],[237,y(origin)]],gold,3);
  label(c,'קומה '+current,194,191,ink,16);
}
function towers(c,s,max) {
  const roof=Math.max(...max.readings.map(r=>r.value)), unit=125/roof, base=159;
  const height=s.readings[1].value*unit;
  path(c,[[68,base-height],[333,base-height]],'#c6c5a2',1,[4,5]);
  path(c,[[65,base+2],[338,base+2]],muted,3);
  [131,263].forEach((x,i)=>{
    let y=base-s.loose[i]*unit;
    rect(c,x-28,y,56,s.loose[i]*unit,gold,2);
    for(let j=0;j<s.groups[i];j++) {
      y-=s.n*unit;
      rect(c,x-23,y+.5,46,Math.max(1,s.n*unit-1),teal,2);
    }
    label(c,s.readings[i].value,x,y-6,ink,16);
  });
}

function axis(c,s) {
  const [min,max]=s.extent, pos=v=>32+336*(v-min)/(max-min), base=110;
  path(c,[[25,base],[378,base],[371,base-5]],muted,2);
  for(let n=min;n<=max;n++) {
    const x=pos(n);path(c,[[x,base-5],[x,base+5]],n===0?gold:muted,n===0?3:1);
    // The pin that hangs below the line writes its own number instead.
    if(n%2===0 && !s.pins.some((pin,i)=>i%2 && Math.abs(pin-n)<.5)) label(c,n,x,base+22,n===0?gold:muted,13);
  }
  const signs=s.pins.map((n,i)=>s.captions[i]+' · '+n), at=s.pins.map(n=>Math.max(48,Math.min(352,pos(n))));
  if(signs.length>2) {
    // The first and the last sign share a row. Over neighbouring pins they step aside.
    c.save();c.font=font(14);
    const overlap=(c.measureText(signs[0]).width+c.measureText(signs[2]).width)/2+9-Math.abs(at[2]-at[0]);
    c.restore();
    if(overlap>0) {
      const way=at[2]<at[0]?-1:1;
      at[0]-=way*overlap/2;at[2]+=way*overlap/2;
    }
  }
  s.pins.forEach((n,i)=>{
    const x=pos(n), y=i%2===0?70:146;
    path(c,[[x,base],[x,y]],palette[i],2);dot(c,x,base,5,palette[i]);
    label(c,signs[i],at[i],i%2===0?y-10:y+17,palette[i],14);
  });
  const a=pos(s.pins[0]), b=pos(s.pins.at(-1));
  if(a!==b) {
    const dir=Math.sign(b-a),y=90;
    path(c,[[a,y],[b,y],[b-dir*7,y-4]],teal,3);
  }
}
function tiled(c,s,max) {
  const square=s.kind==='square', w=square?s.n:s.w, h=square?s.n:s.h;
  const fit=square ? Math.min(26,126/max.n) : Math.min(26,290/max.w,132/max.h);
  const ox=200-(w*fit)/2, oy=100-(h*fit)/2;
  const a=s.a??0,b=s.b??0, off=s.mode==='ring'?(w-a)/2:0;
  for(let i=0;i<w;i++) for(let j=0;j<h;j++) {
    const original= i>=off && i<off+a && j>=off && j<off+b;
    const isBase=original && !['border','fence'].includes(s.mode);
    rect(c,ox+i*fit,oy+j*fit,fit-1.2,fit-1.2,isBase?'#8db7af':teal,Math.min(3,fit/6));
  }
  const border=['border','fence'].includes(s.mode);
  const outline=border?gold:'#d7efe9';
  path(c,[[ox,oy],[ox+w*fit,oy],[ox+w*fit,oy+h*fit],[ox,oy+h*fit],[ox,oy]],outline,border?4:1);
  label(c,w,200,oy-9,gold,15);
  label(c,h,ox-16,oy+h*fit/2+5,gold,15);
  if(square) {
    rect(c,ox+w*fit+13,oy+h*fit-fit,fit-1,fit-1,gold,3);
    label(c,'★',ox+w*fit+13+fit/2,oy+h*fit-fit/2+4,night,13);
  }
}
function chance(c,s) {
  const slots=s.rows*s.cols, ref=s.favourable/slots, top=32;
  if(s.shape==='wheel') {
    for(let i=0;i<slots;i++) {
      const a=i*2*Math.PI/slots-Math.PI/2,b=(i+1)*2*Math.PI/slots-Math.PI/2;
      c.beginPath();c.moveTo(200,77);c.arc(200,77,56,a,b);c.closePath();
      c.fillStyle=i<s.favourable?teal:'#7885a7';c.fill();c.strokeStyle=night;c.stroke();
      label(c,i<s.favourable?'★':'●',200+38*Math.cos((a+b)/2),82+38*Math.sin((a+b)/2),night,15);
    }
  } else {
    const cw=Math.min(60,300/s.cols),ch=Math.min(51,100/s.rows), left=200-cw*s.cols/2;
    for(let j=0;j<s.rows;j++) for(let i=0;i<s.cols;i++){
      const k=j*s.cols+i,x=left+i*cw,y=top+j*ch,color=k<s.favourable?teal:'#75839d';
      if(s.shape==='pens') {
        const pen=k<s.favourable?'#72d6a8':'#b697d1';
        rect(c,x+cw/3,y+4,cw*.32,64,pen,6);rect(c,x+cw/3-2,y+4,cw*.32+4,17,pen,4);
      } else if(s.shape==='pairs') {
        rect(c,x+2,y+2,cw-4,ch-4,'#214753',4);
        dot(c,x+cw*.33,y+ch/2,7,j===0?'#7cb5f7':'#b298c4');
        dot(c,x+cw*.67,y+ch/2,7,i===0?gold:'#a2b9a9');
        if(k===0) {c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(x+2,y+2,cw-4,ch-4);}
      } else {
        const fill=s.shape==='tokens' && k<s.favourable?'#79b4ff':color;
        rect(c,x+2,y+2,cw-4,ch-4,fill,s.shape==='tokens'?Math.min(cw,ch)/2-2:5);
        const mark=s.shape==='coins' ? ['עץ·עץ','עץ·פלי','פלי·עץ','פלי·פלי'][k] : (k<s.favourable?'★':'·');
        label(c,mark,x+cw/2,y+ch/2+5,night,s.shape==='coins'?11:17);
      }
    }
  }
  const x=50,len=300,y=153;
  rect(c,x,y,len,10,'#52707b');
  if(s.percent>0) rect(c,x,y,len*s.percent/100,10,gold);
  const at=x+ref*len;path(c,[[at,y-8],[at,y+17]],teal,3);
  label(c,'ההצעה שלך',Math.max(51,Math.min(349,x+s.percent*len/100)),y+35,gold,12);
}
function growing(c,s) {
  const [base,added]=s.readings.map(r=>r.value), total=base+added, columns=Math.min(8,total), unit=35;
  const rows=Math.ceil(total/columns), ox=200-columns*unit/2, oy=96-rows*unit/2;
  for(let i=0;i<total;i++) {
    const x=ox+i%columns*unit,y=oy+Math.floor(i/columns)*unit,color=i<base?teal:gold;
    if(s.kind==='chain') {
      c.beginPath();c.ellipse(x+unit/2,y+unit/2,14,8,i%2?-.48:.48,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=4;c.stroke();
    } else {
      rect(c,x+3,y+6,unit-6,13,color,3);path(c,[[x+7,y+19],[x+7,y+26]],color,3);path(c,[[x+unit-7,y+19],[x+unit-7,y+26]],color,3);
    }
  }
  label(c,'בסך הכול '+total,200,182,ink);
}
// The part of the 400 × 200 drawing space that each scene uses, over every value
// of its dial. Fitting that part to the glass makes good use of any shape.
const everydayFrame=[24,22,344,166];
const frames={
  race:[18,8,366,188], books:everydayFrame, laps:everydayFrame, prints:everydayFrame, map:everydayFrame,
  accounts:[70,28,260,126], seedling:[86,20,214,126], balance:[12,40,376,142], towers:[54,8,294,164],
  axis:[0,38,400,138], lift:[92,8,234,194], tables:[52,38,296,156], chain:[52,38,296,156],
  square:[104,6,202,166], chance:[2,14,396,186],
  width:[34,4,308,172], border:[54,4,274,172], fence:[22,4,334,172], area:[68,4,242,172],
  ring:[100,4,178,172], extension:[100,4,178,172], poster:[60,4,258,172],
};
export function paintStory(canvas,lab,n) {
  const c=canvas.getContext('2d');if(!c) return;
  const {width,height}=canvas.getBoundingClientRect();if(!width||!height) return;
  const density=Math.min(2,window.devicePixelRatio||1);
  const pixelWidth=Math.round(width*density), pixelHeight=Math.round(height*density);
  if(canvas.width!==pixelWidth || canvas.height!==pixelHeight) {canvas.width=pixelWidth;canvas.height=pixelHeight;}
  const s=lab.scene(n), [left,top,w,h]=frames[s.kind==='rectangle'?s.mode:s.kind];
  const scale=Math.min(pixelWidth/w,pixelHeight/h);
  c.resetTransform();c.clearRect(0,0,pixelWidth,pixelHeight);
  c.setTransform(scale,0,0,scale,(pixelWidth-w*scale)/2-left*scale,(pixelHeight-h*scale)/2-top*scale);
  c.lineCap='round'; c.lineJoin='round';
  smallest=Math.min(17,12*density/scale);
  const margin=(pixelWidth/scale-w)/2;
  edges=[left-margin,left+w+margin];
  if(s.kind==='balance') balance(c,s);
  else if(s.kind==='axis') axis(c,s);
  else if(s.kind==='lift') lift(c,s);
  else if(s.kind==='towers') towers(c,s,lab.scene(lab.max));
  else if(s.kind==='chance') chance(c,s);
  else if(s.kind==='rectangle'||s.kind==='square') tiled(c,s,lab.scene(lab.max));
  else if(s.kind==='chain'||s.kind==='tables') growing(c,s);
  else if(s.kind==='race') track(c,s);
  else everyday(c,s);
}
