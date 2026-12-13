// A frame identifies a situation, a variant selects its numbers. Keep both
// stable so a saved attempt still asks the same question when it is reopened.
// The readout, correction and drawings all use the same quantities.
export const numbers = [
  {
    id:'n-part', title:'שבר מכמות',
    intro:'כמה צלחות יזהרו בלילה? המכנה קובע לכמה קבוצות שוות נחלק. המונה אומר כמה מהן ניקח.',
    make:part,
  },
  {
    id:'n-combine', title:'שברים שמתחברים',
    intro:'איך מחברים חצי ורבע? מחלקים את החצי לשני רבעים. ברגע שכל החלקים באותו גודל אפשר לספור אותם יחד.',
    make:combine,
  },
  {
    id:'n-decimal', title:'חישוב בעשרוניים',
    intro:'בדואר כל אגורה נחשבת. נכתוב נקודה מתחת לנקודה, כדי שעשיריות יפגשו עשיריות ומאיות יפגשו מאיות.',
    make:decimal,
  },
  {
    id:'n-percent', title:'אחוז מכמות',
    intro:'אחוז אחד הוא חלק אחד מתוך מאה חלקים שווים. עשרים וחמישה אחוזים הם רבע. איפה פוגשים אותם?',
    make:percent,
  },
  {
    id:'n-change', title:'שינוי באחוזים',
    intro:'המחיר השתנה. בכמה? נחשב את השינוי מתוך המחיר הקודם ונבדוק אם צריך להוסיף אותו או להחסיר.',
    make:change,
  },
  {
    id:'n-ratio', title:'חלוקה לפי יחס',
    intro:'על כל חרוז זהב נשחיל שני חרוזים כחולים. כל שלישייה שומרת על היחס הזה. כמה שלישיות בצמיד?',
    make:ratio,
  },
  {
    id:'n-rate', title:'קצב ליחידה',
    intro:'כמה צילומים בדקה? בקצב קבוע אפשר לחלק את כל הצילומים במספר הדקות, ולגלות מה קורה בדקה אחת.',
    make:rate,
  },
  {
    id:'n-recipe', title:'כמויות במתכון',
    intro:'הגיעו עוד חברות. איך נשמור על הטעם? נחשב כמה צריך למנה אחת, ואז נכין בדיוק את מספר המנות שרצינו.',
    make:recipe,
  },
  {
    id:'n-scale', title:'קנה מידה',
    intro:'איך רחוב שלם נכנס למפה? נבדוק איזה מרחק אמיתי מייצג כל סנטימטר במפה ונעבור בין שני הגדלים.',
    make:scale,
  },
];

// The player supplies a 320 × 116 viewBox. Marks are local to this SVG and
// carry no ids, so a solution and a new puzzle can coexist on the same page.
const mint='#71ead1', honey='#ffcb71', pale='#e2efff', berry='#f690b0', lilac='#aeafff';
const ink='#112740', panel='#203d59', quiet='#476681';
const math = value => '\u2066' + value + '\u2069';
const seq = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
const rect = (x,y,w,h,fill,r=4,stroke='none') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" stroke="${stroke}" fill="${fill}"/>`;
const label = (x,y,text,color=pale,size=15) =>
  `<text x="${x}" y="${y}" direction="${/[א-ת]/.test(text) ? 'rtl' : 'ltr'}" font-size="${size}" fill="${color}" text-anchor="middle" font-weight="650">${text}</text>`;
const stroke = (d,color=pale,width=2) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const path = (d,fill) => `<path d="${d}" fill="${fill}"/>`;
const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const group = (x,y,marks) => `<g transform="translate(${x} ${y})">${marks}</g>`;
const reveal = marks => `<g class="pr-ink">${marks}</g>`;
const badge = (x,y,w,text,color=honey) => rect(x-w/2,y-12,w,24,color,8) + label(x,y+5,text,ink,16);
const rule = (x,y,length,color=pale) =>
  stroke(`M${x} ${y}h${length}m-5 -4l5 4 -5 4`,color);
const frac = (x,y,a,b,color) => label(x,y-3,a,color,14) +
  stroke(`M${x-10} ${y+1}h20`,color,1.5) + label(x,y+15,b,color,14);
const fraction = (a,b) => math(a+'/'+b);

// First find one equal share. In the last four sets the child needs the
// complement, so copying the quantity named in the story no longer works.
const partSets = [
  [1,2,10],[1,3,8],[1,4,6],[1,5,9],
  [2,3,11],[3,4,7],[2,5,6],[4,7,5],
  [3,8,4],[2,7,6],[7,10,4],[5,12,3],
];
const partScenes = [
  ['צלחות', (total,f) => `בטורניר פריזבי בחוף יש ${total} צלחות מעופפות. ${f} מהן זוהרות בחושך.`,
    'כמה יזהרו במשחק הלילה?', 'כמה אינן זוהרות?',
    'חלקי את הצלחות לערמות שוות. המכנה קובע כמה ערמות לסדר.'],
  ['עמודים', (total,f) => `בקומיקס של מיקה יש ${total} עמודים. ב־${f} מהם הלווייתן נמצא במעלית.`,
    'בכמה עמודים הוא במעלית?', 'בכמה עמודים אין לווייתן במעלית?',
    'דמייני שאת מסדרת את העמודים בקבוצות שוות לפי המכנה. כמה קבוצות מראה המונה?'],
  ['שירים', (total,f) => `למקהלה יש ${total} שירים. ל־${f} מהם הכינו גם תרגום לשפת הסימנים.`,
    'כמה שירים תורגמו?', 'כמה שירים עוד מחכים לתרגום?',
    'סדרי את השירים בטורים שווים לפי המכנה. המונה סופר טורים שתורגמו.'],
  ['זרעים', (total,f) => `על ראש הדשא של תום פיזרו ${total} זרעים. כעבור שבוע נבטו ${f} מהם.`,
    'כמה זרעים נבטו?', 'כמה זרעים עוד לא נבטו?',
    'חלקי את כל הזרעים לפי המכנה. כמה קבוצות צבעו את ראש הדשא בירוק?'],
  ['אריחים', (total,f) => `בשביל לספרייה יש ${total} אריחים. על ${f} מהם ציירה יערה חץ.`,
    'על כמה אריחים מופיע חץ?', 'על כמה אריחים אין חץ?',
    'חלקי את השביל לקטעים שווים לפי המכנה. המונה סופר קטעים עם חצים.'],
  ['תמונות', (total,f) => `ב־${f} מתוך ${total} תמונות בסרט שכחו לצייר לתנין גרביים.`,
    'כמה תמונות צריך לתקן?', 'בכמה תמונות יש לתנין גרביים?',
    'סדרי את התמונות ברצועות שוות לפי המכנה. כמה רצועות מציגות תנין יחף?'],
];
function part(context,variant) {
  const [unit,story,take,left,clue] = partScenes[context];
  const [a,b,count] = partSets[variant];
  const rest = variant>=8, groups = rest ? b-a : a;
  const each = count+[0,2,-1,3,1,4][context], total=each*b, answer=groups*each;
  return {
    lab:{a,b,each,rest},
    question:story(total,fraction(a,b))+' '+(rest ? left : take), answer, unit,
    hint:rest ? 'בדקי כמה קבוצות נשארות מחוץ לחלק המסומן. כמה פריטים יש בכל קבוצה כזאת?' : clue,
    work:`בכל אחת מ־${b} הקבוצות יש ${each} ${unit}. ${rest ? `מחוץ לסימון יש ${groups} קבוצות` :
      groups===1 ? 'צריך רק קבוצה אחת' : `צריך ${groups} קבוצות`}. לכן התשובה היא ${answer}.`,
    equation:`${total} ÷ ${b}${rest ? ` × (${b} − ${a})` : a===1 ? '' : ' × '+a} = ${answer}`,
    trap:rest ? {value:a*each,why:'זו הכמות שבחלק המסומן. השאלה מבקשת את כל מה שמחוץ לו.'} :
      a===1 ? {value:total,why:'זאת כל הכמות. יש לחלק אותה לקבוצות שוות ולקחת רק אחת.'} :
      {value:each,why:'מצאת כמה יש בקבוצה אחת. כמה קבוצות מבקש המונה?'},
    art(step) {
      const w=276/b, color=rest ? honey : mint;
      return label(75,23,'כל הכמות') + badge(148,18,60,total,lilac) + frac(252,18,a,b,mint) +
        seq(b,i => {
          const x=22+i*w, marked=i<a, target=rest ? !marked : marked;
          const fill=step && target ? color : marked ? mint : panel;
          return rect(x+1,42,w-2,32,fill,4,marked ? mint : quiet) +
            (step===2 ? label(x+w/2,64,each, fill===panel ? pale : ink,14) :
              dot(x+w/2,58,3.5,fill===panel ? quiet : ink));
        }) + (step===0 ? label(160,101,rest ? 'כמה בחלק הכהה?' : 'כמה בחלק המסומן?',pale) :
          step===1 ? reveal(label(218,102,'בקבוצה אחת') + badge(90,96,100,`${total} ÷ ${b}`,lilac)) :
          reveal(label(215,101,rest ? 'מחוץ לסימון' : 'בחלק המסומן') + badge(94,96,88,answer,color)));
    },
  };
}

// Different cuts, one whole. Group one and group two must be disjoint.
// Their common grid is not always the smallest common denominator.
const combineSets = [
  [1,2,1,4,8],[1,3,1,6,12],[1,2,1,6,6],[1,5,1,10,10],
  [1,3,1,4,12],[1,2,1,5,10],[1,4,3,8,16],[2,5,1,4,20],
  [3,8,1,4,8],[2,3,1,6,18],[3,10,1,5,20],[5,12,1,3,12],
];
const combineScenes = [
  ['פרוסות', (t,f,g) => `במגש ${t} פרוסות אבטיח. רוני לקחה ${f} מהמגש ודן לקח ${g} מהמגש המקורי. כמה פרוסות לקחו יחד?`,
    'חלקי את המגש תחילה לפי השבר של רוני, ואז את אותו מגש שלם לפי השבר של דן.'],
  ['מושבים', (t,f,g) => `בתיאטרון בובות ${t} מושבים. לכיתה אחת שמרו ${f} מכולם ולשנייה ${g} מכולם. כמה מושבים שמרו יחד?`,
    'ספרי כמה מושבים שמרו לכל כיתה בנפרד. שתי הכיתות יושבות במושבים שונים.'],
  ['דקות', (t,f,g) => `שידור בן ${t} דקות מוקדש לחיות. ${f} מזמן השידור לראיון ועוד ${g} לחידון. כמה דקות לשניהם?`,
    'שני הזמנים הם חלקים מאותו שידור. המירי כל חלק לדקות לפני החיבור.'],
  ['ריבועים', (t,f,g) => `בדגל של הכיתה ${t} ריבועים. ${f} מהם צהובים ועוד ${g} מהם סגולים. כמה צהובים וסגולים יחד?`,
    'חשבי כמה ריבועים בכל צבע. שני השברים מתייחסים לדגל השלם.'],
  ['חרוזים', (t,f,g) => `בזנב של עפיפון ${t} חרוזים. ${f} מהם בצורת לב ועוד ${g} בצורת דג. כמה לבבות ודגים יחד?`,
    'את שני השברים מודדים על אותו זנב. תרגמי כל צורה למספר חרוזים.'],
  ['בקבוקים', (t,f,g) => `בצידנית ${t} בקבוקים. ${f} מהם מכילים רק מים ו־${g} רק מיץ תפוזים. כמה בקבוקים משני הסוגים יחד?`,
    'סדרי בשתי שורות את המים והמיץ. מה האורך של כל שורה בבקבוקים?'],
];
function strip(x,y,width,count,colored,color,grid) {
  const cell=width/count;
  return rect(x,y,width,18,panel) + rect(x,y,colored*cell,18,color) +
    seq(count-1,i => stroke(`M${x+cell*(i+1)} ${y}v18`,ink,2)) +
    (grid ? reveal(seq(grid-1,i => stroke(`M${x+width/grid*(i+1)} ${y+5}v13`,ink,1))) : '');
}
function combine(context,variant) {
  const [unit,story,hint] = combineScenes[context];
  const [a,b,c,d,base] = combineSets[variant];
  const total=base*[1,3,2,2,1,2][context];
  const n=total*a/b, m=total*c/d, answer=n+m;
  return {
    question:story(total,fraction(a,b),fraction(c,d)), answer, unit, hint,
    work:`${fraction(a,b)} מתוך ${total} הם ${n}, ו־${fraction(c,d)} מתוך ${total} הם ${m}. מחברים את הכמויות ומקבלים ${answer} ${unit}.`,
    equation:`${total} × (${a}/${b} + ${c}/${d}) = ${answer}`,
    trap:{value:a+c, why:'חיברת את המונים. גודל החלקים שונה, אז מצאי כמה פריטים בכל חלק לפני החיבור.'},
    art(step) {
      return frac(24,19,a,b,honey)+frac(24,56,c,d,lilac) +
        strip(48,12,206,b,a,honey,step ? total : 0)+strip(48,49,206,d,c,lilac,step ? total : 0)+
        label(286,27,step===2 ? n : '?',honey,17)+label(286,64,step===2 ? m : '?',lilac,17)+
        (step===2 ? reveal(rect(48,86,206,18,panel)+rect(48,86,206*n/total,18,honey,2)+
          rect(48+206*n/total,86,206*m/total,18,lilac,2)+label(24,100,'=',pale,17)+badge(285,95,54,answer,mint)) :
          step===1 ? label(160,101,'ספרי משבצות בשני הצבעים',pale,14) :
          label(230,101,'בכל פס שלם יש',pale,14)+badge(134,95,49,total,lilac)+label(65,101,unit,pale,14));
    },
  };
}

// Every amount is stored as an integer count of hundredths. One summand
// deliberately has just one decimal place and the other has two.
const decimalSets = [
  [340,125],[460,215],[580,135],[730,305],
  [420,185],[360,245],[640,375],[510,265],
  [830,455],[670,395],[920,685],[750,585],
];
const decimalScenes = [
  ['שקלים',false, (a,b) => `נועה בחרה גלויה ב־${a} שקלים ובול ב־${b} שקלים. כמה תשלם כדי לשלוח לסבתא חיוך בדואר?`,
    'שקל אחד הוא מאה אגורות. כתבי את שני המחירים באגורות וחברי.'],
  ['מטרים',true, (a,b) => `למופע הקסמים היה סרט באורך ${a} מטרים. שלפו מהכובע ${b} מטרים ממנו. כמה מטרים עדיין בכובע?`,
    'חשבי את שני האורכים בסנטימטרים. כמה מהם כבר מחוץ לכובע?'],
  ['ק״מ',false, (a,b) => `בשביל האופניים רכבנו ${a} ק״מ עד הגשר, ואז ${b} ק״מ עד הים. כמה ק״מ רכבנו בסך הכול?`,
    'כתבי את שני המרחקים עד ספרת המאיות. הוספת אפס מימין לעשיריות לא תשנה את המרחק.'],
  ['ליטרים',true, (a,b) => `במכל ההשקיה היו ${a} ליטרים. השקינו את ערוגת הלואיזה ב־${b} ליטרים. כמה ליטרים נשארו במכל ההשקיה?`,
    'סדרי את הנקודות זו מתחת לזו. אם חסרות מאיות, פרטי עשירית לעשר מאיות.'],
  ['ק״ג',false, (a,b) => `בעגלת הספרייה שקלו הארגזים ${a} ק״ג ו־${b} ק״ג. מה המשקל של שניהם יחד בקילוגרמים?`,
    'העמידי את שני המשקלים בטור לפי הנקודה. עשר מאיות מצטרפות לעשירית.'],
  ['שניות',true, (a,b) => `פתיח הפודקאסט נמשך ${a} שניות. גזרנו ממנו ${b} שניות של צחוק. כמה שניות נמשך הפתיח כעת?`,
    'בשנייה יש מאה מאיות. המירי את שני הזמנים למאיות וחסרי את הקטע שגזרנו.'],
];
function decimal(context,variant) {
  const [unit,minus,story,hint]=decimalScenes[context];
  const [base,b]=decimalSets[variant], a=base+context*100;
  const sign=minus ? '−' : '+', change=minus ? -b : b, answer=(a+change)/100;
  const first=a/100, second=b/100;
  return {
    question:story(first,second), answer, unit, hint,
    work:`${first} שווה ל־${first.toFixed(2)}. במאיות מתחילים ב־${a} ו${minus?'מחסרים':'מוסיפים'} ${b}. קיבלנו ${a+change} מאיות, כלומר ${answer}.`,
    equation:`${first.toFixed(2)} ${sign} ${second.toFixed(2)} = ${answer}`,
    trap:{
      value:(Math.floor(a/100)*100+(a%100)/10+change)/100,
      why:'בדקי את הספרה שמיד אחרי הנקודה. היא מציינת עשיריות, וכל עשירית שווה לעשר מאיות.',
    },
    art(step) {
      const row = (y,num,which) => {
        const [left,right]=num.toFixed(2).split('.');
        return label(92,y,left,pale,17)+dot(131,y-1,2.5,pale)+label(171,y,right[0],mint,17)+
          (which && !step ? '' : label(250,y,right[1],which ? honey : lilac,17));
      };
      return rect(57,5,70,103,panel,7)+rect(136,5,70,103,panel,7)+rect(215,5,70,103,panel,7)+
        label(92,22,'שלמים',pale,13)+label(171,22,'עשיריות',mint,13)+label(250,22,'מאיות',lilac,13)+
        label(35,65,sign,honey,17)+row(44,first,true)+row(66,second,false)+stroke('M24 75H291',quiet)+
        (step===2 ? reveal(row(99,answer,false)) : step===1 ?
          reveal(rect(234,28,32,22,'none',4,honey) + label(167,99,'האפס שומר על הערך',honey,14)) : label(171,99,'?',honey,17));
    },
  };
}

// The whole is deliberately not 100. A percent is a position on the
// hundred-grid. Each actual context gives those hundred squares a new value.
const percentSets = [
  [50,40],[10,70],[25,48],[20,65],
  [75,80],[30,60],[40,55],[60,90],
  [5,120],[15,80],[35,60],[80,75],
];
const percentScenes = [
  ['קולות',(n,p) => `בהצבעה לשם העיתון התקבלו ${n} קולות. ״מה נשמע?״ קיבל ${p} מהקולות. כמה הצביעו בעדו?`,
    'כל הקולות יחד הם מאה אחוז. איזה שבר מכל הקולות קיבל השם הזה?'],
  ['ארטיקים',(n,p) => `בעגלת הארטיקים נשארו ${n} ארטיקים. ${p} מהם בטעם מנגו. כמה ארטיקים בטעם מנגו נשארו?`,
    'חשבי כמה שווה אחוז אחד מהארטיקים. הכפילי במספר האחוזים של המנגו.'],
  ['ספרים',(n,p) => `במדף ההחלפות היו ${n} ספרים. ${p} מהם מצאו בית חדש בהפסקה. כמה ספרים החליפו ידיים?`,
    'כל המדף מייצג מאה אחוז. מה החלק של הספרים שיצאו ממנו?'],
  ['צפיות',(n,p) => `לסרטון ״הפסנתר של החתול״ היו ${n} צפיות. ${p} מהצפיות היו בטלפון. כמה צפיות היו בטלפון?`,
    'כל משבצת מייצגת אחוז ממספר הצפיות. כמה צפיות מייצג האזור הצבוע?'],
  ['דקות',(n,p) => `מהדורת רדיו של ${n} דקות מקדישה ${p} מהזמן לבקשות המאזינות. כמה דקות לבקשות?`,
    'כתבי את האחוז כשבר שמכנהו מאה. צמצמי לפני שתחשבי כמה דקות הוא מייצג.'],
  ['מקומות',(n,p) => `במופע הצלליות יש ${n} מקומות. ${p} מהם נשמרו לכיתות הצעירות. כמה מקומות שמרו להן?`,
    'דמייני שמחלקים את כל המקומות למאה חלקים שווים. כמה חלקים צריך לקחת?'],
];
const gcd = (a,b) => b===0 ? a : gcd(b,a%b);
function percent(context,variant) {
  const [unit,story,hint]=percentScenes[context];
  const [p,base]=percentSets[variant], divisor=gcd(p,100), a=p/divisor, b=100/divisor;
  const amount=base+context*b, total=amount>=100 ? amount+b : amount, answer=total*a/b;
  return {
    question:story(total,math(p+'%')), answer, unit, hint,
    work:`${math(p+'%')} הם ${fraction(a,b)}. נחלק ${total} ל־${b} חלקים שווים. בכל חלק ${total/b}. ${a===1 ? 'ניקח חלק אחד' : `ניקח ${a} חלקים`} ונקבל ${answer}.`,
    equation:`${total} × ${p} ÷ 100 = ${answer}`,
    trap:{value:p,why:'זה מספר האחוזים מתוך מאה. על כמה פריטים מדובר מתוך הכמות שבסיפור?'},
    art(step) {
      return seq(100,i => rect(12+(i%10)*10,8+Math.floor(i/10)*10,8,8,i<p ? mint : quiet,1.5))+
        label(164,22,'כל הכמות',pale,14)+badge(260,17,72,total,lilac)+
        label(164,61,p+'%',mint,17)+
        (step ? reveal(label(208,61,'=',mint,17)+frac(260,55,a,b,mint)) :
          rule(198,55,29,mint)+label(260,61,'?',mint,17))+
        (step===2 ? reveal(badge(210,94,146,`${total/b} × ${a} = ${answer}`,mint)) :
          step===1 ? reveal(badge(210,94,130,`${total} ÷ ${b}`)) : label(210,98,'כל משבצת היא אחוז',pale,14));
    },
  };
}

const changeSets = [
  [10,40],[50,60],[25,32],[20,45],
  [30,70],[40,90],[75,64],[15,80],
  [5,120],[35,140],[60,150],[45,160],
];
const changeScenes = [
  ['שקלים',-1,(n,p) => `אוזניות שעולות ${n} שקלים נמכרות בהנחה של ${p}. כמה משלמים בקופה?`,
    'דמייני את תג המחיר הישן ואת הסכום שיורד ממנו. מה אמור להישאר לתשלום?'],
  ['מקומות',1,(n,p) => `לפני הופעת הלהקה היו באולם ${n} מקומות. פתחו עוד יציע ומספר המקומות גדל ב־${p}. כמה מקומות יש כעת?`,
    'היציע החדש מצטרף לאולם. מה מספר המקומות שנוספו, ומה סך המקומות עכשיו?'],
  ['דקות',-1,(n,p) => `לעריכת סרט נדרשו ${n} דקות. מקשי קיצור הפחיתו את הזמן ב־${p}. כמה דקות אורכת העריכה כעת?`,
    'תחילה חשבי כמה זמן חסכו מקשי הקיצור. מה נשאר מזמן העריכה המקורי?'],
  ['ספרים',1,(n,p) => `על עגלת ההשאלה היו ${n} ספרים. אחרי יריד החלפות גדל מספרם ב־${p}. כמה ספרים בעגלה כעת?`,
    'קבעי כמה ספרים נוספו לפי מספר הספרים שהיה לפני היריד. לאן הם מצטרפים?'],
  ['ליטרים',-1,(n,p) => `הגינה צרכה ${n} ליטרים ביום. ההשקיה בטפטוף הפחיתה את הצריכה ב־${p}. כמה ליטרים דרושים כעת ביום?`,
    'החיסכון הוא החלק שירד מהצריכה הישנה. כמה מים עדיין דרושים להשקיה?'],
  ['שקלים',1,(n,p) => `עלות השכרת תחפושת היא ${n} שקלים. על כנפיים נפתחות מוסיפים ${p} למחיר. כמה עולה התחפושת עם הכנפיים?`,
    'חשבי כמה עולות הכנפיים לבדן. מה עוד צריך לשלם כדי לקבל את כל התחפושת?'],
];
function change(context,variant) {
  const [unit,dir,story,hint]=changeScenes[context];
  const [p,base]=changeSets[variant], grow=dir>0;
  const total=base+context*20, delta=total*p/100, answer=total+dir*delta;
  const sign=grow ? '+' : '−', color=grow ? mint : berry;
  return {
    question:story(total,math(p+'%')), answer, unit, hint,
    work:`${math(p+'%')} מתוך ${total} הם ${delta} ${unit}. ${grow?'מוסיפים':'מחסרים'} ${delta} ${grow?'לכמות':'מהכמות'} המקורית ומקבלים ${answer} ${unit}.`,
    equation:`${total} ${sign} ${total} × ${p} ÷ 100 = ${answer}`,
    trap:delta===answer ? {value:total+delta,why:'הכמות קטנה. כשמחסרים חצי מהשלם, כמה חצאים נשארים?'} :
      {value:delta,why:`זה גודל השינוי בלבד. בדקי מה קורה לכמות אחרי ש${grow?'מוסיפים':'מחסרים'} אותו.`},
    art(step) {
      const w=grow ? 134 : 210, changeWidth=w*p/100, end=w+dir*changeWidth;
      return label(275,26,'לפני')+label(275,66,'אחרי')+
        rect(12,8,w,26,lilac)+label(12+w/2,27,total,ink,16)+
        (step ? rect(12,47,grow ? w : end,26,lilac) +
          reveal((grow ? rect(12+w,47,changeWidth,26,color,2) :
            rect(12+end,47,changeWidth,26,panel,2,berry) +
            stroke(`M${14+end} 70 L${10+w} 50 M${14+end} 50 L${10+w} 70`,berry,2))+
            stroke(`M${12+w} 38V79`,pale,1.6)) :
          rect(12,47,w,26,panel,4,quiet)+label(12+w/2,66,'?',pale,16))+
        (step===2 ? reveal(badge(160,95,204,`${total} ${sign} ${delta} = ${answer}`,color)) :
          step===1 ? reveal(label(241,100,'השינוי',color)+badge(112,95,163,`${total} × ${p} ÷ 100`,color)) :
          badge(160,95,114,sign+' '+p+'%',color));
    },
  };
}

const ratioSets = [
  [1,2,6],[1,3,5],[1,4,4],[2,3,5],
  [3,2,6],[2,5,4],[3,4,5],[4,3,7],
  [5,2,8],[5,3,6],[3,7,4],[7,4,5],
];
// The same units appear on both sides of each ratio. The order of the
// categories stays fixed even when the requested category switches sides.
const ratioScenes = [
  ['בצמיד', 'חרוזים','זהובים','כחולים','חרוז זהוב',1,'כמה חרוזים כחולים בצמיד?'],
  ['במארז הפתעות', 'מדבקות','עגולות','מרובעות','מדבקה עגולה',0,'כמה מהמדבקות עגולות?'],
  ['בפסיפס הכיתתי', 'אריחים','ירוקים','לבנים','אריח ירוק',1,'כמה מהאריחים לבנים?'],
  ['בסל של תותי הארנב', 'ירקות','גזרים','מלפפונים','גזר',0,'כמה גזרים בסל?'],
  ['בזר של סבא', 'פרחים','ורדים','צבעונים','ורד',1,'כמה צבעונים בזר?'],
  ['בקופסת המשחק', 'כלים','חיילים','מגדלים','חייל',0,'כמה חיילים יש במשחק?'],
];
function ratio(context,variant) {
  const [where,unit,one,two,singular,second,query]=ratioScenes[context];
  const [a,b,batches]=ratioSets[variant], size=a+b, times=batches+[0,1,3,-1,2,0][context];
  const total=size*times, per=second ? b : a, target=second ? two : one, answer=per*times;
  const count=a===1 ? singular : a+' '+one;
  return {
    question:`${where} יש ${total} ${unit} משני סוגים. על כל ${count} יש ${b} ${two}. ${query}`,
    answer, unit:target,
    hint:`כמה ${unit} משני הסוגים יש בקבוצה אחת לפי היחס? כמה קבוצות כאלה אפשר להרכיב?`,
    work:`בכל קבוצה ${size} ${unit}, לכן יש ${times} קבוצות. סופרים ${per} מכל קבוצה ומקבלים ${answer} ${target}.`,
    equation:`${total} ÷ (${a} + ${b}) × ${per} = ${answer}`,
    trap:{value:total-answer,why:`זו הכמות של הסוג השני. חזרי לקבוצה אחת וספרי בה רק ${target}.`},
    art(step) {
      const palettes=[[honey,'#80c9ff'],[berry,honey],[mint,'#ffffff'],[honey,mint],[berry,lilac],[mint,honey]];
      const [first,last]=palettes[context], accent=second ? last : first;
      const items=seq(size,i=>{
        const x=160+(i-(size-1)/2)*23, color=i<a ? first : last;
        // Shape and color identify the types independently of one another.
        if (context===0) return dot(x,47,10,color)+dot(x-2,43,2.5,'#ffffff')+
          (i<a ? dot(x,48,2.5,ink) : stroke(`M${x-3} 48h6`,ink,2));
        if (context===2 || (context===1 && i>=a)) return rect(x-9,38,18,18,color,2)+
          stroke(`M${x-5} ${i<a ? 52 : 42}l10 ${i<a ? -10 : 10}`,ink);
        return i<a ? dot(x,47,9,color) + dot(x-2,44,2.5,pale) :
          path(`M${x} 36l10 11 -10 11 -10 -11Z`,color);
      });
      return label(80,18,one,first,15)+label(240,18,two,last,15)+
        (context===0 ? stroke('M15 47H305',quiet,3) : '')+items+
        (step ? reveal(stroke(`M${160-size*11.5} 62v6h${size*23}v-6`,pale,1.5)) : '')+
        (step===2 ? reveal(label(236,97,target,accent)+badge(99,92,151,`${times} × ${per} = ${answer}`,accent)) :
          step===1 ? reveal(label(247,97,'כמה קבוצות?')+badge(95,92,150,`${total} ÷ (${a} + ${b})`,lilac)) :
          label(225,96,'כל הכמות',pale,15)+badge(94,91,120,total,lilac));
    },
  };
}

// All measurements refer to the same steady rate. Some tasks deliberately
// start with the time, others with the output, to prevent a "first ÷ second" rule.
const rateSets = [
  [2,6],[3,4],[4,5],[5,8],[3,12],[6,7],
  [8,9],[4,15],[7,11],[9,13],[12,6],[11,14],
];
const rateScenes = [
  ['צילומים','דקות','לדקה',1,(t,n) => `מצלמה ליד קן חסידה פועלת בקצב קבוע. במשך ${t} דקות קיבלנו ${n} צילומים. כמה צילומים בדקה?`,
    'דמייני תיקייה לכל דקה. חלקי את הצילומים שווה בשווה בין התיקיות.'],
  ['מטרים','שניות','לשנייה',2,(t,n) => `ברדלס רץ ${n} מטרים ב־${t} שניות במהירות קבועה. כמה מטרים רץ בשנייה?`,
    'המרחק בכל שנייה שווה. לכמה קטעים כאלה צריך לחלק את כל המסלול?'],
  ['שקלים','כרטיסים','לכרטיס',3,(t,n) => `לקראת המופע הקופה מכרה ${t} כרטיסים באותו מחיר וקיבלה ${n} שקלים. כמה עולה כרטיס אחד?`,
    'הקופה קיבלה תשלום זהה מכל כרטיס. איך מפצלים את הסכום בין הכרטיסים?'],
  ['שורות','דקות','לדקה',1,(t,n) => `רוני הקלידה ${n} שורות ב־${t} דקות. בכל דקה הקלידה אותו מספר שורות. כמה שורות בדקה?`,
    'סמני קו אחרי כל דקה. כמה שורות ייכנסו בין שני קווים?'],
  ['ליטרים','שעות','לשעה',5,(t,n) => `המים בברז בחממה זורמים בקצב קבוע. בתוך ${t} שעות נאספו ${n} ליטרים. כמה ליטרים נאספים בשעה?`,
    'שימי מכל דמיוני נפרד בכל שעה. חלקי את המים שווה בשווה בין המכלים.'],
  ['ק״מ','שעות','לשעה',6,(t,n) => `רכבת לילה עברה ${n} ק״מ ב־${t} שעות במהירות קבועה. כמה קילומטרים עברה בכל שעה?`,
    'הסימונים מחלקים את כל הנסיעה לשעות. לכל שעה מתאים אותו מרחק.'],
];
function rate(context,variant) {
  const [unit,basis,per,multiple,story,hint]=rateScenes[context];
  const [t,k]=rateSets[variant], answer=k*multiple, total=t*answer;
  return {
    question:story(t,total),answer,unit,hint,
    work:`מחלקים ${total} ${unit} שווה בשווה בין ${t} ${basis}. כך מקבלים ${answer} ${unit} ${per}.`,
    equation:`${total} ÷ ${t} = ${answer}`,
    trap:{value:total*t,why:'כבר נתונה הכמות הכוללת. איזו פעולה תחלק אותה כך שלכל יחידה יגיע חלק שווה?'},
    art(step) {
      const w=276/t;
      return badge(69,19,101,total,mint)+label(218,24,unit)+
        rect(22,41,276,24,panel,6,quiet) +
        seq(t,i=> (i ? stroke(`M${22+w*i} 40v27`,lilac,2) : '') + dot(22+w*(i+0.5),53,2.5,lilac)) +
        (step ? reveal(rect(22,41,w,24,honey,4)+label(22+w/2,59,step===2 ? answer : '?',ink,14)) : '') +
        (step===2 ? reveal(label(218,96,unit+' '+per)+badge(69,91,101,answer,honey)) :
          step===1 ? reveal(label(218,96,'חלק אחד')+badge(69,91,101,`${total} ÷ ${t}`,lilac)) :
          label(218,96,basis)+badge(69,91,101,t,lilac));
    },
  };
}

// Every row gives the original yield, requested yield, and the amount used
// per serving in small multiples. Scaling down and non-whole factors appear
// as well as doubling. The numbers remain exact even for half-sized batches.
const recipeSets = [
  [2,4,4],[3,6,3],[4,8,5],[2,6,6],
  [6,3,6],[8,4,3],[9,3,4],[4,6,7],
  [6,8,5],[5,3,7],[8,5,4],[7,9,6],
];
const recipeScenes = [
  ['מ״ל','לימונדה',25,(from,n,to) => `ל־${from} כוסות לימונדה צריך ${n} מ״ל מים. כמה מ״ל מים צריך ל־${to} כוסות באותו גודל וטעם?`,
    'הכוסות שוות בגודלן. כמה מים מוזגים לכוס אחת? השתמשי בזה לכל הכוסות החדשות.'],
  ['גרם','פיתות',10,(from,n,to) => `במתכון ל־${from} פיתות שוקלים ${n} גרם קמח. כמה גרם קמח לשקול ל־${to} פיתות באותו גודל?`,
    'חלקי את הקמח בין הפיתות במתכון. כמה גרם דרושים לכל פיתה?'],
  ['פרוסות','כריכים',1,(from,n,to) => `ל־${from} כריכי דרקון צריך ${n} פרוסות מלפפון לקשקשים. כמה פרוסות ל־${to} כריכים זהים?`,
    'ספרי את הקשקשים בכריך אחד. כמה פעמים צריך לחזור על אותה כמות?'],
  ['גרם','רוטב',5,(from,n,to) => `במתכון לרוטב ל־${from} מנות יש ${n} גרם טחינה. כמה גרם טחינה צריך ל־${to} מנות זהות?`,
    'כדי לשמור על הטעם, בכל מנה תהיה אותה כמות טחינה. מצאי אותה קודם.'],
  ['מ״ל','ארטיקים',15,(from,n,to) => `ל־${from} ארטיקים משתמשים ב־${n} מ״ל מיץ אבטיח. כמה מ״ל מיץ צריך ל־${to} ארטיקים זהים?`,
    'לפני שהמיץ קופא, כמה מיץ יש בכל תבנית של ארטיק אחד?'],
  ['תותים','קינוחים',1,(from,n,to) => `קישטנו ${from} קינוחים ב־${n} תותים, כמות שווה לכל קינוח. כמה תותים צריך ל־${to} קינוחים כאלה?`,
    'כדי לקשט באותו אופן, מצאי כמה תותים יש על קינוח אחד וכפלי במספר הקינוחים החדש.'],
];
// Small silhouettes keep the two yields comparable at a glance.
function serving(x,y,color,context) {
  let mark;
  switch (context) {
    case 0: // Lemonade with a slice and a straw.
      mark=path('M-8 -5H8L6 9H-6Z',color)+stroke('M-8 -6H8 M-3 -1l3 -10h5',pale,1.5)+dot(6,-4,3.5,honey);
      break;
    case 1:
      mark=dot(0,0,9,color)+stroke('M-5 2l3 -5 M-1 4l4 -7 M4 3l1 -2',ink,1.7);
      break;
    case 2:
      mark=path('M-9 3V-8L9 3Z',color)+stroke('M-8 6H8',mint,2)+stroke('M-8 9H8',honey,2);
      break;
    case 3:
      mark=path('M-10 -3H10Q8 8 0 8T-10 -3',color)+stroke('M-8 -5H8 M0 -6l7 -5',pale,1.7);
      break;
    case 4:
      mark=rect(-2,2,4,9,honey,2)+rect(-7,-10,14,16,color,4)+stroke('M-3 -6V1',pale,2);
      break;
    default:
      mark=path('M-9 -4H9L6 8H-6Z',color)+stroke('M-10 -5H10',pale)+dot(0,-7,3.5,berry);
  }
  return group(x,y,mark);
}
function recipe(context,variant) {
  const [unit,food,measure,story,hint]=recipeScenes[context];
  const [from,to,k]=recipeSets[variant];
  const each=k*measure, amount=from*each, answer=to*each;
  return {
    question:story(from,amount,to), answer, unit, hint,
    work:`נחלק ${amount} ב־${from}. לכל מנה צריך ${each} ${unit}. כדי להכין ${to} מנות נכפיל ב־${to} ונקבל ${answer} ${unit}.`,
    equation:`${amount} ÷ ${from} × ${to} = ${answer}`,
    trap:{value:each,why:'זו הכמות למנה אחת. לכמה מנות ביקשו הפעם לשנות את המתכון?'},
    art(step) {
      const row=(y,n,color) => seq(n,i=>serving(22+i*22,y,color,context));
      return row(21,from,lilac)+badge(260,20,91,amount,lilac) +
        row(57,to,step===2 ? mint : quiet)+badge(260,56,91,step===2 ? answer : '?',step===2 ? mint : honey) +
        (step ? reveal(rect(11,7,22,65,'none',5,honey) + label(231,100,step===1 ? 'למנה אחת' : food,pale) +
          badge(87,94,142,step===1 ? `${amount} ÷ ${from}` : `${each} × ${to}`,honey)) :
          label(160,98,'כל ציור מייצג מנה אחת',pale));
    },
  };
}

// Distances on a map and on a model are related to the world in different
// units. Keep the two units on their own axes in every frame.
const scaleSets = [
  [2,3],[5,4],[10,7],[20,5],
  [4,6],[8,9],[15,4],[25,8],
  [10,3.5],[20,4.5],[50,2.5],[100,6.5],
];
const scaleScenes = [
  ['מטרים','במפה','בשטח',false,(k,small,large) => `במפת ״חפש את המטמון״ כל סנטימטר מייצג ${k} מטרים. עד התיבה ${small} ס״מ במפה. כמה מטרים נלך?`,
    'לכל סנטימטר במפה מתאים אותו מרחק בשטח. כמה פעמים צריך לקחת את המרחק הזה?'],
  ['ס״מ','בדגם','במציאות',false,(k,small,large) => `בדגם של עפיפון כל סנטימטר מייצג ${k} ס״מ במציאות. אורך הזנב בדגם ${small} ס״מ. כמה ס״מ אורכו במציאות?`,
    'הזנב במציאות גדול יותר. כמה סנטימטרים אמיתיים מסתתרים בכל סנטימטר בדגם?'],
  ['ק״מ','במפה','בדרך',true,(k,small,large) => `במפת אירופה כל סנטימטר מייצג ${k} ק״מ. הדרך לאגם היא ${large} ק״מ. מה אורך הדרך בס״מ במפה?`,
    'כמה קטעים כמו זה שמייצג סנטימטר אחד נכנסים בדרך לאגם?'],
  ['ס״מ','בציור','במציאות',true,(k,small,large) => `בציור תפאורה כל סנטימטר מייצג ${k} ס״מ במציאות. הטירה על הבמה בגובה ${large} ס״מ. כמה ס״מ גובהה בציור?`,
    'חשבי לכמה קבוצות שוות נחלק את גובה הטירה אם כל קבוצה תתכווץ לסנטימטר אחד.'],
  ['מטרים','בתוכנית','בשכונה',true,(k,small,large) => `בתוכנית השכונה כל סנטימטר מייצג ${k} מטרים. אורך השביל לגינה ${large} מטרים. כמה ס״מ אורכו בתוכנית?`,
    'דמייני סימון על השביל בכל מרחק שמייצג סנטימטר בתוכנית. כמה מרווחים ייכנסו?'],
  ['ס״מ','בשרטוט','בבנייה',false,(k,small,large) => `לגשר בתערוכה הוכן שרטוט בקנה מידה ${math('1:'+k)}. אורך הגשר בשרטוט ${small} ס״מ. כמה ס״מ אורכו במציאות?`,
    'בקנה מידה כזה, כל סנטימטר בשרטוט מייצג במציאות את המספר שמימין לנקודתיים.'],
];
function scale(context,variant) {
  const [bigUnit,model,real,reverse,story,hint]=scaleScenes[context];
  const [factor,length]=scaleSets[variant];
  const small=length+[0,1,2,3,1,2][context];
  const k=context===3 ? Math.min(100,factor+10) : factor, large=k*small;
  const answer=reverse ? small : large, unit=reverse ? 'ס״מ' : bigUnit;
  return {
    question:story(k,small,large), answer, unit, hint,
    work:reverse ? `כל ${k} ${bigUnit} ${real} הופכים לסנטימטר אחד ${model}. נחלק ${large} ב־${k} ונקבל ${small} ס״מ.` :
      `כל סנטימטר ${model} מייצג ${k} ${bigUnit} ${real}. נכפיל את ${small} ב־${k} ונקבל ${large} ${bigUnit}.`,
    equation:reverse ? `${large} ÷ ${k} = ${small}` : `${small} × ${k} = ${large}`,
    trap:reverse ? {value:large*k,why:'הכפלת את המרחק האמיתי. כמה קבוצות בגודל הנתון יש במרחק הזה?'} :
      {value:small+k,why:'חיברת את המספרים. כל סנטימטר בשרטוט מייצג מרחק קבוע. כמה פעמים ניקח אותו?'},
    art(step) {
      const line=(y,color,name,one,quantity) =>
        label(260,y+5,name,pale,14)+stroke(`M28 ${y}H206`,color,3)+
        seq(2,i=>stroke(`M${28+i*178} ${y-7}v14`,color,2))+
        label(19,y+24,'0',pale,14)+label(206,y+24,quantity,color,15)+
        (step ? reveal(stroke(`M${28+178/small} ${y-7}v14`,color)+label(28+178/small,y+24,one,honey,13)) : '');
      return line(12,mint,model,1,reverse && step!==2 ? '?' : small)+
        line(53,lilac,real,k,!reverse && step!==2 ? '?' : large)+
        (step===0 ? label(230,103,'סנטימטר מייצג',pale,14)+badge(132,97,54,k,honey)+label(64,103,bigUnit,pale,14) :
          reveal(badge(160,97,208,(reverse ? `${large} ÷ ${k}` : `${small} × ${k}`) + (step===2 ? ` = ${answer}` : ''))));
    },
  };
}
