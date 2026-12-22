// Cross sections and magnified mechanisms. Each drawing is a pure function
// of the scrubber. Reading, pausing, resizing and replay never move the model.
const tau = Math.PI*2;
const {sin,cos,round} = Math;
const ink = '#09243c', dark = '#12364c', chalk = '#fff9e5', gold = '#ffcf65';
const mint = '#72f4cc', cyan = '#8beaff', peach = '#ffbd92', coral = '#fa7880';
const clamp = n => Math.max(0,Math.min(1,n));
const fmt = n => round(n*100)/100;
const progress = (t,a=0,b=1) => clamp((t-a)/(b-a));
const ease = (t,a,b) => {const p=progress(t,a,b);return p*p*(3-2*p)};
const lerp = (a,b,t) => a+(b-a)*t;
const wave = (t,a,b) => sin(Math.PI*progress(t,a,b));
const times = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const path = (d,fill,stroke='none',w=1) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const line = (d,color,width=2) => path(d,'none',color,width);
const oval = (x,y,rx,ry,c,s='none',w=1) => `<ellipse cx="${fmt(x)}" cy="${fmt(y)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const dot = (x,y,r,c,s,w) => oval(x,y,r,r,c,s,w);
const group = (body,transform='',opacity=1) => opacity<=0?'':`<g${transform?` transform="${transform}"`:''}${opacity<1?` opacity="${fmt(opacity)}"`:''}>${body}</g>`;
const at = (x,y,body,scale=1,rotation=0) => group(body,`translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(rotation)}) scale(${fmt(scale)})`);
const fade = (alpha,body)=>group(body,'',alpha);
const points = (n,fn) => 'M'+times(n,i=>fn(i).map(fmt).join(' ')+(i===n-1?'':'L'));
const clip = (id,shape,body) => `<defs><clipPath id="@${id}">${shape}</clipPath></defs><g clip-path="url(#@${id})">${body}</g>`;
const paint = id=>'url(#@'+id+')';
function gradient(id,stops,radial=false) {
  const tag = radial?'radialGradient':'linearGradient';
  return `<${tag} id="@${id}" ${radial?'cx=".45" cy=".4" r=".65"':'x1=".22" y1="0" x2=".35" y2="1"'}>`+
    stops.map((c,i)=>`<stop offset="${fmt(i/(stops.length-1))}" stop-color="${c.slice(0,7)}" stop-opacity="${c.slice(7)||1}"/>`).join('')+
    `</${tag}>`;
}
const sparkle = (x,y,s=1,c=chalk)=>at(x,y,path('M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12Z',c),s);
const halo = (x,y,r,ratio=1) => oval(x,y,r,r*ratio,paint('halo'));
const spark = (x,y,r=5) => halo(x,y,r*4)+dot(x,y,r,gold)+dot(x-r*.2,y-r*.2,r*.56,chalk);
function arrow(x,y,angle,color=mint,size=1) {
  return at(x,y,line('M-16 0H11M0 -10L11 0L0 10',ink,8)+line('M-16 0H11M0 -10L11 0L0 10',color,5),size,angle);
}
function beads(t,curve,count=5,size=4) {
  return times(count,i=>{
    const u = (t+i/count)%1;
    const [x,y]=curve(u);
    return fade(.35+.65*sin(Math.PI*u),spark(x,y,size));
  });
}
function cubic(a,b,c,d,t) {
  const u=1-t;
  return [0,1].map(i=>a[i]*u*u*u+3*b[i]*t*u*u+3*c[i]*u*t*t+d[i]*t*t*t);
}
function scene(id,t,step,title,stages,content,defs='') {
  const description = stages[t<.3?0:t<.7?1:2];
  const label = title+' '+description;
  const palette = gradient('sea',['#1e5869','#113951',ink],true)+
    gradient('skin',['#ffdeab','#fd9d7e','#c95b60'])+
    gradient('tissue',['#fa9d84','#d86b73','#7a3b54'])+
    gradient('water',['#e3ffff','#73e8fd','#298db2'])+
    gradient('milk',['#ffffff','#effbf8','#96c9dc'])+
    gradient('pearl',['#ffffff','#e7f7f4','#87b6cd'],true)+
    gradient('honey',['#fffac0','#ffcf65','#dc7a39'])+
    gradient('jade',['#affbdb','#47ceb8','#197692'])+
    gradient('halo',['#ffe393.96','#ffb936.35','#ffb9360'],true);
  // Namespace paint servers by frame so a static thumbnail and an active
  // diagram can be present on the same page without exchanging clip paths.
  const prefix = 'bs-'+id+'-'+step+'-'+round(t*1e6)+'-';
  return (`<svg xmlns="http://www.w3.org/2000/svg" class="bs-lens bs-${id}" role="img" aria-label="${label}" viewBox="0 0 520 290" preserveAspectRatio="xMidYMid meet" stroke-linecap="round" stroke-linejoin="round"><title>${title}</title><desc>${description}</desc>`+
    '<defs>'+palette+defs+'</defs>'+
    oval(260,145,266,149,paint('sea'))+
    fade(.21,times(26,i=>dot(15+(i*461)%490,13+(i*37)%264,1+(i%3)*.6,cyan)))+
    content+'</svg>').replaceAll('@',prefix);
}

// Two views of skin. The sensory endings enter the epidermis while the
// separate coiled sweat duct opens at a pore on the surface.
function skinLayers() {
  const silhouette = 'M24 102C99 78 160 105 231 96S383 74 494 103L492 238Q492 262 467 262H50Q24 262 24 239Z';
  const edge = 'M24 102C99 78 160 105 231 96S383 74 494 103';
  const follicle = line('M387 208C406 188 406 128 426 87','#a34553',31)+
    line('M387 208C406 188 406 128 426 87','#f4a28b',24)+
    path('M379 211Q402 216 406 159Q418 88 470 19Q431 50 408 110Q392 158 379 211Z','#573d47')+
    line('M389 188Q411 82 454 40','#a7745f',3);
  return path(silhouette,'#ffbd74','#522f46',8)+clip('section',path(silhouette,ink),
    times(16,i=>oval(25+i*32,244+5*cos(2*i),19,22,paint('honey'),'#d58b54',2))+
    path(edge+'L495 227'+times(10,i=>'q-24 '+(i%2?'-19 -47 -2':'16 -47 0'))+'Z',paint('tissue'))+
    fade(.32,times(40,i=>at(44+((i*37)%437),150+((i*21)%66),line('M-8 2Q-2 -8 9 0',peach,3),1,i*31)))+
    path(edge+'L494 138'+times(10,()=>'q-10 15 -23 0t-24 0')+'L24 106Z',paint('skin'),'#c05f5d',2)+
    fade(.75,times(25,i=>{
      const x=28+i*19, y=119+sin(i*6.54)*6;
      return oval(x,y,9,7,'#f9a07c','#da7768',1.5)+dot(x,y,2.7,'#bc6166');
    }))+line(edge,'#ffd4a2',10))+follicle;
}
function mosquito(t) {
  const fly = ease(t,.05,.44);
  const legs = line('M9 0L-4 14L-18 30M18 1L22 21L38 30M20 0L38 5L61 31',peach,2.7);
  const wings = at(21,-2,
    oval(33,-9,34,9,'#b4e9da',cyan,2)+line('M1 -3Q31 -14 64 -9','#4ab8bc',2),1,-15+sin(t*49)*12);
  return at(189+fly*157,65-84*fly,
    legs+line('M2 1L4 29',chalk,2.8)+line('M-4 -6L-16 -15M3 -6L0 -19',peach,2.3)+
    at(41,-7,oval(0,0,25,8,ink,peach,2)+line('M-12 -6V6M-3 -6V6M6 -6V6M15 -5V5',gold,4),1,-19)+
    dot(15,-2,10,'#6c4b51',peach,2)+wings+dot(0,0,9,'#4f3a46',peach,2)+dot(-4,-3,3,chalk),
    1-fly*.28,-13*fly);
}
function itch(t,step) {
  const contact = ease(t,.03,.32), alarm=ease(t,.23,.48), noticed=ease(t,.69,.98);
  const nerve = 'M193 112C191 155 264 152 258 194C252 236 119 216 81 221Q41 221 53 87';
  const tips = 'M234 164Q139 148 143 114M231 162Q230 123 248 110M185 150L168 128';
  const irritant = fade(1-ease(t,.22,.44),mosquito(t))+fade(contact,times(9,i=>
    dot(194+34*contact*cos(i*4),104+11*contact*sin(i*7),2+i%3,'#c35162',gold,1.5)));
  const message = u=>u<.4?cubic([193,112],[191,155],[264,152],[258,194],u/.4)
    :u<.75?cubic([258,194],[252,236],[119,216],[81,221],(u-.4)/.35):
      cubic([81,221],[54,221],[48,149],[53,87],(u-.75)/.25);
  const brain = dot(53,51,41,ink,noticed>.4?gold:cyan,3)+at(53,50,
    path('M-1 20Q-18 28 -22 12Q-37 6 -26 -9Q-28 -20 -14 -21Q-8 -29 0 -23Q12 -29 19 -18Q28 -19 27 -5Q36 7 23 17Q17 27 2 21Z',paint('tissue'),peach,2)+
    line('M0 -22Q-5 -13 0 -2V20M-15 -19Q-23 -8 -7 -9M15 -20Q21 -10 11 -6M-22 12Q-12 13 -14 1M22 15Q10 15 14 5','#873c50',3))+
    fade(noticed,halo(52,51,38)+sparkle(52,50,1.6));
  return scene('itch',t,step,'איך מגרד לנו?',[
    'יתושה עוקצת ומעט מהרוק שלה נשאר בעור.',
    'גם אחרי שהיתושה עפה תגובת הגוף מפעילה קצות עצבים בעור.',
    'אות עבר לאורך העצב והגיע אל המוח.'
  ],skinLayers()+line(nerve,'#8c4b45',13)+line(nerve,'#ffe091',8)+
    line(tips,'#874443',8)+line(tips,gold,5)+
    [[193,112],[143,114],[248,110],[168,128]].map(([x,y])=>dot(x,y,5,gold,'#ad5744',2)+fade(alarm,halo(x,y,27)+dot(x,y,5,chalk))).join('')+
    fade(alarm,oval(193,100,64,23,paint('halo')))+irritant+
    fade(alarm,arrow(166,222,179,gold,.85)+times(4,i=>{
      const p=progress(t,.27+i*.06,.79+i*.06);
      return fade(wave(p,0,1)*1.5,spark(...message(p),9));
    }))+brain);
}
function droplet(x,y,s) {
  return at(x,y,path('M0 -17C-3 -10 -13 -2 -13 7A13 13 0 0 0 13 7C13 -2 3 -10 0 -17Z',paint('water'),chalk,1.8)+
    line('M-7 8Q-9 5 -5 0',chalk,3),s);
}
function sweat(t,step) {
  const start=ease(t,.05,.36), rise=ease(t,.18,.55), cool=ease(t,.52,1);
  const coil='M218 203C192 171 279 159 295 192C310 230 233 242 215 217C184 173 314 167 278 213C263 231 214 196 250 183Q272 172 257 156C223 126 271 125 251 96';
  const puff=times(3,i=>{
    const y=86-42*cool+(i%2)*10;
    return at(220+33*i,y,line('M0 7C-12 -2 9 -9 0 -19',cyan,4)+arrow(0,-28,-90,cyan,.6),.9);
  });
  return scene('sweat',t,step,'איך זיעה מקררת את העור?',[
    'מתחת לפני העור נמצאת בלוטת זיעה מפותלת.',
    'זיעה עולה בצינור ומגיעה דרך נקב אל פני העור.',
    'מים מתאדים לאוויר ואיתם עובר חום מהעור.'
  ],skinLayers()+
    fade(1-cool*.9,oval(245,119,167,55,paint('halo')))+
    line(coil,'#8c4857',22)+line(coil,'#e2d3ba',16)+line(coil,'#70566b',8)+
    fade(start,line(coil,'#269fbb',12)+line(coil,'#aaf8ff',6)+
      beads(t*1.8,u=>cubic([254,177],[277,163],[232,131],[251,96],u),3,3.7))+
    fade(cool,oval(251,100,96,20,paint('mist')))+
    fade(rise,oval(251,93,30,5,cyan)+droplet(251,92-20*rise*(1-cool),1.2*rise*(1-cool*.88)))+
    fade(cool,puff+times(9,i=>dot(198+(i*71)%108,13+(i*17)%54,1+i%3,cyan)))+
    fade(start*(1-cool),arrow(293,138,-90,cyan))+
    fade(1-cool,times(3,i=>at(76+i*26,66,line('M0 8C12 -6 -12 -13 0 -27',gold,5))))+
    fade(cool,times(3,i=>sparkle(100+58*i,57+12*(i%2),.6+.2*(i%2),cyan))),
    gradient('mist',['#8af8ff.96','#75ebfc.56','#63ecff0'],true));
}


// The clock and the dots are a diagram of a pathway, not a hormone count.
function moon(x,y,s=1) {
  return at(x,y,path('M6 -17A18 18 0 1 0 17 8A17 17 0 0 1 6 -17',chalk)+
    dot(-10,3,2,'#ecc99d')+dot(-5,10,3,'#ecc99d')+sparkle(12,-10,.58,gold),s);
}
function brain() {
  const grooves=[
    'M262 101Q286 89 294 114T330 122M301 61Q300 86 326 84Q345 84 339 109',
    'M352 46Q342 68 362 77Q392 86 380 108M397 55Q386 81 412 92T436 135',
    'M441 75Q424 90 443 103M476 121Q458 103 446 124Q432 152 458 163',
    'M248 155Q270 141 290 158M279 100Q258 123 273 131M402 137Q425 147 413 166',
    'M306 171Q302 189 324 194M367 142Q343 152 358 179'
  ];
  return path('M355 153Q410 186 370 257L341 247Q359 193 319 164',paint('skin'),'#f39676',3)+
    path('M369 162C404 123 486 141 468 197C456 236 400 222 382 206Z',paint('tissue'),peach,3)+
    times(5,i=>line(`M${392+i} ${182+i*6}q42 13 68 -13`,'#963e58',3))+
    path('M250 110Q241 94 268 76Q270 55 300 55Q316 31 350 41Q373 27 404 48Q437 42 449 74Q472 78 475 107Q501 131 477 163Q471 188 438 182Q412 173 390 191Q368 213 341 200Q310 211 286 184Q247 193 241 158Q221 130 250 110Z',paint('tissue'),'#ffb78c',4)+
    grooves.map(d=>group(line(d,peach,5),'translate(-2 4)',.65)+line(d,'#9f445c',6)).join('')+
    path('M299 126C314 84 399 90 400 139C391 151 377 139 365 138Q343 132 341 161Q308 175 299 126Z','#f6a47d','#b95659',2);
}
function sleep(t,step) {
  const dim=ease(t,.04,.64), release=ease(t,.47,.98);
  const eye='M101 153Q142 '+fmt(75+dim*43)+' 198 149Q148 224 101 153Z';
  const lamp=line('M54 125V209','#ed935f',10)+
    oval(54,213,33,9,paint('honey'))+dot(54,133,13,'#f5ecbe')+
    path('M26 83H81L95 140Q53 125 13 140Z',paint('honey'),peach,2)+
    line('M32 89L26 122',chalk,4);
  const optic='M177 151C204 169 246 144 296 141';
  const glow=fade((1-dim)*.9,
    halo(76,147,81)+path('M62 124L174 115V191L62 148Z',paint('beam'))+
    times(3,i=>line(`M78 ${136+i*7}L112 ${128+i*19}`,gold,3)));
  const hormone=times(11,i=>{
    const theta=tau*i/11;
    const u=ease(t,.43+.03*(i%4),.84+.015*i);
    const r=(34+8*(i%4))*u;
    return fade(u,spark(382+r*cos(theta),129+r*sin(theta),4+(i%2)));
  });
  const clock=dot(305,141,27,ink,peach,3)+
    times(12,i=>dot(305+21*cos(i*tau/12),141+21*sin(i*tau/12),i%3?1:2,mint))+
    line('M305 141V127M305 141L296 150',chalk,3.5)+dot(305,141,3,gold);
  return scene('sleep',t,step,'למה חושך בערב עוזר להירדם?',[
    'בערב מואר האור נכנס לעין. אות מגיע לשעון הפנימי במוח.',
    'כשהאור בחדר נחלש מגיע פחות מידע על אור לשעון הפנימי.',
    'בחושך בלוטה קטנה במוח יכולה לשחרר יותר מלטונין. הנקודות מסמלות את האות הכימי הזה.'
  ],moon(143,48,1.4)+times(5,i=>sparkle(96+(i*47)%136,20+(i*19)%46,.38+dim*.37))+
    brain()+fade(1-.47*dim,lamp)+fade(dim,path('M26 83H81L95 140Q53 125 13 140Z','#7b6075',peach,2))+
    line(optic,'#9a6262',13)+line(optic,peach,8)+
    fade(1-dim,beads(t*1.6,u=>cubic([177,151],[204,169],[246,144],[296,141],u),3,5))+
    path(eye,paint('pearl'))+clip('open',path(eye,ink),dot(138,151,27,paint('jade'),dark,4)+
      dot(138,151,11+6*dim,ink)+dot(131,142,5,chalk))+
    line('M101 153Q142 '+fmt(75+dim*43)+' 198 149','#643d45',6)+
    glow+clock+dot(382,129,10,'#782f58',gold,2)+fade(release,spark(382,129,13)+hormone)+
    fade(1-dim,arrow(237,155,-7,gold,.78))+
    fade(release,arrow(343,141,-10,mint,.75)),
    gradient('beam',['#ffe79e.63','#ffdf93.17']));
}
function neuron(x,y,scale,rotation,active,kind) {
  const tint=kind%2?mint:cyan;
  const arms=times(7,i=>{
    const len=41+(i*37+kind*11)%28;
    const branch='M9 0Q25 10 37 0T'+len+' -6M30 3L40 17L52 16M39 16L37 25M40 -2L43 -13L51 -16';
    return at(0,0,line(branch,'#236283',7)+line(branch,tint,3.6)+dot(len,-6,3,tint)+
      dot(52,16,3.5,tint)+dot(51,-16,3,tint),1,58+i*41);
  });
  return at(x,y,arms+
    path('M-24 -6Q-11 -11 -12 -24Q-4 -12 11 -23Q11 -7 39 0Q14 7 11 22Q4 14 -12 23Q-9 11 -25 12Z',paint('jade'),tint,2)+
    dot(0,0,11,'#1e5680',cyan,2)+dot(-3,-3,4,cyan)+
    fade(active,halo(0,0,42)+spark(0,0,7)),scale,rotation);
}
function memory(t,step) {
  const strength=ease(t,.1,.96);
  const hub=[[79,143],[250,169],[430,138]];
  const transit = 3*t;
  const axon=(i)=>{
    const y=i?169:143, x=i?277:106, stop=i?375:198;
    const route=u=>cubic([x,y],[x+27,y-35],[stop-24,y+12],[stop,y],u);
    const d=points(23,j=>route(j/22));
    return line(d,'#246587',11)+line(d,mint,4+3*strength)+
      at(stop,y,line('M-12 0Q-4 0 -6 -14L-2 -19M-12 0Q-6 2 -1 16',mint,5)+
        [0,-19,16].map((py,index)=>{
          const k=index===0?1:ease(strength,(index-1)*.33,.33*index+.3);
          return dot(index?0:3,py,3+4*k,paint('honey'),gold,1);
        }).join(''))+
      beads(transit-i*.15+1,route,1+round(strength*2),5+strength)+
      fade(strength,halo(stop+3,y,27)+sparkle(stop+11,y,1));
  };
  const elapsed=times(5,i=>{
    const lit=ease(t,(i-1)*.24,i*.24);
    const icon=i%2===1?moon(0,0,.8):times(8,j=>at(0,0,line('M10 0H15',gold,2.5),1,j*45))+dot(0,0,8,gold);
    return at(149+i*56,36,fade(.32+.68*lit,icon)+fade(lit,dot(0,0,21,'none',gold,2.5))+
      (i<4?line('M25 0H31',cyan,2):''));
  });
  return scene('memory',t,step,'איך שליפה מחזקת את הזיכרון?',[
    'בשליפה הראשונה רשת של תאי עצב פועלת יחד.',
    'בשליפות נוספות בימים שונים האות עובר שוב בין תאי העצב.',
    'הקשרים ברשת נעשו יעילים יותר. האור החזק ממחיש את השינוי, בקצב מואץ.'
  ],elapsed+
    fade(.17,at(176,235,line('M0 -43Q53 -7 89 -32T233 8',cyan,3))+
      neuron(149,234,.65,13,0,2)+neuron(352,81,.56,39,0,1))+
    hub.map(([x,y],i)=>neuron(x,y,1.03,i===2?-11:0,
      .18+strength*.67+.35*wave(transit%1,.08*i,.08*i+.45),i)).join('')+
    axon(0)+axon(1)+arrow(151,91,-8,mint,.85)+arrow(327,113,-8,mint,.85));
}


// Keep wavelength and playback rate fixed. Only displacement grows.
function volume(t,step) {
  const amp=6+32*t;
  const phase=tau*(.25-4*t);
  const displacement=fmt(amp*.43*sin(phase));
  const drum=`M305 94Q${305+2*displacement} 145 296 205`;
  const waveD=points(141,i=>[19+i*2,150+amp*sin(phase+tau*i/35)]);
  const canal='M128 148C187 143 212 145 240 149S278 155 301 150';
  const cochlea=points(74,i=>{
    const r=54-i*.67;
    return [441+r*cos(i*.191+3.23),144+r*sin(i*.191+3.23)];
  });
  const auricle='M167 166Q169 180 159 205C141 266 85 255 91 206Q97 190 73 159C29 105 51 41 115 37Q190 33 185 109Q184 131 212 129Z';
  const hammer=`M${301+displacement} 149Q324 112 332 87L356 94L377 126`;
  const middle=line(hammer,'#6b424d',14)+line(hammer,peach,9)+
    dot(332,87,12,paint('skin'),'#f1b588',2)+dot(356,94,9,paint('skin'))+
    path('M377 122L390 116V141L377 135Z',paint('skin'),'#ffdeb2',2);
  return scene('volume',t,step,'מה משתנה כשמגבירים את הצליל?',[
    'גל חלש מגיע דרך תעלת האוזן. עור התוף רוטט מעט.',
    'הגל נעשה גבוה יותר, והמרווחים בין השיאים נשארו זהים.',
    'בצליל החזק עור התוף רוטט למרחק גדול יותר. קצב הרטט לא השתנה.'
  ],path(auricle,paint('skin'),peach,4)+
    line('M93 165C38 88 99 34 147 71Q181 104 135 113C97 118 108 184 141 186Q123 199 120 214','#a24c57',12)+
    line('M96 150C57 93 102 48 140 74','#ffd7a3',6)+
    line(canal,'#ed947f',122)+line(canal,'#af5660',105)+line(canal,'#593a52',91)+
    line(canal,'#382e49',76)+oval(126,149,23,45,'#382e49')+
    line('M310 198Q357 218 382 258','#eb9979',28)+line('M310 198Q357 218 382 258','#874b5d',14)+
    line(cochlea,'#237288',23)+line(cochlea,paint('water'),17)+line(cochlea,'#e6feff',4)+
    middle+line(drum,'#dbdfda',13)+line(drum,cyan,8)+
    dot(301+displacement,149,7,chalk)+
    fade(.36,line(waveD,'#ff874b',12))+line(waveD,gold,5)+
    arrow(219,71,0,gold,.97)+
    fade(.45+.4*t,at(301,151,line('M-10 -30Q-24 0 -11 29M12 -30Q24 0 12 29',cyan,2),.57+t*.64)));
}
function balance(t,step) {
  const turn=ease(t,.08,1);
  const angle=30*turn;
  const loops=[
    [[142,156],[11,141],[73,8],[136,68],[170,97],[108,128],[153,163]],
    [[128,160],[205,128],[254,6],[152,51],[109,70],[99,145],[128,160]],
    [[124,161],[18,78],[8,205],[87,201],[152,198],[225,116],[145,159]]
  ];
  function duct(nodes) {
    const [a,b,c,d,e,f,g]=nodes;
    const route=u=>u<.5?cubic(a,b,c,d,u*2):cubic(d,e,f,g,u*2-1);
    const track=points(50,i=>route(i/49));
    return line(track,'#132c49',31)+line(track,cyan,26)+line(track,'#258ea9',20)+
      line(track,'#194d77',11)+times(12,i=>{
        const [x,y]=route(((i+.36)/12+1-turn*.12)%1);
        return dot(x,y,3.7,mint);
      });
  }
  const ampulla=at(143,163,oval(0,0,29,25,paint('water'),cyan,3)+
    oval(16,11,17,15,paint('honey'),chalk,2)+sparkle(13,7,.55));
  const head=at(40,58,
    path('M6 31Q25 11 24 -10C22 -43 -16 -43 -22 -17L-23 -8L-31 5L-23 9Q-25 22 -15 22L-10 31Z',
      paint('skin'),peach,2)+
    path('M-25 -15C-30 -43 19 -53 27 -19Q44 -5 21 16Q18 25 9 27L6 -6Q-17 -3 -19 -19Z','#543645','#c07b55',2)+
    dot(-15,-6,2.8,ink)+oval(6,0,6,9,peach,'#9e5c60',2)+dot(6,0,4,mint),
    .94,angle);
  const tubes=group(loops.map(duct).join('')+ampulla+
    path('M138 178C208 151 215 246 170 236C133 225 155 195 173 206Q188 214 170 217',
      'none','#287fa0',16)+line('M138 178C208 151 215 246 170 236C133 225 155 195 173 206Q188 214 170 217',cyan,9),
    `rotate(${fmt(angle)} 143 163)`);
  const drift=fmt(turn*32);
  // The canal turns with the head, clockwise, so its floor moves left here
  // and the fluid that stays behind pushes the soft cap to the right.
  const cup=`M333 209Q332 130 ${338+drift} 75Q${383+drift} 44 ${423+drift} 64Q${432+drift} 142 451 205Z`;
  const inset=dot(391,146,109,ink,peach,4)+clip('window',dot(391,146,102,ink),
    dot(391,146,102,'#216083')+
    times(18,i=>dot(296+((i*97+213+turn*29)%192),66+((i*31)%111),2+(i%3),cyan))+
    fade(.58,path(cup,'#54c6c3',mint,3))+
    path('M289 211Q393 143 491 211L456 261H320Z',paint('skin'))+
    times(5,i=>{
      const x=347+i*21,y=177+8*Math.abs(i-2);
      return oval(x,y,9,22,paint('honey'),gold,2)+
        times(4,j=>{
          const bx=x-6+4*j, end=y-50-j*6;
          const tip=fmt(bx+drift*(1+j*.13));
          return line(`M${bx} ${y-18}Q${bx} ${y-34} ${tip} ${end}`,chalk,2.6)+dot(tip,end,2.6,chalk);
        })+line(`M${x} ${y+22}Q${x+5} ${y+30} 391 254`,gold,3)+
        fade(turn,spark(x,y+9,6));
    })+
    fade(turn,at(390,82,line('M-44 0H30',ink,11)+line('M-44 0H30',mint,6)+arrow(41,0,0,mint,.95)))
  );
  return scene('balance',t,step,'איך האוזן מרגישה סיבוב?',[
    'שלוש תעלות באוזן הפנימית מלאות בנוזל. בהגדלה רואים את השערות הזעירות זקופות.',
    'התעלות מתחילות להסתובב עם הראש. הנוזל מפגר מעט אחריהן.',
    'התנועה היחסית של הנוזל מכופפת את השערות דרך שכבה גמישה ומפעילה אות עצבי.'
  ],head+tubes+line(`M${175-8*turn} ${164+10*turn}L309 78M${175-8*turn} ${179+9*turn}L309 212`,peach,2)+inset+
    fade(.45+.55*turn,line('M249 245Q164 302 71 251',gold,5)+arrow(69,249,-140,gold,1.08)));
}


// Plaque is tinted to distinguish it from enamel. Scale is enlarged to
// separately show food, bacteria, their acid and the lost mineral crystals.
function bacterium(x,y,s,angle) {
  return at(x,y,line('M-10 0Q-19 -5 -22 0T-31 -1','#76d2bc',2)+
    line('M-8 0H9','#115c64',20)+line('M-8 0H9',mint,16)+
    line('M-10 -3H4',chalk,2.6)+dot(8,3,2,'#228887')+dot(-6,2,2,'#228887'),s,angle);
}
function crystal(x,y,s=1,angle=0) {
  return at(x,y,path('M0 -9L8 -3L8 5L0 10L-8 5L-8 -3Z',paint('water'),'#e0fdff',1.6)+
    line('M-6 -3L0 1L7 -3M0 1V8','#209abd',1.5),s,angle);
}
function sugar(t,step) {
  const bite=ease(t,0,.42), acid=ease(t,.25,.75), dissolve=ease(t,.6,1);
  const outline='M90 278Q40 176 138 154C232 131 230 166 328 145Q473 126 468 277';
  const plaque='M114 159Q128 115 163 112Q189 77 217 104Q250 80 285 107Q316 74 350 105Q401 82 424 147Q371 138 310 149Q264 157 208 148Q152 144 114 159Z';
  const cup=at(68,71,
    path('M-33 -32H29L20 42Q-2 51 -23 42Z','#1b7c97',cyan,4)+
    path('M-28 -16Q-4 -24 23 -15L17 39Q-1 45 -20 39Z',paint('honey'))+
    line('M2 2L13 -55L42 -59',coral,7)+line('M-19 -8L-14 28',chalk,4)+
    oval(-2,-32,32,6,'none',chalk,2),.94,19);
  const sugars=times(5,i=>at(lerp(112+31*i,166+51*i,bite),lerp(44+18*(i%2),126-7*(i%2),bite),
    path('M-10 -7L0 -13L11 -7V6L0 12L-10 6Z',paint('honey'),chalk,2)+
    line('M-10 -7L0 0L10 -7M0 0V11','#d47a43',2),1-.88*bite,-25+135*bite));
  const acids=fade(acid,times(11,i=>{
    const x=144+i*25, y=126+acid*25+sin(i*7+4*t)*9;
    return halo(x,y,27)+path(`M${x} ${y-9}l8 14h-16Z`,'#ff7867','#ffdf8e',2);
  }));
  const minerals=times(3,row=>times(13,i=>{
    const x=127+i*24+10*row, y=176+24*row+sin(i*.5)*4;
    const exposed=row===0 && [2,4,5,7,8,10].includes(i);
    const lift=exposed?dissolve:0;
    return (exposed?fade(lift,oval(x,y,11,10,'#c7e3ee','#68adcc',1.6)):'')+
      crystal(x+lift*sin(i*2)*25,y-lift*(90+i%3*22),.88,lift*97);
  }));
  return scene('sugar',t,step,'מה קורה לשן אחרי לגימה מתוקה?',[
    'חלקיקי סוכר מהמיץ מגיעים אל החיידקים שברובד שעל השן.',
    'החיידקים ברובד מייצרים חומצה. היא מסומנת במשולשים כתומים.',
    'בהשפעת החומצה גבישי מינרלים כחולים יוצאים משכבת הזגוגית הלבנה.'
  ],path(outline+'Z',paint('milk'),cyan,3)+
    path('M119 278C146 215 235 272 325 240Q403 223 424 278Z',paint('honey'),'#efbb82',2)+
    path(plaque,'#a6b753','#d9e68d',3)+
    times(8,i=>bacterium(142+i*37,125-9*sin(i*2),.93+.12*(i%2),-33+i*40))+
    cup+sugars+acids+minerals+fade(1-acid,arrow(291,62,56,gold))+
    fade(dissolve,arrow(401,68,-65,cyan)));
}
function brush(t,step) {
  const advance=ease(t,.02,.94);
  const x=33+advance*461+sin(tau*t*8)*11;
  const touch=ease(t,0,.1)*(1-ease(t,.88,1));
  const y=27+touch*(25+4*cos(tau*t*8));
  const gum='M50 134Q68 75 186 133Q252 90 336 130Q445 74 477 125';
  const teeth=times(3,i=>at(117+i*143,106,
    path('M-60 -12Q-78 21 -70 105Q-68 145 -49 151Q3 161 53 150Q76 143 70 54Q72 -38 -60 -12Z',paint('pearl'),'#94b4c9',3)+
    line('M-51 65Q-55 109 -45 120',chalk,9)+line('M56 49Q60 110 48 126','#aed6df',4)));
  const deposits=times(3,i=>{
    const center=117+i*143;
    return times(13,j=>{
      const dx=(j-6)*10;
      const px=center+dx, py=110+21*(dx/60)**2+(i===1?7:0);
      const solid=1-ease(advance*461+33,px-37,px+9);
      return fade(solid,oval(px,py+4,13,11,'#b7ca6b')+
        (j%3===0?bacterium(px,py+8,.49,j*73):''));
    })+(i<2?fade(.93,oval(center+71,155,7,23,'#b7ca6b')+bacterium(center+71,154,.4,78)):'');
  });
  const handle=at(x,y,
    path('M-64 0Q-71 -25 -46 -25H50Q66 -25 94 -13H490V8H82Q67 8 53 14H-56Z',paint('jade'),cyan,2)+
    line('M-43 -15H43Q49 -15 59 -9',chalk,5)+
    times(15,i=>{
      const px=(i-7)*7.13;
      const bend=fmt(touch*(5+sin(i+tau*t*8)*3));
      const tip=fmt(69+7*(i%3===0)+4*cos(t*9+i*.2));
      return line(`M${px} 13V49q0 10 ${bend} ${tip-49}`,i%3?chalk:cyan,6.2);
    }));
  const foam=fade(touch,times(16,i=>dot(x-53+sin(4*i)*35,y+81+10*cos(i*3+tau*t*4),3+(i%4)*2,'#74eafa',chalk,2)));
  return scene('brush',t,step,'איפה מצטבר רובד?',[
    'רובד בגוון ירקרק נשאר ליד החניכיים ובין השיניים.',
    'סיבי המברשת עוברים על פני השן ליד החניכיים ומסירים רובד במקום המגע.',
    'פני השן נוקו. בין השיניים עדיין אפשר לראות מעט רובד.'
  ],teeth+deposits+path(gum+'L482 65Q360 35 265 63Q114 33 43 66Z',paint('tissue'))+
    line(gum,'#ffb899',4)+
    fade(touch,arrow(x+97,91,0,mint,.93))+handle+foam+
    times(3,i=>fade(ease(t,.19+i*.27,.37+i*.27),sparkle(119+i*142,181,1.4,cyan)+sparkle(130+i*142,192,.6,'#5bc0ca'))));
}


// The iris changes its opening while the outer eye stays the same size.
// Both eyelids share corner points, so they meet along a curve at mid-blink.
function eye(t,step,blink) {
  const close=blink?ease(t,.06,.47)*(1-ease(t,.53,.95)):0;
  const clean=blink?ease(t,.51,.97):0;
  const light=blink ? .38 : ease(t,0,1);
  const r=fmt(56-36*light);
  const upper=fmt(27+184*close), lower=fmt(268-57*close);
  const brow='M123 96C251 -6 399 9 474 108Q395 42 319 50Q224 52 143 109Z';
  const top=`M126 160C219 ${upper} 394 ${upper} 480 157`;
  const bottom=`M126 160C219 ${lower} 394 ${lower} 480 157`;
  const outline=top+`C394 ${lower} 219 ${lower} 126 160Z`;
  const iris=at(312,151,
    dot(0,0,91,'#1a5262',ink,4)+dot(0,0,85,paint('jade'))+
    times(53,i=>at(0,0,line(`M${r-1} 0Q${r+8} ${(i%3)*2-2} ${65+(i%6)*3} 0`,
      ['#147793','#288e94',mint,'#144f69'][i%4],i%4===0?4:2),1,360*i/53))+
    dot(0,0,r+3,'#376770',mint,2)+dot(0,0,r,'#081833')+
    dot(-27,-37,12,chalk)+dot(-10,-48,5,chalk)+
    fade(.94,line('M23 66Q59 51 69 19',cyan,5)));
  const motes=blink?fade(1-ease(t,.15,.52),times(6,i=>
    dot(206+(i*59)%204,126+((i*41)%54)+40*close,2+i%3,'#b57b43'))):'';
  const film=blink?fade(.35+.6*clean,
    fade(.29,path(outline,cyan))+line(bottom,cyan,10)+
    fade(.38*clean,times(2,i=>at(214+i*134,146+i*27,path('M-8 65L37 -64H52L8 65Z',chalk),.87)))):'';
  const globe=path(outline,paint('pearl'))+
    clip('sclera',path(outline,ink),iris+
      oval(133,166,26,21,paint('tissue'))+
      fade(.21,line(top,ink,39))+motes+film)+
    line(bottom,'#9c5057',4)+line(top,'#4e3641',10)+
    times(6,i=>{
      const a=(i+1)/7;
      const [x,y]=cubic([126,160],[219,upper],[394,upper],[480,157],a);
      return at(x,y,line('M0 0Q11 -6 11 -17','#593542',4.5),1,i*13-21+close*112);
    });
  const sun=halo(54,148,77)+dot(54,148,24,paint('honey'),chalk,2)+
    times(10,i=>at(54,148,line('M33 0H43',gold,5),1,36*i));
  const cue=blink?
    droplet(54,124,1.83)+fade(1-clean,arrow(56,191,t<.5?90:-90,cyan)):
    fade(.55+.45*light,at(52,147,at(-54,-148,sun),.54+light*.46))+
    fade(light,times(3,i=>line(`M100 ${130+16*i}L144 ${115+33*i}`,gold,4)));
  const face=path('M106 168Q183 17 312 21Q451 8 497 126Q511 182 473 218Q344 305 175 249Q117 225 106 168Z',paint('skin'),peach,2)+
    line('M164 215C228 258 385 267 446 214','#da725f',5)+
    path(brow,'#6b423d')+line('M166 81Q318 -7 433 71','#97634b',4)+
    line(`M153 145Q319 ${fmt(24+124*close)} 452 141`,'#cd7263',4);
  return scene(blink?'blink':'pupil',t,step,blink?'איך מצמוץ מפזר דמעות?':'איך האישון מגיב לאור?',blink?[
    'שכבת דמעות דקה מכסה את העין. באיור נראים חלקיקים זעירים על פניה.',
    'העפעפיים נסגרים ומסייעים לסלק חלקיקים.',
    'העין נפתחה ושכבת הדמעות התפזרה מחדש.'
  ]:[
    'באור חלש הפתח השחור במרכז העין רחב.',
    'הקשתית מסביב לפתח משנה את גודל האישון.',
    'באור חזק האישון הצטמצם. גודל העין עצמה נשאר זהה.'
  ],face+globe+cue+fade(clean,sparkle(220,117,1.56)+sparkle(391,146,.85)));
}


// Side view with the nasal cavity above the mouth. Smell particles stop at
// the receptor layer. Only the resulting nerve signal continues to the brain.
function cake() {
  return at(67,212,oval(0,33,58,9,paint('milk'))+
    path('M-47 -13L12 -36L47 -5L43 27Q0 38 -47 24Z','#ab6650','#713c40',3)+
    path('M-47 6Q-1 22 44 9V17Q0 28 -47 14Z','#ffe6b8')+
    path('M-49 -12L13 -40L50 -7Q49 11 37 4Q19 0 14 9T-7 6Q-13 2 -26 3Q-49 4 -49 -12Z',paint('milk'),chalk,2)+
    line('M-43 -11Q-6 5 40 -6','#ccb895',3)+
    dot(3,-30,12,paint('tissue'),'#e1566c',2)+dot(0,-35,3,chalk)+
    line('M6 -40Q6 -52 15 -54',mint,3)+line('M-21 -43Q-31 -53 -20 -64',chalk,3));
}
function dust(x,y,s=1,angle=0) {
  return at(x,y,times(5,i=>at(0,0,line('M0 -13V13',gold,2),1,i*36))+
    dot(0,0,8,paint('honey'),'#80534e',1.5)+dot(-3,-3,2,chalk),s,angle);
}
function aroma(t) {
  const curve = u=>u<.53?
    cubic([60,146],[91,86],[166,235],[186,172],u/.53):
    cubic([186,172],[201,151],[257,133],[276,100],(u-.53)/.47);
  const scent=times(9,i=>{
    const p=clamp(.035*i+t*.77);
    const [x,y]=curve(p);
    const drift=p<.38?9:3;
    return at(x+18*ease(p,.74,1)*cos(i*3),y+drift*sin(i*8),dot(-4,2,4,gold)+dot(0,-3,5,peach)+dot(5,2,4,'#ff8e56'));
  });
  const signal=ease(t,.69,.98);
  return cake()+scent+
    arrow(121,166,27,gold,.82)+arrow(243,122,-40,gold,.75)+
    fade(signal,oval(282,83,56,29,paint('halo'))+
      beads(t*1.5,u=>cubic([279,92],[288,45],[319,56],[397,40],u),5,5)+sparkle(399,38,1.45));
}
function sneezeAir(t) {
  const out=ease(t,.46,.88);
  const strike=ease(t,.02,.3);
  const spray=times(23,i=>{
    const p=(i*37%23)/23;
    const lower=i%2;
    const x=(lower?191:180)-out*(26+120*p);
    const y=(lower?217:183)+out*(sin(i*12)*17+15*p);
    return dot(x,y,1.7+i%3,cyan);
  });
  const exhale=fade(out,
    line('M389 264C390 150 336 158 278 153S206 157 183 177Q156 196 91 189',cyan,5)+
    line('M388 249Q353 212 303 214Q210 209 60 233',cyan,5)+
    arrow(91,189,184,cyan)+arrow(60,233,170,cyan)+spray);
  const stimulus=fade(wave(t,.01,.85),
    halo(222,138,40)+line('M221 136L227 123L235 132L248 113',gold,5)+sparkle(222,133));
  return fade(1-ease(t,.33,.5),
    arrow(122,186,4,cyan)+line('M42 174L91 182',cyan,5)+line('M57 202L94 193',cyan,4))+
    exhale+stimulus+
    dust(139+83*strike-174*out,188-50*strike**3+66*(1-(1-out)**3),1-t*.16,230*t);
}
function nose(t,step,sneeze) {
  const open=sneeze?ease(t,.36,.58):0;
  const lip=fmt(217+13*open);
  const outline=`M257 18Q220 29 226 73C225 99 180 120 160 145Q142 168 173 179L199 178Q211 189 193 201Q184 208 204 212Q185 ${lip} 204 ${lip+8}C202 244 225 271 258 271H427Q467 258 467 152T421 21Q350 -4 257 18Z`;
  const passage='M178 184C166 145 222 148 244 93Q260 75 320 85Q391 84 405 108Q425 125 415 186L413 267H358L361 182Q317 184 238 159Q207 151 193 185';
  const mouth=`M194 208Q261 183 325 199Q348 201 375 188L385 235Q323 230 283 224Q250 221 191 ${lip}Z`;
  const folds=times(2,i=>at(303+i*4,103+i*29,
    path('M84 -1Q37 -13 -8 0Q-21 8 -10 15Q2 22 28 12Q58 5 84 14',paint('tissue'),'#ffa58e',2)));
  const cells=times(6,i=>at(248+i*12,87+2*cos(i),
    line('M0 0L11 -30',gold,2.5)+oval(0,1,5,7,paint('jade'),mint,1.4)+
    line('M0 5V11L-5 15M0 11L4 15',mint,2.5)));
  const bulb=path('M270 54Q298 43 339 53Q359 57 387 34L405 41Q374 63 346 64Q331 63 320 68Q275 82 270 54Z',paint('honey'),peach,2);
  const forebrain=path('M290 43Q277 19 314 24Q337 6 353 21Q376 5 402 24Q430 19 433 51Q459 66 430 98Q407 69 340 73Q314 58 290 43Z',paint('tissue'),peach,3)+
    line('M323 24Q321 43 337 44M352 21Q355 35 371 32M420 40Q404 48 420 59','#a45156',4);
  const face=path(outline,paint('skin'),peach,3)+forebrain+
    line('M224 77Q242 67 254 72','#793f40',5)+
    path(passage,'#133c54','#bc6368',6)+folds+
    path(mouth,'#612e48','#c15760',3)+
    path('M219 218Q268 196 316 211Q358 203 363 237Q333 220 306 226Q261 217 219 218',paint('tissue'))+
    line('M204 200Q237 199 240 205',chalk,8)+fade(sneeze ? .35 : 1,cells+bulb);
  const labels=sneeze?[
    'גרגר אבק נכנס לאף ונוגע בשכבה הלחה שבפנים.',
    'קצות עצבים מופעלים, וכיוון תנועת האוויר משתנה.',
    'אוויר יוצא דרך האף והפה ונושא איתו חלקיקים וטיפות.'
  ]:[
    'חלקיקי ריח זעירים נעים באוויר מן העוגה אל האף.',
    'בשאיפה חלקיקי הריח מתקרבים לקולטנים בתקרת האף.',
    'החלקיקים הגיעו לקולטנים. אותות עצביים עוברים מהם אל המוח.'
  ];
  return scene(sneeze?'sneeze':'smell',t,step,sneeze?'איך מתעטשים?':'איך מריחים עוגה?',labels,
    face+(sneeze?sneezeAir(t):aroma(t)));
}

const drawings = {
  itch, sweat, sleep, memory, volume, balance, sugar, brush,
  pupil:(t,step)=>eye(t,step,false), blink:(t,step)=>eye(t,step,true),
  smell:(t,step)=>nose(t,step,false), sneeze:(t,step)=>nose(t,step,true)
};
export const senses = Object.fromEntries(Object.entries(drawings).map(([id,draw])=>
  [id,(t=0,step=0)=>draw(clamp(t),step)]
));

// Shared palette and drawing primitives for the related care tours.
export const anatomy = {
  tau, sin, cos, ink, dark, chalk, gold, mint, cyan, peach, coral, clamp, fmt, progress,
  ease, lerp, wave, times, path, line, oval, dot, group, at, fade, points, clip, paint,
  gradient, sparkle, halo, spark, arrow, beads, cubic, scene, droplet
};
