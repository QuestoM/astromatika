// Local cutaway diagrams. All positions derive from the playhead, including
// the featured particle, so pausing and going backwards give the same image.
const mint='#66f2db', air='#9aebff', gold='#ffdc76', rose='#ff9a88', violet='#dfbdff', white='#fff8df';
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const fix=x=>Math.round(x*10)/10;
const ramp=(x,a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
function ease(x,a=0,b=1) {
  const k=ramp(x,a,b);
  return k*k*(3-2*k);
}
const mix=(x,y,t)=>fix(x+(y-x)*t);
const path=(d,fill='none',stroke='none',w=0,attrs='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${attrs}/>`;
const line=(d,color,w=2,attrs='')=>path(d,'none',color,w,attrs);
const circle=(x,y,r,fill,stroke='none',w=0)=>`<circle cx="${fix(x)}" cy="${fix(y)}" r="${fix(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const oval=(x,y,rx,ry,fill,stroke='none',w=0)=>`<ellipse cx="${fix(x)}" cy="${fix(y)}" rx="${fix(rx)}" ry="${fix(ry)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const group=(transform,drawing,opacity=1)=>`<g transform="${transform}" opacity="${fix(opacity)}">${drawing}</g>`;
const at=(x,y,drawing,rotation=0,scale=1,opacity=1)=>group(`translate(${fix(x)} ${fix(y)}) rotate(${fix(rotation)}) scale(${scale})`,drawing,opacity);
const arrow=(x,y,angle,color=gold,size=1)=>at(x,y,line('M-21 0H10M1 -9L10 0 1 9',color,5),angle,size);
const bead=(x,y,c=gold,r=6)=>circle(x,y,r+4,c+'39')+circle(x,y,r,c)+circle(x-r*.3,y-r*.3,r*.27,white);
const dash=(d,c,w=2)=>line(d,c,w,'stroke-dasharray="4 7"');
const focus=(x,y,r,on)=>on ? circle(x,y,r,'none',gold+'88',2)+at(x,y,line(`M-10 -${r}h20M-10 ${r}h20`,gold,4),-22) : '';
const skin='url(#bm-skin)', bone='url(#bm-bone)', muscle='url(#bm-muscle)', volume='url(#bm-volume)', dark='#10364c';
const def=(name,stops)=>`<linearGradient id="bm-${name}" x2="0.35" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const paint = def('bone',['#fffbed','#f1d5ae','#b18262'])+def('skin',['#ffcaa1','#e28f71','#af594d'])+
  def('muscle',['#ffb398','#fa726a','#c73850','#772046'])+def('volume',['#90f6df','#27a5ae','#19628a'])+
  def('lens',['#145267','#0c3048','#10283f'])+def('stomach',['#fec39b','#ff886d','#d24957'])+
  def('blood',['#f88975','#cf3e4a','#841842']);
const lens=(x,y,r)=>circle(x,y,r+5,'#061a2bbc')+circle(x,y,r,'url(#bm-lens)','#85c9d9',2)+
  line(`M${fix(x-.454*r)} ${fix(y-.891*r)} A${r} ${r} 0 0 1 ${fix(x+.891*r)} ${fix(y-.454*r)}`,white,3);
const link=(x,y,cx,cy,r)=>dash(`M${x} ${y}L${cx} ${cy}`,'#b5e2e8',2)+circle(x,y,6,dark,white,2)+lens(cx,cy,r);
const cell=(x,y,deg=0,s=1)=>at(x,y,oval(0,0,16,11,'url(#bm-blood)','#ffaba0',1.6)+
  oval(0,0,9,5,'#962339','#ff886d',1.4)+line('M-12 -4Q-6 -10 4 -8','#ffe1bd',2),deg,s);
const pipe=(d,c,w=12)=>line(d,'#092034',w+5)+line(d,c,w)+line(d,'#ffffff40',w*.45);
// Three descriptions follow the picture through its beginning, middle and end.
function frame(key,f) {
  return (t=0,step=0)=>{
    const [title,words,scene]=f(Math.max(0,Math.min(1,t)),step);
    const desc=Array.isArray(words)?words[t<.3?0:t<.7?1:2]:words;
    return `<svg class="ba-motion" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 290" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${title}. ${desc}" stroke-linecap="round" stroke-linejoin="round">
      <title>${title}</title><desc>${desc}</desc>
      <defs>${paint}</defs>${scene}</svg>`.replaceAll('bm-',`bm-${key}-${step}-${Math.round(t*1e6)}-`);
  };
}

// Thoracic cutaway. The diaphragm is drawn separately so it visibly flattens
// as the lower edge of each lung descends. The vocal folds are viewed from above.
function chest(t,step,hic=false) {
  const effort=hic ? ease(t,.27,.53) : ease(t);
  const dome=mix(146,228,effort), base=mix(177,222,effort);
  const gap=hic? 30*(1-ease(t,.48,.63)):30;
  const lung=side=>{
    const boundary=`M-16 74C-12 51 -34 35 -55 53C-88 78 -117 149 -111 218Q-107 237 -91 226Q-65 ${base} -19 ${base} Q-9 ${base} -10 ${base-21}Z`;
    const tree='M0 89Q-12 108 -43 119L-77 143M-35 116L-52 94 -51 76M-51 95L-70 97M-54 128L-46 147 -60 164M-47 145L-30 157M-66 135L-79 125M-70 140L-84 169';
    return group(`translate(143 0) scale(${side*(.93+.07*effort)} 1)`,
      path(boundary,'url(#bm-muscle)','#ffb99e',2)+
      line('M-99 171Q-93 100 -53 62','#ffdac7a0',5)+
      line(`M-108 190Q-83 158 -64 156L-14 ${base-36}`,'#91344d',2.5)+
      group(`translate(0 89) scale(1 ${1+.42*effort}) translate(0 -89)`,line(tree,'#803854',10)+line(tree,'#ffddc1',6)+line(tree,'#ffe9d5',2))+
      pipe('M0 88Q-11 110 -44 119','#93d7df',13)+
      seq(4,i=>{
        const k=(i/4+effort)%1;
        return bead(-k*40,92+28*k,air,3.6);
      }));
  };
  let scene=path('M95 11L97 22Q91 33 42 43Q13 54 13 81L20 263Q148 286 269 263L273 81Q273 54 244 43Q195 33 189 22L190 11','#123e54','#38718a',2)+
    seq(6,i=>line(`M26 ${80+i*26} Q144 ${22+i*26} 260 ${80+i*26}`,'#86bace3d',9))+
    lung(1)+lung(-1)+
    pipe('M143 28V93','#5b9cb7',26)+seq(7,i=>line(`M131 ${36+8*i}q12 5 24 0`,'#dbe9df',3))+
    path(`M31 245 Q141 ${dome-45} 255 245 L254 262 Q141 ${dome-32} 32 262 Z`,volume,'#80efda',2)+
    arrow(143,base+22,90,gold,.82);
  if (!hic || gap>2) scene+=seq(3,i=>bead(143,20+((effort+i/3)%1)*68,air,4));
  if(hic) {
    scene+=link(156,34,401,133,91)+oval(401,132,68,78,muscle,'#ffb79b',3)+oval(401,136,54,66,'#511735')+
      [-1,1].map(side=>group(`translate(401 133) scale(${side} 1)`,
        path(`M0 -58 Q36 -57 48 17Q45 63 ${gap} 51L0 -58Z`,bone,'#fff6da',2))).join('')+
      arrow(330,135,0)+arrow(472,135,180)+
      (gap<2 ? line('M381 24L389 40M409 17L406 38M435 27L425 43',gold,5)+circle(401,133,93+18*ease(t,.63,1),'none',gold+'80',2) : bead(401,154,air,6));
    return ['איך נוצר שיהוק',gap<2?'מיתרי הקול נסגרו בפתאומיות.':(effort>.5?'הסרעפת התכווצה ואוויר נכנס.':'הסרעפת שמתחת לריאות רפויה.')+' מרווח האוויר בין מיתרי הקול פתוח.',scene];
  }
  scene+=link(209,150,404,145,91)+
    pipe('M330 94Q356 109 381 143','#8ec3be',17)+
    at(402,150,seq(8,i=>at(0,0,circle(36,0,23,'url(#bm-volume)',mint,2),45*i))+
      circle(0,0,26,'#1e8397')+seq(10,i=>circle(27*Math.cos(.62*i),27*Math.sin(.62*i),4,air)),0,.76+.45*effort)+
    arrow(365,125,46,air,.9)+focus(143,base+20,24,step===1);
  return ['השאיפה בריאות',[
    'לפני השאיפה הסרעפת בטורקיז מקומרת מתחת לריאות.',
    'הסרעפת מתכווצת ויורדת. הריאות מתרחבות ואוויר נכנס.',
    'הסרעפת ירדה והשתטחה. האוויר הגיע דרך הסמפונות אל שקיקי האוויר המוגדלים.'],scene];
}


// In front view the anatomical left side of the heart is on the viewer's right.
// Keep the return blood red. Colours on the dots identify gases, not blood type.
function heart(x,y,scale,beat) {
  const aorta='M19 -18 C42 -38 6 -71 -14 -51 Q-27 -42 -24 -25';
  const ribs=seq(3,i=>pipe(`M${-12+12*i} -52l${-5+4*i} -17`,'#d34751',7));
  return at(x,y,ribs+
    pipe('M-42 -61V-17M-52 46L-44 11','#943350',16)+pipe(aorta,'#f06561',17)+
    pipe('M2 -7Q-8 -39 -31 -40L-58 -35M3 -35L48 -48','#a63a53',13)+
    path('M-2 -17C19 -43 62 -31 58 8C55 34 44 71 26 75C8 79 -45 44 -56 10C-72 -30 -34 -46 -2 -17Z',muscle,'#ffab94',2)+
    path('M-26 -5Q-11 -9 4 17Q11 31 19 55 Q-13 41 -29 16Q-36 2 -26 -5Z','#7a2241','#ffd0a8',2)+
    path('M24 54Q23 19 7 1Q40 -20 43 8Q43 27 24 54Z','#8e2940','#ffd0a8',2)+
    path('M-50 -20Q-34 -45 -11 -19Q-12 -10 -34 0Q-53 0 -50 -20M4 -11Q-8 -23 17 -31Q47 -34 45 -16Q24 -20 4 -11','#af3e57','#ffb29c',2)+
    line('M-32 -4L-19 4M-32 -4L-39 7M25 -10L12 6M25 -10L34 0',white,3)+
    line('M-47 10Q-16 55 19 66M52 -8Q58 14 44 36','#ffb697aa',3),
    -10,scale*(1-.12*beat));
}
function pulse(t,step){
  // Each pulse covers a constant time window. The samples are illustrative.
  const beats=2+2*t;
  const phase=(2*t+t*t)%1;
  const squeeze=Math.sin(phase*Math.PI)**6;
  const wave=x=>{
    const p=x-Math.floor(x);
    return Math.exp(-((p-.31)**2)*120)+.22*Math.exp(-((p-.57)**2)*145);
  };
  const graph='M227 222'+seq(132,i=>` L${229+2*i} ${fix(222-66*wave(i*beats/131))}`);
  const vessel=seq(70,i=>` L${183+i*4.45} ${fix(83-16-10*wave(i*beats/69-t*3))}`)+
    seq(70,i=>` L${183+(69-i)*4.45} ${fix(83+16+10*wave((69-i)*beats/69-t*3))}`);
  const scene=path('M107 97Q125 22 185 59L188 111Q153 82 144 131',muscle,rose,2)+
    path('M180 70'+vessel+'Z','url(#bm-blood)',rose,3)+
    seq(7,i=>cell(201+((i/7+(2*t+t*t)/7)%1)*270,83+5*Math.sin(i),i%2?32:-23,.75))+
    arrow(355,35,0,air,1.35)+heart(105,148,1.48,squeeze)+
    path('M208 130H497V254H208Z','#09243c','#336386',2)+
    seq(5,i=>line(`M${228+i*65} 147V234`,'#2e5973',1.6))+
    line('M228 228H489','#59859c',2)+line(graph,mint,5)+
    seq(4,i=>i+.31<=beats?bead(229+262*(i+.31)/beats,156,gold,4.1):'')+
    line('M228 239v5h261v-5',gold,3)+focus(103,149,95,step===0);
  return ['דופק במנוחה ובמאמץ','בקו הירוק מופיעים גלי לחץ בעורק במשך אותו פרק זמן. '+(t<.05?'שני גלים במנוחה.':t>.95?'ארבעה גלים אחרי ריצה.':'מספר הגלים עולה עם המאמץ.'),scene];
}
function blood(t,step) {
  const muscleFibres=at(398,140,seq(6,i=>at(0,(i-2.5)*15,
    line('M-57 0H55','#9b3144',17)+line('M-57 0H55',rose,14)+
    line('M-56 -1H55','#e16b69',10,'stroke-dasharray="6 5"'),-9)));
  // A marker follows the systemic circuit, with capillary exchange in the muscle.
  const segments = [[129,133],[142,82],[172,47],[377,47],[418,66],[428,100],[428,181],[410,220],[371,237],[138,237],[82,214],[62,168],[65,129]];
  const d = 'M'+segments.map(p=>p.join(' ')).join(' L');
  const lengths = segments.map(([x,y],i)=>i ? Math.hypot(x-segments[i-1][0],y-segments[i-1][1]):0);
  const total = lengths.reduce((a,b)=>a+b);
  function along(t) {
    let distance=t*total;
    for(let i=1;i<segments.length;i++) {
      if(distance<=lengths[i]+.0001) return segments[i].map((n,j)=>mix(segments[i-1][j],n,distance/lengths[i]));
      distance-=lengths[i];
    }
    return segments.at(-1);
  }
  // Map the middle stop to the middle of the muscle's capillaries.
  const midway=(lengths.slice(0,6).reduce((a,b)=>a+b)+lengths[6]/2)/total;
  const position=t<=.5 ? 2*t*midway : midway+(2*t-1)*(1-midway);
  const exchange=ease(t,.455,.548);
  const [x,y]=along(position);
  const map=pipe(d,'#e96361',20)+line('M428 181L410 220 371 237H138L82 214 62 168 65 129','#9f334e',20)+
    heart(94,134,1.16,0)+muscleFibres+
    seq(4,i=>line(`M428 99Q${339+i*46} 145 428 180`,'#752441',6))+
    seq(9,i=>{
      const [a,b]=along((i/9+.06+t)%1);
      return cell(a,b,20,.64);
    })+
    arrow(264,21,0,air)+arrow(265,263,180,violet)+
    bead(411-59*exchange,124,air,5)+bead(352+54*exchange,152,violet,5)+
    arrow(367,110,180,air,.7)+arrow(374,165,0,violet,.7)+
    circle(x,y,28,'#102d42aa',gold,3)+cell(x,y,-28,1.18)+
    group('translate(0 0)',bead(x+13,y-8,air,6),1-exchange)+group('translate(0 0)',bead(x+18,y-12,violet,6),exchange);
  return ['המסע מהלב לשריר ובחזרה',t<.43?'כדורית הדם יוצאת מהלב עם חמצן.':t<.56?'בנימי הדם עובר חמצן אל השריר. פחמן דו־חמצני עובר מהשריר לדם.':'הדם חוזר אל הצד הימני של הלב.',map];
}


// Digestive tract. The food particle crosses the stomach before the villus
// close-up shows the much smaller dissolved products crossing the gut wall.
function brain(x,y,s) {
  const edge='M-62 17C-87 -10 -71 -34 -49 -35Q-43 -61 -18 -55Q9 -74 24 -49Q52 -49 60 -26Q82 -17 71 7Q79 33 45 37Q31 57 6 46Q-20 56 -29 35Q-54 45 -62 17Z';
  return at(x,y,
    path('M12 9Q1 37 -1 70L20 76L33 17',bone)+oval(43,28,36,25,'#a75877','#f29c96',3)+
    path(edge,'url(#bm-stomach)','#ffcba0',3)+
    line('M-63 14Q-44 9 -48 -14Q-46 -33 -23 -27Q-29 -44 -16 -48M-29 34Q-33 14 -21 12Q-7 5 -14 -12M6 44Q-7 20 17 11Q19 -8 -2 -16Q-10 -27 4 -40M47 35Q56 19 39 9Q20 7 33 -15M62 -22Q50 -26 43 -12M65 8Q51 4 54 -5M18 -41L16 -27M-23 -28L-34 -11','#bb4659',5)+
    line('M-41 -37Q-43 -48 -20 -49M-60 -13Q-66 -24 -54 -26M6 -53Q16 -53 19 -43M-11 32Q-19 30 -15 22','#ffd7b1',5),0,s);
}
function stomach(x,y,fill) {
  // The oesophagus enters on one side. Bundled folds surround the lumen.
  const outline='M-35 -63Q-35 -21 -48 -7Q-59 7 -48 33C-29 77 45 74 69 12C92 -58 28 -77 0 -41L-8 -37L-9 -63';
  const folds='M-22 -46Q-20 -9 -30 2Q-44 18 -27 39M-8 41Q30 50 54 5Q70 -22 44 -33M-20 23Q36 14 26 -18';
  const sx=.85+.23*fill, sy=.76+.32*fill;
  return group(`translate(${x} ${y}) scale(${sx} ${sy})`,
    path(outline,'url(#bm-stomach)','#ffc398',3)+
    path('M-24 -48Q-19 -18 -34 5Q-46 35 -7 48C29 56 53 26 58 -10Q54 -49 26 -36Q-13 -7 -20 -49Z','#a53851')+
    line(folds,'#ff9372',5)+line('M1 -28Q30 -64 53 -38M58 -30Q64 -19 63 -12','#ffdda9',5)+
    seq(Math.ceil(fill*18),i=>bead(-23+13*(i%6)+7*Math.sin(i),23-14*Math.floor(i/6)+4*Math.sin(3*i),gold,5)));
}
const crumbs=(x,y,size=1)=>at(x,y,seq(5,i=>circle((i%3-1)*8,(i%2?4:-4)+2*Math.sin(i),6,'#ffd884','#ac713f',1)),0,size);
function digestion(t,step) {
  const chew=ease(t,.02,.18), swallow=ease(t,.18,.37), churn=ease(t,.37,.64), absorb=ease(t,.72,1);
  const jaw=8*Math.sin(chew*Math.PI*3)**2;
  const gut='M142 157Q70 165 94 198Q100 207 132 203H233C265 201 258 226 236 226H80C49 226 52 252 82 252H234';
  const face=path('M137 86Q107 84 90 85Q61 85 57 68L66 57L51 51L57 42L45 37L62 15Q150 -17 169 57L145 75Q147 91 157 105L116 105Q117 90 103 83',skin,'#facba3',2);
  const throat=pipe('M80 47H107Q136 47 136 72V124','#d26a65',22)+
    line('M80 47H107Q136 47 136 72V124','#792943',10)+
    path('M54 41Q79 20 110 40L115 51Q70 47 65 55Z','#7f2e48')+
    path('M52 38L89 34L87 44L60 46Z',bone)+
    group(`translate(0 ${jaw})`,path('M64 53Q82 48 110 53Q86 67 66 61Z',bone)+line('M75 55L97 51','#ff8781',4));
  const head=face+throat+
    line('M74 19Q80 14 88 20','#85504f',2)+circle(79,23,3,dark)+
    line('M130 77V88M142 77V88','#ffe1a8',3)+
    pipe(gut,'#f88976',15)+line(gut,'#8c3646',4)+
    stomach(159,133,.45*churn*(1-absorb))+
    pipe('M129 149Q122 159 110 162','#ea7366',16)+
    line('M137 150L117 159','#a44244',4);
  const food=t<.37?crumbs(70+32*chew+34*ease(t,.18,.23),47+75*swallow,1-.45*chew):
    t<.64?crumbs(136+55*Math.sin(churn*Math.PI),122+29*churn,.64):
    crumbs(130-45*Math.sin(ease(t,.64,.74)*Math.PI/2)+141*ease(t,.74,1),151+52*ease(t,.64,.76),.46);
  const zoom = link(225,202,393,144,102)+
    path('M309 153L312 111C316 83 334 83 338 110L343 145Q347 162 354 145L361 86C367 57 384 62 388 88L394 143Q399 160 405 141L413 103C422 70 443 92 443 113L449 145Q454 159 459 140L465 111Q483 130 471 172Q437 241 358 224Q325 211 309 153',muscle,rose,3)+
    line('M332 164Q375 214 458 177','#922b43',23)+
    line('M332 164Q375 214 458 177','#eb6e61',17)+
    line('M369 185L373 94Q375 80 379 94L383 189M413 187L424 113Q429 98 432 114L434 185','#9e2e49',5)+
    seq(4,i=>cell(351+30*i,179+10*Math.sin(i),i*20,.52))+
    seq(4,i=>sugar(349+i*29,mix(83+12*Math.sin(i),179+9*Math.sin(i),ease(absorb,0,.6+i*.13)),5))+
    arrow(402,153,90,gold,.84);
  return ['מהפה אל המעי הדק',[
    'המזון נלעס בפה ונבלע אל הוושט.',
    'המזון הגיע לקיבה ומתערבב בה.',
    'המזון במעי הדק. בהגדלה רואים חלק מחומרי המזון עוברים דרך דופן המעי אל הדם.'],
    head+group('translate(0 0)',food,1-ease(absorb,.71,1))+zoom+(step===0?focus(78,48+jaw/2,26,true):focus(169,137,56,step===1))];
}
function hunger(t,step) {
  const fullness=ease(t,0,.75);
  const x=mix(132,140,fullness);
  const scene=pipe('M114 24V113','#be494d',30)+line('M114 23V91','#8d3651',14)+
    pipe('M107 190Q50 178 41 214Q39 241 67 249','#d45b59',18)+
    at(x,155,stomach(0,0,fullness),0,1.55)+
    (t<.72?crumbs(114,33+96*((t*4)%1),.65):'')+
    line('M213 173C266 181 245 82 334 92', '#a78049',10)+line('M213 173C266 181 245 82 334 92',gold,4)+
    seq(5,i=>{
      const a=(t*1.8+i/5)%1;
      return bead(213+159*a*(1-a)**2+96*a*a*(1-a)+121*a**3,173+24*a*(1-a)**2-273*a*a*(1-a)-81*a**3,gold,4+fullness*3);
    })+brain(407,104,1.22)+arrow(286,82,-20,gold,.82)+
    arrow(x-89,148,180,mint,.62+fullness*.5)+arrow(x+115,132,0,mint,.62+fullness*.5)+
    focus(405,104,87,step===2);
  return ['הקיבה שולחת אותות למוח',[
    'הקיבה כמעט ריקה. בינה לבין המוח עוברים אותות.',
    'אוכל נכנס לקיבה והדופן שלה נמתחת.',
    'הקיבה התמלאה. אותות מהדופן המתוחה עוברים אל המוח. תחושת השובע תלויה גם במידע נוסף.'],scene];
}


// The forearm is one rigid segment rotating about the elbow. Muscle bellies
// change both their length and cross-section. Tendons stay on the bone.
function bundle(x,y,x2,y2,width) {
  const length=Math.hypot(x2-x,y2-y);
  const shape=`M0 0C${length*.24} -${width} ${length*.75} -${width} ${length} 0 C${length*.76} ${width} ${length*.25} ${width} 0 0Z`;
  return at(x,y,path(shape,muscle,'#ffa896',2)+seq(7,i=>line(`M8 0Q${length*.51} ${(i-3)*width*.39} ${length-10} 0`,
    i%2?'#8b1a383d':'#ffdbab77',2)),Math.atan2(y2-y,x2-x)*180/Math.PI);
}
function elbow(t,step) {
  const k=ease(t), angle=-92*k;
  const point=(len,off)=>[253+len*Math.cos(angle*Math.PI/180)-off*Math.sin(angle*Math.PI/180),194+len*Math.sin(angle*Math.PI/180)+off*Math.cos(angle*Math.PI/180)];
  const [x,y]=point(42,-7);
  const upper=path('M22 132Q38 92 117 123C186 138 198 128 254 162L263 233Q209 265 82 241Q0 256 22 132','#b7645930','#f2b79e9c',2)+
    path('M67 161Q50 146 34 163Q13 187 31 207Q49 225 67 202L215 201Q241 228 268 203L257 174Q233 163 212 180L81 178Z',bone,white,2)+
    line('M81 184L200 185','#fff4cb',4);
  const palm=path('M148 -14Q160 -21 169 -18C185 -31 206 -11 196 8Q190 24 164 18L151 10Z',skin,'#ffcc98',2)+
    line('M174 -13L182 7 M180 -15L189 5 M167 -7L172 9','#ac5747',2);
  const cup=at(177,0,
    path('M31 -20Q59 -25 51 -5Q47 9 31 6Z','none',mint,7)+
    path('M-8 -33L38 -33L34 12Q33 19 15 20Q-3 20 -4 12Z',volume,mint,2)+
    oval(15,-33,23,6,'#0a5162',mint,3)+oval(15,-31,18,3,air)+
    line('M21 -19L19 7','#d4fff062',5),-angle);
  const forearm=at(253,194,
    path('M-12 -29Q14 -42 91 -22L153 -16L157 15Q105 19 77 24Q26 40 -9 33Q-27 21 -12 -29Z','#fc836849','#ffc19c9c',2)+
    path('M-12 -10Q-4 -26 17 -12L119 -8Q137 -10 149 -14L149 -2L22 -1Q-2 5 -12 -10Z',bone,white,1.6)+
    path('M-11 15L-5 -1Q14 13 24 9L139 6L148 15L28 18Q-18 30 -11 15Z',bone,white,1.6)+cup+palm,angle);
  const bicepsEnd=[x-50-4*k,y-21-20*k];
  const muscles=line(`M58 183 Q63 157 86 152 M${bicepsEnd[0]} ${bicepsEnd[1]}L${x} ${y}`,'#ebd1b5',8)+
    bundle(77,151,bicepsEnd[0],bicepsEnd[1],31+12*k)+
    line(`M61 196 Q62 220 80 222M210 221Q235 ${226+6*k} ${point(0,21).join(' ')}`,'#ebd1b5',7)+
    bundle(76,221,210+21*k,221,29-9*k);
  const [dotX,dotY]=point(124,-13);
  const [arcX,arcY]=point(126,0);
  const arc=t>.13?line(`M379 194A126 126 0 0 0 ${arcX} ${arcY}`,mint,2.5)+
    arrow(arcX,arcY,-90+angle,mint,.82):'';
  const scene=dash('M379 194A126 126 0 0 0 249 68','#78ced7',2)+arc+upper+forearm+
    circle(253,194,14,bone,white,2)+circle(253,194,5,'#c89372')+muscles+
    arrow(106,99-34*k,0,mint)+arrow(190-31*k,99-34*k,180,mint)+
    arrow(103,260,180,air,.75)+arrow(197,260,0,air,.75)+
    focus(dotX,dotY,7,step===0)+focus(253,194,24,step===2);
  return ['כיפוף המרפק',[
    'היד ישרה והכוס למטה. השריר שבקדמת הזרוע ארוך.',
    'השריר שבקדמת הזרוע מתקצר ומושך את האמה. השריר האחורי מתארך.',
    'היד כפופה והכוס התרוממה. השריר הקדמי קצר ועבה יותר, והאחורי ארוך יותר.'],group('translate(42 35) scale(.89)',scene)];
}
const sugar=(x,y,r=7)=>at(x,y,path('M-9 0L-4.5 -8H4.5L9 0 4.5 8H-4.5Z',gold,'#fff2af',1.5),0,r/9);
const energy=(x,y,scale=1)=>at(x,y,path('M2 -18L-12 3H-3L-6 18L12 -5H4L9 -18Z',gold,white,1.3),0,scale);
function effort(t,step){
  const k=ease(t);
  const length=207-k*46;
  const start=(244-length)/2;
  const vessel='M22 53H236';
  const muscleStrips=seq(5,i=>at(start,103+23*i,
    line(`M0 0H${length}`,'#9c3047',28)+line(`M0 0H${length}`,'#f57f6a',23)+
    line(`M0 1H${length}`,'#b33750',19,`stroke-dasharray="${length/39} ${length/29}"`)+line(`M0 -7H${length}`,'#ffb8a4',2)));
  const traffic=seq(5,i=>cell(27+((i/5+t*(1+t))%1)*199,54+4*Math.sin(i),i*32,.79))+
    seq(6,i=>{
      const p=(i/6+(t+t*t)*1.33)%1;
      const x=50+i*28, y=50+p*123;
      return i%2?sugar(x,y):bead(x,y,air,5);
    });
  const mitochondrion=at(394,133,path('M-71 -17Q-58 -54 -21 -42Q12 -26 33 -40C74 -49 90 -8 62 20Q32 53 -13 43C-53 39 -80 16 -71 -17Z',volume,mint,3)+
    line('M-60 -11Q-46 -20 -47 5T-32 -3Q-29 -24 -24 -6L-19 16Q-15 35 -8 14L-4 0Q1 -17 7 8Q12 24 19 4T32 -8Q40 7 47 -13Q49 -25 57 -17','#d3fff1',6),-22);
  const scene=pipe(vessel,'#d94f4c',25+13*k)+muscleStrips+traffic+
    arrow(103,244,0,mint)+arrow(161,244,180,mint)+link(198,168,390,146,105)+
    mitochondrion+sugar(336,89,10)+bead(375,75,air,8)+arrow(351,114,56,white,.67)+
    seq(4,i=>energy(347+i*29,195-12*Math.sin(Math.PI*i/3),.5+.65*ease(t,(i-1)/4,i/4)))+
    focus(390,146,97,step===2);
  return ['איך שריר מקבל אנרגיה',[
    'במנוחה הדם מביא לשריר חמצן וגלוקוז. בהגדלה נראה חלק מתא השריר שמסייע להפיק אנרגיה זמינה.',
    'המאמץ גובר. כלי הדם מתרחב ומגיע יותר דם עם חמצן וגלוקוז.',
    'השריר התקצר. בתא מופקת עוד אנרגיה זמינה, שמסומנת בברקים.'],scene];
}


// A sagittal cut through the knee. The quadriceps tendon, kneecap and patellar
// tendon follow the front of the joint while the lower leg flexes backwards.
function joint(t,step) {
  const k=ease(t), angle=72*k, theta=angle*Math.PI/180;
  const femur=path('M138 12L141 64Q141 76 124 99C100 131 130 163 156 158Q183 158 193 135Q204 114 186 92Q174 79 176 49L178 12',bone,white,2.5)+
    line('M149 18Q155 72 141 94','#fff5d6',6)+
    path('M117 116Q115 153 149 158Q179 166 195 126Q203 150 170 166C137 179 104 151 117 116',volume,mint,2);
  const tibia=at(154,124,
    path('M-41 53Q-6 45 38 51Q35 71 24 78Q13 94 15 147H-18Q-11 84 -31 75Q-39 70 -41 53Z',bone,white,2)+
    path('M-41 53Q-43 45 -35 43Q-15 48 7 45L35 41Q41 40 38 51Q-8 46 -41 53',volume,mint,2)+
    line('M-24 65Q-6 70 -4 139','#fff5d6',5)+line('M-42 77L-34 144','#c49a84',10)+line('M-42 77L-34 144',white,5),angle);
  const px=154+56*Math.cos(theta/2), py=124+57*Math.sin(theta/2);
  const tendon=pipe(`M213 30Q216 110 ${px} ${py}L${154+29*Math.cos(theta)-73*Math.sin(theta)} ${124+29*Math.sin(theta)+73*Math.cos(theta)}`,'#f7c697',10)+
    bundle(211,7,214,96,24)+
    at(px,py,path('M-13 -14 Q-13 -27 2 -25Q19 -21 12 0L0 24Q-11 17 -13 -14Z',bone,'#fff6df',2)+line('M-12 -14Q-17 0 -5 12',mint,4),angle*.5);
  const lensX=391, lensY=147;
  const texture=seq(8,i=>line(`M${327+i*18} 138l${-7+k*10} -20M${327+i*18} 158l${-7+k*10} 20`,'#006C85',3));
  const magnified=link(154-38*Math.sin(theta/2),124+43*Math.cos(theta/2),lensX,lensY,102)+
    path('M305 112Q345 22 445 71Q468 88 477 112 Q390 137 305 112Z',bone)+
    path('M305 112Q390 138 477 112 L483 133Q394 161 299 134Z',volume,mint,2)+
    path('M303 181Q390 205 479 181Q455 233 389 237Q324 232 303 181Z',bone)+
    path('M299 155Q392 178 483 154L479 181Q389 205 303 181Z',volume,mint,2)+texture+
    seq(7,i=>bead(313+((i/7+t*.68)%1)*150,144+10*Math.sin((i/7+t*.68)%1*Math.PI),air,3))+
    arrow(389,95,0,gold,1.17)+arrow(389,211,180,gold,1.17);
  return ['מה מחליק בברך',[
    'הברך ישרה. את קצות העצמות מכסות שכבות סחוס חלקות בצבע טורקיז.',
    'השוק מתכופפת. שכבות הסחוס מחליקות זו מול זו.',
    'הברך כפופה. נוזל המפרק מסייע לשכבות הסחוס להחליק זו מול זו.'],
    circle(154,124,59,'#29b7b225','#62dfc766',2)+tibia+femur+
    at(154,124,path('M-33 29Q-25 36 -14 41L-36 43Z M36 27Q25 39 12 41L35 42Z',air,mint,1),angle)+
    tendon+magnified+focus(390,153,67,step===2)];
}
function reflex(t,step) {
  const tap=ease(t,0,.23)-ease(t,.23,.44);
  const extend=ease(t,.66,.99), angle=-43*extend;
  const cord=path('M26 20Q44 13 61 21L57 129Q44 139 31 126Z','#ac7258','#eebc92',2)+
    seq(5,i=>at(41,26+22*i,line('M-16 0H19',bone,15)+line('M-9 -4H10',white,3)))+
    line('M40 23V121',gold,5);
  const thigh=path('M77 139Q74 117 105 95Q155 83 265 103Q294 102 304 128L267 159L114 168Q85 168 77 139','#ec936747','#ffba8c96',2)+
    path('M92 117Q113 102 125 121L238 120Q277 98 292 126Q303 158 274 159Q251 161 239 142H121Q95 159 92 117Z',bone,white,2)+
    line('M108 135L251 130','#b49872',4);
  const shin=at(271,134,
    path('M-19 12Q19 9 26 25 Q24 53 14 102L49 119Q58 132 47 138H-6Q-22 134 -19 105Q-37 35 -19 12Z',skin,'#ffd1ac',2)+
    path('M-12 25H19L11 40L6 103H-6L-8 48Q-17 34 -12 25',bone,white,2)+
    line('M-13 22Q1 25 17 22',mint,4)+
    path('M-20 110L13 101L49 117Q60 124 50 138H-9Q-24 136 -20 110Z',volume,mint,2)+
    line('M-16 133H50M12 106L9 115M24 110L21 119',white,4),angle);
  const tendon=pipe(`M222 96Q294 95 304 133L${271+14*Math.cos(angle*Math.PI/180)-44*Math.sin(angle*Math.PI/180)} ${134+14*Math.sin(angle*Math.PI/180)+44*Math.cos(angle*Math.PI/180)}`,'#ffe0a8',7)+
    oval(301,131,10,15,bone,white,2);
  const hammer=at(400-92*tap,90+65*tap,line('M0 0H80','#6298a6',10)+line('M0 0H80',white,4)+path('M-10 -17L12 -8L10 8L-10 15Z',muscle,rose,2),-29,1,1-ease(t,.48,.7));
  const response=ease(t,.23,.45), command=ease(t,.45,.7);
  const signal=line('M223 97Q223 53 162 53H40V76H161L190 99',gold,3)+
    arrow(126,53,180,air,.66)+arrow(112,76,0,air,.66)+
    (t<.48 ? bead(223-183*response,53+44*(1-ease(response,0,.21))**2,mint,6) : '')+
    (t>.44?bead(40+149*command,76+22*ease(command,.78,1),gold,6):'');
  return ['רפלקס הברך',[
    'הרופאה מקישה בעדינות על הגיד שמתחת לפיקה.',
    'אות נע מהשריר אל חוט השדרה, ומשם חוזרת פקודה אל השריר.',
    'השריר בקדמת הירך מתכווץ והברך מתיישרת.'],
    cord+thigh+shin+tendon+bundle(102+14*extend,101,245-12*extend+10*tap,99,23+13*extend-4*tap)+hammer+signal+
    (tap>.66?line('M311 174l3 10M318 165l9 7M315 139l11 -7',gold,4):'')+
    focus(40,64,29,step===1)+arrow(403,216,-41,mint,1.17)];
}


// Skin in section. The deforming layers and the receptor below the point
// of pressure share a displacement. A nerve, not the object, carries the signal.
function skinBed(dip,scratch=false) {
  const edge = scratch
    ? 'M24 94Q69 88 119 93L140 121L163 93Q207 89 263 94'
    : `M24 94Q71 89 100 93Q143 ${93+2*dip} 183 93Q222 89 263 94`;
  return path(edge+' V245Q263 260 248 260H38Q24 260 24 244Z',skin,'#f5c7a3',2)+
    line(edge,'#fff2b9',7)+line(edge,'#ffa881',3)+
    seq(14,i=>oval(39+16*i,240+5*Math.cos(i),11,12,'#e9ac55','#ffe2a5',2))+
    seq(12,i=>circle(40+18*i,148+12*Math.sin(i*4),4,'#90514b45'))+
    line('M29 209Q66 217 106 205T186 207T257 203','#9b3756',9)+
    line('M31 218Q67 226 106 214T183 216T256 212','#e4686a',6);
}
function touch(t,step) {
  const approach=ease(t,0,.12), k=ease(t,.12,.37), dip=24*k;
  const press=at(142,91+dip-14*(1-approach),
    circle(0,-40,40,'#d0973e','#fcd576',3)+circle(0,-40,34,'#ffcb60','#fff3bc',2)+
    circle(0,-40,27,'#edaf4c','#d48c32',2)+
    line('M-17 -49L0 -31L17 -49M0 -31V-22','#fff3bb',5)+
    seq(18,i=>at(0,-40,line('M0 -34V-38','#ffe79d',2),i*20)),0,.85);
  const sensor=at(142,142+dip,
    seq(5,i=>oval(0,0,31-i*5,25-i*4-k*(8-i),i%2?'#337d90':'#185775',air,2))+
    circle(0,0,6,gold));
  const points=[[142,142+dip],[142,189],[276,189],[321,135],[349,135]];
  const p=4*ease(t,.37,1), index=Math.min(3,Math.floor(p)), phase=p-index;
  const [x,y]=points[index].map((v,i)=>mix(v,points[index+1][i],phase));
  const nerve='M'+points.map(v=>v.join(' ')).join('L');
  const impulse=line(nerve,'#7f5838',9)+line(nerve,gold,5)+
    (k>.86?bead(x,y,mint,8):'')+arrow(226,189,0,gold,.8);
  return ['לחץ קל הופך לאות',t<.12?'מטבע מתקרב אל העור. מתחת לפני העור נמצא קולטן מגע.':
    t<.7?'העור שוקע מעט והקולטן מגיב ללחץ. אות עצבי יוצא לדרך.':'האות נע לאורך המסלול הצהוב ומגיע אל המוח.',
    skinBed(dip)+press+sensor+brain(414,134,1.06)+impulse+
    arrow(82,57,90,mint,.93)+focus(142,142+dip,37,step===1)+
    at(403,111,seq(8,i=>at(0,0,line('M0 -21V-31',gold,4),i*45)),0,1,ease(t,.83,1))];
}
function cut(t,step) {
  const plug=ease(t,.07,.56), clot=ease(t,.53,.99);
  const lensScene=lens(393,144,112)+
    path('M298 104Q314 77 337 67L373 138H414L451 69Q476 86 489 114L491 171Q471 239 397 247Q323 245 295 180Z',skin,'#ffc5ac',2)+
    line('M311 175H359L378 121M474 175H425L408 121','#92284c',28)+
    line('M311 175H359L378 121M474 175H425L408 121','#cf524d',21)+
    cell(330,175,19,.72)+cell(454,175,-22,.69);
  const platelets=seq(14,i=>{
    const k=ease(plug,i*.033,.57+i*.033);
    const from=i%2?463:321;
    const x=mix(from,367+(i%5)*13,k), y=mix(175,137-13*Math.floor(i/5),k);
    return at(x,y,path('M-9 -2Q-4 -9 1 -6Q8 -7 8 -1Q12 6 2 9Q-8 9 -9 -2Z','#ffaf43','#ffedb2',2),i*43,.8+k*.14,Math.min(1,k*4));
  });
  const fibrin=seq(8,i=>{
    const d= i%2?`M${355+9*i} 99L${380+6*i} 148`:`M${384+8*i} 99L${350+9*i} 146`;
    const len=ease(clot,i*.044,.68+i*.044);
    return line(d,white,2.5,`stroke-dasharray="${fix(len*86)} 100" opacity="${len}"`);
  });
  const skinScene=skinBed(0,true)+
    line('M51 214V168Q51 151 80 148L117 146L131 119M153 118L170 145Q226 148 237 163V209','#9e3752',10)+
    at(142,119,seq(7,i=>oval(-13+4*i,-3*Math.sin(i),5,4,gold,'#ffedb2',1)),0,1,plug)+
    at(142,113,line('M-17 -6L13 3L-4 8L-12 -9M4 -6L-9 4L18 5',white,2),0,1,clot)+
    circle(142,113,30,'none',white,2)+dash('M171 104L301 71M169 126L292 197',air);
  return ['סגירת שריטה קטנה',[
    'שריטה קטנה פתחה כלי דם זעיר בעור.',
    'טסיות דם קטנות בצבע זהב מצטברות באזור הפגיעה.',
    'סיבים בהירים של פיברין יוצרים רשת שמחזקת את הפקק.'],
    skinScene+lensScene+platelets+fibrin+focus(393,123,49,step===2)];
}
export const motion = {
  breath:frame('breath',chest), hiccup:frame('hiccup',(t,s)=>chest(t,s,true)),
  pulse:frame('pulse',pulse), blood:frame('blood',blood),
  digestion:frame('digestion',digestion), hunger:frame('hunger',hunger),
  elbow:frame('elbow',elbow), effort:frame('effort',effort),
  joint:frame('joint',joint), reflex:frame('reflex',reflex),
  touch:frame('touch',touch), cut:frame('cut',cut)
};
