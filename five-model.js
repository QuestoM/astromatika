import { balanceInstrument } from './five-balance.js';

// Each generator makes a solvable integer model first, then describes it in context.
// The renderer, touch controls, feedback and assessment all read that same model.
const money = n => n + ' ₪';
const pair = (x, y) => '\u2066(' + x + ', ' + y + ')\u2069';
export { pair as coordinatePair };
export const starCount = n => n === 1 ? 'כוכב אחד' : n + ' כוכבים';
export const dotCount = n => n === 1 ? 'עיגול אחד' : n + ' עיגולים';
export const tileCount = n => n === 1 ? 'אריח אחד' : n + ' אריחים';

function randomFor(seed) {
  let state = seed >>> 0;
  return (min, max) => {
    state += 0x6D2B79F5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return min + ((t ^ t >>> 14) >>> 0) % (max - min + 1);
  };
}
const control = (key, label, min, max, value) => ({key, label, min, max, value});
const cap = (n, min, max) => Math.max(min, Math.min(max, n));
export function initialSettings(problem) {
  return Object.fromEntries(problem.controls.map(c => [c.key, c.value]));
}
export function cleanSettings(problem, raw) {
  return Object.fromEntries(problem.controls.map(c => {
    const n = raw?.[c.key];
    return [c.key, Number.isFinite(n) ? cap(Math.round(n), c.min, c.max) : c.value];
  }));
}
const shops = ['מועדון האופניים', 'שירות השליחויות', 'מועדון הרכיבה השכונתי'];
const graphSites = ['המתנ״ס', 'הספרייה', 'הקיוסק', 'בית הספר', 'הגינה'];
const scaleSites = ['שטיח לחדר', 'שלט ליריד', 'שולחן משחק'];
function randomPoint(rand, low, high) { return [rand(low, high), rand(low, high)]; }

function linear(level, rand, free) {
  const shop = shops[rand(0, shops.length-1)];
  const rate = rand(2, 6), base = rand(2, 10), dist = rand(2, 10);
  const g = { shop, rate, base, dist };
  if (level === 1 && !free) {
    // The familiar 6 + 2x = 4x pursuit is one member of this family.
    g.race = true;
    g.base = 0;
    g.otherRate = rand(1,rate-1);
    g.otherBase = (rate-g.otherRate)*dist;
    return {g, controls:[control('dist','זמן (שניות)',0,12,0)],
      prompt:'לסגולה יתרון של '+g.otherBase+' מ׳ ומהירות '+g.otherRate+' מ׳ בשנייה. הכתומה יוצאת מאפס במהירות '+rate+' מ׳ בשנייה. מתי תדביק אותה?',
      hint:'בדקי בכמה מטרים הכתומה מצמצמת את היתרון בכל שנייה. כמה פעמים ההפרש הזה נכנס ביתרון ההתחלתי?',
      solution:{dist}};
  }
  if (free || level === 2) {
    if(free){g.otherBase=rand(6,13);g.otherRate=rand(1,4);}
    g.x1 = rand(1, 3); g.x2 = rand(5, 9);
    g.y1 = base + rate*g.x1; g.y2 = base + rate*g.x2;
    return {
      g, controls:[control('base','מחיר פתיחה (₪)',0,12,free?base:0), control('rate','מחיר לק״מ (₪)',1,8,free?rate:1)],
      prompt: free ? 'בני את המחירון הכתום. השווי לקו הסגול הקבוע: '+g.otherBase+' ₪ פתיחה ועוד '+g.otherRate+' ₪ לק״מ. מתי מתחלפת הנסיעה המשתלמת?' :
        shop + ' איבד את המחירון. קבלות: ' + g.x1 + ' ק״מ ב־' + money(g.y1) + ', ו־' + g.x2 + ' ק״מ ב־' + money(g.y2) + '. שחזרי אותו.',
      hint:'ההפרש במחירים שייך לקילומטרים הנוספים. חלקי אותו בהפרש המרחקים כדי למצוא מחיר לקילומטר.',
      solution:{base,rate},
    };
  }
  const price = g.base+g.rate*dist;
  return {g, controls:[control('dist','מרחק (ק״מ)',0,12,0)],
    prompt: shop + ' גובה ' + money(base) + ' בהתחלה ועוד ' + money(rate) + ' לק״מ. באיזה מרחק יגיע החשבון ל־' + money(price) + '?',
    hint:'הפחיתי את מחיר הפתיחה מהסכום המבוקש. כמה תוספות לקילומטר נשארו?',
    solution:{dist}};
}

function balance(level, rand, free) {
  const mass = rand(2, 9);
  const rightBoxes = level===0 && !free ? 0 : rand(1, 3);
  const leftBoxes = rightBoxes + rand(1,3), leftUnits = rand(1, 7);
  const rightUnits = leftUnits + (leftBoxes-rightBoxes)*mass;
  const g={mass,leftBoxes,rightBoxes,leftUnits,rightUnits};
  if (level===2 && !free) {
    return {g, controls:[control('boxes','קופסאות מכל כף',0,rightBoxes,0),control('units','יחידות מכל כף',0,leftUnits,0)],
      prompt:'הכפות מאוזנות. הסירי משני הצדדים כמויות שוות עד שבשמאל יישארו רק קופסאות ובימין רק משקולות.',
      hint:'הסירי קודם את הקופסאות המשותפות לשתי הכפות, ואחר כך משקולות במסה הידועה שנותרה בשמאל.',
      solution:{boxes:rightBoxes,units:leftUnits}};
  }
  return {g, controls:[control('mass','מסה לכל קופסה (יח׳)',1,12,free?mass-1:1),
    ...(free?[control('weight','משקולות בכף הימנית',0,rightUnits+12,rightUnits)]:[])],
    prompt: free?'שני את המסה של כל קופסה ושני את המשקולות בכף הימנית. כמה דרכים תמצאי לאזן את הכפות?':
      'על כל קופסה מסומן x. המספר שעל המשקולת הוא המסה שלה ביחידות. איזו מסה תציבי בכל קופסה כדי לאזן את הכפות?',
    hint: level===0?'הורידי ממסת המשקולות שבימין את המסה הידועה שבשמאל. את מה שנשאר חלקי בין הקופסאות הזהות.':
      'דמייני שמסירים מכל כף אותו מספר קופסאות, ואז אותה כמות משקולות. מה נשאר?',
    solution:{mass,...(free?{weight:rightUnits}:{})}};
}

function graph(level, rand, free) {
  const site=graphSites[rand(0,graphSites.length-1)];
  const g={site};
  if (level===0 || free) {
    g.end=randomPoint(rand,-5,5);
    if(g.end[0]===0&&g.end[1]===0) g.end[1]=2;
    g.start=[0,0];
  } else if(level===1) {
    g.start=randomPoint(rand,-4,4); g.end=randomPoint(rand,-5,5);
    if(g.end[0]===g.start[0]) g.end[0]+=g.end[0]<5?1:-1;
    if(g.end[1]===g.start[1]) g.end[1]+=g.end[1]<5?1:-1;
    g.shift=g.end.map((v,i)=>v-g.start[i]);
  } else {
    g.end=randomPoint(rand,-2,2);
    const offset=[rand(1,3)*(rand(0,1)?1:-1),rand(1,3)*(rand(0,1)?1:-1)];
    g.start=g.end.map((v,i)=>v-offset[i]);g.far=g.end.map((v,i)=>v+offset[i]);
  }
  const [x,y]=g.end;
  const [initialX,initialY]=free?[0,0]:g.start;
  const dirs = g.shift && [Math.abs(g.shift[0])+' '+(g.shift[0]>0?'ימינה':'שמאלה'),
    Math.abs(g.shift[1])+' '+(g.shift[1]>0?'למעלה':'למטה')];
  return {g, controls:[control('x','אופקי X',-5,5,initialX),control('y','אנכי Y',-5,5,initialY)],
    prompt:free?'הזיזי את הסמן במפה או בצירים. איזה מספר משתנה כשנוסעים שמאלה בלי לעלות?':
      level===0?'החבילה מיועדת לתחנה בכתובת '+pair(x,y)+'. מקמי אותה. בכתובת קוראים קודם X ואחר כך Y.':
      level===1?'יוצאות מ'+site+' בכתובת '+pair(...g.start)+'. נעות '+dirs.join(' ואז ')+'. היכן נעצור?':
      'תחנות א׳ וב׳ בכתובות '+pair(...g.start)+' ו־'+pair(...g.far)+'. מצאי את נקודת המפגש שבדיוק באמצע הקטע.',
    hint:level===0?'המספר הראשון שייך לציר האופקי. מספר שלילי נמצא משמאל לאפס או מתחתיו.':
      level===1?'התחילי בכתובת של הנקודה הזהובה. כל משבצת ימינה מגדילה את X באחד, וכל משבצת למעלה מגדילה את Y באחד.':
      'מצאי את האמצע בין שני ערכי X, ואז בין שני ערכי Y. אפשר לספור משבצות משני הקצוות.',
    solution:{x,y}};
}

function scale(level, rand, free) {
  const w=rand(2,4),h=rand(2,4),k=rand(2,4),site=scaleSites[rand(0,2)];
  const g={w,h,k,site}, width=w*k,height=h*k;
  return {g, controls:[control('width','רוחב הדגם',1,18,w),control('height','גובה הדגם',1,18,h)],
    prompt:free?'בני מלבנים שונים. האם לשני מלבנים יכול להיות אותו שטח והיקף שונה?':
      'התכנית של '+site+' היא '+w+' יחידות לרוחב ו־'+h+' לגובה. '+
      (level===0?'הגדילי את שתי הצלעות פי '+k+'.':level===1?'בני דגם באותה צורה שהיקפו '+2*(width+height)+' יחידות.':
        'בני דגם באותה צורה ששטחו '+width*height+' יחידות ריבועיות.'),
    hint:level===0?'הכפילי את הרוחב ואת הגובה באותו גורם.':
      level===1?'חשבי את היקף התכנית הקטנה. פי כמה ההיקף המבוקש גדול ממנו? הגדילי את שתי הצלעות באותו גורם.':
      'הגדלה פי 2 של כל צלע מכפילה את השטח פי 4. הגדלה פי 3 מכפילה את השטח פי 9. השווי לשטח ההתחלתי.',
    solution:{width,height}};
}

const gcd=(a,b)=>b?gcd(b,a%b):a;
export function fraction(n,d) { const div=gcd(n,d);return d===div?String(n/div):(n/div)+'/'+(d/div); }
function chance(level, rand, free) {
  const n=rand(4,10),target=rand(1,n-1);
  const g={n,target};
  if (free || level===0) {
    return {g, controls:[control('star','כוכבים מתוך '+n,0,n,free?target:0)],
      prompt:free?'הרכיבי שק ושחקי בהגרלות עם החזרה. השווי בין סיכוי מחושב לבין התוצאות שקיבלת.':
        'בשק '+n+' אסימונים. קבעי את מספר הכוכבים כך שהסיכוי לשלוף כוכב יהיה '+fraction(target,n)+'.',
      hint:'מונה השבר סופר כוכבים, והמכנה סופר את כל האסימונים. אם המכנה קטן מגודל השק, אפשר להרחיב את השבר.',
      solution:{star:target}};
  }
  if(level===1){
    g.unitStar=rand(1,3);g.unitDot=rand(1,4);
    const m=rand(2,3),stars=g.unitStar*m,dots=g.unitDot*m;
    g.total=stars+dots;
    return {g,controls:[control('star','כוכבים בשק',0,g.total,0),control('dot','עיגולים בשק',0,g.total,1)],
      prompt:'בשק הדוגמה יש '+starCount(g.unitStar)+' וגם '+dotCount(g.unitDot)+'. בני שק של '+g.total+' אסימונים ובו אותו סיכוי לכוכב.',
      hint:'בררי פי כמה גדול השק החדש מהשק לדוגמה. גם מספר הכוכבים וגם מספר העיגולים צריכים לגדול באותו יחס.',
      solution:{star:stars,dot:dots}};
  }
  g.aN=rand(3,6);g.a=rand(1,g.aN-1);g.bN=rand(3,7);g.b=rand(1,g.bN-1);
  return {g, controls:[control('star','כוכבים בשק ב׳',0,g.bN,0)],
    prompt:'שולפות פעם אחת מכל שק. בשק א׳ יש '+starCount(g.a)+' מתוך '+g.aN+'. כווני את שק ב׳ כך שהסיכוי לשני כוכבים יהיה '+fraction(g.a*g.b,g.aN*g.bN)+'.',
    hint:'לכל תוצאה משק א׳ יש כמה אפשרויות משק ב׳. מכפלת מספרי הכוכבים מחולקת במכפלת גדלי השקים.',
    solution:{star:g.b}};
}

function growth(level, rand, free) {
  const n=rand(2,7),start=rand(1,5),step=rand(2,5),extra=rand(1,4);
  const offset=rand(0,3),g={n,start,step,extra,offset};
  return {g, controls:[control('n','שלב הבנייה',1,9,1),...(free?[control('extra','תוספת לרוחב',0,4,extra)]:[])],
    prompt:free?'בני חצר מאריחים. השווי בין שלבים מרובעים למלבנים שיש להם תוספת קבועה ברוחב.':
      level===0?'בשלב 1 יש '+tileCount(start)+'. מוסיפות '+step+' בכל שלב. באיזה שלב יהיו '+(start+(n-1)*step)+' אריחים?':
      level===1?'בשלב 1 אורך צלע הריבוע '+(1+offset)+'. בכל שלב מוסיפות שורה ועמודה. באיזה שלב יתווספו '+(2*(n+offset)-1)+' אריחים לעומת קודמו?':
      'גובה החצר שווה למספר השלב והרוחב גדול ממנו ב־'+extra+'. מצאי את השלב שבו '+n*(n+extra)+' אריחים.',
    hint:level===0?'בין השלב הראשון לשלב הנוכחי יש צעד אחד פחות ממספר השלב.':
      level===1?'כשהצלע החדשה באורך מסוים, התוספת היא שורה באורך הזה וטור קצר ממנה באחד, כדי לא לספור את הפינה פעמיים.':
      'גובה ורוחב גדלים יחד. הכפילי את מספר השלב במספר השלב ועוד תוספת הרוחב.',
    solution:{n,...(free?{extra}:{})}};
}

const makers={linear,balance,graph,scale,chance,growth};
export function makeFiveProblem(id, level, seed, free=false, variant='default') {
  if(!Object.hasOwn(makers,id)||!Number.isInteger(level)||level<0||level>2) throw new RangeError('Unknown math lab or level');
  if(id==='linear'&&free&&variant==='race'){
    const trial=makers.linear(1,randomFor(seed),false);
    const {g}=trial;
    return {...trial,id,level:1,seed:seed>>>0,free:true,variant,
      prompt:'הכתומה רצה '+g.rate+' מ׳ בשנייה והסגולה '+g.otherRate+'. הזיזי את היתרון ההתחלתי של הסגולה ואת הזמן. מתי הרצות נפגשות?',
      controls:[...trial.controls,control('lead','יתרון לסגולה (מ׳)',0,Math.max(20,g.otherBase),g.otherBase)]};
  }
  return {id, level, seed:seed>>>0, free, ...makers[id](level,randomFor(seed),free)};
}
// The map's equation is one more move along a single axis, from the address she
// found. It has to end inside the map, where the arrow can be drawn. At the
// second level it is the way back to the station she set out from.
export function mapMove(p) {
  const axis=p.seed%2,from=p.g.end[axis],by=2+p.seed%3;
  return {axis,step:p.level===1?-p.g.shift[axis]:from+by>5?-by:by};
}
export function problemSignature(p) {
  // Items in one flight should require different solutions/observations, even when their context differs.
  if(p.id==='balance' && p.level===2) return [p.g.rightBoxes,p.g.leftUnits].join('/');
  return JSON.stringify(p.solution);
}
// How much there is to build or count: a larger model asks for more, and so
// does a negative address on the map.
const load=p=>Object.values(p.solution).reduce((sum,n)=>sum+Math.abs(n)+(n<0?3:0),0);
// The number that the equation of a task asks for.
export function unknownOf({id,level,seed,g,solution}) {
  switch(id) {
    case 'linear': return level===2?g.rate:g.dist;
    case 'balance': return g.mass;
    case 'graph': return g.end[seed%2];
    case 'scale': return g.k;
    case 'chance': return level===2?g.b:solution.star;
    default: return g.n;
  }
}
const sameAnswer=(a,b)=>unknownOf(a)===unknownOf(b)||
  a.id==='growth'&&a.level===1&&a.g.n+a.g.offset===b.g.n+b.g.offset;
// Three tasks never share a solution. While the draw allows it, their equations
// ask for three different numbers too, so an answer cannot simply be carried
// over. A flight opens with its lightest task. The seeds are saved in this
// order, so a flight that has already started stays as it was.
export function seedsForFlight(id,level,entropy=()=>crypto.getRandomValues(new Uint32Array(1))[0]) {
  const tasks=[];
  let drawn=0;
  while(tasks.length<3) {
    const p=makeFiveProblem(id,level,(entropy()+drawn++)>>>0);
    if(tasks.some(old=>problemSignature(old)===problemSignature(p)||drawn<90&&sameAnswer(old,p)))continue;
    tasks.push(p);
  }
  return tasks.sort((a,b)=>load(a)-load(b)).map(p=>p.seed);
}

// Keep the seed as the only source of the task. Only newly started
// introductory lessons use this order, so saved experiments never change.
export function firstBalanceSeeds(entropy=()=>crypto.getRandomValues(new Uint32Array(1))[0]) {
  const used=new Set();
  return [1,2,3].map(boxes=>{
    const start=entropy()>>>0;
    for(let i=0; ;i++){
      // Deterministic fallback even for a fixed entropy source.
      const seed=i<256?(start+i)>>>0:i-256;
      const {g}=makeFiveProblem('balance',0,seed);
      if(g.leftBoxes!==boxes||used.has(g.mass))continue;
      if(boxes===1&&(g.leftUnits>3||g.mass>5))continue;
      used.add(g.mass);
      return seed;
    }
  });
}

export function readFive(p, raw) {
  const s=cleanSettings(p,raw),g=p.g;
  const matched=Object.entries(p.solution).every(([k,v])=>s[k]===v);
  let reading='', result={}, explanation='', description;
  switch(p.id) {
    case 'linear': {
      const configure=!g.race&&(p.free||p.level===2);
      const f=configure?s.base:g.base, r=configure?s.rate:g.rate, d=configure?g.x2:s.dist;
      const value=f+r*d, head=s.lead??g.otherBase;
      result={f,r,d,value,head, x1:g.x1, x2:g.x2, first:configure?f+r*g.x1:0, second:configure?f+r*g.x2:0,
        other:g.otherRate!==undefined?head+g.otherRate*d:null};
      reading=configure?g.x1+' ק״מ: '+money(result.first)+'   ·   '+g.x2+' ק״מ: '+money(result.second):
        g.race?'כתומה '+value+' מ׳   ·   סגולה '+result.other+' מ׳':'מחיר הנסיעה '+money(value);
      explanation=configure?'הפער בין הקבלות מחולק בהפרש המרחקים נותן '+g.rate+' ₪ לק״מ. לאחר הפחתת התשלום לקילומטרים נשארים '+g.base+' ₪ לפתיחה.':
        p.level===0?'מחיר הפתיחה '+g.base+' ועוד '+g.dist+' פעמים '+g.rate+' שווה '+(g.base+g.rate*g.dist)+' ₪.':
        'כעבור '+g.dist+' שניות שתיהן ב־'+g.rate*g.dist+' מטרים. אחר כך הכתומה המהירה יותר תחלוף על פני הסגולה.';
      break;
    }
    case 'balance': {
      const view=balanceInstrument(p,s);
      result=view.result; reading=view.reading;
      description=view.description;
      explanation=result.stage==='cancel'
        ? 'המחוונים מסירים משתי הכפות כמות זהה. כך נשמר האיזון. עכשיו על הכפות · '+reading+'.'
        : 'המחוון מציב מסה של '+result.m+' בכל קופסה. יחד עם המשקולות, סך המסה הוא '+result.l+' בשמאל ו־'+result.r+' בימין.';
      break;
    }
    case 'graph': {
      result={x:s.x,y:s.y};
      reading='כתובת הסמן '+pair(s.x,s.y);
      explanation=p.level===2?'באמצע בין הכתובות, ממוצע ערכי X הוא '+g.end[0]+' וממוצע ערכי Y הוא '+g.end[1]+'.':
        p.level===1?'התחלנו ב־'+pair(...g.start)+' וההזזה '+pair(...g.shift)+' הובילה ל־'+pair(...g.end)+'.':
        'המספר הראשון מציין את המקום לרוחב, והשני את המקום לגובה. הכתובת שקיבלנו היא '+pair(...g.end)+'.';
      break;
    }
    case 'scale': {
      const w=s.width,h=s.height,area=w*h,perimeter=2*(w+h);
      result={w,h,area,perimeter,similar:w*g.h===h*g.w};
      reading='שטח '+area+' יח׳²   ·   היקף '+perimeter+' יח׳';
      explanation='כל צלע גדלה פי '+g.k+'. ההיקף גדל פי '+g.k+' והשטח גדל פי '+g.k*g.k+' כי גם הרוחב וגם הגובה הוכפלו.';
      break;
    }
    case 'chance': {
      const dual=!p.free&&p.level===2;
      const total=dual?g.bN:p.level===1&&!p.free?s.star+s.dot:g.n;
      const good=dual?s.star*g.a:s.star,all=dual?total*g.aN:total;
      result={dual,total,star:s.star,good,all};
      reading=total===0?'השק ריק. הוסיפי אסימון כדי להגריל.':(dual?'סיכוי לשני כוכבים ':'סיכוי לכוכב ')+fraction(good,all)+'   ·   '+(total===1?'אסימון אחד':total+' אסימונים')+(dual?' בשק ב׳':' בשק');
      explanation=dual?'בחירה מכל שק יוצרת '+(g.aN*g.bN)+' זוגות שווי סיכוי. ב־'+(g.a*g.b)+' מהם נבחר כוכב בשני השקים.':
        p.level===1?'היחס בין הכוכבים לכלל האסימונים נשאר '+fraction(g.unitStar,g.unitStar+g.unitDot)+', גם לאחר שהגדלנו את השק.':
        'בשק יש '+starCount(g.target)+' מתוך '+g.n+' אסימונים. הסיכוי לכוכב הוא '+fraction(g.target,g.n)+'. בהגרלה יחידה כל אחת מהתוצאות עדיין אפשרית.';
      break;
    }
    case 'growth': {
      const n=s.n,k=s.extra??g.extra,rect=p.free||p.level===2;
      const side=n+g.offset;
      const total=rect?n*(n+k):p.level===0?g.start+(n-1)*g.step:side*side;
      const added=rect?2*n+k-1:p.level===0?g.step:2*side-1;
      result={n,k,side,total,added,rect};
      reading='בשלב '+n+': '+tileCount(total)+(n===1?'':'   ·   נוספו '+added);
      explanation=p.level===0?'מתחילות ב־'+g.start+' ומוסיפות '+g.step+' בכל מעבר. לשלב '+g.n+' עשינו '+(g.n===2?'מעבר אחד':(g.n-1)+' מעברים')+'.':
        p.level===1?'בשלב '+g.n+' הצלע באורך '+(g.n+g.offset)+'. למסגרת החדשה שורה של '+(g.n+g.offset)+' ועמודה חדשה באורך '+(g.n+g.offset-1)+', יחד '+(2*(g.n+g.offset)-1)+' אריחים.':
        'בשלב '+g.n+' לחצר יש '+g.n+' שורות של '+(g.n+g.extra)+' אריחים. המכפלה היא '+g.n*(g.n+g.extra)+'.';
      break;
    }
  }
  return {s,result,reading,explanation,correct:matched&&!p.free, ...(description ? {description} : {})};
}

export function sampleBag(p,raw,repetitions,random=Math.random) {
  const {result:r}=readFive(p,raw);
  if(p.id!=='chance'||!r.total) return null;
  let wins=0;
  for(let i=0;i<repetitions;i++){
    const first=random()<r.star/r.total;
    const other=r.dual?random()<p.g.a/p.g.aN:true;
    if(first&&other) wins++;
  }
  return {draws:repetitions,wins};
}
