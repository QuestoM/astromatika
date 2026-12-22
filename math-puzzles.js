// Every puzzle in the four worlds comes from a world, a level, an index and one
// seed. The saved flight keeps only the seed and the learner's input, so the
// numbers, the order of the options and the hidden slot must never drift.
import { deepMath } from './math-deep.js';
import { mathField } from './math-field.js';
import { roundLength } from './math-progress.js';

const math = (expression) => "\u2066" + expression + "\u2069";
export const number = (value) => String(Math.round(value * 1e3) / 1e3);
const range = (length, fn) => Array.from({ length }, (_, i) => fn(i));
export function randomSource(seed, world, level, index) {
  let state = (Number(seed) | 0) ^ Math.imul(world + 1, 73856093) ^ Math.imul(level + 1, 19349663) ^ Math.imul(index + 1, 83492791);
  return (min, max) => {
    state |= 0;
    state = state + 1831565813 | 0;
    let value = Math.imul(state ^ state >>> 15, state | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return min + Math.floor(((value ^ value >>> 14) >>> 0) / 4294967296 * (max - min + 1));
  };
}
function result(prompt, display, correct, nearby, hint, explanation, visual = {}) {
  return { prompt, display, correct, nearby, hint, explanation, ...visual };
}
function sequence(values, hidden, hint, explanation, nearby) {
  const prompt = hidden === values.length - 1 ? "איזה מספר ממשיך את הסדרה?" : "איזה מספר מסתתר בסדרה?";
  const display = values.map((v, i) => i === hidden ? "?" : number(v)).join(" , ");
  return result(prompt, display, values[hidden], nearby, hint, explanation);
}
function sequenceTask(level, i, pick) {
  const a = pick(2, 6), d = pick(2, 5), b = pick(6, 9);
  if (level === 0) {
    if (i <= 1) {
      const step = i === 0 ? d : -d;
      const values = range(5, (j) => (i === 0 ? a : 7 * d + a) + j * step);
      return sequence(
        values,
        4,
        "חשבי מה השתנה בין שני המספרים הראשונים. בדקי אם אותה קפיצה חוזרת גם בהמשך.",
        "בכל צעד " + (step > 0 ? "מוסיפים " : "מחסירים ") + d + ". לכן הצעד האחרון הוא " + math(values[3] + (step > 0 ? " + " : " − ") + d + " = " + values[4]) + ".",
        [values[3], values[4] + step, values[4] - 1]
      );
    }
    if (i === 2) {
      const v3 = range(6, (j) => a + j * d);
      return sequence(
        v3,
        3,
        "התחילי בצד שמאל. מה גודל הקפיצה לפני המקום הריק?",
        "ההפרש הוא " + d + ". משמאל למקום החסר נמצא " + v3[2] + ", ולכן " + math(v3[2] + " + " + d + " = " + v3[3]) + ". עוד קפיצה כזאת מביאה ל־" + v3[4] + ".",
        [v3[2], v3[4], v3[3] + 1]
      );
    }
    if (i === 3) {
      const v3 = range(5, (j) => a * 2 ** j);
      return sequence(
        v3,
        4,
        "נסי להכפיל את המספר הראשון ב־2. האם זה עובד גם על המספר הבא?",
        "כל מספר גדול פי שניים מהמספר שלפניו. לכן " + math(v3[3] + " × 2 = " + v3[4]) + ".",
        [v3[3] + 2, v3[3] + a, v3[4] * 2]
      );
    }
    const v2 = range(7, (j) => a + Math.floor(j / 2) * (d + b) + j % 2 * d);
    return sequence(
      v2,
      6,
      "חשבי את ארבע הקפיצות הראשונות. אילו שתי קפיצות מתחלפות?",
      "הקפיצות הן " + math("+" + d + ", +" + b + ", +" + d + ", +" + b) + " וכן הלאה. הקפיצה האחרונה היא " + b + ", ולכן " + math(v2[5] + " + " + b + " = " + v2[6]) + ".",
      [v2[5] + d, v2[5] + 1, v2[6] + d]
    );
  }
  if (level === 1) {
    if (i === 0) {
      const v3 = range(6, (j) => a + j * 0.5);
      return sequence(
        v3,
        5,
        "אפשר לחשוב על כל מספר שלם כשני חצאים. כמה חצאים נוספו בכל צעד?",
        "בכל צעד מוסיפים חצי, כלומר 0.5. לכן " + math(v3[4] + " + 0.5 = " + v3[5]) + ".",
        [v3[4] + 1, v3[4] + 0.25, v3[4] + 1.5]
      );
    }
    if (i === 1) {
      const v3 = range(6, (j) => a + j * d + j * (j - 1) / 2);
      return sequence(
        v3,
        5,
        "רשמי את ההפרשים בין המספרים. מה קורה להפרש אחרי כל צעד?",
        "ההפרשים מתחילים ב־" + d + " וגדלים בכל פעם ב־1. אחרי קפיצה של " + (d + 3) + " באה קפיצה של " + (d + 4) + ". מקבלים " + math(v3[4] + " + " + (d + 4) + " = " + v3[5]) + ".",
        [v3[4] + d + 3, v3[4] + d + 5, v3[4] + d]
      );
    }
    if (i === 2) {
      const v3 = range(6, (j) => a * Math.pow(2, 5 - j));
      return sequence(
        v3,
        3,
        "נסי לחלק כל מספר ב־2. את יכולה לבדוק את התוצאה גם מול המספר שאחרי המקום החסר.",
        "בכל צעד לוקחים חצי. " + math(v3[2] + " ÷ 2 = " + v3[3]) + ", ואחר כך " + math(v3[3] + " ÷ 2 = " + v3[4]) + ".",
        [v3[2] - 2, v3[4], v3[3] + 2]
      );
    }
    if (i === 3) {
      const v3 = range(7, (j) => j % 2 ? 20 + b + Math.floor(j / 2) * b : a + Math.floor(j / 2) * d);
      return sequence(
        v3,
        6,
        "קראי רק את המספרים במקומות 1, 3 ו־5. איזה מספר שייך למקום 7?",
        "יש כאן שתי סדרות משולבות. במקומות האי־זוגיים מוסיפים " + d + " בכל פעם, ולכן " + math(v3[4] + " + " + d + " = " + v3[6]) + ". במקומות הזוגיים מוסיפים " + b + ".",
        [v3[5] + b, v3[4] + b, v3[6] + 1]
      );
    }
    const v2 = [a, b];
    while (v2.length < 6) v2.push(v2.at(-1) + v2.at(-2));
    return sequence(
      v2,
      5,
      "חברי את שני המספרים הראשונים והשווי למספר השלישי. האם הקשר חוזר?",
      "כל מספר, החל מהשלישי, הוא סכום שני המספרים שלפניו. לכן " + math(v2[3] + " + " + v2[4] + " = " + v2[5]) + ".",
      [v2[4] + v2[2], v2[4] * 2, v2[5] + a]
    );
  }
  if (i === 0) {
    const v2 = range(6, (j) => a + j * 0.25);
    return sequence(
      v2,
      3,
      "רבע הוא 0.25. בדקי כמה רבעים נוספו בכל קפיצה.",
      "כל קפיצה מוסיפה רבע. " + math(v2[2] + " + 0.25 = " + v2[3]) + ". עוד רבע מביא ל־" + v2[4] + ".",
      [v2[3] + 0.25, v2[3] - 0.25, v2[3] + 0.5]
    );
  }
  if (i === 1) {
    const v2 = [a];
    while (v2.length < 6) v2.push(v2.at(-1) * 2 - 1);
    return sequence(
      v2,
      5,
      "נסי להכפיל מספר ב־2. בכמה התוצאה גדולה מהמספר הבא בסדרה?",
      "בכל צעד מכפילים ב־2 ומחסירים 1. לכן " + math(v2[4] + " × 2 − 1 = " + v2[5]) + ".",
      [v2[4] * 2, v2[4] * 2 + 1, v2[5] - 2]
    );
  }
  if (i === 2) {
    const v2 = range(6, (j) => a + j * d + j * (j - 1));
    return sequence(
      v2,
      3,
      "השווי בין שתי הקפיצות הראשונות. בכמה גדלה כל קפיצה?",
      "הקפיצות גדלות ב־2. הקפיצה השלישית היא " + (d + 4) + ", ולכן " + math(v2[2] + " + " + (d + 4) + " = " + v2[3]) + ". הקפיצה שאחריה היא " + (d + 6) + ".",
      [v2[2] + d + 2, v2[2] + d + 6, v2[3] + 1]
    );
  }
  if (i === 3) {
    const v2 = [a];
    while (v2.length < 7) v2.push(v2.length % 2 ? v2.at(-1) * 2 : v2.at(-1) + d);
    return sequence(
      v2,
      6,
      "בדקי בנפרד את הצעד הראשון ואת הצעד השני. אחר כך נסי לחזור על שני הצעדים.",
      "פעם מכפילים ב־2 ופעם מוסיפים " + d + ". בצעד שלפני המקום החסר כבר הכפלנו, ולכן עכשיו " + math(v2[5] + " + " + d + " = " + v2[6]) + ".",
      [v2[5] * 2, v2[5] - d, v2[5] + 2 * d]
    );
  }
  const v = range(8, (j) => j % 2 ? 8 * b - Math.floor(j / 2) * d : a * 2 ** Math.floor(j / 2));
  return sequence(
    v,
    5,
    "דמייני שני שבילים. מקום 6 שייך לשביל של המקומות 2, 4 ו־8.",
    "במקומות הזוגיים מחסירים " + d + " בכל צעד. במקום 6 נמצא " + math(v[3] + " − " + d + " = " + v[5]) + ". במקומות האי־זוגיים מכפילים ב־2.",
    [v[3] + d, v[3] - 2 * d, v[4] * 2]
  );
}
function operatorTask(level, i, pick) {
  const a = pick(3, 8), b = pick(2, 6), k = pick(2, 4);
  function op(rule, question, value, distractors, hint, explanation, prompt = "מה התוצאה לפי הכלל החדש?") {
    return result(prompt, rule + "\n" + question, value, distractors, hint, explanation);
  }
  if (level === 0) {
    if (i === 0) return op(
      "a ★ b = a + b + 1",
      a + " ★ " + b + " = ?",
      a + b + 1,
      [a + b, a * b, a + b - 1],
      "האות a שומרת מקום למספר הראשון, ו־b לשני. חברי את שני המספרים ואז הוסיפי 1.",
      "מחליפים כל אות במספר שבמקומה. מקבלים " + math(a + " + " + b + " + 1 = " + (a + b + 1)) + "."
    );
    if (i === 1) return op(
      "a ◆ b = 2 × a + b",
      a + " ◆ " + b + " = ?",
      2 * a + b,
      [2 * (a + b), a + 2 * b, a + b],
      "הכפילי רק את המספר שמשמאל לסימן ב־2. אחר כך הוסיפי את המספר שמימין.",
      "המספר הראשון הוא " + a + " והשני הוא " + b + ". מציבים ומחשבים " + math("2 × " + a + " + " + b + " = " + (2 * a + b)) + "."
    );
    if (i === 2) return op(
      "a ◇ b = a × b − 2",
      a + " ◇ " + b + " = ?",
      a * b - 2,
      [a * b + 2, a * b, a + b - 2],
      "חשבי את המכפלה לפני החיסור.",
      "תחילה " + math(a + " × " + b + " = " + a * b) + ". מהתוצאה מחסירים 2 ומקבלים " + (a * b - 2) + "."
    );
    if (i === 3) {
      const x = a + b;
      return op(
        "a ★ b = 3 × a − b",
        x + " ★ " + b + " = ?",
        3 * x - b,
        [3 * (x - b), 3 * x + b, x - b],
        "הכפילי תחילה את המספר הראשון ב־3. את המספר השני מחסירים רק בסוף.",
        "שומרים על סדר המספרים. מחשבים " + math("3 × " + x + " − " + b + " = " + (3 * x - b)) + "."
      );
    }
    return op(
      "a ◆ b = a + 2 × b",
      "? ◆ " + b + " = " + (a + 2 * b),
      a,
      [a + b, a + 2 * b, 2 * a],
      "המספר החסר הוא הראשון. כבר ידוע כמה הוסיפו לו. איך מבטלים את התוספת?",
      "התוספת היא " + math("2 × " + b + " = " + 2 * b) + ". כדי למצוא את המספר הראשון מחסירים אותה מהתוצאה. " + math(a + 2 * b + " − " + 2 * b + " = " + a) + ".",
      "איזה מספר מתאים במקום סימן השאלה?"
    );
  }
  if (level === 1) {
    if (i === 0) return op(
      "a ◆ b = 10 × a + 5 × b",
      a + " ◆ " + b + " = ?",
      10 * a + 5 * b,
      [10 * (a + b), 5 * a + 10 * b, 10 * a + b],
      "חשבי שתי מכפלות בנפרד. הכפילי את הראשון ב־10 ואת השני ב־5.",
      "המכפלות הן " + 10 * a + " ו־" + 5 * b + ". מחברים אותן ומקבלים " + math(10 * a + " + " + 5 * b + " = " + (10 * a + 5 * b)) + "."
    );
    if (i === 1) return op(
      "a ★ b = (a + b) × " + k,
      a + " ★ " + b + " = ?",
      (a + b) * k,
      [a + b * k, a * b + k, a + b + k],
      "הסוגריים אומרים שצריך למצוא קודם את הסכום.",
      "בתוך הסוגריים מתקבל " + (a + b) + ". עכשיו " + math(a + b + " × " + k + " = " + (a + b) * k) + "."
    );
    if (i === 2) {
      const x2 = b * k;
      return op(
        "a ◇ b = a ÷ b + b",
        x2 + " ◇ " + b + " = ?",
        k + b,
        [k, k * b, k + 2 * b],
        "החליפי את שתי ההופעות של b באותו מספר. בצעי את החילוק תחילה.",
        "מקבלים " + math(x2 + " ÷ " + b + " + " + b) + ". המנה היא " + k + ", ולכן התוצאה היא " + (k + b) + "."
      );
    }
    if (i === 3) return op(
      "a ◆ b = 2 × a + b",
      a + " ◆ ? = " + (2 * a + b),
      b,
      [a, b + 2, 2 * b],
      "החלק שכבר ידוע הוא פעמיים המספר הראשון. החסירי אותו מהתוצאה.",
      "פעמיים " + a + " הם " + 2 * a + ". המספר השני משלים את הסכום, ולכן " + math(2 * a + b + " − " + 2 * a + " = " + b) + ".",
      "איזה מספר חסר בפעולה?"
    );
    const x = a * b;
    return op(
      "a ★ b = a × b + a",
      "(" + a + " ★ " + b + ") ★ 2 = ?",
      3 * (x + a),
      [2 * (x + a), 3 * x + a, x + a + 2],
      "התחילי בפעולה שבתוך הסוגריים. התוצאה שלה תהיה המספר הראשון בפעולה הבאה.",
      "בתוך הסוגריים מתקבל " + math(a + " × " + b + " + " + a + " = " + (x + a)) + ". מפעילים שוב את אותו הכלל ומקבלים " + math(x + a + " × 2 + " + (x + a) + " = " + 3 * (x + a)) + "."
    );
  }
  if (i === 0) {
    const x = a * 2, y = b * 2;
    return op(
      "a ◇ b = (a + b) ÷ 2",
      x + " ◇ " + y + " = ?",
      a + b,
      [x + y, x + y / 2, x * y / 2],
      "חברי תחילה את שני המספרים. את כל הסכום חלקי בשניים.",
      "הסכום הוא " + (x + y) + ". מחצית מהסכום היא " + math(x + y + " ÷ 2 = " + (a + b)) + "."
    );
  }
  if (i === 1) {
    const x = a * b;
    return op(
      "a ◆ b = a × b − a ÷ b",
      x + " ◆ " + b + " = ?",
      x * b - a,
      [x * b + a, x * b - b, x * b],
      "חשבי בנפרד את המכפלה ואת המנה. אז החסירי את המנה מהמכפלה.",
      "המכפלה היא " + x * b + " והמנה היא " + a + ". לכן " + math(x * b + " − " + a + " = " + (x * b - a)) + "."
    );
  }
  if (i === 2) return op(
    "a ★ b = 5a + 6b + ab ÷ a",
    a + " ★ " + b + " = ?",
    5 * a + 7 * b,
    [5 * a + 6 * b, 5 * a + 6 * b + a, 5 * a + 6 * b + a * b],
    "כשכותבים סימנים צמודים, הכוונה לכפל. למשל " + math("5a = 5 × a") + " וגם " + math("ab = a × b") + ". בחלק האחרון חשבי את המכפלה לפני החילוק.",
    "שלושת החלקים הם " + 5 * a + ", " + 6 * b + " ו־" + b + ". החלק האחרון שווה " + b + " כי " + math("(" + a + " × " + b + ") ÷ " + a + " = " + b) + ". סכומם הוא " + (5 * a + 7 * b) + "."
  );
  if (i === 3) return op(
    "a ◆ b = " + k + " × a + 2 × b",
    "? ◆ " + b + " = " + (k * a + 2 * b),
    a,
    [k * a, a + b, a * k + 2 * b],
    "עבדי מהסוף. הסירי את התוספת של פעמיים המספר השני, ואז בטלי את הכפל.",
    "מחסירים " + 2 * b + " מהתוצאה ונשארים עם " + k * a + ". מחלקים ב־" + k + " ומקבלים " + a + ".",
    "איזה מספר ראשון ייתן את התוצאה הזאת?"
  );
  return op(
    "a ★ b = 2 × a + b\na ◆ b = a × b − 1",
    "(" + a + " ★ " + b + ") ◆ " + k + " = ?",
    (2 * a + b) * k - 1,
    [(2 * a + b) * k, 2 * (2 * a + b) + k, a * (2 * b + k) - 1],
    "יש כאן שני סימנים שונים. התחילי בכלל של הכוכב, ואחר כך השתמשי בכלל של המעוין.",
    "הכוכב נותן " + math("2 × " + a + " + " + b + " = " + (2 * a + b)) + ". את התוצאה מציבים במעוין ומקבלים " + math(2 * a + b + " × " + k + " − 1 = " + ((2 * a + b) * k - 1)) + "."
  );
}
function machineTask(level, i, pick) {
  const start2 = pick(2, 4), m = pick(2, 4), c = pick(2, 5);
  const template = level * 5 + i;
  let inputStep = 1;
  let run, formula, rule, clue;
  switch (template) {
    case 0:
    case 3:
      run = (x2) => x2 + c;
      formula = (x2) => x2 + " + " + c;
      rule = "מוסיפים " + c + " לקלט";
      clue = "השווי כל פלט לקלט שלו. בכמה הפלט גדול יותר?";
      break;
    case 1:
      run = (x2) => x2 * m;
      formula = (x2) => x2 + " × " + m;
      rule = "מכפילים את הקלט ב־" + m;
      clue = "כמה פעמים הקלט נכנס בפלט? בדקי גם בזוג השני.";
      break;
    case 2:
      inputStep = 2;
      run = (x2) => x2 - c;
      formula = (x2) => x2 + " − " + c;
      rule = "מחסירים " + c + " מהקלט";
      clue = "הפלט קטן מהקלט. מצאי כמה נעלם בכל שורה.";
      break;
    case 4:
      run = (x2) => 2 * x2 + 1;
      formula = (x2) => "2 × " + x2 + " + 1";
      rule = "מכפילים ב־2 ומוסיפים 1";
      clue = "הכפילי קלט ב־2 והשווי לפלט. מה עוד צריך להוסיף?";
      break;
    case 5:
      run = (x2) => 2 * x2 + c;
      formula = (x2) => "2 × " + x2 + " + " + c;
      rule = "מכפילים ב־2 ומוסיפים " + c;
      clue = "נסי להכפיל את הקלט ב־2. איזו תוספת דרושה בכל הדוגמאות?";
      break;
    case 6:
      run = (x2) => 4 * x2 + 1;
      formula = (x2) => x2 + " × 4 + 1";
      rule = "מכפילים ב־4 ומוסיפים 1";
      clue = "אם הקלט גדל ב־1, בכמה גדל הפלט? נסי לכפול בגודל השינוי ולבדוק מה נשאר להוסיף.";
      break;
    case 7:
      run = (x2) => 3 * x2 - c;
      formula = (x2) => x2 + " × 3 − " + c;
      rule = "מכפילים ב־3 ומחסירים " + c;
      clue = "נסי לשלש כל קלט. בכמה התוצאה גדולה מהפלט המתאים?";
      break;
    case 8:
      inputStep = 2;
      run = (x2) => x2 / 2 + c;
      formula = (x2) => x2 + " ÷ 2 + " + c;
      rule = "מחלקים ב־2 ומוסיפים " + c;
      clue = "מצאי חצי מכל קלט. אותה תוספת מחברת כל חצי לפלט שלו.";
      break;
    case 9:
      run = (x2) => m * x2 + c;
      formula = (x2) => x2 + " × " + m + " + " + c;
      rule = "מכפילים ב־" + m + " ומוסיפים " + c;
      clue = "הקלט גדל ב־1 בין שתי השורות הראשונות. בכמה גדל הפלט? זה הכופל. כדי לחזור מהפלט לקלט, בטלי קודם את התוספת.";
      break;
    case 10:
      run = (x2) => x2 / 2 + 0.5;
      formula = (x2) => x2 + " ÷ 2 + 0.5";
      rule = "לוקחים חצי מהקלט ומוסיפים עוד חצי";
      clue = "חצי הוא 0.5. מה עוד נוסיף לחצי של כל קלט כדי להגיע לפלט?";
      break;
    case 11:
      run = (x2) => x2 * x2 + c;
      formula = (x2) => x2 + " × " + x2 + " + " + c;
      rule = "מכפילים את הקלט בעצמו ומוסיפים " + c;
      clue = "המכונה מכפילה כל מספר בעצמו. בדקי מה היא עושה אחרי הכפל.";
      break;
    case 12:
      run = (x2) => x2 * 4 - 0.5;
      formula = (x2) => x2 + " × 4 − 0.5";
      rule = "מכפילים ב־4 ומחסירים חצי";
      clue = "הפלטים משתנים ב־4 כשהקלט משתנה ב־1. מה עוד צריך לעשות אחרי הכפל ב־4?";
      break;
    case 13:
      run = (x2) => (x2 + c) / 2;
      formula = (x2) => "(" + x2 + " + " + c + ") ÷ 2";
      rule = "מוסיפים " + c + " ומחלקים את הסכום ב־2";
      clue = "הכפילי כל פלט ב־2 והשווי לקלט. כמה נוסף לפני החילוק?";
      break;
    default:
      run = (x2) => 3 * x2 + c;
      formula = (x2) => x2 + " × 3 + " + c;
      rule = "מכפילים ב־3 ומוסיפים " + c;
      clue = "תחילה פענחי את הכלל בעזרת הזוגות שבטבלה. אחר כך הפעילי את אותו הכלל פעמיים.";
      break;
  }
  const base = (start2 + (template === 2 ? c : 0)) * inputStep;
  const inputs = [base, base + inputStep, base + 3 * inputStep];
  const x = base + pick(4, 7) * inputStep;
  const out = run(x);
  const pairs = inputs.map((n) => [number(n), number(run(n))]);
  const verified = "למשל, " + math(formula(inputs[0]) + " = " + number(run(inputs[0]))) + ". ";
  const inv = [3, 9, 13].includes(template);
  if (template === 14) {
    pairs.push([number(x), "?"]);
    return result(
      "הכניסי את הקלט שבשורה האחרונה למכונה. אם תכניסי את הפלט שוב לאותה מכונה, מה יֵצא בפעם השנייה?",
      "",
      run(out),
      [out, 2 * out, run(out) - c],
      clue,
      "בכל סיבוב " + rule + ". בפעם הראשונה " + math(formula(x) + " = " + out) + ". בפעם השנייה " + math(formula(out) + " = " + run(out)) + ".",
      { pairs }
    );
  }
  pairs.push(inv ? ["?", number(out)] : [number(x), "?"]);
  const reverse = template === 3 ? number(out) + " − " + c + " = " + x : template === 9 ? "(" + number(out) + " − " + c + ") ÷ " + m + " = " + x : number(out) + " × 2 − " + c + " = " + x;
  return result(
    inv ? "איזה קלט ייתן את הפלט שבשורה האחרונה?" : "איזה פלט תיתן המכונה בשורה האחרונה?",
    "",
    inv ? x : out,
    inv ? [x + c, out, x * m] : [out + c, out - 1, x + 1],
    clue,
    "בכל שורה " + rule + ". " + verified + (inv ? "עובדים לאחור. " + math(reverse) + "." : "לכן " + math(formula(x) + " = " + number(out)) + "."),
    { pairs }
  );
}
function arrowTask(level, i, pick) {
  const template = level * 5 + i;
  const t = pick(2, 4), b = pick(1, 4);
  let top = [t, t + 2, t + 1, t + 4];
  let bottom = [b + 2];
  let calc, expression, rule, clue;
  const scaled = (mult, minus = false) => {
    const sign = minus ? " − " : " + ";
    calc = (p, q) => minus ? p - mult * q : p + mult * q;
    expression = (p, q) => number(p) + sign + (mult === 1 ? number(q) : mult + " × " + number(q));
    rule = (minus ? "מחסירים מהמספר התחתון את " : "מוסיפים למספר התחתון את ") + (mult === 1 ? "המספר העליון" : "המספר העליון כפול " + mult);
    clue = "בדקי את הצעד הראשון משמאל. " + (minus ? "כמה ירד" : "כמה נוסף") + " בין שני העיגולים התחתונים? השווי למספר שמעליהם.";
    if (minus) bottom = [mult * top.reduce((a, v) => a + v, 0) + b];
  };
  switch (template) {
    case 0:
    case 2:
    case 3:
      scaled(1);
      break;
    case 1:
    case 4:
      scaled(1, true);
      break;
    case 5:
    case 7:
      scaled(2);
      break;
    case 6:
      scaled(2, true);
      break;
    case 8:
    case 11:
      scaled(3, true);
      break;
    case 9:
    case 10:
      top = top.map((v) => v + (template === 9 ? 0.5 : 0.25));
      bottom = [b + 0.5];
      scaled(template === 9 ? 1 : 2);
      break;
    case 12:
      calc = (p, q) => (p + q) / 2;
      expression = (p, q) => "(" + p + " + " + q + ") ÷ 2";
      rule = "מחברים את שני המספרים שמהם באים החצים ולוקחים חצי מהסכום";
      clue = "נסי לחבר את שני המספרים שמובילים לאותו עיגול. מה יקרה אם תחלקי את הסכום ב־2?";
      top = range(4, (j) => bottom[0] + (j + 1) * (j + 4));
      break;
    case 13:
      calc = (p, q) => p + q / 2;
      expression = (p, q) => p + " + " + q + " ÷ 2";
      rule = "מוסיפים למספר התחתון חצי מהמספר העליון";
      clue = "השווי את השינוי בשורה התחתונה למספר שמעל החץ. איזה חלק מהמספר העליון נוסף?";
      top = top.map((v) => v * 2);
      break;
    default:
      calc = (p, q) => p / 2 + q;
      expression = (p, q) => p + " ÷ 2 + " + q;
      rule = "לוקחים חצי מהמספר התחתון ומוסיפים את המספר העליון";
      clue = "חלקי את המספר התחתון הראשון ב־2, ואז הוסיפי את המספר העליון הראשון. בדקי את הכלל גם בצעד הבא.";
      bottom = [2 * (b + t)];
      {
        const path = [bottom[0], 2 * (b + t + 1), 2 * (b + t + 4), 2 * (b + t + 2), 2 * (b + t + 6)];
        top = range(4, (j) => path[j + 1] - path[j] / 2);
      }
      break;
  }
  for (const q of top) bottom.push(calc(bottom.at(-1), q));
  const missingTop = [3, 6, 13].includes(template);
  const hidden = missingTop ? template === 3 ? 2 : 3 : [0, 1, 5, 10].includes(template) ? 4 : 2;
  const correct = missingTop ? top[hidden] : bottom[hidden];
  const step = missingTop ? hidden : hidden - 1;
  const topLabels = top.map((q, j) => missingTop && j === hidden ? "?" : number(q));
  const bottomLabels = bottom.map((p, j) => !missingTop && j === hidden ? "?" : number(p));
  const example = [0, 1, 2, 3].find((j) => missingTop ? j !== hidden : j !== hidden && j + 1 !== hidden);
  const known = math(expression(bottom[example], top[example]) + " = " + number(bottom[example + 1]));
  let last;
  if (missingTop) {
    const diff = Math.abs(bottom[step + 1] - bottom[step]);
    const inverse = template === 6 ? diff + " ÷ 2 = " + number(correct) : template === 13 ? diff + " × 2 = " + number(correct) : number(bottom[step + 1]) + " − " + number(bottom[step]) + " = " + number(correct);
    last = "השינוי בשורה התחתונה הוא " + number(diff) + ". כדי למצוא את המספר שמעל החץ מחשבים " + math(inverse) + ".";
  } else {
    last = "במקום החסר נקבל " + math(expression(bottom[step], top[step]) + " = " + number(correct)) + ".";
  }
  return result(
    missingTop ? "איזה מספר חסר מעל החץ?" : "איזה מספר חסר במסלול החצים?",
    "",
    correct,
    [bottom[step] + top[step], bottom[step] - top[step], correct + 2, correct - 1],
    clue,
    "בכל צעד " + rule + ". לדוגמה, " + known + ". " + last,
    { diagram: { top: topLabels, bottom: bottomLabels } }
  );
}
export const worlds = [sequenceTask, operatorTask, machineTask, arrowTask];
export function getQuestion(world, level, index, seed = 0, field = false) {
  if (!Number.isInteger(world) || !worlds[world] || !Number.isInteger(level) || level < 0 || level >= deepMath.labels.length || !Number.isInteger(index) || index < 0 || index > 4) throw new RangeError("Invalid puzzle location");
  const pick = randomSource(seed, world, level, index);
  const { correct, nearby, ...content } = level >= 3
    ? deepMath.question(world, field, level, index, pick)
    : field
    ? mathField.question(world, level, index, pick)
    : worlds[world](level, index, pick);
  const correctLabel = number(correct);
  const options = [correctLabel];
  for (const candidate of [...nearby, correct + 1, correct - 1, correct + 2, correct + 3, correct + 4]) {
    const label = number(candidate);
    if (candidate >= 0 && !options.includes(label)) options.push(label);
    if (options.length === 4) break;
  }
  for (let j = options.length - 1; j > 0; j--) {
    const position = pick(0, j);
    [options[j], options[position]] = [options[position], options[j]];
  }
  return { ...content, options, answer: options.indexOf(correctLabel) };
}

// Compare what is shown, not answer order. Keep a single seed so that
// saved flights restore identically even after an optional practice round.
export function replaySeed(world, level, field, previous, candidate) {
  const visible = (seed, i) => {
    const q = getQuestion(world, level, i, seed, field);
    return JSON.stringify([q.prompt, q.display, q.diagram, q.pairs]);
  };
  const before = Array.from({ length: 5 }, (_, i) => visible(previous, i));
  let best = candidate, fewest = 6;
  for (let i = 0; i < 32; i++) {
    const duplicates = before.filter((old, pos) => old === visible(candidate, pos)).length;
    if (!duplicates) return candidate;
    if (duplicates < fewest) { best = candidate; fewest = duplicates; }
    candidate = (candidate + 7919) % 2147483647;
  }
  return best;
}

// The seed alone decides the round. The exam and the daily challenge rotate
// between the planets; their item tables keep saved flights identical.
export function flightQuestions({ world, level, seed, mode, field }) {
  const exam = mode === 'exam', mixed = exam || mode === 'daily', offset = (seed % 4 + 4) % 4;
  const examItems = [[1, 3, 4], [0, 2, 4], [0, 3, 4], [2, 3, 4]];
  const advancedItems = [[2, 3, 4], [2, 3, 4], [1, 2, 3], [1, 2, 4]];
  return Array.from({ length: roundLength(mode) }, (_, i) => {
    const w = mixed ? (i + offset) % 4 : world;
    const l = exam ? i < 4 ? 1 : 2 : mode === 'daily' ? Math.min(2, Math.floor(i / 2)) : level;
    const item = exam ? (i < 4 ? examItems : advancedItems)[w][Math.abs(seed + i) % 3] : i % 5;
    return { world: w, ...getQuestion(w, l, item, seed, field) };
  });
}
