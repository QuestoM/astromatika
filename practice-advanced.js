// Algebra II. Each of the six contexts can be replayed across three bands:
// a familiar action, a change to the action, then a transfer problem.
// The worked example is always context zero, variant zero.
export const advanced = [
  {
    id:'a-signed', title:'כפל עם סימנים',
    intro:'בסרט המעלית יורדת. מה קורה כשמריצים אותו אחורה? נגלה מתי כפל הופך את כיוון השינוי.',
    make:signed,
  },
  {
    id:'a-powers', title:'חזקות',
    intro:'כמה תחפושות אפשר להרכיב? כשיש אותו מספר אפשרויות בכל בחירה, כותבים את הכפל החוזר כחזקה.',
    make:powers,
  },
  {
    id:'a-roots', title:'שורש ריבועי',
    intro:'כמה נורות בכל שורה בלוח ריבועי? נחפש מספר שכאשר כופלים אותו בעצמו מקבלים את מספר הנורות.',
    make:roots,
  },
  {
    id:'a-collect', title:'איסוף איברים',
    intro:'בכל צרור יש איקס פריטים. נספור צרורות לחוד ופריטים בודדים לחוד. מה המספר שלפני איקס?',
    make:collect,
  },
  {
    id:'a-distribute', title:'חוק הפילוג',
    intro:'איך כופלים בראש מספר קרוב לעשר? נפצל כל קבוצה לחלקים ונכפול את כל אחד מהם.',
    make:distribute,
  },
  {
    id:'a-brackets', title:'נעלם בסוגריים',
    intro:'בכל שקית היה אותו מספר של הפתעות. הוספנו לכולן עוד. איך נגלה כמה היו בשקית אחת בהתחלה?',
    make:brackets,
  },
  {
    id:'a-sides', title:'איקס משני הצדדים',
    intro:'שתי הזמנות עולות אותו סכום. מה אפשר למחוק משתי הקבלות כדי לגלות את המחיר של פריט אחד?',
    make:sides,
  },
  {
    id:'a-limits', title:'עד כמה אפשר?',
    intro:'כמה סיבובים נספיק לפני הסגירה? נבדוק מה המקסימום האפשרי ואם מותר להגיע בדיוק לגבול.',
    make:limits,
  },
  {
    id:'a-pairs', title:'שני נעלמים',
    intro:'ידוע כמה יש לשתיהן יחד ובכמה אחת מובילה. נחפש את החלקים השווים ונגלה כמה יש לכל אחת.',
    make:pairs,
  },
];

const isolate = s => '\u2066'+s+'\u2069';
const num = n => String(n).replace('-', '−');
const factor = n => n<0 ? `(${num(n)})` : String(n);
const term = n => n===1 ? 'x' : n+'x';
const shift = n => (n<0?' − ':' + ')+Math.abs(n);
const product = (a,b) => factor(a)+' × '+factor(b);
const variable = isolate('x');

// A signed change per frame and a signed number of frames. Rewinding changes
// the direction of motion; a negative rate alone does not mean rewind.
const movie = [
  ['המעלית','יורדת','עולה','קומות','בגובה'],
  ['הטמפרטורה','יורדת','עולה','מעלות','בטמפרטורה'],
  ['הצוללת','יורדת','עולה','מטרים','בגובה'],
  ['ציפור הנייר','יורדת','עולה','משבצות','בגובה'],
  ['היתרה בחשבון','קטנה','גדלה','שקלים','ביתרה'],
  ['רמת האנרגיה','יורדת','עולה','נקודות','באנרגיה'],
];
function signed(c,v) {
  const [subject,down,up,unit,measure]=movie[c];
  const size=3+v%4+c%3;
  const count=3+Math.floor(v/4)+Math.floor(c/3);
  const rate=(v>=4 && v<8) ? size : -size;
  const time=v<4?count:-count;
  const answer=rate*time;
  return {
    question:`בסרט ${subject} ${rate<0?down:up} ${size} ${unit} בכל שנייה. נריץ את הסרט ${count} שניות ${time<0?'אחורה':'קדימה'}. מה השינוי ${measure}, כולל הסימן?`,
    answer,unit,
    hint:time<0?'בצפייה לאחור כיוון השינוי מתהפך. מה יהיה הסימן שלו?':'ירידה היא שינוי שלילי. כמה שניות נמשכת הירידה?',
    work:`${time<0?(rate<0?'בהרצה לאחור ירידה הופכת לעלייה. מינוס כפול מינוס הוא פלוס':'בהרצה לאחור עלייה הופכת לירידה'):'הסרט מתקדם וכל ירידה מסומנת במינוס'}. ${count} שינויים של ${size} ${unit} נותנים ${isolate(num(answer))} ${unit}.`,
    equation:`${product(rate,time)} = ${num(answer)}`,
    trap:{value:-answer,why:time<0?'זה השינוי בצפייה קדימה. חזרה בזמן הופכת את הסימן.':'גודל השינוי מתאים. בירידה הסימן צריך להיות שלילי.'},
    art:step=>film(rate,time,step),
  };
}

function powers(c,v) {
  const base=v<7?3+v:2+v-7;
  const power=v<7?2:3;
  const answer=base**power;
  const [unit,parts,subject,tail]=[
    ['תחפושות','כובע, גלימה ומסכה','למסיבת תחפושות בוחרים','כמה תחפושות שונות אפשר להרכיב?'],
    ['דגלים','רקע, סמל ומסגרת','לדגל בוחרים','כמה דגלים שונים אפשר לעצב?'],
    ['גביעים','טעם, רוטב ותוספת','לגביע גלידה בוחרים','כמה גביעים שונים אפשר להכין?'],
    ['רובוטים','ראש, גוף וזנב','לרובוט בוחרים','כמה רובוטים שונים אפשר לבנות?'],
    ['מנגינות','צליל פתיחה, צליל סיום ומקצב','למנגינה בוחרים','כמה מנגינות שונות אפשר ליצור?'],
    ['גיבורות','שם, כוח וחיה מלווה','לגיבורת קומיקס בוחרים','כמה גיבורות שונות אפשר ליצור?'],
  ][c];
  const choices=power===2 ? parts.split(' ו')[0].replace(', ',' ו') : parts;
  const expr=Array(power).fill(base).join(' × ');
  return {
    question:`${subject} ${choices}. לכל בחירה ${base} אפשרויות. כל שילוב מותר. ${tail}`,
    answer,unit,
    hint:'בחרי אפשרות אחת בהתחלה. כמה דרכים יש להמשיך ממנה? כך גם מכל אפשרות אחרת.',
    work:power===2?`לכל בחירה ראשונה יש ${base} המשכים. כותבים את המספר ${base} בתרגיל הכפל פעמיים.`:
      `לשתי הבחירות הראשונות יש ${base*base} שילובים. לכל שילוב יש עוד ${base} המשכים, לכן כופלים שוב ב־${base}.`,
    equation:`${base}${power===2?'²':'³'} = ${expr} = ${answer}`,
    trap:{value:base*power,why:'חיברת את מספרי האפשרויות. כל בחירה יכולה להצטרף לכל בחירה מהשלב הבא.'},
    art:step=>tree(base,power,step),
  };
}

function roots(c,v) {
  const side=3+v+c%3, area=side*side, extra=v<8?0:v-4+c;
  const [unit,place]=[
    ['נורות','בשלט של התיאטרון'],['אריחים','בפסיפס של נועה'],['סיכות','באוסף הסיכות'],
    ['עוגיות','במאפייה של דנה'],['שתילים','בגינת התבלינים'],['מגנטים','על דלת המקרר'],
  ][c];
  return {
    question:`${place} יש ${area+extra} ${unit}. ${extra?'השאירו '+extra+' בצד. ':''}את ${extra?'השאר':c===0||c===2||c===3?'כולן':'כולם'} סידרו בריבוע מלא, עם אותו מספר שורות וטורים. כמה ${unit} בכל שורה?`,
    answer:side,unit,
    hint:extra?'הורידי את מה שנשאר בחוץ. איזה מספר כפול עצמו נותן את הכמות בריבוע?':'נסי מספר שורות. אם גם בכל שורה יש אותו מספר, כמה יהיו בריבוע?',
    work:`${extra?'אחרי שהורדנו '+extra+' נשארו '+area+'. ':''}יש ${side} שורות ובכל שורה ${side} ${unit}. לכן השורש הריבועי של ${area} הוא ${side}.`,
    equation:`${side} × ${side} = ${area}`,
    trap:{value:area,why:'זו הכמות בריבוע כולו. ספרי רק את הפריטים בשורה אחת.'},
    art:step=>square(side,extra,step),
  };
}

function collect(c,v) {
  const [place,groups,unit,one]=[
    ['במגירה','שקיות','גולות','שקית'],['בקיוסק','חבילות','קלפים','חבילה'],['בארון','קופסאות','גירים','קופסה'],
    ['במועדון','ערימות','ספרים','ערימה'],['במשתלה','מגשיות','עציצים','מגשית'],['באולם','שורות','כיסאות','שורה'],
  ][c];
  const a=3+v%4+(v>=8?4:0), b=v<4?3+c%2:v<8?5:-(3+c%3);
  const loose=4+(v+c)%4;
  const answer=a+b;
  return {
    question:`${place} ${a} ${groups} ועוד ${loose} ${unit} בצד. ${b<0?'הוציאו':'הוסיפו'} ${Math.abs(b)} ${groups}. בכל ${one} יש ${variable} ${unit}. מה המספר שלפני ${variable} בביטוי המקוצר?`,
    answer,unit:'',
    lab:{a,b,loose},
    hint:b<0?'כל קבוצה שיוצאת מורידה איקס אחד. האם גם מספר הפריטים שבצד משתנה?':
      'כל קבוצה שלמה מוסיפה איקס אחד. מה מספר הקבוצות אחרי השינוי?',
    work:`נשארו ${answer} ${groups}. בכל אחת יש איקס ${unit}. לכן המקדם של איקס הוא ${answer}. יש גם ${loose} ${unit} בנפרד.`,
    equation:`${term(a)} + ${loose}${shift(b)}x = ${term(answer)} + ${loose}`,
    trap:{value:answer+loose,why:'גם הפריטים הבודדים נספרו כקבוצות. איקס מייצג רק קבוצה שלמה.'},
    art:step=>bundle(a,b,loose,step),
  };
}

function distribute(c,v) {
  const [place,group,unit]=[
    ['בתיאטרון','שורות','מושבים'],['במעבדה','מגירות','מבחנות'],['במועדון','קבוצות','ילדות'],
    ['בכוורת','קומות','תאים'],['בספרייה','כונניות','ספרים'],['באולפן','הקלטות','שניות'],
  ][c];
  const groups=3+v%4, change=v<4?2+c%3:v<8?-(1+c%3):-(3+c%3);
  const base=v<8?10:20;
  const size=base+change;
  const answer=groups*size;
  return {
    question:`${place} יש ${groups} ${group}. בכל אחת ${size} ${unit}. כמה ${unit} יש בסך הכול?`,
    answer,unit,
    hint:`כתבי ${size} בתור ${isolate(base+shift(change))}. כמה פעמים מופיע כל חלק?`,
    work:`נחשב קודם לפי ${base} בכל קבוצה. קיבלנו ${groups*base}. ${change>0?'נוסיף':'נחסיר'} ${Math.abs(change)===1?'אחת':Math.abs(change)} לכל קבוצה, בסך הכול ${groups*Math.abs(change)}.`,
    equation:`${groups} × (${base}${shift(change)}) = ${answer}`,
    trap:{value:groups*base+change,why:'התיקון נעשה פעם אחת. צריך לתקן כל קבוצה בנפרד.'},
    art:step=>split(groups,base,change,step),
  };
}

function brackets(c,v) {
  const [group,unit]=[
    ['שקיות','הפתעות'],['קופסאות','מדבקות'],['צלחות','תותים'],
    ['מעטפות','כרטיסים'],['ערוגות','פרחים'],['מגירות','חרוזים'],
  ][c];
  const count=3+v%4, answer=5+v+c, change=v<4?2+c%2:v<8?4:-3;
  const total=count*(answer+change);
  return {
    question:`ב־${count} ${group} היה מספר שווה של ${unit}. ${change>0?'הוסיפו לכל אחת':'הוציאו מכל אחת'} ${Math.abs(change)} ${unit}. עכשיו יש ${total} בסך הכול. כמה היו בכל אחת בהתחלה?`,
    answer,unit,
    hint:change<0?`אחרי החלוקה נקבל ${isolate('x'+shift(change))}. איזו פעולה תחזיר את מה שהוציאו?`:
      'נתחיל מהסוף. חלקי את הכמות הנוכחית שווה בשווה ואז בטלי את השינוי בקבוצה אחת.',
    work:`מחלקים ${total} ב־${count} ומקבלים ${answer+change} בכל קבוצה עכשיו. ${change>0?'מחסירים':'מוסיפים בחזרה'} ${Math.abs(change)} ומגלים כמה היו בהתחלה.`,
    equation:`${total} ÷ ${count}${shift(-change)} = ${answer}`,
    trap:{value:answer+change,why:'זו הכמות עכשיו. כדי לחזור להתחלה צריך להפוך את הפעולה שעשו בכל קבוצה.'},
    art:step=>packs(count,change,total,step),
  };
}

function sides(c,v) {
  const [productName,unit,other]=[
    ['מחברת','מחברות','משלוח'],['מנה','מנות','שתייה'],['גלויה','גלויות','מעטפה'],
    ['נורה','נורות','בית מנורה'],['מפה','מפות','מצפן'],['מסגרת','מסגרות','תמונה'],
  ][c];
  const few=2+(v+c)%3, many=few+2+v%4, answer=4+v+c%3;
  const price=v<4?0:3+v%5, otherCost=(many-few)*answer+price;
  return {
    question:`${many} ${unit}${price?' ועוד '+price+' שקלים':''} עולות כמו ${few} ${unit} ועוד ${other} שעולה ${otherCost} שקלים. כל ה${unit} באותו מחיר. כמה עולה ${productName} אחת?`,
    answer,unit:'שקלים',
    hint:price?`אם נמחק ${few} ${unit} משתי הקבלות, נקבל ${isolate(term(many-few)+' + '+price+' = '+otherCost)}. מה כדאי לחסר עכשיו?`:
      'מחקי משתי הקבלות את אותו מספר הפריטים. כמה נשארו רק בקבלה הראשונה?',
    work:`מוחקים ${few} ${unit} משני הצדדים. ${price?'מחסירים גם '+price+' שקלים משניהם. ':''}מחלקים ${otherCost-price} שקלים ב־${many-few}.`,
    equation:`${otherCost-price} ÷ ${many-few} = ${answer}`,
    trap:{value:otherCost-price,why:'זה המחיר של כל הפריטים שנותרו יחד. השאלה מבקשת מחיר של פריט אחד.'},
    art:step=>receipts(many,few,price,otherCost,step),
  };
}

function limits(c,v) {
  const [activity,group,unit]=[
    ['סיבוב בגלגל הענק','סיבובים','שקלים'],['צילום סרטון','סרטונים','דקות'],
    ['קישוט כתר','כתרים','חרוזים'],['מעבר שלב','שלבים','שניות'],
    ['מעבר על גשר','גשרים','נקודות'],['קיפול פרח','פרחים','דפים'],
  ][c];
  const cost=3+(v+c)%4, answer=4+v%6, start=v<4?0:5+c, strict=v>=8;
  const cap=start+cost*answer+(strict?cost:v<4?0:2);
  const total=start+cost*answer;
  const fee=['הכניסה עולה','ההכנות נמשכות','לקופסת המתנה צריך','להפעלת המשחק צריך','הכניסה למסלול עולה','לעטיפה צריך'][c];
  return {
    question:`לכל ${activity} צריך ${cost} ${unit}. ${start?fee+' עוד '+start+' '+unit+'. ':''}${strict?'מותר להשתמש בפחות מ־':'הגבול הוא '}${cap} ${unit} בסך הכול. כמה ${group} לכל היותר?`,
    answer,unit:group,
    hint:strict?'אסור להגיע לגבול עצמו. בדקי מה יקרה אם תוסיפי עוד פעם אחת.':start?'הורידי תחילה את עלות ההתחלה. לכמה פעולות שלמות יספיק השאר?':'כמה פעמים אפשר לחזור על הפעולה בלי לעבור את הגבול?',
    work:`${answer} ${group} ${start?'כולל ההתחלה ':''}דורשים ${total} ${unit}. עוד פעם אחת תביא אותנו ל־${total+cost}. ${strict?'חייבים להישאר מתחת לגבול.':'זה מעבר למותר.'}`,
    equation:`${start?start+' + ':''}${answer} × ${cost} = ${total}`,
    trap:{value:answer+1,why:strict?'אז נגיע בדיוק לגבול. הפעם צריך להישאר מתחתיו.':'זה כבר יותר ממה שיש לנו.'},
    art:step=>capBar(cost,start,cap,strict,step),
  };
}

function pairs(c,v) {
  const [names,unit,place]=[
    [['לילך','תמר'],'מדבקות','באלבום'],[['דנה','יובל'],'כוכבים','במשחק החלל'],[['ניצן','נעמי'],'קלפים','בטורניר'],
    [['עדי','שחר'],'נקודות','בחידון'],[['רוני','גפן'],'חרוזים','בסדנת תכשיטים'],[['נועה','מאיה'],'עוגיות','במכירת עוגיות'],
  ][c];
  const small=4+v+c%3, gap=v<4?4+c%2:v<8?3:5+c, big=small+gap;
  const total=small+big, larger=v>=8;
  const [a,b]=names, answer=larger?big:small;
  const story=[
    `${place} יש ל${a} ול${b} יחד ${total} ${unit}. ל${a} יש ${gap} ${unit} יותר משיש ל${b}.`,
    `${place} ${a} ו${b} אספו יחד ${total} כוכבים. ${b} אספה ${gap} פחות מ${a}.`,
    `${place} נשארו ל${a} ול${b} יחד ${total} קלפים. ל${b} נשארו ${gap} קלפים פחות משנשארו ל${a}.`,
    `${a} ניצחה את ${b} ${place} בהפרש של ${gap} נקודות. יחד צברו ${total} נקודות.`,
    `${place} השחילו ${a} ו${b} יחד ${total} חרוזים. בשרשרת של ${a} יש ${gap} חרוזים יותר מבשרשרת של ${b}.`,
    `${place} נשארו ל${a} ${gap} עוגיות יותר משנשארו ל${b}. לשתיהן יחד נותרו ${total} עוגיות.`,
  ][c];
  return {
    question:`${story} כמה ${unit} יש ל${larger?a:b}?`,
    answer,unit,
    hint:larger?`${isolate('X')} מסמן כמה יש ל${a}, ו־${isolate('Y')} כמה ל${b}. כסי את ההפרש. איזה חלק מופיע פעמיים?`:
      'כסי את התוספת של מי שיש לה יותר. איזו כמות נשאר לחלק לשני חלקים שווים?',
    work:larger?`בלי ההפרש נשארו ${2*small}. זה פעמיים ${isolate('Y')}, ולכן ל${b} יש ${small}. נוסיף ${gap} ונקבל ${isolate('X = '+big)}.`:
      `מסירים את ההפרש ונשארים ${2*small}. לכל אחת חלק שווה של ${small}. זה כל מה שיש ל${b}.`,
    equation:`(${total} − ${gap}) ÷ 2${larger?' + '+gap:''} = ${answer}`,
    trap:{value:larger?small:big,why:`זו הכמות של ${larger?b:a}. בדקי למי יש יותר ולמי יש פחות.`},
    art:step=>twins(small,gap,larger,step),
  };
}


// The art expands a problem in three stages: the givens, a method, the result.
// Number labels are separate from RTL captions so an operator stays on its side.
const mint='#75edd5', gold='#ffd27a', rose='#ff9faa', sky='#8acfff', paper='#ecf6ff';
const ink='#10243a', panel='#274764', slate='#557595';
const times=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const rect=(x,y,w,h,color,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" rx="${r}"/>`;
const dot=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const line=(x,y,u,v,col=paper,width=2)=>`<path d="M${x} ${y}L${u} ${v}" stroke="${col}" stroke-width="${width}" stroke-linecap="round"/>`;
const label=(x,y,s,col=paper,size=16)=>`<text x="${x}" y="${y}" direction="${/[א-ת]/.test(s)?'rtl':'ltr'}" text-anchor="middle" font-weight="700" font-size="${size}" fill="${col}">${s}</text>`;
const chip=(x,y,width,s,col=mint)=>rect(x-width/2,y-13,width,25,col,7)+label(x,y+5,s,ink);
const reveal=(step,s)=>step?`<g class="pr-ink">${s}</g>`:s;
const result=(step,value,x=160,y=98,width=182)=>reveal(step,
  step===2?chip(x,y,width,value):label(x,y+5,value,step?gold:paper,17));

function film(rate,time,step) {
  const count=Math.abs(time), sign=Math.sign(rate*time);
  const head=label(70,19,'בשנייה אחת')+chip(70,42,60,num(rate),gold)+
    label(245,19,'זמן בסרט')+chip(245,42,60,num(time),sky)+label(160,40,'×');
  const axis=line(16,75,304,75,slate,3)+dot(160,75,5,paper)+label(160,63,0);
  if(!step) return head+axis+result(step,'?');
  const stride=sign*135/count;
  const hops=times(step===1?1:count,i=>{
    const x=160+stride*i, u=x+stride;
    return line(x,75,u,75,mint,3)+line(u,75,u-sign*6,69,mint)+line(u,75,u-sign*6,81,mint);
  });
  return head+axis+reveal(step,hops)+result(step,step===1?
    (sign<0?'כל צעד שמאלה':'כל צעד ימינה'):num(rate*time));
}

// Follow the first choice through all possible continuations. Every route
// uses one vertex per column, even when two routes share a segment.
function tree(base,exponent,step) {
  const xs=exponent===2?[90,230]:[54,160,266];
  const y=i=>10+62*(i+.5)/base;
  const lines=times(exponent-1,k=>times(base,i=>times(base,j=>{
    const active=step && (i===0 || k>0);
    return line(xs[k],y(i),xs[k+1],y(j),active?gold:slate,active&&k===0?1.6:.7);
  })));
  const columns=times(exponent,k=>times(base,i=>
    dot(xs[k],y(i),Math.min(8,28/base),!step?sky:(i===0||k>0)?gold:mint)));
  const expr=Array(exponent).fill(base).join(' × ');
  const notation=base+(exponent===2?'²':'³');
  return rect(12,5,296,72,panel,9)+reveal(step,lines+columns)+
    result(step,[notation+' = ?',expr+' = ?',notation+' = '+base**exponent][step]);
}

function square(side,extra,step) {
  const size=90, gap=size/side;
  const tile=times(side,j=>times(side,i=>rect(25+gap*i,11+gap*j,gap-1,gap-1,
    !step?slate:j===0?gold:sky,1)));
  const summary=label(215,23,extra?'בתוך הריבוע':'בריבוע כולו')+
    label(215,45,extra?`${side*side+extra} − ${extra}`:side*side,gold,17);
  const clue=['? × ?','√'+side*side+' = ?',side+' × '+side+' = '+side*side][step];
  return rect(19,5,101,101,panel,9)+reveal(step,tile)+summary+
    result(step,clue,215,68,136)+label(215,104,step===2?side:'?',mint,17);
}

function bundle(a,b,loose,step) {
  const total=a+b, max=Math.max(a,total);
  const packets=times(max,i=>{
    const removed=i>=total;
    if(step===2&&removed)return '';
    const x=160-((step===2?total:max)-1)*12+i*24;
    const col=removed?rose:i>=a?mint:sky;
    return rect(x-10,15,20,29,col)+label(x,35,'x',ink)+
      (removed?line(x-9,42,x+9,17,ink,2):'');
  });
  const dots=times(loose,i=>dot(160-(loose-1)*8+i*16,64,6,gold));
  const formula=[`${term(a)} + ${loose}${b<0?' − ':' + '}${term(Math.abs(b))}`,
    `(${a}${shift(b)}) × x + ${loose}`,
    `${term(total)} + ${loose}`][step];
  return packets+dots+result(step,formula);
}

function split(groups,base,change,step) {
  const size=base+change;
  const cols=step?Math.max(base,size):size;
  const sx=Math.min(16,264/cols), sy=Math.min(19,70/groups);
  const x=160-sx*cols/2, y=41-sy*groups/2;
  const grid=times(groups,i=>times(cols,j=>{
    const left=x+sx*j, top=y+sy*i;
    const col=!step||j<Math.min(base,size)?sky:change>0?gold:rose;
    return rect(left,top,sx-2,sy-2,col,2)+
      (j>=size?line(left+1,top+sy-3,left+sx-3,top+1,ink):'');
  }));
  const partial=`${groups} × ${base}${change>0?' + ':' − '}${groups} × ${Math.abs(change)}`;
  return reveal(step,grid)+result(step,[`${groups} × ${size}`,partial,
    `${groups*base}${shift(groups*change)} = ${groups*size}`][step],160,98,206);
}

function packs(count,change,total,step) {
  const stride=Math.min(62,300/count), each=total/count;
  const bags=times(count,i=>{
    const x=160+stride*(i-(count-1)/2);
    const hot=step&&i===0;
    return rect(x-23,28,46,47,hot?mint:panel,7)+rect(x-17,23,34,7,hot?sky:slate)+
      label(x,48,step===2?each-change:'x',hot?ink:paper)+
      label(x,68,shift(change).trim(),hot?ink:gold);
  });
  return label(160,17,`${count} × (x${shift(change)}) = ${total}`)+reveal(step,bags)+
    result(step,['x = ?',`${total} ÷ ${count} = ?`,`x = ${each}${shift(-change)} = ${each-change}`][step]);
}

function receipts(many,few,price,otherCost,step) {
  const row=(n,y,fee)=>{
    const boxes=times(n,i=>{
      const x=19+i*25, matching=step&&i<few;
      return rect(x-10,y-14,20,28,matching?slate:sky)+label(x,y+5,'x',ink)+
        (matching?line(x-9,y+12,x+9,y-12,gold,2.5):'');
    });
    return boxes+(fee?chip(270,y,64,'+ '+fee,gold):'');
  };
  const balance=`${term(many)}${price?' + '+price:''} = ${term(few)} + ${otherCost}`;
  const remain=many-few, cost=otherCost-price;
  return reveal(step,row(many,22,price)+row(few,60,otherCost))+
    result(step,[balance,`${term(remain)}${price?' + '+price:''} = ${otherCost}`,
      `x = ${cost} ÷ ${remain} = ${cost/remain}`][step]);
}

function capBar(cost,start,cap,strict,step) {
  // An empty end point means the limit itself is excluded. Compare the
  // largest valid count with its successor on the same scale.
  const timesAllowed=Math.floor((cap-start-(strict?1:0))/cost);
  const spent=start+cost*timesAllowed;
  const scale=274/(spent+cost), x=n=>18+scale*n;
  const full=step===2?timesAllowed:step?2:1;
  const bar=rect(18,30,274,26,panel,3)+(start?rect(18,31,scale*start-2,24,sky,2):'')+
    times(full+(step===2?1:0),i=>{
      const left=x(start+cost*i), width=scale*cost-2;
      const color=i<full?mint:rose;
      return rect(left,31,width,24,color,2)+label(left+width/2,49,cost,ink,14);
    });
  const boundary=label(x(cap),18,cap,gold)+line(x(cap),24,x(cap),67,gold,3)+
    dot(x(cap),67,6,gold)+(strict?dot(x(cap),67,3,ink):'');
  const expression=[`${start?start+' + ':''}${cost} × x ${strict?'&lt;':'≤'} ${cap}`,
    start?`${cap} − ${start} = ${cap-start}`:`${cost} + ${cost} = ${2*cost}`,
    `${start?start+' + ':''}${timesAllowed} × ${cost} = ${spent}`][step];
  return (start?label(x(start/2),18,start,sky):'')+reveal(step,bar)+boundary+result(step,expression);
}

function twins(small,gap,larger,step) {
  const scale=189/(small+gap), border=20+small*scale;
  const total=small*2+gap;
  const bars=times(2,i=>{
    const top=12+i*34;
    return (larger?label(10,top+20,i?'Y':'X'):'')+
      rect(20,top,border-21,28,step?mint:sky,4)+
      label(20+small*scale/2,top+20,step===2?small:larger?'Y':'?',ink);
  });
  const extra=rect(border,12,gap*scale,28,step===1?slate:gold)+
    label(border+gap*scale/2,32,'+'+gap,step===1?paper:ink);
  const brace=line(216,12,227,12)+line(227,12,227,74)+line(216,74,227,74);
  const math=larger && step===0
    ?label(83,102,`X + Y = ${total}`)+label(237,102,`X − Y = ${gap}`,gold)
    :result(step,['למי שיש פחות',`${larger?'Y + Y = ':''}${total} − ${gap} = ${small*2}`,
      `${larger?'X = ':''}${small*2} ÷ 2${larger?' + '+gap:''} = ${small+(larger?gap:0)}`][step],160,98,218);
  return reveal(step,bars+extra)+brace+label(257,48,total,gold,17)+math;
}

// In the lab x becomes three stars per box. Both rows keep the loose
// stars, even if the slider removes every box. Only the coefficient moves.
export function advancedLab({skill},q) {
  if (skill!=='a-collect') return null;
  const {a,b,loose}=q.lab, target=3*(a+b)+loose;
  const star=(x,y,color)=>
    `<path transform="translate(${x} ${y})" d="M0 -5L1.6 -1.6L5 -1.4L2.5 1L3 4.6L0 2.8L-3 4.6L-2.5 1L-5 -1.4L-1.6 -1.6Z" fill="${color}"/>`;
  function row(n,y,color,title) {
    const boxes=times(12,i=>{
      const x=14+i*19;
      if(i>=n) return rect(x-8,y,16,33,panel,3);
      return rect(x-8,y,16,33,color,3)+times(3,j=>star(x,y+6+10.5*j,ink));
    });
    return label(270,y-5,title,paper,14)+label(118,y-5,`${n} × 3 + ${loose} = ${3*n+loose}`,color)+
      boxes+rect(237,y,78,33,panel,5)+times(loose,i=>star(249+18*(i%4),y+9+15*Math.floor(i/4),gold));
  }
  const top=row(a+b,22,sky,'המטרה');
  return {
    title:'קופסאות כוכבים',legend:`בכל קופסה 3 כוכבים. בכל שורה יש גם ${loose} כוכבים בודדים.`,
    task:'שני את מספר הקופסאות למטה עד שמספר הכוכבים בשתי השורות יהיה שווה.',
    label:'בשורה שלך',min:0,max:12,start:0,
    at(n) {
      const total=3*n+loose, difference=target-total;
      return {
        ok:difference===0, amount:n===1?'קופסה אחת':n+' קופסאות',
        art:top+line(7,60,313,60,slate,1)+row(n,79,difference===0?mint:paper,'שלך'),
        equation:`${n} × 3 + ${loose} ${difference===0?'=':difference>0?'<':'>'} ${target}`,
        note:difference===0?`אותה כמות! אם נחליף את השלוש באיקס נקבל ${isolate(term(n)+' + '+loose)}.`:
          `${difference>0?'חסרים':'יש לך'} ${Math.abs(difference)} כוכבים${difference<0?' יותר מדי':''}. כל קופסה משנה את הכמות בשלושה כוכבים.`,
      };
    },
  };
}


// These illustrations use the same visual language as the puzzle but
// separate, smaller numbers. A learner can replay them on any question.
function example(answer,picture,frames) {
  return {
    answer,
    steps:frames.map(([body,equation,action],step)=>({body,equation,action,art:picture(step)})),
  };
}

export const advancedDemos = {
  'a-signed':n=>example(-2*n,k=>film(-2,n,k),[
    [`מצלמה מצלמת דרקון שיורד שני מטרים בשנייה. מה השינוי בגובה אחרי ${n} שניות?`,'−2 × '+n+' = ?','נבחר כיוון'],
    ['הסרט רץ קדימה. בירידה זזים שמאלה על ציר המספרים.',Array(n).fill('(−2)').join(' + '),'נחבר את הירידות'],
    [`הדרקון ירד ${2*n} מטרים. השינוי בגובה שלילי, לכן נכתוב סימן מינוס.`,`(−2) × ${n} = −${2*n}`],
  ]),
  'a-powers':n=>example(n*n,k=>tree(n,2,k),[
    [`לחולצה יש ${n} צבעים. למכנסיים יש ${n} צבעים. כמה שילובים יש?`,`${n}² = ?`,'נעקוב אחרי קו'],
    ['כל נקודה בצד שמאל היא חולצה. כל קו מוביל לזוג מכנסיים שאפשר לבחור איתה.',`${n} × ${n} = ?`,'נספור את הקווים'],
    [`מכל חולצה יוצאים ${n} קווים. יחד יש ${n*n} שילובים. המספר הקטן למעלה נקרא מעריך. הוא אומר כמה גורמים יש בכפל.`,`${n}² = ${n} × ${n} = ${n*n}`],
  ]),
  'a-roots':n=>example(n,k=>square(n,0,k),[
    [`הרובוט סידר ${n*n} קוביות בריבוע. כמה קוביות יש בשורה אחת?`,`? × ? = ${n*n}`,'נאיר שורה'],
    ['בריבוע מלא מספר השורות זהה למספר הקוביות בשורה. נחפש שני גורמים שווים.',`√${n*n} = ?`,'נבדוק בכפל'],
    [`בכל שורה יש ${n} קוביות. הכפל נותן בדיוק ${n*n}. לסימן שבציור קוראים שורש ריבועי.`,`√${n*n} = ${n}`],
  ]),
  'a-collect':n=>example(n+1,k=>bundle(n,1,2,k),[
    [`היו ${n} חבילות קלפים ושני קלפים בודדים. קיבלנו עוד חבילה. בכל חבילה יש איקס קלפים.`,`${n}x + 2 + x`,'נפריד את הבודדים'],
    ['כל מלבן מייצג חבילה שלמה. הנקודות הן קלפים בודדים, ולכן נשאיר אותן בצד.',`(${n} + 1) × x + 2`,'נאסוף את החבילות'],
    [`עכשיו יש ${n+1} חבילות. זה המקדם, המספר שכותבים לפני איקס. בסוף מחברים את שני הקלפים הבודדים.`,`${n+1}x + 2`],
  ]),
  'a-distribute':n=>example(2*(10+n),k=>split(2,10,n,k),[
    [`לכל אחת משתי חברות יש ${10+n} חרוזים. כמה יש להן יחד?`,`2 × ${10+n} = ?`,'נפצל את השורות'],
    [`בכל שורה יש עשרה חרוזים כחולים ועוד ${n} זהובים. את שני הצבעים סופרים פעמיים.`,`2 × 10 + 2 × ${n}`,'נחבר את הצבעים'],
    [`עשרים כחולים ועוד ${2*n} זהובים. חילקנו את השורה לחלקים שקל לכפול בראש.`,`20 + ${2*n} = ${2*(10+n)}`],
  ]),
  'a-brackets':n=>example(n,k=>packs(2,1,2*(n+1),k),[
    [`היו שתי קופסאות עם אותו מספר עפרונות. הוספנו לכל אחת עיפרון. עכשיו יש ${2*(n+1)}. כמה היו בכל קופסה?`,`2 × (x + 1) = ${2*(n+1)}`,'נחלק בין הקופסאות'],
    ['איקס הוא המספר שהיה בכל קופסה בהתחלה. הסוגריים מראים מה יש בה עכשיו.',`x + 1 = ${n+1}`,'נחזיר עיפרון אחד'],
    [`מחסירים את העיפרון שהוספנו. בהתחלה היו ${n} עפרונות בכל קופסה.`,`x = ${n+1} − 1 = ${n}`],
  ]),
  'a-sides':n=>example(n,k=>receipts(3,1,0,n*2,k),[
    [`שלושה תפוחים עולים כמו תפוח אחד ועוד ${n*2} שקלים. כמה עולה תפוח אחד?`,`3x = x + ${n*2}`,'נמחק תפוח מכל צד'],
    ['איקס מייצג מחיר של תפוח. מחקנו אותו סכום בשני הצדדים, כך שהמחירים נשארו שווים.',`2x = ${n*2}`,'נחלק בשניים'],
    [`שני תפוחים עולים ${n*2} שקלים. תפוח אחד עולה ${n} שקלים.`,`x = ${n*2} ÷ 2 = ${n}`],
  ]),
  'a-limits':n=>example(n,k=>capBar(2,0,n*2+1,false,k),[
    [`לרוני יש ${n*2+1} שקלים. מדבקה עולה שני שקלים. כמה מדבקות שלמות תוכל לקנות?`,`2 × x ≤ ${n*2+1}`,'נחלק לזוגות'],
    ['הקו מסמן את הגבול. הסימן הקטן עם הקו מתחתיו אומר שאפשר לשלם פחות או בדיוק את כל הסכום.',`2 + 2 = 4`,'ננסה עוד מדבקה'],
    [`נשאר שקל אחרי ${n} מדבקות. זה לא מספיק לעוד מדבקה. המלבן הוורוד חוצה את הגבול.`,`${n} × 2 = ${n*2}`],
  ]),
  'a-pairs':n=>example(n,k=>twins(n,2,false,k),[
    [`נועה וגל קטפו יחד ${2*n+2} תותים. נועה קטפה שני תותים יותר מגל. כמה קטפה גל?`,`x + 2 + x = ${2*n+2}`,'נכסה את ההפרש'],
    ['הפס העליון של נועה. נכסה רק את החלק העודף שלו. עכשיו שני החלקים שנשארו שווים.',`${2*n+2} − 2 = ${2*n}`,'נחלק בין שתיהן'],
    [`הפס של גל נשאר שלם. הוא מראה ${n} תותים. לנועה נוסיף עוד שניים ונקבל ${n+2}.`,`${2*n} ÷ 2 = ${n}`],
  ]),
};
