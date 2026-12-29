// Keep this order and the six scenes per skill stable. Saved exercises use
// the index of the scene and the index of its number set (0–11).
export const foundations = [
  {id:'n-fill', title:'השלמה לעשר', make:fill,
    intro:'כמה מקומות עוד פנויים? נספור כמה כבר תפוסים ונגלה כמה חסרים כדי למלא שורה של עשרה.'},
  {id:'n-place', title:'עשרות ויחידות', make:place,
    intro:'עשר יחידות נכנסות לחבילה אחת. נספור את החבילות בעשרות ונוסיף את היחידות שנשארו בחוץ.'},
  {id:'n-compare', title:'מי גדול יותר?', make:compare,
    intro:'נשווה שני מספרים. למי יש יותר עשרות? אם יש תיקו, ספרת היחידות תכריע.'},
  {id:'n-bridge', title:'חיבור בקפיצות', make:bridge,
    intro:'נחבר בשתי קפיצות על ישר המספרים. נעצור במספר עגול ונמשיך רק במה שנשאר להוסיף.'},
  {id:'n-back', title:'חיסור בקפיצות', make:back,
    intro:'נלך אחורה על ישר המספרים. נעצור במספר שמסתיים באפס ונבדוק כמה צעדים עוד נשארו.'},
  {id:'n-groups', title:'קבוצות שוות', make:groups,
    intro:'בכל קבוצה יש אותה כמות. במקום לספור פריט אחרי פריט, נכפול את מספר הקבוצות בכמות שבקבוצה אחת.'},
  {id:'n-split', title:'פירוק בכפל', make:split,
    intro:'אפשר לחלק כל שורה לשני צבעים. נספור כל צבע בכפל קטן משלו ונחבר את שתי התוצאות.'},
  {id:'n-share', title:'חלוקה שווה', make:share,
    intro:'בכל סיבוב ניתן פריט אחד לכל קבוצה. כשנגמור לחלק, נבדוק כמה פריטים יש בקבוצה אחת.'},
  {id:'n-leftover', title:'מה נשאר?', make:leftover,
    intro:'נמלא כמה שיותר אריזות. מה שנשאר בחוץ נקרא שארית. אם נשאר מספיק לעוד אריזה, נמלא גם אותה.'},
];

// A 320 × 116 board. The same drawing functions power the challenge, hint,
// feedback and small worked examples. All quantities come from the story.
const mint='#7bead5', gold='#ffda84', sky='#93ccff', coral='#ff9bb2';
const ink='#112840', panel='#264562', dim='#54768c', white='#f0f7ff';
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const box=(x,y,w,h,fill,r=5,stroke='none')=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const dot=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const line=(path,stroke,w=2)=>
  `<path d="${path}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const text=(x,y,value,fill=white,size=16)=>
  `<text x="${x}" y="${y}" text-anchor="middle" direction="${/[א-ת]/.test(value)?'rtl':'ltr'}" font-size="${size}" font-weight="700" fill="${fill}">${value}</text>`;
const badge=(x,y,width,value,color=gold)=>box(x-width/2,y-11,width,22,color,8)+text(x,y+5,value,ink);
const show=marks=>`<g class="pr-ink">${marks}</g>`;
const phase=(step,base,hint,answer)=>base+(step?show(step===1?hint:answer):'');
const centered=(i,n,width)=>160+(i-(n-1)/2)*width;
// Variants set the mathematical task, scenes vary its numbers independently.
// This also avoids a repeated equation in the first guided and solo turns.
const cycle=(n,offset,low,count)=>low+(n-low+offset)%count;

const fillScenes=[
  ['כוכבים',(a,t)=>`באלבום החלל יש מקום ל־${t} כוכבים. הדבקתי ${a}. כמה כוכבים עוד חסרים?`],
  ['נורות',(a,t)=>`בשרשרת יש ${t} נורות. רק ${a} דולקות. כמה נורות עוד צריך להדליק?`],
  ['קלפים',(a,t)=>`למשחק דרקונים דרושים ${t} קלפים. בידי ${a} קלפים. כמה עוד עליי למצוא?`],
  ['תמונות',(a,t)=>`בתערוכה יש ${t} מסגרות. תלינו ${a} תמונות, אחת בכל מסגרת. כמה תמונות עוד נוכל לתלות?`],
  ['נקודות',(a,t)=>`השיא של נטע הוא ${t} נקודות. צברתי ${a} נקודות. כמה חסרות לי כדי להשוות את השיא?`],
  ['ילדות',(a,t)=>`באוטובוס יש ${t} מקומות לילדות. עלו ${a} ילדות. כמה עוד יוכלו לעלות?`],
];
function tenFrame(count,goal,step) {
  const start=50-10*(goal/10-1);
  const tray=seq(goal,i=>{
    const x=43+(i%10)*25+(i%10>=5?9:0), y=start+21*Math.floor(i/10);
    return box(x-10,y-9,20,18,i<count?mint:panel,5,i<count?'none':step?gold:dim)+
      (i<count?dot(x,y,4,ink):step===2?dot(x,y,6,gold):'');
  });
  return phase(step,text(160,16,'בכל שורה עשרה מקומות',sky)+tray,
    text(160,106,'ספרי את המקומות במסגרת הצהובה',gold),
    badge(160,99,154,`${count} + ${goal-count} = ${goal}`));
}
function fill(c,v) {
  const [unit,scene]=fillScenes[c];
  const goal=10*(1+Math.floor(v/4));
  const answer=[2+c%2,4+c%2,6+c%2,8][v%4], a=goal-answer;
  return {
    question:scene(a,goal),answer,unit,lab:{goal},
    hint:'בכל שורה יש עשרה מקומות. כמה משבצות בשורה האחרונה עוד ריקות?',
    work:`יש כבר ${a}. אם נוסיף ${answer}, יתמלאו כל ${goal} המקומות בציור.`,
    equation:`${goal} − ${a} = ${answer}`,
    trap:a!==answer ? {value:a,why:'ספרת כמה כבר יש. חפשי את המשבצות שנותרו פנויות.'} :
      {value:goal,why:'זו הכמות כשתסיימי למלא. כמה צריך עוד להוסיף?'},
    art:step=>tenFrame(a,goal,step),
  };
}

// Let the slider go beyond a full ship. Stars that cannot board stay
// visible below, so the equality still accounts for every star.
function star(x,y,fill) {
  return `<path transform="translate(${x} ${y})" d="M0 -7 L2 -2.5 7 -2 3 1.5 4.4 6.5 0 4 -4.4 6.5 -3 1.5 -7 -2 -2 -2.5 Z" fill="${fill}"/>`;
}
function ship(goal,aboard,added) {
  const rows=goal/10, total=aboard+added, overflow=total-goal;
  const height=22*rows+14, top=46-height/2, bottom=top+height;
  const windows=seq(goal,i=>{
    const x=53+i%10*22+(i%10>=5?5:0), y=top+18+Math.floor(i/10)*22;
    return dot(x,y,10,i<total?ink:dim)+(i<total?star(x,y,i<aboard?mint:gold):dot(x,y,6,panel));
  });
  const jets=seq(rows,i=>{
    const y=top+18+22*i;
    return (overflow===0?line(`M28 ${y} h-21`,coral,9)+line(`M28 ${y} h-14`,gold,6):'')+
      box(23,y-7,18,14,dim,3)+box(25,y-5,4,10,overflow===0?gold:sky,1);
  });
  const hull=`<path d="M36 ${top} H252 Q289 ${top} 312 46 Q289 ${bottom} 252 ${bottom} H36 L41 46 Z" fill="#b0d2ee" stroke="${overflow===0?mint:dim}" stroke-width="2"/>`+
    line(`M46 ${bottom-3} H252`,dim,3)+line(`M46 ${top+3} H252`,white,3)+
    line(`M44 ${top} h95`,coral,4)+line(`M44 ${bottom} h95`,coral,4)+
    dot(283,46,13,ink)+dot(283,46,10,'#297d9f')+line('M277 45 q1 -4 6 -5',white,2);
  const status=overflow>0?seq(overflow,i=>star(centered(i,overflow,22),103,gold)):
    text(160,108,overflow===0?'מוכנות להמראה!':'יש מקום לעוד כוכבים',overflow===0?mint:sky);
  return jets+hull+windows+status;
}
export function foundationLab({skill},q) {
  if(skill!=='n-fill')return null;
  const {goal}=q.lab, aboard=goal-q.answer;
  return {
    title:'חללית הכוכבים',task:'הוסיפי כוכבים עד שכל החלונות מלאים ואף כוכב לא נשאר בחוץ.',
    legend:`לחללית ${goal} חלונות. יש בה כבר ${aboard} כוכבים ירוקים.`,
    label:'כמה כוכבים נוסיף?',min:0,max:10,start:0,
    at(n) {
      const total=aboard+n, gap=goal-total;
      const note=gap===0?'בדיוק כוכב אחד בכל חלון! נסי להזיז את הסמן עוד צעד.':
        gap===1?'עוד חלון אחד פנוי.':gap>1?`יש עוד ${gap} חלונות פנויים.`:
        gap===-1?'כוכב אחד נשאר בחוץ. נסי להחזיר אותו.':`נשארו ${-gap} כוכבים בחוץ. כמה נחזיר?`;
      return {ok:gap===0, amount:n===1?'כוכב אחד':n+' כוכבים', note,
        art:ship(goal,aboard,n), equation:`${aboard} + ${n} = ${total}`};
    },
  };
}

const placeScenes=[
  ['עפרונות',(t,u)=>`בחנות יש ${t} חבילות של 10 עפרונות ועוד ${u} עפרונות בודדים. כמה עפרונות יש בחנות?`],
  ['פעמונים',(t,u)=>`תלינו ${t} שרשראות של 10 פעמונים ועוד ${u} פעמונים על הדלת. כמה פעמונים תלינו?`],
  ['גולות',(t,u)=>`ליה מילאה ${t} שקיות ב־10 גולות כל אחת. בכיסה יש עוד ${u} גולות. כמה גולות יש לליה?`],
  ['חרוזים',(t,u)=>`הכנתי ${t} צמידים עם 10 חרוזים בכל צמיד. נותרו לי ${u} חרוזים. כמה חרוזים היו לי בהתחלה?`],
  ['ביצים',(t,u)=>`בלול אספו ${t} תבניות של 10 ביצים ועוד ${u} ביצים בסל. כמה ביצים אספו?`],
  ['שקלים',(t,u)=>`בקופה ${t} מטבעות של 10 שקלים ועוד ${u} מטבעות של שקל אחד. כמה שקלים בקופה?`],
];
function bundles(t,u,step) {
  const bars=seq(t,i=>{
    const x=90+(i-(t-1)/2)*19;
    return box(x-8,24,16,60,panel,3)+seq(10,j=>box(x-7,25+j*6,14,5,mint,1));
  });
  const units=seq(u,i=>{
    const x=208+(i%5)*19,y=30+Math.floor(i/5)*19;
    return box(x-7,y-7,14,14,i<10||!step?gold:coral,3);
  });
  const extra=u>=10 && step?box(197,20,98,40,'none',4,mint):'';
  return phase(step,text(90,16,'חבילות של עשר',mint)+text(246,16,'בודדים',gold)+bars+units+extra,
    text(90,106,`${t} × 10`,mint)+text(246,106,u,gold),
    badge(160,101,166,`${10*t} + ${u} = ${10*t+u}`));
}
function place(c,v) {
  const [unit,scene]=placeScenes[c];
  const t=cycle(2+v,c,2,6),u=[3,4,2,6,8,0,5,9,12,14,11,13][v];
  const answer=10*t+u;
  return {
    question:scene(t,u),answer,unit,
    hint:'כל פס ירוק שווה עשר יחידות. ספרי בעשרות ואז הוסיפי את הריבועים הבודדים.',
    work:u>=10?`נארוז עוד חבילה של עשר. קיבלנו ${t+1} עשרות ועוד ${u===11?"יחידה אחת":(u-10)+" יחידות"}, יחד ${answer}.`:
      `יש ${t} עשרות, כלומר ${10*t} יחידות. עם ${u} היחידות הנוספות נקבל ${answer}.`,
    equation:`${t} × 10 + ${u} = ${answer}`,
    trap:{value:t+u,why:'כך ספרנו כל חבילה פעם אחת. בכל חבילה יש עשר יחידות.'},
    art:step=>bundles(t,u,step),
  };
}

// This comparison deliberately includes pairs ending in misleading
// units, and pairs whose first digit is the same.
const compareScenes=[
  ['נקודות',(a,b)=>`במרוץ הרחפנים צברה טליה ${a} נקודות ומיקה צברה ${b}.`,
    'כמה נקודות צברה המנצחת?', 'כמה נקודות צברה המפסידה?'],
  ['שקלים',(a,b)=>`כרטיס להצגה עולה ${a} שקלים וכרטיס להופעה עולה ${b} שקלים.`,
    'כמה עולה הכרטיס היקר?', 'כמה עולה הכרטיס הזול?'],
  ['עמודים',(a,b)=>`בקומיקס החלל יש ${a} עמודים ובקומיקס הגלים ${b}.`,
    'כמה עמודים בספר הארוך יותר?', 'כמה עמודים בספר הקצר יותר?'],
  ['דקות',(a,b)=>`עד הבית ייקח לי ${a} דקות ברגל או ${b} דקות באוטובוס.`,
    'כמה דקות תימשך הדרך האטית יותר?', 'כמה דקות תימשך הדרך המהירה יותר?'],
  ['צופים',(a,b)=>`להצגה הראשונה הגיעו ${a} צופים ולשנייה הגיעו ${b}.`,
    'כמה צופים היו בהצגה שמשכה יותר קהל?', 'כמה צופים היו בהצגה שבה היה פחות קהל?'],
  ['קומות',(a,b)=>`במגדל החתולים יש ${a} קומות ובמגדל הכלבים ${b}.`,
    'כמה קומות במגדל עם יותר קומות?', 'כמה קומות במגדל עם פחות קומות?'],
];
const tens=n=>Math.floor(n/10);
function digits(a,b,smaller,step) {
  const same=tens(a)===tens(b);
  const winner=(smaller?Math.min:Math.max)(a,b);
  function card(x,n) {
    const selected=n===winner&&step===2;
    const color=selected?mint:panel;
    return box(x-66,6,132,78,color,11)+
      seq(2,i=>{
        const xx=x+(i?31:-31), highlight=step && i===Number(same);
        return text(xx,27,i?'יחידות':'עשרות',selected?ink:white,15)+
          box(xx-21,34,42,39,highlight?gold:ink,7)+
          text(xx,60,i?n%10:tens(n),highlight?ink:white,17);
      });
  }
  return phase(step,card(83,a)+card(237,b),
    text(160,106,same?'תיקו בעשרות. השווי יחידות.':'התחילי בספרת העשרות.',gold),
    text(160,106,smaller?`המספר הקטן הוא ${winner}`:`המספר הגדול הוא ${winner}`,mint));
}
function compare(c,v) {
  const [unit,scene,high,low]=compareScenes[c];
  const [a,b]=[[14,23],[32,18],[24,49],[38,21],[43,47],[56,53],[61,68],[89,81],
    [29,30],[51,45],[63,62],[78,79]][v].map(n=>cycle(n,10*c,10,90));
  const smaller=v>=8, same=tens(a)===tens(b);
  const answer=(smaller?Math.min:Math.max)(a,b);
  const digit=n=>same?n%10:tens(n);
  return {
    question:scene(a,b)+' '+(smaller?low:high),answer,unit,
    hint:'בדקי איזה מספר מבקשים. השווי עשרות תחילה, ורק אם הן שוות השווי יחידות.',
    work:`${same?'יש תיקו בעשרות. בספרת היחידות':'בספרת העשרות'} ${digit(answer)} ${smaller?'קטן':'גדול'} מ־${digit(a+b-answer)}. לכן המספר ה${smaller?'קטן':'גדול'} הוא ${answer}.`,
    equation:`${tens(answer)} × 10 + ${answer%10} = ${answer}`,
    trap:{value:a+b-answer,why:same?'יש לשני המספרים אותו מספר עשרות. בדקי את היחידות ואת כיוון ההשוואה.':
      'ספרת העשרות כבר מכריעה. בדקי אם ביקשו את המספר הגדול או הקטן.'},
    art:step=>digits(a,b,smaller,step),
  };
}

// Each arc spans exactly as many intervals as the jump it represents.
function route(start,amount,direction,step) {
  const end=start+direction*amount;
  const first=direction===1?10-start%10:start%10;
  const mid=start+direction*first;
  const x=n=>40+240*(n-Math.min(start,end))/amount;
  const jump=(a,b,color)=>{
    const from=x(a), to=x(b), sign=direction===1?'+':'−';
    return line(`M${from} 58 Q${(from+to)/2} 1 ${to} 58 M${to-7*direction} 53 L${to} 58 v-8`,color,3)+
      text((from+to)/2,21,sign+Math.abs(b-a),color,16);
  };
  const axis=line('M20 64 H300 M294 59 L300 64 L294 69',dim,3)+
    seq(amount+1,i=>line(`M${x(start+direction*i)} 60 v8`,white))+
    dot(x(start),64,5,sky)+text(x(start),88,start,sky)+dot(x(end),64,5,gold)+
    text(x(end),88,step===2?end:'?',gold);
  const hops=jump(start,mid,mint)+text(x(mid),88,mid,mint)+dot(x(mid),64,5,mint);
  return phase(step,axis,hops+text(160,108,'כמה צעדים נשארו?',white,15),hops+jump(mid,end,gold))+
    (step?'':jump(start,end,sky));
}
const gains=[
  ['נוצות',(a,b)=>`על הכובע יש ${a} נוצות. הוספתי עוד ${b} נוצות. כמה נוצות רואים עכשיו?`],
  ['נקודות',(a,b)=>`החללית אספה ${a} נקודות בדרך לירח ועוד ${b} בחזרה. כמה נקודות אספה?`],
  ['כפתורים',(a,b)=>`בקופסת התפירה היו ${a} כפתורים. הוספתי עוד ${b}. כמה כפתורים יש בקופסה?`],
  ['דקות',(a,b)=>`תרגלנו ריקוד ${a} דקות בבוקר ועוד ${b} דקות בערב. כמה דקות תרגלנו היום?`],
  ['סירות',(a,b)=>`בנמל עגנו ${a} סירות. עוד ${b} סירות הגיעו מהאי. כמה סירות עוגנות כעת?`],
  ['פתקים',(a,b)=>`כתבנו ${a} פתקים ליום ההולדת. אחותי כתבה עוד ${b}. כמה פתקים הכנו יחד?`],
];
const losses=[
  ['בלונים',(a,b)=>`היו לי ${a} בלונים. קיפוד אחד פוצץ ${b} מהם. כמה בלונים נשארו שלמים?`],
  ['מקומות',(a,b)=>`באולם היו ${a} מקומות פנויים. הזמנו ${b} מהם. כמה מקומות פנויים נותרו?`],
  ['שקלים',(a,b)=>`בארנק היו לי ${a} שקלים. קניתי מיץ ב־${b} שקלים. כמה שקלים נשארו לי?`],
  ['גלויות',(a,b)=>`הכנתי ${a} גלויות ושלחתי ${b} מהן. כמה גלויות עוד מחכות לבול?`],
  ['פרחים',(a,b)=>`בדוכן היו ${a} פרחים. שזרנו ${b} מהם בזר. כמה פרחים נותרו בדוכן?`],
  ['זיתים',(a,b)=>`היו בצלחת ${a} זיתים. איתי אכל ${b}. כמה זיתים נשארו בצלחת?`],
];
function crossing(c,v,direction) {
  const add=direction===1;
  const [unit,scene]=(add?gains:losses)[c];
  const mid=v<4?10:cycle(20+10*(v-4),10*c,20,80);
  const first=2+v%4,second=v<4?[3+c%2,1+c%2,5+c%2,4][v]:(v<8?2:5);
  const a=mid-direction*first, b=first+second, answer=mid+direction*second;
  return {
    question:scene(a,b),answer,unit,
    hint:`קפצי מ־${a} ${add?'קדימה':'אחורה'} עד ${mid}. כמה מתוך ${b} הצעדים נשארו לקפיצה השנייה?`,
    work:`מ־${a} ${add?'הוספנו':'החסרנו'} ${first} כדי להגיע ל־${mid}. נותר ${add?'להוסיף':'להחסיר'} עוד ${second}, והגענו ל־${answer}.`,
    equation:`${a} ${add?'+':'−'} ${first} ${add?'+':'−'} ${second} = ${answer}`,
    trap:{value:mid,why:`הגעת לעצירה הראשונה. כבר עשית ${first} צעדים מתוך ${b}. כמה צעדים עוד נשארו?`},
    art:step=>route(a,b,direction,step),
  };
}
function bridge(c,v) {return crossing(c,v,1);}
function back(c,v) {return crossing(c,v,-1);}

// Rows are equal groups. For the second skill we can cut the very same
// array into two rectangles without changing the number of items in it.
const groupScenes=[
  ['רגליים',(a,b)=>`בחללית יש ${a} חייזרים. לכל חייזר ${b} רגליים. כמה רגליים יש לכולם יחד?`],
  ['תמונות',(a,b)=>`צילמתי ${a} רצועות בתא הצילום. בכל רצועה ${b} תמונות. כמה תמונות צילמתי?`],
  ['דגלים',(a,b)=>`על כל אחת מ־${a} הסירות יש ${b} דגלים. כמה דגלים משייטים במשט?`],
  ['תווים',(a,b)=>`בתווים לשיר יש ${a} שורות, בכל שורה ${b} תווים. כמה תווים יש בשיר?`],
  ['שקלים',(a,b)=>`קניתי ${a} כרטיסים לסחרחרה. כל כרטיס עלה ${b} שקלים. כמה שילמתי בסך הכול?`],
  ['כיסים',(a,b)=>`בכל אחת מ־${a} החליפות של הקוסמות יש ${b} כיסי סוד. כמה כיסים יש יחד?`],
];
const splitScenes=[
  ['מושבים',(a,b)=>`באולם הקולנוע ${a} שורות. בכל שורה ${b} מושבים. כמה מושבים יש באולם?`],
  ['פרחים',(a,b)=>`שתלנו ${a} ערוגות. בכל ערוגה ${b} פרחים. כמה פרחים שתלנו?`],
  ['עוגיות',(a,b)=>`במטבח של המפלצת יש ${a} מגשים עם ${b} עוגיות בכל מגש. כמה עוגיות היא אפתה?`],
  ['קוביות',(a,b)=>`לריצוף הטירה צריך ${a} לוחות. בכל לוח ${b} קוביות. כמה קוביות צריך?`],
  ['רובוטים',(a,b)=>`בכל אחת מ־${a} החלליות יש ${b} רובוטים. כמה רובוטים יש בצי?`],
  ['מדבקות',(a,b)=>`יש לי ${a} דפים מלאים במדבקות. בכל דף ${b} מדבקות. כמה מדבקות יש לי?`],
];
function array(rows,cols,cut,step) {
  const dx=Math.min(27,258/cols),dy=Math.min(26,79/rows);
  const start=160-cols*dx/2,top=43-rows*dy/2;
  const gap=cut && step ? 6:0;
  const body=seq(rows,i=>{
    const y=top+i*dy;
    const tray=(from,size,offset,color)=>box(start+from*dx+offset,y+1,size*dx,dy-2,panel,4,color);
    return (gap?tray(0,cut,-gap,mint)+tray(cut,cols-cut,gap,gold):
      tray(0,cols,0,i===0&&step?mint:dim))+
      seq(cols,j=>{
        const right=j>=cut;
        return dot(start+(j+.5)*dx+(right?gap:-gap),y+dy/2,Math.min(dx*.32,dy*.3),
          !step?sky:cut?(right?gold:mint):i===0||step===2?mint:sky);
      });
  });
  const leftLabel=start+cut*dx/2-gap, rightLabel=Math.min(start+(cols+cut)*dx/2+gap,277);
  const hint=cut?text(leftLabel,105,`${rows} × ${cut}`,mint)+
    text((leftLabel+rightLabel)/2,105,'+')+text(rightLabel,105,`${rows} × ${cols-cut}`,gold):
    text(160,105,`${rows} × ${cols}`,mint);
  return phase(step,body,hint,badge(160,99,164,
    cut?`${rows*cut} + ${rows*(cols-cut)} = ${rows*cols}`:`${rows} × ${cols} = ${rows*cols}`))+
    (step?'':text(160,105,'כל שורה היא קבוצה',sky));
}
function groups(c,v) {
  const [unit,scene]=groupScenes[c];
  const rows=2+2*Math.floor(v/4)+c%2,cols=3+v%4+Math.floor(c/2);
  const answer=rows*cols;
  return {
    question:scene(rows,cols),answer,unit,
    hint:`ספרי כמה נקודות יש בשורה הראשונה. דמייני את אותה כמות חוזרת ${rows} פעמים.`,
    work:`בכל שורה ${cols} נקודות. יש ${rows} שורות שוות, ולכן נכפול ${rows} ב־${cols} ונקבל ${answer}.`,
    equation:`${rows} × ${cols} = ${answer}`,
    trap:{value:rows+cols,why:'זהו הסכום של מספר השורות ושל אורך שורה אחת. צריך לספור את כל השורות במלואן.'},
    art:step=>array(rows,cols,0,step),
  };
}
function split(c,v) {
  const [unit,scene]=splitScenes[c];
  const rows=v<4?cycle(3,c,2,3):v<8?cycle(5,c,5,3):cycle(3,c,2,6);
  const cols=[7,8,6,9][v%4]+(v>=8?5:0);
  const cut=cols>10?10:5, left=rows*cut,right=rows*(cols-cut),answer=left+right;
  return {
    question:scene(rows,cols),answer,unit,
    hint:`פצלי כל שורה של ${cols} לקבוצה של ${cut} ולקבוצה של ${cols-cut}. כמה נקודות יש מכל צבע?`,
    work:`בכל שורה ${cut} נקודות ירוקות ועוד ${cols-cut===1?'אחת צהובה':(cols-cut)+' צהובות'}. בכל השורות יחד יש ${left} ירוקות ועוד ${right} צהובות, כלומר ${answer}.`,
    equation:`${rows} × ${cut} + ${rows} × ${cols-cut} = ${answer}`,
    trap:{value:left,why:'זו הכמות בחלק הירוק. כמה נקודות בציור היינו מאבדות אילו הורדנו את החלק הצהוב?'},
    art:step=>array(rows,cols,cut,step),
  };
}

const shareScenes=[
  ['אגסים',(a,b)=>`${a} אגסים מתחלקים שווה בשווה בין ${b} פילים. כמה אגסים יקבל כל פיל?`],
  ['חרוזים',(a,b)=>`חילקתי ${a} חרוזים שווה בשווה בין ${b} צמידים. כמה חרוזים בכל צמיד?`],
  ['תמונות',(a,b)=>`סידרתי ${a} תמונות על ${b} דפים. בכל דף אותו מספר תמונות. כמה תמונות בדף אחד?`],
  ['פרסים',(a,b)=>`בשעשועון חילקו ${a} פרסים שווה בשווה בין ${b} קבוצות. כמה פרסים קיבלה כל קבוצה?`],
  ['דקות',(a,b)=>`חילקנו חוג של ${a} דקות ל־${b} משחקים באורך שווה. כמה דקות קיבל כל משחק?`],
  ['שקלים',(a,b)=>`חשבונית של ${a} שקלים התחלקה שווה בשווה בין ${b} חברות. כמה שילמה כל אחת?`],
];
// The pile at left shrinks exactly as the trays at right fill up. Sharing
// distributes one token per tray in each round. Packing completes one tray
// at a time, stopping as soon as another full tray would be impossible.
function partition(total,groups,size,packing,step) {
  const packed=step===2?groups:step===1?1:0;
  const amount=step===2?size:step===1?1:0;
  const count=packing?packed*size:amount*groups;
  const remains=total-count;
  const pool=box(8,6,112,80,panel,8,dim)+
    seq(remains,i=>dot(16+i%9*12,16+Math.floor(i/9)*12,4.4,packing&&step===2?gold:sky));
  const dy=Math.min(28,80/groups), top=46-groups*dy/2;
  const racks=seq(groups,i=>{
    const n=packing?(i<packed?size:0):amount;
    const y=top+i*dy;
    return box(158,y+1,154,dy-2,panel,5,step===2&&!packing&&i===0?gold:dim)+
      seq(packing?size:n,j=>dot(235+(j-((packing?size:n)-1)/2)*16,y+dy/2,
        Math.min(6,dy*.3),j<n?mint:dim));
  });
  return phase(step,pool+line('M126 46 h25 l-6 -5 m6 5 l-6 5',white,2)+racks,
    text(160,106,packing?'מילאנו קבוצה אחת':'אחד לכל קבוצה',mint),
    text(160,106,packing?`נותרו בחוץ ${remains}`:`בכל קבוצה ${size}`,gold))+
    (step?'':text(160,106,packing?`בכל קבוצה ${size}`:'נחלק שווה בשווה',sky));
}
function share(c,v) {
  const [unit,scene]=shareScenes[c];
  const groups=v<4?2+c%2:v<8?4+c%2:6;
  const each=[4,2,5,3][v%4]+Math.floor(c/2)+(v>=8?1:0);
  const total=groups*each;
  return {
    question:scene(total,groups),answer:each,unit,
    hint:`תני לכל קבוצה נקודה אחת בכל סיבוב. כמה סיבובים יידרשו כדי לחלק את כל ${total} הנקודות?`,
    work:`חילקנו ${total} נקודות בין ${groups} קבוצות. בכל קבוצה ${each}. נבדוק בכפל. ${groups} כפול ${each} שווה ${total}.`,
    equation:`${total} ÷ ${groups} = ${each}`,
    trap:each===groups?{value:total,why:'זו הכמות בכל הקבוצות יחד. חלקי את הנקודות ובדקי קבוצה אחת בלבד.'}:
      {value:groups,why:'זה מספר הקבוצות. כמה נקודות יש בכל קבוצה בסוף החלוקה?'},
    art:step=>partition(total,groups,each,false,step),
  };
}
const leftoverScenes=[
  ['תותים',(a,b)=>`קטפתי ${a} תותים. לכל שיפוד צריך ${b}. אם נכין כמה שיותר שיפודים, כמה תותים יישארו?`],
  ['בלונים',(a,b)=>`מ־${a} בלונים קושרים כמה שיותר זרים של ${b} בלונים. כמה בלונים יישארו בודדים?`],
  ['גולות',(a,b)=>`ארזתי ${a} גולות בשקיות של ${b} גולות עד שלא יכולתי למלא עוד שקית. כמה גולות נשארו בחוץ?`],
  ['בולים',(a,b)=>`באלבום מקום ל־${b} בולים בכל שורה. מ־${a} בולים מילאתי כמה שיותר שורות. כמה בולים נותרו?`],
  ['מטבעות',(a,b)=>`יש לי ${a} מטבעות. משחק עולה ${b} מטבעות. שיחקתי כמה שיכולתי. כמה מטבעות נשארו לי?`],
  ['קרונות',(a,b)=>`ליאן בונה מ־${a} קרונות כמה שיותר רכבות של ${b} קרונות. כמה קרונות יישארו מחוץ לרכבות?`],
];
function leftover(c,v) {
  const [unit,scene]=leftoverScenes[c];
  const size=[3,4,5,6,4,5,6,7,7,8,5,8][v];
  const groups=cycle(3+v,c,2,5);
  const answer=v===8||v===11?0:2+(v+c)%(size-2);
  const total=groups*size+answer;
  return {
    question:scene(total,size),answer,unit,
    hint:`צרי קבוצות של ${size} עד שלא יישאר מספיק לעוד קבוצה. ספרי מה נשאר בחוץ. לפעמים הכול נכנס!`,
    work:`ב־${groups} קבוצות של ${size} נכנסות ${groups*size} נקודות. ${answer?'אין מספיק לעוד קבוצה.':'הכול נכנס בדיוק!'} השארית היא ${answer}.`,
    equation:`${total} − ${groups} × ${size} = ${answer}`,
    trap:answer===groups?{value:groups*size,why:'זו הכמות בתוך הקבוצות. הפחיתי אותה מהכמות שבה התחלת.'}:
      {value:groups,why:'זה מספר הקבוצות המלאות. השארית סופרת רק את מה שנותר מחוץ לקבוצות.'},
    art:step=>partition(total,groups,size,true,step),
  };
}


// Two small, complete examples of each strategy. The player chooses the
// one whose answer differs from the child's current question.
function example(answer,draw,...frames) {
  return {answer,steps:frames.map(([body,equation,action],step)=>({
    body,equation,action,art:draw(step),
  }))};
}
function hopExample(n,direction) {
  const add=direction===1;
  const start=10-direction*2,end=10+direction*n;
  const op=add?'+':'−';
  return example(end,step=>route(start,n+2,direction,step),
    [`הצפרדע עומדת על ${start}. היא קופצת ${n+2} צעדים ${add?'קדימה':'אחורה'}. לאן תגיע?`,
      `${start} ${op} ${n+2} = ?`,'נקפוץ עד עשר'],
    [`קפצנו שני צעדים והגענו לעשר. נותרו ${n} צעדים. לאיזה כיוון ממשיכים?`,
      `${start} ${op} 2 = 10`,'נשלים את הקפיצה'],
    [`הצפרדע נחתה על ${end}. בשתי הקפיצות יחד היא עברה בדיוק ${n+2} צעדים.`,
      `10 ${op} ${n} = ${end}`]);
}
export const foundationDemos={
  'n-fill':n=>example(n,step=>tenFrame(10-n,10,step),
    [`בתבנית יש עשרה שקעים. מילאתי ${10-n} מהם בשוקולד. כמה שקעים עוד ריקים?`,
      `${10-n} + ? = 10`,'נסמן את השקעים'],
    ['ראי את המקומות שמוקפים בצהוב. ספרי אותם אחד אחד.',
      `10 − ${10-n} = ?`,'נמלא את התבנית'],
    [`נוספו ${n} שוקולדים, ועכשיו כל עשרת השקעים מלאים.`,
      `${10-n} + ${n} = 10`]),
  'n-place':n=>example(20+n,step=>bundles(2,n,step),
    [`מיקה בנתה שני מגדלים של עשר קוביות. בצד נותרו ${n} קוביות. כמה קוביות יש למיקה?`,
      `10 + 10 + ${n} = ?`,'נספור בעשרות'],
    ['שני המגדלים הם שתי עשרות. נספור בעשרות ונגיע לעשרים.',
      '2 × 10 = 20','נוסיף את הבודדות'],
    [`גם לקוביות שבצד יש מקום במספר. ספרת העשרות היא שתיים וספרת היחידות היא ${n}.`,
      `20 + ${n} = ${20+n}`]),
  'n-compare':n=>example(20+n,step=>digits(20+n,19,false,step),
    [`לשירה ${20+n} נקודות וליעל 19. למי יש יותר?`,
      `${20+n}     19`,'נבדוק עשרות'],
    ['לשירה שתי עשרות. ליעל יש רק עשרת אחת. האם תשע היחידות של יעל יספיקו לעוד עשרת?',
      '2 × 10 = 20','נשווה'],
    [`גם עם כל היחידות של יעל יש לה פחות מעשרים. שירה מובילה עם ${20+n} נקודות.`,
      `20 + ${n} = ${20+n}`]),
  'n-bridge':n=>hopExample(n,1),
  'n-back':n=>hopExample(n,-1),
  'n-groups':n=>example(4*n,step=>array(n,4,0,step),
    [`במגרש ${n} מכוניות. לכל מכונית ארבעה גלגלים. כמה גלגלים יש יחד?`,
      seq(n,()=>'+ 4 ').slice(2)+'= ?','נסמן מכונית אחת'],
    [`כל שורה מסמנת מכונית. נוסיף ארבעה גלגלים בכל פעם, ${n} פעמים. אפשר לכתוב זאת גם בכפל.`,
      `${n} × 4 = ?`,'נספור גלגלים'],
    [`יש לנו ${n} קבוצות של ארבעה גלגלים. ספרי את הנקודות כדי לבדוק.`,
      `${n} × 4 = ${4*n}`]),
  'n-split':n=>example(7*n,step=>array(n,7,5,step),
    [`בכל שורה שבעה תותים. כמה יש ב־${n} שורות?`,
      `${n} × 7 = ?`,'נפצל את השורות'],
    ['בכל שורה חמש נקודות ירוקות ושתיים צהובות. כמה יש מכל צבע בכל השורות יחד?',
      `${n} × 5 + ${n} × 2 = ?`,'נצרף צבעים'],
    [`בתמונה ${5*n} נקודות ירוקות ועוד ${2*n} צהובות. כשמחברים סופרים את כל התותים פעם אחת בדיוק.`,
      `${5*n} + ${2*n} = ${7*n}`]),
  'n-share':n=>example(n,step=>partition(n*3,3,n,false,step),
    [`שלושה סנאים מצאו ${3*n} אגוזים. אם יחלקו שווה בשווה, כמה יקבל כל אחד?`,
      `${3*n} ÷ 3 = ?`,'נחלק סיבוב ראשון'],
    ['לכל סנאי אגוז אחד. נמשיך לחלק אגוז לכל סנאי בכל סיבוב עד שנסיים את הערמה.',
      `${3*n} − 3 = ${3*n-3}`,'נחלק את השאר'],
    [`הערמה ריקה. בכל אחת משלוש הצלחות יש אותו מספר אגוזים. מספיק לספור צלחת אחת.`,
      `${3*n} ÷ 3 = ${n}`]),
  'n-leftover':n=>example(n,step=>partition(8+n,2,4,true,step),
    [`יש לי ${8+n} נרות. בכל קופסה נכנסים ארבעה. כמה נרות יישארו אחרי שנמלא כמה שיותר קופסאות?`,
      `${8+n} ÷ 4`,'נמלא קופסה'],
    [`ארזנו ארבעה נרות. יש עוד ${4+n}. האם אפשר למלא קופסה נוספת?`,
      `${8+n} − 4 = ${4+n}`,'נבדוק עוד קופסה'],
    [`שתי קופסאות התמלאו. בחוץ נותרו פחות מארבעה נרות. אלה הנרות שבשארית.`,
      `${8+n} − 8 = ${n}`]),
};
