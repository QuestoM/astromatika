// Each generator builds one visual puzzle, its spoken equivalent and its proof
// from the same model. Keep IDs and the order of skills stable for bookmarks.
export const rules = [
  {
    id: 'mosaic', title: 'פסיפס האור',
    hook: 'אורות נדלקים ונעלמים. איזה לוח ישלים את הפסיפס?',
    intro: 'בכל שורה שני לוחות שולחים אור ללוח שלישי. גלי איזה אור נדלק בכל פינה ובחרי את הלוח החסר.',
    make: (level, seed) => mosaic(level, seed)
  },
  {
    id: 'safe', title: 'הכספת של קפלר',
    hook: 'קפלר שכח את הקוד. אילו סמלים יפתחו את הכספת?',
    intro: 'ליד כל ניסיון כתוב כמה סמלים בדיוק במקום הנכון. השווי כל קוד לניסיונות ובחרי את זה שמתאים לכולם.',
    make: (level, seed) => safe(level, seed)
  },
  {
    id: 'cargo', title: 'משקל נוצה',
    hook: 'כמה שוקלים האוצרות של קפלר? המשקל האחרון התקלקל.',
    intro: 'המספר על כל משקל שייך לכל החפצים שעליו יחד. חפצים זהים שוקלים אותו דבר. מצאי את המשקל החסר.',
    make: (level, seed) => cargo(level, seed)
  },
  {
    id: 'orbit', title: 'מועדון הכוכבים',
    hook: 'שני מועדונים נפגשים. מי שייך לשניהם ומי רק לאחד?',
    intro: 'כל עיגול הוא מועדון. כוכב שנמצא בשני העיגולים חבר בשניהם. כוכב בחוץ אינו חבר באף מועדון.',
    make: (level, seed) => orbit(level, seed)
  },
  {
    id: 'rails', title: 'רכבת הלילה',
    hook: 'הרכבת מוכנה. באיזו דרך נגיע לירח בפחות זמן?',
    intro: 'סעי מהשמש לירח לפי החצים. המספרים מראים כמה דקות נמשך כל קטע. חברי את הזמנים לאורך כל דרך.',
    make: (level, seed) => rails(level, seed)
  }
];

// The three diagrams that share symbols also share names for the audio reader.
const navy = '#192441', plum = '#352855', chalk = '#fff7dc', amber = '#ffd064';
const teal = '#72eed2', lilac = '#c0b4ff', ice = '#aee0ff', rose = '#ff8f9d';
const names = ['לב', 'ברק', 'טיפה', 'יהלום', 'טבעת', 'עלה'];
const colors = [rose, amber, ice, lilac, '#ffaf7c', teal];
const series = (n, fn) => Array.from({length:n}, (_,i)=>fn(i));
const repeat = (n, fn) => series(n,fn).join('');
const pick = (arr, index) => arr[index % arr.length];
const line = (d,stroke,width=2,fill='none') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const box = (x,y,w,h,r,fill,stroke='none',width=2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const circle = (x,y,r,fill,stroke='none',width=2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const text = (x,y,value,size=30,fill=chalk) =>
  `<text text-anchor="middle" x="${x}" y="${y}" direction="${/[א-ת]/.test(value)?'rtl':'ltr'}" font-size="${size}" font-weight="800" fill="${fill}">${value}</text>`;
const group = (x,y,inside,scale=1,attr='') => `<g transform="translate(${x} ${y}) scale(${scale})" ${attr}>${inside}</g>`;
const svg = (w,h,inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" dir="ltr" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
const sparkle = (x,y,r,c=chalk) => group(x,y,line('M0 -6Q1 -1 5 0Q1 1 0 6Q-1 1 -5 0Q-1 -1 0 -6',c,1,c),r/6);
function board(inside,bg=navy) {
  return svg(500,220,box(1,1,498,218,19,bg) +
    '<g opacity=".42">' + repeat(32,i=>circle(13+(i*213)%474,15+(i*43)%190,1+i%3*.45,ice)) +
    sparkle(30,28,7,ice)+sparkle(51,15,3,ice)+sparkle(478,193,7,ice)+sparkle(463,205,3,ice)+'</g>' + inside);
}
// The part of the board that has something on it, as [x, y, width, height].
const across = (left,right) => {
  const x = Math.max(1,Math.round(left)), end = Math.min(499,Math.round(right));
  return [[x,1,end-x,218]];
};
function token(x,y,id,r=20) {
  const c = colors[id];
  const art = [
    line('M0 15C-28 -2 -12 -23 0 -9C12 -23 28 -2 0 15Z',navy,2,c) + line('M-11 -5Q-9 -10 -6 -8',chalk,2.8),
    line('M-1 -16H12L3 -4H13L-7 17L-3 3H-13Z',navy,2,c) + line('M2 -12L0 -8',chalk,2.4),
    line('M0 -17Q-12 -3 -12 3A12 12 0 1 0 12 3Q12 -3 0 -17Z',navy,2,c) + line('M-6 7Q-10 3 -6 -2',chalk,3),
    line('M-16 -6L-8 -14H8L16 -6L0 15Z',navy,2,c)+line('M-14 -6H14M-7 -6L0 13L7 -6',plum,1.6)+line('M-6 -9L-3 -12',chalk,2.7),
    circle(0,0,15,c,navy)+circle(0,0,6,navy)+line('M-9 -6Q-7 -10 -3 -10',chalk,2.5),
    line('M-10 11Q-20 -11 14 -15Q16 15 -10 11Z',navy,2,c)+line('M-14 15L6 -7M-2 2V-5M-5 6H3',navy,2),
  ][id];
  return group(x,y,art,r/18,`data-token="${id}"`);
}
const plate = [17,2,106,75];
function numberOption(n) {
  return {
    art:svg(140,80,box(20,9,100,65,18,navy)+box(20,5,100,62,18,'#2e4265',navy,3)+
      line('M36 11H61',ice,2.5)+text(70,50,n,42,chalk)),label:String(n)
  };
}

// One bit per corner. The inverse task uses the fact that switching the same
// lamp twice restores it. In a hidden-rule example all four input pairs occur.
const corners = ['למעלה מימין','למעלה משמאל','למטה מימין','למטה משמאל'];
const switches = [
  [(a,b)=>a|b, 'נדלק כל אור שדולק באחד הלוחות או בשניהם.', 'חפשי את כל הפינות המוארות בשני הלוחות יחד.'],
  [(a,b)=>a&b, 'נדלק רק אור שדולק בשני הלוחות יחד.', 'בדקי באילו פינות יש שתי נורות דולקות באותו מקום.'],
  [(a,b)=>a&~b, 'נשארו רק אורות שדולקים בלוח הימני בלבד.', 'התחילי מימין. כבי בדמיון כל אור שדולק גם באמצע.'],
  [(a,b)=>b&~a, 'נשארו רק אורות שדולקים בלוח האמצעי בלבד.', 'התחילי באמצע. כבי בדמיון כל אור שדולק גם מימין.'],
  [(a,b)=>a^b, 'נדלק רק אור שדולק בלוח אחד בדיוק.', 'מה קורה כשאותו אור דולק בשניהם? כאן הוא כבה.'],
  [(a,b)=>15^(a|b), 'נדלקו האורות שהיו כבויים בשני הלוחות.', 'חפשי פינה חשוכה בלוח הימני ובדקי אותה גם באמצע.'],
  [(a,b)=>15^(a^b), 'שתי נורות באותו מצב מדליקות אור.', 'השווי פינה לפינה. גם שתי נורות כבויות הן זוג זהה.']
];
function tile(x,y,value,size) {
  const inside = box(-44,-42,88,89,14,'#101930','#4d6180') +
    box(-44,-46,88,88,14,value===null?'#513754':'#36476b',value===null?amber:'#849cc5',2.4) +
    (value===null ? text(0,20,'?',66,amber) : repeat(4,i=>{
      const lit = value & (1<<i);
      return group(i%2?-19:19,i<2?-21:17,
        circle(0,0,15,lit?'#ffa444':'#192541',lit?'#ffda6e':'#5d7091')+
        (lit ? circle(0,-1,10,'#ffe585')+circle(-3,-4,4,'#fffbea') : circle(0,0,3,'#516588')));
    }));
  return group(x,y,inside,size/94,`data-lights="${value??'?'}"`);
}
function litText(value) {
  if (value===null) return 'לוח חסר';
  if (value===0) return 'הכול כבוי';
  if (value===15) return 'הכול דולק';
  return 'אור '+corners.filter((_,i)=>value&(1<<i)).join(' וגם ');
}
function mosaic(level,seed) {
  const inverse = level===11, secret = level===10 || level===12;
  const round = seed+1;
  const mode = level===10 ? round%3 : level===12 ? (round+2)%7 : [0,0,0,1,2,3,4,5,6,0,4][level-1];
  const [apply,rule,hint] = switches[mode];
  const examples = [];
  // Enumerating 14 x 14 cases avoids a repeated answer or an ambiguous
  // example from a run of unlucky random draws.
  for(let a=1;a<=14;a++) for(let b=1;b<=14;b++) {
    const shared = a&b, onlyA = a&~b, onlyB = b&~a, neither = 15^(a|b);
    const single = n=>(n & (n-1))===0;
    if (level===1 ? shared || !single(a) || !single(b) :
        level===2 ? shared || !neither || single(a)&&single(b) :
        !(shared && onlyA && onlyB && neither)) continue;
    examples.push([a,b,apply(a,b)]);
  }
  const rows = series(secret?3:2,i=>pick(examples,round*5+level+7*i));
  const [a,b,c] = rows.at(-1);
  const answer = inverse ? b : c;
  const count = n=>n.toString(2).replaceAll('0','').length;
  // A same-size distractor forces a check of position as well as quantity.
  const alternatives = series(16,i=>i).filter(n=>n!==answer && count(n)===count(answer));
  const twin = pick(alternatives,seed+level);
  const trap = pick([a,b,c,a&b,a|b,a^b,answer^1,answer^2].filter(n=>n!==answer && n!==twin),seed);
  const options = [answer,twin,trap];
  rows.at(-1)[inverse?1:2] = null;
  const drawing = solved => board(rows.map((row,i)=>{
    const y = (i+.5)*220/rows.length;
    const size = secret?64:92;
    const accent = !solved && i===rows.length-1?amber:teal;
    const gap = size/2 + 7;
    return line(`M${392-gap} ${y}H${252+gap}M${252-gap} ${y}H${79+gap}l14 -11m-14 11l14 11`,accent,5) +
      circle(322,y,6,navy,accent,4)+
      row.map((lights,j)=>{
        const x = [392,252,79][j];
        if (lights!==null || !solved) return tile(x,y,lights,size);
        return box(x-gap+4,y-gap+4,size+6,size+6,13,'none',teal,4)+tile(x,y,answer,size);
      }).join('');
  }).join(''));
  const describe = solved=>'בכל שורה מימין לשמאל. '+rows.map(row=>row.map(lights=>
    litText(solved && lights===null?answer:lights)).join('. ')).join('. שורה חדשה. ');
  function option(n) {
    const piece = {art:svg(140,80,tile(70,40,n,76)),label:litText(n)};
    if (n===answer) return piece;
    const corner = corners.find((_,i)=>(n^answer)&(1<<i));
    piece.retry = 'בדקי שוב את הפינה '+corner+'. '+(secret?
      'חפשי בשורה הראשונה אותו זוג אורות. מה הופיע בלוח השמאלי?':inverse?
      'האם המצב מימין צריך להתהפך כדי לקבל את התוצאה משמאל?':hint);
    return piece;
  }
  return {
    ask:secret?'אותו כלל פועל בכל פינה. איזה לוח חסר?':inverse?'רק אור שדלק בלוח אחד נשאר. מה היה בלוח האמצעי?':rule+' מה חסר?',
    art:drawing(false),solutionArt:drawing(true),solutionAlt:describe(true),
    parts:across(secret?35:20,secret?436:451),frame:[32,-1,76,81],
    options:options.map(option),answer:0,
    hint:secret?'עקבי אחרי פינה אחת. מה קורה לשני אורות דולקים? ומה קורה כשדולק רק אחד?':
      inverse?'התחילי מימין ומשמאל. איפה התוצאה הפוכה מהמצב בלוח הימני?':hint,
    why:inverse?'האור באמצע הפך כל פינה שבה המצב מימין שונה מהתוצאה משמאל.':rule+' '+litText(answer)+'.',
    alt:describe(false)
  };
}

// Every template uses exactly three available symbols. Permuting the symbols
// and columns together preserves the solution. Codes need not be permutations.
// At later stops each distractor survives all clues except one.
const trials = [
  ['01','10','22'],
  ['00','01','02'],
  ['012','100','221'],
  ['010','102','221'],
  ['011','001','021'],
  ['010','001','012','102'],
  ['012','001','002','010'],
  ['011','001','002','101','210'],
  ['0012','0001','0010','1120'],
  ['0110','0001','0010','0102'],
  ['0121','0001','0002','0110','1012'],
  ['0012','0001','0002','0102','0121']
];
const alphabets = [];
for(let a=0;a<4;a++) for(let b=a+1;b<5;b++) for(let c=b+1;c<6;c++) alphabets.push([a,b,c]);
const rotate = (items,n) => items.slice(n%items.length).concat(items.slice(0,n%items.length));
const hits = (a,b) => a.filter((v,i)=>v===b[i]).length;
const wordCode = code => code.map(id=>names[id]).join(', ');
function safe(level,seed) {
  const list = pick(alphabets,seed*7+level*3);
  const palette = rotate(seed%2 ? [...list].reverse() : list,seed+level);
  const decode = code => {
    const digits = [...code].map(c=>palette[c]);
    return rotate(seed%2?digits.reverse():digits,seed+level);
  };
  const [code,...rows] = trials[level-1].map(decode);
  const clues = rotate(rows, Math.floor(seed/3)).map(row=>({row,score:hits(row,code)}));
  const possible = series(3**code.length,n=>series(code.length,i=>palette[Math.floor(n/3**i)%3]));
  const nearMiss = clues.map((_,i)=>possible.filter(guess=>clues.every(({row,score},j)=>
    (hits(guess,row)===score)===(i!==j))));
  const decoys = rotate(nearMiss,seed).map((pool,i)=>pick(pool,seed+i)).slice(0,2);
  function glyphs(digits,distance,solved) {
    return digits.map((id,i)=>{
      const yes = solved && code[i]===id;
      return group(((digits.length-1)*.5-i)*distance,0,
        box(-.4*distance,-.4*distance,distance*.8,distance*.8,.16*distance,
          yes?'#1b675f':'#415070',yes?teal:'#7184a9',yes?4:1.6)+
        token(0,0,id,.39*distance),1,solved&&!yes?'opacity=".5"':'');
    }).join('');
  }
  function display(solved) {
    const all = solved ? [...clues,{row:code}] : clues;
    const step = Math.min(76,204/all.length), pitch = Math.min(74,step+6);
    return board(box(9,9,87,202,16,'#2b3c5c')+text(52,37,'סמלים',24)+
      list.map((id,i)=>group(52,70+50*i,circle(0,0,23,navy)+token(0,0,id,22))).join('')+
      all.map(({row,score},i)=>{
        const result = score===undefined;
        const y = 110+(i-(all.length-1)/2)*step;
        const badge = result?text(0,9,'הקוד',26,navy):
          text(-13,11,score,32,teal)+line('M10 0L17 7L30 -8',teal,5);
        return group(0,y,group(337,0,glyphs(row,pitch,solved)) +
          group(151,0,box(-42,-17,84,34,10,result?teal:'#121f37',teal)+badge),1,`data-score="${score??'code'}"`);
      }).join(''));
  }
  const zero = clues.findIndex(c=>!c.score);
  const wide = Math.min(74,Math.min(76,204/clues.length)+6)*((code.length-1)/2+.4);
  const pitch = Math.min(135/code.length,54);
  function option(digits) {
    const piece = {
      art:svg(140,80,group(70,40,glyphs(digits,Math.min(135/digits.length,54)))),
      label:'מימין לשמאל, '+wordCode(digits)
    };
    const i = clues.findIndex(c=>c.score!==hits(c.row,digits));
    if (i!==-1) {
      const clue = clues[i];
      piece.retry = 'בשורה '+(i+1)+' כתוב '+clue.score+'. בקוד שבחרת קיבלנו '+hits(clue.row,digits)+'. השווי סמל לסמל באותו מקום.';
    }
    return piece;
  }
  return {
    ask:'המספר מראה כמה סמלים במקום הנכון. איזה קוד מתאים?',
    art:display(false),solutionArt:display(true),solutionAlt:'הקוד מימין לשמאל, '+wordCode(code)+'. ההתאמות מסומנות.',
    parts:across(1,337+wide+14),strips:true,frame:[70-pitch*(code.length/2-.1)-3,40-.4*pitch-3,pitch*(code.length-.2)+6,.8*pitch+6],
    options:[code,...decoys].map(option),answer:0,
    hint:zero>=0?'בשורה '+(zero+1)+' יש אפס התאמות. פסלי כל קוד שיש בו אפילו סמל אחד באותו מקום.':
      'השווי כל קוד לשורה הראשונה. ספרי רק סמלים זהים באותו מקום. בדקי גם את שאר השורות.',
    why:'הקוד מופיע למטה. בכל שורה מסומנים הסמלים שבמקום הנכון. מספרם מתאים בדיוק לרמז.',
    alt:'סמלים אפשריים, '+wordCode(list)+'. אותה צורה יכולה לחזור. מימין לשמאל. '+
      clues.map(c=>wordCode(c.row)+'. מספר ההתאמות '+c.score).join('. ')
  };
}

// The final scale is always hidden. The last four problems can be solved
// directly by combining whole loads, even without the individual weights.
function cargo(level,seed) {
  const [a,b,c] = rotate([3,0,1,5],level+seed);
  const [A,B] = [names[a],names[b]];
  const x = 2+(seed*5+level*3)%13;
  const y = 2+(x-2+3+(seed*7+level)%9)%13;
  const z = 1+(seed*4+level)%11;
  const mass = {[a]:x,[b]:y,[c]:z};
  const weights = items=>items.reduce((total,id)=>total+mass[id],0);
  const n = level===2 || level===6 ? 3+seed%2 : 2;
  const copies = series(n,()=>a);
  const [loads,hint,why] = [
    [[[a,a],[a]],
      'שני הפריטים הזהים מתחלקים במשקל שווה בשווה.',
      'מחצית מ־'+(2*x)+' היא '+x+'. זה המשקל של כל '+A+'.'],
    [[copies,[a]],
      'כמה פריטים זהים על המשקל הראשון? חלקי את המספר בכמות הפריטים.',
      'המשקל הכולל הוא '+n*x+'. מחלקים ב־'+n+' ומקבלים '+x+' לכל '+A+'.'],
    [[[a,a],[a,a,a]],
      'מצאי כמה שוקל פריט אחד. הוסיפי את משקלו למשקל של הזוג.',
      'כל '+A+' שוקל '+x+'. לזוג ששוקל '+(2*x)+' הוספנו עוד '+x+' וקיבלנו '+(3*x)+'.'],
    [[[a,a,a],[a,a]],
      'מה המשקל של שליש מהשלישייה? הורידי אותו מהסכום.',
      'שליש מ־'+(3*x)+' הוא '+x+'. נשאר זוג שמשקלו '+(2*x)+'.'],
    [[[a,a],[b,b],[a,b]],
      'קחי חצי מכל קבוצה. מה יש לך עכשיו?',
      'חצי מכל זוג נותן '+A+' ו'+B+'. המשקל יחד הוא '+x+' ועוד '+y+', כלומר '+(x+y)+'.'],
    [[copies,[a,b],[b]],
      'מצאי קודם כמה שוקל '+A+' אחד. מה יישאר אם תורידי אותו מהזוג?',
      'לכל '+A+' משקל '+x+'. מורידים '+x+' מ־'+(x+y)+' ונשאר '+B+' במשקל '+y+'.'],
    [[[a,a],[a,b,b],[b]],
      'הורידי מהשלישייה את המשקל של '+A+' אחד. כמה פריטים נשארו?',
      'הורדנו '+x+' מ־'+(x+2*y)+' ונשאר זוג במשקל '+(2*y)+'. מחציתו היא '+y+'.'],
    [[[a,b],[a,a,b],[a]],
      'השווי בין שתי הקבוצות. איזה פריט נוסף לקבוצה הגדולה יותר?',
      'ההבדל הוא '+A+' אחד. ההפרש בין '+(2*x+y)+' לבין '+(x+y)+' הוא '+x+'.'],
    [[[a,b],[a,b,b],[a]],
      'הפרש המשקלים נותן את המשקל של '+B+'. איך הוא יכול לעזור לך עם הזוג?',
      'ההפרש הוא '+y+', המשקל של '+B+'. אחרי שמורידים אותו מ־'+(x+y)+' נשאר '+x+'.'],
    [[[a,b],[a,c],[a,a,b,c]],
      'הניחי את שתי הקבוצות יחד בדמיון. ספרי כמה פעמים כל פריט מופיע.',
      'שני הזוגות יחד נותנים בדיוק את הקבוצה המבוקשת. '+(x+y)+' ועוד '+(x+z)+' הם '+(2*x+y+z)+'.'],
    [[[a,a,b,c],[a,b],[a,c]],
      'האם תוכלי להוציא מהקבוצה הגדולה את כל הזוג שעל המשקל השני?',
      'הוצאנו '+A+' ו'+B+' מהקבוצה. מהמשקל '+(2*x+y+z)+' הורדנו '+(x+y)+' ונשאר '+(x+z)+'.'],
    [[[a,b],[b,c],[a,c],[a,b,c]],
      'חברי את כל המשקלים הידועים. כמה פעמים שקלת כל פריט בסך הכול?',
      'כל פריט נשקל פעמיים. שלושת הזוגות שוקלים '+(2*(x+y+z))+' ולכן השלישייה שוקלת '+(x+y+z)+'.']
  ][level-1];
  const question = loads.at(-1), total = weights(question);
  const known = loads.slice(0,-1).map(weights);
  const traps = [
    known[0],Math.abs(known[0]-(known[1]??x)),x,y,2*total,known.reduce((a,b)=>a+b),
    total+1,Math.max(1,total-1),total+2
  ].filter(value=>value!==total && value>0);
  const trapsByLevel = [2*x,Math.max(1,n*x-n),2*x,x,2*x,x,2*y,y,y,x+y+z,x+y+z,2*total];
  const trap = trapsByLevel[level-1];
  const other = pick([...new Set(traps)].filter(value=>value!==trap),seed+level);
  const trapHint = [
    'זה המשקל של שני הפריטים יחד. איך תמצאי את המשקל של אחד מהם?',
    'נסי לחלק את המשקל שווה בשווה בין '+n+' הפריטים הזהים.',
    'זה המשקל של זוג. מה צריך להוסיף כדי לקבל משקל של שלישייה?',
    'זה המשקל של פריט אחד. כמה פריטים יש על המשקל השמאלי?',
    'זה המשקל של זוג פריטים זהים. שימי לב שאחד מהם התחלף.',
    'מצאת כמה שוקל '+A+'. מה יישאר כשתורידי אותו מהזוג?',
    'זה המשקל של שני הפריטים שנשארו אחרי החיסור. כמה שוקל אחד מהם?',
    'זה המשקל של '+B+'. מי מופיע פעם אחת במשקל הימני ופעמיים באמצעי?',
    'מצאת את ההפרש, שהוא המשקל של '+B+'. הורידי אותו מהזוג.',
    'זה הסכום של פריט אחד מכל סוג. איזה פריט מופיע פעמיים?',
    'זה המשקל של פריט אחד מכל סוג. איזה פריט צריך להוציא כדי שיישאר הזוג המבוקש?',
    'זה הסכום של שלוש השקילות. כמה פעמים נספר בו כל פריט?'
  ][level-1];
  const spacing = loads.length===2 ? 192 : 496/loads.length;
  const w = Math.min(150,spacing-8);
  const scale = solved=>board(loads.map((items,i)=>{
    const missing = i===loads.length-1;
    const shade = missing&&!solved ? amber : teal;
    const face = missing&&!solved ? '?' : weights(items);
    const radius = Math.min(29,(w-8)/Math.min(items.length,3)/2);
    const icons = items.map((id,j)=>{
      const col = items.length===4?j%2:j;
      const columns = items.length===4?2:items.length;
      const x = ((columns-1)/2-col)*radius*2;
      const reveal = solved && (level<=9 || level===12) && items.length!==4;
      const y = items.length===4 ? (j<2 ? 16 : 59) : 83-radius;
      return token(x,y,id,radius)+(reveal?text(x,22,mass[id],24,teal):'');
    }).join('');
    const frame = line(`M${-w*.44} 182L${-w*.36} 106H${w*.36}L${w*.44} 182Z`,navy,3,missing?'#c37848':'#478f9a')+
      box(-w*.275,94,w*.55,15,4,'#bcd3d7',navy)+box(-w*.48,82,w*.96,15,7,'#b5c6d8',navy)+
      line(`M${-w*.42} 86H${w*.42}`,chalk,3)+box(-w*.46,178,w*.92,10,4,'#111f37')+
      box(-w*.31,118,w*.62,52,10,navy,shade,missing&&solved?5:2)+text(0,158,face,43,shade);
    return group(250+((loads.length-1)/2-i)*spacing,12,frame+icons,1,`data-weight="${face}"`);
  }).join(''),'#26344a');
  return {
    ask:'איזה מספר חסר על המשקל השמאלי?',art:scale(false),solutionArt:scale(true),
    solutionAlt:'על המשקל השמאלי '+wordCode(question)+'. משקל כולל '+total+'.',
    options:[numberOption(total),{...numberOption(trap),retry:trapHint},{...numberOption(other),retry:hint}],
    parts:across(250-(loads.length-1)/2*spacing-w*.48-12,250+(loads.length-1)/2*spacing+w*.48+12),frame:plate,
    answer:0,hint,why,
    alt:'המשקלים מימין לשמאל. '+loads.map((items,i)=>wordCode(items)+'. '+
      (i<known.length?'משקל '+known[i]:'משקל חסר')).join('. ')
  };
}

// Four disjoint populations let a child count either members or memberships.
// A numbered star keeps its identity in the question, map and answers.
function star(x,y,n,r=21,mark=n) {
  const points = series(16,i=>{
    const angle = i*Math.PI/8;
    const distance = i%2 ? 16 : 21;
    return Math.round(distance*Math.cos(angle))+' '+Math.round(distance*Math.sin(angle));
  });
  const center = mark==='tick' ? line('M-8 0L-2 6L9 -6',navy,4) :
    mark==='' ? circle(-4,-5,4,chalk) : text(0,8,mark,24,navy);
  return group(x,y,line('M'+points.join('L')+'Z',navy,2,amber)+center,r/21,`data-star="${n}"`);
}
const zones = [
  [[140,81],[141,140],[178,112]],
  [[250,110],[250,60],[250,160]],
  [[360,81],[359,140],[322,112]],
  [[51,110],[447,62],[449,157]]
];
function orbit(level,seed) {
  // Each base-three digit controls one region. A step coprime to 81 visits
  // every possible four-region population before repeating one.
  const variant = (seed*13+level*16)%81;
  const [sea,both,fire,out] = [1,3,9,27].map(place=>1+Math.floor(variant/place)%3);
  const total = sea+fire+both+out;
  const ids = rotate(series(total,i=>i+1),2*seed+level);
  // Distribute numbers around the drawing instead of grouping consecutive IDs.
  const members = [sea,both,fire,out].map((n,i)=>series(n,()=>ids.splice((seed+level+i*2)%ids.length,1)[0]));
  const badges = circle(194,110,101,'#144266',teal,4) +
    `<circle cx="306" cy="110" r="101" fill="#ff7d89" fill-opacity=".23" stroke="${rose}" stroke-width="4" stroke-dasharray="7 5"/>`+
    box(132,22,74,36,12,teal)+text(169,49,'ים',28,navy)+
    box(294,22,74,36,12,rose)+text(331,49,'אש',28,navy);
  const counts = 'רק בים '+sea+', רק באש '+fire+', בשניהם '+both+' ובחוץ '+out+'.';
  const [target,ask,hint,why] = [
    [0,'איזה מהכוכבים חבר רק במועדון הים?',
      'מצאי את עיגול הים. שימי לב איפה מתחיל עיגול האש.',
      'הכוכב הזה נמצא בתוך עיגול הים ומחוץ לעיגול האש.'],
    [2,'איזה מהכוכבים חבר באש אבל לא בים?',
      'עקבי אחרי הקו המקווקו של האש. אילו כוכבים בתוכו נשארו מחוץ לים?',
      'הכוכב הזה נמצא בתוך עיגול האש ומחוץ לעיגול הים.'],
    [1,'איזה מהכוכבים מקבל הזמנה גם מהים וגם מהאש?',
      'בחרי כוכב. האם הוא בתוך הקו הרצוף וגם בתוך הקו המקווקו?',
      'שני העיגולים מקיפים את הכוכב הזה, לכן הוא מקבל שתי הזמנות.'],
    [3,'איזה מהכוכבים לא הוזמן לאף מועדון?',
      'בדקי לגבי כל כוכב אם הוא נמצא מחוץ לשני העיגולים.',
      'הכוכב הזה נמצא מחוץ לשני העיגולים, לכן אף מועדון לא יזמין אותו.'],
    [sea+both,'כמה כוכבים שייכים למועדון הים, כולל חברים בשניהם?',
      'עברי לאורך הקו הרצוף. ספרי את כל הכוכבים שבתוכו.',
      'רק בים יש '+sea+' ובשני המועדונים יש '+both+'. יחד יש בים '+(sea+both)+'.'],
    [total-fire-both,'כמה כוכבים לא שייכים למועדון האש?',
      'מה נמצא מחוץ לקו המקווקו? בדקי גם מעבר לעיגול הים.',
      'רק בים יש '+sea+' ומחוץ לשני העיגולים יש '+out+'. יחד '+(sea+out)+' שאינם באש.'],
    [total-out,'כמה כוכבים חברים במועדון אחד לפחות?',
      'גם מי שחבר בשניהם נספר, אבל רק פעם אחת.',
      counts+' בתוך העיגולים יש '+(total-out)+'.'],
    [sea+fire,'כמה כוכבים חברים במועדון אחד בדיוק?',
      'דמייני שאת מסתירה את החלק המשותף. מי עוד בתוך עיגול?',
      'רק בים יש '+sea+' ורק באש יש '+fire+'. על מי שחבר בשניהם מדלגים.'],
    [out+both,'כמה כוכבים מקבלים שתי הזמנות או אף הזמנה?',
      'חפשי את מי שבשני העיגולים ואת מי שבחוץ.',
      'באמצע יש '+both+' עם שתי הזמנות ובחוץ יש '+out+' בלי הזמנה. יחד '+(out+both)+'.'],
    [both+1,'כוכב '+members[0][0]+' מצטרף גם לאש. כמה חברים עכשיו בשניהם?',
      'מצאי איפה כוכב '+members[0][0]+' עכשיו. לאן יזוז כשיישאר בים ויצטרף גם לאש?',
      'בהתחלה היו בשניהם '+both+'. גם כוכב '+members[0][0]+' עובר לאמצע, ולכן יש שם '+(both+1)+'.'],
    [sea+fire+1,'כוכב '+members[1][0]+' עוזב את הים. כמה חברים עכשיו במועדון יחיד?',
      'בדקי אם אחרי העזיבה יש לכוכב הזה עוד מועדון.',
      'כוכב '+members[1][0]+' נשאר רק באש. הוא מצטרף ל־'+(sea+fire)+' שכבר היו חברים במועדון יחיד.'],
    [sea+fire+both*2,'כל מועדון מזמין את כל חבריו. כמה הזמנות נשלחו?',
      'ספרי פעם אחת את הזמנות הים ופעם שנייה את הזמנות האש. מי נספר פעמיים?',
      'הים שלח '+(sea+both)+' והאש שלחה '+(fire+both)+'. כל כוכב באמצע קיבל שתי הזמנות.']
  ][level-1];
  const choices = level<=4 ? [
    members[target][0],...rotate(members.filter((_,i)=>i!==target),seed).slice(0,2).map(a=>a[0])
  ] : [target,...new Set([sea+fire,sea+both,both,total-out,total,fire+both,target+1,target-1]
    .filter(n=>n!==target))].slice(0,3);
  const after = members.map(list=>list.slice());
  if (level===10) after[1].push(after[0].shift());
  if (level===11) after[2].push(after[1].shift());
  const showIds = level<=4 || level===10 || level===11;
  const included = [[],[],[],[],[0,1],[0,3],[0,1,2],[0,2],[1,3],[1],[0,2],[0,1,2]][level-1];
  function stars(solved) {
    return board(badges+(solved?after:members).map((list,i)=>{
      const places = rotate(zones[i],seed+level+i);
      if (list.length===4 && i===2) places.push([310,164]);
      if (list.length===4 && i===1) places.splice(0,3,[250,54],[228,110],[250,166],[272,110]);
      return group(0,0,list.map((n,j)=>{
        const [x,y] = places[j];
        const counted = solved && (level<=4 ? n===choices[0] : included.includes(i));
        const mark = showIds?n:counted?(level===12&&i===1?2:'tick'):'';
        return `<g opacity="${solved && !counted ? .36 : 1}">`+
          (counted?circle(x,y,22,navy,teal,3):'')+star(x,y,n,21,mark)+'</g>';
      }).join(''),1,`data-zone="${i}"`);
    }).join(''));
  }
  const describe = sets=>sets.map((list,i)=>['רק בים','בשני המועדונים','רק באש','בחוץ'][i]+', '+
    (showIds?list.join(', ')||'אין':list.length)).join('. ');
  function option(n) {
    if (level<=4) {
      const piece = {label:'כוכב '+n,art:svg(140,80,star(70,40,n,36))};
      const place = members.findIndex(set=>set.includes(n));
      if (place!==target) {
        const locations = ['רק בים','בשני המועדונים','רק באש','מחוץ לשני העיגולים'];
        piece.retry = 'כוכב '+n+' נמצא '+locations[place]+'. חפשי כוכב שנמצא '+locations[target]+'.';
      }
      return piece;
    }
    const piece = numberOption(n);
    if (n!==target) {
      piece.retry = 'בחרת '+n+'. '+hint;
      if (n===both && level===5) piece.retry = 'באמצע יש '+n+'. האם יש חברים נוספים במועדון הים?';
      if (n===total && level===7) piece.retry = 'זה מספר כל הכוכבים. מי נשאר מחוץ לשני המועדונים?';
      if (n===total-out && level===8) piece.retry = 'כך סופרים את כל החברים. אילו מהם חברים גם בים וגם באש?';
      if (n===both && level===10) piece.retry = 'זה מספר החברים בשני המועדונים לפני ההצטרפות. מה משתנה אחריה?';
      if (n===sea+fire && level===11) piece.retry = 'כך היה לפני העזיבה. מה קורה לכוכב '+members[1][0]+' אחרי שעזב את הים?';
      if (n===total-out && level===12) piece.retry = 'זה מספר הכוכבים שהוזמנו. מי מהם קיבל שתי הזמנות?';
    }
    return piece;
  }
  return {
    ask,art:stars(false),solutionArt:stars(true),solutionAlt:describe(after)+'. '+(level<=4?'סומן כוכב '+choices[0]:why),
    options:choices.map(option),answer:0,hint,why,
    parts:across(20,480),frame:level<=4?[32,2,76,76]:plate,
    alt:describe(members)
  };
}

// A station is a symbol, edges are travel times. The graph is acyclic and
// every trip goes from the sun (6) to the moon (7), right to left on screen.
const stationNames = [...names,'שמש','ירח'];
function schedule(level,seed) {
  // Bound the generator to a tested set of timetables. Never roll a new
  // puzzle just because the UI remounted or the screen changed orientation.
  let state = 97531*level + seed%48;
  function roll(max) {
    state = (Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state*max/4294967296);
  }
  const fork = level>=4;
  const lanes = level===4 || level===5 ? 2 : 3;
  const symbols = rotate(series(6,i=>i),2*seed+level);
  const first = series(lanes,()=>symbols.splice(roll(symbols.length),1)[0]);
  const last = fork ? series(lanes,()=>symbols.splice(roll(symbols.length),1)[0]) : first;
  const gate = roll(2) ? first : last;
  const hub = lanes===2 ? roll(2) : 1;
  const special = gate[hub];
  const stops = series(lanes,i=>[i,i]);
  if (fork) {
    for (let i=0;i<lanes;i++) {
      if (i!==hub) stops.push(gate===first ? [hub,i] : [i,hub]);
    }
  }
  const exact = [3,5,9].includes(level);
  const cap = level===1?4:level<5?6:9;
  const minute = ()=>1+roll(cap);
  for (let attempt=0;attempt<100;attempt++) {
    const entry = first.map(minute), exit = last.map(minute);
    if (level===1) exit.fill(exit[0]);
    const routes = stops.map(([i,j])=>{
      const via = fork ? [first[i],last[j]] : [first[i]];
      const middle = fork ? minute() : 0;
      const passes = via.includes(special);
      const raw = entry[i]+middle+exit[j];
      const cost = level===11 ? 1 : level===12 ? middle*2 : middle;
      const duration = entry[i]+cost+exit[j]+(level===10 && passes ? 5 : 0);
      const valid = level===7 ? passes : level===8 ? !passes : true;
      return {i,j,via,middle,passes,raw,duration,valid,cost};
    });
    const byTime = routes.filter(r=>r.valid).sort((a,b)=>a.duration-b.duration);
    const best = exact ? byTime[roll(byTime.length)] : byTime[0];
    if (byTime.filter(r=>r.duration===best.duration).length!==1) continue;
    if (level===2 && entry[best.i]===Math.min(...entry)) continue;
    // A changed timetable often changes the answer. Sometimes waiting at
    // the requested station still leads to a faster trip.
    const fastest = routes.reduce((a,b)=>a.raw<b.raw?a:b);
    const waitWins = level===10 && seed%4===3;
    if (waitWins && !best.passes) continue;
    if (level>=7 && !exact && !waitWins && fastest.raw>=best.raw) continue;
    const runners = byTime.filter(r=>r!==best);
    const decoys = level>=7 && !exact && !waitWins ?
      [fastest, runners.find(r=>r!==fastest)] : runners.slice(0,2);
    return {first,last,entry,exit,fork,routes,special,best,decoys,exact};
  }
  throw new Error('No train timetable '+level+'/'+seed);
}
function railArt({first,last,entry,exit,fork,routes,best},solved=false) {
  const tier = i=>110+(i-(first.length-1)/2)*(first.length===2?110:76);
  const points = [];
  points[6] = [465,110];
  points[7] = [35,110];
  first.forEach((id,i)=>{points[id]=[fork?324:250,tier(i)];});
  if (fork) last.forEach((id,i)=>{points[id]=[176,tier(i)];});
  const path = [6,...best.via,7];
  function track(from,to,time) {
    const [x,y] = points[from], [u,v] = points[to];
    const f = from===6 ? .58 : to===7 ? .42 : .5;
    const d = `M${x} ${y}L${u} ${v}`;
    const angle = Math.atan((v-y)/(u-x))*180/Math.PI;
    const lit = solved && path[path.indexOf(from)+1]===to;
    return `<g data-rail="${from}-${to}" opacity="${!solved||lit?1:.4}">`+
      line(d,lit?teal:'#5393b9',lit?12:8)+line(d,'#173954',3)+
      group(x+(u-x)*f,y+(v-y)*f,
        `<g transform="rotate(${angle}) scale(${time>9?1.25:1} 1)">`+line('M-25 0L-11 -14H12Q17 -14 17 -9V9Q17 14 12 14H-11Z',navy,2,lit?teal:chalk)+'</g>'+
        text(0,time>9?9:10,time,time>9?25:29,navy))+'</g>';
  }
  const tracks = first.map((id,i)=>track(6,id,entry[i])).join('') +
    last.map((id,i)=>track(id,7,exit[i])).join('') +
    (fork?routes.map(r=>track(...r.via,solved?r.cost:r.middle)).join(''):'');
  const sun = circle(0,0,18,amber,'#fc9743',4)+
    repeat(8,i=>`<g transform="rotate(${45*i})">${line('M0 -24V-30',amber,4)}</g>`)+circle(-5,-5,6,chalk);
  const moon = line('M8 -24A25 25 0 1 0 23 10A26 26 0 0 1 8 -24Z',navy,2,chalk)+
    circle(-15,3,4,'#e4d6bf')+circle(-6,13,3,'#e4d6bf')+sparkle(18,-11,7,teal);
  return board(tracks+points.map(([x,y],id)=>group(x,y,id===6?sun:id===7?moon:
    circle(0,0,28,'#101d32',colors[id],3)+token(0,0,id,22))).join(''),'#15334b');
}
function stations(via) {
  const two = via.length===2;
  return {
    art:svg(140,80,(two?line('M78 40H61M68 33L61 40L68 47',navy,4):'')+
      via.map((id,i)=>group(two?111-82*i:70,40,circle(0,0,27,navy)+token(0,0,id,24))).join('')),
    label:via.map(id=>names[id]).join(' ואז ')
  };
}
function rails(level,seed) {
  const plan = schedule(level,seed);
  const {first,last,entry,exit,fork,routes,special,best,decoys,exact} = plan;
  const station = names[special];
  const [ask,hint] = ({
    7:['חייבות לעבור בתחנת ה'+station+'. איזו דרך הכי מהירה?',
      'חפשי את הסמל של התחנה הנדרשת. השווי רק דרכים שעוברות בה.'],
    8:['תחנת ה'+station+' סגורה. איזו דרך פתוחה הכי מהירה?',
      'דלגי על כל דרך שכוללת את התחנה הסגורה. כמה דקות נמשכת כל אחת מהשאר?'],
    10:['בתחנת ה'+station+' מחכים עוד 5 דקות. איזו דרך הכי מהירה?',
      'אם עברת בתחנת ה'+station+', הוסיפי חמש דקות לסכום. האם הדרך עדיין מהירה?'],
    11:['כל קטע אמצעי קוצר לדקה אחת. איזו דרך הכי מהירה?',
      'בחרי שתי תחנות מחוברות. חברי את זמן הכניסה לראשונה וזמן היציאה מהשנייה והוסיפי דקה.'],
    12:['כל קטע אמצעי נמשך פי שניים. איזו דרך הכי מהירה?',
      'בדרך שבחרת ספרי את הזמן שבין שתי התחנות פעמיים. זמני ההתחלה והסוף נשארו כרגיל.']
  })[level] || (exact?
    ['איזו נסיעה מהשמש לירח נמשכת בדיוק '+best.duration+' דקות?',
      'התחילי בזמן היציאה מהשמש. כמה דקות נותרו לך עד הירח?']:
    ['באיזו דרך תגיעי מהשמש לירח הכי מהר?',
      level===1?'כל הקטעים האחרונים נמשכים אותו זמן. השווי את הקטעים שיוצאים מהשמש.':
        'חברי את כל הזמנים בדרך אחת. האם הדרך שמתחילה הכי מהר גם נגמרת הכי מהר?']);
  function duration(route) {
    const parts = [entry[route.i]];
    if (fork) parts.push(route.cost);
    parts.push(exit[route.j]);
    if (level===10 && route.passes) parts.push('5 בהמתנה');
    return parts.join(' ועוד ')+'. בסך הכול '+route.duration+' דקות.';
  }
  function option(route) {
    const piece = stations(route.via);
    if (route!==best) {
      if (!route.valid) piece.retry = level===7 ?
        'הרכבת הזאת מדלגת על תחנת ה'+station+'. חפשי דרך שעוברת בה.':
        'הדרך הזאת עוברת בתחנת ה'+station+', והיא סגורה. חפשי דרך שעוקפת אותה.';
      else piece.retry = 'בדרך שבחרת '+duration(route)+' '+(exact?
        'חפשי דרך שנמשכת בדיוק '+best.duration+' דקות.':'אפשר להגיע מהר יותר.');
    }
    return piece;
  }
  const leg = (from,to,t)=>'מ'+stationNames[from]+' ל'+stationNames[to]+' '+t;
  return {
    ask,art:railArt(plan),solutionArt:railArt(plan,true),
    solutionAlt:'הדרך המסומנת מהשמש לירח עוברת דרך '+best.via.map(i=>names[i]).join(' ואז ')+'. משך הנסיעה '+best.duration+' דקות.',
    options:[best,...decoys].map(option),answer:0,hint,
    parts:across(1,499),strips:fork,frame:fork?[0,11,140,58]:[40,10,60,60],
    why:'דרך '+best.via.map(i=>names[i]).join(' ואז ')+', '+duration(best)+(level===10&&!best.passes?' חסכנו את ההמתנה.':''),
    alt:'זמני הקטעים בדקות. '+[
      ...first.map((id,i)=>leg(6,id,entry[i])),
      ...(fork?routes.map(r=>leg(...r.via,r.middle)):[]),
      ...last.map((id,i)=>leg(id,7,exit[i]))
    ].join('. ')
  };
}
