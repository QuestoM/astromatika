// These examples teach one operation at a time. No live puzzle, seed, score
// or answer enters this module. The next screen varies the example itself.
const ink='#152041', cream='#fff8e5', gold='#ffcf63', mint='#81ebd8', ice='#94ccff', coral='#ff95a1';
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const circle=(x,y,r,fill,stroke='none',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const box=(x,y,w,h,fill,stroke='none',r=8)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
const path=(d,stroke=cream,w=3,fill='none')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const text=(x,y,value,size=34,color=cream)=>`<text x="${x}" y="${y+size*.34}" font-size="${size}" fill="${color}" font-family="Rubik,Arial,sans-serif" font-weight="750" text-anchor="middle">${value}</text>`;
const group=(x,y,body,rotate=0)=>`<g transform="translate(${x} ${y}) rotate(${rotate})">${body}</g>`;
const mark=body=>`<g class="mc-highlight">${body}</g>`;
const star=(x,y)=>group(x,y,path('M0 -19L5 -6L19 -6L8 3L12 17L0 9L-12 17L-8 3L-19 -6L-5 -6Z',ink,2,gold));
const arrow=(x,y,angle=0)=>group(x,y,path('M-20 0H20M9 -11L20 0L9 11',gold,6),angle);
const frame=body=>`<svg viewBox="0 0 460 190" dir="ltr" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${box(0,0,460,190,ink,'none',20)}${body}</svg>`;
const number=(x,y,n,solved)=>box(x-30,y-29,60,58,'#2b3963',solved?mint:gold)+text(x,y,solved?n:'?',36,solved?mint:gold);

function fold(level,n) {
  const far=n%2===0, x=far?0:1;
  const mirror=3-x;
  const paper=solved=>group(230,84,
    series(4,i=>box(i*76-151,-38,74,76,cream,'#ccab70',5))+
    '<g stroke-dasharray="8 7">'+path('M0 -60V60',coral,6)+'</g>'+
    circle(x*76-114,0,18,ink,mint,4)+
    series(2,i=>circle(38+i*76,0,18,'none','#956333',2)+text(38+i*76,63,i+1,26))+
    (solved?mark(circle(mirror*76-114,0,18,ink,mint,5)):''));
  return {
    rule:level>=7?'גם בשני קיפולים פותחים קפל אחד בכל פעם. החור משתקף מעבר לקו.':'הקו הוורוד הוא קפל. פותחות את הדף כמו ספר.',
    ask:'איפה יופיע החור השני?', art:paper,
    alt:'ארבע משבצות בשורה. החור משמאל, '+(far?'ליד קצה הדף':'ליד הקפל')+'. מימין מקום 1 ליד הקפל ומקום 2 בקצה.',
    right:far?'מקום 2':'מקום 1', other:far?'מקום 1':'מקום 2',
    why:far?'החור בקצה השמאלי משתקף בקצה הימני. שני החורים רחוקים מהקפל באותה מידה.':'החור נמצא ממש ליד הקפל. גם החור שמולו יהיה במשבצת הקרובה לקפל.',
    retry:'התחילי מהקו הוורוד. ספרי משבצות עד לחור, ואז ספרי לאותו מרחק בצד השני.'
  };
}

function tower(level,n) {
  const top=2+n%3, near=n%2===0?1:top, far=near===top?top-1:top;
  const depth=level>2;
  const column=(x,count,color)=>series(count,i=>box(x,160-30*(i+1),40,29,color,ink,4));
  return {
    rule:depth?'המצלמה מביטה בשני מגדלים באותו קו. רואים את הקצה הכי גבוה.':'המספר על המשבצת אומר כמה קוביות עומדות זו על זו.',
    ask:'כמה קומות יופיעו בצילום?',
    art:solved=>group(330,95,depth?
      box(-32,-72,64,58,ice)+text(0,-43,far,34,ink)+box(-32,-11,64,58,cream)+text(0,18,near,34,ink):
      box(-35,-43,70,72,ice)+text(0,-7,top,40,ink))+
      group(330,163,box(-24,-12,48,25,gold)+circle(0,0,9,ink)+circle(-3,-2,3,ice)+path('M-11 -12L-16 -19H16L11 -12',gold,2,gold))+
      arrow(218,95,180)+path('M57 161H158',cream,4)+
      (solved?mark(column(88,top,ice)+text(147,175-top*30,top,24,mint)):number(108,95,top,false)),
    alt:depth?`המגדל הקרוב בגובה ${near}. מאחוריו מגדל בגובה ${far}.`:'על המשבצת כתוב '+top+'.',
    right:top, other:depth?near+far:top+1,
    why:depth?`המגדל הגבוה מגיע לקומה ${top}. המגדלים עומדים אחד מאחורי השני.`:'לכל קומה יש קובייה אחת. ספרי מלמטה למעלה עד '+top+'.',
    retry:depth?'הקוביות של המגדל האחורי מתחילות גם הן על הקרקע. איזה מספר גדול יותר?':'ספרי את הקוביות בלבד. הקו הלבן הוא הרצפה.'
  };
}

const direction=['למעלה','מימין','למטה','משמאל'];
const arc=(cw,color=gold)=>`<g transform="scale(${cw?1:-1} 1)">${path('M-20 -7A21 21 0 1 1 9 19M7 9L7 20L18 22',color,5)}</g>`;
function turn(level,n) {
  const cancel=level>=5, cw=level===2?false:level===1?true:n%2===0;
  const from=n%4, right=cancel?from:(from+(cw?1:3))%4;
  const disk=(x,pos)=>group(x,95,circle(0,0,77,'#35436b',ice,3)+series(4,i=>
    group(0,0,i===pos?star(0,-50):circle(0,-50,10,'#68779a'),90*i)));
  const motion=cw?'עם כיוון השעון':'נגד כיוון השעון';
  return {
    rule:cancel?'שני רבעי סיבוב בכיוונים הפוכים מבטלים זה את זה.':'עוקבות אחרי סמל אחד. כל חץ מזיז אותו מקום אחד לאורך המעגל.',
    ask:'איפה יהיה הכוכב אחרי הסיבוב'+(cancel?'ים?':'?'),
    art:solved=>disk(358,from)+group(358,95,arc(cw)) + arrow(230,95,180)+
      (solved?mark(disk(102,right)):disk(102,-1)+text(102,95,'?',32,gold))+
      (cancel?group(230,145,arc(!cw)):''),
    alt:'הכוכב '+direction[from]+'. רבע סיבוב '+motion+(cancel?' ועוד רבע בכיוון ההפוך.':'.'),
    right:direction[right],other:direction[cancel?(from+1)%4:(from+(cw?3:1))%4],
    why:cancel?'החץ הראשון מזיז את הכוכב מקום אחד. השני מחזיר אותו למקום שממנו יצא.':'הכוכב זז רבע מעגל '+motion+'. עכשיו הוא '+direction[right]+'.',
    retry:cancel?'הניחי אצבע על הכוכב. זוזי מקום אחד, ואז חזרי באותה דרך.':'דמייני את הכוכב על מחוג. עקבי רק אחרי קצה החץ.'
  };
}

function cogs(level,n) {
  const ratio=level>=5,cw=n%2===0;
  const left=ratio?(level===6?16:8):8, right=ratio?24-left:8;
  const start=left===16?2*(n%2+1):n%2+1, turns=start*right/left;
  const gear=(x,teeth,body,angle)=>group(x,95,series(teeth,i=>
    group(0,0,box(-7,-teeth*4-6,14,11,ice,'none',2),angle+i*360/teeth))+
    circle(0,0,teeth*4,ice)+circle(0,0,teeth*4-5,'#35436b')+body);
  const center=230+(left-right)*2;
  // Two small gears with no numbers beside them may fill the board.
  const pair=body=>`<g transform="translate(230 95) scale(${ratio?1:1.9}) translate(-230 -95)">${body}</g>`;
  return {
    rule:ratio?'ספרי כמה שיניים עוברות בנקודת המגע. לשני הגלגלים עוברת אותה כמות.':'כשהשיניים דוחפות זו את זו, הגלגלים מסתובבים בכיוונים הפוכים.',
    ask:ratio?'כמה סיבובים ישלים הגלגל השמאלי?':'לאיזה כיוון יסתובב הגלגל השמאלי?',
    art:solved=>pair(gear(center-left*4-2,left,ratio?text(0,0,left,26):solved?mark(arc(!cw,mint)):text(0,0,'?',34),0)+
      gear(center+right*4+2,right,ratio?text(0,0,right,26):arc(cw),180/right))+
      (ratio?group(392,94,arc(cw)+text(0,48,'×'+start,25,gold))+number(65,95,turns,solved):''),
    alt:ratio?`מימין ${right} שיניים ו־${start} סיבובים. משמאל ${left} שיניים.`:'הגלגל הימני מסתובב '+(cw?'עם':'נגד')+' כיוון השעון.',
    right:ratio?turns:(cw?'נגד כיוון השעון':'עם כיוון השעון'),
    other:ratio?start:(cw?'עם כיוון השעון':'נגד כיוון השעון'),
    why:ratio?`עברו ${start*right} שיניים. מחלקים ב־${left} שיניים בכל סיבוב של הגלגל השמאלי ומקבלים ${turns}.`:'אם הימני מסתובב '+(cw?'עם':'נגד')+' כיוון השעון, השמאלי מסתובב '+(cw?'נגד':'עם')+' כיוון השעון.',
    retry:ratio?'המספר בכל גלגל הוא מספר השיניים שלו. התחילי ממספר השיניים בימני כפול מספר הסיבובים.':'הסתכלי בנקודת המגע. שן שיורדת בצד אחד דוחפת שן בגלגל השני למטה.'
  };
}

function nets(level,n) {
  const top=n%2===0?0:2, bottom=2-top;
  const values=[1+n%3,4+n%3]; // The middle square becomes the upright wall.
  const face=i=>i===top?star(0,0):text(0,0,i===bottom?values[0]:values[1],32,ink);
  return {
    rule:level>=5?'גם בפריסה מפותלת, מי שנוגע בגג מתקפל לקיר. ננסה על רצועה אחת.':'הכוכב הוא הגג. קפלי לידו קיר אחד ואז רצפה.',
    ask:'איזה מספר יהיה מול הכוכב?',
    art:solved=>series(3,i=>group(280+i*60,95,box(-29,-29,58,58,cream)+face(i)))+arrow(210,95,180)+
      group(103,95,path('M-45 -52H34V52H-45',ice,9)+star(-10,-53)+
        (solved?mark(text(5,0,values[1],27,ice)+circle(-8,53,19,ice)+text(-8,53,values[0],28,ink)):text(-10,42,'?',36,gold))),
    alt:'שלוש משבצות משמאל לימין. '+(top===0?'כוכב, '+values[1]+', '+values[0]:values[0]+', '+values[1]+', כוכב')+'.',
    right:values[0],other:values[1],
    why:`ריבוע ${values[1]} נוגע בגג והופך לקיר. ריבוע ${values[0]} ממשיך מהקיר אל הרצפה.`,
    retry:'הריבוע שנוגע בכוכב מתקפל כלפי מטה והופך לקיר. איזה ריבוע נשאר?'
  };
}

// Practise one lamp before comparing four corners. Hidden-rule stages use
// their own practice rule, independent of the one in the learner's puzzle.
function mosaic(level,n) {
  const inverse=level===11, hidden=level===10||level===12;
  const rules=[
    ['מספיק אור אחד דולק כדי להדליק את התוצאה.', (a,b)=>a||b],
    ['התוצאה נדלקת רק כששתי הנורות דולקות.', (a,b)=>a&&b],
    ['התוצאה נדלקת רק אם הימנית דולקת והאמצעית כבויה.',(a,b)=>a&&!b],
    ['התוצאה נדלקת רק אם האמצעית דולקת והימנית כבויה.',(a,b)=>!a&&b],
    ['התוצאה נדלקת כשבדיוק נורה אחת דולקת.',(a,b)=>a!==b],
    ['התוצאה נדלקת רק אם שתי הנורות כבויות.',(a,b)=>!a&&!b],
    ['התוצאה נדלקת כששתי הנורות באותו מצב.',(a,b)=>a===b]
  ];
  const mode=hidden?1:level<=3?0:inverse?4:level-3;
  const [rule,apply]=rules[mode];
  const candidates=[[false,false],[true,true],[true,false],[false,true]].filter(([a,b])=>
    (inverse?b:apply(a,b))===(n%2===0));
  const [a,b]=candidates[Math.floor(n/2)%candidates.length], result=apply(a,b);
  const lamp=(x,value)=>group(x,95,box(-44,-44,88,88,'#324164','#7a90aa',14)+
    (value===undefined?text(0,0,'?',46,gold):circle(0,0,27,value?gold:ink,value?cream:'#8594b5',3)+
      (value?series(8,i=>group(0,0,path('M0 -33V-37',gold,3),i*45)):'')));
  const label=on=>on?'דולקת':'כבויה';
  return {
    rule:(hidden?'בחימום הזה בלבד, ':'')+rule,
    ask:inverse?'מה היה מצב הנורה האמצעית?':'מה יקרה בנורה השמאלית?',
    art:solved=>lamp(390,a)+text(321,95,'+',33,mint)+
      (inverse?(solved?mark(lamp(250,b)):lamp(250)):lamp(250,b))+arrow(167,95,180)+
      (inverse?lamp(75,result):(solved?mark(lamp(75,result)):lamp(75))),
    alt:'הימנית '+label(a)+'. '+(inverse?'התוצאה משמאל '+label(result):'האמצעית '+label(b))+'.',
    right:label(inverse?b:result),other:label(inverse?!b:!result),
    why:rule+' מימין '+label(a)+', באמצע '+label(b)+'.',
    retry:inverse?'נסי לדמיין שהאמצעית דולקת. האם אז מתקבלת התוצאה משמאל?':rule+' בדקי את שתי הנורות.'
  };
}

const glyphs=['לב','טבעת','כוכב'];
function glyph(i,x,y) {
  if(i===0)return group(x,y,path('M0 17Q-29 -3 -14 -14Q-6 -20 0 -11Q7 -20 15 -14Q29 -3 0 17Z',coral,2,coral));
  if(i===1)return circle(x,y,13,'none',mint,8);
  return star(x,y);
}
function safe(level,n) {
  const length=level>=5?3:2;
  const code=Array.from({length},(_,i)=>(i+n)%3);
  const trial=code.map((v,i)=>i===n%length && n%2?v:(v+1)%3);
  const hits=code.filter((v,i)=>v===trial[i]).length;
  const list=row=>row.map(i=>glyphs[i]).join(', ');
  return {
    rule:'סמל נחשב התאמה רק כשהוא גם באותו מקום. בודקות טור אחד בכל פעם.',
    ask:'כמה סמלים נשארו באותו מקום?',
    art:solved=>code.map((v,i)=>group(365-i*84,95,
      box(-32,-72,64,62,'#344364')+box(-32,10,64,62,'#344364')+
      glyph(v,0,-41)+glyph(trial[i],0,41)+
      (solved?mark(v===trial[i]?box(-36,-76,72,152,'none',mint):path('M-6 -5L6 5M-6 5L6 -5',coral,4)):'')
    )).join('')+number(80,95,hits,solved),
    alt:'מימין לשמאל. למעלה '+list(code)+'. למטה '+list(trial)+'.',
    right:hits,other:hits===1?length:1,
    why:hits?'רק הסמל '+glyphs[trial[n%length]]+' נשאר באותו טור. לכן יש התאמה אחת.':'בכל טור מופיעים סמלים שונים. אין אפילו התאמה אחת.',
    retry:'כסי את שאר הטורים. האם שני הסמלים בטור שבחרת זהים? עברי לטור הבא.'
  };
}

function cargo(level,n) {
  const mass=2+n%4;
  const mix=level>=5, pairs=level>=10;
  const extra=mass+1;
  const scale=(x,items,total)=>group(x,94,
    '<g transform="translate(0 -42) scale('+(items.length===4 ? .76 : 1)+')">'+
    items.map((v,i)=>glyph(v,(i-(items.length-1)/2)*42,0)).join('')+'</g>'+
    box(-64,-20,128,9,ice)+path('M-42 -10L-54 59H54L42 -10Z',ice,3,'#344364')+
    text(0,25,total,36,total==='?'?gold:mint));
  const shapes=pairs?[[0,1],[0,2],[0,0,1,2]]:mix?[[0],[0,1],[1]]:[[0,0],[0]];
  const known=pairs?[mass+extra,mass+2]:mix?[mass,mass+extra]:[mass*2];
  const total=pairs?known[0]+known[1]:mix?extra:mass;
  return {
    rule:pairs?'נחבר שתי שקילות. כל חפץ נשאר, גם אם חפץ דומה מופיע פעמיים.':
      mix?'אם יודעים כמה שוקל פריט אחד בזוג, אפשר להוריד את משקלו מהסכום.':'חפצים זהים שוקלים אותו דבר. מתחלקים במשקל שווה בשווה.',
    ask:'כמה יראה המשקל השמאלי?',
    art:solved=>shapes.map((items,i)=>{
      const x=shapes.length===2?345-230*i:380-150*i;
      const part=scale(x,items,known[i]??(solved?total:'?'));
      return solved&&i===known.length?mark(part):part;
    }).join(''),
    alt:'מימין לשמאל. '+shapes.map((items,i)=>items.map(v=>glyphs[v]).join(' ועוד ')+'. '+(known[i]??'משקל חסר')).join('. '),
    right:total,other:pairs?total-mass:known[0],
    why:pairs?`שני הלבבות מופיעים יחד על המשקל האחרון. מחברים ${known[0]} ועוד ${known[1]} ומקבלים ${total}.`:
      mix?`מורידים מ־${known[1]} את משקל הלב, ${mass}. נשארת טבעת במשקל ${total}.`:
      `כל לב שוקל ${mass}. אפשר לבדוק יחד. ${mass} ועוד ${mass} הם ${2*mass}.`,
    retry:pairs?'ספרי את הלבבות על שני המשקלים הראשונים יחד. כמה לבבות צריכים להישאר?':
      mix?'על המשקל השמאלי יש רק טבעת. התחילי מהזוג והורידי את הלב.':'זה המשקל של הזוג כולו. איזה מספר נותן את המשקל הזה כשמחברים אותו לעצמו?'
  };
}

function orbit(level,n) {
  const both=n%2===0, invites=level>=9;
  const single=n%3===0?'ים':'אש';
  const location=both?'באמצע שני העיגולים':'בעיגול ה'+single+' בלבד';
  return {
    rule:invites?'כל מועדון שולח הזמנה משלו. כוכב שנמצא בשני העיגולים מקבל שתיים.':'כל עיגול מייצג מועדון. באמצע יש מקום ששייך לשניהם.',
    ask:invites?'כמה הזמנות יקבל הכוכב?':'בכמה מועדונים הכוכב חבר?',
    art:solved=>circle(186,95,84,'#194869',mint,4)+
      '<g stroke-dasharray="7 7">'+circle(274,95,84,'#ff81932e',coral,4)+'</g>'+
      text(156,60,'ים',23,mint)+text(304,60,'אש',23,coral)+
      star(both?230:single==='ים'?153:307,107)+
      (solved?mark(text(46,95,both?2:1,42,mint)):text(46,95,'?',42,gold)),
    alt:'הכוכב נמצא '+location+'.',
    right:both?2:1,other:both?1:2,
    why:both?'שני העיגולים מקיפים את הכוכב. הוא חבר בים וגם באש, ומכל מועדון תגיע הזמנה.':'הכוכב נמצא רק במועדון ה'+single+'. רק ממנו תגיע הזמנה.',
    retry:'עקבי פעם אחת אחרי הגבול הרצוף ופעם אחרי הגבול המקווקו. האם הכוכב בפנים בכל פעם?'
  };
}

function rails(level,n) {
  const timing=level>=10, middle=2+n%3;
  const times=timing?[1,middle,2]:[2,1+n%4];
  const adjusted=level===10?middle+5:level===11?1:level===12?middle*2:0;
  const raw=times.reduce((a,b)=>a+b), total=timing?raw-middle+adjusted:raw;
  const spacing=316/times.length;
  const rule=level===10?'בתחנת הלב מחכות עוד חמש דקות. גם הזמן בתחנה נכלל בנסיעה.':
    level===11?'הקטע האמצעי קוצר לדקה. החליפי רק את הזמן שבין התחנות.':
    level===12?'הקטע האמצעי נמשך פי שניים. חשבי אותו פעמיים.':
    'כל מספר הוא זמן בדקות. לפני שמשווים מסלולים, מחברים את הזמנים לאורך דרך אחת.';
  return {
    rule,ask:'כמה דקות עד הירח?',
    art:solved=>circle(388,105,20,gold)+series(8,i=>group(388,105,path('M0 -26V-33',gold,4),i*45))+
      circle(72,105,23,ice)+circle(81,96,21,ink)+times.map((t,i)=>{
        const x=388-i*spacing;
        const special=timing&&i===1;
        return (i?glyph(i-1,x,105):'')+
          path(`M${x-33} 105H${x-spacing+32}m8 -8l-8 8 8 8`,i===1&&timing?gold:cream,4)+
          text(x-spacing/2,55,t,32,special?gold:cream)+
          (special&&solved?mark(text(x-spacing/2,151,level===10?'+5':level===11?'1':'×2',27,mint)):'');
      }).join('')+(solved?mark(text(36,40,total,36,mint)):''),
    alt:'מהשמש לירח. זמני הקטעים מימין לשמאל, '+times.join(', ')+'.'+(timing?' התחנה הראשונה היא לב.':''),
    right:total,other:timing?raw:times[0],
    why:(timing?(level===10?'עם ההמתנה, ':'אחרי השינוי, ')+`מחברים 1 ועוד ${adjusted} ועוד 2.`:`מחברים ${times[0]} ועוד ${times[1]}.`)+` הנסיעה נמשכת ${total} דקות.`,
    retry:timing?'זה הזמן המקורי. בדקי מה השתנה בדרך.':'ספרת רק את הקטע הראשון. כמה דקות נוספו מהלב עד הירח?'
  };
}

const lessons={fold,tower,turn,cogs,nets,mosaic,safe,cargo,orbit,rails};

export function primer(id,level,round=0) {
  const lesson=lessons[id](level,round+Math.floor(round/2));
  const {rule,ask,art,alt,why,retry,right,other}=lesson;
  const answer=(level+id.length+Math.floor(round/2))%2;
  const options=answer?[other,right]:[right,other];
  return {rule,ask,alt,why,retry,answer,options:options.map(String),art:frame(art(false)),worked:frame(art(true))};
}
