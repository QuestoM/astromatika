// Each row has six story contexts. Variant selects measurements, never the
// position of an answer. Keep indices stable so a saved exercise can be replayed.
export const space = [
  {
    id:'s-rectangle', title:'היקף ושטח',
    intro:'כמה סרט צריך למסגרת וכמה נייר צריך לתמונה? בהיקף הולכות מסביב. בשטח סופרות ריבועים בפנים.',
    make:(context, variant) => rectangle(context, variant)
  },
  {
    id:'s-cutouts', title:'צורות בחלקים',
    intro:'איך מודדות קיר עם חלון? דמייני לרגע שהקיר שלם. עכשיו אפשר להוריד את שטח החלון.',
    make:(context, variant) => cutouts(context, variant)
  },
  {
    id:'s-triangle', title:'שטח משולש',
    intro:'גזרי בדמיון מלבן באלכסון. כל משולש מקבל חצי מהשטח. נסי לגלות איפה הבסיס והגובה שלו.',
    make:(context, variant) => triangle(context, variant)
  },
  {
    id:'s-turns', title:'פניות וזוויות',
    intro:'כמה עוד צריך להסתובב? בסיבוב מלא יש שלוש מאות ושישים מעלות. חפשי איזה חלק כבר עברת.',
    make:(context, variant) => turns(context, variant)
  },
  {
    id:'s-grid', title:'הזזות ושיקופים',
    intro:'ימינה מספר הטור גדל. למעלה מספר השורה גדל. איפה יופיע כוכב שנשקף במראה?',
    make:(context, variant) => grid(context, variant)
  },
  {
    id:'s-circle', title:'מעגל ועיגול',
    intro:'הרדיוס מגיע מהמרכז לשפה. הקוטר חוצה את כל העיגול דרך המרכז. מה נמדוד אם נגלגל חישוק?',
    make:(context, variant) => circle(context, variant)
  },
  {
    id:'s-enlarge', title:'הגדלה והקטנה',
    intro:'הגדלנו תמונה פי שניים. מספר המשבצות בכל שורה הוכפל וגם מספר השורות הוכפל. ומה קרה לשטח?',
    make:(context, variant) => enlarge(context, variant)
  },
  {
    id:'s-layers', title:'נפח בשכבות',
    intro:'כמה קוביות מסתתרות בתיבה? ספרי כמה נכנסות בקומה אחת. עכשיו דמייני את הקומות זו על זו.',
    make:(context, variant) => layers(context, variant)
  },
  {
    id:'s-capacity', title:'נפח וקיבולת',
    intro:'האם כל המיץ ייכנס לקנקן? בליטר יש אלף מיליליטרים. נשווה כמויות כששתיהן באותה יחידה.',
    make:(context, variant) => capacity(context, variant)
  }
];

// Independent factories share a physical scale for the givens and overlays.
const mint = '#71ead1', gold = '#ffcb71', sky = '#e2efff', pink = '#f690b0', lavender = '#aeafff';
const night = '#112740', blue = '#385877', shade = '#1c3956';
const cm = 'ס״מ', cm2 = 'סמ״ר', cm3 = 'סמ״ק', m = 'מטרים', m2 = 'מ״ר', deg = 'מעלות', ml = 'מ״ל', litres = 'ליטרים';
const dims = (w,h) => '\u2066' + w + ' × ' + h + '\u2069';
const fix = x => Math.round(x*100)/100;
const rect = (x,y,w,h,fill,stroke='none',r=0,opacity=1) =>
  `<rect x="${fix(x)}" y="${fix(y)}" width="${fix(w)}" height="${fix(h)}" rx="${r}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="1.8"/>`;
const path = (d,color=sky,width=2,fill='none',dashed=false) =>
  `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}"${dashed?' stroke-dasharray="4 4"':''}/>`;
const line = (x,y,a,b,color=sky,width=2,dashed=false) => path(`M${fix(x)} ${fix(y)}L${fix(a)} ${fix(b)}`,color,width,'none',dashed);
const dot = (x,y,r,fill,stroke='none') =>
  `<circle cx="${fix(x)}" cy="${fix(y)}" r="${fix(r)}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const text = (x,y,value,fill=sky,size=15) =>
  `<text x="${fix(x)}" y="${fix(y)}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${fill}" direction="${/[א-ת]/.test(value)?'rtl':'ltr'}">${value}</text>`;
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const ink = content => '<g class="pr-ink">' + content + '</g>';
const pairs = (n,fn) => repeat(n+1,fn);

// A consistent right-hand key names the unknown. An intermediate image shows
// one action, and only the completed drawing contains the answer.
function task(question,answer,unit,hint,work,expression,value,why,focus,guide,paint) {
  return {question,answer,unit,hint,work,equation:expression+' = '+answer,trap:{value,why},
    art(step=0) {
      const done = step===2, color = done ? mint : gold;
      const badge = rect(209,36,104,38,shade,color,13) +
        text(261,61,done?answer:step===1?guide:'?',color,step===1 && guide.length>=8 ? 14 : 17);
      return '<g stroke-linecap="round" stroke-linejoin="round">' + paint(step) +
        line(201,12,201,104,blue,1.5) + text(261,24,focus,sky,14) +
        (step?ink(badge):badge) + text(261,96,unit,sky,14) + '</g>';
    }
  };
}
function fitBox(w,h,wide=144,tall=80) {
  const u = Math.min(wide/w,tall/h);
  return {x:106-w*u/2,y:62-h*u/2,W:w*u,H:h*u,s:u};
}
function lattice(x,y,W,H,columns,rows) {
  return repeat(columns-1,i=>line(x+(i+1)*W/columns,y,x+(i+1)*W/columns,y+H,blue,1)) +
    repeat(rows-1,i=>line(x,y+(i+1)*H/rows,x+W,y+(i+1)*H/rows,blue,1));
}
function measure(x,y,W,H,a,b) {
  return text(x+W/2,y-6,a,gold) + text(x-15,y+H/2+5,b,mint);
}

const boards = [[5,3],[6,4],[7,3],[7,4],[8,5],[9,4],[9,6],[10,5],[11,6],[12,7],[13,5],[14,8]];
export function rectangleDimensions(variant) {
  return [...boards[variant]];
}

function rectangle(c,v) {
  const [w,h] = boards[v], p = 2*(w+h), a = w*h;
  const art = step => {
    const joined = c===5;
    const {x,y,W,H,s} = fitBox(joined?2*w:w,h,144,76);
    const r = x+W, b = y+H;
    let scene = rect(x,y,W,H,shade,sky) + measure(x,y,joined?W/2:W,H,w,step!==2 && [3,4].includes(c)?'?':h);
    if (joined) scene += line(106,y,106,b,lavender,2,true) + text(106+W/4,y-6,w,gold);
    if (c===1 || c===3) {
      if (c===1 || step===2) scene += lattice(x,y,W,H,w,h);
      if (step) scene += ink(rect(x,y,W,step===2?H:s,mint,mint,0,.2));
    } else if (step) {
      scene += ink(line(x,y,r,y,gold,4) + line(x,b,r,b,gold,4) +
        (step===2 || c===0 ? line(x,y,x,b,mint,4)+line(r,y,r,b,mint,4) : ''));
    }
    if (c===2) scene += line(106-s,b,106+s,b,night,6) + line(106-s,b,106+s,b,pink,2,true) + text(106,b+14,2,pink,13);
    if (c===3 || c===4) scene += rect(77,50,58,24,night,'none',8)+text(106,67,c===3?a:p);
    return scene;
  };
  switch(c) {
    case 0: return task(`לכרטיס ברכה מלבני אורך ${w} ס״מ ורוחב ${h} ס״מ. כמה ס״מ סרט יקיפו אותו פעם אחת בלי חפיפה?`,
      p,cm,'התחילי בפינה אחת. אילו צלעות תפגשי בדרך חזרה אליה?',
      `לאורך שתי צלעות עובר סרט באורך ${w} ס״מ לכל צלע. בשתיים האחרות עוברים עוד ${2*h} ס״מ יחד.`,
      `2 × (${w} + ${h})`,w+h,'האורך והרוחב מביאים אותך לפינה הנגדית. נשארה הדרך חזרה.','אורך הסרט','שני זוגות',art);
    case 1: return task(`שטיח המשחקים מלבני, ${w} מטרים על ${h} מטרים. כמה ריבועים של מטר על מטר יכסו אותו בדיוק?`,
      a,'ריבועים','החליקי אצבע לאורך שורה אחת. כמה שורות כמוה ממלאות את השטיח?',
      `השטיח מורכב מ־${h} שורות. בכל שורה נכנסים ${w} ריבועים ששטח כל אחד מהם מטר רבוע.`,
      `${w} × ${h}`,p,'זה אורך המסלול מסביב לשטיח. כאן נחוצות גם המשבצות שבאמצע.','כיסוי השטיח','שורה אחת',art);
    case 2: return task(`גינת התבלינים מלבנית, ${w} על ${h} מטרים. משאירות פתח של 2 מטרים בכניסה. כמה מטרים של גדר צריך?`,
      p-2,m,'חשבי כמה גדר צריך אילו הכניסה הייתה סגורה. איפה הגדר נעצרת?',
      `אורך הגבול כולו ${p} מטרים. בפתח משאירות מעבר רחב לעגלות, ולכן מפחיתות שני מטרים.`,
      `2 × (${w} + ${h}) − 2`,p,'גדר באורך הזה תסגור גם את הכניסה לגינה.','אורך הגדר','בלי הפתח',art);
    case 3: return task(`רצפת חדר הקומיקס מלבנית. שטחה ${a} מ״ר ואורכה ${w} מטרים. מה רוחב החדר במטרים?`,
      h,m,'דמייני מרצפות של מטר על מטר. חלקי את כולן לשורות באורך הנתון.',
      `בכל שורה יש מקום ל־${w} מרצפות. מ־${a} מרצפות מתקבלות ${h} שורות ברוחב מטר כל אחת.`,
      `${a} ÷ ${w}`,a-w,'חיסור האורך מסיר רק שורת מרצפות אחת. צריך לספור כמה שורות נכנסות.','רוחב החדר','כמה שורות?',art);
    case 4: return task(`חוט באורך ${p} ס״מ מקיף בדיוק תמונה מלבנית של קפלר. אורכה ${w} ס״מ. מה רוחבה בס״מ?`,
      h,cm,'לכי לאורך המסגרת מפינה לפינה הנגדית. בדרך עברת על צלע ארוכה ועל צלע קצרה.',
      `חצי מהחוט הוא ${p/2} ס״מ. אחרי שמקצים ${w} ס״מ לאורך, מה שנותר הוא הרוחב.`,
      `${p} ÷ 2 − ${w}`,p-2*w,'אחרי שמפחיתים את שתי הצלעות הארוכות נשאר החוט לשתי הצלעות הקצרות.','רוחב התמונה','חצי היקף',art);
    case 5: return task(`מצמידות שני מלבנים זהים בגודל ${dims(w,h)} ס״מ לאורך צלע של ${h} ס״מ. מה ההיקף החיצוני בס״מ?`,
      4*w+2*h,cm,'עברִי על המסגרת מבחוץ. מה קרה לשתי הצלעות שנצמדו?',
      `למלבן החדש שתי צלעות באורך ${2*w} ס״מ ושתי צלעות באורך ${h} ס״מ. קו החיבור נמצא בפנים.`,
      `4 × ${w} + 2 × ${h}`,2*p,'סכום שני ההיקפים כולל פעמיים את קו החיבור שבאמצע.','מסגרת משותפת','רק בחוץ',art);
  }
}

// Every cut has positive width and height, with room to spare for two cuts.
function cutouts(c,v) {
  const w = 10+v%6, h = 7+Math.floor(v/6)*2, a = 3+v%2, b = 2+v%3, t = 1+v%2;
  const all = w*h, part = a*b, inner = (w-2*t)*(h-2*t), p = 2*(w+h);
  const art = step => {
    const plus = c===2, corner = c===0 || c===5;
    const {x,y,W,H,s} = fitBox(w,plus?h+b:h,134,70);
    const Y = plus ? y+b*s : y, r=x+W, base=h*s, A=a*s, B=b*s;
    let scene = rect(x,Y,W,base,step===2 && c!==5?'#255454':shade,sky) +
      text(106,y+H+15,w,gold) + text(x-14,Y+base*.6+5,h,mint);
    const hole = (X,Z) => rect(X,Z,A,B,step===2?'#592c48':night,pink) +
      text(X+A/2,Z-4,a,pink,13) + text(X+A+10,Z+B/2+4,b,pink,13);
    if (c===1) {
      const X=x+(W-A)/2, Z=y+(H-B)/2;
      scene += hole(X,Z);
      if (step) scene += ink(line(X,Z,X+A,Z+B,pink));
    } else if (plus) {
      scene += rect(r-A,y,A,B,step===2?'#235a5b':shade,mint) + text(r-A/2,y-5,a,mint,14) + text(r+12,y+B/2+5,b,mint,14);
      if (step) scene += ink(line(r-A,Y,r,Y,gold,2,true));
    } else if (c===3) {
      const T=t*s;
      scene += rect(x+T,y+T,W-2*T,H-2*T,night,mint) + line(106,y,106,y+T,pink,4) + text(106,y-5,t,pink,13);
      if (step) scene += ink(line(r-T,60,r,60,pink,4) + line(x,60,x+T,60,pink,4) + line(106,y+H-T,106,y+H,pink,4));
      if (step===2) scene += text(106,67,(w-2*t)+' × '+(h-2*t),mint,14);
    } else {
      const cut = (X,side) => rect(X-1,y-1,A+2,B+2,night) +
        path(`M${X+(side?0:A)} ${y}v${B}h${side?A:-A}`,pink,2.5) +
        text(X+A/2,y-4,a,pink,13) + text(X+(side?A+10:-10),y+B/2+4,b,pink,13);
      scene += cut(r-A,true) + (corner?'':cut(x,false));
      if (step) scene += ink(line(r-A,y,r,y,gold,2,true) + line(r,y,r,y+B,mint,2,true) +
        (corner?'':line(x,y,x+A,y,gold,2,true)+line(x,y,x,y+B,mint,2,true)));
      if (step===2 && c===5) scene += ink(line(r-A,y+B,r,y+B,gold,4) + line(r-A,y,r-A,y+B,mint,4));
    }
    if (step===2 && c!==5) scene += ink(line(x,y+H,r,y+H,mint,3));
    return scene;
  };
  switch(c) {
    case 0: return task(`משלט מלבני של ${dims(w,h)} ס״מ גזרנו בפינה מלבן של ${dims(a,b)} ס״מ בשביל אטב. כמה סמ״ר נשארו לציור?`,
      all-part,cm2,'השלימי בדמיון את הפינה. איזה חלק מהשלט השלם צריך להוריד?',
      `לפני הגזירה היו ${all} סנטימטרים רבועים. האטב תפס מלבן של ${part} סנטימטרים רבועים בפינה.`,
      `${w} × ${h} − ${a} × ${b}`,all,'זה השטח המקורי. בדקי כמה משבצות נעלמו עם הפינה.','לציור','פחות פינה',art);
    case 1: return task(`בקיר תפאורה בגודל ${dims(w,h)} מטרים פתחו חלון מלבני של ${dims(a,b)} מטרים. כמה מ״ר צבעו כשצבעו צד אחד?`,
      all-part,m2,'את החלון משאירות פתוח כדי שיראו את ההצגה. כמה שטח הוא תופס?',
      `על פני הקיר יש ${all} מטרים רבועים. הפתח באמצע חוסך צביעה של ${part} מטרים רבועים.`,
      `${w} × ${h} − ${a} × ${b}`,all+part,'הפתח נכלל בקיר השלם. הצבע נשאר מסביבו.','שטח לצביעה','פחות חלון',art);
    case 2: return task(`בבמה מלבנית של ${dims(w,h)} מטרים חיברו בצד שלוחה של ${dims(a,b)} מטרים בלי חפיפה. מה השטח הכולל במ״ר?`,
      all+part,m2,'עצרי בקו החיבור. מה שטח הבמה ומה שטח השלוחה?',
      `לבמה יש ${all} מטרים רבועים. השלוחה מוסיפה ${part} מטרים רבועים בלי לכסות חלק מהבמה.`,
      `${w} × ${h} + ${a} × ${b}`,w*(h+b),'השלוחה מכסה רק חלק מרוחב הבמה. שאר השורה נשארת בחוץ.','שטח הבמה','שני מלבנים',art);
    case 3: return task(`על דף מלבני של ${dims(w,h)} ס״מ מציירות מסגרת פנימית ברוחב ${t} ס״מ מכל צד. כמה סמ״ר נשארו בפנים?`,
      inner,cm2,'המסגרת נוגסת בכל מידה פעמיים. פעם מכל קצה.',
      `משאירות שוליים מימין ומשמאל, מלמטה ומלמעלה. בפנים נותר מלבן של ${dims(w-2*t,h-2*t)} ס״מ.`,
      `(${w} − ${2*t}) × (${h} − ${2*t})`,(w-t)*(h-t),'בדקי גם את השוליים בצד הנגדי של הדף.','בתוך המסגרת','משני צדדים',art);
    case 4: return task(`משטיח מלבני בגודל ${dims(w,h)} מטרים גזרו שתי פינות, כל אחת ${dims(a,b)} מטרים. כמה מ״ר נשארו?`,
      all-2*part,m2,'מצאי את שטח הפינה הראשונה. כמה פינות כאלה נגרעו מהשטיח?',
      `כל פינה תפסה ${part} מטרים רבועים. משתיהן יחד נגרעו ${2*part} מטרים רבועים מתוך ${all}.`,
      `${all} − 2 × ${part}`,all-part,'הורדת שטח של פינה אחת. שימי לב גם לפינה השנייה.','שטח השטיח','שתי פינות',art);
    case 5: return task(`מלוח מלבני של ${dims(w,h)} ס״מ הוציאו בפינה מלבן של ${dims(a,b)} ס״מ. מה היקף הצורה שנשארה בס״מ?`,
      p,cm,'השווי את שתי הצלעות שנעלמו בפינה לשתי הצלעות החדשות שמולן.',
      `בפינה איבדנו ${a} ס״מ ועוד ${b} ס״מ וקיבלנו בדיוק אותם אורכים פנימה. ההיקף נשמר!`,
      `2 × (${w} + ${h})`,p-a-b,'נכון שנעלמו שני קטעים, אבל נחשפו גם שני קטעים חדשים.','היקף הלוח','מה התחלף?',art);
  }
}

const flags = [[6,4],[8,5],[8,6],[9,6],[10,6],[10,7],[10,8],[12,5],[12,7],[12,8],[14,8],[16,10]];
function triangle(c,v) {
  const [w,h] = flags[v], a = w*h/2;
  const art = step => flagArt(c,w,h,a,step);
  switch(c) {
    case 0: return task(`גזרת מלבן בד באורך ${w} ס״מ וברוחב ${h} ס״מ לאורך אלכסון. מה שטח דגלון משולש אחד בסמ״ר?`,
      a,cm2,'האלכסון מחבר שתי פינות נגדיות. נסי להניח בדמיון דגלון אחד על השני.',
      `שטח הבד כולו ${2*a} סנטימטרים רבועים. שני הדגלונים מתאימים בדיוק זה לזה, לכן כל אחד מקבל חצי.`,
      `${w} × ${h} ÷ 2`,2*a,'זה השטח של שני הדגלונים יחד. כמה ממנו צריך לדגלון אחד?','שטח דגלון','חצי מלבן',art);
    case 1: return task(`מפרש משולש מבד עומד על בסיס של ${w} מטרים. הגובה המאונך לבסיס הוא ${h} מטרים. מה שטחו במ״ר?`,
      a,m2,'הקיפי את המפרש במלבן באותו גובה ובאותו רוחב. התבונני בשני חלקיו.',
      `הגובה מחלק את המפרש לשני משולשים. כל אחד מכסה חצי מהמלבן שלו. יחד הם חצי מתוך ${2*a} מ״ר.`,
      `${w} × ${h} ÷ 2`,2*a,'המלבן המקיף את המפרש כולל גם שתי פינות של שמיים.','שטח המפרש','צרי מלבן',art);
    case 2: return task(`בבית בובות יש מדף משולש. אורכי הצלעות הניצבות הם ${w} ס״מ ו־${h} ס״מ. כמה סמ״ר יש על המדף?`,
      a,cm2,'בחרי אחת הצלעות הניצבות כבסיס. איזו צלע פוגשת אותה בזווית ישרה?',
      'במשולש ישר זווית הניצבים משמשים בסיס וגובה. עוד מדף זהה ישלים איתו מלבן.',
      `${h} × ${w} ÷ 2`,2*a,'אפשר להצמיד למדף עוד מדף זהה ולמלא את כל המלבן.','שטח המדף','פינה ישרה',art);
    case 3: return task(`שטח חלון משולש בחזית המוזיאון הוא ${a} מ״ר. אורך הבסיס ${w} מטרים. מה גובה החלון במטרים?`,
      h,m,'הכפילי את השטח כדי לחזור למלבן דמיוני עם אותו בסיס וגובה.',
      `במלבן ששטחו ${2*a} מ״ר נדרשות ${h} שורות באורך ${w} מטרים. זה גם גובה המשולש במטרים.`,
      `2 × ${a} ÷ ${w}`,h/2,'השטח הנתון תופס רק חצי מהמלבן שמשמש לחישוב הגובה.','גובה החלון','שטח כפול',art);
    case 4: return task(`גובה פרוסת אבטיח משולשת בציור הוא ${h} ס״מ. שטחה ${a} סמ״ר. מה אורך הקליפה הישרה שבבסיס בס״מ?`,
      w,cm,'בדקי מה רוחבו של מלבן באותו גובה ששטחו כפול.',
      `למלבן המתאים שטח של ${2*a} סמ״ר וגובה של ${h} ס״מ. רוחבו הוא אורך בסיס המשולש.`,
      `2 × ${a} ÷ ${h}`,w/2,'חלוקת שטח המשולש בגובה נותנת רק חצי מאורך הקליפה.','אורך הבסיס','שטח כפול',art);
    case 5: return task(`לשבשבת 3 כנפיים משולשות מבד. לכל כנף בסיס ${w} ס״מ וגובה ${h} ס״מ. כמה סמ״ר בד צריך לשלושתן?`,
      3*a,cm2,'חשבי כמה בד צריך לכנף משולשת אחת לפני שתספרי את שאר הכנפיים.',
      `לכל כנף דרוש חצי ממלבן של ${2*a} סמ״ר, כלומר ${a} סמ״ר. לשבשבת דרושות שלוש כנפיים כאלה.`,
      `3 × ${w} × ${h} ÷ 2`,a,'הכנת כנף אחת. כמה כנפיים עוד חסרות לשבשבת?','כל הכנפיים','כנף אחת',art);
  }
}

function turns(c,v) {
  const alpha = 15+5*v, beta = 45+5*(v%6), slices = [3,4,5,6,8,9,10,12,15,18,20,24][v];
  const art = step => turnsArt(c,alpha,beta,slices,step);
  switch(c) {
    case 0: return task(`רובוט רוקד צריך לפנות רבע סיבוב ימינה. הוא פנה כבר ${alpha} מעלות. כמה מעלות חסרות לו?`,
      90-alpha,deg,'דמייני את הפינה של דף במחברת. כמה מעלות יש בזווית ישרה?',
      `רבע סיבוב הוא זווית ישרה של תשעים מעלות. מורידות ממנה את הפנייה שהרובוט כבר עשה.`,
      `90 − ${alpha}`,180-alpha,'חצי סיבוב היה מפנה את הרובוט לאחור. הוא צריך לפנות רק ימינה.','עוד לפנות','רבע סיבוב',art);
    case 1: return task(`שביל צדדי מסתיים בשביל ישר. משמאל לשביל הצדדי זווית של ${alpha} מעלות. מה הזווית מימין לו?`,
      180-alpha,deg,'עקבי אחרי הקו הישר. שתי הזוויות יחד יוצרות חצי סיבוב.',
      `כשפונות מצד אחד של השביל הישר לצד האחר עוברות 180 מעלות. נוריד את ${alpha} המעלות הידועות.`,
      `180 − ${alpha}`,90-alpha,'שתי זוויות המפגש מגיעות יחד לקו ישר. היכן מסתיים רבע סיבוב?','בצד השני','חצי סיבוב',art);
    case 2: return task(`במשחק תנועה השלמת פנייה של ${alpha} מעלות. כמה מעלות עוד תפני באותו כיוון כדי להשלים סיבוב מלא?`,
      360-alpha,deg,'דמייני נקודה על קצה נעל. היא תצייר מעגל שלם ותחזור להתחלה.',
      `אחרי 180 מעלות רואים את מה שהיה מאחור. כדי לחזור לכיוון ההתחלה נדרשות 360 מעלות בסך הכול.`,
      `360 − ${alpha}`,180-alpha,'כך תגיעי למחצית הסיבוב, כשהגב פונה לכיוון שממנו התחלת.','עד ההתחלה','סיבוב שלם',art);
    case 3: return task(`למשולש בפסיפס שתי זוויות של ${alpha} ושל ${beta} מעלות. מה גודל הזווית השלישית במעלות?`,
      180-alpha-beta,deg,'דמייני שגזרת את שלוש הפינות והצמדת אותן זו לזו. הן יוצרות קו ישר.',
      `סכום הזוויות במשולש הוא 180 מעלות. שתי הפינות המסומנות תופסות יחד ${alpha+beta} מעלות.`,
      `180 − ${alpha} − ${beta}`,180-alpha,'נשארו שתי פינות אחרי ההפחתה הראשונה. אחת מהן כבר נתונה.','זווית הקודקוד','קו ישר',art);
    case 4: {
      const top = 24+6*v, each = (180-top)/2;
      return task(`בראש גג בצורת משולש שווה שוקיים זווית של ${top} מעלות. כמה מעלות יש בכל זווית בבסיס?`,
        each,deg,'שני צדי הגג שווים זה לזה. מה זה אומר על שתי הזוויות בבסיס?',
        `אחרי זווית הראש נשארות ${180-top} מעלות. זוויות הבסיס שוות זו לזו ולכן כל אחת מקבלת חצי.`,
        `(180 − ${top}) ÷ 2`,180-top,'זאת מידת שתי הזוויות יחד. בגג הזה הן מתחלקות שווה בשווה.','זווית בסיס','שוות זו לזו',step=>triAngles(each,each,step,true));
    }
    case 5: return task(`גלגל ההפתעות מחולק ל־${slices} גזרות שוות כמו פרוסות פיצה. כמה מעלות יש במרכז גזרה אחת?`,
      360/slices,deg,'סיבוב שלם עובר דרך כל הגזרות. כמה יקבל כל חלק בחלוקה שווה?',
      `כל ${slices} הגזרות נפגשות במרכז הגלגל. נחלק ביניהן את כל 360 המעלות, וכך נדע כמה להסתובב בכל צעד.`,
      `360 ÷ ${slices}`,180/slices,'180 מעלות מספיקות לחצי פיצה. כאן מחלקות את הפיצה כולה.','גזרה אחת','סיבוב מלא',art);
  }
}

function grid(c,v) {
  const x = 1+v%4, d = 2+Math.floor(v/4), y = 10-x;
  const steps = x===1 ? 'צעד אחד' : x+' צעדים';
  const art = step => gridArt(c,x,y,d,step);
  switch(c) {
    case 0: return task(`טורי הלוח ממוספרים משמאל לימין. כוכב נמצא בטור ${x}. הזיזי אותו ${d} טורים ימינה. לאיזה טור יגיע?`,
      x+d,'מספר הטור','התחילי לספור בצעד הראשון אחרי נקודת הפתיחה.',
      `בכל צעד ימינה מספר הטור גדל באחד. טור ${x} הוא המקום שממנו יוצאים, לכן נוסיף לו ${d}.`,
      `${x} + ${d}`,x+d-1,'בדקי אם ספרת גם את טור ההתחלה. הצעד הראשון עובר לטור הבא.','טור היעד','ימינה',art);
    case 1: return task(`בלוח המעליות המספרים עולים כלפי מעלה. הנורה בשורה ${y} ירדה ${d} שורות. באיזו שורה היא כעת?`,
      y-d,'מספר השורה','בדקי מה קורה למספר בשורה אחת מתחת לנורה. המשיכי באותו הכיוון.',
      `בירידה המספרים קטנים. התחלנו בשורה ${y}, וכל שורה שירדנו מורידה אחת ממספר השורה.`,
      `${y} − ${d}`,y+d,'כדי להגיע לשורה הזאת הנורה הייתה צריכה לעלות.','שורת היעד','למטה',art);
    case 2: return task(`במשחק קופסה הטורים גדלים ימינה. הארנב דילג ${d} טורים שמאלה ונחת בטור ${x}. מאיזה טור יצא?`,
      x+d,'מספר הטור','התחילי בנחיתה. לאיזה כיוון נדלג כשמריצים את הסרט לאחור?',
      `כדי לשחזר את הקפיצה הולכות ${d} טורים ימינה ממקום הנחיתה. נבדוק בחזרה בקפיצה שמאלה.`,
      `${x} + ${d}`,x+d-1,'טור הנחיתה אינו קפיצה. כל קפיצה לאחור צריכה לעבור קו נוסף.','טור היציאה','לאחור',art);
    case 3: {
      const axis = d+3;
      return task(`מראה עומדת לאורך טור ${axis}. פנס מאיר בטור ${axis-x}. באיזה טור יופיע השיקוף? הטורים גדלים ימינה.`,
        axis+x,'מספר הטור','ספרי את הצעדים מהפנס למראה. המשיכי אותו מרחק בצד השני.',
        `המראה במרחק ${steps} מהפנס. השיקוף באותו מרחק מימין למראה. קו המראה נמצא בדיוק באמצע.`,
        `${axis} + (${axis} − ${axis-x})`,x,'זה המרחק מן המראה. מה מספר הטור שנמצא במרחק כזה מעברה השני?','טור השיקוף','מרחק שווה',art);
    }
    case 4: {
      const axis = d+3;
      return task(`בשלט נייר כוכב בשורה ${axis+x}. מקפלות אותו על קו שורה ${axis}. לאיזו שורה יגיע הכוכב? השורות גדלות למעלה.`,
        axis-x,'מספר השורה','בזמן הקיפול קו הקפל נשאר במקום. הכוכב עובר לאותו מרחק מעבר לקו.',
        `הכוכב נמצא ${steps} מעל הקפל. הוא ייגע בנייר ${steps} מתחת לקפל בשורה ${axis-x}.`,
        `${axis} − (${axis+x} − ${axis})`,axis,'הכוכב עובר דרך קו הקפל וממשיך גם אל הצד השני שלו.','שורת המגע','שני צדדים',art);
    }
    case 5: return task(`בטבלת אנימציה הטורים גדלים ימינה. דרקון יוצא מטור ${x} וזז פעמיים ${d} טורים ימינה. באיזה טור ייעצר?`,
      x+2*d,'מספר הטור','סמני לאן מגיע הדרקון בתנועה אחת. משם הוא חוזר על אותה תנועה.',
      `טור ${x} הוא נקודת המוצא. אחרי תנועה אחת הדרקון בטור ${x+d}. הוא ממשיך עוד ${d} טורים מימין לו.`,
      `${x} + 2 × ${d}`,x+d,'הדרקון נחת שם אחרי תנועה אחת. נשארה לו עוד תנועה.','טור העצירה','שתי תנועות',art);
  }
}

function circle(c,v) {
  const r = 3+v, d = 2*r, laps = 2+v%4, turn = 45+5*v;
  const art = step => wheelArt(c,r,laps,turn,step);
  switch(c) {
    case 0: return task(`במרכז שעון עגול נחה חיפושית. קוטר השעון ${d} ס״מ. כמה ס״מ תזחל בקו ישר מהמרכז עד לשפה?`,
      r,cm,'מתחי בדמיון קו משפה לשפה דרך המרכז. איזה חלק ממנו החיפושית עוברת?',
      'הקוטר עובר דרך המרכז ומורכב משני רדיוסים שווים. החיפושית זוחלת לאורך רדיוס אחד.',
      `${d} ÷ 2`,d,'זו הדרך מקצה לקצה. החיפושית מתחילה באמצע השעון.','רדיוס','חצי קוטר',art);
    case 1: return task(`לצלחת עגולה רדיוס של ${r} ס״מ. כמה ס״מ ימדוד סרגל שחוצה אותה משפה לשפה דרך המרכז?`,
      d,cm,'דמייני טיול בכיוון אחד מהשפה למרכז ומשם לשפה שממול.',
      `הרדיוס משני צדי המרכז שווה באורכו. שני קטעים של ${r} ס״מ יוצרים יחד את הקוטר.`,
      `2 × ${r}`,r,'הרדיוס לוקח אותך עד למרכז הצלחת. נשאר עוד קטע עד השפה השנייה.','קוטר הצלחת','שני רדיוסים',art);
    case 2: return task(`מדדנו סביב גלגל עגלה ${turn} ס״מ. הגלגל התגלגל ישר ${laps} סיבובים שלמים בלי להחליק. כמה ס״מ עברה העגלה?`,
      turn*laps,cm,'סמני נקודה בצמיג. מה אורך הדרך מרגע שנגעה ברצפה ועד שנגעה שוב?',
      `גלגול שלם פורש את כל היקף הגלגל על הרצפה. כל סיבוב מוסיף ${turn} ס״מ לדרך שעברה העגלה.`,
      `${turn} × ${laps}`,turn,'זו הדרך שעבר הגלגל בגלגול אחד. כמה פעמים הוא השלים גלגול?','אורך הדרך','דרך לסיבוב',art);
    case 3: return task(`אורך פס קישוט סביב תוף הוא פאי כפול הקוטר. הקוטר ${d} ס״מ. מה אומדן אורך הפס בס״מ לפי פאי בקירוב 3.14?`,
      314*d/100,cm,'הקוטר כבר מגיע משפה לשפה. בדקי כמה קטרים נכנסים בהיקף.',
      'סביב כל מעגל נכנס הקוטר קצת יותר משלוש פעמים. פאי הוא היחס הזה, וכאן חישבנו בקירוב.',
      `3.14 × ${d}`,314*r/100,'השתמשי במרחק המלא דרך המרכז כדי לקבל את כל ההיקף.','אומדן ההיקף','π × קוטר',art);
    case 4: return task(`בסיס עציץ עגול ברדיוס ${r} ס״מ. שטח עיגול הוא פאי כפול הרדיוס בריבוע. מה אומדן השטח בסמ״ר לפי פאי בקירוב 3.14?`,
      314*r*r/100,cm2,'דמייני ריבוע שצלעו רדיוס. מצאי את שטחו לפני שאת כופלת בפאי.',
      `שטח הריבוע שצלעו רדיוס הוא ${r*r} סמ״ר. העיגול מכסה פי פאי מהשטח הזה. השתמשנו בערך מקורב.`,
      `3.14 × ${r} × ${r}`,314*r/100,'כדי לעבור מאורך לשטח יש לחשב את שטח הריבוע שצלעו באורך הרדיוס.','אומדן השטח','רדיוס בריבוע',art);
    case 5: return task(`תג בצורת חצי עיגול ברדיוס ${r} ס״מ. אורך הקשת הוא פאי כפול הרדיוס. מה אומדן ההיקף כולל הבסיס בס״מ לפי פאי בקירוב 3.14?`,
      (314*r+100*d)/100,cm,'התחילי בקצה אחד של הקשת. אחרי שתגיעי לקצה השני, איך תחזרי בקו ישר?',
      `אורך הקשת בערך ${314*r/100} ס״מ. הבסיס הישר הוא קוטר באורך ${d} ס״מ. מחברות את שני האורכים.`,
      `3.14 × ${r} + ${d}`,314*r/100,'זה האומדן לקשת בלבד. עברי על קצה התג עד שתחזרי לנקודת ההתחלה.','אומדן ההיקף','קשת ובסיס',art);
  }
}

function enlarge(c,v) {
  const [w,h] = boards[v], scale = 2+v%3, a = w*h;
  const art = step => zoomArt(c,w,h,scale,step);
  switch(c) {
    case 0: return task(`רוחב הגלויה ${w} ס״מ. כדי להכין כרזה שאפשר לקרוא מרחוק הגדלנו כל צלע פי ${scale}. מה רוחב הכרזה בס״מ?`,
      w*scale,cm,'הניחי בדמיון כמה גלויות בשורה. כמה רוחבים כאלה ייכנסו בכרזה?',
      `כל סנטימטר בגלויה הפך ל־${scale} סנטימטרים בכרזה. לאורך הרוחב יש ${w} קטעים כאלה.`,
      `${w} × ${scale}`,w+scale,'הגדלה פי מספר משנה כל קטע ברוחב. בדקי כמה עותקים של הרוחב צריך.','רוחב הכרזה','פי '+scale,art);
    case 1: return task(`אורך ציור קיר הוא ${w*scale} מטרים. עושות העתק לבמה שבו כל צלע קצרה פי ${scale}. מה אורכו במטרים?`,
      w,m,'פרשי את הציור המקורי בדמיון. לכמה חלקים שווים כדאי לחלק את האורך?',
      `כשמניחות ${scale} העתקים ברצף הם מגיעים לאורך הציור הגדול. לכן מחלקות את האורך ב־${scale}.`,
      `${w*scale} ÷ ${scale}`,w*scale*scale,'האורך שחיפשנו קטן מהמקורי. איזו פעולה תקטין אותו?','אורך ההעתק','חלקים שווים',art);
    case 2: return task(`במדבקת כוכב ריבועית כל צלע באורך ${w} ס״מ. הדפסנו עותק שכל צלע בו ארוכה פי ${scale}. מה שטחו בסמ״ר?`,
      w*w*scale*scale,cm2,'מצאי תחילה את אורך הצלע החדשה. כמה משבצות יש בכל שורה וכמה שורות?',
      `במדבקה הגדולה אורך הצלע ${w*scale} ס״מ. יש ${w*scale} משבצות של סנטימטר בכל שורה ומספר שווה של שורות.`,
      `${w*scale} × ${w*scale}`,w*w*scale,'רק שורה אחת של מדבקות ישנות מכסה את הרוחב החדש. מה עם הגובה?','שטח המדבקה','צלע חדשה',art);
    case 3: {
      const p = 2*(w+h);
      return task(`היקף מגרש הוא ${scale*p} מטרים. לאימונים בנו מגרש דומה שכל צלע בו קצרה פי ${scale}. מה ההיקף החדש במטרים?`,
        p,m,'דמייני הליכה על כל צלע. פי כמה התקצרה הדרך בכל חלק של ההקפה?',
        `כל קטע בדרך קצר פי ${scale}. כשמחברות את כל הקטעים הקצרים, גם אורך הדרך כולה קטן פי ${scale}.`,
        `${p*scale} ÷ ${scale}`,p*scale,'ההיקף מודד את הדרך מסביב. גם הדרך הזאת מתקצרת כשהצלעות מתקצרות.','היקף ההעתק','כל צלע',art);
    }
    case 4: return task(`שטח סמל משולש של קבוצת מחול הוא ${a} סמ״ר. לכרזה האריכו כל צלע פי ${scale}. מה השטח החדש בסמ״ר?`,
      a*scale*scale,cm2,'הביטי בבסיס ובגובה. אם מגדילות אותם באותו יחס, פי כמה תגדל המכפלה?',
      `הבסיס גדל פי ${scale} וגם הגובה גדל פי ${scale}. השטח גדל פי ${scale*scale}, כי בשני הגדלים לוקחים חצי מהמכפלה.`,
      `${a} × ${scale} × ${scale}`,a*scale,'גם הבסיס וגם הגובה גדלו. בדקי אם התחשבת בשניהם.','שטח הסמל','בסיס וגובה',art);
    case 5: return task(`שטח דגם מלבני של שמיכת טלאים הוא ${a} סמ״ר. בשמיכה לבובה כל צלע ארוכה פי ${scale}. בכמה סמ״ר גדל השטח?`,
      a*(scale*scale-1),cm2,'כמה דגמים יכסו את כל השמיכה? הפחיתי מהם את הדגם שכבר היה.',
      `לכיסוי השמיכה צריך ${scale} שורות של ${scale} דגמים. הגידול לבדו שווה לשטח של ${scale*scale-1} דגמים.`,
      `${a} × (${scale} × ${scale} − 1)`,a*scale*scale,'מצאת את השטח החדש כולו. כמה ממנו נוסף על שטח הדגם?','תוספת לשטח','פחות דגם',art);
  }
}

const stacks = [[3,2,2],[4,2,2],[4,3,2],[4,3,3],[5,3,2],[5,3,3],[5,4,2],[5,4,3],[5,4,4],[6,3,4],[6,4,3],[6,5,4]];
function layers(c,v) {
  const [w,d,h] = stacks[v], base = w*d, volume = base*h;
  const art = step => blockArt(c,w,d,h,step);
  switch(c) {
    case 0: return task(`בכל קומה של מלון הצעצועים ${d} שורות, בכל שורה ${w} חדרים. יש ${h} קומות זהות. כמה חדרים במלון?`,
      volume,'חדרים','מצאי קודם כמה חדרים יש בקומה אחת. איפה שאר הקומות?',
      `בקומה אחת יש ${base} חדרים. מאחורי כל חלון בחזית יש גם חדרים בעומק המלון. יש ${h} קומות כאלה.`,
      `${w} × ${d} × ${h}`,base,'זה מספר החדרים בקומה אחת. נסי לבקר גם בקומות שמעליה.','כל החדרים','קומה אחת',art);
    case 1: return task(`בכל אחת מ־${h} המגירות בתיבת חרוזים יש ${base} תאים. כמה תאים יש בכל המגירות יחד?`,
      volume,'תאים','דמייני שאת שולפת את המגירות ופורשת אותן זו ליד זו.',
      `כל מגירה מוסיפה עוד ${base} תאים. במקום לחבר שוב ושוב אפשר להכפיל במספר המגירות.`,
      `${base} × ${h}`,base+h,'מספר המגירות אומר כמה קבוצות תאים יש. כמה תאים בכל קבוצה?','מספר התאים','מגירה אחת',art);
    case 2: return task(`גוש סבון בצורת תיבה אורכו ${w} ס״מ, רוחבו ${d} ס״מ וגובהו ${h} ס״מ. מה הנפח בסמ״ק?`,
      volume,cm3,'דמייני שחתכת שכבה בעובי סנטימטר. כמה קוביות קטנות אפשר לחתוך ממנה?',
      `בכל שכבה יש מקום ל־${base} קוביות של סנטימטר מעוקב. עורמות ${h} שכבות כדי למלא את התיבה.`,
      `${w} × ${d} × ${h}`,w*h,'המכפלה הזאת מתארת את החזית של הסבון. בדקי גם את הממד השלישי.','נפח הגוש','שכבה דקה',art);
    case 3: return task(`נפחה הפנימי של קופסת טבעות הוא ${volume} סמ״ק. מידות הבסיס בפנים ${dims(w,d)} ס״מ. מה הגובה הפנימי בס״מ?`,
      h,cm,'כמה קוביות של סנטימטר מעוקב נכנסות בשכבה? חלקי את הנפח בקיבולת השכבה.',
      `בשכבה של סנטימטר נכנסות ${base} קוביות. הקופסה מכילה ${volume} קוביות בסך הכול, בדיוק ${h} שכבות.`,
      `${volume} ÷ (${w} × ${d})`,volume/w,'חילקת באורך של השורה. כמה שורות ממלאות שכבה שלמה?','גובה הקופסה','שטח הבסיס',art);
    case 4: return task(`במגדל ${h} קומות, בכל אחת ${d} שורות של ${w} קוביות. כמה קוביות יהיו במגדל אחרי תוספת של 2 קומות זהות?`,
      base*(h+2),'קוביות','אפשר לחשב קודם את מספר הקומות החדש. כמה קוביות ייכנסו בכל אחת?',
      `בכל קומה ${base} קוביות. אחרי הבנייה יש ${h+2} קומות כאלה. גם שתי הקומות החדשות מלאות לגמרי.`,
      `${base} × (${h} + 2)`,volume+2,'למגדל נוספו שתי קומות מלאות. בדקי כמה קוביות נוספו בכל אחת.','אחרי הבנייה','עוד קומות',art);
    case 5: return task(`בבניין ${h} קומות של ${d} שורות בנות ${w} קוביות. פינינו מקום למעלית והוצאנו קובייה מכל קומה. כמה נשארו?`,
      volume-h,'קוביות','התבונני בקומה אחת עם פתח למעלית. אותו פתח נמשך לכל הגובה.',
      `נשארו ${base-1} קוביות בכל קומה במקום ${base}. אפשר גם להתחיל מ־${volume} ולהוציא ${h} קוביות בטור אחד.`,
      `(${base} − 1) × ${h}`,volume-1,'מקום למעלית נחוץ בכל הקומות. כמה קוביות צריך להוציא זו מעל זו?','נשארו בבניין','פיר מעלית',art);
  }
}

function capacity(c,v) {
  const liters = 2+v;
  const art = step => vesselArt(c,v,step);
  switch(c) {
    case 0: return task(`במתקן השתייה של התזמורת ${liters} ליטרים של מים. המד שעל הדופן מסומן במ״ל. איזה מספר הוא יראה?`,
      liters*1000,ml,'קידומת מִילִי פירושה אלפית. כמה מיליליטרים מרכיבים ליטר אחד?',
      'בכל ליטר יש אלף מיליליטרים. המים נשארו בדיוק באותה כמות, פשוט סופרות ביחידה קטנה יותר.',
      `${liters} × 1000`,liters*100,'מאה מיליליטרים ממלאים רק עשירית מליטר. מה מתאים לליטר שלם?','מד המים','ליטר אחד',art);
    case 1: {
      const cups = 3+v;
      return task(`הכנו שוקו ב־${cups} ספלים. בכל ספל 250 מ״ל. כמה ליטרים של שוקו הכנו בסך הכול?`,
        cups/4,litres,'כמה מיליליטרים יש בכל הספלים יחד? זכרי שאלף מיליליטרים ממלאים ליטר.',
        `בכל ספל רבע ליטר. בספלים יש יחד ${cups*250} מ״ל. מחלקים באלף כדי לקבל את הכמות בליטרים.`,
        `${cups} × 250 ÷ 1000`,cups*250,'זה המספר במיליליטרים. באיזו יחידה מבקשים את התוצאה?','כמות השוקו','רבע ליטר',art);
    }
    case 2: {
      const out = 150+50*(v%6);
      return task(`בכד היו ${liters} ליטרים של לימונדה. מזגנו ${out} מ״ל לבקבוק של תמר. כמה מ״ל נשארו בכד?`,
        liters*1000-out,ml,'החליפי את הליטרים במיליליטרים לפני שתמזגי את המשקה לבקבוק.',
        `היו בכד ${liters*1000} מיליליטרים. עכשיו שתי הכמויות באותה יחידה ואפשר להפחית את מה שמזגנו.`,
        `${liters*1000} − ${out}`,liters*1000+out,'מזגנו מהכד אל הבקבוק. האם מפלס הלימונדה בכד עלה או ירד?','נותר בכד','יחידה אחת',art);
    }
    case 3: return task(`לשתילים מחלקות בדיוק ${liters} ליטרים של מים. כל שתיל מקבל כוס של 250 מ״ל. לכמה שתילים יספיקו המים?`,
      4*liters,'שתילים','קודם בדקי כמה כוסות של רבע ליטר ממלאות ליטר אחד.',
      `בכל ליטר יש ארבע כוסות של 250 מיליליטרים. כל כוס משקה שתיל אחד ולכן נכפיל את מספר הליטרים בארבע.`,
      `${liters*1000} ÷ 250`,liters/4,'ליטר מספיק ליותר מכוס אחת. האם נקבל יותר שתילים או פחות ממספר הליטרים?','מספר השתילים','כוסות בליטר',art);
    case 4: {
      const w = 10+v, h = 4+v%3, amount = w*10*h;
      return task(`מידות הפנים של תבנית מלבנית הן ${dims(w,10)} ס״מ וגובהה ${h} ס״מ. כל סמ״ק מכיל מ״ל. כמה ליטרים ייכנסו עד השפה?`,
        amount/1000,litres,'חשבי נפח בסנטימטרים מעוקבים. כמה מיליליטרים כאלה מצטרפים לליטר?',
        `הנפח הוא ${amount} סמ״ק, כלומר ${amount} מ״ל. נחלק באלף כדי לדעת כמה ליטרים ייכנסו לתבנית.`,
        `${w} × 10 × ${h} ÷ 1000`,amount,'זהו הנפח במיליליטרים. איך תכתבי את אותה כמות בליטרים?','קיבולת התבנית','סמ״ק למ״ל',art);
    }
    case 5: {
      const w = 10+v, h = 2+v%4, amount = w*10*h;
      return task(`מזגנו ${amount} מ״ל לתיבה ריקה. בסיס התיבה בפנים ${dims(w,10)} ס״מ. כל מ״ל תופס סמ״ק. מה גובה המים בס״מ?`,
        h,cm,'כמה מ״ל ממלאים שכבה בגובה סנטימטר על פני כל הבסיס?',
        `כל סנטימטר של גובה מכיל ${w*10} מ״ל. נחלק את כמות המים בנפח של שכבה אחת ונמצא את הגובה.`,
        `${amount} ÷ (${w} × 10)`,h*10,'רוחב השכבה הוא עשרה סנטימטרים. כמה שורות יש בה לכל אורכה?','גובה המים','שכבה אחת',art);
    }
  }
}

function flagArt(c,w,h,a,step) {
  const {x,y,W,H} = fitBox(w,h,134,71);
  const left = c===0 || c===2, apex = left ? x : x+W*(c===4?.5:.42);
  const b = y+H, r=x+W;
  let scene = '';
  if (step || c===0) scene += path(`M${x} ${b}V${y}H${r}V${b}`,lavender,2,shade,true);
  scene += path(`M${x} ${b}L${apex} ${y}L${r} ${b}Z`,sky,2,step===2?'#287166':'#385877') +
    line(x,b,r,b,gold,3) + text(106,b+15,c===4 && step!==2?'?':w,gold);
  if (c!==3 || step) scene += line(apex,b,apex,y,mint,2.5,!left) +
    path(`M${apex+7} ${b}v-7h-7`,mint,1.5);
  scene += left ? text(x-14,y+H/2+5,h,mint) :
    text(apex,y-5,c===3 && step!==2?'?':h,mint);
  if (c===3 || c===4) scene += rect(80,b-26,52,20,night,'none',7)+text(106,b-11,a);
  if (c===5) scene += repeat(3,i=>path(`M${151+14*i} 14l5-10 5 10Z`,gold,1.5,step===2?gold:shade));
  return scene;
}

const rad = degrees => degrees*Math.PI/180;
const point = (x,y,r,a) => [fix(x+r*Math.cos(rad(a))),fix(y+r*Math.sin(rad(a)))];
function arc(x,y,r,start,end,color,width=3) {
  const from = point(x,y,r,start), to = point(x,y,r,end);
  return path(`M${from} A${r} ${r} 0 ${end-start>180?1:0} 1 ${to}`,color,width);
}
function triAngles(a,b,step,equal=false) {
  const left = 1/Math.tan(rad(a)), right = 1/Math.tan(rad(b));
  const h = Math.min(70,133/(left+right)), width = (left+right)*h;
  const x=100-width/2, r=x+width, peak=x+left*h, y=65+h/2;
  const base = equal ? (step===2 ? a+'°':'?') : a+'°';
  return path(`M${x} ${y}L${peak} ${y-h}L${r} ${y}Z`,sky,2,shade) +
    arc(x,y,Math.min(h/3,width/6),-a,0,equal?gold:mint) +
    arc(r,y,Math.min(h/3,width/6),180,180+b,equal?gold:lavender) +
    text(x,y+15,base,equal?gold:mint,14) + text(r,y+15,equal?base:b+'°',equal?gold:lavender,14) +
    text(peak,y-h-5,equal||step===2?(180-a-b)+'°':'?',equal?mint:gold) +
    (step ? ink(line(10,12,63,12,lavender,2)+arc(36,12,7,180,360,mint,2)) : '');
}
function turnsArt(c,a,b,n,step) {
  if (c===3) return triAngles(a,b,step);
  if (c===5) {
    const sector = 360/n;
    return dot(100,58,47,shade,gold) +
      repeat(n,i=>line(100,58,...point(100,58,46,-90+i*sector),lavender,1.5)) +
      (step?ink(arc(100,58,42,-90,-90+sector,step===2?mint:gold,6)):'') +
      dot(100,58,8,gold) + text(171,55,n,gold,16)+text(171,72,'גזרות',sky,13);
  }
  const start = c===1?180:-90, stop = [90,180,360][c];
  const x=c===0?60:100, y=c===1?84:c===0?80:58, r=44;
  const end=point(x,y,r,start+a);
  let scene = line(x,y,...point(x,y,r+6,start),sky,3);
  if (c!==2) scene += line(x,y,...point(x,y,r+6,start+stop),lavender,3);
  else scene += dot(x,y,r+3,'none',blue);
  scene += line(x,y,...end,mint,3)+arc(x,y,27,start,start+a,mint,4);
  if (step) scene += ink(arc(x,y,35,start+a,start+stop,step===2?mint:gold,4));
  return scene + dot(x,y,5,sky) + text(171,45,a+'°',mint) + text(171,67,'עד כאן',sky,13);
}

function star(x,y,color) {
  const points = repeat(10,i=>point(x,y,i%2?3.5:8,-90+i*36).join(',')+' ');
  return path('M'+points+'Z',night,1,color);
}
function gridArt(c,x,y,d,step) {
  const vertical = c===1 || c===4, mirror = c===3 || c===4, axis = d+3;
  const at = mirror ? axis+(vertical?x:-x) : vertical?y:x;
  const end = mirror ? 2*axis-at : at+(c===5?2:vertical?-1:1)*d;
  const cell = vertical?7.5:12, left = vertical?55:28, top = vertical?12:26;
  const X = 12, Y = vertical?12:5, w=cell*X, h=cell*Y;
  const place = n=>vertical?[100,102-cell*n]:[left+cell*n,62];
  const A = place(at), B = place(end);
  let img = rect(left,top,w,h,shade,blue) + lattice(left,top,w,h,X,Y) +
    repeat(7,i=>vertical?text(38,107-cell*i*2,2*i,sky,13):text(left+i*cell*2,103,2*i,sky,13));
  if (mirror) img += vertical ? line(left,place(axis)[1],left+w,place(axis)[1],pink,2,true) :
    line(place(axis)[0],top,place(axis)[0],top+h,pink,2,true);
  if (step) {
    const part = place(mirror?axis:at+(vertical?-1:1)*(c===5?d:1));
    img += ink(line(...A,...part,gold,3)+dot(...part,3,gold));
    if (step===2) img += ink(line(...part,...B,mint,3)+star(...B,mint));
  }
  return img + star(...A,gold) +
    (vertical ? text(171,48,at,gold,16)+text(171,66,'התחלה',sky,13) :
      text(98,17,(c===2?'סוף':'התחלה')+' · '+at,gold,14));
}

function wheelArt(c,r,laps,turn,step) {
  const radius = 40, y = c===5?78:58;
  if (c===2) {
    let scene = dot(54,49,33,shade,sky) + dot(54,49,5,gold) +
      repeat(6,i=>line(54,49,...point(54,49,31,i*60),lavender,1.5)) +
      dot(54,82,5,pink) + text(136,43,turn,gold,16) + text(136,61,'להקפה',sky,14);
    if (step) scene += ink(arc(54,49,33,90,449,gold,3));
    return scene + repeat(laps,i=>line(17+166/laps*i,96,15+166/laps*(i+1),96,step===2?mint:i===0?gold:blue,5));
  }
  const semi = c===5;
  let scene = semi ? path('M60 78A40 40 0 0 1 140 78Z',sky,2,shade) : dot(100,y,radius,shade,sky);
  if (c===0) {
    scene += repeat(12,i=>line(...point(100,y,34,i*30),...point(100,y,39,i*30),sky,2));
    scene += dot(100,y,6,pink) + line(96,51,94,48,pink)+line(104,51,106,48,pink);
  }
  const diameter = c===0 || c===3;
  scene += line(diameter?60:100,y,140,y,gold,3) + dot(100,y,3,sky) +
    text(diameter?100:120,y+19,diameter?2*r:r,gold);
  if (step && c===4) scene += ink(rect(100,18,40,40,'#71ead133',mint));
  if (step && c===3) scene += ink(arc(100,y,40,-90,step===2?269:25,mint));
  if (step && c===5) scene += ink(arc(100,y,40,180,360,mint)+(step===2?line(60,y,140,y,gold,3):''));
  if (step && (c===0 || c===1)) scene += ink(line(60,y,100,y,c===0?blue:mint,4)+line(100,y,140,y,step===2?mint:gold,4)+dot(100,y,4,sky));
  return scene;
}

function zoomArt(c,w,h,k,step) {
  const back = c===1 || c===3, square = c===2, triangle = c===4;
  const W = square ? 76 : 98, H = square ? W : W*h/w;
  const x=93, y=58-H/2, u=W/k, t=H/k;
  const sx=30-u/2, sy=58-t/2;
  const tile = (X,Y,width,height,fill,stroke) => triangle ?
    path(`M${X} ${Y+height}l${width/2} ${-height}l${width/2} ${height}Z`,stroke,2,fill) :
    rect(X,Y,width,height,fill,stroke);
  const chevron = back?'M78 51l-8 7 8 7':'M68 51l8 7-8 7';
  const area = c>=4;
  let img = tile(sx,sy,u,t,shade,back?lavender:gold) + path(chevron,sky,3) +
    text(72,41,(back?'÷':'×')+k,gold) + tile(x,y,W,H,shade,back?gold:lavender);
  if (back) img += text(142,y-4,c===1?w*k:2*(w+h)*k,gold,14);
  else img += text(30,sy+t+17,area?w*h:w,gold,14);
  if (!step) return img;
  if (triangle) {
    // Parallel cuts split a similar triangle into k² smaller copies.
    const rows = repeat(k-1,i=>{
      const r=i+1;
      return line(142-r*u/2,y+r*t,142+r*u/2,y+r*t,mint,1.5);
    });
    const sides = repeat(k-1,i=>{
      const r=i+1;
      return line(142-r*u/2,y+r*t,x+(k-r)*u,y+H,mint,1.5) +
        line(142+r*u/2,y+r*t,x+r*u,y+H,mint,1.5);
    });
    return img + ink(rows + (step===2?sides:line(142,y,142,y+H,gold,2,true)));
  }
  if ([0,1,3].includes(c)) {
    img += ink(repeat(k,i=>line(x+i*u+1,y,x+(i+1)*u-1,y,i%2?mint:gold,4)));
    if (c===3) img += ink(lattice(x,y,W,H,k,k));
    if (step===2) img += ink(back?tile(sx,sy,u,t,'#20504e',mint):line(x,y,x+W,y,mint,4));
  } else {
    img += ink(repeat(k,i=>rect(x+i*u,y,u,t,shade,gold)));
    if (step===2) img += ink(repeat(k*k,i=>rect(x+i%k*u,y+Math.floor(i/k)*t,u,t,
      i===0&&c===5?'#74384c':'#215653',i===0&&c===5?pink:mint)));
  }
  return img;
}

// Axonometric unit grid. A square at (i,j) projects to the same vertices on
// the floor and the roof. Opening a shaft exposes two new faces behind it.
function blockArt(c,w,d,h,step) {
  const hidden = c===3 && step!==2;
  const rows = hidden ? 1 : c===4 && step===2 ? h+2 : h;
  const u=Math.min(135/(w+d),76/((w+d)*.46+rows));
  const X=99-(w-d)*u/2, Y=58+(rows-(w+d)*.46)*u/2;
  const at = (i,j,k)=>[fix(X+(i-j)*u),fix(Y+((i+j)*.46-k)*u)];
  const panel = (a,b,z,end,fill)=>path(`M${a}L${b}L${z}L${end}Z`,night,1.2,fill);
  const cut = c===5 && step===2;
  const roof = (i,j) => {
    const hole = c===5 && i===w-1 && j===d-1;
    if (hole && cut) return '';
    return panel(at(i,j,rows),at(i+1,j,rows),at(i+1,j+1,rows),at(i,j+1,rows),
      hole?pink:step===2||step===1&&c===3?mint:lavender);
  };
  const front = (i,j,k,side) => {
    const dx = side?0:1, dy = side?1:0;
    const above = c===4 && k>=h;
    const remove = c===5 && k>=0 && step && (side ? j===d-1 : i===w-1) && !cut;
    const fill = remove ? pink : step===1 && k===0 ? gold : above ? mint :
      side ? (k%2?'#337779':'#2b606e') : (k%2?'#6494c5':'#4e7dae');
    const face = panel(at(i,j,k),at(i+dx,j+dy,k),at(i+dx,j+dy,k+1),at(i,j,k+1),fill);
    return face + (c===0?dot(...at(i+dx/2,j+dy/2,k+.5),Math.max(1.5,u*.14),gold):'');
  };
  let img = repeat(w,i=>repeat(d,j=>roof(i,j))) + repeat(rows,k=>
    repeat(w,i=>front(i,cut&&i===w-1?d-1:d,k,false))+
    repeat(d,j=>front(cut&&j===d-1?w-1:w,j,k,true)));
  const lo=at(0,d,0), hi=at(w,0,0);
  const label = (i,j,s)=>text(at(i,j,0)[0],at(i,j,0)[1]+16,s,sky,14);
  if (c===1) img += text(99,16,w*d,gold);
  else img += label(w/2,d,w)+label(w,d/2,d);
  if (hidden) img += text(99,16,w*d*h,lavender);
  return img + line(lo[0]-5,lo[1],lo[0]-5,lo[1]-rows*u,sky,1.5) +
    text(lo[0]-17,lo[1]-rows*u/2+5,hidden?'?':rows,sky);
}

function vesselArt(c,v,step) {
  if (c>=4) return tank(c,v,step);
  const liters = 2+v, n=3+v, group = c===1?4:1;
  const divisions = c===1?Math.max(4,Math.ceil(n/4)*4):liters;
  const unit=74/divisions;
  const level = c===1?n:liters-(c===2&&step===2?(150+50*(v%6))/1000:0);
  const surface = 96-unit*level;
  let img = rect(24,14,68,86,shade,sky,8) + rect(28,surface,60,unit*level,'#286683') +
    line(30,surface,86,surface,mint,3) + path('M93 29h8q10 0 10 10v20q0 10-10 10h-8',sky,3) +
    pairs(divisions,i=>line(25,96-unit*i,i%group?32:40,96-unit*i,sky,1.5));
  if (step) {
    const highlighted = c===1 && step===2 ? level : 1;
    img += ink(rect(41,96-unit*highlighted,45,unit*highlighted,'#ffcb7155',gold,1));
  }
  if (c===0 || c===2) {
    img += text(152,32,liters,gold,17)+text(152,50,'ליטרים',sky,14);
    if (c===2) img += text(152,79,'−'+(150+50*(v%6)),pink)+text(152,98,'מ״ל',sky,14);
    else if (step) img += ink(text(152,81,'1000',mint)+text(152,98,'מ״ל לליטר',sky,14));
  } else {
    const count = c===1 ? n : step ? 4 : 1;
    const cup = (i) => {
      const x=119+18*(i%4), y=21+17*Math.floor(i/4);
      const mark = step && (c===3 || step===2 || i===0);
      return path(`M${x} ${y}h12l-2 12h-8Z`,sky,1.4,mark?gold:'#367c9a');
    };
    img += repeat(count,cup) + text(152,106,250,mint,14);
  }
  return img;
}
function tank(c,v,step) {
  const w=10+v, h=c===4?4+v%3:2+v%4;
  const unknown = c===5 && step!==2;
  const width = w*5, x=100-(width+36)/2, r=x+width;
  // Keep the container fixed. In the depth problem only the water level changes.
  const height=c===5?48:h*8, y=89-height;
  const water=step===1?8:unknown?0:h*8;
  const plane = (level,fill,stroke)=>path(`M${x} ${89-level}h${width}l36-21h${-width}Z`,stroke,1.8,fill);
  let img = plane(0,shade,sky)+line(x+36,68,x+36,y-21,blue,2,true);
  if (water) img += rect(x,89-water,width,water,'#316984') +
    path(`M${r} 89l36-21v${-water}l-36 21Z`,'none',0,'#2d596e') + plane(water,'#296d7b',mint);
  img += plane(height,'none',sky)+line(x,89,x,y)+line(r,89,r,y)+line(r+36,68,r+36,y-21);
  if (c===5 && step) img += line(x-4,89,x-4,89-water,mint,2);
  const depth = c===4 ? height : water;
  return img+text(x+width/2,108,w,gold)+text(r+27,94,10,gold)+text(x-14,95-(depth||height)/2,depth?depth/8:'?',sky)+
    (c===5?text(100,16,w*10*h,mint):'');
}
