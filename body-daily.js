// Each cutaway can be scrubbed in either direction. All movement, including
// the little vibration cycles, is derived from the same lesson clock.
import { anatomy } from './body-senses.js';

const { tau, sin, cos, ink, chalk, gold, mint, cyan, peach, coral, clamp, fmt, ease,
  lerp, wave, times, path, line, oval, dot, group, at, fade, points, clip, paint,
  gradient, sparkle, halo, spark, arrow, cubic, scene, droplet } = anatomy;

const plum = '#6f334b';
const muscle = gradient('muscle',['#ffb18b','#ee6367','#a53152']);
const snow = times(6,i=>at(0,0,line('M0 0V-24M-6 -19L0 -13L6 -19',cyan,3),1,i*60));

function chill(t,step) {
  const active=ease(t,.12,.32), heat=ease(t,.31,.96);
  const contraction=active*(.5+.5*cos(tau*8*t));
  const length=132-24*contraction, depth=54+9*contraction;
  const fiber=(n)=>`M-${length} 0C-70 ${fmt(n)} 70 ${fmt(n)} ${length} 0`;
  const shape=fiber(-depth*4/3)+`C70 ${fmt(depth*4/3)} -70 ${fmt(depth*4/3)} -${length} 0Z`;
  const stem=155-94*heat;
  const mercury=`M0 208V${fmt(stem)}`;
  return scene('chill',t,step,'רעד בקור.',[
    'פתית שלג ליד סיבי שריר רפויים.',
    'הסיבים מתקצרים ומתרפים שוב ושוב.',
    'השריר מפיק חום. במדחום רואים עלייה.'
  ],at(58,7,
    line('M0 208V47','#326888',36)+dot(0,212,31,'#326888')+
    line('M0 208V47',ink,29)+dot(0,212,27,ink)+
    times(8,i=>line(`M19 ${52+i*16}h${i%2?7:12}`,chalk,3))+
    [cyan,gold].map((c,i)=>fade(i?heat:1,line(mercury,c,15)+dot(0,212,19,c))).join('')+
    line('M-11 212Q-11 205 -7 204',chalk,3))+
    at(304,148,
      fade(.94*(1-heat), at(-75,-90,snow)+at(71,85,snow,.7)+at(138,-64,snow,.5))+
      fade(heat,halo(0,0,211,.66)+times(3,i=>{
        const dy=5*sin(t*tau*3+i);
        return at((i-1)*80,-77+dy,line('M0 1C-21 -17 21 -25 0 -43',gold,6));
      }))+
      path('M-128 -15C-151 -4 -162 -7 -182 -15L-182 15Q-157 6 -128 15H126Q152 4 183 15V-15Q149 -8 126 -15Z',paint('milk'),'#9dc7d2',3)+
      path(shape,paint('muscle'),plum,3)+
      clip('fibers',path(shape,ink),
        times(7,i=>line(fiber((i-3)*depth*.34),i%2?'#ad414f':'#ffb992',4))+
        fade(.4,times(15,i=>line(`M${-125+i*17} -70l-7 140`,'#ffdcaf',3))))+
      fade(active,times(2,i=>at(0,0,arrow(-length-11,0,0,gold)+
        line(`M${-length-21} -25q-9 -17 2 -27m-15 36q-14 -20 -4 -37`,mint,4),1,180*i)))+
      fade(heat,times(4,i=>sparkle(-96+i*64,85+7*sin(i+tau*t),.83,gold)))
    ),muscle);
}

function goose(t,step) {
  const lift=ease(t,.26,.87), flex=ease(t,.23,.63);
  const angle=(32+47*lift)/360*tau;
  const y=123-26*lift;
  const xRoot=244-117*cos(angle), yRoot=y+117*sin(angle);
  const xAttach=xRoot+21*cos(angle), yAttach=yRoot-21*sin(angle);
  const edge=`M24 126Q103 116 176 124C210 127 209 ${y} 244 ${y}S280 127 312 124Q392 116 496 126`;
  const outline=edge+'V244Q496 269 471 269H49Q24 269 24 244Z';
  const sling=`M${xAttach} ${yAttach}L347 141`;
  const nerve=[[475,209],[408,213],[435,164],[347,141]];
  const note=line('M0 0V-33L28 -42V-8M0 -24L28 -33',mint,5)+
    oval(-7,0,11,8,mint)+oval(21,-8,11,8,mint);
  return scene('goose',t,step,'שערה בעור.',[
    'צלילי מוזיקה. השערה נטויה הצידה. שריר קטן מחבר בין זקיק השערה לעור.',
    'אות עצבי מפעיל את השריר האדום. הוא מתקצר ומושך את הזקיק.',
    'השערה מזדקפת והעור מתרומם סביבה.'
  ],path(outline,paint('tissue'),plum,4)+
    clip('section',path(outline,ink),
      times(15,i=>oval(28+i*33,258+6*sin(2*i),20,25,paint('honey'),'#b75447',2))+
      line(edge,paint('skin'),43)+line(edge,'#ffe5b4',18))+
    line(edge,'#ffe7bc',3)+
    line('M475 209C408 213 435 164 347 141M462 193L461 206L449 219',plum,8)+
    line('M475 209C408 213 435 164 347 141M462 193L461 206L449 219',gold,4)+
    fade(wave(t,.07,.4),spark(...cubic(...nerve,ease(t,.09,.32)),8))+
    line(sling,plum,22+11*flex)+line(sling,'#f46765',16+11*flex)+
    times(2,i=>line(`M${xAttach} ${yAttach+6*i-3}Q${(xAttach+347)/2} ${(yAttach+141)/2+(i*2-1)*(6+6*flex)} 347 141`,'#ffb591',2))+
    dot(347,141,7,peach,plum,2)+
    at(xRoot,yRoot,
      line('M0 0H105','#a44b58',39)+line('M0 0H105','#ffc2a6',32)+
      path('M-11 0C-9 -21 10 -8 36 -7Q160 -8 203 0Q137 5 49 7C14 8 -9 20 -11 0Z','#4b3341')+
      line('M8 -3Q95 -7 170 -1','#ab7551',3)+dot(-12,0,6,peach),1,-angle*360/tau)+
    fade(flex,arrow(xAttach+42,yAttach-14,-17,gold,.87)+arrow(318,152,162,gold,.87))+
    fade(1-.62*lift,at(75,73+6*sin(t*tau),note,1.16,-9)+at(134,92,note,.61,11))+
    fade(lift,arrow(211,68,-90)+arrow(326-36*lift,68,-90)));
}

function wrinkle(t,step) {
  const submerge=ease(t,0,.28), narrow=ease(t,.26,.64), ripple=ease(t,.53,.93);
  // Side view: the contour behind the nail stays still as the pad folds.
  const pad=offset=>points(68,i=>{
    const theta=i/88*Math.PI;
    const fold=ripple*sin(theta)**2*(6+10*cos(theta*14));
    return [210+(145-offset-fold)*cos(theta),75+(75-offset-fold)*sin(theta)];
  });
  // Merge the pad with the adjacent segment of the finger at the left.
  const contour=pad(0)+'Q61 113 -25 135V12Q85 6 263 8Q351 8 355 75Z';
  const vessel='M-26 59H270Q322 59 322 82Q322 109 241 109H-26';
  const level=177-92*submerge;
  const water=`M21 ${level}q54 -9 122 0t138 0t140 0q39 8 78 0V240Q499 270 471 270H49Q21 270 21 240Z`;
  return scene('wrinkle',t,step,'קצה אצבע במים.',[
    'כרית האצבע חלקה כשהיא נכנסת למים.',
    'כלי הדם באצבע נעשים צרים יותר.',
    'על פני כרית האצבע מופיעים קמטים זמניים.'
  ],path(water,'#237f99','#54c5de',2)+
    times(9,i=>oval(42+(i*73)%427,245-i*(6+10*submerge)+5*sin(i+tau*t),4+i%5,4+i%5,'none',cyan,2))+
    at(26,6+86*submerge,
      path(contour,paint('skin'),'#ffebbe',4)+
      clip('pad',path(contour,ink),line(pad(12)+'Q63 102 -25 123','#c85c51',4)+
        line(vessel,'#862e52',24-14*narrow)+line(vessel,coral,18-13*narrow)+
        times(9,i=>oval(14+i*32,59,9-4*narrow,5-3*narrow,'#ffe1a8'))+
        times(4,i=>line(`M${162+i*32} 109l${(i-1)*7} 13`,'#a13b52',7-4*narrow)))+
      path('M188 10C199 -4 274 0 301 12Q335 26 338 40C306 31 212 39 192 26Q183 22 188 10Z',paint('milk'),'#bf5d60',2)+
      line('M56 12Q49 20 58 35M64 12L61 22','#c25e5d',3)+
      fade(narrow,arrow(152,36,90,gold,.7)+arrow(152,83,-90,gold,.7))+
      fade(ripple,arrow(243,159,-106,mint,.72)+arrow(150,159,-70,mint,.72)))+
    droplet(442,44,1.39)+fade(.88,line(`M38 ${level}q29 -8 68 0M386 ${level}q36 10 87 2`,cyan,4)));
}

function voice(t,step) {
  // Superior view of the larynx (anterior at the top). Air comes out
  // towards the observer. Expanding arcs represent the audible vibration.
  const close=ease(t,.15,.39), exhale=ease(t,.32,.98);
  const vibration=(.5+.5*cos(tau*t*11))*close;
  const gap=35-32*close+9*vibration;
  const cords=times(2,i=>group(
    path(`M0 -73Q-39 -58 -52 17Q-65 58 -45 78Q-34 86 -${gap} 68Q-${gap*.39} -5 0 -73Z`,paint('milk'),'#ffe7bf',3)+
    path(`M-4 -65Q-${gap*.47+6} 3 -${gap+6} 65L-${gap} 68Q-${gap*.39} -5 0 -73Z`,'#b8daf1')+
    path(`M-${gap} 69Q-${gap+11} 48 -59 54Q-66 83 -33 89Q-18 85 -${gap} 69Z`,paint('skin'),plum,2),
    `scale(${i?-1:1} 1)`));
  const branch='M0 -45V0M0 0L-42 32M0 0L42 32';
  return scene('voice',t,step,'מהנשיפה לקול.',[
    'מבט מלמעלה על מיתרי הקול. בזמן נשימה יש ביניהם פתח רחב.',
    'המיתרים מתקרבים. אוויר שננשף מהריאות מרעיד אותם.',
    'הרטט יוצר גלי קול שמתפשטים באוויר.'
  ],
    at(138,146,
      oval(0,0,115,132,'#2e6a7c','#71bdce',2)+
      path('M0 -117C47 -115 107 -46 97 33C80 151 -80 151 -97 33C-107 -46 -47 -115 0 -117Z',paint('skin'),peach,3)+
      times(2,i=>group(
        path('M-4 -87Q-72 -79 -78 20Q-80 90 -38 98L0 81V-84Z',paint('tissue'),'#a94351',3)+
        line('M-67 -15Q-59 -48 -39 -58','#fad1a1',4),
        `scale(${i?-1:1} 1)`))+
      path('M0 -82Q-49 -16 -58 71Q0 100 58 71Q49 -16 0 -82Z',ink)+
      cords+
      fade(close,times(3,i=>{
        const u=(t*2.5+i/3)%1;
        return fade(1-u,dot(0,8,6+u*48,'none','#167aa2',4));
      }))+
      fade(wave(t,.1,.47),arrow(73,5,180)+arrow(-73,5,0)))+
    at(383,184,
      group(times(2,i=>group(
        path('M-13 -23Q-21 -65 -47 -40C-72 -13 -85 41 -71 63C-57 79 -34 58 -21 60Q-4 62 -13 -23Z',paint('tissue'),peach,2)+
        line('M-24 18L-43 6V-12M-43 9L-56 7M-24 17L-29 47M-30 33L-42 51',peach,5),
        `scale(${i?-1:1} 1)`)),
        `scale(${1.23-.26*exhale} ${1.18-.22*exhale})`)+
      line(branch,'#914b5c',23)+line(branch,'#ebad8d',18)+
      times(5,i=>line(`M-8 ${-9-8*i}h16`,'#965367',2))+
      fade(close,times(2,i=>arrow(0,-11-39*((t*2+i/2)%1),-90,cyan,.57)))+
      dot(0,-68,14,ink,mint,2)+dot(0,-68,6+vibration*4,paint('water'))+
      fade(close,times(4,i=>{
        const r=27+67*((2*t+i/4)%1);
        return line(`M${-.71*r} ${-68-.71*r}q${.71*r} ${-.57*r} ${1.42*r} 0`,gold,5);
      })))+
    line('M249 123L367 115M249 147L369 123','#aadddb',2));
}

function tears(t,step) {
  const blink=wave(t,.13,.39), spread=ease(t,.03,.44);
  const drain=ease(t,.44,.9);
  const duct=[[305,130],[380,134],[327,222],[416,231]];
  const flow=[[67,115],[117,189],[237,187],[305,130]];
  const ductPath='M305 130C380 134 327 222 416 231';
  const lower='M67 115C117 189 237 187 305 130';
  const upper=`M67 115C117 ${49+140*blink} 237 ${46+141*blink} 305 130`;
  const sclera=upper+'C237 187 117 189 67 115Z';
  const iris=at(180,125,
    dot(0,0,47,ink)+dot(0,0,43,paint('jade'))+
    times(38,i=>at(0,0,line(`M0 27V${34+sin(i*2)*6}`,i%3?'#25809a':'#d8ffe8',2),1,i*360/38))+
    dot(0,0,24,ink)+dot(-17,-20,10,'#ffffff')+dot(6,-14,4,chalk));
  return scene('tears',t,step,'מהעין לאף.',[
    'הדמעות נפרשות על פני העין בזמן מצמוץ.',
    'הן עוברות אל פתח זעיר בזווית העין הקרובה לאף.',
    'הדמעות זורמות דרך צינור שמוביל לתוך האף.'
  ],path('M27 106C27 29 87 17 199 17Q332 14 358 66C393 121 397 146 448 173Q510 202 443 242C393 264 286 264 170 255Q25 247 27 106Z',paint('skin'),'#fee0ad',3)+
    path('M364 129Q390 183 438 194Q472 205 423 234Q382 250 380 220Z',paint('tissue'),'#d66c65',3)+
    path('M392 211Q430 204 441 222Q431 237 398 234Z',plum)+
    line('M374 119Q402 170 430 175','#ffebba',5)+
    path('M49 66C103 15 224 29 271 58Q274 69 254 65C192 49 117 38 49 66Z','#653049')+
    path(sclera,paint('pearl'))+clip('eye',path(sclera,ink),iris)+
    line('M91 171Q161 200 240 177','#b35056',3)+
    line(lower,'#773049',4)+line(upper,'#462745',8)+
    times(3,i=>line(`M${68+12*i} ${112-10*i+blink*25*i}l-20 -14`,'#462745',4))+
    line(ductPath,plum,22)+oval(347,156,17,23,plum)+line(ductPath,'#f6ab84',16)+oval(347,156,14,20,'#f6ab84')+
    fade(.86,line(points(29,i=>cubic(...flow,spread*i/28)),cyan,8))+
    fade(drain,line(points(29,i=>cubic(...duct,drain*i/28)),cyan,10))+
    fade(spread,dot(305,130,12,ink,cyan,3))+
    dot(...(spread<1?cubic(...flow,spread):cubic(...duct,drain)),10,paint('water'),chalk,2)+
    fade(wave(t,.32,.78),arrow(278,119,-12,mint,.73))+
    fade(ease(t,.62,.89),arrow(330,202,57,mint,.74))
  );
}

function focus(t,step) {
  const near=ease(t,.23,.52), lens=ease(t,.52,.89);
  const start=lerp(88,175,near), radius=14+14*lens;
  // Only draw the light up to its actual point of absorption at the retina.
  const blur=near-lens;
  const source=at(0,0,
    fade(1-.77*near,
      path('M16 83H105V207H16Z','#175d5b','#c6894f',7)+
      line('M26 99H67M26 109H48M28 188H91',chalk,3)+
      sparkle(70,145,2,gold)+line('M17 209H103','#ffdaa5',6))+
    fade(near,at(start-30,145,
      path('M-25 -58H25Q30 -58 30 -51V51Q30 58 25 58H-25Q-30 58 -30 51V-51Q-30 -58 -25 -58Z',ink,cyan,3)+
      path('M-22 -42H22V41H-22Z','#316e93')+line('M-8 -50H8',cyan,3)+dot(0,49,4,cyan)+sparkle(3,0,1.7,gold))));
  const ray=n=>{
    const y=145+n*32;
    return `M${fmt(start)} ${fmt(145+n*32*(1-near))}L275 ${y}L462 ${fmt(145+n*14*blur)}`;
  };
  return scene('focus',t,step,'מיקוד המבט.',[
    'קרני אור מהלוח הרחוק נפגשות על הרשתית. העדשה דקה יחסית.',
    'מסך קרוב מחליף את הלוח. קרני האור מגיעות לעין בזוויות שונות.',
    'העדשה מתעגלת וקרני האור שוב נפגשות על הרשתית.'
  ],source+
    path('M425 175Q452 211 506 222L502 250Q450 244 410 208Z',paint('honey'),peach,3)+
    dot(362,145,121,paint('milk'),'#97daeb',3)+
    dot(362,145,108,'#1a647a',plum,7)+
    path('M285 65Q230 63 220 143Q228 218 285 226Z',paint('water'),'#b7f2f6',3)+
    fade(.6,dot(362,145,93,'#194d67'))+
    line('M369 45A100 100 0 0 1 369 245',gold,8)+
    times(2,i=>group(
      path('M262 82L305 48Q271 100 262 82Z',coral,plum,4)+
      line('M249 83L247 108',ink,8)+
      line(`M265 75L275 ${91+7*lens}L287 75`,chalk,2),
      i?'translate(0 290) scale(1 -1)':''))+
    oval(275,145,radius,55-6*lens,paint('water'),chalk,2)+
    fade(.83,times(3,i=>line(ray(i-1),gold,3)))+
    arrow(208,145,0,gold,.69)+
    fade(1-blur,spark(462,145,7))+
    fade(blur,halo(462,145,19,1.58)+times(3,i=>dot(462,145+(i-1)*14*blur,5,chalk)))+
    fade(wave(t,.54,.99),arrow(308,209,165,mint,.75)+arrow(236,209,15,mint,.75))
  );
}

function loose(t,step) {
  // The crown is kept at a constant scale. Only the root of the milk tooth
  // resorbs; the permanent tooth moves as a single piece below it.
  const loss=ease(t,.08,.75), release=ease(t,.81,1);
  const root=84-80*loss;
  const tilt=(1-release)*10*ease(t,.43,.78)*sin(t*tau*5)-32*release;
  const tooth=(depth,accent=chalk)=>{
    const taper=depth/84;
    return path(`M-30 -9Q-17 ${depth+9*taper} 0 ${depth}Q17 ${depth+9*taper} 30 -9Z`,paint('honey'),'#b06842',3)+
      path(`M-15 -16Q-15 -3 0 ${depth-10*taper}Q15 -3 15 -16Z`,coral)+
      path('M-29 2C-39 -10 -48 -60 -35 -64Q-8 -70 3 -65Q35 -72 39 -60C48 -45 34 -4 29 2Q0 -9 -29 2Z',paint('pearl'),accent,3)+
      line('M-32 -43Q-34 -55 -23 -55H-12','white',5);
  };
  return scene('loose',t,step,'שן חלב ושן קבועה.',[
    'שורש ארוך מחזיק את שן החלב. מתחתיה נמצאת השן הקבועה.',
    'שורש שן החלב נספג ומתקצר. השן הקבועה מתקרבת.',
    'שן החלב מתנדנדת ויוצאת. נותר ממנה בעיקר החלק הלבן שמעל לחניכיים.'
  ],path('M31 136Q256 86 489 136V241Q489 271 459 271H61Q31 271 31 241Z','#c9775c','#ffbf8d',3)+
    clip('bone',path('M31 123H489V241Q489 271 459 271H61Q31 271 31 241Z',ink),
      times(75,i=>oval(33+((i*83)%451),138+((i*61)%138),5+i%6,5+i%4,'#e69a6c'))+
      path('M31 113H489V229C403 275 374 173 320 202L314 269H206L200 202C136 172 110 269 31 219Z','#eeab83'))+
    path('M30 165V130Q30 116 74 112Q156 126 199 112Q255 100 320 112Q388 123 449 111Q489 115 490 130V165Q234 142 30 165Z',paint('tissue'),'#aa4351',3)+
    times(2,i=>at(i?415:105,138,tooth(83),1.1,i?-5:5))+
    at(260,256-80*loss-16*release*release,tooth(10+56*loss,mint),1.02)+
    at(260-36*release,104-19*release,tooth(root),1,tilt)+
    fade(wave(t,.1,.77),times(8,i=>dot(245+30*(i%4)/3,105+root+sin(i+tau*4*t)*6,3,plum,gold,1)))+
    fade(loss*(1-release),arrow(201,189,-90,mint,.95)+arrow(318,189,-90,mint,.95))+
    fade(release,sparkle(283,46,1.15,gold)+sparkle(139,39,.81))
  );
}

function growl(t,step) {
  const travel=ease(t,.07,.92);
  const squeeze=ease(t,.02,.27)*(1-ease(t,.75,1));
  const middle=82+248*travel;
  // The wave makes one local narrowing in the lumen. The marked bubble
  // stays ahead of it and the liquid follows the same changing boundary.
  const halfWidth=x=>52-40*squeeze*Math.exp(-(((x-middle)/40)**2));
  const wall=(sign,offset=0)=>points(81,i=>{
    const x=20+i*6;
    return [x,145+sign*(halfWidth(x)+offset)];
  });
  const tube=(w)=>wall(-1,w)+'L'+wall(1,w).slice(1).split('L').reverse().join('L')+'Z';
  const x=middle+79, y=138+6*sin(t*tau*2);
  return scene('growl',t,step,'גל כיווץ במעי.',[
    'בתוך המעי נוזל ובועות גז. בועה אחת מסומנת בצהוב.',
    'הדפנות מתקרבות מאחורי הבועה והכיווץ מתקדם.',
    'הבועה והנוזל נדחפים הלאה. התנועה שלהם יכולה להשמיע גרגור.'
  ],path(tube(24),paint('tissue'),plum,3)+
    times(2,i=>{
      const sign=i?1:-1;
      return line(wall(sign,19),'#ffa47e',3)+
        times(24,j=>at(27+j*20,145+sign*(halfWidth(27+j*20)+12),
          line('M-3 6Q0 -3 3 -6','#c44e58',4),1,i?26:-26));
    })+
    path(tube(0),'#513354','#ffb092',6)+
    clip('gut',path(tube(0),ink),
      path(points(61,i=>[20+8*i,132+7*sin(i*.54-t*8)])+'V208H20Z',paint('jade'),cyan,3)+
      times(12,i=>{
        const a=(i*63+260*travel)%490+18;
        return Math.abs(a-x)<36?'':dot(a,143+sin(i*4+t*8)*21,5+i%7,'#27799b',cyan,2);
      })+
      dot(x,y,24,paint('sea'),gold,5)+
      line(`M${x-15} ${y-1}q1 -12 13 -14`,chalk,5))+
    fade(squeeze,arrow(middle,94,90)+arrow(middle,196,-90)+arrow(x+47,139,0,gold,.91))+
    fade(ease(t,.6,.93),times(3,i=>{
      const r=22+i*15+4*sin(t*tau*3.4);
      return line(`M${x-.7*r} ${82-.68*r}q${.7*r} ${-.64*r} ${1.4*r} 0`,gold,4);
    }))
  );
}

function freeze(t,step) {
  // Illustrate one proposed mechanism for referred pain. The afferent
  // impulse travels from palate towards brain, never out to the forehead.
  const taste=ease(t,0,.21), cold=ease(t,.07,.21)*(1-ease(t,.56,.94));
  const cue=ease(t,.28,.68), hurt=ease(t,.61,.79)*(1-.53*ease(t,.85,1));
  const face='M351 269Q340 227 375 201C453 142 419 19 304 16Q194 11 175 75L171 101L139 139Q131 149 164 153L161 166Q178 170 194 166Q226 156 248 181Q218 211 162 201C175 209 159 247 200 247L260 241L268 269Z';
  const palate=[[185,166],[253,146],[268,130],[321,132]];
  const relay=[[321,132],[338,131],[337,154],[353,156]];
  return scene('freeze',t,step,'גלידה וכאב מוקרן. הסבר אפשרי.',[
    'גלידה קרה מתקרבת אל הפה. עוד רגע היא תיגע בחך, בחלק העליון שלו.',
    'אות תחושתי עובר מהחך לעבר המוח. ענף אחר של אותו עצב קשור למצח.',
    'ייתכן שכאב מהחך מורגש במצח. המוח עצמו נשאר חמים.'
  ],path(face,paint('skin'),peach,3)+
    path('M221 26C256 4 363 6 399 62Q454 133 382 208L368 249H339L328 149Q275 129 301 71Z','#553c54')+
    path('M226 73Q236 31 295 32Q364 22 389 80Q414 153 356 172L340 185L318 164Q297 135 268 139Q211 135 226 73Z',paint('tissue'),plum,3)+
    line('M286 39Q308 56 288 69Q263 82 277 109M247 65Q264 48 293 63M323 60Q345 88 321 99Q302 106 318 123M354 64Q386 108 350 122M348 165Q362 144 377 152M234 102Q244 84 256 100','#ffb387',7)+
    path('M165 167Q232 149 262 189Q236 217 162 201Q220 182 165 167Z',plum)+
    path('M172 203Q228 173 255 201Q201 215 172 203Z',coral)+
    line('M181 102Q192 110 204 102M180 92Q190 86 202 91','#512c3b',4)+
    line('M161 146h6','#a54a54',3)+
    // Three branches, one sensory junction, a short route into the brainstem.
    line('M183 66Q276 97 321 132Q276 182 232 228M185 166C253 146 268 130 321 132M321 132C338 131 337 154 353 156',plum,8)+
    line('M183 66Q276 97 321 132Q276 182 232 228M185 166C253 146 268 130 321 132M321 132C338 131 337 154 353 156',gold,4)+
    dot(321,132,9,paint('honey'),plum,2)+
    at(118+70*taste,212-24*taste,
      line('M-100 24L-28 13','#94b8d1',9)+
      path('M-29 6C-37 -19 -12 -27 2 -22Q25 -21 29 5Z',paint('milk'),chalk,2)+
      path('M-32 3H30Q28 24 -11 20Q-28 19 -32 3Z',paint('water'),'#36738b',3)+
      times(5,i=>line(`M${-19+8*i} ${-4-i%2*6}l3 -4`,i%2?'#a96971':'#ec9a43',3)))+
    fade(cold,line('M170 169Q190 164 206 165',cyan,6)+at(116,155,snow,.93))+
    fade(wave(t,.23,.76),spark(...(cue<.72?cubic(...palate,cue/.72):cubic(...relay,(cue-.72)/.28)),8))+
    fade(hurt,halo(180,66,56))+
    fade(ease(t,.61,.79),at(176,57,
      path('M-32 -34L4 -8H-6L14 14L-28 -9H-16Z',gold,plum,3))+
      times(3,i=>at(173,72,line('M-30 0h-17',gold,4),1,-25+i*22)))
  );
}

const drawings={chill,goose,wrinkle,voice,tears,focus,loose,growl,freeze};
export const daily = Object.fromEntries(Object.entries(drawings).map(([id,draw])=>
  [id,(t=0,step=0)=>draw(clamp(t),step)]
));
