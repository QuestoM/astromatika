import { escapeHtml as escape, prose } from './knowledge-prose.js';

// A sequence reveals only the events already placed. An investigation shows
// its starting objects until the child has chosen a test and earned the evidence.
const subjects = {
  shade:['שני העציצים','ליד החלון','במסדרון','במקום המואר','במקום המוצל'],
  echo:['המחיאה והקיר','מחיאת כף','הקיר','קרוב לקיר','רחוק מהקיר'],
  ice:['הקרח והעטיפה','קרח','בד','קרח עטוף','קרח חשוף'],
  crater:['ארגז החול','הכדורים','החול','נפילה מגובה נמוך','נפילה מגובה רב'],
  ink:['שתי המודעות','עיתון אחד','עיתון נוסף','שני פרסומים','הודעה משותפת'],
  map:['שתי המפות','המפה הקטנה','המפה הגדולה','שני קילומטרים','שני קילומטרים'],
  shell:['מקום מציאת הצדף','צדף על פני השביל','','מאובנים בתוך שכבת הסלע',''],
  track:['העקבות בשביל','עקבה שנמצאה','','צורת עקבת שועל','צורת עקבת כלב קטן'],
  rainfall:['שני מדי הגשם','ליד מרזב','תחת כיפת השמיים','בשטח הפתוח','בשטח הפתוח'],
  rhythm:['שני הביצועים','ביצוע ראשון','ביצוע שני','עשר שניות','עשר שניות'],
  paper:['גשרי הנייר','הדף','התומכות','דף שטוח','דף מקופל'],
  sample:['הסקר בבית הספר','תשובות מחמש שחקניות','','תשובות מכמה כיתות',''],
};
const timelineCaptions = {
  'moon-journeys':'משימות בחלל', 'light-message':'מסעו של האור', silk:'גלגולו של טוואי המשי',
  rain:'מים בין הים לשמיים', plant:'מפרח לדור חדש', fossil:'עקבות בתוך הסלע', printing:'בית הדפוס',
  ear:'הצליל בגוף', glass:'בית המלאכה לזכוכית', music:'הקלטה והאזנה', calendar:'לוח שנת הלימודים',
  sages:'כתבי יד וספרים', eclipse:'פני הירח', bread:'מאפיית הלחם', stone:'הסלע במסעו',
};

const prefix = id => id.replace(/^(case|time)-/, '');
const drawing = (key, frame) => '<kn-trail-drawing data-subject="'+escape(key)+'" data-frame="'+frame+'" aria-hidden="true"></kn-trail-drawing>';

const solvedCase = stage => stage==='interpret' || stage==='finish';
function strip(item, stage, picks) {
  const key=prefix(item.id);
  // A saved run can be resumed at any prefix of its three placed events.
  const placed=stage==='finish' ? -1 : item.steps.findIndex((_,i)=>!picks.includes(i));
  const count=placed<0 ? item.steps.length : placed;
  const track=item.steps.map((step,i) => {
    const found=i<count;
    return '<li data-trail-event="'+i+'" data-placed="'+found+'"'+(found?'':' aria-label="תחנה '+(i+1)+' טרם הונחה"')+'>'+
      '<span class="kn-trail-number">'+(i+1)+'</span>'+
      (found?drawing(key,i)+'<span class="kn-trail-event-label">'+escape(step)+'</span>':'<span class="kn-empty-exposure" aria-hidden="true"></span>')+'</li>';
  }).join('');
  return {count, html:'<ol class="kn-trail-strip" data-trail-count="'+count+'">'+track+'</ol>'};
}
const cover = item => '<div class="kn-trail-cover" aria-hidden="true"><img src="./assets/knowledge/'+escape(item.topic)+'.webp" alt=""></div>';
function specimens(item, stage) {
  const labels=subjects[prefix(item.id)], shown=solvedCase(stage);
  const parts=labels.slice(shown?3:1, shown?5:3).filter(Boolean).map(escape);
  return '<div class="kn-trail-specimen" role="img" aria-label="'+escape(labels[0])+': '+parts.join(', ')+'">'+drawing(prefix(item.id),shown?1:0)+'</div>'+
    '<div class="kn-trail-keys" aria-hidden="true"><span>'+parts.join('</span><span>')+'</span></div>';
}

// What there is to go by: the mystery first, and then the line from the log.
// It lies beside the drawing, or above the question on a phone.
export function fieldNote(item, stage) {
  const found=solvedCase(stage);
  return '<blockquote class="kn-evidence"><strong>'+(found?'מתוך יומן החקירה':'התעלומה')+'</strong><p>'+
    prose(found?'״'+item.observation+'״':item.story)+'</p></blockquote>';
}
// The same evidence without its frame, for a sheet that has room to spare.
export function trailSample(mode, item, stage, picks = []) {
  return mode==='time' ? cover(item)+strip(item,stage,picks).html : specimens(item,stage);
}
export function trailTable(mode, item, stage, picks = []) {
  const head='<figure id="kn-trail" class="kn-trail" data-trail-mode="'+mode+'" data-trail-stage="'+escape(stage)+'"';
  if (mode==='time') {
    const {count,html}=strip(item,stage,picks);
    return head+' data-trail-count="'+count+'" aria-label="רצף האירועים">'+cover(item)+
      '<figcaption>'+escape(timelineCaptions[prefix(item.id)]||item.title)+'</figcaption>'+html+'</figure>';
  }
  const name=subjects[prefix(item.id)][0];
  return head+' aria-label="'+escape(name)+'"><figcaption>'+escape(name)+'</figcaption>'+specimens(item,stage)+fieldNote(item,stage)+'</figure>';
}

const ink='#244653', teal='#327c78', mint='#81bca3', gold='#e9ab55', rust='#b75a4e', cream='#fbefcc', blue='#70aaca';
function pen(ctx) {
  const path=(points,fill,stroke=ink,width=2.2,close=true) => {
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  };
  const line=(x,y,X,Y,color=ink,width=2.2)=>path([[x,y],[X,Y]],null,color,width,false);
  const ellipse=(x,y,rx,ry,color,stroke=ink,angle=0)=>{
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);if(color){ctx.fillStyle=color;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  };
  const rect=(x,y,w,h,fill,r=3,stroke=ink)=>{
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  };
  const arc=(x,y,r,a,b,color=ink,w=2.5)=>{ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();};
  const local=(x,y,scale,draw)=>{ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);draw();ctx.restore();};
  return {path,line,ellipse,rect,arc,local};
}

function shellShape(p,x,y,size) {
  p.local(x,y,size,()=>{
    p.path([[-21,3],[-20,-5],[-14,-12],[-3,-16],[7,-14],[18,-8],[22,0],[15,7],[4,14],[-3,14]],'#e9a687');
    for(const dx of [-15,-8,0,8,15])p.line(0,12,dx,-10+Math.abs(dx)/4,'#a56352',1.3);
  });
}
function leaf(p,x,y,scale=1) {
  p.ellipse(x,y,7*scale,3.7*scale,'#6b9d70',ink,-.52);
}
function pot(p,x,base,height) {
  p.line(x,base-11,x,base-12-height,'#487956',3.5);
  for(let i=0;i<Math.ceil(height/12);i++){const dy=base-20-i*10;p.ellipse(x+(i%2?-5:5),dy,7,3.6,mint,ink,i%2?.4:-.4);}
  p.path([[x-17,base-16],[x+17,base-16],[x+12,base+3],[x-11,base+3]],'#da9370');
  p.rect(x-20,base-19,40,6,'#edb08a');
}
function page(p,x,y,w,h) {
  p.rect(x,y,w,h,'#fff5d7',2);p.rect(x+5,y+6,w-10,4,teal,1,null);
  for(let j=15;j<h-4;j+=6)p.line(x+5,y+j,x+w-6-(j%3)*2,y+j,'#9a9c85',1.2);
}
function paw(p,x,y,size) {
  p.local(x,y,size,()=>{p.ellipse(0,4,8,6,'#665c4e',null);for(const [dx,dy,a]of[[-9,-2,-.4],[-4,-7,-.2],[3,-7,.1],[9,-2,.4]])p.ellipse(dx,dy,2.8,4,'#665c4e',null,a);});
}
function clap(p,x,y,scale) {
  p.local(x,y,scale,()=>{
    p.path([[14,18],[8,16],[-2,6],[-9,-5],[-8,-8],[-5,-7],[-11,-16],[-9,-18],[-6,-16],[2,-7],[-5,-19],[-2,-21],[1,-18],[8,-8],[6,-14],[8,-16],[12,-12],[18,2],[19,9]],'#e6b288',ink,1.8);
    p.path([[12,22],[4,21],[-9,9],[-18,-2],[-19,-5],[-16,-6],[-9,0],[-17,-11],[-16,-14],[-13,-13],[-3,-2],[-9,-15],[-7,-17],[-4,-14],[4,-3],[3,-8],[5,-9],[9,-5],[17,9]],'#da9c72',ink,1.8);
  });
}
function notes(p,x,y,n,w=85) {
  p.line(x-w/2,y+10,x+w/2,y+10,'#829c93',1.4);
  for(let i=0;i<n;i++){const px=x-w/2+(i+.55)*w/n;p.ellipse(px,y+5,3.6,2.5,teal);p.line(px+3,y+4,px+3,y-9);}
}
function scoop(p,x,y,color,topping=false) {
  p.path([[x-7,y],[x+7,y],[x,y+17]],'#d5a46c');
  p.ellipse(x,y-4,8,7,color);
  if(topping)for(const dx of [-3,2])p.line(x+dx,y-7,x+dx+2,y-6,'#895c50',1.8);
}

// Paired measurements are read from right to left, like the labels below them.
function illustrateCase(ctx,key,observed) {
  const p=pen(ctx), A=235,B=85;
  const surface=ctx.createLinearGradient(0,0,0,130);surface.addColorStop(0,'#f9f5e8');surface.addColorStop(1,'#e8dfc7');
  p.rect(0,0,320,128,surface,0,null);
  const bench=()=>{p.line(15,100,305,100,'#bbad90',2);p.line(15,104,305,104,'#d5c6a8',1);};
  const drawMap=(x,k)=>p.local(x,62,k,()=>{p.path([[-39,-27],[-15,-30],[12,-24],[39,-29],[39,27],[11,31],[-16,25],[-39,29]],'#f4e3b4');p.path([[-35,7],[-20,-5],[-10,-1],[5,-18],[20,-11],[31,-15]],null,'#3b8982',3,false);p.ellipse(-35,7,3,3,rust,null);p.ellipse(31,-15,3,3,rust,null);});
  switch(key){
    case 'shade':
      bench();p.rect(206,9,55,51,'#f7d28c',2);p.line(233,9,233,60,'#b69973');p.line(206,34,261,34,'#b69973');pot(p,A,95,observed?51:40);pot(p,B,95,observed?25:21);
      if(observed)for(const x of [A,B])p.path([[x+26,68],[x+22,76],[x+23,79],[x+29,79],[x+30,76]],blue,ink,1.2);
      break;
    case 'echo':
      if(!observed){p.rect(60,24,19,76,'#c9b18a');clap(p,228,69,.94);for(const r of [14,24,35])p.arc(204,69,r,2.5,3.8,teal);break;}
      for(const [cx,gap]of [[A,34],[B,60]]){p.rect(cx-gap*.5-14,31,12,62,'#c9b18a');clap(p,cx+gap*.5+6,68,.47);p.line(cx-gap*.5,49,cx+gap*.5,49,teal);p.line(cx-gap*.5,84,cx+gap*.5,84,rust);p.path([[cx+gap*.5-4,80],[cx+gap*.5+2,84],[cx+gap*.5-4,87]],rust,null);}
      break;
    case 'ice':
      bench();if(!observed){p.rect(A-20,56,39,39,'#a4d6e1',7);p.path([[B-32,83],[B-14,53],[B+21,58],[B+30,91],[B-6,94]],'#be919e');break;}
      for(const [x,h]of[[A,35],[B,15]]){p.ellipse(x,95,x===A?23:39,5,'#99cbd2','#73a4aa');p.rect(x-h*.55,92-h,h*1.1,h,'#b5e1e5',4);}
      p.path([[A-27,66],[A-13,72],[A+4,84],[A+22,70],[A+24,91],[A-26,94]],'#c493a4');break;
    case 'crater':
      if(!observed){for(const [x,c]of[[A-12,teal],[A+12,rust]])p.ellipse(x,62,11,11,c);p.path([[B-42,70],[B+40,70],[B+38,87],[B-33,87]],'#c6945d');p.ellipse(B,70,14,4,'#b78455');break;}
      for(const [x,r,y]of[[A,16,62],[B,31,24]]){p.ellipse(x,y,8,8,teal);for(let i=y+13;i<85;i+=8)p.line(x,i,x,i+3,'#7a9996',1.5);p.path([[x-45,91],[x-r,91],[x-r*.65,99],[x+r*.65,99],[x+r,91],[x+45,91],[x+45,105],[x-45,105]],'#d5b07a');}break;
    case 'ink':
      if(!observed){page(p,A-24,26,48,66);page(p,B-24,26,48,66);break;}
      page(p,A-37,24,44,55);page(p,A-10,42,43,55);page(p,B-18,34,40,52);
      p.path([[B+23,57],[147,57],[166,44],[189,44]],null,teal,2,false);p.path([[147,57],[169,78],[205,78]],null,teal,2,false);break;
    case 'map':
      drawMap(A,.8);drawMap(B,1.28);if(observed)for(const [x,w]of[[A,57],[B,92]]){p.line(x-w/2,109,x+w/2,109,rust);p.line(x-w/2,104,x-w/2,111,rust);p.line(x+w/2,104,x+w/2,111,rust);}break;
    case 'shell':
      p.path([[0,89],[66,54],[131,72],[191,43],[248,63],[320,42],[320,128],[0,128]],'#bea37e',null);
      p.path([[0,104],[71,77],[137,88],[209,67],[267,78],[320,65],[320,81],[260,92],[208,81],[135,102],[72,91],[0,116]],'#8e7460',null);
      if(observed){for(const [x,y]of[[62,86],[137,96],[216,75],[270,85]])shellShape(p,x,y,.41);}else shellShape(p,189,40,.68);break;
    case 'track':
      if(!observed){for(const [x,y]of[[259,67],[210,45],[158,75],[104,53],[57,78]])paw(p,x,y,.85);break;}for(const [x,k]of[[A,.98],[B,1.15]]){p.rect(x-39,23,78,82,'#faf3dc',6);paw(p,x,60,1.65*k);p.line(x-21,90,x+21,90,rust,1.5);p.line(x-21,86,x-21,94,rust,1.2);p.line(x+21,86,x+21,94,rust,1.2);}break;
    case 'rainfall':
      bench();if(!observed){p.path([[A-49,33],[A-16,11],[A+23,29],[A+28,29],[A+28,40],[A+23,40]],'#9a8174');}
      for(const [x,h]of[[A,observed?36:56],[B,35]]){p.rect(x-13,36,26,59,'#ecf1e9',2);p.rect(x-10,94-h,20,h,'#93c7cf',1,null);for(let y=46;y<92;y+=8)p.line(x+6,y,x+13,y,ink,1.3);}break;
    case 'rhythm':
      if(observed){notes(p,A,69,4,93);notes(p,B,69,7,93);for(const x of[A,B]){p.line(x-49,92,x+49,92,rust,1.7);p.line(x-49,88,x-49,96,rust,1.5);p.line(x+49,88,x+49,96,rust,1.5);}}else for(const x of[A,B]){p.rect(x-30,37,60,53,cream,7);p.ellipse(x-5,71,7,5,teal);p.line(x+2,70,x+2,49);p.line(x+2,49,x+11,53,ink,3);}break;
    case 'paper':
      if(!observed){p.path([[A-35,60],[A+18,54],[A+34,69],[A-23,76]],cream);p.rect(B-34,58,18,36,'#bd9678');p.rect(B+15,58,18,36,'#bd9678');break;}
      for(const x of[A,B]){p.rect(x-44,70,18,29,'#bd9678');p.rect(x+26,70,18,29,'#bd9678');}
      p.path([[A-42,65],[A-21,68],[A,78],[A+23,68],[A+41,65]],null,ink,3,false);
      for(let i=0;i<8;i++)p.path([[B-42+i*10,69],[B-37+i*10,60],[B-32+i*10,69]],cream,ink,1.5);
      p.rect(A-9,59,18,12,teal);for(const [x,y] of [[B-19,46],[B+1,46],[B-9,33]])p.rect(x,y,18,12,teal);break;
    case 'sample':
      if(!observed){for(let i=0;i<5;i++)scoop(p,78+i*42,61,'#8d634b');break;}
      for(let i=0;i<10;i++)scoop(p,58+(i%5)*52,44+Math.floor(i/5)*40,['#8d634b','#e1a3ac','#b2c799','#f1d6a1'][(i*3+Math.floor(i/5))%4],i%3===2);break;
  }
}

function illustrateEvent(ctx,key,i) {
  const p=pen(ctx);
  const night=['moon-journeys','light-message','eclipse','music'].includes(key);
  const paper=ctx.createLinearGradient(0,0,0,100);
  paper.addColorStop(0,night?'#173b51':'#f8edd3');paper.addColorStop(1,night?'#315565':'#e5d5ae');
  p.rect(0,0,130,94,paper,0,null);
  if(night)for(const [x,y]of[[12,17],[106,12],[113,58],[30,77],[79,20],[24,40]])p.ellipse(x,y,1,1,cream,null);
  const seed=(x,y)=>p.ellipse(x,y,7,4,'#aa784b',ink,-.6);
  switch(key){
    case 'moon-journeys':
      if(i===0){for(const [x,y]of[[105,76],[93,84],[29,72],[97,15]])p.line(64,40,x,y,'#cde6dc');p.ellipse(62,40,16,15,'#becfc9');p.arc(65,41,10,3.5,5,'#edf3de');}
      if(i===1){p.ellipse(65,46,23,24,'#b0c7bc');p.rect(49,62,31,8,gold);p.ellipse(63,40,8,8,'#608a9b');p.line(89,38,101,27,cream);}
      if(i===2){p.path([[0,70],[37,59],[70,66],[101,54],[130,63],[130,94],[0,94]],'#b6b6a3',null);p.ellipse(58,26,9,9,cream);p.rect(50,35,17,21,cream);p.path([[52,55],[48,64],[43,66]],null,cream,5,false);p.path([[63,55],[67,63],[72,63]],null,cream,5,false);p.line(67,41,81,35,cream,4);p.line(82,24,82,64,cream,2);p.path([[83,24],[99,25],[96,34],[83,33]],gold,null);}break;
    case 'light-message':
      if(i<2){const x=i===0?38:17;p.ellipse(x,46,i===0?12:5,i===0?12:5,gold,null);for(let j=0;j<7;j++){const a=j*Math.PI*2/7;p.line(x+Math.cos(a)*16,46+Math.sin(a)*16,x+Math.cos(a)*21,46+Math.sin(a)*21,gold,1.5);}const start=i===0?55:47;for(let j=0;j<3;j++)p.arc(start+j*10,45,8,-1.2,1.2,cream,1.8);}
      else{p.path([[47,36],[81,25],[87,37],[53,50]],'#a9c7c6');p.line(65,47,54,74,cream,3);p.line(65,47,73,74,cream,3);p.line(92,26,110,16,gold,2);}break;
    case 'silk':
      if(i===0){p.ellipse(65,58,39,10,mint,ink,-.15);for(let j=0;j<5;j++)p.ellipse(47+j*8,47+Math.sin(j)*3,6,6,j%2?gold:'#c2b76a');}
      if(i===1){p.line(27,26,97,17,teal,3);p.line(65,22,64,32);p.ellipse(64,50,14,24,'#e2d097');for(let j=0;j<4;j++)p.line(53,40+j*6,75,36+j*6,'#ad9b65',1);}
      if(i===2){for(const sign of [-1,1]){p.ellipse(65+sign*15,40,20,10,'#e6cc99',ink,-sign*.55);p.ellipse(65+sign*11,55,13,8,'#dfbd89',ink,sign*.4);}p.ellipse(65,50,4,17,teal);p.line(64,35,58,27);p.line(67,35,72,27);}break;
    case 'rain':
      if(i===0){p.path([[0,65],[20,60],[42,66],[63,60],[83,64],[104,59],[130,65],[130,94],[0,94]],blue,null);for(const x of[40,63,86])p.path([[x,59],[x-4,49],[x+3,40],[x,29]],null,teal,2,false);}
      else{for(const [x,y,r]of[[48,44,13],[61,36,17],[78,41,15],[88,46,10]])p.ellipse(x,y,r,r*.8,'#e5efec',null);p.line(40,52,96,52,'#acc9c7',2);if(i===2)for(const x of[44,60,76,92])p.path([[x,60],[x-5,70],[x-3,73],[x+3,71]],blue,null);}break;
    case 'plant':
      if(i===0){p.line(63,52,59,74,teal,3);for(const a of [0,1.25,2.5,3.75,5])p.ellipse(64+Math.cos(a)*11,45+Math.sin(a)*11,8,7,'#d9949e');p.ellipse(64,45,6,6,gold);for(const[x,y]of[[38,28],[45,32],[52,35]])p.ellipse(x,y,2,2,'#bc7b29',null);}
      if(i===1){p.ellipse(63,46,23,22,'#d09272');p.ellipse(66,48,14,16,cream,null);seed(66,47);leaf(p,70,22);}
      if(i===2){p.path([[22,64],[52,61],[77,64],[109,61],[109,78],[22,78]],'#ba9775',null);p.line(65,65,65,36,teal,3);leaf(p,73,37,1.4);p.ellipse(57,42,8,4,mint,ink,.3);}break;
    case 'fossil':case 'stone': {
      const type=key==='fossil';if(type){p.path([[0,58],[24,51],[49,55],[84,47],[130,52],[130,94],[0,94]],'#aa937d',null);if(i!==2)p.path([[0,49],[43,39],[77,41],[130,34],[130,55],[0,64]],i===0?'#d0b78f':'#9b927d',null);shellShape(p,68,i===2?49:59,.7);if(i===1)p.line(5,37,118,29,'#bba67e',4);}
      else if(i===0){p.path([[13,75],[56,25],[70,30],[81,25],[118,76]],'#888d7e');p.path([[55,26],[71,30],[82,27],[85,43],[75,38],[61,51],[64,37]],rust,null);}
      else if(i===1){p.path([[23,66],[41,35],[63,29],[79,54],[60,73]],'#a6a49a');p.path([[78,40],[100,48],[108,67],[80,72]],'#9b958c');p.path([[40,40],[51,50],[48,60]],null,ink,2,false);}
      else{p.path([[0,21],[37,25],[57,42],[88,48],[64,66],[108,94],[69,94],[42,66],[61,51],[36,38],[0,35]],blue,null);for(let j=0;j<6;j++)p.ellipse(52+j*8,69+(j%3)*4,2.6,2,gold,null);}break;}
    case 'printing':
      if(i===0){for(let j=0;j<3;j++){p.rect(27+25*j,34,23,26,'#adc4af');p.path([[33+25*j,51],[37+25*j,41],[43+25*j,52]],null,ink,2,false);}}
      if(i===1){p.rect(35,53,57,12,mint);p.rect(38,39,48,10,ink,5);p.path([[85,43],[96,32],[105,32]],null,teal,4,false);}
      if(i===2){p.rect(28,59,68,7,ink);p.path([[31,45],[84,38],[99,54],[40,60]],cream);p.line(46,51,77,48,teal,2);}break;
    case 'ear':
      if(i===0){for(const r of [9,20,31])p.arc(40,48,r,-.8,.8,teal,3);p.ellipse(82,47,4,23,rust,ink,.12);}
      if(i===1){for(const [x,y,X,Y]of[[38,36,51,57],[51,57,69,35],[69,35,83,52]]){p.line(x,y,X,Y,'#97775b',6);p.ellipse(x,y,5,6,cream);}}
      if(i===2){for(let j=0;j<45;j++){const a=j*.21,b=(j+1)*.21,r=24-j*.43,R=24-(j+1)*.43;p.line(67+Math.cos(a)*r,48+Math.sin(a)*r,67+Math.cos(b)*R,48+Math.sin(b)*R,teal,4);}p.arc(69,49,31,-.8,.7,blue,2);}break;
    case 'glass':
      if(i===0){for(const [x,y,dx,dy]of[[38,57,12,10],[50,41,11,18],[69,56,16,7],[79,35,15,14]])p.path([[x,y],[x+dx,y-3],[x+4,y+dy]],mint);}
      if(i===1){p.path([[39,38],[92,38],[83,62],[53,64]],'#c68c60');for(const x of[54,65,76])p.path([[x-4,76],[x,67],[x+5,76]],gold,null);p.ellipse(65,39,25,5,'#f0ac62');}
      if(i===2){p.path([[58,23],[72,23],[72,38],[81,48],[81,72],[50,72],[50,48],[58,38]],mint);p.line(55,51,55,66,'#cee7cc',3);p.rect(56,20,18,5,'#779b89');}break;
    case 'music':
      if(i===0){p.rect(31,60,72,10,gold);p.rect(51,42,37,16,'#bd9a66',1);p.ellipse(87,50,6,8,cream);for(let j=0;j<6;j++)p.line(54+j*5,44,54+j*5,55,'#8e795b',1);p.line(44,43,58,48,'#b6c5ae',3);p.path([[45,44],[40,34],[23,28],[43,14],[48,33]],'#cbc598');p.line(93,51,98,50,gold,2);}
      if(i===1){p.ellipse(65,47,29,29,'#9cc4c6');p.ellipse(65,47,7,7,'#315565');p.line(70,37,82,24,cream,4);p.line(75,40,88,28,'#bfa0b8',3);}
      if(i===2){p.rect(45,16,39,62,'#577b80',6,'#c1d1c4');p.rect(49,21,31,45,'#b9d1c5');notes(p,65,49,2,21);}break;
    case 'calendar':
      if(i===0){p.rect(34,34,63,39,'#d6bd87');p.rect(41,43,23,30,'#755f50');for(let j=0;j<6;j++)p.line(30+j*11,35,41+j*11,26,'#789064',4);p.line(32,75,99,75,'#9c7852',3);}
      if(i===1){p.line(65,38,65,68,teal,3);p.line(49,73,81,73,teal,4);for(const dx of[-29,-21,-14,-7,7,14,21,29]){p.path([[65+dx,41],[65+dx,51+Math.abs(dx)*.29],[65,62]],null,teal,1.8,false);p.line(65+dx,38,65+dx,41,ink,1.3);if(dx===29)p.ellipse(65+dx,35,2,4,gold,null);}p.ellipse(65,29,2,4,rust,null);}
      if(i===2){p.path([[25,34],[43,38],[60,35],[66,40],[73,35],[91,38],[107,32],[99,54],[85,63],[72,59],[65,49],[57,61],[44,64],[31,55]],'#ac738d');p.ellipse(46,47,8,4,cream);p.ellipse(85,47,8,4,cream);}break;
    case 'sages':
      if(i===0){p.path([[40,29],[84,29],[84,68],[40,68]],cream);for(const x of [38,87])p.rect(x-4,24,8,49,'#b18e62',4);for(let y=38;y<65;y+=7)p.line(49,y,76,y,'#877e63',1.5);}
      else{page(p,38,24,52,48);if(i===1){p.line(49,35,49,61,rust,2);p.line(77,35,77,61,rust,2);}else{p.rect(38,67,51,4,teal);p.rect(35,73,56,4,rust);}}break;
    case 'eclipse':
      p.ellipse(65,46,27,27,'#e8d4a5','#bfb291');ctx.save();ctx.beginPath();ctx.arc(65,46,27,0,Math.PI*2);ctx.clip();p.ellipse([89,65,42][i],42,35,33,i===1?'#99614f':'#78564e',null);ctx.restore();break;
    case 'bread':
      if(i===0){p.ellipse(65,58,30,13,'#e0ba85');for(const [x,y]of[[37,39],[81,33],[54,28]])p.ellipse(x,y,2,2,cream,null);}
      if(i===1){p.ellipse(65,56,35,20,'#e8c899');for(const [x,y]of[[47,56],[66,43],[77,59]])p.ellipse(x,y,4,3,'#be975e',null);}
      if(i===2){p.path([[37,68],[39,48],[34,44],[38,35],[53,29],[76,29],[93,35],[95,45],[89,49],[91,68]],'#d39b58');for(const [x,y]of[[47,48],[65,38],[80,50],[62,61]])p.ellipse(x,y,4,3,cream,null);}break;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('kn-trail-drawing')) {
  class TrailDrawing extends HTMLElement {
    connectedCallback() {
      if(this.childElementCount)return;
      const key=this.dataset.subject, frame=Number(this.dataset.frame), isCase=Object.hasOwn(subjects,key);
      const width=isCase?320:130,height=isCase?128:94;
      // Dense enough for the widest panel on a sharp screen.
      const density=4;
      const canvas=document.createElement('canvas');canvas.width=width*density;canvas.height=height*density;
      const ctx=canvas.getContext('2d');
      if (!ctx)return;
      ctx.scale(density,density);ctx.lineCap='round';ctx.lineJoin='round';
      if(isCase)illustrateCase(ctx,key,frame===1);else illustrateEvent(ctx,key,frame);
      this.append(canvas);
    }
  }
  customElements.define('kn-trail-drawing',TrailDrawing);
}
