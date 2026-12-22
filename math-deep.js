// Three later stages in each route. The original seed and level keys stay
// intact, even if the player continues a week later on another device.
export const deepMath = (() => {
  const isolate = value => '\u2066'+value+'\u2069';
  const range = (n, f) => Array.from({length:n}, (_, i) => f(i));
  const stage = (name,prompt,hint,example,solution,retry) => ({name,prompt,hint,example,solution,retry});
  const courses = [
    [
      [
        stage('קפיצות שגדלות בקצב קבוע',
          'כל קפיצה גדלה באותה תוספת. מה חסר?',
          'רשמי את גודל הקפיצות. בכמה גדלה הקפיצה עצמה בכל פעם?',
          '3, 5, 10, 18, ?', 'הקפיצות הן 2, 5, 8. הן גדלות ב־3, אז הקפיצה הבאה היא 11. נוסיף 11 ל־18 ונקבל 29.',
          'בדקי את ההפרש בין הקפיצות.'),
        stage('קפיצה למקום רחוק',
          'הקפיצות שוות. איזה מספר נמצא במקום המסומן?',
          'מהמקום הראשון עד המקום העשירי יש רק תשע קפיצות. כמה קפיצות יש עד המקום שלך?',
          '4, 7, 10, …, ?', 'עד המקום השמיני יש 7 קפיצות של 3. מתחילות ב־4 ומוסיפות 21, לכן מגיעות ל־25.',
          'ספרי רווחים בין מקומות.'),
        stage('מספר זוכר שני שכנים',
          'כל מספר מהשלישי והלאה הוא סכום שני קודמיו. מה חסר?',
          'אם הסכום ידוע ואחד המחוברים חסר, חסרי מהסכום את המחובר שידוע לך.',
          '3, ?, 8, 13, 21', 'מה מוסיפים ל־3 כדי להגיע ל־8? חסר 5. נוודא שגם בהמשך 5 ועוד 8 הם 13.',
          'חפשי שלשה שבה שני מספרים ידועים.')
      ],
      [
        stage('שעון שמשדר בסיבובים',
          'השעות קופצות בצעדים שווים קדימה. אחרי שתים עשרה מגיעה אחת. מה השעה החסרה?',
          'ציירי שעון עם מחוג אחד. דלגי באותו מספר שעות גם כשאת עוברת את השעה שתים עשרה.',
          '6, 9, 12, ?, 6', 'בכל צעד עוברות שלוש שעות. מהשעה 12 נספור 1, 2, 3. אחרי עוד צעד נגיע ל־6.',
          'יש שתים עשרה שעות בסיבוב.'),
        stage('זוגות בערוץ סודי',
          'האנטנה שולחת זוגות. הסכום בכל זוג זהה. איזה מספר חסר?',
          'מצאי זוג שלם וחברי את שתי הקריאות. עכשיו חפשי מה צריך להוסיף לבן הזוג הבודד.',
          '[5, 9]  [8, 6]  [?, 3]', 'שני הזוגות הראשונים מסתכמים ב־14. לצד 3 חסר 11 כדי לקבל שוב 14.',
          'בדקי את הסכום בתוך כל זוג.'),
        stage('קוד של שלוש פעימות',
          'שלוש קפיצות שונות חוזרות באותו סדר. איזה אות חסר?',
          'סמני את שלוש הקפיצות הראשונות בשלושה צבעים. תני את אותם צבעים גם לשלוש הבאות.',
          '4, 6, 11, 10, 12, ?, 16', 'מוסיפים 2, מוסיפים 5 ומחסרים 1. אחרי 12 נוסיף 5 ונקבל 17. נבדוק שצעד אחורה מביא ל־16.',
          'בדקי איזו קפיצה חוזרת עכשיו.')
      ],
    ],
    [
      [
        stage('לסדר יש חשיבות',
          'הכוכב מתייחס אחרת לכל צד. איזה מספר משלים את התרגיל?',
          'הקפידי על הסדר. האות אֵיי מייצגת את המספר שמשמאל לכוכב, גם אם הוא הקטן יותר.',
          'a ★ b = 3a + b\n2 ★ 5 = ?', 'שלוש פעמים 2 ועוד 5 הם 11. אם מחליפים בין הצדדים מקבלים 17. לסדר יש משמעות.',
          'איזה מספר מופיע משמאל לכוכב?'),
        stage('סימן בתוך סימן',
          'מעוין מסמן חיסור וכוכב מסמן חיבור. איזה מספר חסר?',
          'פתרי קודם את מה שבתוך הסוגריים. כתבי את התוצאה במקום הסוגריים ורק אז המשיכי.',
          '(9 ◆ 4) ★ 3 = ?', 'בתוך הסוגריים מחסרים 4 מ־9 ומקבלים 5. הכוכב מוסיף 3 והתוצאה היא 8.',
          'התחילי בסוגריים.'),
        stage('אותו נעלם בשני הצדדים',
          'אותו מספר מסתתר בכל איקס. איזה מספר יוצר שוויון?',
          'נסי להציב את אותה תשובה בכל איקס. חשבי כל צד בנפרד ובדקי אם התוצאות שוות.',
          '3x + 2 = x + 12', 'נוריד איקס משני הצדדים וגם נחסר 2. נשארו שני איקסים ששווים יחד 10. כל איקס שווה 5.',
          'בדקי את שני הצדדים עם אותו מספר.')
      ],
      [
        stage('פקודות שמבטלות זו את זו',
          'הפעילי את הפקודות משמאל לימין. מה יופיע במקום סימן השאלה?',
          'חפשי שתי פקודות סמוכות שמבטלות זו את זו. אם חסר המספר הראשון, עבדי לאחור.',
          '8 → ×3 → ÷3 → +4 → ?', 'כפל וחילוק באותו מספר מחזירים את המספר המקורי. נשאר להוסיף 4 ל־8. התקבל 12.',
          'מה נשאר אחרי ביטול הפקודות?'),
        stage('כפתור שפועל פעמיים',
          'הפקודות שבסוגריים פועלות פעמיים ברצף. מה חסר על הצג?',
          'כתבי תוצאה אחרי הלחיצה הראשונה. היא תהפוך למספר ההתחלתי בלחיצה השנייה.',
          '3 → (×2 + 1) → (×2 + 1) → ?', 'בכל לחיצה מכפילים בשתיים ומוסיפים אחת. אחרי הלחיצה הראשונה נקבל 7. אחרי השנייה נקבל 15.',
          'השתמשי בפלט הראשון כקלט הבא.'),
        stage('מנעול עם שתי ספרות',
          'הצג מחליף בין שתי הספרות. מה סכום המספר המקורי והמספר החדש?',
          'למשל, כשמחליפים בין הספרות של עשרים ושלוש מקבלים שלושים ושתיים. חברי את שני המספרים.',
          '26 → 62      26 + 62 = ?', 'מוסיפים 62 ל־26 ומקבלים 88. שימי לב שגם בספרת העשרות וגם בספרת היחידות חיברנו 2 ו־6.',
          'חברי גם את היחידות וגם את העשרות.')
      ]
    ],
    [
      [
        stage('מכונה שמקטינה את הפלט',
          'כשהקלט גדל באחת, הפלט קטן בצעד קבוע. מה חסר בטבלה?',
          'השווי שתי שורות. אם הקלט גדל בשתיים, חלקי את הירידה בפלט לשני צעדים שווים.',
          '1 → 28    3 → 22    4 → ?', 'עלייה של 2 בקלט גרמה לירידה של 6 בפלט. בכל צעד נוריד 3. הפלט הבא הוא 19.',
          'כשקלט גדל, הפלט דווקא קטן.'),
        stage('ריבוע עם תוספת',
          'המכונה מכפילה כל קלט בעצמו ומוסיפה מספר קבוע. מה חסר?',
          'חשבי את הריבוע של קלט מוכר. ההפרש בינו לבין הפלט מגלה מה הוסיפו.',
          '2 → 7     4 → 19     5 → ?', 'שתיים כפול שתיים הן 4. כדי לקבל 7 מוסיפים 3. גם ל־25 נוסיף 3 ונקבל 28.',
          'הכפילי את המספר בעצמו.'),
        stage('שני מעברים במכונה',
          'בכל מעבר מכפילים ומוסיפים לפי אותו חוק. הפלט חוזר למכונה. מה חסר?',
          'כשמגדילים את הקלט באחת, השינוי בפלט מגלה את גורם הכפל. מצאי גם את התוספת.',
          '1 → 3     2 → 5     5 → ?', 'בכל מעבר מכפילים בשתיים ומוסיפים אחת. הקלט 2 הפך ל־5. מכניסים שוב את ה־5 ומקבלים 11.',
          'בדקי כל מעבר באותו חוק.')
      ],
      [
        stage('המגש האחרון לא מלא',
          'כמה מגשים דרושים לכל הדגימות? גם מגש חלקי תופס מקום.',
          'חלקי את מספר הדגימות במספר המקומות במגש. נשארו דגימות? הכיני להן עוד מגש.',
          '17 ÷ 5', 'שלושה מגשים מכילים רק 15 דגימות. לשתיים שנשארו צריך מגש רביעי.',
          'יש מקום גם לדגימות האחרונות?'),
        stage('השארית במשלוח',
          'שולחים רק מגשים מלאים. כמה דגימות יישארו בבית המלאכה?',
          'מצאי את הכפולה הכי גדולה של גודל המגש שלא עוברת את מספר הדגימות. מה נותר?',
          '29 ÷ 6', 'ארבעה מגשים מלאים ייקחו 24 דגימות. יישארו 5 כי אי אפשר למלא מהן מגש נוסף.',
          'ספרי דגימות שנשארו מחוץ למגשים.'),
        stage('דגימה במתנה',
          'על כל קבוצת מגשים מלאה מתווספת דגימה אחת. כמה דגימות יֵצאו בסך הכול?',
          'חשבי תחילה כמה דגימות ארזו בלי מתנות. אחר כך הוסיפי אחת על כל קבוצה שלמה.',
          '7 × 3 = 21     21 + 3 = 24', 'בשבעה מגשים של 3 יש 21 דגימות. אם כל זוג מגשים מזכה במתנה, נקבל שלוש מתנות ובסך הכול 24.',
          'ספרי רק קבוצות שלמות.')
      ]
    ],
    [
      [
        stage('חץ מוסיף וחץ מחסיר',
          'מוסיפים את המספר מעל החץ הראשון, מחסרים את הבא וממשיכים לסירוגין. מה חסר?',
          'סמני פלוס מעל החץ הראשון, מינוס מעל השני, ואז שוב פלוס ושוב מינוס.',
          '8 + 4 − 3 + 2 − 1 = ?', 'נתחיל ב־8. נעבור בתחנות 12, 9, 11 ולבסוף 10. בדקי מתי הכיוון מתחלף.',
          'בדקי אם זה חץ של חיבור או חיסור.'),
        stage('כפל לפני העלייה לתחנה',
          'בכל חץ מכפילים את התחנה בשתיים ואז מוסיפים את המספר שמעל החץ. מה חסר?',
          'אם ידוע לאן הגעת, חזרי בסדר הפוך. חסרי את המספר שמעל החץ, ואז חלקי בשתיים.',
          '4 × 2 + 3 = 11', 'מתחילות בתחנה 4. מכפילות אותה בשתיים ומוסיפות את המספר 3 שמעל החץ. מגיעות ל־11.',
          'רק התחנה מוכפלת בשתיים.'),
        stage('פגישה בחצי הדרך',
          'התחנה הבאה היא הממוצע של התחנה ושל המספר שמעל החץ. מה חסר?',
          'חברי את שני המספרים וחלקי בשתיים. אם חסר אחד מהם, הכפילי את הממוצע בשתיים וחסרי את המספר הידוע.',
          '(6 + 14) ÷ 2 = 10', 'בין 6 ל־14 המרחק הוא 8. חצי מהמרחק הוא 4. התחנה 10 נמצאת בדיוק באמצע.',
          'בדקי אם שני המרחקים שווים.')
      ],
      [
        stage('רכב על מסילה מעגלית',
          'התחנות ממוספרות מאפס עד תשע. אחרי תשע חוזרות לאפס. איזו תחנה חסרה?',
          'אם הגעת לעשר או יותר, הורידי עשר. אם עברת לאחור את האפס, הוסיפי עשר.',
          '8 → (+4) → 2', 'ארבעה צעדים קדימה מתחנה 8 עוברים דרך 9, אפס, 1 ואז 2. סיבוב שלם הוא עשרה צעדים.',
          'עקבי אחרי המעבר בין תשע לאפס.'),
        stage('כמה דרך באמת עברנו?',
          'המספרים למטה הם מיקומים. כמה צעדים נסע הרכב בסך הכול, כולל הדרך חזרה?',
          'ספרי את אורך כל נסיעה בלי להתחשב בכיוון. גם צעד לאחור מוסיף למרחק שעברנו.',
          '5 → (+3) → 8 → (−2) → 6', 'שלושה צעדים קדימה ועוד שניים אחורה הם חמישה צעדים. המרחק מנקודת ההתחלה הוא רק צעד אחד.',
          'כל צעד נספר, גם בחזרה.'),
        stage('מד הדלק של הרכב',
          'בכל צעד הרכב צורך שתי יחידות דלק, גם בנסיעה לאחור. כמה יחידות נצרכו?',
          'חברי את כל אורכי הנסיעות. זכרי שגם בדרך חזרה המנוע פועל. כמה דלק דרוש לכל צעד?',
          '4 → (+5) → 9 → (−3) → 6', 'הרכב נסע שמונה צעדים. בשתי יחידות לצעד הוא צרך שש עשרה יחידות דלק.',
          'בדקי יחידות דלק לכל צעד.')
      ]
    ]
  ];
  const lesson = (world,field,level) => courses[world][Number(field)][level-3];
  const labels = ['המראה', 'במסלול', 'חלל עמוק', 'מעבר לירח', 'שביל החלב', 'קצה הגלקסיה'];

  function signals(field, tier, i, pick) {
    const a = pick(2,8), jump = pick(2,5);
    const hidden = [5,4,3,1,0][i];
    const hole = (values, n) => values.map((x,k) => n===k ? '?' : x);
    let values, display, correct, explanation, nearby;
    if (!field && tier===0) {
      const lift = pick(2,5);
      const steps = range(5,j => jump+j*lift);
      values = [a];
      for (const step of steps) values.push(values.at(-1)+step);
      correct = values[hidden];
      explanation = 'הקפיצה גדלה ב־'+lift+' בכל פעם. סדר הקפיצות הוא '+isolate(steps.join(', '))+'. ';
      explanation += hidden===0 ? 'חוזרות צעד אחד. '+isolate(`${values[1]} − ${jump} = ${correct}`) :
        isolate(`${values[hidden-1]} + ${steps[hidden-1]} = ${correct}`);
      nearby = [correct-lift, correct+lift, correct+jump];
    } else if (!field && tier===1) {
      const target = [6,8,10,15,20][i]+pick(0,4);
      const step = jump*(i===3?-1:1);
      const first = i===3 ? a+jump*target : a;
      correct = first+(target-1)*step;
      display = isolate(range(4,j=> first+j*step).join(', '))+'\nהמקום ה־'+target+' בסדרה';
      explanation = 'עד המקום ה־'+target+' עוברים '+(target-1)+' רווחים. '+isolate(`${first} ${step>0?'+':'−'} ${target-1} × ${jump} = ${correct}`);
      nearby = [correct+jump, correct-jump, target*jump, (target-1)*jump];
    } else if (!field) {
      values=[a,pick(3,10)];
      while(values.length<6) values.push(values.at(-2)+values.at(-1));
      correct=values[hidden];
      explanation = hidden<2 ? 'נחסר מהמספר השלישי את המחובר הידוע. '+isolate(`${values[2]} − ${values[1-hidden]} = ${correct}`) :
        'נחבר את שני המספרים שלפני המקום החסר. '+isolate(`${values[hidden-2]} + ${values[hidden-1]} = ${correct}`);
      nearby = [correct+a,correct-jump, values[2],values[3],values[4]];
    } else if (tier===0) {
      const step = pick(2,5);
      const hour = x => (x+11)%12+1;
      values = range(6,j=>hour(a+step*j));
      correct=values[hidden];
      explanation = 'בכל פעימה עברו '+step+' שעות. בסיבוב שלם יש 12 שעות, ולכן הרצף הוא '+isolate(values.join(', '))+'.';
      nearby = [hour(correct+step),hour(correct-step),hour(correct+1),hour(correct-1)];
    } else if (tier===1) {
      const sum=pick(20,30);
      const pairs=range(3,j=> {
        const first = a+j*jump;
        return j%2 ? [sum-first,first] : [first,sum-first];
      });
      values=pairs.flat();
      correct=values[hidden];
      const mate = values[hidden^1];
      const visible = hole(values,hidden);
      display = range(3,j=>'['+visible.slice(2*j,2*j+2).join(', ')+']').join('   ');
      explanation = 'בכל זוג הסכום הוא '+sum+'. בצד השני של הזוג כתוב '+mate+'. '+isolate(`${sum} − ${mate} = ${correct}`);
      nearby=[mate,sum,correct+jump,correct-jump];
    } else {
      const pattern = [jump, pick(6,9), -pick(1,4)];
      if(i>2) pattern.reverse();
      values=[a+6];
      while(values.length<8)values.push(values.at(-1)+pattern[(values.length-1)%3]);
      const slot = [7,6,5,2,1][i];
      display=hole(values,slot).join(' , ');
      correct=values[slot];
      const step = pattern[(slot-1)%3];
      explanation = 'הקפיצות חוזרות בסדר '+isolate(pattern.map(n=>n>0?'+'+n:String(n).replace('-','−')).join(', '))+'. '+
        isolate(`${values[slot-1]} ${step<0?'−':'+'} ${Math.abs(step)} = ${correct}`);
      nearby=pattern.filter(n=>n!==step).map(n=>values[slot-1]+n).concat(correct-step);
    }
    return {correct, display:display ?? hole(values,hidden).join(' , '), explanation, nearby};
  }

  function keyboard(field,tier,i,pick) {
    const a = pick(3,8), b = pick(2,6), k = pick(2,4);
    if(!field && tier===0){
      const left = i%2 ? b : a, right=i%2?a:b;
      const value=k*left+right;
      const gap=[2,2,1,0,0][i];
      const correct=[left,right,value][gap];
      const display=`a ★ b = ${k}a + b\n${gap===0?'?':left} ★ ${gap===1?'?':right} = ${gap===2?'?':value}`;
      const step=gap===0 ? `(${value} − ${right}) ÷ ${k} = ${left}` :
        gap===1 ? `${value} − ${k} × ${left} = ${right}` : `${k} × ${left} + ${right} = ${value}`;
      return {correct,display,explanation:'המספר השמאלי מוכפל ב־'+k+'. '+isolate(step)+'.',
        nearby:[k*right+left,left+right,value-right,left,right]};
    }
    if(!field && tier===1){
      const difference=pick(1,6), left=b+difference;
      const expr = [
        [`(${left} ◆ ${b}) ★ ${a}`, `(${left} − ${b}) + ${a}`, difference+a],
        [`${left+a} ◆ (${a} ★ ${b})`,`${left+a} − (${a} + ${b})`, difference],
        [`(${left} ★ ${a}) ◆ ${b}`, `(${left} + ${a}) − ${b}`,difference+a],
        [`${a+left} ◆ (${left} ◆ ${b})`,`${a+left} − (${left} − ${b})`,a+b],
        [`(${left} ◆ ${b}) ★ (${a} ◆ ${k-1})`,`(${left} − ${b}) + (${a} − ${k-1})`, difference+a-k+1]
      ][i];
      const [raw,plain,correct]=expr;
      return {correct,display:raw+' = ?',explanation:'נחליף את הסימנים ונחשב לפי הסוגריים. '+isolate(plain+' = '+correct)+'.',
        nearby:[left+b+a,Math.abs(a-difference),difference,correct+2*b]};
    }
    if(!field){
      const x=pick(2,10), n=pick(2,5);
      const mult=i<2?1:k;
      const high=mult+n;
      const offset=i===0?0:a;
      const other=offset+n*x;
      const side=(mult===1?'':mult)+'x + '+other;
      const first=high+'x'+(offset?' + '+offset:'');
      return {correct:x, display:i===4 ? side+' = '+first : first+' = '+side,
        nearby:[n*x,other,high,mult,Math.round(other/high)],
        explanation:'נחסר משני הצדדים '+isolate((mult===1?'':mult)+'x')+(offset?' וגם '+offset:'')+
          '. נשאר '+isolate(`${n}x = ${n*x}`)+'. נחלק ב־'+n+' ונקבל '+x+'.'};
    }
    if(tier===0) {
      const ops=[
        ['×'+k,'÷'+k,'+'+b],
        ['+'+a,'−'+a,'×'+k],
        ['+'+b,'×'+k,'÷'+k],
        ['×'+k,'+'+a,'−'+a],
        ['+'+b,'÷'+k,'×'+k]
      ][i];
      const start=i===4 ? k*a+b*k-b : a;
      const end=i===1||i===3 ? start*k : start+b;
      const reverse=i>2;
      const display=[reverse?'?':start,...ops,reverse?end:'?'].join(' → ');
      return {correct:reverse?start:end,display,nearby:[start,end,start+b,start*k,end+b],
        explanation:'אחרי ביטול שתי הפקודות נשאר '+isolate(`${start} ${i===1||i===3?'×'+k:'+'+b} = ${end}`)+'.'};
    }
    if(tier===1) {
      const sign=i===2||i===4?-1:1;
      const op='(×'+k+(sign===1?' + ':' − ')+b+')';
      const start=a+b, mid=start*k+sign*b, end=mid*k+sign*b;
      const gap=[2,2,1,0,0][i];
      const correct=[start,mid,end][gap];
      const display=`${gap===0?'?':start} → ${op} → ${gap===1?'? → ':''}${op} → ${gap===2?'?':end}`;
      return {correct,display,nearby:[start,mid,end,start*k*k+sign*b,mid*k],
        explanation:'סדר הקריאות הוא '+isolate([start,mid,end].join(' → '))+'. בכל מעבר מכפילים ב־'+k+' ואז '+(sign>0?'מוסיפים ':'מחסרים ')+b+'.'};
    }
    const tens=i===3?pick(5,9):a, ones=i===0?b:i===2?0:i===1?tens:pick(1,9);
    const code=tens*10+ones, mirror=ones*10+tens;
    const correct=code+mirror;
    const display=i===0 ? `${code} + ${mirror} = ?` : String(code);
    return {correct,display, nearby:[mirror,code,2*code,tens+ones,correct-10],
      explanation:'אחרי ההחלפה מקבלים '+String(mirror).padStart(2,'0')+'. '+isolate(`${code} + ${mirror} = ${correct}`)+'.'};
  }

  function machines(field,tier,i,pick) {
    const rate=pick(2,5), offset=pick(1,7), base=pick(1,4);
    if(field){
      const capacity = pick(3,8), filled=pick(2,9);
      if(tier<2) {
        const extra=[1,capacity-1,0,pick(1,capacity-1),pick(1,capacity-1)][i];
        const items=capacity*filled+extra;
        const correct=tier===0?filled+Number(extra>0):extra;
        const expression=`${filled} × ${capacity} + ${extra} = ${items}`;
        const reason=tier===1?'גם מגש נוסף לא יתמלא. נשארו '+extra+' מחוץ למשלוח.' :
          extra?'לשארית צריך מגש נוסף. יחד צריך '+correct+' מגשים.':'החלוקה מדויקת, לכן די ב־'+correct+' מגשים.';
        return {correct,display:`${items} דגימות · ${capacity} בכל מגש`,nearby:[filled,filled+1,extra,capacity-extra,capacity,filled-1],
          explanation:isolate(expression)+'. '+reason};
      }
      const size=pick(2,5);
      const trays=[size,2*size,3*size-1,2*size+1,filled*size+pick(1,size-1)][i];
      const bonus=Math.floor(trays/size);
      const correct=trays*capacity+bonus;
      return {correct,display:`${trays} מגשים · ${capacity} בכל מגש\n${size} מגשים בקבוצה`,nearby:[correct-1,trays*capacity,trays*capacity+trays,correct+1],
        explanation:'יש '+bonus+' קבוצות שלמות של '+size+' מגשים. נוסיף למספר הדגימות '+bonus+' דגימות מתנה. '+isolate(`${trays} × ${capacity} + ${bonus} = ${correct}`)+'.'};
    }
    const hiddenRow=[3,2,0,3,1][i];
    const hiddenCol=i<3?1:0;
    const xs=[base,base+1,base+3,base+pick(4,6)];
    const max=xs.at(-1)*rate+offset;
    const apply=x=>tier===0?max-rate*x:tier===1?x*x+offset:rate*x+offset;
    if(tier===2) {
      const intermediate=apply(base+2);
      xs.splice(2,2,base+2,intermediate);
    }
    const pairs=xs.map(x=>[x,apply(x)]);
    const [x,y]=pairs[hiddenRow];
    const correct=pairs[hiddenRow][hiddenCol];
    pairs[hiddenRow][hiddenCol]='?';
    const formula=tier===0?`${max} − ${rate} × ${x}` : tier===1?`${x} × ${x} + ${offset}` : `${rate} × ${x} + ${offset}`;
    const reason=tier===0?`כל עלייה של אחת בקלט מורידה ${rate} מהפלט. בקלט אפס נקבל ${max}.` :
      tier===1?`התוספת לריבוע היא ${offset}.` : `בכל מעבר מכפילים ב־${rate} ומוסיפים ${offset}.`;
    return {correct,pairs,nearby:[x,y,correct+rate,correct-offset,correct+offset,apply(x+1)],
      explanation:reason+' נבדוק את הזוג החסר. '+isolate(formula+' = '+y)+'.'};
  }

  function paths(field,tier,i,pick) {
    const a=pick(2,5), b=pick(2,6);
    // In the inverse stages only one entry disappears. The other arrows
    // leave a complete example of the very same operation in view.
    const top=[a,b,a+1,b+1], bottom=[];
    let operationLabel;
    if(field){
      bottom[0]=tier===0 ? pick(6,9) : 10+a+b;
      const directions=[[1,1,-1,1],[1,-1,1,-1],[-1,-1,1,1],[1,-1,-1,-1],[-1,1,1,-1]][i];
      const steps=top.map((n,j)=>n*directions[j]);
      const signed=n=>(n<0?'−':'+')+Math.abs(n);
      for(const d of steps){
        const next=bottom.at(-1)+d;
        bottom.push(tier===0 ? (next+10)%10 : next);
      }
      const moves=steps.map(signed);
      if(tier>0) {
        const distance=top.reduce((n,step)=>n+step,0);
        const correct=tier===2 ? 2*distance : distance;
        // A faded arrow asks the pilot to infer one leg from the station labels.
        if(i>=2)moves[i-2]='…';
        if(i===4)moves[0]='…';
        const net=Math.abs(bottom.at(-1)-bottom[0]);
        const explanation='אורכי הנסיעות הם '+isolate(top.join(' + ')+' = '+distance)+' צעדים.'+
          (tier===2 ? ' נחשב דלק. '+isolate(`${distance} × 2 = ${correct}`)+'.':' גם החזרה נכללת במרחק.');
        operationLabel=i<2?'כל חץ מציג שינוי במיקום':'חסר מספר מעל חץ? השווי בין התחנות שלידו.';
        return {correct,diagram:{top:moves,bottom,operationLabel},explanation,nearby:[net,net*2,distance,distance*2,correct-2]};
      }
      const hidden=[4,3,2,1,0][i], correct=bottom[hidden];
      const explanation='בסיבוב מלא של עשרה צעדים חוזרים לאותה תחנה. המסלול המלא הוא '+isolate(bottom.join(' → '))+'.';
      bottom[hidden]='?';
      return {correct,diagram:{top:moves,bottom,operationLabel:'התחנות יוצרות מעגל'},explanation,
        nearby:[(correct+5)%10,(correct+9)%10,(correct+1)%10]};
    }
    bottom[0]=tier===0?12:tier===1?pick(1,2):pick(17,22);
    for(let j=0;j<top.length;j++){
      const last=bottom.at(-1);
      if(tier===2) top[j]=last+(j%2?-1:1)*2*top[j];
      bottom.push(tier===0?last+top[j]*(j%2?-1:1):tier===1?last*2+top[j]:(last+top[j])/2);
    }
    const hidden=[4,2,0,3,1][i], arrow=i>=3;
    const correct=arrow?top[hidden]:bottom[hidden];
    const j = arrow?hidden:Math.max(0,hidden-1);
    const step=tier===0?`${bottom[j]} ${j%2?'−':'+'} ${top[j]}` : tier===1?`${bottom[j]} × 2 + ${top[j]}` : `(${bottom[j]} + ${top[j]}) ÷ 2`;
    const explanation=(arrow?'מעל החץ חסר ':'בתחנה חסר ')+correct+'. נבדוק את המעבר. '+isolate(step+' = '+bottom[j+1])+'.';
    const nearby=[top[j],bottom[j],bottom[j+1],correct+2,correct*2];
    (arrow?top:bottom)[hidden]='?';
    operationLabel=arrow?'איזה מספר חסר מעל החץ?':'איזו תחנה חסרה בשורה התחתונה?';
    return {correct,diagram:{top,bottom,operationLabel},explanation,nearby};
  }

  function question(world,field,level,index,pick) {
    const {prompt,hint,retry}=lesson(world,field,level);
    const data=[signals,keyboard,machines,paths][world](field,level-3,index,pick);
    return {advanced:true,prompt,hint,retry,...data};
  }
  return {courses,labels,lesson,question};
})();
