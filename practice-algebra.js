// Each row in a workshop is one situation. Replaying it with a different
// variant changes the quantities, never the interpretation of the units.
// The first experiments use positions, groups and jumps. In later ones the
// same quantities become terms in a rule, then in an equation with two rates.
export const algebra = [
  {
    id:'a-shift', title:'משני צדי האפס',
    intro:'עלינו מהמרתף. באיזו קומה אנחנו? מתחילות במספר של הקומה, וזזות ימינה בעלייה ושמאלה בירידה.',
    make:shift,
  },
  {
    id:'a-gap', title:'מה המרחק ביניהם?',
    intro:'כמה קומות בין המרתף לגג? אם עוברים דרך האפס, אפשר לחלק את הדרך לשניים ולחבר את שני המרחקים.',
    make:gap,
  },
  {
    id:'a-order', title:'מה מחשבים קודם?',
    intro:'כמה מדבקות יש בחבילות וכמה בודדות? מחשבות קודם מה שבסוגריים, אחר כך כפל וחילוק ולבסוף חיבור וחיסור.',
    make:order,
  },
  {
    id:'a-pattern', title:'קפיצה למקום רחוק',
    intro:'רוצה לדלג ישר לשורה העשירית? חפשי כמה נוסף בכל מעבר. משורה אחת לעשר יש תשעה מעברים.',
    make:pattern,
  },
  {
    id:'a-balance', title:'מגלות את איקס',
    intro:'משני צדי סימן השוויון יש אותה כמות. איזו פעולה נעשה בשני הצדדים כדי להשאיר את איקס לבד?',
    make:balance,
  },
  {
    id:'a-line', title:'כלל שמנבא את ההמשך',
    intro:'מה כבר יש ומה משתנה בכל צעד? נתחיל במה שיש, ונצרף את השינוי הקבוע פעם אחת לכל צעד.',
    make:line,
  },
  {
    id:'a-inverse', title:'כמה צעדים עד היעד?',
    intro:'יש לנו קבלה. כמה סיבובים עשינו ביריד? נוריד את מחיר הכניסה ונחלק את השאר במחיר של סיבוב אחד.',
    make:inverse,
  },
  {
    id:'a-slope', title:'שיפוע משתי מדידות',
    intro:'שיפוע מספר כמה משתנה הגובה בכל צעד ימינה. נחשב את השינוי כולו ונחלק במספר הצעדים שעברנו.',
    make:slope,
  },
  {
    id:'a-meet', title:'מתי נשיג אותן?',
    intro:'לחברה שלך יש יתרון אבל את מהירה יותר. בכמה קטן הפער בכל שנייה? כך תגלי מתי תגיעו לאותו מקום.',
    make:meet,
  },
];

const mint='#71ead1', honey='#ffcb71', pale='#e2efff', berry='#f690b0', iris='#aeafff';
const night='#112740', blue='#203e61', grid='#557694';
const ltr = text => '\u2066' + text + '\u2069';
const num = n => String(n).replace('-', '−');
const signed = n => n>0?'+'+n:num(n);
const label = (x,y,text,color=pale,size=15) =>
  `<text x="${x}" y="${y}" text-anchor="middle" direction="${/[א-ת]/.test(text)?'rtl':'ltr'}" font-size="${size}" font-weight="700" fill="${color}">${text}</text>`;
const path = (d,color=grid,w=2,dash='') =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const dot = (x,y,r,color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const box = (x,y,w,h,color,r=6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const badge = (x,y,w,text,color=mint,size=16) => box(x-w/2,y-12,w,24,color,9)+label(x,y+5,text,night,size);
const ink = contents => `<g class="pr-ink">${contents}</g>`;
const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('');

// The number line has the same scale on either side of zero. On a hint
// the chevrons show direction only. The destination appears on reveal.
function numberLine(left,right) {
  const reach=Math.max(Math.abs(left),Math.abs(right),6)+1;
  const at=n=>160+Math.round(133*n/reach);
  const rail=path('M14 57H306M21 51L14 57L21 63M299 51L306 57L299 63',pale)+
    repeat(2*reach+1,i=>path(`M${at(i-reach)} 53v8`))+
    path('M160 47V67',pale,3)+label(160,81,'0',pale,14);
  const pin=(n,color)=>badge(at(n),16,46,num(n),color)+path(`M${at(n)} 29V51`,color)+dot(at(n),57,5,color);
  return {at,rail,pin};
}

function shift(c,v) {
  const a=2+v%4;
  const b=2+v;
  const [start,d,unit,question,hint]=[
    [-a,a+b,'',`בחניון קומת הרחוב היא 0. נכנסת למעלית בקומה ${ltr(num(-a))} ועלית ${a+b} קומות. באיזו קומה עצרת?`,
      'בקומה אפס סיימת לעלות מהמרתף. כמה קומות עוד נשאר לעלות?'],
    [-a,-b,'מטרים',`פני הים בגובה 0. צוללת מחקר בגובה ${ltr(num(-a))} מטרים צללה עוד ${b} מטרים. מה הגובה שלה עכשיו?`,
      'הצוללת מתרחקת מפני הים. הקפיצה מתחילה בצד השלילי וממשיכה שמאלה.'],
    [-a-b,a,'מעלות',`בבוקר נמדדו ${ltr(num(-a-b))} מעלות בהרים. עד הצהריים התחמם האוויר ב־${a} מעלות. כמה מעלות נמדדו בצהריים?`,
      'התחממות מזיזה ימינה. בדקי אם השינוי מספיק כדי להגיע לאפס.'],
    [a,-a-b,'נקודות',`לחבורת הברקים היו ${a} נקודות במשחק. היא איבדה ${a+b} נקודות. אפשר לרדת מתחת לאפס. מה הניקוד החדש?`,
      'אחרי שמאבדים את כל הנקודות מגיעים לאפס. המשיכי שמאלה לפי מה שעוד צריך להוריד.'],
    [-a,a+b,'שניות',`רגע הזינוק הוא זמן 0. התחלת לצלם בזמן ${ltr(num(-a))} שניות. מה יראה שעון המרוץ אחרי ${a+b} שניות של צילום?`,
      'חלק מהסרטון צולם לפני הזינוק. הפחיתי את משך החלק הזה מאורך כל הסרטון.'],
    [a+b,-a,'',`רובוט על מסילת מספרים עומד על ${a+b}. הוא נסע ${a} צעדים שמאלה, יחידה בכל צעד. על איזה מספר עצר?`,
      'על המסילה המספרים קטֵנים שמאלה. ספרי צעדים מהמספר שעליו עמד הרובוט.'],
  ][c];
  const answer=start+d;
  const change=Math.abs(d);
  const work=[
    `עולים ${a} קומות עד לקומת הרחוב. מתוך ${a+b} קומות נשארו עוד ${b} לעלות. נעצור בקומה ${b}.`,
    `מתחילים בעומק ${a} מטרים ויורדים עוד ${b}. הגובה הוא ${ltr(num(answer))} כי הצוללת מתחת לפני הים.`,
    `חסרו ${a+b} מעלות עד אפס. אחרי עלייה של ${a} עדיין חסרות ${b}. המדחום מראה ${ltr(num(answer))} מעלות.`,
    `אחרי הפסד של ${a} נקודות הקבוצה הגיעה לאפס. היא הפסידה עוד ${b} נקודות וירדה ל־${ltr(num(answer))}.`,
    `מתוך ${a+b} שניות של צילום, ${a} היו לפני הזינוק. מאז הזינוק עברו ${b} שניות.`,
    `כל צעד שמאלה מקטין את המספר באחת. מתחילים ב־${a+b}, מחסירים ${a} ועוצרים ב־${b}.`,
  ][c];
  return {
    question,answer,unit,hint,work,
    equation:`${num(start)} ${d>0?'+':'−'} ${change} = ${num(answer)}`,
    trap:{value:start-d,why:`המספר הזה מתקבל בכיוון ההפוך. מההתחלה צריך לנוע ${d>0?'ימינה ולהוסיף':'שמאלה ולהחסיר'}.`},
    art(step){
      const {rail,pin,at}=numberLine(start,answer);
      const x=at(start), y=at(answer), dir=Math.sign(d);
      const base=rail+pin(start,honey)+badge(start>0?78:242,16,68,signed(d),iris);
      if(step===0)return base+label(160,105,'?',mint,17);
      if(step===1)return base+ink(path(`M${x+dir*7} 49l${dir*8} 8l${-dir*8} 8m${dir*11} -16l${dir*8} 8l${-dir*8} 8`,mint,3)+
        label(160,105,d>0?'ימינה':'שמאלה',mint));
      return base+ink(path(`M${x+dir*5} 57H${y}V88`,mint,3)+dot(y,57,6,mint)+badge(y,101,46,num(answer)));
    },
  };
}

function gap(c,v) {
  const a=2+v%5, b=4+v, through=c!==2&&c!==4;
  const lo=through?-a:c===2?-a-b:a;
  const hi=through?b:c===2?-a:a+b;
  const l=ltr(num(lo)), h=ltr(num(hi));
  const [unit,question]=[
    ['קומות',`במגדל יש גם קומה 0. המעלית עלתה מקומה ${l} לקומה ${h}. כמה קומות עברה?`],
    ['מעלות',`מדחום בתחנת שלג הראה ${h} מעלות ביום ו־${l} מעלות בלילה. בכמה מעלות ירדה הטמפרטורה?`],
    ['מטרים',`שני דגים במים, זה מעל זה. גובהם יחסית לפני הים הוא ${l} ו־${h} מטרים. מה המרחק ביניהם במטרים?`],
    ['שניות',`שריקת הפתיחה נקבעה לזמן 0. קטע שידור התחיל בשנייה ${l} והסתיים בשנייה ${h}. כמה שניות נמשך?`],
    ['נקודות',`לכחולות ${h} נקודות. לירוקות ${l} נקודות. כמה נקודות חסרות לירוקות כדי להשוות את התוצאה?`],
    ['משבצות',`בשורת משחק ממוספרת הבסיס נמצא על 0. דגל אחד על ${l} והשני על ${h}. כמה צעדים של משבצת מפרידים ביניהם?`],
  ][c];
  const answer=hi-lo;
  return {
    question,answer,unit,
    hint:through?'עקבי אחרי הדרך עד לאפס ואז מאפס לסימון השני. איך מצרפים את שני הקטעים?':
      'שני הסימונים באותו צד של אפס. איזה חלק מהדרך לאפס משותף לשניהם?',
    work:through?`בצד השלילי המרחק עד אפס הוא ${-lo}. בצד החיובי המרחק הוא ${hi}. יחד המרחק הוא ${answer}.`:
      `המרחקים מאפס הם ${a+b} ו־${a}. מחסירים את החלק המשותף ונשאר מרחק של ${answer}.`,
    equation:through?`${-lo} + ${hi} = ${answer}`:`${a+b} − ${a} = ${answer}`,
    trap:through?{value:Math.abs(hi+lo),why:'אפס נמצא בדרך. עוברים את שני הקטעים בשלמותם, אחד אחרי השני.'}:
      {value:Math.abs(hi+lo),why:'בשתי הדרכים לאפס יש קטע משותף. המרחק המבוקש הוא רק החלק שבין הסימונים.'},
    art(step){
      const {rail,pin,at}=numberLine(lo,hi);
      const x=at(lo), y=at(hi);
      let scene=rail+pin(lo,honey)+pin(hi,iris);
      if(step===0)return scene+label(160,105,'?',mint,17);
      if(step===1){
        const split=through?160:hi<0?y:x;
        return scene+ink(path(`M${x} 57H${y}`,mint,4)+path(`M160 57H${split}`,iris,4,'2 5')+
          dot(split,57,5,iris)+label(160,105,through?'? + ?':'? − ?',mint,17));
      }
      return scene+ink(path(`M${x} 57V84H${y}V57`,mint,3)+badge(Math.round((x+y)/2),101,46,answer));
    },
  };
}
function order(c,v) {
  const a=3+v, b=3+(3*v)%5, d=2+v%4;
  const [story,ask,unit,expression,first,folded,answer,hint,work,value,why]=[
    [`יש ${a} מדבקות בודדות ועוד ${b} חבילות של ${d} מדבקות.`,'כמה מדבקות יחד?', 'מדבקות',
      `${a} + ${b} × ${d}`, `${b} × ${d}`, `${a} + ${b*d}`, a+b*d,
      'חשבי כמה מדבקות בחבילות הסגורות. מתי מצרפים את הבודדות?',
      `בחבילות יש ${b*d} מדבקות. מוסיפים את ${a} הבודדות ומקבלים ${a+b*d}.`,
      (a+b)*d,'רק החבילות מכילות כמה מדבקות כל אחת. את הבודדות סופרים פעם אחת.'],
    [`בכל שרשרת ${a} חרוזים כחולים ו־${b} לבנים. הכנת ${d} שרשראות.`,'כמה חרוזים השחלת?', 'חרוזים',
      `(${a} + ${b}) × ${d}`, `${a} + ${b}`, `${a+b} × ${d}`, (a+b)*d,
      'בסוגריים סופרים מה שייך לשרשרת אחת. כמה פעמים תחזור הקבוצה הזאת?',
      `בשרשרת אחת יש ${a+b} חרוזים משני הצבעים. מכפילים ב־${d} כי הכנת ${d} שרשראות.`,
      a+b*d,'גם החרוזים הכחולים חוזרים בכל שרשרת. בדקי אם ספרת אותם בכולן.'],
    [`בקופה ${(a+b)*d+1} כרטיסים. הגיעו ${b} משפחות. כל משפחה קנתה ${d} כרטיסים.`,'כמה נשארו?', 'כרטיסים',
      `${(a+b)*d+1} − ${b} × ${d}`, `${b} × ${d}`, `${(a+b)*d+1} − ${b*d}`, a*d+1,
      'הכפל מתאר את מה שנמכר. כמה כרטיסים לקחו כל המשפחות יחד?',
      `נמכרו ${b*d} כרטיסים. מפחיתים אותם מהמלאי של ${(a+b)*d+1} ונשארים ${a*d+1}.`,
      ((a+b)*d+1-b)*d,'כדאי להחסיר את מספר הכרטיסים שנמכרו. מספר המשפחות הוא רק חלק מחישוב המכירה.'],
    [`בידך ${a*d} קלפים. חילקו ${b*d} קלפים נוספים שווה בשווה בין ${d} בנות, כולל אותך.`,'כמה יש לך?', 'קלפים',
      `${a*d} + ${b*d} ÷ ${d}`, `${b*d} ÷ ${d}`, `${a*d} + ${b}`, a*d+b,
      'אילו קלפים מתחלקים בין הבנות? סמני לעצמך את הערימה הזו וחשבי מה החלק שלך בה.',
      `מהחלוקה קיבלת עוד ${b} קלפים. הם מצטרפים ל־${a*d} שכבר היו בידך.`,
      a+b,'הקלפים שהיו בידך בתחילת המשחק נשארו אצלך. רק הערימה הנוספת מתחלקת.'],
    [`מתוך ${(a+b)*d} פרחים נבלו ${b*d}. את השאר חילקו שווה בשווה ל־${d} זרים.`,'כמה פרחים בזר?', 'פרחים',
      `(${(a+b)*d} − ${b*d}) ÷ ${d}`, `${(a+b)*d} − ${b*d}`, `${a*d} ÷ ${d}`, a,
      'רק הפרחים הטריים מתחלקים לזרים. איזו פעולה תיתן את מספרם?',
      `אחרי שמוציאים את הנבולים יש ${a*d} פרחים טריים. מחלקים ל־${d} זרים ומקבלים ${a} בכל זר.`,
      (a+b)*d-b,'נראה שחילקת את הפרחים שנבלו. לזרים מתחלקת כל הכמות שנשארה.'],
    [`בכל אחת מ־${d} הקערות היו ${a+b} תותים. מכל קערה לקחו ${b}.`,'כמה תותים נותרו יחד?', 'תותים',
      `${d} × (${a+b} − ${b})`, `${a+b} − ${b}`, `${d} × ${a}`, d*a,
      'הסוגריים מתארים קערה אחת. כמה קערות עברו את אותו השינוי?',
      `בכל קערה נשארו ${a} תותים. סופרים את הכמות הזו ${d} פעמים.`,
      d*(a+b)-b,'לקחו תותים מכל קערה. בדקי אם החסרת את התותים של קערה אחת בלבד.'],
  ][c];
  return {
    question:story+' '+(v>=6?ltr(expression)+'. ':'')+ask,answer,unit,hint,work,trap:{value,why},
    equation:`${expression} = ${answer}`,
    art(step){
      const start=expression.indexOf(first);
      const marked=expression.slice(0,start)+'<tspan fill="'+honey+'" text-decoration="underline">'+first+'</tspan>'+expression.slice(start+first.length);
      return box(22,5,276,39,blue,14)+
        label(160,30,step?marked:expression,pale,17)+
        dot(37,24,4,step?mint:iris)+dot(283,24,4,step===2?mint:iris)+
        path('M160 45V59m-6 -6l6 6l6 -6',iris)+
        (step===0?label(160,90,'?',mint,17):
          ink(box(36,67,152,37,blue,12)+
            label(112,91,folded,honey,17)+label(208,91,'=',pale,17)+badge(252,85,59,step===1?'?':answer,step===1?iris:mint)));
    },
  };
}

function pattern(c,v) {
  const n=5+v%7, d=2+Math.floor(v/4), extra=4+v;
  const decrease=c%2===1;
  const first=decrease?(n-1)*d+extra:extra;
  const delta=decrease?-d:d;
  const series=ltr([first,first+delta,first+delta*2].join(', '));
  const [question,unit]=[
    [`באולם יש ${series} כיסאות בשלוש השורות הראשונות, לפי הסדר. התוספת קבועה. כמה כיסאות בשורה ${n}?`,'כיסאות'],
    [`מספר המעטפות החתומות בסוף כל סבב יורד בקצב קבוע. בסבבים הראשונים נותרו ${series}. כמה יישארו בסוף סבב ${n}?`,'מעטפות'],
    [`החרוזים בשלושת הצמידים הראשונים נספרו לפי הסדר. יצא ${series}. בכל צמיד תוספת קבועה. כמה חרוזים בצמיד ${n}?`,'חרוזים'],
    [`מספר הנרות בכל קומה במגדל קטן בקפיצות קבועות. בקומות אחת עד שלוש יש ${series} נרות. כמה בקומה ${n}?`,'נרות'],
    [`בחזרות לריקוד הוסיפו מספר קבוע של צעדים בכל חזרה. בשלוש הראשונות רקדו ${series} צעדים. כמה בחזרה ${n}?`,'צעדים'],
    [`בשלוש העצירות הראשונות נותרו במכל ${series} ליטרים לפי הסדר. בכל עצירה יורדת כמות קבועה. כמה בעצירה ${n}?`,'ליטרים'],
  ][c];
  const answer=first+(n-1)*delta;
  return {
    question,answer,unit,
    hint:'מצאי את השינוי בין שני מספרים שכנים. כמה מעברים יש מהמקום הראשון עד למקום המבוקש?',
    work:`בכל מעבר ${decrease?'יורדים':'עולים'} ב־${d}. מ־1 עד ${n} יש ${n-1} מעברים. ${decrease?'מחסירים':'מוסיפים'} ${(n-1)*d} ומגיעים ל־${answer}.`,
    equation:`${first} ${decrease?'−':'+'} (${n} − 1) × ${d} = ${answer}`,
    trap:{value:answer+delta,why:'המקום הראשון כבר נתון. קפיצה אחת מביאה למקום השני. בדקי אם ספרת קפיצה מיותרת.'},
    art(step){
      const xs=[31,105,179,289];
      const nodes=xs.map((x,i)=>label(x,20,i<3?i+1:n,iris,14)+
        badge(x,60,46,i===3?(step===2?answer:'?'):first+i*delta,i<3?pale:step===2?mint:honey)).join('');
      const jumps=repeat(2,i=>path(`M${xs[i]} 46q37 -34 74 0l-10 -1m10 1l-2 -9`,step?mint:grid));
      return path('M30 60H289',grid,3,'3 7')+jumps+nodes+
        (step?ink(label(68,90,signed(delta),mint)+label(142,90,signed(delta),mint)+
          label(247,94,step===2?`${n-1} × (${signed(delta)})`:`${n} − 1`,honey)):'');
    },
  };
}
// A single inverse move. Keep the two pans level while showing that the
// same operation applies on both sides, including division by a known size.
function balance(c,v) {
  const a=5+v, k=2+(v+c)%4, b=3+(2*v+c)%7;
  const [story,ask,unit,left,right,undo,answer,hint,work,value,why]=[
    [`במעטפה היו כמה גלויות. הוספת ${b} והגעת ל־${a+b}.`, 'כמה גלויות היו בה?', 'גלויות',
      `x + ${b}`, a+b, `− ${b}`, a,
      'איקס הוא המספר שהתחלת בו. איזו פעולה בשני הצדדים תבטל את התוספת?',
      `מחסירים ${b} משני הצדדים. נשארות ${a} גלויות, בדיוק הכמות שהייתה במעטפה.`,
      a+2*b,'נראה שהתוספת נספרה שוב. כדי לחזור למצב הראשון נסי לבטל אותה.'],
    [`מהחיסכון הוצאת ${b} שקלים. נשארו לך ${a} שקלים.`, 'כמה שקלים חסכת לפני הקנייה?', 'שקלים',
      `x − ${b}`, a, `+ ${b}`, a+b,
      'איקס הוא מה שהיה לפני הקנייה. דמייני שמחזירים את הכסף ששילמת.',
      `מוסיפים ${b} לשני הצדדים. לפני הקנייה היו ${a+b} שקלים. אחרי ההוצאה נשארו ${a}.`,
      a-b,'להחסיר שוב זה כמו לקנות פעמיים. כדי לשחזר את החיסכון החזירי אליו את ההוצאה.'],
    [`${k} חפיסות זהות מכילות יחד ${k*a} קלפי חידות.`, 'כמה קלפים בחפיסה אחת?', 'קלפים',
      `${k} × x`, k*a, `÷ ${k}`, a,
      'כל החפיסות שוות. איזו פעולה תשאיר חפיסה אחת בצד שמאל?',
      `מחלקים את שני הצדדים ב־${k}. כל חפיסה מכילה ${a} קלפים.`,
      k*a-k,'כל חפיסה היא קבוצה של קלפים. נסי לחלק את הסכום לקבוצות שוות.'],
    [`חילקת את כל הגירים שווה בשווה בין ${k} קבוצות. כל אחת קיבלה ${a}.`, 'כמה גירים חילקת?', 'גירים',
      `x ÷ ${k}`, a, `× ${k}`, a*k,
      'איקס הוא הכמות לפני החלוקה. איך מחברים את כל הקבוצות בחזרה?',
      `מכפילים את שני הצדדים ב־${k}. בכל קבוצה ${a} גירים ולכן יחד היו ${a*k}.`,
      a+k,'הוספת את מספר הקבוצות. בכל קבוצה יש כמות שלמה של גירים.'],
    [`צנצנת ריקה שוקלת ${b*10} גרם ועם החרוזים ${(a+b)*10} גרם.`, 'כמה גרם שוקלים החרוזים?', 'גרם',
      `${b*10} + x`, (a+b)*10, `− ${b*10}`, a*10,
      'המשקל כולל גם את הצנצנת עצמה. הסירי את משקל הצנצנת משני הצדדים.',
      `עוד לפני החרוזים יש ${b*10} גרם זכוכית. מחסירים אותם משני הצדדים. נשארים ${a*10} גרם.`,
      (a+2*b)*10,'משקל הצנצנת כבר כלול במדידה השנייה. בדקי אם ספרת אותו שוב.'],
    [`גזרת סרט ל־${k} חלקים שווים. כל חלק באורך ${a} ס״מ.`, 'מה היה אורך הסרט בס״מ?', 'ס״מ',
      `x ÷ ${k}`, a, `× ${k}`, a*k,
      'איקס הוא האורך לפני הגזירה. הניחי בדמיון את כל החלקים ברצף.',
      `כדי לבטל את החלוקה נכפול ב־${k} את שני הצדדים. אורך הסרט השלם הוא ${a*k} ס״מ.`,
      a+k,'אורך כל חלק נמדד בסנטימטרים. החלקים מצטרפים זה לזה לפי אורכם.'],
  ][c];
  return {
    question:story+' '+ask+(v>=6?` מצאי את ${ltr('x')} ב־${ltr(left+' = '+right)}.`:''),
    answer,unit,hint,work,equation:`x = ${right} ${undo} = ${answer}`,trap:{value,why},
    art(step){
      const pan=(x,color,shown)=>path(`M${x-48} 81l48 -52l48 52`,grid)+
        box(x-49,46,98,33,blue,7)+label(x,68,shown,color,17)+
        path(`M${x-52} 81l6 5h92l6 -5`,color,4)+
        (step===1?ink(badge(x,15,70,undo,honey)):'');
      return path('M160 32V97M132 98H188',grid,6)+path('M75 29H245',pale,3)+
        dot(160,29,8,iris)+dot(160,29,3,night)+dot(75,29,4,pale)+dot(245,29,4,pale)+
        box(145,47,30,29,night)+label(160,67,'=',pale,17)+
        pan(75,honey,step===2?'x':left)+pan(245,mint,step===2?answer:right)+
        (step===2?ink(badge(160,99,98,'x = '+answer)):'');
    },
  };
}

const linearRule=(base,rate)=>`${base} ${rate>0?'+':'−'} ${Math.abs(rate)} × x`;
function line(c,v) {
  const n=3+v, m=2+(v+c)%5;
  const rate=c%2?-m:m;
  const b=5+v+(rate<0?n*m:0);
  const answer=b+rate*n;
  const [story,ask,unit]=[
    [`בקופה ${b} שקלים. מדי שבוע תוסיפי ${m} שקלים.`,`כמה שקלים יהיו אחרי ${n} שבועות?`,'שקלים'],
    [`במכל ${b} ליטרים. בכל דקה יוצאים ${m} ליטרים.`,`כמה ליטרים יישארו אחרי ${n} דקות?`,'ליטרים'],
    [`הזמנת פיצה עולה ${b} שקלים למשלוח ועוד ${m} שקלים למשולש.`,`כמה תשלמי על ${n} משולשים?`,'שקלים'],
    [`במשחק יש לך ${b} מטבעות. כל רמז עולה ${m} מטבעות.`,`כמה יישארו אחרי ${n} רמזים?`,'מטבעות'],
    [`סירת צעצוע מתחילה בסימון ${b} ס״מ ומתקדמת ${m} ס״מ בשנייה.`,`באיזה סימון תהיה אחרי ${n} שניות?`,'ס״מ'],
    [`לרשותך ${b} מדבקות. על כל הזמנה את מדביקה ${m} מדבקות.`,`כמה יישארו אחרי ${n} הזמנות?`,'מדבקות'],
  ][c];
  const rule=linearRule(b,rate);
  return {
    question:story+' '+ask+(v>=6?` הציבי ${ltr('x = '+n)} בכלל ${ltr(rule)}.`:''),
    answer,unit,
    hint:`מה היה בתחילת הדרך? קודם חשבי את ${rate>0?'התוספת':'הכמות שיורדת'} בכל ${n} הצעדים יחד.`,
    work:c===0?`במשך ${n} שבועות נוספו ${m*n} שקלים. יחד עם ${b} השקלים שהיו בקופה יש בה עכשיו ${answer} שקלים.`:
      `מתחילות ב־${b}. ב־${n} צעדים ${rate>0?'נוספו':'ירדו'} ${n*m}. לכן מגיעים ל־${answer}.`,
    equation:rule.replace('x',n)+' = '+answer,
    trap:{value:m*n,why:'זו כמות השינוי בלבד. חזרי לנקודת ההתחלה ובדקי איך השינוי משפיע עליה.'},
    art(step){
      const max=Math.max(b,answer);
      const y=t=>94-Math.round((b+t*rate)*67/max);
      const x=t=>57+Math.round(t*201/n);
      const a=y(0), z=y(n);
      const axis=path('M57 8V94H296',pale)+
        repeat(n+1,i=>path(`M${x(i)} 91v6`,grid))+
        label(57,111,'0',pale,14)+label(x(n),111,n,honey,14)+
        path(`M${x(n)} 20V91`,grid,2,'2 5')+dot(57,a,5,honey)+badge(27,a,42,b,honey);
      if(step===0)return axis+badge(156,17,68,signed(rate),iris)+label(x(n),15,'?',mint,17);
      if(step===1)return axis+ink(path(`M57 ${a}L${x(1)} ${y(1)}`,mint,3)+dot(x(1),y(1),5,mint)+
        badge(190,65,108,n+' × '+(rate<0?'('+num(rate)+')':m),iris));
      return axis+ink(path(`M57 ${a}L${x(n)} ${z}`,mint,3)+repeat(n,i=>dot(x(i+1),y(i+1),4,mint))+
        badge(289,z,48,answer));
    },
  };
}

// Same family of rules as the previous workshop, but now the number of
// steps is hidden. Leave the strip undivided until the learner solves it.
function inverse(c,v) {
  const answer=3+v, m=2+(v+2*c)%5;
  const change=m*answer;
  const down=c%2===1;
  const fixed=6+(v+c)%8;
  const b=down?fixed+change:fixed;
  const end=down?fixed:fixed+change;
  const [story,ask,unit]=[
    [`ביריד שילמת ${b} שקלים בכניסה ועוד ${m} לסיבוב. בסך הכול שילמת ${end} שקלים.`,'כמה סיבובים עשית?', 'סיבובים'],
    [`היו ${b} פרוסות לחם. בכל שקית ארזת ${m} פרוסות. נשארו ${end}.`,'כמה שקיות מילאת?', 'שקיות'],
    [`באוסף היו ${b} גלויות. בכל שבוע נוספו ${m}. כעת יש ${end}.`,'כמה שבועות עברו?', 'שבועות'],
    [`במחסן היו ${b} כדורים. כל כיתה קיבלה ${m} כדורים. נשארו ${end}.`,'כמה כיתות קיבלו כדורים?', 'כיתות'],
    [`במגדל קוביות היו ${b} קומות. הוספת ${m} קומות בכל סבב והגעת ל־${end}.`,'כמה סבבים שיחקת?', 'סבבים'],
    [`מחבל באורך ${b} מטרים גזרו בכל פעם ${m} מטרים. נשארו ${end} מטרים.`,'כמה פעמים גזרו?', 'פעמים'],
  ][c];
  const equation=linearRule(b,down?-m:m)+' = '+end;
  const [high,low]=down?[b,end]:[end,b];
  return {
    question:story+' '+ask+(v>=4?' מצאי את '+ltr('x')+' ב־'+ltr(equation)+'.':''),
    answer,unit,
    hint:`התחלנו ב־${b} וסיימנו ב־${end}. מצאי את גודל השינוי. כמה קבוצות של ${m} יש בו?`,
    work:c===0?`אחרי שמורידים את מחיר הכניסה נשארים ${change} שקלים. כל סיבוב עולה ${m} שקלים, לכן עשית ${answer} סיבובים.`:
      `ההפרש בין ${b} ל־${end} הוא ${change}. בכל צעד ${down?'ירדו':'נוספו'} ${m}. מחלקים את ההפרש ב־${m} ומקבלים ${answer} צעדים.`,
    equation:`x = (${high} − ${low}) ÷ ${m} = ${answer}`,
    trap:{value:change,why:`זו הכמות שהשתנתה. בכל צעד יש שינוי של ${m}. כמה צעדים צריך לשינוי כולו?`},
    art(step){
      const cut=18+Math.round(284*low/high);
      const width=302-cut;
      const fixedLabel=label((18+cut)/2,66,low,night,14);
      const base=label(160,19,equation,pale,16)+
        path('M18 41v-8h284v8',grid)+badge(160,33,50,high,honey,14)+
        box(18,49,cut-18,24,iris,4)+fixedLabel;
      if(step===2)return base+ink(repeat(answer,i=>
        box(cut+i*width/answer+1,49,width/answer-2,24,mint,3)+
        label(cut+(i+0.5)*width/answer,66,m,night,13))+
        badge(160,97,93,'x = '+answer));
      return base+box(cut+1,49,width-1,24,blue,4)+
        label(cut+width/2,66,m+' × x',mint,15)+
        (step===1?ink(path(`M${cut} 79v8H302v-8`,mint,2)+badge(cut+width/2,98,70,high+' − '+low,honey,14)):'');
    },
  };
}

function slope(c,v) {
  const x=2+(v+c)%4, dx=3+(v*2+c)%5, stop=x+dx;
  const up=c%2===0;
  // A storey is a few metres tall. Vary the observed floors as well as the rise.
  const answer=c===0?2+Math.floor(v/3):up?2+v:-2-v;
  const base=9+(v+c)%4;
  const y=base+(up?x:stop)*Math.abs(answer);
  const dy=dx*answer, end=y+dy;
  const [story,ask,unit]=[
    [`קומה ${x} בגובה ${y} מטרים וקומה ${stop} בגובה ${end} מטרים.`,'בכמה מטרים עולים בכל קומה?', 'מטרים לקומה'],
    [`בדקה ${x} היו במכל ${y} ליטרים ובדקה ${stop} נותרו ${end}.`,'מה השינוי בליטרים לדקה? כתבי ירידה במינוס.', 'ליטרים בדקה'],
    [`בדקה ${x} הראה המונה במפעל ${y} קופסאות ובדקה ${stop} כבר ${end}.`,'כמה קופסאות נארזות בדקה?', 'קופסאות בדקה'],
    [`בשנייה ${x} היה הרחפן בגובה ${y} מטרים. בשנייה ${stop} ירד לגובה ${end}.`,'מה השינוי במטרים בשנייה? כתבי ירידה במינוס.', 'מטרים בשנייה'],
    [`על ${x} עותקים שילמו ${y} שקלים. על ${stop} עותקים שילמו ${end}.`,'כמה שקלים עולה כל עותק נוסף?', 'שקלים לעותק'],
    [`בשבוע ${x} היו במחסן ${y} דפים ובשבוע ${stop} נותרו ${end}.`,'מה השינוי בדפים לשבוע? כתבי ירידה במינוס.', 'דפים בשבוע'],
  ][c];
  return {
    question:story+' השינוי קבוע. '+ask,answer,unit,
    hint:`כמה צעדים עברו מ־${x} עד ${stop}? השווי את המדידה האחרונה לראשונה וחלקי במספר הצעדים.`,
    work:c===0?`עלינו ${dy} מטרים בין קומה ${x} לקומה ${stop}. מחלקים את העלייה ב־${dx} קומות. כל קומה מוסיפה ${answer} מטרים.`:
      `בין המדידות עברו ${dx} צעדים. השינוי הכולל הוא ${ltr(num(dy))}. בכל צעד השינוי הוא ${ltr(num(answer))}.`,
    equation:`(${end} − ${y}) ÷ (${stop} − ${x}) = ${num(answer)}`,
    trap:{value:up?dy:-answer,why:up?'זה השינוי בכל הקטע שבין המדידות. מה חלקו של צעד יחיד בשינוי הזה?':
      'מצאת את גודל השינוי. הכמות ירדה, ולכן חשוב להראות גם את כיוון השינוי בסימן מינוס.'},
    art(step){
      const top=up?77:19, bottom=up?19:77;
      const x1=62, x2=238, half=150;
      const horizY=up?60:37;
      let scene=path('M42 7V93H304',grid)+path(`M62 18V93M238 18V93`,grid,1.5,'3 5')+
        path(`M62 ${top}L238 ${bottom}`,iris,3)+
        badge(24,top,40,y,honey,14)+badge(269,bottom,47,end,mint,14)+
        label(x1,110,x,honey)+label(x2,110,stop,mint);
      if(step>0){
        scene+=ink(path(`M62 ${top}H238V${bottom}`,pale,2,'3 5')+
          badge(half,top,75,step===1?`${stop} − ${x}`:dx,pale,14)+
          badge(263,horizY,87,step===1?`${end} − ${y}`:num(dy),pale,14));
      }
      if(step===2)scene+=ink(badge(152,up?18:78,64,signed(answer)));
      return scene+dot(x1,top,6,honey)+dot(x2,bottom,6,mint);
    },
  };
}

// Two changing quantities meet when they have equal values. First compare
// their positions, then watch one interval, then use the difference in rates.
function meet(c,v) {
  const answer=2+v;
  const slow=c===0?2+v%2:2+(v+c)%5, gain=c===0?2+Math.floor(v/6):2+(2*v+c)%4;
  const fast=slow+gain, lead=answer*gain, finish=fast*answer;
  const [story,ask,unit]=[
    [`נועה ${lead} מטרים לפנייך. היא רצה ${slow} מטרים בשנייה ואת ${fast} באותו כיוון.`,'אחרי כמה שניות תשיגי אותה?', 'שניות'],
    [`לגילי ${lead} קלפים ולך אין. בכל סיבוב את מקבלת ${fast} קלפים וגילי ${slow}.`,'אחרי כמה סיבובים תהיו בתיקו?', 'סיבובים'],
    [`במכל א ${lead} ליטרים ומכל ב ריק. בכל דקה נוסיף ${slow} ליטרים למכל א ו־${fast} למכל ב.`,'אחרי כמה דקות ישתוו הכמויות?', 'דקות'],
    [`לשירה ${lead} שקלים ולך אין. בכל שבוע היא חוסכת ${slow} שקלים ואת ${fast}.`,'תוך כמה שבועות תשתוו?', 'שבועות'],
    [`מדפסת א הדפיסה ${lead} דפים ומדפסת ב טרם החלה. כעת הן מדפיסות ${slow} ו־${fast} בדקה בהתאמה.`,'אחרי כמה דקות ישתוו?', 'דקות'],
    [`לכחולים ${lead} נקודות ולאדומים אין. בכל סבב נוסיף ${slow} לכחולים ו־${fast} לאדומים.`,'אחרי כמה סבבים יהיה תיקו?', 'סבבים'],
  ][c];
  const same=`${lead} + ${slow}x = ${fast}x`;
  return {
    lab:{lead,slow,fast},
    question:story+' '+ask+(v>=4?` מצאי את ${ltr('x')} ב־${ltr(same)}.`:''),
    answer,unit,
    hint:`בזמן שהצד המהיר מוסיף ${fast}, גם הצד שביתרון מוסיף ${slow}. בכמה קטן הפער בכל צעד כזה?`,
    work:v>=4?`נחסיר ${ltr(slow+'x')} משני הצדדים. נשאר ${ltr(lead+' = '+gain+'x')}. נחלק את שני הצדדים ב־${gain} ונקבל ${ltr('x = '+answer)}.`:
      c===0?`בכל שנייה את סוגרת ${gain} מטרים מהפער. אחרי ${answer} שניות שתיכן במרחק ${finish} מטרים מנקודת ההתחלה שלך.`:
      `הפער קטן בכל צעד ב־${gain}. מחלקים את הפער ${lead} ב־${gain} ומקבלים ${answer}. בבדיקה שני הצדדים מגיעים ל־${finish}.`,
    equation:`x = ${lead} ÷ (${fast} − ${slow}) = ${answer}`,
    trap:lead%fast===0?{value:lead/fast,why:'התוצאה מתאימה למטרה שעומדת במקום. גם הצד שהתחיל ביתרון ממשיך להתקדם.'}:
      {value:lead,why:'זה הפער בתחילת הדרך. כדי למצוא את הזמן, בדקי כמה ממנו נסגר בצעד אחד.'},
    art(step){
      // Zoom out only on reveal: during the prediction there is no finish
      // marker or equal run of ticks that can be counted to obtain the answer.
      const range=step===2?finish:lead+slow;
      const x=d=>67+Math.round(d*227/range);
      const racer=(known,speed,y,color)=>{
        const a=x(known), b=x(known+speed*(step===2?answer:step));
        return badge(29,y,46,signed(speed),color,14)+
          path(`M64 ${y}H304`,grid,2,'3 5')+dot(a,y,4,pale)+
          (step>0?ink(path(`M${a} ${y}H${b}`,color,4)):'')+
          box(b-9,y-7,18,13,color,5)+dot(b-5,y+6,3,pale)+dot(b+5,y+6,3,pale);
      };
      const top=x(lead), now=x(lead+slow), other=x(fast);
      let scene=racer(lead,slow,35,honey)+racer(0,fast,75,mint)+
        label(top,18,lead,honey,14)+label(67,98,'0',mint,14);
      if(step===0)return scene+path(`M67 60V51H${top}V42`,pale,2,'3 5')+label(166,109,same,pale,16);
      if(step===1)return scene+ink(path(`M${other} 61V53H${now}V46`,berry,3)+
        badge(168,101,102,fast+' − '+slow,iris));
      return scene+ink(path('M294 45V65',pale,2)+badge(291,100,46,finish)+badge(161,99,80,'x = '+answer));
    },
  };
}
