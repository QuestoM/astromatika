import {foldModel, towerModel, heights, turnModel, cogsModel, netsModel} from './mind-spatial-models.js';

// The framework uses these descriptions on the map and in the spoken introduction.
export const spatial = [
  {
    id:'fold', title:'סודות הקיפול',
    hook:'חור אחד בנייר מקופל. כמה חורים תגלי כשתפתחי אותו?',
    intro:'מקפלות לפי החצים ומנקבות דרך כל השכבות. כשפותחים קיפול, כל חור מופיע גם מעבר לקפל, באותו מרחק.',
    make:(level,seed)=>fold(level,seed),
  },
  {
    id:'tower', title:'מגדלי הקרח',
    hook:'איך נראית עיר הקרח מהמצלמה שעל המזח?',
    intro:'בתוכנית כל מספר הוא גובה של מגדל בקוביות. הביטי מכיוון המצלמה. בכל טור רואים עד לראש המגדל הכי גבוה.',
    make:(level,seed)=>tower(level,seed),
  },
  {
    id:'turn', title:'חותמת בסיבוב',
    hook:'סובבי את החותמת בדמיון. תזהי גם את הזיוף?',
    intro:'כל חץ מסובב את החותמת ברבע סיבוב. כל הסמלים זזים יחד ושומרים על הסדר שלהם מסביב למרכז.',
    make:(level,seed)=>turn(level,seed),
  },
  {
    id:'cogs', title:'שעון גלגלי השיניים',
    hook:'סיבוב קטן כאן. מה יקרה בקצה השני של השעון?',
    intro:'שני גלגלי שיניים שנוגעים זה בזה מסתובבים בכיוונים הפוכים. גלגל עם חצי מכמות השיניים מסתובב פי שניים.',
    make:(level,seed)=>cogs(level,seed),
  },
  {
    id:'nets', title:'הקובייה הנסתרת',
    hook:'איזה ציור יתחבא בתחתית הקובייה?',
    intro:'לפנייך קובייה שפרשנו על השולחן. קפלי אותה בדמיון. הריבוע המסומן יהיה למעלה. מה יהיה מולו למטה?',
    make:(level,seed)=>nets(level,seed),
  },
];


const ink = '#192e46', cream = '#fff8de', mint = '#87e1d2', gold = '#ffc35d', blue = '#367b99';
const draw = (count,part) => Array.from({length:count},(_,i)=>part(i)).join('');
const group = (x,y,scale,body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const path = (d,fill=ink,width=0,stroke=ink) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const rect = (x,y,w,h,r,fill,sw=0,stroke=ink) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke-width="${sw}" stroke="${stroke}"/>`;
const circle = (x,y,r,fill,sw=0,stroke=ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${sw}" stroke="${stroke}"/>`;
const digit = (x,y,text,size,fill=ink) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-family="Rubik,Arial,sans-serif" font-weight="800" fill="${fill}" text-anchor="middle">${text}</text>`;
const drawing = (width,height,body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" dir="ltr" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const board = body => drawing(500,220,body);
const tile = (body,label,retry) => ({label,art:drawing(140,80,body),...(retry?{retry}:{})});
// Where things are on the board, as [x, y, width, height]. A narrow screen can
// put the parts of a drawing one above the other, and every screen can leave
// out the empty margins. Parts come in reading order.
const area = (cx,cy,w,h,pad=4) => [cx-w/2-pad,cy-h/2-pad,w+2*pad,h+2*pad].map(n=>Math.round(n*10)/10);
// Every frame below is already in its solved position. The motion layer
// only replays the working, and neither changes nor hides any choices.
const motion = (kind,delay,body,vars='')=>
  `<g class="ms-${kind}" style="--ms-wait:${delay}ms;${vars}">${body}</g>`;

// Drawn in a radius of 20. Shape differences survive both small sizes and
// loss of colour. The last six designs on the stamp have fourfold symmetry.
function flower() {
  return draw(8,i=>`<g transform="rotate(${i*45})">${circle(0,-11,7.5,'#f67b81',2)}</g>`)+circle(0,0,8,gold,2);
}
const motifs = {
  'ניצוץ':path('M0 -22 L6 -6 22 0 6 6 0 22 -6 6 -22 0 -6 -6Z',gold,2.6),
  'כוכב':path('M0 -21 L6 -7 21 -7 10 4 13 19 0 11 -13 19 -10 4 -21 -7 -6 -7Z',gold,2.6),
  'לב':path('M0 18 Q-26 -1 -17 -13 Q-10 -21 0 -11 Q10 -21 17 -13 Q26 -1 0 18Z','#ec6179',2.6),
  'ירח':path('M6 -18 A19 19 0 1 0 18 7 A16 16 0 0 1 6 -18Z','#ab8be2',2.6),
  'טיפה':path('M0 -21 Q-14 -4 -14 5 A14 14 0 0 0 14 5 Q14 -4 0 -21Z','#44bae1',2.6)+path('M-7 3 Q-9 8 -4 11','none',3,cream),
  'ברק':path('M-1 -19 H15 L4 -4 H17 L-10 21 -4 5 H-16Z','#ff883f',2.6),
  'פרח':flower(),
  'טבעת':circle(0,0,17.5,'#8372d1',2.6)+circle(0,0,8,cream,2.6),
  'פלוס':path('M-6 -18 H6 V-6 H18 V6 H6 V18 H-6 V6 H-18 V-6 H-6Z',mint,2.6),
  'מעוין':path('M0 -20 L20 0 0 20 -20 0Z','#4badd0',2.6),
  'שמש':draw(8,i=>`<g transform="rotate(${i*45})">${path('M0 -15 V-19','none',3.5)}</g>`)+circle(0,0,11,'#ff9a4e',2.6),
  'ריק':circle(0,0,3,'#bea981'),
};
const icon = (name,x,y,scale=1) => group(x,y,scale,motifs[name]);

// Paper folding. The sequence is read in Hebrew order, right to left. The
// dotted frame and the answer paper always have the original sheet's extent.
const foldDirection = {U:'למעלה',D:'למטה',L:'שמאלה',R:'ימינה'};
const arrowAngle = {U:-90,D:90,L:180,R:0};

function paper(m,part,punches,span,height,opening=false) {
  const {w,h} = m;
  const {width,height:rows,x,y,dir,vertical,axis}=part;
  const cell = Math.min(span/w,height/h);
  const left = x*cell, top = y*cell, a = width*cell, b = rows*cell;
  const outline = Math.min(3,cell*0.1);
  const folded = w!==width || h!==rows;
  let body = folded ? `<g stroke-dasharray="5 6">${rect(0,0,w*cell,h*cell,5,'#efece1',outline,'#938f94')}</g>` : '';
  body += rect(left,top+outline*1.4,a,b,3,'#a88668',outline) + rect(left,top,a,b,3,cream,outline);
  if(dir) {
    const dx = left+(dir==='L'?a/2:0), dy = top+(dir==='U'?b/2:0);
    body += rect(dx+1,dy+1,(vertical?a/2:a)-2,(vertical?b:b/2)-2,2,'#9fdfd3');
  }
  body += draw(width-1,i=>path(`M${left+(i+1)*cell} ${top+1}v${b-2}`,'none',outline*0.58,'#8a999d'));
  body += draw(rows-1,i=>path(`M${left+1} ${top+(i+1)*cell}h${a-2}`,'none',outline*0.58,'#8a999d'));
  if(dir) {
    const d = vertical ? `M${axis*cell} ${top}v${b}` : `M${left} ${axis*cell}h${a}`;
    body += `<g stroke-dasharray="6 6">${path(d,'none',3.5)}</g>`;
    const s = Math.min((vertical?a:b)*0.76,(vertical?b:a)*1.6)/100;
    if (!opening) body += group(left+a/2,top+b/2,s,`<g transform="rotate(${arrowAngle[dir]})">${
      path('M-50 10 Q-31 -20 18 -7 L19 -21 51 4 14 22 16 9 Q-20 -4 -50 10Z',gold,4)}</g>`);
  }
  for (const i of punches) {
    const cx = (i%w+0.5)*cell, cy = (Math.floor(i/w)+0.5)*cell;
    const hole = circle(cx,cy,cell*0.33,'#e48463') + circle(cx,cy+0.55,cell*0.26,ink);
    if(!opening || !dir) {
      body+=hole;
      continue;
    }
    const dx = vertical ? 2*(axis*cell-cx) : 0;
    const dy = vertical ? 0 : 2*(axis*cell-cy);
    const unfolded = dir==='R' && dx>0 || dir==='L' && dx<0 || dir==='D' && dy>0 || dir==='U' && dy<0;
    body += unfolded ? motion('unfold',240+(m.steps.length-m.steps.indexOf(part)-1)*660,
      hole,`--ms-x:${dx}px;--ms-y:${dy}px`) : hole;
  }
  return group(-w*cell/2,-h*cell/2,1,body);
}

function fold(level,seed) {
  const m=foldModel(level,seed);
  const {w,h,steps,punches}=m;
  const describe = cells=>cells.map(i=>`שורה ${1+Math.floor(i/w)} עמודה ${1+i%w}`).join(', ');
  const multi = steps.length>1;
  const x = multi?[424,250,76]:[383,117];
  const width = multi?125:196;
  const frames = [...steps,m.held];
  function storyboard(opening) {
    const parts = opening ? [...frames].reverse() : frames;
    return board(parts.map((part,i)=>{
      const holes = opening ? m.trace[i] : part===m.held ? punches : [];
      const arrow = i ? group((x[i-1]+x[i])/2,108,multi?0.75:1.3,
        path('M18 -5 H-2 V-14 L-19 0 -2 14 V5 H18Z',ink)) : '';
      return arrow+group(x[i],108,1,paper(m,part,holes,width,192,opening));
    }).join(''));
  }
  const alt = `נייר עם ${h} שורות מלמעלה ו־${w} עמודות משמאל. מקפלות לחצי ${
    steps.map(s=>foldDirection[s.dir]).join(' ואז שוב לחצי ')}. מיקום החורים לפי הנייר המקורי. ${describe(punches)}.`;
  function retry(points) {
    if(points===m.choices[0]) return;
    if(points.length<m.choices[0].length)
      return 'הדף עדיין מקופל. פתחי עוד קפל בדמיון. איפה יופיע בן הזוג של כל חור?';
    const extra=points.find(i=>!m.choices[0].includes(i));
    return `בדקי את החור בשורה ${1+Math.floor(extra/w)} מלמעלה, בעמודה ${1+extra%w} משמאל. איזה ניקוב היה יוצר אותו?`;
  }
  const options = m.choices.map(points=>tile(group(w>h?65:70,39,1,paper(m,{x:0,y:0,width:w,height:h},points,124,69)),
    describe(points),retry(points)));
  const cell = Math.min(width/w,192/h), small = Math.min(124/w,69/h);
  const across = steps[0].vertical ? 'שורה' : 'עמודה';
  return {
    ask:'קיפלנו וניקבנו. איך ייראה הדף כשנפתח אותו?',alt,art:storyboard(false),options,answer:0,
    parts:frames.map((_,i)=>area(x[i],109,w*cell,h*cell+2)),steps:true,
    frame:area(w>h?65:70,40,w*small,h*small+2,3),
    solutionArt:storyboard(true),solutionAlt:alt+' אחרי שפתחנו את הדף. '+options[0].label,
    hint:multi ? `פתחי קודם את הקיפול האחרון. היכן יופיע כל חור כשנפרוש ${foldDirection[{L:'R',R:'L',D:'U',U:'D'}[steps[1].dir]]}?`
      : `בחרי חור. חפשי לו בן זוג באותה ${across}, בדיוק באותו מרחק מהקו המקווקו.`,
    why:multi ? `בכל פתיחה נוסף חור מול כל חור, באותו מרחק מהקפל. אחרי פתיחה אחת יש ${punches.length*2} חורים ובסוף ${punches.length*4}.`
      : `הניקוב עבר בשתי שכבות. לכל חור יש בן זוג באותה ${across}, במרחק שווה מהקפל.`,
  };
}


// A plan supplies every height, including those occluded by nearby towers.
// Both the plan and the isometric model face the same south edge.
const compass = {
  bottom:['למטה','משמאל לימין','העמודה השמאלית'],
  left:['משמאל','מלמעלה למטה','השורה העליונה'],
  top:['למעלה','מימין לשמאל','העמודה הימנית'],
  right:['מימין','מלמטה למעלה','השורה התחתונה'],
};
const readRow = row=>row.map(i=>heights[i]).join(', ');
const iceColours = [
  ['#a1dfe4','#519abe','#f3ffff'],['#75cabb','#367b99','#cbffeb'],
];
const photoUnit = (heights,limit) => Math.min(120/heights.length,65/limit);
// A photograph with the star at its left edge, centred on (cx, cy).
function photoArea(heights,limit,cx,cy,scale,pad) {
  const unit = photoUnit(heights,limit);
  return area(cx-9*scale,cy+scale,(heights.length*unit+29)*scale,(limit*unit+11)*scale,pad);
}
function skyline(heights,limit,marked=false) {
  const unit = photoUnit(heights,limit);
  const w = heights.length*unit;
  const frame = rect(-4,-limit*unit-3,w+8,limit*unit+8,4,'#d8edf0',1.6,ink);
  const stacks = heights.map((h,i)=>draw(h,j=>{
    const block = rect(i*unit,-(j+1)*unit,unit,unit,1.5,marked && j===h-1 ? gold : iceColours[i%2][1],1.7)
      +path(`M${i*unit+2} ${-(j+1)*unit+2}h${unit-4}`,'none',1.5,'#cdf5ed');
    return marked ? motion('rise',200+360*i+65*j,block) : block;
  })).join('');
  return group(70-w/2,39+limit*unit/2,1,frame+stacks+icon('כוכב',-14,-limit*unit/2,0.4));
}
function iceStrip(i,w,h,side) {
  const x=i%w, y=Math.floor(i/w);
  return {bottom:x,left:y,top:w-1-x,right:h-1-y}[side];
}
function cityScale({w,h,blocks}) {
  return Math.min(223/(26*(w+h)),176/(12*(w+h)+28*Math.max(...blocks)));
}
function cityArea(m) {
  const {w,h,blocks} = m, scale = cityScale(m);
  return area(123,106+4.5*scale,26*(w+h)*scale,(12*(w+h)+28*Math.max(...blocks)+9)*scale);
}
function city(m) {
  // Back to front painter order, with one complete cube per numbered unit.
  const {w,h,blocks,side} = m, scale = cityScale(m);
  const height = Math.max(...blocks);
  const floor = path(`M0 0 l${w*26} ${w*12} v9 l${-h*26} ${h*12} l${-w*26} ${-w*12}v-9Z`,'#487494',2.5);
  let cubes = '';
  blocks.forEach((count,i)=>{
    const x = i%w, y = Math.floor(i/w);
    const [south,east,roof]=iceColours[iceStrip(i,w,h,side)%2];
    for(let z=1;z<=count;z++) {
      cubes += group((x-y)*26,(x+y)*12-z*28,1,
        path('M-26 12 L0 24 V52 L-26 40Z',south,2)+
        path('M26 12 L0 24 V52 L26 40Z',east,2)+
        path('M0 0 L26 12 0 24 -26 12Z',roof,2)+
        path('M-22 19 L-22 26 M-17 21 L-17 24','none',2.5,'#fff8e7'));
    }
  });
  return group(123-(w-h)*13*scale,106+scale*(height*28-12*(w+h))/2,scale,floor+cubes);
}
function planPlace({w,h,side}) {
  const sideLength = Math.min(184/w,163/h);
  return {sideLength,gw:sideLength*w,gh:sideLength*h,
    cx:366+(side==='left'?22:side==='right'?-22:0),cy:110+(side==='top'?22:side==='bottom'?-22:0)};
}
function planArea(m) {
  // The camera stands 46 units out on its own side.
  const {gw,gh,cx,cy} = planPlace(m);
  const [dx,dy] = {bottom:[0,1],left:[-1,0],top:[0,-1],right:[1,0]}[m.side];
  return area(cx+dx*23,cy+dy*23,gw+46*Math.abs(dx),gh+46*Math.abs(dy));
}
function plan(m,marked=false) {
  const {w,h,blocks,side,choices} = m, {sideLength,gw,gh,cx,cy} = planPlace(m);
  const [x,y,angle]={
    bottom:[gw/2,gh+24,0], left:[-24,gh/2,90], top:[gw/2,-24,180], right:[gw+24,gh/2,-90],
  }[side];
  const vertical=side==='left'||side==='right';
  const camera = `<g transform="translate(${x} ${y}) rotate(${angle})">${
    path('M-12 5 L-24 -17 H24 L12 5Z','#ffeb9f')
    +path('M-9 1 L-12 -6 H12 L9 1Z',gold,2.3)
    +rect(-20,-1,40,21,4,ink)+rect(-17,2,34,15,2,gold)+circle(2,9,8,blue,2.5)+circle(0,7,2.5,cream)+rect(-15,5,6,3,1,ink)
    +icon('כוכב',-((vertical?gh:gw)-sideLength)/2,5,0.61)
  }</g>`;
  const cells = blocks.map((n,i)=>{
    const lane = iceStrip(i,w,h,side);
    const fill = marked && n===choices[0][lane] ? gold : iceColours[lane%2][2];
    const square=rect(0,0,sideLength,sideLength,3,fill,2.2)
      +digit(sideLength/2,sideLength*0.74,n,Math.min(sideLength*0.69,42));
    return group((i%w)*sideLength,Math.floor(i/w)*sideLength,1,
      fill===gold ? motion('mark',100+360*lane,square) : square);
  }).join('');
  return group(cx-gw/2,cy-gh/2,1,cells+camera);
}

function tower(level,seed) {
  const m=towerModel(level,seed);
  const {w,h,blocks,side,choices}=m;
  const [camera,order,edge] = compass[side];
  const rows = Array.from({length:h},(_,i)=>readRow(blocks.slice(i*w,i*w+w)));
  const alt = `גובה המגדלים בשורות מלמעלה למטה, בכל שורה משמאל לימין. ${rows.join('. ')}. המצלמה ${camera}. קראי את הטורים ${order}.`;
  function retry(profile) {
    const i=profile.findIndex((n,i)=>n!==choices[0][i]);
    if(i<0) return;
    if(profile.every((v,i)=>v===choices[0].at(-1-i)))
      return `המגדלים בסדר הפוך. הכוכב משמאל בתצלום. קראי את המספרים ${order}.`;
    const lane=['הראשון','השני','השלישי','הרביעי'][i];
    const height=profile[i]>choices[0][i]?'גבוה':'נמוך';
    const check=h===1?'השווי למספר באותו מקום בתוכנית.':'בדקי את כל הגבהים לאורך הטור.';
    return `הטור ${lane} משמאל ${height} מדי. בחרת גובה ${profile[i]}. ${check}`;
  }
  const options = choices.map(profile=>tile(skyline(profile,m.limit),'גבהים משמאל לימין, '+readRow(profile),retry(profile)));
  const column = side==='bottom'||side==='top';
  const scale = Math.min(224/(Math.min(120/choices[0].length,65/m.limit)*choices[0].length+35),2.65);
  return {
    ask:'מה תצלם המצלמה? הכוכב מסמן את צד שמאל בתצלום.',
    art:board(city(m)+plan(m)), alt, options, answer:0,
    parts:[planArea(m),cityArea(m)],
    solutionParts:[planArea(m),photoArea(choices[0],m.limit,126+7*scale,110,scale)],
    frame:photoArea(choices[0],m.limit,70,39,1,2),
    solutionArt:board(group(126-scale*63,110-scale*39,scale,skyline(choices[0],m.limit,true))+plan(m,true)),
    solutionAlt:alt+' התצלום מראה '+options[0].label,
    hint:h===1 ? 'התחילי בכוכב. ספרי כמה קוביות יש במגדל הראשון, ועברי למגדל שלידו.'
      : `התחילי ליד הכוכב. בדקי את ${edge}. מה הגובה הכי גדול שם?`,
    why:h===1 ? 'יש שורה אחת. משמאל לימין רואים את המגדלים לפי סדר המספרים שליד המצלמה.'
      : `המצלמה ${camera}. ${order}, מסמנים בזהב את הגובה הגדול ביותר בכל ${column?'עמודה':'שורה'}.`,
  };
}

// Stamp. Circles and the four slots are fixed, while entire patterns move
// around the central fastener. The answer choices never rely on colour alone.
function badge(order,marked=-1) {
  return circle(0,4,98,ink)+circle(0,0,98,gold,4)+circle(0,0,91,'#305468',3)
    +draw(24,i=>`<g transform="rotate(${i*15})">${circle(0,-84,2.4,'#f8d59a')}</g>`)
    +order.map((name,i)=>{
      const [x,y] = [[0,-51],[51,0],[0,51],[-51,0]][i];
      return (i===marked ? circle(x,y,35,mint,3) : '') + circle(x,y,31,cream,3)+icon(name,x,y,1.15);
    }).join('')
    +circle(0,0,14,gold,3)+circle(-3,-3,5,'#fff0c2');
}
const quarter = d => group(0,0,1,`<g transform="scale(${d} 1)">${
  circle(0,0,34,cream,2)+circle(0,0,4,ink)
  +path('M0 -22 A22 22 0 0 1 22 0','none',8,ink)
  +path('M9 -4 H33 L21 13Z',ink)+circle(0,-22,6,gold,2)
}</g>`);
const slot = ['למעלה','מימין','למטה','משמאל'];
function turn(level,seed) {
  const {input,arrows,choices,offset}=turnModel(level,seed);
  const count = arrows.length;
  const rowLength = count>3 ? Math.ceil(count/2) : count;
  const scale = Math.min(count===1 ? 1.9 : 1.22, 245/(rowLength*79));
  const instructions = arrows.map((d,i)=>{
    const row = Math.floor(i/rowLength);
    const length = row ? count-rowLength : rowLength;
    const x = 365+(length-1-2*(i%rowLength))*40*scale;
    const y = count>3 ? (row?160:60) : 110;
    return group(x,y,scale,quarter(d));
  }).join('');
  const describe = order=>order.map((name,i)=>slot[i]+' '+name).join(', ');
  const alt = `בחוֹתמת ${describe(input)}. רבעי סיבוב ${arrows.map(d=>d>0?'ימינה':'שמאלה').join(', ')}.`;
  const net = arrows.reduce((sum,d)=>sum+d,0);
  const moved = [net ? 'מתקבל סיבוב שלם' : 'החצים מבטלים זה את זה','מתקבל רבע סיבוב ימינה','מתקבל חצי סיבוב','מתקבל רבע סיבוב שמאלה'][offset];
  // Compose the inverse quarter-turns around the final arrangement. As each
  // transform relaxes to identity, exactly one indicated turn takes place.
  const wait = i => 250+i*430;
  const replay = arrows.reduce((art,d,i)=>motion('turn',wait(i),art,`--ms-a:${-90*d}deg`),
    badge(choices[0],offset));
  const retry = [
    null,
    `בחרת בחותמת שבה ה${input[0]} ${slot[choices[1].indexOf(input[0])]}. נסי שוב מהסמל העליון, צעד אחד לכל חץ.`,
    `${offset%2 ? 'זה שיקוף, הסדר התהפך' : `ה${input[0]} במקום הנכון, אבל זה שיקוף`}. חפשי את ה${input[1]} מיד אחרי ה${input[0]} בכיוון השעון.`,
  ];
  const worked = group(394,82,0.77,badge(input,0))
    +group(106,82,0.77,replay)
    +group(250,83,1.7,path('M30 -6 H-7 V-14 L-29 0 -7 14 V6 H30Z',gold,2))
    +arrows.map((d,i)=>group(250+(count-1-2*i)*24,190,0.61,motion('mark',wait(i),quarter(d)))).join('');
  return {
    ask:count===1 ? 'סובבי את החותמת רבע סיבוב לפי החץ. מה יתקבל?' :
      'כל חץ הוא רבע סיבוב. איזו חותמת תתקבל בסוף?',
    alt,art:board(group(116,108,1,badge(input))+instructions),answer:0,
    parts:[area(116,109.5,200,203,2),
      area(365,110,((rowLength-1)*80+70)*scale,(count>3?100:0)+70*scale)],
    solutionParts:[area(250,108,442,207,3)],frame:area(70,39.7,75,76,1),
    solutionArt:board(worked),solutionAlt:alt+' אחרי הסיבוב. '+describe(choices[0]),
    options:choices.map((order,i)=>tile(group(70,39,0.372,badge(order)),describe(order),retry[i])),
    hint:count<=3 ? 'עקבי אחרי הסמל העליון. הזיזי אותו מקום אחד עם כל חץ ובדקי גם את הסמל שלידו.'
      : 'שני חצים בכיוונים הפוכים מבטלים זה את זה. גם ארבעה באותו כיוון משלימים סיבוב שלם.',
    why:`${moved}. ה${input[0]} ${slot[offset]}, וה${input[1]} במקום הבא בכיוון השעון. הסדר ביניהם נשמר.`,
  };
}


// Alternate tooth and gap on each side of a contact. One pitch unit is the
// same size on all wheels, so the drawing and the speed ratio agree exactly.
function rim(teeth,phase) {
  const p = (i,d,r) => {
    const a = (i+phase+d)*Math.PI*2/teeth;
    return (Math.cos(a)*r).toFixed(2)+' '+(Math.sin(a)*r).toFixed(2)+' ';
  };
  return 'M'+draw(teeth,i=>p(i,-0.50,teeth-1.2)+p(i,-0.32,teeth-1.2)
    +p(i,-0.16,teeth+1)+p(i,0.16,teeth+1)+p(i,0.32,teeth-1.2))+'Z';
}
function spin(cw,size) {
  return `<g transform="scale(${cw?size:-size} ${size})">${
    path('M22 -14 A27 27 0 1 1 0 -27','none',7.5,ink)
    +path('M-5 -37 L-5 -17 14 -27Z',ink)
  }</g>`;
}
const gearScale = sizes => Math.min(4,436/(sizes.reduce((sum,n)=>sum+2*n,0)+2));
// The wheels, their turning marks above them, and the star next to the last mark.
function gearArea({sizes,sourceRight}) {
  const scale = gearScale(sizes), badge = Math.min(1,8*scale/30);
  const half = sizes.reduce((sum,n)=>sum+n,0)*scale;
  const reach = (n,mark) => Math.max((n+1.5)*scale,mark*badge)-n*scale;
  const first = reach(sizes[0],30), last = reach(sizes.at(-1),40);
  const [left,right] = sourceRight ? [last,first] : [first,last];
  const top = 32-30*badge, bottom = 142+(Math.max(...sizes)+1.5)*scale;
  return area(250+(right-left)/2,(top+bottom)/2,2*half+left+right,bottom-top,2);
}
function gears({sizes,sourceRight,clockwise,start:count,choices},worked=false) {
  const total=sizes.reduce((sum,n)=>sum+2*n,0);
  const scale=gearScale(sizes);
  // Equal time and equal tooth travel through every mesh. A dot on each
  // rim follows the physical gear while the printed tooth count stays put.
  const travel=count*sizes[0];
  const duration=Math.min(4600,Math.max(1600,900*travel/Math.min(...sizes)));
  let edge=250+(sourceRight?1:-1)*total*scale/2;
  return sizes.map((n,i)=>{
    const x=edge+(sourceRight?-1:1)*n*scale;
    edge+=2*(sourceRight?-1:1)*n*scale;
    const start = i===0, end = i===sizes.length-1;
    const r = n*scale;
    const badgeSize = Math.min(1,8*scale/30);
    const cw = i%2 ? !clockwise : clockwise;
    const value = start ? count : end ? choices[0].turns : '';
    const marker = end&&!worked ? icon('כוכב',0,0,0.95) :
      spin(cw,0.68)+digit(0,8,value,23)+(end?icon('כוכב',sourceRight?-28:28,15,0.5):'');
    const stem = start||end||worked ? group(x,32,1,
      path(`M0 ${25*badgeSize}V${110-r}`,'none',3.5)
      +group(0,0,badgeSize,circle(0,0,28,start ? mint : cream,2.8)
        +(worked ? motion('mark',90+160*i,marker) : marker))) : '';
    const wheel = path(rim(n,i%2/2),start?mint:end?gold:'#83a7c0',0.74);
    const rimMotion=motion('gear',200,wheel+circle(0,-n+1.79,1.21,'#fc7248',0.48),
      `--ms-a:${(cw?-1:1)*360*travel/n}deg;--ms-duration:${duration}ms`);
    const disk = group(x,142,scale,
      (worked ? rimMotion : wheel)
      +circle(0,0,n-2.75,cream,0.69)
      +digit(0,n*0.33,n,n*0.97));
    return stem+disk;
  }).join('');
}
const revolutions = n => n===1 ? 'סיבוב אחד' : `${n} סיבובים`;
const direction = cw => cw?'בכיוון השעון':'נגד כיוון השעון';
function cogs(level,seed) {
  const m = cogsModel(level,seed);
  const {sizes,sourceRight,clockwise,start,choices} = m;
  const first=sizes[0], last=sizes.at(-1);
  const alt = `גלגל החץ ${sourceRight?'מימין':'משמאל'} מסתובב ${direction(clockwise)}. מספרי השיניים מהחץ לכוכב הם ${sizes.join(', ')}.`;
  const pair = sizes.length===2 ? 'מגע אחד' : `${sizes.length-1} מגעים`;
  const teeth = first===last?'מספר השיניים שווה בקצוות' : first>last?'לכוכב חצי מכמות השיניים':'לכוכב כמות שיניים כפולה';
  const movement = clockwise===choices[0].cw ? 'כמו בחץ' : 'הפוך מהחץ';
  function retry(candidate) {
    if(candidate===choices[0]) return;
    if(candidate.cw===choices[0].cw)
      return `הכיוון נכון. ${teeth}. השווי שוב את מספר הסיבובים של החץ ושל הכוכב.`;
    if(candidate.turns===choices[0].turns)
      return 'מספר הסיבובים נכון. עברי מהחץ לכוכב והפכי את הכיוון בכל מעבר לגלגל הבא.';
    return `יש ${pair}. הפכי כיוון בכל מגע. לחישוב הסיבובים השווי את השיניים בקצוות.`;
  }
  return {
    ask:`החץ משלים ${revolutions(start)}. כמה ישלים הכוכב ובאיזה כיוון?`,
    art:board(gears(m)),alt,answer:0,parts:[gearArea(m)],frame:area(70,37,68,74,2),
    solutionArt:board(gears(m,true)),solutionAlt:`${alt} הכוכב משלים ${revolutions(choices[0].turns)} ${direction(choices[0].cw)}.`,
    options:choices.map((choice)=>tile(group(70,40,1,
      spin(choice.cw,1.05)+digit(0,11,choice.turns,32)),revolutions(choice.turns)+' '+direction(choice.cw),retry(choice))),
    hint:first===last?'בכל מגע הכיוון מתהפך. המספר בכל גלגל מונה שיניים. השווי את המספרים בקצוות.'
      : 'המספרים מציינים שיניים. פחות שיניים פירושו יותר סיבובים. בכל מגע הכיוון מתהפך.',
    why:`אחרי ${pair} הכיוון ${movement}. ${teeth}, ולכן הכוכב משלים ${revolutions(choices[0].turns)}.`,
  };
}

// Cube nets. The small model has an exploded lower face, to distinguish
// "opposite the marked face" from the neighbouring face nearest the viewer.
function cube(bottom,delay) {
  const diamond = 'M-69 0 L0 -29 69 0 0 29Z';
  return group(413,45,1,
    group(0,140,1,path(diamond,cream,3)
      +(bottom?motion('land',delay,`<g transform="scale(1.24 .85)">${icon(bottom,0,0)}</g>`) :
        `<g transform="skewX(-15)">${digit(0,12,'?',37)}</g>`))
    +`<g stroke-dasharray="4 6">${[-69,69].map(x=>path(`M${x} 82v55`,'none',3,blue)).join('')}</g>`
    +path('M-69 0 L0 29 69 0V82 L0 111 -69 82Z','#7fa4c0',3)
    +path('M-69 0 L0 29V111 L-69 82Z','#b9ebec',3)
    +path(diamond,gold,3)
    +`<g transform="scale(1 .68)">${path('M0 -28 L8 -8 28 -8 12 5 17 26 0 14 -17 26 -12 5 -28 -8 -8 -8Z',ink,2)}</g>`
  );
}
const netScale = ({w,h}) => Math.min(193/h,305/w);
function paperNet({w,h,cells,faces,top,path:folds},worked=false) {
  const scale=netScale({w,h});
  const fill = i=>i===top ? gold : !worked ? cream : i===folds.at(-1) ? mint : '#b9d8e6';
  return group(166-w*scale/2,106-h*scale/2,scale/68,cells.map(([x,y],i)=>{
    const face = rect(0,4,68,68,4,'#aa8665',3)+rect(0,0,68,68,4,fill(i),2.8)
      +(i===top||worked&&i===folds.at(-1) ? rect(6,6,56,56,3,cream,3):'')
      +icon(faces[i],34,34,1.13);
    return group(x*68,y*68,1,worked&&folds.includes(i)
      ? motion('mark',260+300*folds.indexOf(i),face) : face);
  }).join(''));
}
function nets(level,seed) {
  const model = netsModel(level,seed);
  const {cells,h,w,top,path:folds,choices,faces} = model;
  const rows = Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>
    faces[cells.findIndex(([col,row])=>x===col&&y===row)]||'ריק').join(', '));
  const [x,y]=cells[top], [a,b]=cells[folds[0]];
  const edge = x===a ? (b>y?'מתחת לכוכב':'מעל הכוכב') :
    (a>x?'מימין לכוכב':'משמאל לכוכב');
  const bent = folds.length>2;
  const strip = x===a?'השורה':'העמודה';
  const response = choices[0];
  const placement = `הסמל ${response} עובר אל מול הכוכב`;
  function retry(name) {
    if(name===response) return;
    const [col,row]=cells[faces.indexOf(name)];
    if(Math.abs(col-x)+Math.abs(row-y)===1)
      return `הריבוע עם ה${name} נוגע בכוכב ולכן יהפוך לקיר. איזה ריבוע ייסגר מתחת לקירות?`;
    if((x===a?row===b:col===a))
      return `הריבוע עם ה${name} נמצא ברצועת הקירות ${edge}. חפשי ריבוע בצד השני של הרצועה.`;
    return `הריבוע עם ה${name} מתקפל לקיר צדדי. התחילי בקיר ${edge} וחפשי מה מתחבר אליו מלמטה.`;
  }
  return {
    ask:'הכוכב יהיה למעלה. מה יהיה בתחתית הקובייה?',
    alt:'שורות מלמעלה למטה. בכל שורה משמאל לימין. '+rows.join('. ')+'.',
    art:board(paperNet(model)+cube()),answer:0,
    parts:[area(166,108,w*netScale(model),h*netScale(model)+4),area(413,115,142,202)],frame:area(70,40,67,67,2),
    solutionArt:board(paperNet(model,true)+cube(response,260+300*folds.length)),solutionAlt:`למעלה כוכב ולמטה ${response}. ארבע הפאות האחרות הן קירות.`,
    options:choices.map(name=>tile(rect(38,8,64,64,5,cream,2.5)+icon(name,70,40,1.17),name,retry(name))),
    hint:bent ? `הריבוע ${edge} מתקפל לקיר. גם יתר ${strip} שלו הופכת לקירות. מה סוגר אותם מלמטה?`
      : `הריבוע ${edge} מתקפל לקיר. המשיכי עוד ריבוע אחד באותו כיוון. לאן הוא מתקפל?`,
    why:bent ? `כל ${strip} ${edge} הופכת לקירות. בצד השני נמצא הסמל ${response}, מול הכוכב.`
      : `הריבוע ${edge} הוא קיר. אחרי עוד קיפול באותו כיוון, ${placement}.`,
  };
}
