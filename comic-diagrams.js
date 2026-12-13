// Quantities on these pages are part of the puzzle. Keep the painted story
// behind the diagram and draw each countable object in story coordinates.
const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
const at = (x,y,art) => `<g transform="translate(${x} ${y})">${art}</g>`;
const path = (d,fill,stroke='none',w=1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const oval = (x,y,rx,ry,fill,stroke='none',w=1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const circle = (x,y,r,...paint) => oval(x,y,r,r,...paint);
const metal = (name,colors,vertical=false) =>
  `<linearGradient id="@${name}" x2="${+!vertical}" y2="${+vertical}">${colors.map((c,i)=>
    `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const glint = (x,y,s) => at(x,y,`<g transform="scale(${s})"><circle r="21" fill="url(#@glow)"/>
  <path d="M-14 0Q-1-1 0-17Q1-1 14 0Q1 1 0 17Q-1 1-14 0" fill="#fffee2"/></g>`);
const gold='url(#@gold)', amber='url(#@amber)', ink='#53221a', vanilla='#fff1b3';

function saucers() {
  const centers = [
    [[192,357],[249,360],[185,399],[244,402]],
    [[400,353],[452,354],[393,395],[450,397]],
    [[599,356],[657,357],[600,398],[658,398]],
  ];
  const coin = (x,y) => at(x,y,`<g data-coin="">
    ${oval(0,4,26,22,'#673627')}
    ${oval(0,1,26,22,gold,ink,2)}
    ${oval(0,-2,24,19,amber,'#964516',1.8)}
    ${oval(0,-2,19,15,'none','#bb5d10',2)}
    ${path('M-21-7Q-14-25 10-19M-10 9Q6 17 17 4','none',vanilla,2)}
    ${path('M-12-2L-5-5L0-13L4-6L13-2L5 1L0 8L-4 1Z',vanilla,'#bf610f',1.2)}
    </g>`);
  // Kepler's last talon has just let go of the fourth piece.
  const feather=`<defs>${metal('plume',['#9d576a','#cf8b91','#945375','#542438'])}</defs>`+
    path('M220 278Q235 254 252 269Q262 288 258 314Q253 343 238 339Q216 338 218 307Z',
      'url(#@plume)','#4b2534',3)+
    path('M222 290Q228 281 230 275M228 304L235 296L239 309L245 299M223 316Q226 330 234 333','none','#edafa0',2.5)+
    path('M254 312Q248 325 239 322Q243 335 257 342Q250 329 254 312','#63333e','#431928',2);
  return feather + centers.map(row=>row.map(([x,y])=>coin(x,y)).join('')).join('')+
    glint(171,355,.7)+glint(435,341,.95)+glint(677,392,.8);
}

function satchels() {
  // Leave both leather bags exposed. Each rolled rim belongs to one coin.
  return oval(580,417,71,8,'#73291399') + repeat(12,i=>{
    const x=579+[1,-2,1,3,-1,1][i%6];
    return at(x,417-i*21,`<g data-coin="">
      ${path('M-54-22Q-54-25-49-25H49Q54-25 54-22V-4Q54 0 49 0H-49Q-54 0-54-5Z',gold,ink,2.5)}
      ${path('M-50-20H49M-49-3H48','none',vanilla,1.7)}
      ${repeat(18,j=>path(`M${j*5.65-48}-17v10`,'none','#88361866',2.2))}
      ${path('M-48-17V-7M20-18V-6','none','#fff5d2bb',3)}
      ${i===11 ? oval(0,-23,53,8.5,amber,ink,2)+oval(0,-24,46,5.2,'none',vanilla,1.6) : ''}
    </g>`);
  }) + glint(598,157,1.3) + glint(528,310,.75);
}

// Project the seven stars around the north celestial pole. Use the same
// puncture pattern in the folded paper and at the window. Coordinates are
// right ascension in hours, declination in degrees, from handle tip to rim.
const dipper=[[13.79,49.31],[13.4,54.93],[12.9,55.96],[12.26,57.03],
              [11.9,53.69],[11.03,56.38],[11.06,61.75]].map(([ra,dec])=>{
  const angle=((ra-11.06)*15+35)*Math.PI/180;
  const r=(90-dec)*6.55;
  return [Math.round(618-r*Math.sin(angle)), Math.round(122+r*Math.cos(angle))];
});
function pinholes(r,light) {
  return dipper.map(([x,y])=>at(x,y,`<g data-hole="">
    ${circle(0,2,r+1.5,'#ffeda8')}
    ${circle(0,0,r,'#0b1638','#7b411d',1.7)}
    ${light ? glint(0,1,.47) : ''}
  </g>`)).join('');
}
function unfolded() {
  const glare=[[314,24],[291,47],[326,60],[357,55],[298,78],[335,94],[277,20]];
  return `<g transform="translate(93 236) scale(.51 .42) skewX(-4)">${pinholes(11,false)}</g>`+
    glare.map(([x,y],i)=>at(x,y,`<g data-light="">
      ${circle(0,0,26,'url(#@glow)')}${oval(0,0,i===6?8:7,8,'#fffbc3')}
    </g>`)).join('');
}
// The pointing feathers in the painted sky mark Alkaid and Polaris.
// Project the paper onto those two endpoints while keeping a straight line
// from Merak through Dubhe toward the pole.
function northSky() {
  const project=([x,y])=>[Math.round(723+1.6*(x-618)-.548*(y-122)),Math.round(151+.502*(x-618)+.92*(y-122))];
  const stars=dipper.map(project);
  const skyline='M217-1H795L758 108L721 151Q641 179 530 266L327 298L296 185L265 92L216 144Z';
  return `<defs>
    ${metal('sky',['#0b1430','#202350','#35244a','#152344','#284071'],true)}
    <radialGradient id="@halo"><stop offset=".72" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    <mask id="@night"><ellipse cx="470" cy="95" rx="271" ry="177" fill="url(#@halo)"/></mask>
    <clipPath id="@field">${path(skyline,'black')}</clipPath>
    </defs>
    <g clip-path="url(#@field)"><g mask="url(#@night)">
      ${path(skyline,'url(#@sky)')}
      ${repeat(179,i=>circle(213+i*241%550,i*89%275,.35+i%4*.4,i%3 ? '#ffedba88' : '#e2f7fe66'))}
      </g><path d="M${stars.concat([stars[3]]).map(p=>p.join(' ')).join('L')}" stroke="#ffdb9d" stroke-width="2.6" fill="none" stroke-dasharray="6 8"/>
    </g>
    ${stars.map(([x,y])=>`<g data-star="">${glint(x,y,1.24)}${circle(x,y,6.5,'#fffadb')}</g>`).join('')}
    ${glint(723,151,1.3)}`;
}

function windowChart() {
  const card=path('M314 132L385 107L403 112L462 99L539 103L561 97L679 81L673 160L666 173L670 184L646 288L610 368L455 350L408 341L321 313Z','url(#@paper)','#522947',4);
  const clasp='M320 107Q359 94 376 120Q384 140 340 129Q362 144 349 156Q345 162 324 154Q311 169 302 201L277 217L252 179Q256 128 320 107Z M386 325Q400 301 438 300Q450 300 450 312Q464 311 466 324L463 337Q474 339 466 352L450 371L423 388L368 378L369 350Z';
  return `<defs>
    ${metal('paper',['#dc8a4c','#f3c17d','#ffe2a3','#ffce87','#d58b47'])}
    <clipPath id="@grip">${path(clasp,'black')}</clipPath>
    </defs>
    ${card}
    ${path('M351 142L661 101L640 207M329 256L336 301L609 353L643 262','none','#af6a39',1.6)}
    ${path('M349 148L654 107M337 295L606 348','none','#fff2b0',1.8)}
    ${path('M'+dipper.concat([dipper[3]]).map(p=>p.join(' ')).join('L'),'none','#b36d3e',3.2)}
    ${pinholes(9,true)}
    ${at(618,122,
      path('M-22 5Q-23-4-37-9Q-19-6-19-12Q-23-23-16-17Q-9-10-9-26Q0-13 15-22Q10-11 25-14Q14-8 29-3Q18 0 18 11Q18 21 9 17Q6 14 2 28Q-2 14-17 27Q-11 12-22 5Z','#35233e')+
      circle(0,0,19,'#27192e')+oval(-7,-9,7,4,'#795077')+circle(-28,8,3,ink)+circle(-20,-25,2,ink)+circle(19,20,2,ink))}
    <use href="#@picture" clip-path="url(#@grip)"/>`;
}

function tideChart() {
  const margin='M62 166L174 101L375 31L473 10L481-20H667L735 83L754 229L697 245L680 249L654 222L637 222L632 256L543 303L449 300L366 288L312 298L290 299L268 323L152 312L71 324Z';
  const hand='M416 299L376 263Q361 233 379 223Q395 213 411 226L455 267Q476 256 499 274Q530 262 553 285L578 306L545 350L455 369Z';
  const coast='M67 310L68 135L653-49L737 72L760 146Q448 78 133 225L123 309Z';
  const facades=['#c87751','#f1d186','#e3a276','#f7dcaa','#a7ac9d'];
  const cottages=repeat(17,i=>{
    const y=Math.round(99+Math.pow(i-12,2)*.47);
    const roof=['#42506a','#8b4f46','#b84f32'][i%3];
    return at(170+32*i,y,`<g transform="rotate(${Math.round((i-12)*1.5)})">
      ${path('M-13 3V-26L0-41L14-26V3Z',facades[i%5],'#8e532e',1.3)}
      ${path('M-17-24L0-44L18-24H12L0-36L-11-24Z',roof,'#64331d')}
      ${path('M-9-20h6v7h-6ZM4-20h6v7H4ZM-4 2V-9h8V2Z','#404359')}
    </g>`);
  });
  const piers=repeat(7,i=>{
    const x=215+79*i;
    const y=Math.round(120+(x-544)**2*.00052);
    return at(x,y,`<g data-pier="">
      ${path('M-11 0L-5 101H22L13-3Z','#11485999')}
      ${path('M-13-4H13V84H-13Z','#a86132','#572e21',3)}
      ${path('M-14-4H12V77H-14Z','#f6cb83','#74361a',2)}
      ${repeat(9,j=>path('M-12 '+(j*8)+'h22','none',j%2?'#ba773c':'#d9a665',1.6))}
      ${path('M-13 3V76H11','none','#fff2b2',2)}
      ${[-12,12].map(a=>circle(a,77,4,'#d19c69',ink,2)).join('')}
      ${i===2 ? `<g data-butter="">
        ${path('M-14 10C-43 13-38 43-18 49C-14 68-3 55 16 63C37 68 45 37 26 27C18 4 11 15-14 10Z','#f9ae10','#b25f13',2.5)}
        ${path('M-29 28Q-26 13-12 15L14 18Q24 20 23 29L17 46Q12 57-16 42Z','#ffea69','#fffaaf',2)}
        ${path('M-18 20L11 23M-30 37L-21 43M18 58Q33 59 31 41','none','#fffaca',3)}
        ${glint(21,19,.75)}
      </g>` : ''}
    </g>`);
  });
  return `<defs>
    ${metal('sea',['#123846','#256874','#579294','#3f8987'],true)}
    <clipPath id="@inlet">${path(margin,'black')}</clipPath>
    <clipPath id="@finger">${path(hand,'black')}${circle(85,100,83,'black')}</clipPath>
    </defs>
    <g clip-path="url(#@inlet)">
      <rect width="800" height="360" fill="url(#@sea)"/>
      ${repeat(88,i=>at(71+i*179%710,133+i*59%190,path('M-8 0Q-4 4 0 0Q4 4 8 0','none','#ffebb35c',2)))}
      ${path(coast,'#e0c18b','#934b32',5)}
      ${path('M104 283V205Q372 72 747 125','none','#f6db9f',29)}
      ${path('M111 297L114 209Q396 65 749 124','none','#ad7545',2)}
      ${cottages}
      ${path('M672-4L722 72L747 221','none','#a0553b',3)}
      ${piers}
      ${path('M139 212H169V201L192 218L169 235V225H139Z','#bc4630','#fff2ae',3)}
    </g>
    <use href="#@picture" clip-path="url(#@finger)"/>`;
}

function portrait(i) {
  const hair=['#593327','#422b26','#683f2f','#381f1d','#865236','#452421'][i];
  const dress=['#f0cd92','#8d5140','#b47a4e','#ffdb9a','#6d4538','#a96343'][i];
  const skin=['#f3c48f','#d99661','#ffd597','#b97554','#ffd296','#f5ba83'][i];
  const pose=[-5,3,-4,7,1,-4][i];
  const height=[110,98,105,96,109,110][i];
  const dark='#482627';
  const hat=`${path('M-21-16Q-21-32 0-31Q20-32 21-16Z',dress,dark,2)}
    ${path('M-19-19H19','none',hair,5)}
    ${oval(0,-15,28,5,dress,dark,2)}`;
  const bow=path('M0-17Q-27-7-18-30L0-23Q24-35 19-11Z',dress,dark,2)+circle(0,-20,4,vanilla,dark,1);
  const curls=repeat(9,j=>circle(19*Math.cos(j*.39),2+24*Math.sin(j*.39),7,hair,dark,1));
  return at(44+i*54,height,`<g data-girl="">
    ${oval(0,3,23,27,hair,dark,2)}
    ${curls}
    ${path('M-16 58Q-38 40-24 25L-9 19H9L25 25Q35 43 16 57L30 126H-31Z',dress,dark,2.3)}
    ${path('M-19 61L-17 36M18 60L17 35M-13 69L-18 112M0 69V112M12 69L20 109','none','#63332e99',2.3)}
    ${path('M-19 59H18V66H-19Z',hair)}
    ${path('M-14 20Q-15 36 0 30Q16 37 15 20Z',vanilla,dark,1.5)}
    ${repeat(3,j=>circle(0,38+j*8,2,vanilla,dark,1))}
    <g transform="rotate(${pose})">
      ${oval(0,0,19,21,skin,dark,2)}
      ${path('M-19-1Q-23-26 0-24Q25-25 20 5Q13 1 8-12Q-3-2-19-1Z',hair,dark,1.5)}
      ${[-8,8].map(x=>circle(x,2,2.5,dark)+circle(x-.7,1,.85,vanilla)+oval(x*1.3,8,4,2,'#a5453055')).join('')}
      ${path('M-5 10Q0 16 6 10','none',dark,1.9)}
      ${i%2===0 ? hat : bow}
    </g>
  </g>`);
}
function album() {
  const hand='M562 326Q568 301 609 267L629 295L594 321Q572 341 562 326Z';
  const mount='M0 0H401V209H0Z';
  return `<defs>
    <clipPath id="@print">${path(mount,'black')}</clipPath>
    <clipPath id="@hand">${path(hand,'black')}</clipPath>
    ${metal('sunset',['#daaa75','#ffe2ab','#e8b679','#ba7b52'],true)}
    </defs>
    <g transform="matrix(1 -.215 .446 .923 177 303)">
      ${path('M-6-5H407V215H-6Z','#fae0af','#844e31',2)}
      <g clip-path="url(#@print)">
        ${path(mount,'url(#@sunset)')}
        ${circle(241,51,28,vanilla)}
        ${path('M0 56Q19 24 60 51Q83 36 139 56ZM128 36Q177 11 206 36Z','#fff0cb88')}
        ${path('M0 75L77 71L113 63L142 77L401 72V209H0Z','#aa7850')}
        ${path('M0 85H180M228 81H399M120 90H225','none','#ffebb7',3)}
        ${path('M245 84Q300 61 401 64V96Z','#7a5034')}
        <g transform="translate(315 8)">
          ${path('M-18 64L-9 20H9L19 64Z',vanilla,ink,2)}
          ${path('M-11 30H11L15 42H-14Z','#914831')}
          ${path('M-16 21H16M-9 21V8H9V21','none',ink,3)}
          ${path('M-16 9L0-2L16 9Z',ink)}
          ${path('M-6 10H6V20H-6Z',vanilla)}
        </g>
        ${path('M84 26Q91 20 96 27Q102 20 108 23M104 34Q114 30 117 37Q123 32 129 33','none','#854b36',2)}
        ${repeat(6,portrait)}
        ${path(mount,'none','#632b1c',5)}
      </g>
      ${path('M-8-7H26L-8 24ZM409-7V25L377-7ZM410 216H380L410 186Z',gold,ink,1.5)}
    </g>
    <use href="#@picture" clip-path="url(#@hand)"/>`;
}

// The same circular pitch on both wheels gives a pitch radius proportional
// to tooth count. Offset the smaller wheel half a tooth so the pair meshes.
function wheel(n, x, shift) {
  const r=n*5;
  const point=(tooth,radius)=>{
    const t=(tooth+shift)*2*Math.PI/n;
    return [Math.round(radius*Math.sin(t)*10)/10, -Math.round(radius*Math.cos(t)*10)/10];
  };
  const profile='M'+repeat(n,i=>[[-.5,-12],[-.33,-12],[-.17,9],[.17,9],[.33,-12]]
    .map(([fraction,extra])=>point(i+fraction,r+extra).join(',')+' ').join(''))+'Z';
  const metalColor=n===12?'url(#@copper)':gold;
  const inside=r-23;
  return at(x,301,`<g data-teeth="${n}">
    <g transform="translate(0 6)">${path(profile,'#78350e','#2c1923',3)}</g>
    ${path(profile,metalColor,'#422124',1.5)}
    ${path(profile,'none','#ffefb2',1.3)}
    ${circle(0,0,inside,'#154147','#8c431a',3)}
    ${circle(0,0,inside-4,'none','#fcde91',1.4)}
    ${repeat(6,j=>`<g transform="rotate(${j*60})">
      ${path(`M-11 0L-6 -${inside-14}l-8-16h28l-8 16L11 0Z`,metalColor,'#783a1e',2)}
      ${path(`M-7-15L-3 -${inside-9}`,'none',vanilla,1.5)}
    </g>`)}
    ${repeat(n,i=>circle(...point(i,r-17),1.8,'#6c3718'))}
    ${circle(0,0,20,amber,ink,2)}${circle(0,0,13,gold,ink,2)}
    ${path('M-7-3L-3-8L8 2L4 7Z','#642420')}
    ${at(0,-r+21,circle(0,0,16,'#7d1820','#fff3b5',2.5)+
      path('M0-13L4-4L13-4L6 3L8 11L0 7L-8 11L-6 3L-13-4L-4-4Z','#fff9cd',ink,1))}
  </g>`);
}
function gears() {
  const chassis='M341 356Q363 200 508 206L617 141L824 144V498H387Z';
  return `<defs>${metal('copper',['#96351a','#ffc977','#e8813f','#a52d12','#ed9f51'])}
    ${metal('blue',['#1e4a55','#0f2432','#102e37','#244348'])}</defs>
    ${path(chassis,'url(#@blue)',ink,8)}
    ${path(chassis,'none',gold,4)}
    ${[0,1,2].map(i=>path('M412 '+(451+9*i)+'H807','none','#0f242d',4)).join('')}
    ${[[375,343],[497,225],[764,176],[765,447],[444,432]].map(([x,y])=>circle(x,y,9,gold,ink,2)+path(`M${x-4} ${y+3}l8-6`,'none',ink,2)).join('')}
    ${wheel(24,632,0)}${wheel(12,452,.5)}
    ${glint(716,213,.96)}${glint(408,273,.8)}`;
}

// Rectangular timing slots are one unit wide, with one unit of silence
// between symbols and three between letters. The signal always runs LTR.
function pulse(x,y,units,u) {
  const w=units*u, h=u;
  return at(x,y,`<g data-beats="${units}">
    <rect x="-4" y="-4" width="${w+8}" height="${h+8}" rx="${h/2+4}" fill="#ff921f" opacity=".35"/>
    <rect width="${w}" height="${h}" rx="${h/2}" fill="#fff5a9" stroke="#ffb53e" stroke-width="2"/>
    ${path(`M${w*.3} ${u/3}H${w*.7}`,'none','#fffbd8',u/4)}</g>`);
}
function telegram(groups,side,letters='') {
  const measures=groups.map(word=>[...word].reduce((width,s)=>width+(s==='-'?4:2),-1));
  const count=measures.reduce((n,i)=>n+i+3,-3);
  const u=count>20?19:23;
  const width=count*u+89;
  const height=letters ? 108 : 84;
  const x=side==='right'?775-width:side==='left'?26:(800-width)/2;
  let left=57;
  return at(x,452-height,`
    <rect x="-7" y="-6" width="${width+14}" height="${height+18}" rx="20" fill="#3c1420"/>
    <rect x="-4" y="-4" width="${width+8}" height="${height+8}" rx="16" fill="url(#@gold)"/>
    <rect width="${width}" height="${height}" rx="15" fill="#2e1930" stroke="#77413e" stroke-width="3"/>
    ${path('M15 39H29V32L41 42L29 52V45H15Z','#fedf97')}
    ${groups.map((word,i)=>{
      const begin=left;
      const w=measures[i]*u;
      const signal=[...word].map(s=>{
        const size=s==='-'?3:1;
        const lamp=pulse(left,42-u/2,size,u);
        left+=(size+1)*u;
        return lamp;
      }).join('');
      left+=2*u;
      return `<g data-morse="${word}">
        <rect x="${begin-u*.75}" y="12" width="${w+u*1.5}" height="59" rx="13" fill="#693534" stroke="#b86f4a" stroke-width="1.8"/>
        ${signal}
        ${letters[i]?`<text class="cb-signal-letter" x="${begin+w/2}" y="100">${letters[i]}</text>`:''}
      </g>`;
    }).join('')}`);
}
function decoder() {
  const lens='M513 148L676 111L695 212L497 254Z';
  return `<defs>${metal('lens',['#32182a','#583132','#261527','#371624'],true)}</defs>
    ${path(lens,'url(#@lens)')}
    <g transform="matrix(1 -.212 -.1 1 530 143)">
      ${[0,1].map(i=>at(0,i*57,repeat(3,k=>
          `<rect x="${k*47}" width="47" height="48" rx="3" fill="#572c33" stroke="#ffac61" stroke-width="1.8"/>`)+
         pulse(1,1,i===0?1:3,46)+path('M47 2v44M94 2v44','none','#835433a8',2))).join('')}
    </g>`;
}
function scope() {
  const units=[3,1,1,1];
  let x=433;
  const pulseTrain=units.map(n=>{
    const d=`H${x}V271h${19*n}V315`;
    x+=(n+1)*19;
    return d;
  }).join('');
  const wave='M417 315'+pulseTrain+'H648';
  return `<defs>
    ${metal('screen',['#082622','#103e28','#092a28'],true)}
    <clipPath id="@scope">${path('M414 249L649 240V340H414Z','black')}</clipPath>
    <clipPath id="@pointer">${path('M396 295L424 290Q429 304 407 310L394 311Z','black')}</clipPath>
    </defs>
    <g data-morse="-..." clip-path="url(#@scope)">
      <rect x="409" y="237" width="250" height="110" fill="url(#@screen)"/>
      ${repeat(13,i=>path('M'+(414+i*19)+' 240V344','none','#326043',1.7))}
      ${repeat(6,i=>path('M411 '+(249+i*22)+'h240','none','#326043',1.7))}
      ${path(wave,'none','#70ee575e',15)}${path(wave,'none','#b1fa6d8c',9)}${path(wave,'none','#efffc1',5)}
    </g>
    <use href="#@picture" clip-path="url(#@pointer)"/>`;
}
function measuringCup() {
  // Existing meniscus is at y=298. Keep it visibly continuous across the
  // new scale by painting a second band of blue up to exactly that height.
  const unit=52,zero=402;
  return `<defs>
      ${metal('gauge',['#ca9451','#fce8b8','#f5d698','#af653b'])}
      ${metal('water',['#337789','#90d3dc','#3f8b9e'])}
    </defs>
    <rect x="527" y="88" width="90" height="331" rx="16" fill="url(#@gauge)" stroke="#88582e" stroke-width="2.2"/>
    <rect x="531" y="298" width="84" height="116" rx="5" fill="url(#@water)"/>
    ${path('M519 297H632','none','#f0ffff',5)}
    ${path('M547 142V402','none','#18242d',6)}
    ${repeat(6,i=>`<path data-tick="${i}" d="M547 ${zero-i*unit}h51" stroke="#192630" stroke-width="7"/>`)}
    <text x="573" y="131" class="cb-measure">50</text>
    <text x="573" y="393" class="cb-measure">0</text>`;
}
function concertClock(position,minutes=11) {
  // Each minute also advances the hour hand 0.5°.
  return `<defs>${metal('ivory',['#b27746','#f9c17c','#ffe6aa','#f8cb7c','#c57a42'])}</defs>
    <g transform="${position}">
      ${circle(0,0,90,'url(#@ivory)',ink,4)}
      ${circle(0,0,83,'none',vanilla,2)}
      ${repeat(60,i=>`<g transform="rotate(${i*6})">${path('M0-82V'+(i%5?-78:-69),'none',ink,i%5?2:5)}</g>`)}
      ${[12,3,6,9].map((n,i)=>`<text class="cb-hour" x="${[0,55,0,-55][i]}" y="${[-47,8,61,8][i]}">${n}</text>`).join('')}
      <g data-hour="10" transform="rotate(${10*30+minutes*.5})">${path('M0-50L-7-35L-4-28L-3 12H3L4-28L7-35Z','#432437',ink,1.5)}</g>
      <g data-minute="${minutes}" transform="rotate(${minutes*6})">${path('M0-77L-6-61L-3-41L-2 17H2L3-41L6-61Z','#9a2426','#5f1519',2)}</g>
      ${circle(0,0,10,gold,ink,3)}
    </g>`;
}

function corkTank() {
  // From the dry base (385) to the target (33) are four equal 88px steps.
  // The cork straddles the meniscus, not the full mark.
  return `<defs>
    ${metal('glass',['#ebd688','#536065','#36595a','#627574','#294956','#f1d39b'])}
    ${metal('deep',['#b0cfc1','#578797','#165079','#367b95','#b5d3bf'])}
    ${metal('plug',['#7a3017','#be6422','#eea341','#bd6220','#83351a'])}
    </defs>
    <rect x="45" y="0" width="159" height="385" fill="url(#@glass)"/>
    <rect x="45" y="121" width="159" height="264" fill="url(#@deep)"/>
    ${repeat(17,i=>circle(72+i*151%111,171+i*37%188,2+i%5,'none','#e1f8ff9e',2))}
    ${path('M46 33H202','none','#4febff',7)}
    ${[33,121,209,297,385].map(y=>path('M45 '+y+'h26','none',vanilla,5)).join('')}
    ${oval(124,121,80,11,'#66b3c2','#efffff',4)}
    ${path('M89 97L92 138Q136 154 177 137L182 97Z','url(#@plug)','#713117',3)}
    ${repeat(47,i=>circle(98+i*41%74,110+i*11%25,.9+i%8*.3,'#6d2c1788'))}
    ${oval(135,97,47,9,'#fec468',vanilla,3)}
    ${repeat(18,i=>oval(103+i*43%64,93+i*11%9,2.3,1.2,'#763107ba'))}
    ${path('M48 122Q127 139 201 121','none','#c6eeff99',4)}
    ${path('M57 0V379M195 0V381','none','#fff8d8ba',8)}
    ${path('M68 0V373M173 3V64','none','#fffdeb44',4)}
    ${glint(184,118,.76)}`;
}

const diagrams={
  'luma-6':['שעת המופע המקורית על השעון. עשר ועשר דקות.',()=>concertClock('translate(670 86) scale(.78 .83)',10)],
  'luma-40':['ההזמנה החדשה על לוח המודעות. המחוגים מראים עשר ואחת עשרה דקות.',()=>concertClock('translate(431 106) scale(.75 .83)')],
  'luma-45':['הפקק על פני המים בגובה שלושה רבעים מהדרך לקו הכחול.',corkTank],
  'luma-19':['שישה סימונים מחלקים את הכוס לחמישה רווחים שווים. המים במרחק שני רווחים מהאפס.',measuringCup],
  'luma-41':['שעון המופע מכוון לעשר ואחת עשרה דקות.',()=>concertClock('matrix(.527 -.02 .015 1 483 289)')],
  'roni-5':['משמאל לימין שלוש קבוצות. קו, נקודה, ואז קו ונקודה צמודים.',()=>telegram(['-','.','-.'],'left')],
  'roni-6':['שורה עליונה, נקודה. שורה תחתונה, קו. הרשת עוזרת להשוות את האורכים.',decoder],
  'roni-7':['קו, נקודה, קו ונקודה ברצף אחד בלי רווחים בין האותיות.',()=>telegram(['-.-.'],'right')],
  'roni-8':['האות הראשונה היא טי והשנייה אי. בקבוצה השלישית קו ואחריו נקודה.',()=>telegram(['-','.','-.'],'right','TE')],
  'roni-20':['בצג השידור רואים פעימה ארוכה ואחריה שלוש פעימות קצרות.',scope],
  'roni-21':['שלוש קבוצות משמאל לימין. קו ושלוש נקודות. שתי נקודות וקו. שלוש נקודות.',()=>telegram(['-...','..-','...'],'middle')],
  'kepler-18':['שלוש צלוחיות ושנים עשר מטבעות זהב על השולחן של קפלר.',saucers],
  'kepler-24':['שני תיקי דואר ולצידם ערמה של שנים עשר מטבעות זהב.',satchels],
  'kepler-40':['שבעה חורים עגולים בדף ושבע נקודות אור על מצחו של קפלר.',unfolded],
  'kepler-43':['שבעה כוכבים בעגלה הגדולה. שני הכוכבים בקצה הקערה מצביעים אל כוכב רחוק.',northSky],
  'kepler-44':['שבעה חורים בצורת העגלה הגדולה וכתם דיו ליד הפינה העליונה של הדף.',windowChart],
  'pip-10':['מפת הנמל עם שבעה רציפים. חץ מראה את הכניסה ויש כתם חמאה על אחד הרציפים.',tideChart],
  'pip-29':['בתמונה הישנה שבאלבום שש ילדות עומדות לפני המגדלור.',album],
  'nitza-8':['גלגל גדול עם עשרים וארבע שיניים וגלגל קטן עם שתים עשרה. שני הכוכבים למעלה.',gears],
};

export function diagram(speaker,page) {
  const key=speaker+'-'+page;
  const entry=diagrams[key];
  if(!entry) return '';
  const [label,draw]=entry;
  const slot=(page-1)%5;
  const chapter=Math.ceil(page/5);
  const src='./assets/comic/'+speaker+'-'+(slot===0?'scene-':slot===1?'':'p'+(slot+1)+'-')+chapter+'.webp';
  return `<svg class="cb-art cb-diagram" viewBox="0 0 800 480" role="img" aria-label="${label}" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      ${metal('gold',['#b25b19','#ffe597','#db8530','#ffb650','#fff1ac','#c2691b','#ffe080'])}
      ${metal('amber',['#fff2a6','#ffd051','#f89020','#ca6818'],true)}
      <clipPath id="@bounds"><rect width="800" height="480"/></clipPath>
      <radialGradient id="@glow"><stop stop-color="#fff9c5"/><stop offset="1" stop-color="#ffc42a" stop-opacity="0"/></radialGradient>
      <pattern id="@grain" width="126" height="121" patternUnits="userSpaceOnUse">
        <filter id="@texture" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".46" numOctaves="2" stitchTiles="stitch"/>
          <feColorMatrix type="saturate" values="0"/>
        </filter>
        <rect width="126" height="121" filter="url(#@texture)"/>
      </pattern>
    </defs>
    <image id="@picture" width="800" height="${key==='luma-40'?535:480}" clip-path="url(#@bounds)" preserveAspectRatio="none" href="${src}"/>
    ${draw()}
    <rect width="800" height="480" fill="url(#@grain)" opacity=".34" style="mix-blend-mode:overlay"/>
  </svg>`.replaceAll('@','cb-'+key+'-');
}
