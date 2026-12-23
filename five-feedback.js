import { fraction, mapMove, starCount, tileCount } from './five-model.js';
import { fiveSubstitution } from './five-algebra.js';

// A wrong check names what the learner's own model, equation or number says,
// and which part of the picture to compare it with. It never prints the
// expected choice. Everything here is derived from the task's own numbers.
const ltr = text => '\u2066' + text + '\u2069';
const num = n => n < 0 ? ltr('−' + Math.abs(n)) : String(n);
const coefficient = k => k === 1 ? 'x' : k + 'x';
const times = k => ltr(coefficient(k));
const metres = n => n === 1 ? 'מטר אחד' : n + ' מטרים';
const boxes = n => n === 1 ? 'קופסה אחת' : n + ' קופסאות';
const units = n => n === 1 ? 'יחידת מסה אחת' : n + ' יחידות מסה';
const squares = n => n === 1 ? 'משבצת אחת' : n + ' משבצות';
const seconds = n => n === 0 ? 'ברגע הזינוק' : n === 1 ? 'אחרי שנייה אחת' : 'אחרי ' + n + ' שניות';
const chance = (good, all) => ltr(fraction(good, all));
const moves = ([dx, dy]) => [
  dx && Math.abs(dx) + (dx > 0 ? ' ימינה' : ' שמאלה'),
  dy && Math.abs(dy) + (dy > 0 ? ' למעלה' : ' למטה'),
].filter(Boolean).join(' ו־');

// The target stays beside the live reading while she moves the controls.
export function modelGoal(p) {
  const g = p.g, s = p.solution;
  if (p.free) return '';
  switch (p.id) {
    case 'linear': return [
      g.base + g.rate * g.dist + ' ₪',
      'שתיהן באותו מרחק',
      g.x1 + ' ק״מ: ' + g.y1 + ' ₪ · ' + g.x2 + ' ק״מ: ' + g.y2 + ' ₪',
    ][p.level];
    case 'balance': return p.level === 2 ? 'קופסאות רק בשמאל, משקולות רק בימין' : 'אותה מסה בשתי הכפות';
    case 'graph': return p.level === 0 ? ltr('(' + g.end.join(', ') + ')') :
      p.level === 1 ? moves(g.shift) + ' מתחנה א׳' : 'בדיוק באמצע הקטע';
    case 'scale': return p.level === 0 ? 'כל צלע פי ' + g.k :
      p.level === 1 ? 'היקף ' + 2 * (s.width + s.height) + ', אותה צורה' : 'שטח ' + s.width * s.height + ', אותה צורה';
    case 'chance': return p.level === 1 ? g.total + ' אסימונים ואותו סיכוי' :
      'סיכוי ' + (p.level === 0 ? chance(g.target, g.n) : chance(g.a * g.b, g.aN * g.bN));
    case 'growth': return p.level === 0 ? tileCount(g.start + (g.n - 1) * g.step) :
      p.level === 1 ? 'נוספו ' + (2 * (g.n + g.offset) - 1) : tileCount(g.n * (g.n + g.extra));
  }
}

export function modelFeedback(p, read) {
  const g = p.g, r = read.result, s = read.s, goal = p.solution;
  switch (p.id) {
    case 'linear': {
      if (p.level === 0) {
        const price = g.base + g.rate * g.dist, gap = Math.abs(price - r.value);
        return 'המחיר בדגם הוא ' + r.value + ' ₪, והיעד ' + price + ' ₪. ' + (r.value < price ?
          'חסרים עוד ' + gap + ' ₪. כמה קילומטרים אפשר להוסיף בסכום הזה?' :
          'יש ' + gap + ' ₪ יותר מהיעד. כמה קילומטרים צריך להוריד?');
      }
      if (p.level === 1) {
        const lead = r.other - r.value;
        return lead > 0 ? seconds(r.d) + ' הסגולה עוד מובילה ב־' + metres(lead) + '. מה יקרה להפרש בשנייה הבאה?' :
          seconds(r.d) + ' הכתומה כבר עברה אותה ב־' + metres(-lead) + '. המפגש היה קודם.';
      }
      const receipts = [[g.x1, g.y1, r.first], [g.x2, g.y2, r.second]];
      const wrong = receipts.filter(([, paid, shown]) => paid !== shown);
      return wrong.length === 1 ?
        'הקבלה של ' + receipts.find(item => item !== wrong[0])[0] + ' ק״מ כבר מתאימה. בקבלה של ' + wrong[0][0] +
          ' ק״מ כתוב ' + wrong[0][1] + ' ₪, והדגם מראה ' + wrong[0][2] + ' ₪.' :
        'שתי הקבלות עוד לא מתאימות. בקבלה של ' + g.x1 + ' ק״מ כתוב ' + g.y1 + ' ₪, והדגם מראה ' + r.first +
          ' ₪. בקבלה של ' + g.x2 + ' ק״מ כתוב ' + g.y2 + ' ₪, והדגם מראה ' + r.second + ' ₪.';
    }
    case 'balance': {
      if (p.level === 2) {
        const left = [];
        if (r.rb) left.push('בכף הימנית ' + (r.rb === 1 ? 'נשארה עוד קופסה' : 'נשארו עוד ' + boxes(r.rb)));
        if (r.lu) left.push('בכף השמאלית ' + (r.lu === 1 ? 'נשארה עוד יחידת מסה' : 'נשארו עוד ' + units(r.lu)));
        return 'האיזון נשמר. ' + left.join(', ו') + '.';
      }
      const heavy = r.l > r.r;
      return 'בכף השמאלית ' + r.l + ' יחידות ובימנית ' + r.r + '. השמאלית ' + (heavy ? 'כבדה' : 'קלה') +
        ' מדי. מה יקרה אם כל קופסה תשקול ' + (heavy ? 'פחות?' : 'יותר?');
    }
    case 'graph': {
      const x = r.x === goal.x, y = r.y === goal.y;
      if (p.level === 0) {
        const [axis, asked, shown] = x ? ['השני, Y,', goal.y, r.y] : ['הראשון, X,', goal.x, r.x];
        return (x ? 'המספר הראשון מתאים. ' : '') + 'המספר ' + axis + ' בכתובת המבוקשת הוא ' + num(asked) +
          ', והסמן נמצא ב־' + num(shown) + '.' + (x || y ? '' : ' אחר כך בדקי גם את Y.');
      }
      if (p.level === 1) {
        const made = [r.x - g.start[0], r.y - g.start[1]];
        return (made.some(Boolean) ? 'מתחנה א׳ הזזת את הסמן ' + moves(made) : 'הסמן עוד נמצא בתחנה א׳') +
          '. בשאלה ביקשו ' + moves(g.shift) + '.';
      }
      const away = point => squares(Math.abs(point[0] - r.x)) + ' לרוחב ו־' + squares(Math.abs(point[1] - r.y)) + ' לגובה';
      return 'מהסמן לתחנה א׳ יש ' + away(g.start) + '. לתחנה ב׳ יש ' + away(g.far) + '. באמצע המרחקים שווים.';
    }
    case 'scale': {
      if (p.level === 0) {
        const w = r.w === goal.width, h = r.h === goal.height;
        return w ? 'הרוחב מתאים. הגובה בתכנית ' + g.h + ' ובדגם ' + r.h + '. האם הוא גדל פי ' + g.k + '?' :
          h ? 'הגובה מתאים. הרוחב בתכנית ' + g.w + ' ובדגם ' + r.w + '. האם הוא גדל פי ' + g.k + '?' :
          'הרוחב בתכנית ' + g.w + ' ובדגם ' + r.w + '. הגובה בתכנית ' + g.h + ' ובדגם ' + r.h + '. כל אחד מהם צריך לגדול פי ' + g.k + '.';
      }
      if (!r.similar) return 'הצורה השתנתה. הרוחב עבר מ־' + g.w + ' ל־' + r.w + ' והגובה מ־' + g.h + ' ל־' + r.h +
        '. כדי לשמור על הצורה שניהם גדלים באותו יחס.';
      const [kind, shown, asked] = p.level === 1 ? ['ההיקף', r.perimeter, 2 * (goal.width + goal.height)] :
        ['השטח', r.area, goal.width * goal.height];
      return 'הצורה נשמרה. ' + kind + ' בדגם ' + shown + ', והיעד ' + asked + '. הדגם ' + (shown < asked ? 'קטן' : 'גדול') + ' מדי.';
    }
    case 'chance': {
      if (p.level === 1) return r.total !== g.total ?
        'בשק שלך ' + (r.total === 1 ? 'אסימון אחד' : r.total + ' אסימונים') + ', וביקשו ' + g.total + '. התחילי מהמספר הכולל.' :
        'בשק שלך ' + starCount(r.star) + ' מתוך ' + r.total + '. בשק לדוגמה ' + starCount(g.unitStar) + ' מתוך ' +
          (g.unitStar + g.unitDot) + '. פי כמה גדל השק כולו?';
      const asked = p.level === 2 ? chance(g.a * g.b, g.aN * g.bN) : chance(g.target, g.n);
      const more = r.star < goal.star;
      return (p.level === 2 ? 'הסיכוי לשני כוכבים הוא עכשיו ' : 'הסיכוי לכוכב הוא עכשיו ') + chance(r.good, r.all) +
        ', והיעד ' + asked + '. ' + (more ? 'חסרים כוכבים' : 'יש יותר מדי כוכבים') + (p.level === 2 ? ' בשק ב׳.' : ' בשק.');
    }
    case 'growth': {
      if (p.level === 1) {
        const asked = 2 * (g.n + g.offset) - 1;
        return r.n === 1 ? 'בשלב 1 עוד לא הוסיפו שורה ועמודה. התקדמי ובדקי כמה אריחים נוספים בכל שלב.' :
          'במעבר לשלב ' + r.n + ' נוספו ' + r.added + ' אריחים, והיעד הוא ' + asked + '. סופרות רק את האריחים בצבע הזהב.';
      }
      const asked = p.level === 0 ? g.start + (g.n - 1) * g.step : g.n * (g.n + g.extra), gap = Math.abs(asked - r.total);
      return 'בשלב ' + r.n + ' יש ' + tileCount(r.total) + ', והיעד ' + asked + '. ' +
        (r.total < asked ? (gap === 1 ? 'חסר עוד אריח אחד.' : 'חסרים עוד ' + gap + '.') :
          (gap === 1 ? 'יש אריח אחד יותר מהיעד.' : 'יש ' + gap + ' יותר מהיעד.'));
    }
  }
}

// Order matches the authored distractors in fiveAlgebra: [wrong1, wrong2].
function equationReasons(p, algebra) {
  const g = p.g, lv = p.level;
  switch (p.id) {
    case 'linear':
      if (lv === 0) return [
        g.base === g.rate ? 'כאן גם דמי הפתיחה מוכפלים במספר הקילומטרים. כמה פעמים משלמות אותם בנסיעה אחת?' :
          'לפי המשוואה הזאת כל קילומטר עולה ' + g.base + ' ₪, ודמי הפתיחה הם ' + g.rate + ' ₪. השווי למחירון.',
        'כאן מחסירות את דמי הפתיחה מהחשבון. מה קורה לחשבון בתחילת הנסיעה, עוד לפני הקילומטר הראשון?',
      ];
      if (lv === 1) return [
        'במשוואה הזאת הכתומה, שרצה ' + g.rate + ' מ׳ בשנייה, מקבלת את היתרון. מי מהשתיים מתחילה לפנים?',
        'כאן הסגולה מתקדמת ' + (g.otherRate === 1 ? 'מטר אחד' : g.otherRate + ' מטרים') + ' פעם אחת ועוצרת. מה קורה למרחק שלה בכל שנייה נוספת?',
      ];
      return [
        'כאן ' + (/−/.test(algebra.equations[1]) ? 'מחסירות' : 'מחברות') + ' מספר קילומטרים ומחיר. כל אחד מ־' + (g.x2 - g.x1) +
          ' הקילומטרים הנוספים עלה x. איך סופרות את כולם?',
        times(g.x2) + ' הוא התשלום על כל הקילומטרים בקבלה הארוכה. הסכום ' + (g.y2 - g.y1) + ' ₪ שייך רק לקילומטרים שנוספו.',
      ];
    case 'balance': return [
      'המשוואה הזאת מחסירה ' + g.leftUnits + ' מהקופסאות שבשמאל. בציור המשקולת מונחת לצידן. היא מוסיפה מסה לכף או מורידה ממנה?',
      'באגף הימני כתוב כאן ' + (g.rightUnits + 1) + (g.rightBoxes ? ' ליד הקופסאות' : '') + '. קראי שוב את המספר שעל המשקולת בכף הימנית.',
    ];
    case 'graph': {
      const i = p.seed % 2;
      if (lv === 2) {
        const a = g.start[i], b = g.far[i], sum = a + b;
        const middle = value => 'האם ' + num(value) + ' נמצא בדיוק באמצע, בין ' + num(a) + ' ל־' + num(b) + '? בדקי על הציר.';
        return [
          sum === 0 ? 'לפי המשוואה הזאת x הוא 1. ' + middle(1) : 'כאן x שווה לסכום הכתובות, ' + num(sum) + '. ' + middle(sum),
          b === 0 ? 'באגף הימני כתוב ' + num(sum + 1) + '. חברי שוב את שתי הכתובות, ' + num(a) + ' ו־' + num(b) + '.' :
            'כאן הסימן של המספר מתחנה ב׳ התהפך. הכתובת שלה על הציר היא ' + num(b) + '.',
        ];
      }
      const {step} = mapMove(p), end = algebra.target + step;
      return [
        'כאן x ' + (step > 0 ? 'קטן' : 'גדל') + ' ב־' + Math.abs(step) + '. לאיזה כיוון פונה החץ במפה?',
        'ההזזה מתאימה, אבל כאן היא נגמרת ב־' + num(end + 1) + '. איפה נגמר החץ במפה?',
      ];
    }
    case 'scale': {
      if (lv === 2) return [
        'כאן השטח גדל רק פי x. הרוחב גדל פי x, וגם הגובה גדל פי x. מה זה עושה לשטח?',
        'כאן ' + ltr('x²') + ' מתווסף לשטח הישן. אם כל צלע גדלה פי 2, כמה עותקים של התכנית נכנסים בדגם?',
      ];
      return [
        'כאן x ' + (/−/.test(algebra.equations[1]) ? 'מוחסר מהמידה שבתכנית' : 'מתווסף למידה שבתכנית') + '. קראי שוב מה x מסמן. הוא עונה על השאלה פי כמה.',
        ltr('x²') + ' מתאים לשטח, כי הוא גדל בשני כיוונים. ' + (lv === 0 ? 'הרוחב הוא' : 'ההיקף הוא') + ' אורך אחד.',
      ];
    }
    case 'chance': return [
      'השבר הזה הפוך. ' + (lv === 2 ? 'כל הזוגות' : 'כל האסימונים') + ' כתובים למעלה והכוכבים למטה. מה סופר המונה?',
      'כאן מחברות את הכוכבים עם כל ' + (lv === 2 ? 'הזוגות' : 'האסימונים') + '. הסכום גדול מ־1, והסיכוי המבוקש קטן מ־1.',
    ];
    case 'growth':
      if (lv === 0) return [
        'כאן התוספת של ' + g.step + ' נספרת גם בשלב 1. כמה אריחים היו בשלב 1?',
        'כאן כל מעבר מוסיף רק אריח אחד. כמה אריחים נוספו בציור בכל שורה חדשה?',
      ];
      if (lv === 1) return [
        'כאן השורה והעמודה באותו אורך, ולכן האריח שבפינה נספר פעמיים.',
        'הביטוי הזה סופר את כל אריחי הריבוע. השאלה היא רק על האריחים שנוספו.',
      ];
      return [
        'כאן מחברות את הגובה והרוחב ומקבלות אורך. איך סופרות אריחים שמסודרים בשורות?',
        'כאן התוספת ' + g.extra + ' נספרת פעם אחת בלבד. בכמה שורות בציור היא מופיעה?',
      ];
  }
}

function operationReasons(p, algebra) {
  const g = p.g, lv = p.level;
  const oneSided = 'הצעד הזה משנה רק אגף אחד, ולכן השוויון נשבר. ';
  switch (p.id) {
    case 'linear':
      if (lv === 0) return [
        'השוויון נשמר, אבל עכשיו כתוב באגף השמאלי ' + ltr(coefficient(g.rate) + ' + ' + 2 * g.base) + '. מחיר הפתיחה גדל ולא התבטל.',
        'אחרי החילוק מחיר הפתיחה נשאר באגף השמאלי בתור 1. חפשי צעד שישאיר שם 0.',
      ];
      if (lv === 1) return [
        'השוויון נשמר, אבל עכשיו כתוב באגף השמאלי ' + times(2 * g.otherRate) + '. מרחק הריצה גדל ולא התבטל.',
        'הצעד הזה מסיר את היתרון ומשאיר באגף השמאלי ' + times(g.otherRate) + '. ביקשנו לבטל דווקא את מרחק הריצה.',
      ];
      return [
        'השוויון נשמר, אבל באגף השמאלי עדיין כתוב ' + times(g.x2 - g.x1) + '. חפשי צעד שישאיר x אחד.',
        'אחרי הכפל כתוב באגף השמאלי ' + times((g.x2 - g.x1) ** 2) + '. חפשי צעד שישאיר x אחד.',
      ];
    case 'balance': return g.rightBoxes ? [
      oneSided + 'מה צריך לקרות באותו זמן בכף השמאלית?',
      'האיזון נשמר, אבל עכשיו יש בכף הימנית ' + boxes(2 * g.rightBoxes) + '. רצינו שלא יישארו שם קופסאות.',
    ] : [
      'האיזון נשמר, אבל עכשיו יש בכף השמאלית ' + units(2 * g.leftUnits) + ' ליד הקופסאות. רצינו להסיר אותן.',
      oneSided + 'מה צריך לקרות באותו זמן בכף הימנית?',
    ];
    case 'graph': {
      if (lv === 2) return [
        'הוספת 2 משנה את הסכום, ו־x עדיין מופיע פעמיים. איזו פעולה תשאיר x אחד?',
        'הסכום כבר שווה לפעמיים x. ההכפלה מרחיקה אותנו מ־x אחד.',
      ];
      const {step} = mapMove(p);
      return [
        'אחרי הצעד הזה כתוב באגף השמאלי ' + ltr('x ' + (step < 0 ? '− ' : '+ ') + 2 * Math.abs(step)) + '. ההזזה גדלה ולא התבטלה.',
        'הצעד הזה משנה רק את האגף הימני. באגף השמאלי ההזזה עדיין כתובה ליד x.',
      ];
    }
    case 'scale': {
      const small = lv === 0 ? g.w : lv === 1 ? 2 * (g.w + g.h) : g.w * g.h, x = lv === 2 ? ltr('x²') : 'x';
      return [
        'השוויון נשמר, אבל ' + x + ' עדיין מוכפל ב־' + small + '. חיסור לא מבטל כפל.',
        'אחרי הצעד הזה ' + x + ' מוכפל ב־' + small * small + '. חפשי פעולה שמבטלת כפל ב־' + small + '.',
      ];
    }
    case 'chance': {
      const den = lv === 2 ? g.aN * g.bN : lv === 1 ? g.total : g.n, top = lv === 2 ? times(g.a) : 'x';
      return [
        'אחרי הצעד הזה המכנה הוא ' + den * den + '. הוא גדל ולא התבטל.',
        'השוויון נשמר, אבל ' + top + ' עדיין מחולק ב־' + den + '. חיבור לא מבטל חילוק.',
      ];
    }
    case 'growth':
      if (lv === 0) return [
        'השוויון נשמר, אבל עכשיו כתוב באגף השמאלי ' + 2 * g.start + ' במקום ' + g.start + '. אריחי שלב 1 עוד בחשבון.',
        oneSided + 'וגם אריחי שלב 1 נשארו באגף השמאלי.',
      ];
      if (lv === 1) return [
        'כפל של שתי הצלעות סופר שטח שלם. בין שני החלקים כתוב חיבור, כי סופרות שורה ועוד עמודה.',
        'בין שני החלקים כתוב סימן פלוס. כמה x מקבלות מ־x ועוד x?',
      ];
      return [
        'כך התוספת ' + g.extra + ' נספרת בשורה אחת בלבד. בכמה שורות בציור היא מופיעה?',
        'חיבור הצלעות נותן אורך. לפני הסוגריים כתוב כפל, והוא סופר אריחים.',
      ];
  }
}

// `index` is the position in the authored list, where 0 is the right choice.
export function choiceFeedback(p, algebra, phase, index) {
  return (phase === 'equation' ? equationReasons : operationReasons)(p, algebra)[index - 1];
}

// A number that comes from a recognisable slip gets that slip named.
function knownSlip(p, algebra, n) {
  const g = p.g, lv = p.level, target = algebra.target;
  if (n === target) return '';
  switch (p.id) {
    case 'linear': {
      if (lv === 0) return n === g.rate * target ? n + ' ₪ הוא התשלום על כל הקילומטרים יחד. כל קילומטר עולה ' + g.rate + ' ₪.' : '';
      if (lv === 1) return n === g.otherBase ? 'זה היתרון כולו, במטרים. בכל שנייה נסגרים ממנו ' + metres(g.rate - g.otherRate) + '.' : '';
      return n === g.y2 - g.y1 ? 'זה התשלום על ' + (g.x2 - g.x1) + ' ק״מ יחד. x הוא המחיר לקילומטר אחד.' : '';
    }
    case 'balance': {
      const count = g.leftBoxes - g.rightBoxes;
      return n === count * target ? 'זאת המסה של ' + boxes(count) + ' יחד. x הוא המסה של קופסה אחת.' : '';
    }
    case 'graph': {
      const i = p.seed % 2;
      if (lv === 2) return n === g.start[i] + g.far[i] ? 'זה סכום שתי הכתובות, והוא שווה לפעמיים x.' : n === -target ? 'בדקי את הסימן. באיזה צד של האפס נמצא האמצע?' : '';
      const {step} = mapMove(p);
      if (n === target + step) return 'זאת הכתובת שאחרי ההזזה. x הוא הכתובת שלפניה.';
      if (n === target + 2 * step) return 'הוספת את ההזזה עוד פעם. כדי לחזור לאחור עושות את הפעולה ההפוכה.';
      return n === -target ? 'בדקי את הסימן. באיזה צד של האפס נמצא הסמן?' : '';
    }
    case 'scale': {
      const small = lv === 0 ? g.w : lv === 1 ? 2 * (g.w + g.h) : g.w * g.h, big = small * (lv === 2 ? g.k * g.k : g.k);
      if (lv === 2 && n === g.k * g.k) return 'זה פי כמה גדל השטח, כלומר ' + ltr('x²') + '. איזה מספר כפול עצמו נותן ' + n + '?';
      return n === big - small ? 'זה ההפרש בין שתי המידות. x עונה על השאלה פי כמה.' : '';
    }
    case 'chance': {
      if (lv === 2) return n === g.a * target ? 'זה מספר הזוגות שבשניהם כוכב. x סופר רק את הכוכבים בשק ב׳.' : '';
      const total = lv === 1 ? g.total : g.n;
      return n === total - target ? 'זה מספר העיגולים. x סופר את הכוכבים.' : '';
    }
    case 'growth':
      if (lv === 0) return n === target - 1 ? 'זה מספר המעברים. שלב 1 כבר היה שם לפני המעבר הראשון.' :
        n === (target - 1) * g.step ? 'אלה כל האריחים שנוספו. x הוא מספר השלב.' : '';
      if (lv === 1) return n === target + g.offset ? 'זה אורך הצלע. x הוא מספר השלב.' : '';
      return n === target + g.extra ? 'זה מספר האריחים בכל שורה. x הוא מספר השורות.' : '';
  }
}

export function valueFeedback(p, algebra, n) {
  const [left, right] = fiveSubstitution(algebra.equations[0], n);
  if (left === right) return p.id === 'scale' ?
    'שני האגפים שווים, אבל גורם ההגדלה חייב להיות חיובי. נסי מספר חיובי.' :
    'שני האגפים שווים, אבל שלבי הבנייה מתחילים בשלב 1. נסי מספר חיובי.';
  // Chances stay fractions, as in the equation and under the bag. The left one
  // is left unreduced, so its parts are the number she wrote and the bag.
  const g = p.g, pairs = p.level === 2;
  const [mine, theirs] = p.id === 'chance' ? [
    ltr((n < 0 ? '−' : '') + Math.abs(pairs ? g.a * n : n) + '/' + (pairs ? g.aN * g.bN : g.total || g.n)),
    pairs ? chance(g.a * g.b, g.aN * g.bN) : p.level === 1 ? chance(g.unitStar, g.unitStar + g.unitDot) : chance(g.target, g.n),
  ] : [num(left), num(right)];
  return 'בהצבה התקבל ' + mine + ' באגף השמאלי ו־' + theirs + ' בימני. ' +
    (knownSlip(p, algebra, n) || 'שני האגפים צריכים להיות שווים.');
}
