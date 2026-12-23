import { coordinatePair as pair, fraction, starCount, dotCount, tileCount } from './five-model.js';
import { balanceLesson, balanceLabCue } from './five-balance.js';
import { walkthroughVoiceId } from './five-walkthrough-voices.js';
export { walkthroughVoiceLines } from './five-walkthrough-voices.js';

function frame(id, title, instruction, settings, action, equation) {
  return {id, title, instruction, settings, action, equation};
}

function linearLesson({g, level}) {
  if (level === 0) {
    const total = g.base + g.dist * g.rate;
    return [
      frame('start', 'עוד לפני הנסיעה', 'היעד הוא חשבון של ' + total + ' ₪. כרגע עברנו 0 ק״מ, ובכל זאת מופיעים ' + g.base + ' ₪.', {dist:0}, 'ניסע קילומטר אחד'),
      frame('one-km', 'מה עולה כל קילומטר?', 'החשבון עלה מ־' + g.base + ' ל־' + (g.base + g.rate) + ' ₪. כל קילומטר מוסיף עוד ' + g.rate + ' ₪. נתקדם עד לסכום המבוקש.', {dist:1}, 'נתקדם עד ' + total + ' ₪'),
      frame('verify', 'קוראות את מד המרחק', 'במחיר ' + total + ' ₪ הסמן נמצא בקילומטר ' + g.dist + '. שילמנו פעם אחת לפתיחה ועוד ' + g.dist + ' פעמים לנסיעה.', {dist:g.dist}, null, g.base + ' + ' + g.dist + ' × ' + g.rate + ' = ' + total),
    ];
  }
  if (level === 1) {
    const gain = g.rate - g.otherRate;
    return [
      frame('start', 'מי כבר על המסלול?', 'נחפש מתי הרצות ייפגשו. בזמן 0, הכתומה בזינוק ולסגולה יתרון של ' + g.otherBase + ' מ׳.', {dist:0}, 'נריץ שנייה אחת'),
      frame('one-second', 'הפער מתחיל להיסגר', 'הכתומה עברה ' + g.rate + ' מ׳ והסגולה עוד ' + g.otherRate + ' מ׳. הפער ירד מ־' + g.otherBase + ' ל־' + (g.otherBase - gain) + ' מ׳.', {dist:1}, 'נתקדם עד המפגש'),
      frame('verify', 'שני סמנים באותו מרחק', 'אחרי ' + g.dist + ' שניות שתיהן ב־' + (g.dist * g.rate) + ' מ׳. הכתומה סגרה ' + gain + ' מ׳ מן הפער בכל שנייה.', {dist:g.dist}, null, g.otherBase + ' ÷ ' + gain + ' = ' + g.dist),
    ];
  }
  const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
  return [
    frame('start', 'שתי קבלות וקו ניסוי', 'הצלבים הם קבלות. בין ' + g.x1 + ' ל־' + g.x2 + ' ק״מ נוספו ' + dy + ' ₪. כמה עולה קילומטר אחד?', {base:0,rate:1}, 'נכוון את המחיר לק״מ'),
    frame('rate', 'העלייה מתאימה', 'על כל ק״מ הקו עולה ב־' + g.rate + ' ₪. בקבלה הראשונה חסרים עוד ' + g.base + ' ₪. זה מחיר הפתיחה.', {base:0,rate:g.rate}, 'נוסיף את מחיר הפתיחה', dy + ' ÷ ' + dx + ' = ' + g.rate),
    frame('verify', 'קו אחד עובר בשתי הקבלות', 'הוספנו ' + g.base + ' ₪ לכל הנסיעות. כעת הקו מגיע גם ל־' + g.y1 + ' ₪ וגם ל־' + g.y2 + ' ₪.', {base:g.base,rate:g.rate}, null, g.base + ' + ' + g.x2 + ' × ' + g.rate + ' = ' + g.y2),
  ];
}

function direction(amount, axis) {
  const sides = axis === 'x' ? ['ימינה','שמאלה'] : ['למעלה','למטה'];
  return (Math.abs(amount) === 1 ? 'משבצת אחת' : Math.abs(amount) + ' משבצות') + ' ' + sides[amount > 0 ? 0 : 1];
}

function graphLesson({g, level}) {
  const [fromX, fromY] = g.start, [x, y] = g.end;
  const start = {x:fromX,y:fromY}, target = {x,y};
  if (level === 0) {
    // At an axis destination, show a nearby address first. Both the middle
    // observation and the last correction should move the marker, even at zero.
    const near = {x:x === 0 ? 1 : x, y:x === 0 ? y : y === 0 ? 1 : 0};
    const changedAxis = near.x === x ? 'גובה' : 'רוחב';
    const fix = near.x === x ? direction(y-near.y,'y') : direction(x-near.x,'x');
    return [
      frame('start','לאן מיועדת החבילה?', 'כתובת היעד היא ' + pair(x,y) + '. קוראים קודם את X לרוחב ואחריו את Y לגובה.', start, 'נבדוק כתובת בדרך'),
      frame('nearby','איזה מספר עדיין חסר?', 'אנחנו בכתובת ' + pair(near.x,near.y) + '. ליעד נשארה תנועה ל' + changedAxis + ' בלבד, ' + fix + '.', near, 'נזוז ' + fix),
      frame('verify','הכתובת שעל החבילה', 'הסמן מציג ' + pair(x,y) + '. במקום הראשון קוראות ' + x + ' על הציר האופקי, ובשני ' + y + ' על האנכי.', target),
    ];
  }
  const across = {x,y:fromY};
  if (level === 1) {
    return [
      frame('start','יוצאות מתחנה א׳', 'נקודת המוצא היא ' + pair(fromX,fromY) + '. נזוז ' + direction(x-fromX,'x') + ' ונשמור תחילה על הגובה.', start, 'נזוז ' + direction(x-fromX,'x')),
      frame('across','כאן מסתיים החלק האופקי', 'המספר הראשון השתנה ל־' + x + '. הגובה עדיין ' + fromY + '. נשאר לנוע ' + direction(y-fromY,'y') + '.', across, 'נזוז ' + direction(y-fromY,'y')),
      frame('verify','עוצרות בכתובת החדשה', 'התחלנו ב־' + pair(fromX,fromY) + '. אחרי שתי התנועות הגענו ל־' + pair(x,y) + '.', target),
    ];
  }
  const [farX, farY] = g.far;
  return [
    frame('start','איפה להיפגש באמצע?', 'התחנות ב־' + pair(fromX,fromY) + ' וב־' + pair(farX,farY) + '. המרחק האופקי הוא ' + Math.abs(farX-fromX) + ' משבצות. נעבור חצי ממנו.', start, 'נעבור חצי מהרוחב'),
    frame('half-width','באמצע הדרך לרוחב', 'עברנו ' + direction(x-fromX,'x') + '. לגובה התחנות רחוקות ' + Math.abs(farY-fromY) + ' משבצות. נעבור חצי גם בכיוון הזה.', across, 'נעבור חצי מהגובה'),
    frame('verify','מקום מפגש על הקטע', 'ב־' + pair(x,y) + ' המרחק לכל קצה שווה. לכל תחנה נשארו ' + Math.abs(x-fromX) + ' לרוחב ו־' + Math.abs(y-fromY) + ' לגובה.', target),
  ];
}

function scaleLesson({g, level, solution}) {
  const {w,h,k} = g, {width,height} = solution;
  const small = {width:w,height:h}, wide = {width,height:h};
  if (level === 0) return [
    frame('start','אותה צורה בשני גדלים', 'הדגם והתכנית ברוחב ' + w + ' ובגובה ' + h + '. נרצה דגם גדול פי ' + k + ' בכל כיוון.', small, 'נגדיל רק את הרוחב'),
    frame('wide','המלבן נמתח לרוחב', 'הרוחב כבר ' + width + ', אבל הגובה נשאר ' + h + '. איזה גובה יחזיר את היחס המקורי?', wide, 'נגדיל גם את הגובה'),
    frame('verify','כך שומרים על הצורה', 'הרוחב גדל מ־' + w + ' ל־' + width + ' והגובה מ־' + h + ' ל־' + height + '. שניהם גדלו פי ' + k + '.', solution),
  ];
  if (level === 1) {
    const first = 2*(w+h), stretched = 2*(width+h), last = 2*(width+height);
    return [
      frame('start','סרט מסביב למלבן', 'היקף של ' + first + ' יחידות מקיף את התכנית. נבנה דגם דומה שהיקפו ' + last + '.', small, 'נמתח שתי צלעות לרוחב'),
      frame('wide','איפה התארך הסרט?', 'כל צלע אופקית התארכה ב־' + (width-w) + '. להיקף נוספו ' + (stretched-first) + ' יחידות כי יש שתי צלעות כאלה.', wide, 'נמתח גם את שתי צלעות הגובה'),
      frame('verify','מודדות סביב כל הדגם', 'גם שתי צלעות הגובה גדלו פי ' + k + '. ההיקף כולו גדל מ־' + first + ' ל־' + last + ' יחידות.', solution, null, first + ' × ' + k + ' = ' + last),
    ];
  }
  const first = w*h, stretched = width*h, last = width*height;
  return [
    frame('start','כמה משבצות בפנים?', 'בכל שורה ' + w + ' משבצות, ויש ' + h + ' שורות. נרחיב את הדגם עד שיכיל ' + last + ' משבצות וישמור על צורתו.', small, 'נרחיב את השורות'),
    frame('wide','יותר משבצות בכל שורה', 'יש עדיין ' + h + ' שורות, ועכשיו בכל אחת ' + width + ' משבצות. השטח עלה מ־' + first + ' ל־' + stretched + '.', wide, 'נוסיף גם שורות'),
    frame('verify','פי כמה גדל השטח?', 'עכשיו יש ' + height + ' שורות. השטח גדל פעמיים פי ' + k + ' ולכן בסך הכול פי ' + (k*k) + '.', solution, null, first + ' × ' + k + ' × ' + k + ' = ' + last),
  ];
}

function chanceLesson({g, level, solution}) {
  if (level === 0) return [
    frame('start','אפשר בכלל לשלוף כוכב?', 'יש ' + g.n + ' אסימונים ואפס כוכבים. הסיכוי כרגע אפס. נבדוק מה קורה כשכולם כוכבים.', {star:0}, 'נהפוך את כולם לכוכבים'),
    frame('full','כוכב בכל שליפה', 'גם עכשיו יש ' + g.n + ' אסימונים. כדי לקבל סיכוי של ' + fraction(g.target,g.n) + ' נחזיר עיגולים לשק.', {star:g.n}, 'נרכיב את השק המבוקש'),
    frame('verify','חלק מתוך השלם', 'בשק יש ' + starCount(g.target) + ' מתוך ' + g.n + ' אסימונים. השבר סופר למעלה את הכוכבים ולמטה את כל האסימונים.', solution, null, fraction(g.target,g.n) === g.target + '/' + g.n ? undefined : g.target + ' / ' + g.n + ' = ' + fraction(g.target,g.n)),
  ];
  if (level === 1) {
    const firstTotal = g.unitStar + g.unitDot, k = solution.star / g.unitStar;
    return [
      frame('start','שני שקים זהים', 'בשק הקטן יש ' + starCount(g.unitStar) + ' מתוך ' + firstTotal + '. נגדיל את השק שלנו פי ' + k + ' ונשמור על הסיכוי הזה.', {star:g.unitStar,dot:g.unitDot}, 'נוסיף תחילה רק כוכבים'),
      frame('more-stars','הסיכוי טיפס', 'יש ' + starCount(solution.star) + ', אבל עדיין רק ' + dotCount(g.unitDot) + '. חלקם של הכוכבים גדל.', {star:solution.star,dot:g.unitDot}, 'נגדיל גם את מספר העיגולים'),
      frame('verify','אותו חלק בשק גדול', 'גם מספר העיגולים גדל פי ' + k + '. עכשיו ' + solution.star + ' מ־' + g.total + ' הם כוכבים, כמו ' + g.unitStar + ' מ־' + firstTotal + ' בשק הקטן.', solution, null, g.unitStar + ' / ' + firstTotal + ' = ' + solution.star + ' / ' + g.total),
    ];
  }
  const all = g.aN * g.bN, good = g.a * g.b;
  return [
    frame('start','כוכב אחד מכל שק', 'המטרה היא סיכוי של ' + fraction(good,all) + ' לשני כוכבים. כרגע בשק ב׳ אין כוכבים, ולכן הסיכוי אפס.', {star:0}, 'נמלא את שק ב׳ בכוכבים'),
    frame('full','מה קובע עכשיו?', 'כל ' + g.bN + ' האסימונים בשק ב׳ כוכבים. נקבל זוג כוכבים בכל פעם שבשק א׳ נקבל כוכב.', {star:g.bN}, 'נערבב עיגולים בשק ב׳'),
    frame('verify','כל הזוגות האפשריים', 'לכל אחד מ־' + g.aN + ' האסימונים מתאימים ' + g.bN + ' מהשק השני. יש ' + all + ' זוגות, ' + (good === 1 ? 'ורק בזוג אחד יש שני כוכבים.' : 'וב־' + good + ' מהם יש שני כוכבים.'), solution, null, '(' + g.a + ' × ' + g.b + ') / (' + g.aN + ' × ' + g.bN + ') = ' + fraction(good,all)),
  ];
}

function growthLesson({g, level}) {
  const n = g.n;
  // Inspect a neighboring stage even when the requested stage is the second
  // or third. The child can then return to the match and verify the observation.
  const near = n > 3 ? n - 1 : n + 1;
  const goNear = 'נבדוק את שלב ' + near, goGoal = 'נכוון לשלב ' + n;
  if (level === 0) {
    const total = g.start + (n - 1) * g.step;
    return [
      frame('start','לפני המעבר הראשון', 'בשלב 1 כבר יש ' + tileCount(g.start) + '. היעד שלנו הוא דגם עם ' + total + ' אריחים.', {n:1}, 'נוסיף את השורה הבאה'),
      frame('next-row','שורה אחת נוספת', 'במעבר לשלב 2 הצטרפו ' + g.step + ' אריחים. אותה תוספת תצטרף בכל מעבר.', {n:2}, goNear),
      frame('neighbor','שלב או מספר מעברים?', 'בשלב ' + near + ' נוספו ' + (near-1) + ' שורות. יש כאן ' + (g.start+(near-1)*g.step) + ' אריחים. למטרה צריך ' + (near<n?'להוסיף':'להסיר') + ' שורה אחת.', {n:near}, goGoal),
      frame('verify','סופרות גם את ההתחלה', 'בשלב ' + n + ' יש ' + tileCount(g.start) + ' מההתחלה ועוד ' + (n===2?'שורה אחת':(n-1)+' שורות') + ' של ' + g.step + '. יחד ' + total + ' אריחים.', {n}, null, g.start + ' + ' + (n-1) + ' × ' + g.step + ' = ' + total),
    ];
  }
  if (level === 1) {
    const first = 1 + g.offset, second = first + 1, side = n + g.offset, nearSide = near + g.offset;
    return [
      frame('start','איפה יופיעו האריחים החדשים?', 'אורך הצלע כעת ' + first + '. נחפש שלב שבו מצטרפים ' + (2*side-1) + ' אריחים לריבוע הקודם.', {n:1}, 'נבנה מסגרת חדשה'),
      frame('new-edge','פינה אחת לשני הצדדים', 'בשורה החדשה ' + second + ' אריחים. אחרי שסופרות את הפינה נותרו בטור עוד ' + (second-1) + '.', {n:2}, goNear),
      frame('neighbor','סופרות את המסגרת בלבד', 'בשלב ' + near + ' השורה מוסיפה ' + nearSide + ' והטור עוד ' + (nearSide-1) + '. יחד ' + (2*nearSide-1) + ', והיעד הוא ' + (2*side-1) + '.', {n:near}, goGoal),
      frame('verify','בודקות את התוספת המבוקשת', 'בשלב ' + n + ' נוספו ' + (2*side-1) + ' אריחים. הפינה נכללת בשורה ולכן נספרת פעם אחת.', {n}, null, side + ' + ' + (side-1) + ' = ' + (2*side-1)),
    ];
  }
  return [
    frame('start','החצר של שלב 1', 'הגובה הוא מספר השלב. הרוחב גדול ממנו ב־' + g.extra + '. נחפש חצר שיש בה ' + n*(n+g.extra) + ' אריחים.', {n:1}, 'נרחיב ונגביה'),
    frame('both-edges','שני כיוונים גדלים יחד', 'הגובה כעת 2 והרוחב ' + (2+g.extra) + '. לשניהם נוסף אריח אחד, וההפרש עדיין ' + g.extra + '.', {n:2}, goNear),
    frame('neighbor','שורות כפול אריחים בשורה', 'בשלב ' + near + ' יש ' + near + ' שורות. בכל שורה ' + (near+g.extra) + ' אריחים. יחד ' + near*(near+g.extra) + '.', {n:near}, goGoal),
    frame('verify','מצאנו חצר בגודל המבוקש', 'הגובה ' + n + ' והרוחב ' + (n+g.extra) + '. לכן יש בחצר ' + n*(n+g.extra) + ' אריחים, ואנחנו בשלב ' + n + '.', {n}, null, n + ' × ' + (n+g.extra) + ' = ' + n*(n+g.extra)),
  ];
}

const lessons = {linear:linearLesson, graph:graphLesson, scale:scaleLesson, chance:chanceLesson, growth:growthLesson};

export function fiveWalkthrough(problem) {
  if (problem.id === 'balance') return balanceLesson(problem);
  return lessons[problem.id](problem).map((step, index) => ({
    ...step, voiceId:walkthroughVoiceId(problem.id, problem.level, index),
  }));
}

const cues = {
  linear: {
    model:['הזיזי את המרחק והסתכלי על מחיר הנסיעה שמתחת לגרף.','קדמי את הזמן עד ששתי הרצות יימצאו באותו מרחק.','כווני מחיר לק״מ ואת מחיר הפתיחה עד שהקו יעבור בשתי הקבלות.'],
    equation:['איזה חלק במחיר משולם פעם אחת ואיזה חלק חוזר בכל קילומטר?','כתבי לכל רצה מרחק לפי אותו זמן. ברגע המפגש המרחקים שווים.','השווי בין השינוי במחיר לשינוי במרחק בין שתי הקבלות.'],
    operation:['חפשי פעולה שתשאיר בחשבון רק את התשלום לקילומטרים.','חשבי מה נשאר מהיתרון אחרי שמסירים מכל צד את המרחק של הרצה האיטית.','הפער בשקלים שייך לכמה קילומטרים יחד. איזו פעולה תגלה מחיר לק״מ?'],
    value:['כמה קילומטרים אפשר לנסוע בסכום שנשאר אחרי דמי הפתיחה?','כמה שניות של צמצום הפער דרושות כדי להחזיר את כל היתרון?','כתבי כמה שקלים שילמנו לקילומטר נוסף.'],
  },
  graph: {
    model:['הזיזי את X לרוחב ואת Y לגובה, או געי במפה בכתובת המבוקשת.','התחילי בתחנה א׳ והזיזי את הסמן לפי הכיוון ומספר המשבצות.','הזיזי את X ואת Y עד שהסמן יגיע לאמצע הקטע בין א׳ לב׳.'],
    equation:['עקבי אחרי החץ במפה. מאיזה מספר הוא יוצא, וכמה משבצות הוא עובר?','החץ במפה חוזר לתחנה א׳. לאיזה כיוון הוא פונה, וכמה משבצות הוא עובר?','סכום שני הקצוות שווה לפעמיים המספר שבאמצע.'],
    operation:['חשבי איזו תנועה תחזיר את הסמן לנקודה שלפני ההזזה.','הזזה הפוכה מחזירה לכתובת הקודמת. מה הכיוון ההפוך?','האמצע נמצא במחצית הדרך. מה עושים בסכום שתי הכתובות?'],
    value:['חזרי במפה מסוף החץ אל ההתחלה שלו. מספר שלילי כותבות בעזרת ±.','חזרי במפה מסוף החץ אל ההתחלה שלו. מספר שלילי כותבות בעזרת ±.','חשבי קודם את הסכום ואז חלקי ב־2. אפשר לבדוק בנקודות שעל הציר.'],
  },
  scale: {
    model:['כווני רוחב וגובה. השווי את שתי צלעות הדגם לצלעות התכנית.','שני רוחב וגובה באותו יחס ועקבי אחר ההיקף שמתחת לדגם.','שני רוחב וגובה באותו יחס ועקבי אחר השטח שמתחת לדגם.'],
    equation:['x הוא פי כמה גדל הרוחב. איזה ביטוי מתאר את הרוחב החדש?','גם הסרט סביב המלבן גדל באותו יחס כמו כל צלע.','זכרי שהשטח סופר גם שורות וגם משבצות בכל שורה.'],
    operation:['מה מבטל כפל ברוחב התכנית הקטנה?','איזו פעולה משווה את היקף הדגם להיקף המקורי?','נסי לבודד את ריבוע גורם ההגדלה בעזרת השטח המקורי.'],
    value:['כתבי פי כמה גדל הרוחב.','כתבי פי כמה גדלו ההיקף וכל אחת מהצלעות.','איזה מספר חיובי כפול עצמו נותן את היחס בין השטחים?'],
  },
  chance: {
    model:['שני את מספר הכוכבים בשק והשווי את הסיכוי שמתחתיו ליעד.','כווני גם כוכבים וגם עיגולים. בדקי את גודל השק ואת הסיכוי.','שני את הכוכבים בשק ב׳ ועקבי אחר הסיכוי לשני כוכבים יחד.'],
    equation:['חשבי מה סופר המונה ומה סופר המכנה בשק שלך.','העמידי את מספר הכוכבים מול מספר כל האסימונים בשק הגדול.','חשבי כמה זוגות כוכבים יש לעומת כל הזוגות האפשריים.'],
    operation:['איזו פעולה תבטל חילוק בגודל השק?','חפשי את הפעולה ההפוכה לחילוק במספר האסימונים.','המכנה סופר את כל הזוגות. איך מבטלים חילוק במספר הזה?'],
    value:['כתבי כמה אסימונים בשק צריכים להיות כוכבים.','כתבי כמה כוכבים צריכים להיות בשק הגדול.','השאלה היא על כוכבים בשק ב׳. כמה נותנים את מספר הזוגות שמצאת?'],
  },
  growth: {
    model:['הזיזי את שלב הבנייה עד שיופיע מספר האריחים שביקשו.','קדמי את שלב הבנייה ועקבי אחר מספר האריחים שנוספו בלבד.','הזיזי את שלב הבנייה. הכפילי את מספר השורות באורך כל שורה.'],
    equation:['כמה מעברים יש משלב 1 עד לשלב x? זכרי את האריחים שהיו בהתחלה.','איזה ביטוי סופר רק את השורה והטור החדשים ומשאיר פינה אחת?','מספר השורות הוא x. מה צריך לעשות עם מספר האריחים בכל שורה?'],
    operation:['איך משאירים רק את האריחים שהצטרפו אחרי שלב 1?','הפרידי את איברי x מהמספרים הרגילים כדי לחבר כל סוג.','חשבי איך כופלים את מספר השורות בשני החלקים של אורך השורה.'],
    value:['מצאי כמה מעברים נעשו, ואז ספרי גם את שלב ההתחלה.','כתבי באיזה שלב למסגרת יש בדיוק את מספר האריחים המבוקש.','נסי מספר שלם לשלב ובדקי אם הגובה כפול הרוחב נותן את היעד.'],
  },
};

export function fiveLabCue(problem, phase) {
  if (problem.id === 'balance') return balanceLabCue(problem, phase);
  return cues[problem.id]?.[phase]?.[problem.level] || '';
}
