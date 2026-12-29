// Six stable settings per skill. The first four number sets teach the
// operation, the next four add a complication and the last four transfer it.
// Each seventh setting is exclusive to the small, unscored three-step example.
export const everyday = [
  {id:'d-elapsed', title:'כמה זמן עבר?', make:elapsed,
    intro:'כמה דקות נמשך מופע הקסמים? נתקדם עם מחוג הדקות מההתחלה עד הסיום, גם אם עברנו לשעה הבאה.'},
  {id:'d-depart', title:'מתי לצאת?', make:depart,
    intro:'כדי להגיע בזמן נתחיל דווקא מהסוף. נחזור מהשעה שרצינו להגיע בה ונפנה זמן לכל חלק בדרך.'},
  {id:'d-checkout', title:'עודף בקופה', make:checkout,
    intro:'איך נדע שקיבלנו את העודף הנכון? נחבר את מחיר הקנייה ואת העודף ונשווה לסכום ששילמנו.'},
  {id:'d-saving', title:'חוסכות למטרה', make:saving,
    intro:'יש כבר כסף בקופה. כמה שבועות נשאר לחסוך? נבדוק כמה חסר וכמה נוסיף בכל שבוע.'},
  {id:'d-refill', title:'ממלאות בקבוק', make:refill,
    intro:'הבקבוק נמדד בליטרים ועל הכוס כתוב מיליליטר. בליטר יש אלף מיליליטר. נמדוד את שניהם באותה יחידה.'},
  {id:'d-weight', title:'עד גבול המשקל', make:weight,
    intro:'יש מקום בתיק, אבל כמה משקל אפשר עוד להוסיף? נהפוך כל קילוגרם לאלף גרם ונבדוק.'},
  {id:'d-rounding', title:'עיגול מספרים', make:rounding,
    intro:'כמה צופות באו בערך? נמצא שתי שכנות עגולות על ציר המספרים ונראה מי קרובה יותר.'},
  {id:'d-packs', title:'השוואת מארזים', make:packs,
    intro:'מארז גדול עולה יותר. אולי הוא דווקא משתלם? נחשב כמה עולה לקנות בדיוק אותה כמות בשתי הדרכים.'},
  {id:'d-coupon', title:'איזו הנחה?', make:coupon,
    intro:'קופון בשקלים או הנחה באחוזים? נתרגם את שתי ההנחות לשקלים ונבחר בזו שחוסכת יותר.'},
];

const mint='#71ead1', gold='#ffd480', coral='#ff9ba6', pale='#e9f4ff', lilac='#bdbdff';
const ink='#102440', panel='#254965', dim='#54738f';
const digits = n => String(n).padStart(2,'0');
const numeric = value => `\u2066${value}\u2069`;
const clock = minutes => digits(Math.floor(minutes/60))+':'+digits(minutes%60);
const trap = (value,why) => ({value,why});
const repeat = (n,draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
const rect = (x,y,w,h,fill,r=5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d,color=pale,w=2) => `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`;
const label = (x,y,value,fill=pale,size=16) => `<text x="${x}" y="${y}" fill="${fill}" direction="${/[א-ת]/.test(value)?'rtl':'ltr'}" font-size="${size}" font-weight="700" text-anchor="middle">${value}</text>`;
const chip = (x,y,width,value,fill=mint) => rect(x-width/2,y-12,width,24,fill,8)+label(x,y+5,value,ink);
const show = (phase,art) => phase?`<g class="pr-ink">${art}</g>`:art;

function watch(x,minutes,color){
  const tip=(f,r)=>[x+Math.sin(f*Math.PI*2)*r,40-Math.cos(f*Math.PI*2)*r];
  return dot(x,40,36,color)+dot(x,40,33,ink)
    +repeat(12,i=>dot(...tip(i/12,28),i%3?1.3:2.2,i%3?pale:color))
    +path(`M${tip(minutes/720,16)} L${x} 40`,pale,5)+path(`M${x} 40 L${tip(minutes/60,24)}`,color,3)
    +dot(x,40,3,gold)+chip(x,95,72,clock(minutes),color);
}

const events = [
  ['מופע הקסמים',8],['אימון הגלישה',10],['הסרט באוהל',16],
  ['משחק הגמר',13],['הסיור במערה',9],['שידור הלוויין',18],['הטיול עם הכלבה',7]
];
const spans = [[10,30],[5,20],[20,52],[15,40],[50,65],[40,75],[55,80],[45,95],
  [35,105],[25,115],[50,130],[40,145]];

function elapsed(c,v){
  const [event,hour]=events[c];
  const [from,base]=c===6?[5,5+5*v]:spans[v];
  const to=base+(c===6?0:c);
  const start=60*hour+from, finish=60*hour+to;
  const answer=finish-start, pre=60-from, post=to-60;
  const split=to>=60;
  const jump=post>60?`${pre} + 60 + ${post-60}`:`${pre} + ${post}`;
  return {
    question:c===0&&v===0?'מופע הקסמים התחיל בשמונה ועשרה ונגמר בשמונה וחצי. כמה דקות הוא נמשך?':
      `${event} התחיל ב־${numeric(clock(start))} ונגמר ב־${numeric(clock(finish))}. כמה דקות הוא נמשך?`,
    answer,unit:'דקות',lab:{start,finish},
    hint:split?'ספרי עד השעה העגולה הקרובה. כמה דקות עברו ממנה ועד הסיום?':'שני השעונים באותה שעה. מה ההפרש בין הדקות שמראה כל שעון?',
    work:post>60?`עד ${numeric(clock(start+pre))} עברו ${pre} דקות. נוסיף שעה שלמה ועוד ${post-60} דקות ונקבל ${answer} דקות.`:
      split?`עד ${numeric(clock(start+pre))} עברו ${pre} דקות ומשם עוד ${post} דקות. יחד ${answer} דקות.`:
      `המחוג הארוך עבר מדקה ${from} לדקה ${to}. ההפרש הוא ${answer} דקות.`,
    equation:split?`${jump} = ${answer}`:`${to} − ${from} = ${answer}`,
    trap:split?trap(answer+40*Math.floor(to/60),'בשעה יש שישים דקות. ספרי מחדש עד שהמחוג משלים סיבוב.') :
      trap(to,'זאת דקת הסיום. כמה דקות כבר עברו מתחילת השעה כשהתחלנו?'),
    art(phase){
      const hint=split?jump:`${to} − ${from}`;
      return watch(46,start,gold)+watch(274,finish,mint)
        +path('M95 40 H225 l-7 -7 m7 7 l-7 7',pale,3)
        +label(160,23,'זמן שחלף')
        +show(phase,label(160,68,phase?hint:'?',gold,17)+(phase===2?
          chip(160,95,102,`${answer} דקות`):label(160,101,split?'דרך שעה עגולה':'באותה שעה',pale,14)));
    }
  };
}

// Trace consecutive 60-minute laps around the starting position. The short
// hand also moves by 1/60 of an hour on each input event.
export function everydayLab(item,q){
  if(item.skill!=='d-elapsed') return null;
  const {start,finish}=q.lab;
  const point=(t,r)=>[60+Math.sin(t*Math.PI/30)*r,58-Math.cos(t*Math.PI/30)*r];
  const face=dot(60,58,54,dim)+dot(60,58,48,ink)
    +repeat(60,i=>dot(...point(i,43),i%5?0.9:2.1,i%5?dim:pale));
  // SVG circles start at three o'clock, 15 minutes after twelve.
  const lap=(n,color)=>n?`<circle cx="60" cy="58" r="51" pathLength="60" stroke="${color}" stroke-width="6" stroke-dashoffset="${15-start%60}" stroke-dasharray="${n} ${60-n}" fill="none"/>`:'';
  const duration=n=>n===1?'דקה אחת':n+' דקות';
  return {
    title:'השעה בידיים שלך',legend:'סיבוב שלם של המחוג הארוך הוא שעה',
    task:'הוסיפי דקות עד שהשעון יראה את שעת הסיום.',label:'זמן שעבר',start:0,min:0,max:q.answer<55?60:120,
    at(t){
      const now=start+t, left=finish-now, ok=now===finish;
      const fill=ok?mint:left<0?coral:gold;
      return {
        ok,amount:duration(t),
        equation:`${clock(start)} + ${clock(t)} = ${clock(now)}`,
        art:face+lap(Math.min(t,60),lilac)+lap(Math.max(t-60,0),mint)
          +dot(...point(start,51),4,pale)
          +path(`M60 58 L${point(now/12,25)}`,pale,7)
          +path(`M60 58 L${point(now,39)}`,fill,3.5)+dot(60,58,5,fill)
          +label(263,26,'התחלה')+label(172,26,clock(start))
          +rect(128,38,183,40,panel,9)+label(263,63,'עכשיו',fill,17)+chip(172,58,74,clock(now),fill)
          +label(263,102,'סיום',mint)+label(172,102,clock(finish),mint),
        note:ok?`בדיוק בזמן! עברו ${duration(t)}.`:
          left<0?`עברת את שעת הסיום. חזרי ${duration(-left)} אחורה.`:
          left===1?'נשארה דקה אחת עד הסיום.':`נשארו ${duration(left)} עד הסיום.`
      };
    }
  };
}

// Elapsed time is known here. Build a schedule in reverse, moving the
// destination into the following hour in the later sets.
const destinations = [
  ['לפגוש את תמר',8],['להגיע לרכבת',9],['להגיע לחזרה להצגה',15],
  ['להגיע לחוג קרקס',16],['לאסוף את אחי',13],['להחזיר ספר',17],['להגיע לנמל',10]
];
const departures = [[45,15,0],[55,20,0],[35,10,0],[50,35,0],
  [65,25,0],[70,40,0],[80,55,0],[75,30,0],[60,15,10],[70,25,15],[85,30,20],[95,45,25]];

function depart(c,v){
  const [event,hour]=destinations[c];
  const [end,travel,walk]=c===6?[20+v*5,10,0]:departures[v];
  const ride=travel+(c===6?0:c);
  const deadline=clock(hour*60+end), base=clock(hour*60), answer=end-ride-walk;
  const route=walk?`${ride} דקות נסיעה ועוד ${walk} ברגל`:`${ride} דקות נסיעה`;
  return {
    question:c===0&&v===0?'נפגשות עם תמר ברבע לתשע. הנסיעה אורכת רבע שעה. כמה דקות אחרי שמונה לצאת כדי לדייק?':
      `צריך ${event} ב־${numeric(deadline)}. בדרך ${route}. כמה דקות אחרי ${numeric(base)} לצאת כדי לדייק?`,
    answer,unit:'דקות',
    hint:walk?'חברי את זמני הנסיעה וההליכה. חזרי מהיעד את כל הדרך.':
      'מצאי כמה דקות יש מהשעה העגולה ועד ההגעה. חזרי אחורה את זמן הנסיעה.',
    work:c===0&&v===0?'עד הפגישה יש ארבעים וחמש דקות. נשאיר רבע שעה לנסיעה ונצא חצי שעה אחרי שמונה.':
      `עד ההגעה יש ${end} דקות. הדרך אורכת ${ride+walk} דקות. נצא ${answer} דקות אחרי ${numeric(base)}.`,
    equation:`${end} − ${ride}${walk?' − '+walk:''} = ${answer}`,
    trap:walk?trap(end-ride,'חישבת רק את הנסיעה. צריך להשאיר גם זמן ללכת ברגל.'):
      trap(end+ride,'כשיודעים מתי להגיע, חוזרים אחורה בזמן כדי למצוא את שעת היציאה.'),
    art(phase){
      const to=x=>25+270*x/end;
      const x=to(answer);
      const arrival=to(end-walk);
      const back=(from,until)=>path(`M${from-4} 48 H${until+7} l5 -4 m-5 4 l5 4`,ink,2);
      return label(31,21,base)+label(289,21,deadline)+label(160,21,phase?`${end} דקות`:'זמן עד היעד',gold)
        +rect(25,41,270,15,dim)+rect(x,41,arrival-x,15,gold,2)
        +(walk?rect(arrival,41,295-arrival,15,lilac,2):'')
        +path(`M${x} 33 v31`,pale,3)+dot(x,48,5,ink)
        +(phase?back(arrival,x)+(walk?back(295,arrival):''):'')
        +show(phase,chip(x,76,60,phase===2?clock(hour*60+answer):'?',mint)
          +label(160,110,phase===2?`יוצאות אחרי ${answer} דקות`:route,pale,15));
    }
  };
}

const counters = [
  ['גלויות','גלויה'],['מחברות','מחברת'],['תיקיות','תיקייה'],
  ['כרטיסיות','כרטיסייה'],['מסגרות','מסגרת'],['חוברות','חוברת'],['בננות','בננה']
];
const purchases = [
  [20,2,6,0],[20,3,4,0],[50,5,7,0],[50,4,8,0],
  [50,3,12,0],[100,6,14,0],[100,4,19,0],[200,8,22,0],
  [50,6,5,7],[100,7,9,12],[100,5,16,8],[200,9,18,14]
];

function checkout(c,v){
  const [goods,single]=counters[c];
  const [cash,qty,unitCost,extra]=c===6?[10,v,2,0]:purchases[v];
  const price=unitCost+(c===6?0:unitCost>=18?-c:c);
  const cost=qty*price+extra;
  const bill=[10,20,50,100,200].find(b=>b>=cash && b-cost>=2 && b!==2*cost);
  const answer=bill-cost;
  const purchase=extra?` וגם עט ב־${extra} שקלים`:'';
  return {
    question:`קניתי ${qty} ${goods} ב־${price} שקלים ל${single}${purchase}. שילמתי ${bill} שקלים. כמה עודף אקבל?`,
    answer,unit:'שקלים',
    hint:extra?'חשבי את המחיר לכל הפריטים, כולל העט. מה צריך לחזור אלייך?':'המחיר הוא לפריט אחד. חשבי כמה עולים כולם ואז בדקי כמה נשאר.',
    work:`הקנייה עולה ${cost} שקלים. עם עודף של ${answer} שקלים נגיע בחזרה ל־${bill} שקלים.`,
    equation:`${bill} − ${qty} × ${price}${extra?' − '+extra:''} = ${answer}`,
    trap:trap(cost,'זה מחיר הקנייה. בדקי מה ההפרש בינו לבין הסכום שנתת.'),
    art(phase){
      return rect(11,12,140,92,pale,8)
        +label(81,36,goods,ink)+label(81,61,`${qty} × ${price}${extra?' + '+extra:''}`,ink)
        +path('M22 70 H140',dim,1.5)+label(81,92,phase?`${cost} ₪`:'?',ink,17)
        +(bill===10?dot(238,34,26,pale)+dot(238,34,21,gold)+label(238,39,'10 ₪',ink):
          rect(173,11,136,47,mint)+dot(191,34,10,ink)+label(250,39,`${bill} ₪`,ink,17))
        +show(phase,label(211,91,'עודף',gold)+chip(275,86,61,phase===2?answer:'?',gold));
    }
  };
}

const wishes = [
  'אוזניות','פאזל','משחק קלפים','משקפת','תיק ציור','ערכת רקמה','צבעים'
];
const deposits = [[10,5,4,0],[12,4,5,0],[8,6,3,0],[25,5,7,0],
  [48,8,9,0],[27,7,11,0],[55,12,8,0],[65,15,10,0],
  [35,8,7,6],[42,9,12,11],[59,12,9,15],[87,18,13,24]];

function saving(c,v){
  const [balance,amount,weeks,spent]=c===6?[4,2,v,0]:deposits[v];
  const weekly=amount+(c===6?0:c);
  const saved=balance-spent, gap=weeks*weekly, cost=gap+saved;
  const event=spent?` והוצאתי ${spent}`:'';
  return {
    question:`חסכתי ${balance} שקלים${event}. מעכשיו אחסוך ${weekly} שקלים בשבוע. תוך כמה שבועות אוכל לקנות ${wishes[c]} ב־${cost} שקלים?`,
    answer:weeks,unit:'שבועות',
    hint:spent?'בדקי מה נשאר בקופה אחרי ההוצאה. כמה חסר לקנייה?':'התחילי במה שכבר יש בקופה. חלקי רק את הסכום החסר בחיסכון השבועי.',
    work:`בקופה יש ${saved} שקלים. חסרים עוד ${gap} שקלים. בחיסכון של ${weekly} בשבוע נצטרך ${weeks} שבועות.`,
    equation:`(${cost} − ${saved}) ÷ ${weekly} = ${weeks}`,
    trap:trap(gap,'זה הסכום החסר בשקלים. כמה פעמים צריך להוסיף את הסכום השבועי?'),
    art(phase){
      const whole=284, held=whole*saved/cost, one=(whole-held)/weeks;
      return label(75,22,`בקופה ${saved} ₪`,mint)+label(245,22,`יעד ${cost} ₪`,gold)
        +rect(18,38,held-1,30,mint)+rect(18+held,38,whole-held,30,panel)
        +show(phase,(phase?repeat(weeks,i=>rect(19+held+i*one,38,one-2,30,phase===2?gold:dim,3)):'')
          +label(78,99,`${weekly} ₪ בשבוע`)+chip(228,93,137,phase===2?`${weeks} שבועות`:phase?`חסרים ${gap} ₪`:'כמה חסר?',gold));
    }
  };
}

const drinks = ['בקנקן','בתרמוס','בבקבוק','במכל הצבע','באגרטל','במשפך','בכד'];
const fillLevels = [[1,400],[1,200],[1,750],[1,650],[2,700],[3,1250],[4,2700],[5,3250],
  [1.5,450],[2.5,1350],[1.25,875],[3.75,1875]];
const litres = capacity=> capacity===1?'ליטר אחד':`${capacity} ליטר`;

function refill(c,v){
  const [capacity,fill]=c===6?[1,100*v]:fillLevels[v];
  const inside=fill+(c===6?0:10*c);
  const total=capacity*1000, answer=total-inside;
  const at=82*inside/total;
  return {
    question:`${drinks[c]} יש ${inside} מ״ל. כמה מיליליטרים צריך להוסיף כדי להגיע ל${capacity===1?'':'־'}${litres(capacity)}?`,
    answer,unit:'מ״ל',
    hint:'ליטר אחד הוא אלף מיליליטרים. מצאי את כל הכמות במיליליטרים ואז בדקי כמה חסר.',
    work:`ב${capacity===1?'':'־'}${litres(capacity)} יש ${total} מיליליטרים. כבר יש ${inside} ולכן נוסיף ${answer} מיליליטרים.`,
    equation:`${total} − ${inside} = ${answer}`,
    trap:trap(total,'זה הנפח הסופי. מה כבר יש בתוך הכלי?'),
    art(phase){
      return rect(36,10,91,94,dim,10)+rect(42,16,79,82,ink)
        +rect(42,98-at,79,at,mint,2)
        +repeat(9,i=>path(`M42 ${98-8.2*(i+1)} h${i===4?21:10}`,pale,1.5))
        +path('M31 16 H135',gold)+path(`M118 ${98-at} H143`,mint)
        +show(phase,(phase===2?rect(42,16,79,82-at,gold,2):'')
          +label(224,23,phase?`${total} מ״ל`:litres(capacity),gold)
          +chip(224,57,132,phase===2?`נוסיף ${answer}`:'כמה להוסיף?',gold)
          +label(224,100,`כבר יש ${inside} מ״ל`,mint));
    }
  };
}

const carriers = [
  'בסל האופניים','בתיק המסע','בחבילת הדואר','במזוודה','בתיבת הכלים','על המדף','בסל'
];
const loads = [[2,500,0],[1,350,0],[2,1700,0],[3,2700,0],
  [4,2850,0],[2.5,1750,0],[1.5,780,0],[2.25,1660,0],
  [3,1250,900],[5,1375,2450],[2.5,890,840],[4.75,1760,2530]];

function weight(c,v){
  const [cap,start,other]=c===6?[1,v*100,0]:loads[v];
  const first=start+(c===6?0:25*c);
  const total=cap*1000, load=first+other, answer=total-load;
  return {
    question:`${carriers[c]} מותר לשים עד ${cap} ק״ג. כבר שמתי ${first} גרם${other?' ועוד '+other+' גרם':''}. כמה גרם עוד מותר להוסיף?`,
    answer,unit:'גרם',
    hint:other?'חברי את שני המשקלים בגרמים. כמה גרמים מותר לשים בסך הכול?':'כל קילוגרם שווה אלף גרם. כמה גרמים כבר הוספנו מתוך הכמות המותרת?',
    work:`מותר לשים ${total} גרם בסך הכול. כבר שמנו ${load} גרם, ולכן נשאר מקום לעוד ${answer} גרם.`,
    equation:`${total} − ${first}${other?' − '+other:''} = ${answer}`,
    trap:other?trap(total-first,'הפחתת את המשקל הראשון. גם התוספת השנייה תופסת חלק מהמכסה.') :
      trap(total,'זה המשקל הכולל המותר. בדקי כמה ממנו כבר נוצל.'),
    art(phase){
      const parcel=(x,y,w,h,value,color)=>rect(x,y,w,h,color,3)+rect(x+w*.42,y,w*.16,9,ink,1)
        +label(x+w/2,y+h-7,value,ink,15);
      return rect(12,58,165,8,dim)+rect(22,66,145,44,lilac,9)
        +parcel(19,17,73,41,first,mint)+(other?parcel(98,21,72,37,other,coral):'')
        +label(94,94,`${load} גרם`,ink)
        +label(245,20,'מותר בסך הכול')
        +show(phase,chip(245,43,112,phase?`${total} גרם`:`${cap} ק״ג`,gold)
          +label(245,80,'עוד אפשר',mint)+label(245,102,phase===2?`${answer} גרם`:'?',mint));
    }
  };
}

const estimates = [
  ['להצגה באו','צופות'],['נאספו למען הגורים','שקלים'],['בתחרות נאספו','בקבוקים'],
  ['האתר קיבל','תגובות'],['באתגר צעדנו','צעדים'],['הספרייה קיבלה','ספרים'],['באולם יש','מושבים']
];
const readings = [43,26,72,95,148,262,850,491,1440,2865,3500,7912];

function rounding(c,v){
  const [story,unit]=estimates[c];
  const step=(c===6||v<4)?10:v<8?100:1000;
  const delta=(v===3||v===6)?-step:step;
  const n=c===6?(v===2?18:32):readings[v]+delta*c;
  const precision=step===10?'לעשרת הקרובה':step===100?'למאה הקרובה':'לאלף הקרוב';
  const low=Math.floor(n/step)*step,high=low+step,mid=(low+high)/2;
  const answer=n<mid?low:high,tie=n===mid;
  const intro=`${story} ${n} ${unit}`;
  const position=45+(n-low)*230/step;
  return {
    question:`${intro}. איזה מספר נקבל אם נעגל ${precision}?`,
    answer,unit,
    hint:'מצאי את שתי השכנות העגולות ובדקי איזו קרובה יותר. בדיוק באמצע מעגלים למעלה.',
    work:tie?`${n} בדיוק באמצע בין ${low} ל־${high}. במקרה כזה נעגל למעלה ונקבל ${answer}.`:
      `המרחק מ־${low} הוא ${n-low} והמרחק מ־${high} הוא ${high-n}. לכן ${answer} קרוב יותר.`,
    equation:`${n} ≈ ${answer}`,
    trap:trap(answer===high?low:high,tie?'בשני הכיוונים אותו מרחק. כשיש שוויון בוחרים בשכן הגדול.':
      'בדקי כמה צעדים צריך לעשות בכל כיוון על הציר. לאיזה שכן תגיעי קודם?'),
    art(phase){
      return path('M45 65 H275',dim,5)+dot(45,65,6,pale)+dot(275,65,6,pale)
        +(phase===2&&answer===low?'':label(45,100,low))+(phase===2&&answer===high?'':label(275,100,high))
        +chip(position,18,64,n,gold)+path(`M${position} 31 V65`,gold)+dot(position,65,6,gold)
        +show(phase,phase?(tie?'':path('M160 50 V75',lilac,2))+label(160,100,mid,lilac)
        +(phase===2?dot(answer===low?45:275,65,9,mint)+chip(answer===low?45:275,95,76,answer):''):'');
    }
  };
}

const supplies = ['מדבקות','גולות','מעטפות','סוללות','סיכות','כוסות','גלויות'];
// Required quantity is a whole number of packs of either size. Some of
// the larger packs cost more per item and comparison must work both ways.
const bundles = [
  [6,2,5,3,6],[8,2,4,4,9],[10,2,5,5,11],[12,3,7,6,12],
  [12,3,9,4,13],[18,3,8,6,15],[20,4,9,5,12],[24,6,12,8,15],
  [30,5,11,6,14],[24,3,7,8,17],[36,6,16,9,22],[40,5,11,8,19]
];
function packs(c,v){
  const unit=supplies[c];
  const [needed,a,p,x,q]=c===6?[6,2,4,3,v===2?5:4]:bundles[v];
  // Vary the saving as well as the setting, keeping both choices competitive.
  const b=p+(c===6||p*x<q*a?0:c), y=q+(c===6||q*a<p*x?0:c);
  const countA=needed/a, countB=needed/x;
  const costA=countA*b, costB=countB*y, answer=Math.abs(costA-costB);
  const cost=Math.min(costA,costB);
  return {
    question:`צריך ${needed} ${unit}. מארז של ${a} עולה ${b} שקלים ושל ${x} עולה ${y} שקלים. כמה שקלים נחסוך בבחירת הסוג הזול לכמות כולה?`,
    answer,unit:'שקלים',
    hint:'חשבי כמה מארזים צריך מכל סוג בנפרד. השווי את שתי העלויות לאותה כמות.',
    work:`${countA} מארזים קטנים יעלו ${costA} שקלים. ${countB} גדולים יעלו ${costB} שקלים. ההפרש הוא ${answer} שקלים.`,
    equation:`${Math.max(costA,costB)} − ${cost} = ${answer}`,
    trap:cost===answer?trap(costA+costB,'בוחרות רק סוג אחד של מארז. חשבי את ההפרש בין המחירים.'):
      trap(cost,'זאת עלות הקנייה הזולה. מה ההפרש בין שתי הקניות?'),
    art(phase){
      const row=(y,size,price,count,sum,color)=>{
        const spacing=118/(phase?count:4);
        const bundle=offset=>rect(97+spacing*offset,y+3,spacing-3,30,color,3)
          +rect(97+spacing*offset+(spacing-3)*.42,y+3,(spacing-3)*.16,30,panel,0);
        return label(49,y+14,`${size} במארז`,color,14)+label(49,y+35,`${price} ₪`)
          +repeat(phase?count:1,bundle)
          +show(phase,chip(267,y+20,80,phase===2?`${sum} ₪`:phase?`${count} × ${price}`:'?',color));
      };
      const summary=phase===2?`חיסכון של ${answer} שקלים`:`נדרשות ${needed} ${unit}`;
      return label(160,16,summary,pale,15)+row(24,a,b,countA,costA,mint)+row(70,x,y,countB,costB,gold);
    }
  };
}
const products = ['יומן','צעיף','כדור','פנס','תרמיל','שעון','כובע'];
const coupons = [
  [40,25,15],[60,50,18],[80,25,25],[100,25,20],
  [60,10,8],[120,25,24],[70,20,12],[150,10,20],
  [80,15,15],[160,30,42],[200,35,75],[240,15,32]
];

function coupon(c,v){
  const [cost,rate,value]=c===6?[20,50,v===2?8:12]:coupons[v];
  const off=cost*rate/100;
  const flat=c===6?value:value+(value>off?c:-c);
  const best=Math.max(flat,off),answer=cost-best;
  return {
    question:`${products[c]} עולה ${cost} שקלים. אפשר לבחור הנחה אחת, ${numeric(rate+'%')} או ${flat} שקלים. מה המחיר הנמוך ביותר שנשלם?`,
    answer,unit:'שקלים',
    hint:'הפכי את האחוזים לשקלים מתוך המחיר המקורי. איזו הנחה תחסוך יותר?',
    work:`${numeric(rate+'%')} מהמחיר הם ${off} שקלים. ההנחה הגדולה היא ${best} שקלים, ולכן נשלם ${answer} שקלים.`,
    equation:`${cost} − ${best} = ${answer}`,
    trap:trap(cost-off-flat,'הורדת את שתי ההנחות יחד. אפשר להשתמש בקופון אחד בקנייה.'),
    art(phase){
      const tag=(x,title,value,color)=>{
        const bg=phase===2&&value!==best?'#a4b6ce':color;
        return rect(x,8,138,60,bg,9)
          +dot(x,38,7,ink)+dot(x+138,38,7,ink)
          +label(x+69,31,title,ink,17)+path(`M${x+16} 38 h106`,ink,1)
          +label(x+69,59,phase?`${value} שקלים`:'הנחה',ink,15);
      };
      return tag(13,rate+'%',off,mint)+tag(169,flat+' ₪',flat,gold)
        +show(phase,label(91,99,`מחיר ${cost} ₪`)
          +chip(223,94,138,phase===2?`נשלם ${answer} ₪`:'כמה נשלם?',lilac));
    }
  };
}

// The small examples are deliberately easier than the scored exercises.
// Reusing their diagrams keeps scale, amounts and spoken explanation aligned.
function mini(make,question,clue,first,second,actions){
  return n=>{
    const q=make(6,n);
    return {answer:q.answer,steps:[
      {body:question(n),equation:first(n),art:q.art(0),action:actions[0]},
      {body:clue(n),equation:second(n),art:q.art(1),action:actions[1]},
      {body:q.work,equation:q.equation,art:q.art(2)}
    ]};
  };
}
export const everydayDemos = {
  'd-elapsed':mini(elapsed,
    n=>`הטיול התחיל בחמש דקות אחרי שבע ונגמר ${5+n*5} דקות אחרי שבע. כמה דקות טיילנו?`,
    n=>`בין שני סימנים עוברות חמש דקות. התחילי בדקה החמישית וספרי עד דקה ${5+n*5}.`,
    n=>`5 + ? = ${5+n*5}`,n=>`${5+n*5} − 5 = ?`,['נספור קפיצות','נבדוק כמה עבר']),
  'd-depart':mini(depart,
    n=>`רצינו להגיע לנמל ${20+5*n} דקות אחרי עשר. הדרך אורכת עשר דקות. מתי נצא?`,
    n=>`נחזור אחורה עשר דקות מהיעד. כמה דקות נשארות בין עשר בדיוק לשעת היציאה?`,
    n=>`? + 10 = ${20+n*5}`,n=>`${20+n*5} − 10 = ?`,['נחזור אחורה','נמצא שעת יציאה']),
  'd-checkout':mini(checkout,
    n=>`בחרתי ${n} בננות בשני שקלים לבננה. שילמתי עשרה שקלים. כמה עודף אקבל?`,
    n=>`מחיר הבננות יחד הוא ${2*n} שקלים. כמה צריך להוסיף למחיר כדי לחזור לעשרה שקלים?`,
    n=>`${n} × 2 = ?`,n=>`${2*n} + ? = 10`,['נסכם את הקנייה','נחזיר עודף']),
  'd-saving':mini(saving,
    n=>`צבעים עולים ${4+2*n} שקלים. בקופה ארבעה שקלים. נוסיף שני שקלים בכל שבוע. כמה שבועות נחסוך?`,
    n=>`חסרים ${2*n} שקלים. כל משבצת ריקה היא עוד שבוע של חיסכון. ספרי את המשבצות.`,
    n=>`${4+2*n} − 4 = ?`,n=>`${2*n} ÷ 2 = ?`,['נמצא כמה חסר','נספור שבועות']),
  'd-refill':mini(refill,
    n=>`בכד ${100*n} מיליליטרים. כמה צריך להוסיף לליטר שלם?`,
    n=>`ליטר הוא אלף מיליליטרים. בין קו לקו יש מאה מיליליטרים. כמה חסרים?`,
    n=>`${n*100} + ?`,n=>`${n*100} + ? = 1000`,['נסמן ליטר','נמלא עד הקו']),
  'd-weight':mini(weight,
    n=>`בסל מותר לשים עד קילוגרם. שמנו ${100*n} גרם של פירות. כמה גרם עוד נוכל להוסיף?`,
    n=>`קילוגרם הוא אלף גרם. נתחיל באלף ונחסיר את משקל הפירות שכבר בסל.`,
    n=>`${100*n} + ?`,n=>`1000 − ${100*n} = ?`,['נעבור לגרמים','נבדוק את ההפרש']),
  'd-rounding':mini(rounding,
    n=>`באולם ${n===2?18:32} מושבים. כמה מושבים בערך, אם מעגלים לעשרת הקרובה?`,
    n=>`הסימון באמצע הוא ${n===2?15:35}. לאיזה קצה של הקטע המספר שלנו קרוב יותר?`,
    n=>n===2?'10 … 18 … 20':'30 … 32 … 40',n=>n===2?'10 … 15 … 18 … 20':'30 … 32 … 35 … 40',['נסמן את האמצע','נבחר שכן קרוב']),
  'd-packs':mini(packs,
    n=>`צריך שש גלויות. זוג עולה ארבעה שקלים ושלישייה עולה ${n===2?'חמישה':'ארבעה'} שקלים. כמה נחסוך אם נבחר בסוג הזול?`,
    n=>`שישה פריטים אפשר לארוז בשלושה זוגות או בשתי שלישיות. מה המחיר הכולל בכל דרך?`,
    ()=>'3 × 2 = 2 × 3',n=>`12 − (2 × ${n===2?5:4}) = ?`,['נארוז בשתי דרכים','נשווה מחירים']),
  'd-coupon':mini(coupon,
    n=>`כובע עולה עשרים שקלים. נבחר הנחה אחת, חצי מחיר או ${n===2?'שמונה':'שנים עשר'} שקלים. מה כדאי?`,
    n=>`חמישים אחוז הם חצי. נשווה עשרה שקלים להנחה השנייה ונוריד את הסכום הגדול יותר.`,
    ()=>'20 ÷ 2 = ?',n=>`10 ${n===2?'>':'<'} ${n===2?8:12}`,['נשווה קופונים','נבדוק כמה נשלם'])
};
