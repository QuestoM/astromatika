import { anatomy } from './body-senses.js';

const {tau, sin, cos, ink, chalk, gold, mint, cyan, peach, clamp, fmt, progress,
  ease, lerp, times, path, line, oval, dot, at, fade, clip, paint, gradient, sparkle,
  halo, spark, arrow, beads, cubic, scene, droplet} = anatomy;

// The epidermis is magnified so the individual flattened cells and lipids are
// visible. The blue particles are water vapour, not drops of sweat.
function skin(left,right,top) {
  const edge = `M${left} ${top}H${right}V232Q${right} 264 ${right-33} 264H${left+33}Q${left} 264 ${left} 232Z`;
  const amount = Math.ceil((right-left)/39);
  const dermis=`M${left} ${top}H${right}V231`+
    times(amount,()=>`q${fmt((left-right)/amount/2)} -19 ${fmt((left-right)/amount)} 0`)+'Z';
  return path(edge,'#f8b269','#c16762',4)+clip('layers',path(edge,ink),
    times(amount+1,i=>oval(left+i*39,246+2*cos(i),23,20,paint('honey'),'#cc714d',1.5))+
    path(dermis,paint('tissue'))+
    fade(.28,times(20,i=>at(left+21+((i*31)%(right-left-28)),top+45+((i*19)%(181-top)),
      line('M-10 2Q-3 -5 12 3',peach,3),1,31*i))));
}
function receptor(t,x,y) {
  const trunk=`M${x} ${y}C${x-29} ${y+57} 348 189 469 208`;
  const twigs=`M${x+12} ${y+36}Q${x-40} ${y+49} ${x-56} ${y+4}M${x+57} ${y+40}Q${x+41} ${y+36} ${x+44} ${y-5}`;
  return line(trunk,'#804564',14)+line(trunk,gold,8)+line(twigs,'#994755',8)+line(twigs,gold,5)+
    [[x,y],[x-56,y+4],[x+44,y-5]].map(([px,py])=>dot(px,py,6,gold,'#a44a4e',2)+fade(t,spark(px,py,7))).join('')+
    fade(t,beads(t*1.4,u=>cubic([x,y],[x-29,y+57],[348,189],[469,208],u),4,7)+arrow(436,201,9,chalk,.9));
}
function dry(t,step) {
  const gap=ease(t,.02,.76);
  const border='M30 88Q105 79 143 88T260 88T377 88T490 88L490 136H30Z';
  const tiles=times(3,j=>times(8,i=>{
    const vx=(i-3.5)*57.5;
    const shift=gap*(vx<0?-1:1)*(j===1?7:11);
    const cx=260+vx+shift;
    const y=95+17*j+gap*3*sin(i*19);
    return at(cx,y,oval(0,0,27,7.4,paint('skin'),'#954b58',1.6)+
      line('M-17 -2Q-1 -6 15 -2','#ffdab5',2),1,gap*(j===0?9:-2)*sin(i+4));
  }));
  const water=times(20,i=>{
    const u=progress(t,.025*i,.55+.025*i);
    const through=(i%4)!==3;
    const h=through?185-(132+36*(i%6)/5)*u+7*cos(i*4):161+12*sin(i+t*5);
    const px=through ? 260+(i%2?1:-1)*(84+i*4)*(1-ease(u,0,.3))+141*ease(u,.75,1)*sin(i) : 55+(i*41)%403;
    return dot(px,h,4+i%3,paint('water'),'#e1fbff',1.3);
  });
  const v=times(4,i=>fade(gap,at(260+(i-1.5)*25,64+4*cos(i*3),arrow(0,0,-90+(i-1.5)*19,cyan,.79))));
  return scene('dry',t,step,'למה גם עור יבש עלול לגרד?',[
    'שכבה חיצונית של תאים שטוחים וחומרי שומן עוזרת לשמור את המים בעור.',
    'נוצרים רווחים בין התאים. יותר מים עוברים דרך השכבה החיצונית אל האוויר.',
    'כשהעור מאבד מים, קצות עצבים עלולים לשלוח אות של גרד.'
  ],skin(30,490,101)+path(border,'#f6c271')+
    fade(gap,path('M259 86H265L270 128H243Z','#a75d61'))+
    tiles+water+v+receptor(ease(t,.52,1),218,146));
}
function shaft(x,y,a) {
  return at(x,y,
    path('M-16 -10Q-13 -46 -18 -86H19Q13 -49 18 -5Q22 22 -2 20Q-23 18 -16 -10Z',
      paint('skin'),'#ad4f52',3)+
    path('M-7 7C-23 -4 4 -85 -21 -172Q13 -142 9 -55Q6 -28 12 -10Q16 7 -7 7Z','#583f48')+
    line('M-3 -7C-7 -32 9 -87 -8 -139','#ac7862',4),1,a);
}
function scaleCell(x,y,angle,size,light=1) {
  return at(x,y,path('M-16 -4L-3 -12L13 -8L16 3L6 11L-12 8Z',light?chalk:peach,'#c28a79',1.4)+
    line('M-10 -3L0 -7L9 -5',light?'#e2cab0':'#ffe3b8',2),size,angle);
}
function flake(t,step) {
  const lift=ease(t,.25,1);
  const sheet=times(12,i=>{
    const x=40+22*i;
    return at(x,118+sin(i)*3,oval(0,0,16,7,paint('skin'),'#d07e60',1.4),1,5*cos(i));
  });
  const cluster=times(8,i=>{
    const j=i%4;
    const x=lerp(97+18*i,152+15*j,lift);
    const y=lerp(108+2*sin(i),42+13*Math.floor(i/4)+4*cos(i),lift);
    return scaleCell(x,y,sin(i)*29,.59,1);
  });
  const loose=times(4,i=>scaleCell(52+52*i+14*cos(t*5+i),60+22*sin(i*8)-34*t,15+150*t,.4));
  const zoom=dot(402,132,92,ink,peach,3)+clip('zoom',dot(402,132,87,ink),
    dot(402,132,88,'#144564')+times(8,i=>{
      const a=tau*i/8;
      const u=1-ease(t,.03,.67);
      const len=32+110*u;
      return scaleCell(402+len*cos(a),132+len*sin(a),30*i,1.52);
    })+scaleCell(402,132,24,1.55));
  const tracked=lerp(107,49,lift);
  return scene('flake',t,step,'מתי רואים פתיתים בשיער?',[
    'תאי עור ישנים נושרים מהקרקפת. בהגדלה נראה תא אחד.',
    'כמה תאים נשארים צמודים זה לזה ונפרדים מפני העור יחד.',
    'קבוצת התאים שתלויה בין השערות גדולה דיה כדי להיראות כפתית.'
  ],skin(25,288,118)+sheet+shaft(78,204,-12)+shaft(240,205,20)+
    loose+cluster+line(`M211 ${tracked-11}L341 63M211 ${tracked+14}L341 203`,peach,2)+
    zoom+fade(lift,sparkle(161,33,.83)+arrow(120,68,-78,gold,.85)));
}
function cream(t,step) {
  const applied=ease(t,.06,.46), reaction=ease(t,.25,.94);
  const tube=at(135-39*applied,62,
    path('M-85 -32H24L64 -16V16L24 32H-85Z','#bfaaf4','#f4e2fd',3)+
    path('M-82 14H51L23 30H-82Z','#8a79c3')+
    line('M-80 -21H21','#ede2ff',5)+line('M-72 -31V29','#7563ab',4)+
    path('M64 -11H84V11H64Z',paint('milk'),chalk,2)+
    times(6,i=>at(-8,0,oval(0,-12,5,9,'#ff908e',chalk,1.4),1,60*i))+
    dot(-8,0,7,gold,ink,2),1,22);
  const bead=at(211,99+19*applied,oval(0,0,8,11,paint('milk'),chalk,1.6),1-applied);
  const cream=at(216,127,path('M-67 0Q-76 -16 -37 -21Q-46 -36 -2 -36Q13 -36 8 -48Q42 -41 33 -27Q64 -18 67 0Z',
    paint('milk'),chalk,2)+line('M-48 -8Q-8 -3 28 -23','#c4d2ec',3),applied);
  const cells=times(17,i=>oval(44+i*27,137+2*cos(i),15,8,paint('skin'),'#cd795c',1.3));
  const patch=fade(reaction,oval(216,151,97,45,paint('blush'))+
    times(16,i=>dot(155+(i*47)%130,135+(i*19)%30,3+i%4,'#ba3856','#ff8a88',1.7))+
    times(3,i=>at(285+21*i,99+12*sin(i),line('M-4 11L4 0H-4L5 -11',gold,4),1,18*i)));
  return scene('cream',t,step,'מה מרגישים אחרי מריחה של מוצר חדש?',[
    'שפופרת של מוצר חדש מתקרבת לעור.',
    'המוצר נמרח על אזור קטן. לא כל עור מגיב לאותו מוצר באותה דרך.',
    'בדוגמה הזאת נוצר גירוי במקום המריחה. קצות העצבים מגיבים וייתכן שיורגש גרד.'
  ],skin(30,490,135)+cells+tube+bead+cream+patch+receptor(reaction,218,160),
  gradient('blush',['#eb3739.98','#ef4d61.75','#fb7b700'],true));
}


// A clothed child is shown in profile. Broken violet paths represent UV
// arriving indirectly even when the canopy intercepts the direct paths.
function profile() {
  return path('M-14 22Q-8 52 -29 60L21 79Q11 42 26 20Z',paint('skin'))+
    dot(22,-13,45,'#543947')+dot(48,-42,23,'#553947')+
    path('M-45 -25C-61 7 -75 9 -70 14L-57 18Q-59 45 -31 42Q12 39 25 6L20 -32Q-7 -63 -45 -25Z',paint('skin'),peach,2)+
    path('M-56 -22Q-42 -80 10 -58Q54 -54 51 -7Q37 31 15 41L8 7Q-27 1 -33 -31Q-40 -21 -56 -22Z','#543947')+
    line('M-42 -43Q-6 -70 18 -44M1 -31Q14 -18 36 -24','#915c50',4)+
    line('M-43 -1Q-37 4 -31 -2M-56 25Q-48 29 -43 22','#643443',3.5)+
    oval(6,4,10,14,paint('skin'),'#db785e',2)+line('M2 8Q0 -5 10 2','#b25750',3)+
    dot(7,16,4,gold)+line('M24 -47Q33 -30 51 -25',mint,6);
}
function sun(t,step) {
  const shade=ease(t,.05,.83);
  const violet='#dbb3ff';
  const child=at(266,174,
    profile()+path('M-15 44Q12 57 31 43Q69 47 93 97H-88Q-68 53 -15 44Z',paint('jade'),mint,2)+
    line('M-47 65Q5 104 54 66',chalk,5)+sparkle(3,67,.75),.94);
  const canopyX=655-393*shade;
  const arc=u=>cubic([-168,65],[-130,-38],[122,-33],[168,65],u);
  const cover=at(canopyX,45,
    line('M79 36L178 213','#ca8651',11)+line('M75 36L174 213',gold,3)+
    path('M-168 65C-130 -38 122 -33 168 65Q119 41 89 65Q47 37 0 65Q-39 36 -89 65Q-128 36 -168 65Z',
      paint('jade'),mint,3)+
    path('M0 -11Q-88 -9 -89 65Q-41 37 0 65ZM0 -11Q88 -9 89 65Q126 41 167 65Q132 -5 0 -11Z',paint('milk'))+
    dot(0,-13,9,gold,peach,3));
  const source=halo(48,48,80)+dot(48,48,25,paint('honey'),chalk,2)+
    times(12,i=>at(48,48,line('M34 0H43',gold,4),1,i*30));
  const direct=times(5,i=>{
    const endX=215+11*i, endY=180-16*i;
    const angle=Math.atan2(endY-49,endX-52);
    // Intersect the incoming ray with the left arc of the moving umbrella.
    // An arrow stops at its first contact, including during a partial scrub.
    const span=x=>49+(x-52)*Math.tan(angle);
    let cap=1;
    if(span(canopyX-168)<110) {
      let lo=0,hi=.5;
      for(let j=0;j<9;j++){
        const u=(lo+hi)/2;
        const [x,y]=arc(u);
        if(span(canopyX+x)<45+y)lo=u;
        else hi=u;
      }
      const [x]=arc(lo);
      cap=clamp((canopyX+x-52)/(endX-52));
    }
    const x=lerp(52,endX,cap), y=lerp(49,endY,cap);
    return line(`M52 49L${fmt(x)} ${fmt(y)}`,violet,3.4)+at(x,y,
      path('M0 0L-14 -6V6Z',violet),1,angle*360/tau);
  });
  const bounced='M437 30Q490 54 468 119L321 181M29 119L68 239L185 192';
  const scatter=`<g stroke-dasharray="8 9">${line(bounced,violet,4)}</g>`+
    arrow(337,174,156,violet,.78)+arrow(169,197,-20,violet,.78);
  return scene('sun',t,step,'מה קורה לקרינה כשעוברות לצל?',[
    'קרינה על־סגולה מגיעה ישירות מהשמש אל העור. באיור היא מסומנת בסגול.',
    'השמשייה מתחילה להצל. פחות קרינה ישירה מגיעה לעור.',
    'השמשייה חוסמת את הקרינה הישירה באיור. חלק מהקרינה עדיין מגיע מהצדדים ומהחזר אור.'
  ],oval(274,260,220,12,'#256078')+
    line('M30 235Q49 220 77 235T122 233',gold,5)+cover+scatter+child+direct+source);
}

// Two side views of the ear. The moving eardrum separates the air-filled
// middle ear on the right from the external ear canal on the left.
function pinna() {
  const edge='M164 91C156 -14 15 7 35 137Q39 166 66 202Q80 269 120 249Q145 244 146 198L135 139Z';
  return path(edge,paint('skin'),peach,3)+
    line('M56 132C21 20 154 13 141 94Q134 120 108 106Q72 118 100 158Q76 172 98 194','#a24352',12)+
    line('M61 87Q67 34 106 51','#ffc898',5)+oval(103,218,18,20,'#f59b7c');
}
function canal(x) {
  const axis=`M113 144Q181 154 218 140T${x} 145`;
  return line(axis,'#ffb38e',120)+line(axis,'#bd6462',109)+line(axis,'#312f4a',95)+
    times(6,i=>at(122+19*i,102+4*sin(i),line('M0 0Q-4 12 -14 16',peach,2.8)))+
    times(6,i=>at(115+20*i,190+5*cos(i),line('M0 0Q-7 -15 -15 -15',peach,2.8)));
}
function earDrum(x,d=0) {
  const drum=`M${x} 87Q${fmt(x+2*d)} 145 ${x-11} 201`;
  return line(drum,'#1f667d',16)+line(drum,cyan,9)+dot(x-5+d,144,6,chalk);
}
function wax(t,step) {
  const catchDust=ease(t,0,.38), move=ease(t,.25,1);
  const x=211-122*move, y=179+11*move+4*sin(tau*move);
  const specks=times(8,i=>{
    const px=lerp(78+i*16,x+(i%3-1)*12,catchDust);
    const py=lerp(123+17*sin(i),y-6-11*cos(i*5),catchDust);
    return dot(px,py,3.5,'#5e4457',chalk,1.4);
  });
  const blob=at(x,y,path('M-35 8Q-30 -23 -16 -16Q-9 -39 8 -21Q30 -22 32 6Z',
    paint('honey'),gold,2)+line('M-21 -12Q-14 -10 -12 -17',chalk,3),1,-18*move);
  const shell='M440 138C422 44 522 82 486 146C462 183 424 137 460 116Q485 112 467 134';
  return scene('wax',t,step,'איך שעוות האוזן יוצאת החוצה?',[
    'גרגרים קטנים מגיעים לתעלת האוזן. השעווה הצהובה נמצאת ליד הפתח.',
    'הגרגרים נלכדו בשעווה. תאי עור נעים לאט לעבר הפתח ונושאים אותה איתם.',
    'השעווה הגיעה לפתח האוזן בתהליך שמוצג כאן בהאצה. אין צורך להכניס חפץ לתעלה.'
  ],pinna()+canal(375)+line(shell,'#218fa0',22)+line(shell,cyan,11)+
    line('M367 143Q383 130 398 84L416 86L437 132',peach,10)+earDrum(375)+
    blob+specks+fade(.5+move*.5,arrow(x+64,146,180,mint)+arrow(x+116,146,180,mint))+
    fade(move,sparkle(57,174,.8)));
}
function pressure(t,step) {
  const descent=ease(t,.03,.39), swallow=ease(t,.47,.81);
  const opening=ease(t,.41,.64)*(1-.54*ease(t,.85,1));
  const diff=descent*(1-swallow);
  const air=tier=>times(25,i=>{
    const inside=tier===1, amount=inside?swallow:descent;
    const x=(inside?353:121)+(i*49)%(inside?78:159);
    const y=(inside?84:117)+(i*37)%(inside?94:52);
    return fade(i<=10?1:amount,dot(x,y,3.4,cyan));
  });
  const tube='M393 171Q412 204 467 248';
  const openingWidth=22*opening;
  const bone='M307 90Q343 37 396 58Q467 71 452 140Q449 187 393 201H300Z';
  const car=line('M12 25L170 76','#73a9be',4)+at(52+68*descent,26+22*descent,
    path('M-29 5V-7L-22 -10L-16 -21H7L15 -10L27 -6L29 5Z',
      paint('honey'),peach,2)+
    path('M-18 -9L-14 -17H-6V-9ZM-3 -9V-17H5L11 -9Z',ink)+
    dot(-17,6,6,ink,cyan,2)+dot(17,6,6,ink,cyan,2)+dot(25,-1,3,chalk),1,18);
  return scene('pressure',t,step,'למה האוזניים נסתמות בירידה?',[
    'משני צדי עור התוף לחץ האוויר דומה. בצד ימין נמצאת האוזן התיכונה.',
    'בירידה הלחץ מבחוץ עולה. עור התוף מתכופף מעט פנימה.',
    'בבליעה נפתח מעבר מהלוע לאוזן התיכונה. נכנס אוויר, הלחץ משתווה ועור התוף מתיישר.'
  ],at(21,68,pinna(),.72)+canal(308)+
    path(bone,'#2a3c58',peach,8)+line(tube,'#ad555a',44)+line(tube,peach,33)+
    line(tube,'#214459',.3+openingWidth)+air(0)+air(1)+
    line('M326 73Q343 56 356 77L380 86L407 119',peach,9)+
    line(`M${fmt(302+diff*26)} 144L326 73`,peach,7)+
    earDrum(308,diff*26)+car+arrow(171,55,18,cyan,.75)+
    fade(diff,arrow(240,147,0,gold,1.15)+arrow(282,147,0,gold,1.15))+
    fade(opening,beads(t*1.12,u=>cubic([467,248],[427,217],[412,204],[393,171],u),4,4)+
      arrow(386,225,-133,mint,.96))+
    fade(swallow,arrow(275,146,0,mint,.83)+arrow(333,146,180,mint,.83)));
}


// An enlarged pollen grain moves into the nasal opening. The wet lining is
// tinted blue. This is one possible response in a person with an allergy.
function pollen() {
  return times(6,i=>at(0,0,line('M-16 0H16','#e8964a',3)+dot(15,0,2.5,gold)+dot(-15,0,2.5,gold),1,30*i))+
    dot(0,0,12,paint('honey'),'#ca7742',2)+dot(-4,-4,3,chalk)+
    dot(6,0,2,'#ba663f')+dot(-1,6,2,'#ba663f');
}
function runny(t,step) {
  const flight=ease(t,0,.5), more=ease(t,.47,.89), drip=ease(t,.69,1);
  const stem=line('M63 244Q81 198 64 148','#62c8a5',8)+
    path('M69 209Q27 221 21 173Q55 172 69 209M73 194Q88 163 118 173Q98 203 73 194Z',paint('jade'),mint,2);
  const bloom=at(64,135,times(9,i=>at(0,0,oval(0,-25,12,23,paint('skin'),'#ffddb7',2),1,40*i))+
    dot(0,0,19,paint('honey'),'#e59f57',3)+
    times(9,i=>dot(11*cos(i*tau/9),11*sin(i*tau/9),3,chalk)));
  const face=path('M316 19Q288 33 272 71C238 124 176 112 169 165Q168 196 211 193Q236 192 238 218Q199 235 242 245Q252 283 340 267L446 251Q500 233 481 125C469 41 410 2 316 19Z',paint('skin'),peach,3)+
    line('M223 228Q247 223 267 231','#a74455',5)+
    line('M284 55Q303 69 327 46M300 57L292 69M311 54L308 66','#65384a',5);
  const tunnel='M207 196C199 154 268 145 291 103Q359 60 414 93Q440 122 409 206Q357 227 312 185Q251 148 224 197';
  const lining='M399 177Q364 195 318 169Q243 131 213 187';
  const secretion=line(lining,'#35cada',5+more*11)+line(lining,cyan,2+more*4)+
    fade(more,times(11,i=>{
      const u=(t*1.19+i/11)%1;
      const [x,y]=cubic([322,175],[279,147],[245,139],[213,187],u);
      return dot(x,y,1.5+i%3,chalk);
    }))+
    fade(drip,droplet(213,188+drip*35,drip*1.6)+sparkle(235,244,.8,cyan));
  const position=flight<.63?
    cubic([83,117],[134,35],[118,271],[211,191],flight/.63):
    cubic([211,191],[215,151],[264,143],[294,153],(flight-.63)/.37);
  return scene('runny',t,step,'למה האף מטפטף ליד פרחים?',[
    'גרגר אבקה של פרח מרחף באוויר ומתקרב לפתח האף.',
    'הגרגר נלכד בשכבת הריר. באף רגיש לאבקה הזאת יכולה להתחיל תגובה אלרגית.',
    'נוצר נוזל נוסף באף. כשהוא מצטבר, טיפה יכולה לצאת דרך הנחיר.'
  ],stem+bloom+face+path(tunnel,'#143c53','#a45863',7)+
    path('M403 105Q355 84 314 105C282 124 329 143 351 131Q391 125 415 150',paint('tissue'),peach,2)+
    secretion+fade(more,halo(293,154,41)+times(7,i=>spark(293+34*cos(i*tau/7),153+22*sin(i*tau/7),3)))+
    at(...position,pollen(),.95,flight*277)+
    fade(1-more,arrow(156,190,27,gold,.76))+fade(more,arrow(174,221,97,cyan,.87)));
}
function stuffy(t,step) {
  const cycle=ease(t,.04,.96);
  const face='M250 10Q189 8 160 68Q146 93 115 116Q33 176 127 239Q176 270 260 243Q342 271 393 239Q477 176 405 116Q374 93 360 68Q331 8 250 10Z';
  function side(sign) {
    const full=sign===1?cycle:1-cycle;
    const margin=86-49*full;
    const wall=`M132 106Q93 72 79 99Q79 115 103 120Q156 129 123 147Q${margin} 124 ${margin} 155Q${margin} 180 127 189L150 164Z`;
    const cavity='M17 225Q3 101 34 47Q53 27 78 59Q98 103 142 137Q181 177 148 213Q103 241 17 225Z';
    const lumen=margin*.48+3;
    const route=u=>cubic([50,249],[lumen,180],[lumen,128],[49,73],u);
    return `<g transform="translate(260 0) scale(${sign} 1)">`+
      path(cavity,'#143f5a','#aa505f',5)+
      clip('nasal'+sign,path(cavity,ink),path(wall,paint('tissue'),'#ffae91',4)+
        line(`M133 149Q${margin+9} 120 ${margin+16} 160Q${margin+25} 175 115 176`,'#ae4760',4+full*3)+
        line(`M122 156Q${margin+15} 146 ${margin+30} 165`,peach,3))+
      times(3,i=>{
        const h=i-1;
        const xOffset=h*(6+10*(1-full));
        const d=`M${50+xOffset} 247C${lumen+xOffset} 180 ${lumen+xOffset} 128 ${49+xOffset*.62} 73`;
        return line(d,cyan,2+(1-full)*3)+times(3,j=>{
          const u=(1.6*t+j/3+i*.27)%1;
          const [x,y]=route(u);
          return dot(x+xOffset*(1-.38*u),y,2.7+(1-full)*2,chalk);
        });
      })+arrow(50,69,-82,mint,.67+(1-full)*.24)+'</g>';
  }
  const watch=at(53,63,dot(0,0,34,ink,mint,3)+
    times(12,i=>dot(cos(i*tau/12)*27,sin(i*tau/12)*27,i%3===0?2.8:1.4,mint))+
    at(0,0,line('M0 0V-14',gold,5),1,80+cycle*90)+
    at(0,0,line('M0 0V-23',chalk,3),1,cycle*1080)+dot(0,0,4,gold));
  return scene('stuffy',t,step,'למה לפעמים צד אחד באף פתוח יותר?',[
    'בחתך רואים שני מעברים. בצד ימין של הציור יש יותר מקום לזרימת אוויר.',
    'השעון מסמן שחולפות שעות. הרקמה בדופנות האף מתרחבת בצד אחד ומתכווצת בשני.',
    'עכשיו המעבר משמאל רחב יותר. בשני המעברים עדיין זורם אוויר.'
  ],path(face,paint('skin'),peach,3)+side(-1)+side(1)+
    line('M260 43V234',peach,9)+watch);
}

// External pressure can change conduction in a peripheral nerve. The bright
// pulses in the inset move from the fingertips towards the rest of the arm.
function pins(t,step) {
  const release=ease(t,.12,.72), recovered=ease(t,.48,.94);
  const book=at(77,88,
    path('M-49 -37Q-8 -29 7 14Q15 -18 53 -34L58 35Q12 54 -7 58L-57 39Z',
      paint('milk'),peach,2)+
    path('M-57 -2L-9 35L62 -6L58 38L-9 64L-62 36Z',paint('jade'),mint,3)+
    line('M-9 36V60',ink,4)+sparkle(34,25,.82),1.04,-7);
  const blouse=path('M348 88Q420 13 482 81Q509 116 486 156H312Z',paint('jade'),mint,3)+
    line('M383 95L412 116M395 85L425 105',chalk,5)+sparkle(426,62,.9);
  const hand=path('M418 107Q451 117 438 144Q433 161 402 159L233 153Q207 171 171 159L136 156Q125 145 141 141L179 143Q146 141 151 133L161 130Q187 118 213 125Q201 107 215 108L251 119Z',paint('skin'),peach,2.5)+
    line('M149 143L189 145M158 134L190 137M227 130L213 125','#b65b51',2.4)+
    line('M235 127Q231 147 239 151','#c36a55',3);
  const head=at(288+23*release,83-17*release,profile()+
    path('M-28 35L22 29Q19 63 46 63L94 48L114 80L26 98L-19 78Z',paint('jade'))+
    oval(-37,-1,6,5,ink)+dot(-39,-3,2,chalk),.92,lerp(-31,1,release));
  const p=1-release;
  const sheath=`M81 209H240C272 209 268 ${209+p*20} 299 ${209+p*20}S332 209 371 209H460Q491 232 460 258H371C332 258 330 ${258-p*19} 299 ${258-p*19}S272 258 240 258H81Q51 235 81 209Z`;
  const wire='M96 234H451';
  const signals=times(5,i=>{
    const u=(t*1.5+i/5)%1;
    const x=96+355*u;
    const strength=1-(1-recovered)*ease(x,260,311);
    return fade(strength,spark(x,234,6));
  });
  const pressure=fade(p,arrow(298,192,90,gold,.9)+arrow(298,275,-90,gold,.71));
  const tingles=fade((1-recovered)*(.65+.35*sin(24*t)),times(4,i=>
    sparkle(144+22*i,107-13*(i%2),.8+i%2*.35,gold)));
  return scene('pins',t,step,'למה היד נרדמת?',[
    'ילדה נשענת על הזרוע בזמן קריאה. בהגדלה רואים מקום שנלחץ בו עצב. חלק מהאותות אינם עוברים כרגיל.',
    'הילדה מרימה את הראש והלחץ על העצב משתחרר. ייתכן שעוד יהיו עקצוצים.',
    'האותות שוב עוברים לאורך העצב. התחושה ביד חוזרת בהדרגה.'
  ],line('M36 160H482','#438da0',7)+book+blouse+head+hand+tingles+
    line('M274 149L164 208M317 149L425 208',peach,2)+
    path(sheath,paint('skin'),'#eb8e6f',3)+line(wire,'#743e53',11)+line(wire,gold,5)+
    clip('pulse',path(sheath,ink),signals)+pressure+
    fade(recovered,arrow(403,235,0,mint,.8)));
}
const diagrams = {dry,flake,cream,sun,wax,pressure,runny,stuffy,pins};
export const care = Object.fromEntries(Object.entries(diagrams).map(([id,draw])=>
  [id,(t=0,step=0)=>draw(clamp(t),step)]
));
