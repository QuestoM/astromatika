// Each exercise and its drawing share dimensions. The two tiny examples per
// lesson use separate inputs, so opening one never discloses the answer.
const blue='#83ceff', yellow='#ffce69', mint='#70edd1', pink='#ff97aa', white='#edf6ff', navy='#13293d';
const point=([x,y])=>x.toFixed(2)+','+y.toFixed(2);
const poly=(vertices,fill,stroke=white)=>`<polygon points="${vertices.map(point).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>`;
const line=([x,y],[X,Y],color=yellow,dashed=false)=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${color}" stroke-width="2.5" stroke-linecap="round" ${dashed?'stroke-dasharray="4 4"':''}/>`;
const label=(x,y,value,color=white,size=16)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${color}" direction="${/[א-ת]/.test(value)?'rtl':'ltr'}" text-anchor="middle">${value}</text>`;
const span=(from,to,count,draw)=>Array.from({length:count},(_,i)=>draw(from+(to-from)*i/count,i));
const num=n=>'\u2066'+n+'\u2069';
const degree=n=>num(n+'°');
const deg='מעלות',cm='ס״מ',area='סמ״ר';
const mark=(step,a,suffix='')=>step===2 ? a+suffix : '?';
const topic=(id,title,intro,fn)=>({id:'s-'+id,title,intro,make:fn});
function card(question,unit,answer,expression,hint,work,bad,why,art,lab) {
  return {question,unit,answer,equation:expression+' = '+answer,hint,work,art,lab,
    trap:{value:bad,why}};
}
function arc(center,r,from,to,color){
  const pts=span(from,to,24,theta=>[center[0]+Math.cos(theta)*r,center[1]+Math.sin(theta)*r]);
  pts.push([center[0]+Math.cos(to)*r,center[1]+Math.sin(to)*r]);
  return `<path d="M${pts.map(point).join(' L')}" stroke="${color}" stroke-width="5" fill="none"/>`;
}
const rad=x=>x*Math.PI/180;
function trianglePicture(a,b,step,outside=false){
  const result=180-a-b;
  const x=1/Math.tan(rad(a)), y=1/Math.tan(rad(b));
  const h=Math.min(64,184/(x+y)), left=160-h*(x+y)/2, right=320-left;
  const top=[left+x*h,88-h];
  const A=[left,88],B=[right,88];
  return poly([A,B,top],'#24456a',blue)+
    arc(A,19,-rad(a),0,yellow)+arc(B,19,Math.PI,Math.PI+rad(b),mint)+
    arc(top,15,rad(b),Math.PI-rad(a),pink)+
    label(left-6,107,a+'°',yellow)+label(right+6,107,outside&&!step?'?':b+'°',mint)+label(top[0],top[1]-6,mark(step,result,'°'),pink)+
    (outside?line(B,[right+44,88],white,true)+arc(B,25,Math.PI+rad(b),2*Math.PI,blue)+label(right+28,54,(180-b)+'°',blue):'')+
    (step ? line([10,10],[10+0.26*a,10])+line([10+0.26*a,10],[10+0.26*(a+b),10],mint)+line([10+0.26*(a+b),10],[56.8,10],pink)+label(34,32,'180°',white,14):'');
}
function triangle(c,v) {
  const a=[45,60,30,55,50,65,32,78,56,42,68,71][v], b=[45,60,60,45,75,50,68,43,64,58,39,67][v];
  const subject=['חלון הגג','דגל הקבוצה','מפרש הסירה','המדבקה','מסגרת התמונה','שלט האזהרה'][c];
  if(v>=8)return card(`${subject} בצורת משולש. משמאל זווית של ${degree(a)}. מימין הזווית החיצונית היא ${degree(180-b)}. כמה מעלות בפינה העליונה?`,
    deg,180-a-b,`${180-b} − ${a}`,'דמייני קו ישר שממשיך את הבסיס ימינה. שתי הזוויות הצמודות עליו משלימות יחד 180 מעלות.',
    `הזווית הימנית בתוך המשולש היא ${b} מעלות. יחד עם הזווית השמאלית קיבלנו ${a+b}. נשלים ל־180.`,
    b,'זאת הזווית שבפנים מימין. מה צריך להוסיף לה ולזווית השמאלית כדי להשלים ל־180 מעלות?',s=>trianglePicture(a,b,s,true));
  return card(`${subject} בצורת משולש. שתי זוויות בו הן ${degree(a)} ו־${degree(b)}. כמה מעלות בזווית השלישית?`,deg,180-a-b,`180 − ${a} − ${b}`,
    'שלוש הפינות יחד יוצרות זווית שטוחה של 180 מעלות. כמה כבר יש?',
    `נחבר את שתי הזוויות. קיבלנו ${a+b} מעלות. נשלים ל־180 כדי למצוא את הפינה החסרה.`,
    360-a-b,'סיבוב שלם הוא 360 מעלות. זוויות המשולש יחד יוצרות חצי סיבוב.',step=>trianglePicture(a,b,step));
}
function ring(n,r=49) {
  return span(0,2*Math.PI,n,t=>[90+r*Math.cos(t),58+r*Math.sin(t)]);
}
function polygonPicture(n,step,turn,inverse=false) {
  const corners=ring(n);
  let marks=poly(corners,'#254463',blue);
  if(turn){
    const [p,q]=corners, theta=Math.PI/n;
    marks+=line(p,[p[0]+40*Math.sin(theta),p[1]+40*Math.cos(theta)],white,true)+
      line(p,q,yellow)+arc(p,18,Math.PI/2-theta,Math.PI/2+theta,mint);
    if(step)marks+=corners.map(c=>line([90,58],c,blue,true)).join('');
  }else if(step){
    marks+=corners.slice(2,-1).map(c=>line(corners[0],c,mint)).join('');
  }
  if(inverse)return marks+label(226,30,turn?360/n+'°':(n-2)+' משולשים',blue)+label(226,65,mark(step,n),yellow,22)+
    (step?label(226,96,turn?'360° ÷ '+360/n+'°':(n-2)+' + 2',mint):'');
  return marks+label(226,30,n+' צלעות',blue)+label(226,65,turn?mark(step,360/n,'°'):mark(step,n-2),yellow,22)+
    (step?label(226,96,turn?'360° ÷ '+n:n+' − 2',mint):'');
}
const polygonSubjects=['רחבת הריקודים','המסגרת','הבמה','השולחן','הגינה','המזרקה'];
function triangles(c,v) {
  const n=v+4;
  if(v>=8)return card(`בציור של ${polygonSubjects[c]} מתחו את כל האלכסונים מפינה אחת. נוצרו ${n-2} משולשים. כמה צלעות יש למצולע הקמור?`,'צלעות',
    n,`${n-2} + 2`,'במרובע יש שני משולשים. בכל פעם שנוסיף משולש, תתווסף צלע אחת.',
    'יש שתי צלעות יותר ממשולשים. למשולש ראשון שלוש צלעות, וכל משולש נוסף תורם עוד צלע להיקף.',
    n-4,'התחלנו ממספר המשולשים. הפעם נחזור בכיוון ההפוך ונוסיף שתיים.',s=>polygonPicture(n,s,false,true));
  return card(`מציירות את ${polygonSubjects[c]} כמצולע קמור בן ${n} צלעות. מעבירות את כל האלכסונים מקודקוד אחד. כמה משולשים נוצרו?`,
    'משולשים',n-2,`${n} − 2`,'נתחיל במרובע ונמתח אלכסון. כל צלע שנוסיף תוסיף עוד משולש.',
    'במשולש יש שלוש צלעות וחלק אחד. כל צלע נוספת יוצרת עוד חלק. לכן מחסירים שתיים ממספר הצלעות.',
    n-3,'ספרת את האלכסונים. מספר החלקים שהם יוצרים גדול באחד.',s=>polygonPicture(n,s,false));
}
function turning(c,v) {
  const n=[4,6,8,3,5,9,10,12,15,18,20,24][v];
  const route=['רובוט מצייר','ילדה על גלגיליות','רכבת צעצוע','מכונית שלט','חיפושית קטנה','שיירת נמלים'][c];
  if(v>=8)return card(`${route} במסלול סגור. בכל פינה פונים ${degree(360/n)} ימינה. כמה פניות יש בסיבוב שלם אחד?`,'פניות',
    n,`360 ÷ ${360/n}`,'כמה פעמים הפנייה הקטנה נכנסת בסיבוב של 360 מעלות?',
    `הפעם ידוע גודל הפנייה. נחלק את הסיבוב לחלקים של ${360/n} מעלות ונקבל את מספר הפניות.`,
    n/2,'אחרי הפניות האלה נתבונן בכיוון ההפוך. חסר חצי סיבוב.',s=>polygonPicture(n,s,true,true));
  return card(`${route} במסלול סגור. יש ${n} פניות שוות ימינה שמשלימות סיבוב אחד. בכמה מעלות נפנה בכל פעם?`,
    deg,360/n,`360 ÷ ${n}`,'הכיוון בסוף המסלול זהה לכיוון בהתחלה. כל הפניות יחד הן 360 מעלות.',
    'נחלק סיבוב שלם במספר הפניות השוות. מודדות את השינוי בכיוון התנועה בכל פינה.',
    180/n,'חילקת חצי סיבוב. המסלול משלים סיבוב שלם.',s=>polygonPicture(n,s,true));
}
function panelPicture(a,b,h,step,inverse=false) {
  const k=Math.min(141/b,65/h),dx=a===b?0.52*h*k:(b-a)*k/2;
  const base=90, top=base-h*k, x=145-(b*k+dx)/2;
  const left=[x,base],right=[x+b*k,base],p=[x+dx,top],q=[x+dx+a*k,top];
  let picture=poly([left,right,q,p],'#21465d',blue)+line(left,right,yellow)+line(p,q,mint)+
    line(p,[p[0],base],pink,true)+label(x+b*k/2,109,b,yellow)+label(p[0]+a*k/2,top-5,a,mint)+
    label(p[0]+17,(top+base)/2+6,inverse?mark(step,h):h,pink);
  if (step) {
    const foot=[p[0],base];
    picture+=line([foot[0],base-7],[foot[0]+7,base-7],pink)+line([foot[0]+7,base-7],[foot[0]+7,base],pink);
    if(a===b)picture+=poly([left,p,foot],'#ffce693d',yellow)+poly([right,q,[q[0],base]],'#ffce693d',yellow);
    else {
      const y=(base+top)/2;
      picture+=line([x+dx/2,y],[p[0]+8,y],mint)+line([p[0]+26,y],[right[0]-dx/2,y],mint);
    }
  }
  return picture+label(284,56,mark(inverse?2:step,(a+b)*h/2),yellow,18)+label(284,79,area,blue,14);
}
function panel(c,v,trapezoid) {
  const object=['במפרש','בחלון','באריח','בדגל','בבד','בכרזה'][c];
  const h=3+v%5,b=6+v,a=trapezoid?b-2*(1+v%3):b;
  const shape=trapezoid?'טרפז שבסיסיו '+a+' ו־'+b:'מקבילית שבסיסה '+b;
  if(v>=8){
    const width=(a+b)/2,surface=width*h;
    return card(`${object} יש ${shape} ס״מ. השטח הוא ${surface} סמ״ר. מה הגובה בסנטימטרים?`,cm,h,
      `${surface} ÷ ${width}`,trapezoid?'מה ממוצע הבסיסים? איזה גובה כפול הממוצע הזה נותן את השטח?':'איזה גובה כפול הבסיס נותן את השטח?',
      (trapezoid?`ממוצע הבסיסים הוא ${width} ס״מ.`:'אם נעביר את המשולש יתקבל מלבן באותו שטח.')+` נחלק את השטח ב־${width} כדי למצוא את הגובה.`,
      surface*width,'מכפילים בגובה כשמחפשים שטח. כשכבר יודעים את השטח, נחלק כדי למצוא את הגובה.',s=>panelPicture(a,b,h,s,true));
  }
  return card(`${object} יש ${shape} ס״מ. הגובה הוא ${h} ס״מ. מה השטח בסנטימטרים רבועים?`,
    area,(a+b)*h/2,trapezoid?`(${a} + ${b}) ÷ 2 × ${h}`:`${b} × ${h}`,
    trapezoid?'חשבי את הממוצע של שני הבסיסים המקבילים. מה קורה אם מכפילים אותו בגובה?':'אפשר להעביר את המשולש שבקצה אל הצד השני וליצור מלבן.',
    trapezoid?`האורך הממוצע של הבסיסים הוא ${(a+b)/2} ס״מ. נכפיל אותו בגובה המאונך לבסיסים.`:'המשולש משלים מלבן ששטחו זהה לשטח המקבילית. נכפיל את הבסיס בגובה.',
    trapezoid?(a+b)*h:b+h,trapezoid?'שני טרפזים זהים יוצרים מקבילית. מצאת את שטח שניהם יחד.':'חיברת בסיס וגובה. כדי למצוא כמה משבצות מכסות את הצורה, נכפיל את האורכים.',
    s=>panelPicture(a,b,h,s));
}

const triples=[[3,4,5],[6,8,10],[5,12,13],[9,12,15],[8,15,17],[12,16,20],[7,24,25],[10,24,26],[15,20,25],[20,21,29],[12,35,37],[16,30,34]];
function diagonalPicture(a,b,h,step,inverse=false) {
  const k=Math.min(162/b,72/a),x=115-b*k/2,y=94-a*k;
  const p=[x,y],r=[x,94],q=[x+b*k,94];
  return poly([p,r,q],'#22435c',blue)+line(p,q,yellow)+
    line([x,86],[x+8,86])+line([x+8,86],[x+8,94])+
    label(x-17,(y+94)/2+4,inverse?mark(step,a):a)+label(115,111,b)+label(124,(y+94)/2-9,inverse?h:mark(step,h),yellow,18)+
    (step ? label(253,37,inverse?h+'² − '+b+'²':a+'² + '+b+'²',blue)+label(253,62,'= '+(inverse?a*a:h*h),white)+label(253,87,step===2?(inverse?a:h)+'²':'?²',mint):'');
}
function diagonal(c,v){
  const [a,b,h]=triples[v];
  const object=['מגרש','גן','אולם','שדה','פארק','חניון'][c];
  if(v>=8)return card(`ב${object} מלבני שאורכו ${b} מ׳ עובר שביל ישר בין פינות נגדיות. אורך השביל ${h} מ׳. מה רוחב המלבן במטרים?`,'מ׳',a,
    `√(${h}² − ${b}²)`,'השביל הוא היתר. סכום הריבועים של הניצבים שווה לריבוע היתר. מה חסר בסכום?',
    `נחסיר מריבוע היתר את ריבוע האורך ונקבל ${a*a}. הרוחב הוא השורש הריבועי של ההפרש.`,
    h-b,'לפי משפט פיתגורס מחסירים את הריבועים ורק אז מוציאים שורש.',s=>diagonalPicture(a,b,h,s,true));
  return card(`ב${object} מלבני שאורכו ${b} מ׳ ורוחבו ${a} מ׳ עובר שביל ישר בין פינות נגדיות. מה אורכו במטרים?`,
    'מ׳',h,`√(${a}² + ${b}²)`,'ריבוע האלכסון שווה לסכום הריבועים של שתי הצלעות. איזה מספר כפול עצמו נותן את הסכום?',
    `לפי משפט פיתגורס נחבר את ריבועי האורכים. נקבל ${h*h}. השורש הריבועי של הסכום הוא אורך השביל.`,
    a+b,'זהו המרחק לאורך שולי המלבן. האלכסון הוא קיצור דרך.',s=>diagonalPicture(a,b,h,s));
}
function similarPicture(a,b,n,step,inverse=false) {
  const h=69,k=h/(b*n), w=a*k;
  const part=(x,W,H,d)=>poly([[x,90],[x+W,90],[x,90-H]],'#1e465c',blue)+label(x+W/2,109,d===1||!inverse?d*a:mark(step,d*a),mint)+label(x-17,92-H/2,d===1||inverse?b*d:mark(step,b*n),yellow);
  return part(49,w,b*k,1)+part(197,n*w,h,n)+(step?label(130,53,'× '+n,mint,22):'');
}
function similar(c,v) {
  const a=3+v%4,b=a+1+v%3,n=2+Math.floor(v/4);
  const object=['עץ','עמוד תאורה','תורן','פסל','מגדל','עמוד חשמל'][c];
  if(v>=8)return card(`מוט בגובה ${b} מ׳ מטיל צל של ${a} מ׳. לידו על קרקע ישרה ניצב ${object} בגובה ${b*n} מ׳. מה אורך הצל שלו במטרים באותו רגע?`,
    'מ׳',a*n,`${b*n} ÷ ${b} × ${a}`,'השווי בין הגבהים. פי כמה גדול הגובה השני?',
    `הגובה השני גדול פי ${n}. בגלל הזווית הזהה של קרני השמש, גם הצל ארוך פי ${n}.`,
    a+b*(n-1),'הוספת את ההפרש בין הגבהים. כאן נשמר היחס בין הגבהים.',s=>similarPicture(a,b,n,s,true));
  return card(`גובה מוט ${b} מ׳ וצילו ${a} מ׳. באותו רגע, על קרקע ישרה, הצל של ${object} הוא ${a*n} מ׳. מה גובהו במטרים?`,
    'מ׳',b*n,`${a*n} ÷ ${a} × ${b}`,'שני הגופים זקופים. פי כמה ארוך הצל השני? גם הגובה גדל באותו יחס.',
    `הצל ארוך פי ${n}. קרני השמש יוצרות שני משולשים דומים, ולכן נכפיל גם את גובה המוט באותו מספר.`,
    b+a*(n-1),'הוספת את הפרש הצללים לגובה. במשולשים דומים היחס הוא שנשמר.',s=>similarPicture(a,b,n,s));
}

// A cuboid net with five real hinges. The lid turns with the back panel
// and folds once more around the panel's free edge. Project in depth order.
export function foldedBox(w,d,h,opening,center=156,extent=272) {
  const phi=(1-opening)*Math.PI/2,spin=phi*.35, tilt=phi*.69;
  const cs=Math.cos(phi)*h, sn=Math.sin(phi)*h;
  const base=[[-w/2,-d/2,0],[w/2,-d/2,0],[w/2,d/2,0],[-w/2,d/2,0]];
  const shift=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
  const planes=[{points:base,color:'#437eb6'}];
  for (const [i,dx,dy] of [[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]]) {
    const a=base[i],b=base[(i+1)%4];
    const up=p=>shift(p,cs*dx,cs*dy,sn);
    planes.push({points:[a,b,up(b),up(a)],color:i%2?'#b56e4a':'#2a9286'});
    if(!i){
      const lid=p=>shift(up(p),0,-d*Math.cos(2*phi),d*Math.sin(2*phi));
      planes.push({points:[up(a),up(b),lid(b),lid(a)],color:'#437eb6'});
    }
  }
  const face=planes.map(({points,color})=>{
    const coords=points.map(([x,y,z])=>{
      const u=x*Math.cos(spin)-y*Math.sin(spin),v=x*Math.sin(spin)+y*Math.cos(spin);
      return [u,v*Math.cos(tilt)-z*Math.sin(tilt),v*Math.sin(tilt)+z*Math.cos(tilt)];
    });
    return {coords,color,depth:coords.reduce((sum,p)=>sum+p[2],0)};
  });
  const axis=i=>face.flatMap(f=>f.coords.map(p=>p[i]));
  const limits=i=>[Math.min(...axis(i)),Math.max(...axis(i))];
  const [x1,x2]=limits(0),[y1,y2]=limits(1);
  const k=Math.min(extent/(x2-x1),104/(y2-y1));
  return face.sort((a,b)=>a.depth-b.depth).map(({coords,color})=>poly(
    coords.map(([x,y])=>[center+k*(x-(x1+x2)/2),58+k*(y-(y1+y2)/2)]),color)).join('');
}
export function netLab({w,d,h}) {
  const total=2*(w*d+w*h+d*h);
  const pairs=[[w,d,'#437eb6'],[w,h,'#2a9286'],[h,d,'#b56e4a']].map(([a,b,color],i)=>{
    const k=28/Math.max(a,b),x=a*k/2,y=b*k/2,m=20+i*38;
    return poly([[214-x,m-y],[214+x,m-y],[214+x,m+y],[214-x,m+y]],color)+label(272,m+5,a+' × '+b,white,16);
  }).join('');
  return {title:'מבפנים ומבחוץ',task:'פתחי את התיבה עד שכל הפאות מונחות במישור אחד.',
    label:'פתיחת הקיפולים',legend:'לכל צבע שתי פאות · המידות בס״מ',min:0,max:90,start:0,
    cue:'even-net',at(n){
      return {art:foldedBox(w,d,h,n/90,100,178)+pairs,ok:n===90,amount:n+'°',
        equation:`2 × (${w*d} + ${w*h} + ${d*h}) = ${total}`,
        note:n===90?'שלושה זוגות של פאות. השטח הכולל נשאר זהה גם בקיפול.':
          n===0?'רק שלוש פאות גלויות. איפה מתחבאות התאומות שלהן?':'התבונני במכסה הכחול. איזה חלק יהיה מולו כשנסגור?'};
    }};
}
function boxProblem(c,v,cube){
  const w=3+v,d=cube?w:2+v%4,h=cube?w:4+v%3;
  const name=['את תיבת הקסמים','קופסת מתנה','ארגז משחקים','את התפאורה','מארז תה','את תיבת האוצר'][c];
  const total=2*(w*d+w*h+d*h);
  const scale=v>=8?10:1,unit=scale===10?'מ״מ':'ס״מ';
  const shape=cube?`לקובייה צלע באורך ${scale*w} ${unit}`:`מידות התיבה הן ${num(`${scale*w} × ${scale*d} × ${scale*h}`)} ${unit}`;
  const convert=v>=8?'בכל סנטימטר יש עשרה מילימטרים. נחלק כל אורך בעשר. ':'';
  return card(`עוטפות ${name} מכל הצדדים. ${shape}. כמה סמ״ר נייר צריך בלי חפיפות?`,area,total,
    cube?`6 × ${w} × ${w}`:`2 × (${w*d} + ${w*h} + ${d*h})`,
    convert+(cube?'פאה היא צד שטוח בגוף. מה השטח של ריבוע אחד וכמה כאלה יש?':'לכל פאה יש תאומה בצד הנגדי. חפשי שלושה זוגות.'),
    convert+(cube?`השטח של כל פאה הוא ${w*w} סמ״ר. נכפיל בשש כדי לכסות גם את הפאות הנסתרות.`:
      `שטחי הפאות השונות הם ${w*d}, ${w*h} ו־${d*h} סמ״ר. נחבר ונכפיל בשתיים כדי לעטוף את כל התיבה.`),
    total/2,'זה השטח של שלוש פאות. לכל אחת יש פאה נגדית שצריך לעטוף גם אותה.',
    s=>foldedBox(w,d,h,[0,.48,1][s],95,172)+label(242,35,v>=8&&!s?'? '+cm:cube?`${w} × ${w}`:`${w} × ${d} × ${h}`,blue)+
      label(242,65,mark(s,total),yellow,21)+label(242,88,area,white,14),{w,d,h});
}
export const build = [
  topic('corners','זוויות במשולש','מה יקרה אם נצמיד את שלוש הפינות של משולש זו לזו? הן ייצרו קו ישר. נשתמש בזה כדי למצוא זווית חסרה.',triangle),
  topic('fan','מניפת משולשים','כמה משולשים מסתתרים במצולע? נבחר פינה אחת ונחבר אותה לפינות שאינן צמודות אליה.',triangles),
  topic('route','מסלול סגור','רובוט מסתובב בכל פינה וחוזר לכיוון ההתחלתי. כמה צריך לפנות בכל פעם כדי להשלים סיבוב?',turning),
  topic('lean','שטח מקבילית','איך אפשר להפוך מקבילית למלבן? נעביר משולש קטן מצד לצד ונראה מה קורה לשטח.',(c,v)=>panel(c,v,false)),
  topic('trapeze','שטח טרפז','לטרפז שני בסיסים מקבילים באורכים שונים. נבנה ממנו ומעותק שלו מקבילית ונמצא את השטח.',(c,v)=>panel(c,v,true)),
  topic('shadow','צל ודמיון','איך מודדות גובה של עץ בלי לטפס עליו? נשווה את הצל שלו לצל של מוט שגובהו ידוע.',similar),
  topic('diagonal','משפט פיתגורס','מה אורך קיצור הדרך באלכסון? נצייר משולש ישר זווית ונשתמש בקשר בין ריבועי האורכים.',diagonal),
  topic('cube','עטיפת קובייה','רואים רק שלוש פאות, אבל הנייר צריך לכסות את הקובייה כולה. נפתח אותה ונגלה מה הסתתר מאחור.',(c,v)=>boxProblem(c,v,true)),
  topic('net','פריסת תיבה','נפרוס קופסה על השולחן. אילו מלבנים מתאימים זה לזה? נאסוף זוגות ונחשב כמה נייר צריך לעטיפה.',(c,v)=>boxProblem(c,v,false))
];

// Self-contained diagrams for a worked detour. Return to the same unsolved
// problem afterwards, with its previous answer and attempt history intact.
function example(answer,draw,...rows){
  return {answer,steps:rows.map(([body,equation,action],i)=>({body,equation,action,art:draw(i)}))};
}
function sheetExample(n,trap){
  const a=2*n,b=trap?a+2:a,h=3,mid=(a+b)/2,answer=h*mid;
  return example(answer,i=>panelPicture(a,b,h,i),
    [trap?'מצאי את שתי הצלעות המקבילות. אורכיהן שונים.':'הצלע התחתונה היא הבסיס. הקו הוורוד יורד אליה ישר מלמעלה.',trap?`${a}, ${b}`:`${b} × ?`,trap?'למצוא את האמצע':'להעביר את המשולש'],
    [trap?'בדיוק באמצע הגובה נמתח קו בין השוקיים. אורכו הוא הממוצע של הבסיסים.':'נעביר את המשולש משמאל לימין. מתקבל מלבן באותו שטח. הגובה הוא שלוש.',trap?`(${a} + ${b}) ÷ 2 = ${mid}`:`${b} × ${h} = ?`,'לכסות במשבצות'],
    ['נכפיל את רוחב המלבן השווה בשטחו לצורה בגובה. זה מספר המשבצות שצריך לכיסוי.',`${mid} × ${h} = ${answer}`]);
}
function unfoldExample(n,cube) {
  const w=n,d=cube?w:n+1,h=cube?w:n+2,total=2*(w*d+w*h+d*h);
  return example(total,i=>foldedBox(w,d,h,[0,.5,1][i]),
    [cube?`כל פאה היא ריבוע שאורך הצלע שלו ${w}. נתחיל בשטח של פאה אחת.`:`אורך התיבה ${w}, הרוחב ${d} והגובה ${h}. נתחיל במכסה הכחול.`,`${w} × ${d} = ${w*d}`,'לפתוח את המכסה'],
    [cube?'כל הריבועים שווים. ספרי גם את הריבועים שהיו מאחור ולמטה.':'פאה ירוקה נוצרת מהאורך והגובה. הכתומה נוצרת מהרוחב והגובה. לכל אחת יש תאומה.',cube?`6 × ${w*d} = ?`:`${w} × ${h} = ${w*h},  ${d} × ${h} = ${d*h}`,'לפרוס את כל הפאות'],
    [cube?'שישה ריבועים מכסים את כל הקובייה, בדיוק כמו בפריסה.':'שתי פאות מכל צבע. נחבר את השטחים של שלושת הצבעים ונכפיל בשתיים.',cube?`6 × ${w*d} = ${total}`:`2 × (${w*d} + ${w*h} + ${d*h}) = ${total}`]);
}
export const buildDemos={
  's-corners':n=>{
    const a=20*n,b=50,z=180-a-b;
    return example(z,i=>trianglePicture(a,b,i),
      ['נזהה את הזוויות המסומנות בצהוב ובירוק. מה הסכום שלהן?',`${a}° + ${b}° = ?`,'להצמיד את הפינות'],
      ['שלושת הצבעים ביחד משלימים קו ישר. שתי הזוויות שמדדנו תופסות חלק ממנו.',`${a}° + ${b}° = ${a+b}°`,'להשלים לזווית שטוחה'],
      ['נחסיר את מה שכבר מדדנו מחצי סיבוב. זו הזווית הוורודה.',`180° − ${a+b}° = ${z}°`]);
  },
  's-fan':n=>example(n,i=>polygonPicture(n+2,i,false),
    [`יש לנו ${n+2} פינות. נתחיל בפינה הימנית ונחבר אותה לכל פינה שאינה שכנה שלה.`,`${n+2} − 3 = ?`,'לצייר אלכסונים'],
    ['לא מושכות קו לפינה שבחרנו או לשתי השכנות שלה. אלו שלוש פינות שדילגנו עליהן.',`${n+2} − 3 = ${n-1}`,'לספור את החלקים'],
    ['התחלנו עם חלק אחד וכל אלכסון הוסיף חלק. כל חלק הוא משולש.',`${n-1} + 1 = ${n}`]),
  's-route':n=>{
    const p=2*n;
    return example(360/p,i=>polygonPicture(p,i,true),
      ['הקו המקווקו מראה לאן נמשיך בלי לפנות. הקו הצהוב מראה את הכיוון החדש. נמדוד את הפנייה ביניהם.','?°','להקיף את המסלול'],
      [`בדרך חזרה לכיוון הראשון עשינו ${p} פניות זהות. גם במרכז רואים חלוקה של סיבוב שלם לחלקים שווים.`,`${p} × ? = 360°`,'לחלק את הסיבוב'],
      ['נחלק את הסיבוב במספר הפינות. זו הפנייה בכל פינה.',`360° ÷ ${p} = ${360/p}°`]);
  },
  's-lean':n=>sheetExample(n,false),
  's-trapeze':n=>sheetExample(n,true),
  's-shadow':n=>example(3*n,i=>similarPicture(2,3,n,i),
    ['הקו האופקי הוא הצל. נבדוק כמה פעמים הצל הקצר נכנס בצל הארוך.',`${2*n} ÷ 2 = ?`,'להשוות את הצללים'],
    ['המשולשים דומים. שניהם על קרקע ישרה והשמש מאירה באותה זווית. נכפיל את הגובה באותו יחס.',`${2*n} ÷ 2 = ${n}`,'למדוד גובה'],
    [`גם הגובה מוכפל פי ${n}. הקו הזקוף הוא הגובה שחיפשנו.`,`3 × ${n} = ${3*n}`]),
  's-diagonal':n=>{
    const a=3*n,b=4*n,h=5*n;
    return example(h,i=>diagonalPicture(a,b,h,i),
      ['שתי הצלעות הכחולות נפגשות בזווית ישרה. נחשב את שטחי הריבועים שאפשר לבנות על שתיהן.',`${a}² + ${b}² = ?`,'לחבר שטחים'],
      ['לפי משפט פיתגורס, זה גם שטח הריבוע שעל הצלע הצהובה, שנקראת היתר.',`${a*a} + ${b*b} = ${h*h}`,'לחזור משטח לאורך'],
      ['איזה מספר חיובי כפול עצמו נותן את השטח? זה השורש הריבועי, וזה גם אורך היתר.',`√${h*h} = ${h}`]);
  },
  's-cube':n=>unfoldExample(n,true),
  's-net':n=>unfoldExample(n,false)
};
