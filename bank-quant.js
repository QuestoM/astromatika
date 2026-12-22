// Three stories per family and four numerical versions of each story at every level.
// Context carries the givens. Prompt is the single question shown to the learner.
const expr = (text) => '\u2066' + text + '\u2069';
const fraction = (a, b) => expr(a + '/' + b);
const clock = (minutes) =>
  String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
const strip = (part, total, label) => ({ type: 'fraction', part, total, label });
const fractions = [
  [1, 4],
  [2, 5],
  [3, 8],
  [1, 3],
];
const laterFractions = [
  [1, 3],
  [1, 4],
  [2, 5],
  [1, 2],
];

export const quantGuides = {
  survey: {
    title: 'קוראות תרשים הצבעה',
    example: 'בסקר על חיות קיבלה הלטאה 7 קולות והצפרדע 10 קולות. בכמה קולות הובילה הצפרדע?',
    explanation: 'הפס הארוך שייך לצפרדע. בשני הפסים אפשר להתאים את 7 הקולות הראשונים אלה לאלה. לצפרדע נותרו עוד 3 קולות.',
  },
  inventory: {
    title: 'מה נכנס ומה יצא?',
    example: 'במחסן היו 4 קופסאות של 9 עפרונות. חילקו 7. כמה נשארו?',
    explanation: 'בארבע הקופסאות היו 36 עפרונות. אחרי החלוקה נשארו 29.',
  },
  mixture: {
    title: 'החלק והמשקה השלם',
    example: 'בכוס של 180 מ״ל, שליש מהמשקה הוא תרכיז והשאר מים. כמה מים בכוס?',
    explanation: 'שליש מ־180 הוא 60 מ״ל תרכיז. המים ממלאים את שאר הכוס, כלומר 120 מ״ל.',
  },
  shares: {
    title: 'כמה שווה חלק אחד?',
    example: 'מחלקים 28 חרוזים. לרות מגיעים 3 חלקים ולגל חלק אחד. כמה תקבל רות?',
    explanation: 'יש 4 חלקים שווים. כל חלק שווה 7 חרוזים, ולכן רות תקבל 21.',
  },
  remainder: {
    title: 'שבר ממה שנשאר',
    example: 'מתוך 35 מדבקות חולקו 5. אחר כך חולקה חמישית מהמדבקות שנשארו. כמה חולקו בפעם השנייה?',
    explanation: 'בסיבוב השני היו 30 מדבקות. חמישית מ־30 היא 6.',
  },
  packing: {
    title: 'גם לשארית צריך מקום',
    example: 'במגש יש מקום ל־8 שתילים. כמה מגשים דרושים ל־25 שתילים?',
    explanation: 'שלושה מגשים מכילים 24 שתילים. השתיל האחרון זקוק למגש רביעי.',
  },
  timeline: {
    title: 'בונים ציר זמן',
    example: 'סדנה מתחילה ב־09:45. עובדים 20 דקות, נחים 5 דקות ועובדים עוד 10. מתי מסיימים?',
    explanation: 'אחרי החלק הראשון השעה 10:05. ההפסקה מסתיימת ב־10:10, והסדנה ב־10:20.',
  },
  rectangle: {
    title: 'מסביב למלבן ובתוכו',
    example: 'מידות חצר הן 7 מטרים על 3 מטרים. פתח של מטר אחד נשאר בלי גדר. כמה מטרים מגדרים?',
    explanation: 'שתי צלעות של 7 ושתי צלעות של 3 נותנות היקף של 20 מטרים. דרושים 19 מטרים של גדר.',
  },
  rates: {
    title: 'קצב עבודה',
    example: 'מדפסת מדפיסה 21 דפים ב־3 דקות. כמה תדפיס ב־5 דקות באותו קצב?',
    explanation: 'בכל דקה היא מדפיסה 7 דפים. בחמש דקות תדפיס 35.',
  },
  shopping: {
    title: 'חשבון בשקלים',
    example: 'שלוש מחברות עולות 8 שקלים כל אחת. המשלוח עולה 4 שקלים. מה העודף משטר של 50?',
    explanation: 'המחברות עולות 24 שקלים. עם המשלוח משלמים 28 שקלים ומקבלים 22 שקלים עודף.',
  },
  average: {
    title: 'הממוצע והסכום',
    example: 'בשלושה תאים יש בממוצע 12 כדורים לתא. בשניים מהם יש 10 ו־15. כמה בשלישי?',
    explanation: 'בשלושת התאים יחד יש 36 כדורים. בשני התאים הראשונים יש 25 כדורים, ולכן בשלישי יש 11.',
  },
  motion: {
    title: 'מרחק בין שני נעים',
    example: 'שני רובוטים במרחק 45 מטרים נעים זה לקראת זה. אחד עובר 4 מטרים בדקה והשני 5. מתי ייפגשו?',
    explanation: 'בכל דקה המרחק ביניהם קטן ב־9 מטרים. אחרי 5 דקות המרחק נסגר.',
  },
  combinations: {
    title: 'סופרים בלי לפספס',
    example: 'יש 3 צבעים לחולצה ו־2 דגמים של כיס. כמה עיצובים מתקבלים מבחירה אחת מכל סוג?',
    explanation: 'לכל אחד משלושת הצבעים יש שתי אפשרויות לכיס. יחד מתקבלים 6 עיצובים.',
  },
};

const stocks = [
  ['במחסן האיור', 'עפרונות', 'חבילות', 'חבילה'],
  ['במרכז החלוקה', 'תפוחים', 'ארגזים', 'ארגז'],
  ['בעמדת ההרשמה', 'כרטיסים', 'מעטפות', 'מעטפה'],
];
function inventory(level, v) {
  const [place, unit, packs, pack] = stocks[v % 3];
  const n = 4 + (v % 8),
    size = 6 + (v % 7),
    opened = 15 + v,
    sent = 9 + 2 * v,
    returned = 2 + (v % 4);
  if (level === 1)
    return {
      context: `${place} היו ${n} ${packs}. בכל ${pack} היו ${size} ${unit}. חילקו ${sent} ${unit}.`,
      prompt: `כמה ${unit} נשארו?`,
      value: n * size - sent,
      unit,
      wrong: [n * size, n * size + sent, n + size + sent, (n - 1) * size],
      why: [
        'זו הכמות שהייתה בהתחלה. מה השתנה אחרי החלוקה?',
        'חילקו, לכן הכמות צריכה לקטון.',
        `כאן חיברת את כל המספרים. בכל ${pack} יש ${size} ${unit}.`,
        `כאן ספרת פחות אריזות. בדקי כמה ${packs} היו.`,
      ],
      hint: 'חשבי כמה היו בכל האריזות יחד, ואז עדכני את הכמות אחרי החלוקה.',
      explanation: `בהתחלה היו ${expr(n + ' × ' + size + ' = ' + n * size)}. אחרי החלוקה נשארו ${expr(n * size + ' − ' + sent + ' = ' + (n * size - sent))}.`,
    };
  if (level === 2)
    return {
      context: `${place} היו ${opened} ${unit} בודדים. הגיעו ${n} ${packs} של ${size} ${unit}. חילקו ${sent} ${unit}, ומתוכם הוחזרו ${returned}.`,
      prompt: `כמה ${unit} יש כעת?`,
      value: opened + n * size - sent + returned,
      unit,
      wrong: [
        opened + n * size - sent,
        opened + n * size - sent - returned,
        n * size - sent + returned,
        opened + n * size + returned,
      ],
      why: [
        'כאן חסר מה שהוחזר. הוא נכנס שוב למלאי.',
        'מה שהוחזר נכנס למלאי, ולא יוצא ממנו.',
        `כאן חסרים ה${unit} הבודדים שהיו בהתחלה.`,
        'כאן עוד לא ירד מה שחילקו.',
      ],
      hint: 'רשמי ארבע תנועות במלאי. הכמות שהוחזרה נכנסת שוב למחסן.',
      explanation: `נוספו ${n * size} ${unit}. בסוף יש ${expr(opened + ' + ' + n * size + ' − ' + sent + ' + ' + returned + ' = ' + (opened + n * size - sent + returned))}.`,
    };
  const left = opened + n * size - sent;
  return {
    context: `${place} היו ${opened} ${unit} בודדים. נוספו ${packs}. בכל ${pack} היו ${size} ${unit}. לאחר שחילקו ${sent} ${unit}, נותרו ${left}.`,
    prompt: `כמה ${packs} נוספו?`,
    value: n,
    unit: packs,
    wrong: [n + 1, n - 1, n + 2, n * size],
    why: [
      `בדקי לפי הסיפור: עם כל כך הרבה ${packs} היו נשארים יותר מ־${left}.`,
      `בדקי לפי הסיפור: עם כל כך מעט ${packs} היו נשארים פחות מ־${left}.`,
      `בדקי לפי הסיפור: עם כל כך הרבה ${packs} היו נשארים יותר מ־${left}.`,
      `זה מספר ה${unit} שהגיעו. שאלו על מספר ה${packs}.`,
    ],
    hint: 'החזירי בחשבון את מה שחולק. הפרידי את הפריטים שהיו שם עוד לפני שהאריזות הגיעו.',
    explanation: `לפני החלוקה היו ${left + sent} ${unit}. האריזות הביאו ${left + sent - opened}, כלומר ${expr(left + sent - opened + ' ÷ ' + size + ' = ' + n)} אריזות.`,
  };
}

const liquids = [
  ['לימונדה', 'תרכיז לימון'],
  ['תה קר', 'תמצית תה'],
  ['צבע לציור', 'צבע מרוכז'],
];
function mixture(level, v) {
  const [label, ingredient] = liquids[v % 3],
    [a, b] = fractions[v % 4];
  const unit = 'מ״ל',
    one = 25 + 5 * v,
    volume = one * b,
    concentrate = one * a,
    water = volume - concentrate;
  const intro = `להכנת ${label} מערבבים ${ingredient} ומים בלבד.`;
  if (level === 1)
    return {
      context: `${intro} בקנקן יש ${volume} מ״ל. חלקו של החומר המרוכז בתערובת הוא ${fraction(a, b)}.`,
      visual: strip(a, b, 'החומר המרוכז מתוך הקנקן'),
      prompt: 'כמה מ״ל מים יש בקנקן?',
      value: water,
      unit,
      wrong: [concentrate, volume, volume + concentrate, water + one, one],
      why: [
        'זו הכמות של החומר המרוכז. שאלו על המים.',
        'זו כל הכמות בקנקן, מים וחומר מרוכז יחד.',
        'זה יותר ממה שיש בקנקן כולו.',
        `קרוב. בדקי כמה חלקים מתוך ${b} הם מים.`,
        `זה חלק אחד מתוך ${b}. כמה חלקים הם מים?`,
      ],
      hint: 'מצאי את נפח החומר המרוכז מתוך הנפח הכולל. שאר הנפח הוא מים.',
      explanation: `חלק אחד הוא ${one} מ״ל, ולכן יש ${concentrate} מ״ל חומר מרוכז. המים תופסים ${expr(volume + ' − ' + concentrate + ' = ' + water)} מ״ל.`,
    };
  if (level === 2) {
    const bottles = 3 + (v % 4);
    return {
      context: `${intro} מילאו ${bottles} בקבוקים. בכל בקבוק ${volume} מ״ל תערובת, והחומר המרוכז הוא ${fraction(a, b)} מנפחה.`,
      visual: strip(a, b, 'החומר המרוכז בבקבוק אחד'),
      prompt: `כמה מ״ל של ${ingredient} יש בכל הבקבוקים יחד?`,
      value: concentrate * bottles,
      unit,
      wrong: [
        concentrate,
        water * bottles,
        volume * bottles,
        one * bottles,
        (bottles + 1) * concentrate,
      ],
      why: [
        'זו הכמות בבקבוק אחד. שאלו על כל הבקבוקים.',
        `זו כמות המים. שאלו על ${ingredient}.`,
        `זו כל התערובת שבבקבוקים. שאלו רק על ${ingredient}.`,
        `כאן נספר רק חלק אחד מתוך ${b} בכל בקבוק. בדקי כמה חלקים הם ${ingredient}.`,
        'כאן נספרו יותר מדי בקבוקים. בדקי כמה מילאו.',
      ],
      hint: 'אפשר למצוא את כמות התרכיז בבקבוק אחד, ואז לעבור לכל הבקבוקים.',
      explanation: `בכל בקבוק יש ${expr(volume + ' ÷ ' + b + ' × ' + a + ' = ' + concentrate)} מ״ל חומר מרוכז. בכל הבקבוקים יחד יש ${expr(concentrate + ' × ' + bottles + ' = ' + concentrate * bottles)} מ״ל.`,
    };
  }
  const pairs = [
    [1, 3, 1, 5],
    [2, 5, 1, 4],
    [3, 8, 1, 4],
    [2, 3, 1, 3],
  ];
  const [p, q, r, s] = pairs[v % 4],
    old = q * one,
    pure = p * one,
    target = (pure * s) / r,
    addition = target - old;
  return {
    context: `${intro} בכלי יש ${old} מ״ל תערובת ובה ${fraction(p, q)} חומר מרוכז. מוסיפים רק מים, עד שחלקו של החומר המרוכז הוא ${fraction(r, s)} מהתערובת.`,
    visual: strip(p, q, 'החומר המרוכז לפני הוספת המים'),
    prompt: 'כמה מ״ל מים הוסיפו?',
    value: addition,
    unit,
    wrong: [target, pure, old - pure, target - pure, old, addition + one],
    why: [
      'זה הנפח של כל התערובת בסוף. כמה ממנו נוסף?',
      'זו כמות החומר המרוכז. שאלו כמה מים הוסיפו.',
      'אלה המים שהיו בכלי בהתחלה. שאלו כמה הוסיפו.',
      'אלה כל המים בסוף. חלק מהם היו בכלי כבר בהתחלה.',
      'זה הנפח שהיה בהתחלה. שאלו כמה הוסיפו.',
      `בדקי לפי הסיפור: עם כל כך הרבה מים החומר המרוכז יהיה פחות מ־${fraction(r, s)}.`,
    ],
    hint: 'כמות החומר המרוכז נשארת קבועה. איזה נפח כולל ייתן את השבר החדש?',
    explanation: `כמות החומר המרוכז נשארה ${pure} מ״ל. כשהיא ${fraction(r, s)} מהכלי, הנפח הכולל הוא ${target} מ״ל. נוספו ${expr(target + ' − ' + old + ' = ' + addition)} מ״ל מים.`,
  };
}

const shareScenes = [
  ['מדבקות', 'קשת', 'ענן', 'גשם'],
  ['שתילים', 'אלון', 'אורן', 'זית'],
  ['חרוזים', 'הילה', 'שחר', 'נגה'],
];
function shares(level, v) {
  const [unit, A, B, C] = shareScenes[v % 3],
    a = 2 + (v % 2),
    b = a + 1 + (v % 3),
    c = b + 1,
    one = 4 + v,
    reserve = 4 + 2 * v,
    total = one * (a + b);
  const rule = `לקבוצת ${A} מקצים ${a} חלקים שווים ולקבוצת ${B} מקצים ${b} חלקים באותו גודל.`;
  if (level === 1)
    return {
      context: `מחלקים ${total} ${unit} בין שתי קבוצות. ${rule}`,
      visual: strip(a, a + b, 'החלק של קבוצת ' + A + ' בכמות לחלוקה'),
      prompt: `כמה ${unit} תקבל קבוצת ${A}?`,
      value: a * one,
      unit,
      wrong: [b * one, one, total, total - one, a + b],
      why: [
        `זו הכמות של קבוצת ${B}. שאלו על קבוצת ${A}.`,
        `זה חלק אחד. כמה חלקים מקבלת קבוצת ${A}?`,
        'זו כל הכמות, של שתי הקבוצות יחד.',
        `כאן ירד חלק אחד מכל הכמות. בדקי כמה חלקים מקבלת קבוצת ${A}.`,
        `זה מספר החלקים. עכשיו מצאי כמה ${unit} יש בכל חלק.`,
      ],
      hint: 'כמה חלקים יש יחד? מצאי כמה פריטים יש בחלק אחד.',
      explanation: `מחלקים ל־${a + b} חלקים, ובכל חלק ${one} ${unit}. לקבוצת ${A} מגיעים ${expr(a + ' × ' + one + ' = ' + a * one)}.`,
    };
  if (level === 2)
    return {
      context: `יש ${total + reserve} ${unit}. שומרים בצד ${reserve} ומחלקים את היתר. ${rule}`,
      visual: strip(a, a + b, 'החלק של קבוצת ' + A + ' מתוך מה שנשאר לחלוקה'),
      prompt: `בכמה ${unit} תקבל קבוצת ${B} יותר מקבוצת ${A}?`,
      value: (b - a) * one,
      unit,
      wrong: [b * one, a * one, total, one + reserve, (b - a) * one + reserve],
      why: [
        `זו כל הכמות של קבוצת ${B}. שאלו בכמה היא גדולה משל קבוצת ${A}.`,
        `זו הכמות של קבוצת ${A}. שאלו על ההפרש בין הקבוצות.`,
        'זו כל הכמות שחילקו. שאלו על ההפרש בין הקבוצות.',
        'מה ששמרו בצד לא הגיע לאף קבוצה, לכן הוא לא חלק מההפרש.',
        'מה ששמרו בצד לא הגיע לאף קבוצה, לכן הוא לא חלק מההפרש.',
      ],
      hint: 'הורידי את מה ששמרו בצד ומצאי את גודל החלק. בדקי בכמה חלקים ההקצאות שונות.',
      explanation: `לחלוקה נשארו ${total}, כלומר ${one} בכל חלק. ההפרש בין הקבוצות הוא ${expr(b * one + ' − ' + a * one + ' = ' + (b - a) * one)}.`,
    };
  return {
    context: `מחלקים ${unit} בחלקים שווים. לקבוצת ${A} נותנים ${a} חלקים, לקבוצת ${B} נותנים ${b}, ולקבוצת ${C} נותנים ${c}. קבוצת ${B} קיבלה ${(b - a) * one} ${unit} יותר מקבוצת ${A}.`,
    prompt: `כמה ${unit} קיבלה קבוצת ${C}?`,
    value: c * one,
    unit,
    wrong: [(a + b + c) * one, b * one, a * one, c + (b - a) * one],
    why: [
      'זו הכמות של שלוש הקבוצות יחד.',
      `זו הכמות של קבוצת ${B}. שאלו על קבוצת ${C}.`,
      `זו הכמות של קבוצת ${A}. שאלו על קבוצת ${C}.`,
      `כאן חיברת מספר של חלקים למספר של ${unit}. מצאי קודם כמה ${unit} יש בחלק אחד.`,
    ],
    hint: 'ההפרש הידוע בין הקבוצות מתאים להפרש במספר החלקים שלהן.',
    explanation: `ההפרש במספר החלקים הוא ${b - a}, וערכו ${(b - a) * one} ${unit}. לכן בחלק אחד יש ${one}. לקבוצת ${C} הוקצו ${expr(c + ' × ' + one + ' = ' + c * one)}.`,
  };
}

const reserveScenes = [
  ['בדוכן', 'כרטיסים'],
  ['במזכירות', 'דפים'],
  ['בחוג', 'חרוזים'],
];
function remainder(level, v) {
  const [place, unit] = reserveScenes[v % 3],
    [a, b] = fractions[v % 4],
    [c, d] = laterFractions[v % 4],
    k = 3 + v;
  const n = b * d * k,
    first = (n * a) / b,
    second = ((n - first) * c) / d,
    left = n - first - second;
  if (level === 1) {
    const morning = 7 + v,
      initial = b * (k + 5) + morning,
      afternoon = a * (k + 5);
    return {
      context: `${place} היו ${initial} ${unit}. בבוקר חילקו ${morning}, ובצהריים חילקו ${fraction(a, b)} ממה שנשאר.`,
      visual: strip(a, b, 'מה שחולק בצהריים מתוך היתרה'),
      prompt: `כמה ${unit} חילקו בצהריים?`,
      value: afternoon,
      unit,
      wrong: [
        initial - morning,
        initial - morning - afternoon,
        afternoon + morning,
        initial,
        afternoon + b,
      ],
      why: [
        `זו הכמות שנשארה אחרי הבוקר. בצהריים חילקו רק ${fraction(a, b)} ממנה.`,
        'זה מה שנשאר אחרי הצהריים. שאלו כמה חילקו.',
        'כאן נספר גם מה שחילקו בבוקר. שאלו רק על הצהריים.',
        'זו הכמות שהייתה לפני שתי החלוקות.',
        `קרוב. חלקי שוב ל־${b} חלקים את מה שנשאר אחרי הבוקר.`,
      ],
      hint: 'מצאי תחילה את הכמות בתחילת הצהריים. השבר מתייחס לכמות הזאת.',
      explanation: `בתחילת הצהריים היו ${initial - morning} ${unit}. ${fraction(a, b)} מהכמות הזאת הם ${afternoon} ${unit}.`,
    };
  }
  if (level === 2)
    return {
      context: `${place} היו ${n} ${unit}. בבוקר חילקו ${fraction(a, b)} מהכמות. בצהריים חילקו ${fraction(c, d)} מהכמות שנשארה.`,
      visual: strip(a, b, 'מה שחולק בבוקר מתוך הכמות המקורית'),
      prompt: `כמה ${unit} נשארו אחרי שתי החלוקות?`,
      value: left,
      unit,
      wrong: [n - first, second, first + second, n - second, n - first - (n * c) / d, n],
      why: [
        'זה מה שנשאר אחרי הבוקר. הייתה עוד חלוקה בצהריים.',
        'זה מה שחילקו בצהריים. שאלו כמה נשארו.',
        'זה כל מה שחילקו. שאלו כמה נשארו.',
        'כאן ירדה רק החלוקה של הצהריים.',
        'בצהריים חילקו חלק ממה שנשאר, לא חלק מהכמות שהייתה בהתחלה.',
        'זו הכמות שהייתה בהתחלה. אחר כך חילקו פעמיים.',
      ],
      hint: 'אחרי כל חלוקה כתבי את הכמות החדשה. ממנה מחשבים את החלוקה הבאה.',
      explanation: `בבוקר חילקו ${first} ונשארו ${n - first}. בצהריים חילקו עוד ${second}. נותרו ${expr(n - first + ' − ' + second + ' = ' + left)}.`,
    };
  return {
    context: `${place} חילקו בבוקר ${fraction(a, b)} מכל ה${unit}. בצהריים חילקו ${fraction(c, d)} מהנותרים. בסוף נשארו ${left} ${unit}.`,
    visual: strip(a, b, 'מה שחולק בבוקר מתוך הכמות המקורית'),
    prompt: `כמה ${unit} היו לפני שתי החלוקות?`,
    value: n,
    unit,
    wrong: [n - first, left + first, left, first + second, n + second],
    why: [
      'זו הכמות שהייתה לפני הצהריים. חזרי עוד צעד, אל הבוקר.',
      'כאן חסר מה שחילקו בצהריים.',
      'זה מה שנשאר בסוף. שאלו כמה היו בהתחלה.',
      'זה רק מה שחילקו בשתי הפעמים. חסר מה שנשאר.',
      `בדקי לפי הסיפור: מכמות כזאת לא היו נשארים בדיוק ${left}.`,
    ],
    hint: 'עבדי לאחור. איזה שבר נשאר אחרי החלוקה השנייה? ואחרי הראשונה?',
    explanation: `בסוף נשארו ${fraction(d - c, d)} מהכמות שלפני הצהריים, ולכן אז היו ${n - first}. אלה ${fraction(b - a, b)} מהכמות המקורית, שהייתה ${n}.`,
  };
}

const packingScenes = [
  ['כדורים', 'שק', 'שקים', 'אדומים', 'כחולים'],
  ['שתילים', 'מגש', 'מגשים', 'גבוהים', 'נמוכים'],
  ['ספרים', 'ארגז', 'ארגזים', 'חדשים', 'משומשים'],
];
function packing(level, v) {
  const [items, box, unit, typeA, typeB] = packingScenes[v % 3],
    cap = 6 + (v % 5),
    full = 4 + v,
    spare = 1 + (v % (cap - 1)),
    qty = full * cap + spare;
  if (level === 1)
    return {
      context: `צריך לארוז ${qty} ${items}. בכל ${box} יש מקום לעד ${cap} ${items}.`,
      prompt: `מה מספר ה${unit} הקטן ביותר שיספיק לכל ה${items}?`,
      value: full + 1,
      unit,
      wrong: [full, full + 2, spare, full + cap, qty],
      why: [
        `ב־${full} ${unit} אין מקום לכולם. בדקי כמה נשארים בחוץ.`,
        'זה מספיק, אבל אפשר להסתדר בפחות.',
        `זה מספר ה${items} שנשארים אחרי שממלאים ${unit} מלאים.`,
        `זה הרבה יותר מהדרוש. בדקי כמה ${items} נכנסים בכל ${box}.`,
        `כאן בכל ${box} יש רק פריט אחד. בדקי כמה נכנסים בו.`,
      ],
      hint: 'מצאי כמה אריזות מלאות אפשר למלא. בדקי אם נשאר פריט בחוץ.',
      explanation: `${full} ${unit} מכילים ${full * cap} ${items}. נשארו עוד ${spare}, ולכן צריך ${full + 1} ${unit}.`,
    };
  if (level === 2) {
    const m = 3 + (v % 4),
      x = full * cap + 1,
      y = m * cap + 2,
      correct = full + m + 2;
    return {
      context: `אורזים ${x} ${items} ${typeA} ו־${y} ${typeB}. בכל ${box} יש מקום לעד ${cap} ${items}. כל ${box} מיועד לסוג אחד בלבד.`,
      prompt: `כמה ${unit} דרושים לכל הפחות?`,
      value: correct,
      unit,
      wrong: [full + m + 1, full + m, full + 1, m + 1, correct + 1],
      why: [
        `זה עוד לא מספיק. בדקי בנפרד כמה ${items} נשארים בחוץ בכל סוג.`,
        `כאן נספרו רק ${unit} מלאים. גם למה שנשאר צריך מקום.`,
        'זה מספיק רק לסוג הראשון.',
        'זה מספיק רק לסוג השני.',
        'זה מספיק, אבל אפשר להסתדר בפחות.',
      ],
      hint: 'ארזי כל סוג בנפרד. אפילו אריזה שיש בה רק פריט אחד נספרת.',
      explanation: `לסוג הראשון צריך ${full + 1} ${unit}, ולשני ${m + 1}. בסך הכול ${expr(full + 1 + ' + ' + (m + 1) + ' = ' + correct)}.`,
    };
  }
  const big = cap + 4,
    nBig = 2 + (v % 4),
    supplied = nBig * big + qty;
  return {
    context: `יש ${supplied} ${items}. ממלאים תחילה ${nBig} ${unit} גדולים ב־${big} ${items} כל אחד. את היתר אורזים ב${unit} קטנים, עד ${cap} ${items} בכל אחד.`,
    prompt: `כמה ${unit} קטנים דרושים לכל הפחות?`,
    value: full + 1,
    unit,
    wrong: [full, full + 1 + nBig, Math.ceil(supplied / cap), full + 2],
    why: [
      `ב־${full} ${unit} קטנים אין מקום לכל מה שנשאר.`,
      `כאן נספרו גם ה${unit} הגדולים. שאלו רק על הקטנים.`,
      'כאן הכול ארוז בקטנים, אבל חלק כבר נמצא בגדולים.',
      'זה מספיק, אבל אפשר להסתדר בפחות.',
    ],
    hint: 'מצאי כמה פריטים נשארים אחרי מילוי האריזות הגדולות. רק אותם אורזים בקטנות.',
    explanation: `בגדולים נארזו ${big * nBig}, ולכן נשארו ${qty} ${items}. ${full} ${unit} קטנים מכילים ${full * cap}, אז צריך עוד אחד, וביחד ${full + 1}.`,
  };
}

const schedules = [
  ['חוג הציור', 'ציור', 'ניקוי המכחולים'],
  ['סדנת הרובוטים', 'בנייה', 'בדיקה'],
  ['חזרת התזמורת', 'נגינה', 'כיוון כלים'],
];
function timeline(level, v) {
  const [name, act1, act2] = schedules[v % 3],
    start = 8 * 60 + 32 + v * 7,
    first = 23 + v * 2,
    pause = 6 + (v % 6),
    last = 18 + v * 3,
    end = start + first + pause + last;
  if (level === 1)
    return {
      context: `הפעילות של ${name} התחילה בשעה ${clock(start)} והסתיימה בשעה ${clock(end)}. באמצע הייתה הפסקה של ${pause} דקות.`,
      visual: {
        type: 'timeline',
        start: clock(start),
        end: clock(end),
        label: 'מתחילת הפעילות ועד סופה, כולל ההפסקה',
      },
      prompt: 'כמה דקות הוקדשו לפעילות, אחרי שמורידים את ההפסקה?',
      value: first + last,
      unit: 'דקות',
      wrong: [end - start, end - start + pause, end - start - 2 * pause, last, first],
      why: [
        'זה כל הזמן, כולל ההפסקה.',
        'את ההפסקה מורידים, לא מוסיפים.',
        'כאן ההפסקה ירדה פעמיים.',
        'זה מעט מדי. ספרי את כל הדקות מההתחלה ועד הסיום.',
        'זה מעט מדי. ספרי את כל הדקות מההתחלה ועד הסיום.',
      ],
      hint: 'מצאי את משך הזמן מההתחלה עד הסיום. ההפסקה כלולה במשך הזה.',
      explanation: `חלפו ${end - start} דקות. לפעילות עצמה נשארו ${expr(end - start + ' − ' + pause + ' = ' + (first + last))} דקות.`,
    };
  if (level === 2)
    return {
      context: `שעת ההתחלה של ${name} היא ${clock(start)}. בלוח הזמנים יש ${first} דקות של ${act1}, אחריהן ${pause} דקות מנוחה ולבסוף ${last} דקות של ${act2}.`,
      prompt: 'באיזו שעה מסתיימת הפעילות?',
      value: end,
      unit: clock,
      wrong: [end - pause, end - last, end + pause, start + last + pause],
      why: [
        'כאן חסרות דקות המנוחה.',
        `כאן חסרות הדקות של ${act2}.`,
        'כאן המנוחה נספרה פעמיים.',
        `כאן חסרות הדקות של ${act1}.`,
      ],
      hint: 'חברי את שלושת פרקי הזמן. בכל פעם שצוברים 60 דקות עוברים שעה.',
      explanation: `בסך הכול עוברות ${end - start} דקות. כשמוסיפים אותן לשעה ${clock(start)}, מגיעים ל־${clock(end)}.`,
    };
  return {
    context: `ב${name} חייבים לסיים עד ${clock(end)}. דרושות ${first} דקות ל${act1}, אחריהן הפסקה של ${pause} דקות ואחר כך ${last} דקות ל${act2}.`,
    prompt: 'מהי שעת ההתחלה המאוחרת ביותר שתספיק?',
    value: start,
    unit: clock,
    wrong: [start + pause, start + last, end - first, start - pause, start + first],
    why: [
      'כאן חסרה ההפסקה. גם היא תופסת זמן.',
      `כאן חסרות הדקות של ${act2}.`,
      `כאן ירדו רק הדקות של ${act1}.`,
      'השעה הזאת מספיקה, אבל אפשר להתחיל מאוחר יותר.',
      `כאן חסרות הדקות של ${act1}.`,
    ],
    hint: 'עבדי משעת הסיום לאחור, כולל ההפסקה.',
    explanation: `צריך לפנות ${expr(first + ' + ' + pause + ' + ' + last + ' = ' + (end - start))} דקות. ${end - start} דקות לפני ${clock(end)} השעה היא ${clock(start)}.`,
  };
}

const plots = [
  ['גן הפרחים', 'ערוגה'],
  ['חצר בית הספר', 'רחבת ישיבה'],
  ['שטח התצפית', 'חלקה לחקר צמחים'],
];
function rectangle(level, v) {
  const [place, inner] = plots[v % 3],
    width = 6 + v,
    length = width + 3 + (v % 4),
    perimeter = 2 * (width + length),
    gate = 2 + (v % 3),
    unit = 'מ״ר';
  if (level === 1)
    return {
      context: `ל${place} צורת מלבן. אורכו ${length} מטרים ורוחבו ${width} מטרים. מקיפים את השטח בגדר, פרט לפתח אחד שרוחבו ${gate} מטרים.`,
      prompt: 'כמה מטרים של גדר צריך?',
      value: perimeter - gate,
      unit: 'מטרים',
      wrong: [
        perimeter,
        length + width - gate,
        perimeter - 2 * gate,
        length * width - gate,
        perimeter + gate,
      ],
      why: [
        'זה ההיקף כולו. בפתח אין גדר.',
        'כאן נספרו רק שתי צלעות. במלבן יש ארבע.',
        'כאן הפתח ירד פעמיים. יש רק פתח אחד.',
        'כאן חישבת שטח. גדר הולכת מסביב.',
        'בפתח אין גדר, לכן מורידים אותו ולא מוסיפים.',
      ],
      hint: 'חשבי את אורך ארבע הצלעות. הפתח תופס מקום על צלע אחת.',
      explanation: `ההיקף הוא ${expr('2 × (' + length + ' + ' + width + ') = ' + perimeter)} מטרים. אחרי הפחתת הפתח צריך ${perimeter - gate} מטרים.`,
    };
  if (level === 2) {
    const l = 3 + (v % 3),
      w = 2 + (v % 2);
    return {
      context: `מידות המלבן של ${place} הן ${length} מטרים על ${width}. בתוכו הקצו ${inner} מלבנית במידות ${l} מטרים על ${w}.`,
      prompt: 'כמה מטרים רבועים נשארו מחוץ לחלק שהוקצה, בתוך המלבן הגדול?',
      value: length * width - l * w,
      unit,
      wrong: [
        length * width,
        l * w,
        (length - l) * (width - w),
        length * width + l * w,
        perimeter - l - w,
      ],
      why: [
        'זה השטח של כל המלבן הגדול. חלק ממנו כבר תפוס.',
        'זה השטח שהוקצה. שאלו על מה שנשאר.',
        'כאן כל צלע התקצרה. חשבי את שני השטחים ואז החסירי.',
        'החלק שהוקצה נמצא בתוך המלבן, לכן מחסירים אותו ולא מוסיפים.',
        'כאן השתמשת בהיקף. שאלו על שטח.',
      ],
      hint: 'חשבי את שטחו של כל מלבן בנפרד.',
      explanation: `למלבן הגדול שטח של ${length * width} מ״ר. השטח שהוקצה הוא ${l * w} מ״ר. ההפרש הוא ${length * width - l * w} מ״ר.`,
    };
  }
  return {
    context: `ההיקף של ${place} הוא ${perimeter} מטרים. השטח מלבני, ואורכו גדול מרוחבו ב־${length - width} מטרים.`,
    prompt: 'מה שטחו של המלבן במטרים רבועים?',
    value: length * width,
    unit,
    wrong: [perimeter / 2, perimeter * (length - width), width * width, length * length, perimeter],
    why: [
      'זה חצי ההיקף, כלומר אורך ועוד רוחב. שאלו על שטח.',
      'שטח הוא אורך כפול רוחב. מצאי קודם את שניהם.',
      'זה שטח של ריבוע שכל צלע בו היא הרוחב. האורך גדול יותר.',
      'זה שטח של ריבוע שכל צלע בו היא האורך. הרוחב קטן יותר.',
      'זה ההיקף. שאלו על השטח.',
    ],
    hint: 'חצי היקף הוא אורך ועוד רוחב. אם תסירי את ההפרש מהסכום הזה, תקבלי פעמיים רוחב.',
    explanation: `חצי ההיקף הוא ${length + width}. הרוחב הוא ${expr('(' + (length + width) + ' − ' + (length - width) + ') ÷ 2 = ' + width)} מטרים. האורך הוא ${length}, והשטח ${length * width} מ״ר.`,
  };
}

const equipment = [
  ['מדפסת', 'מדפסות', 'דפים', 'מדפיסה', 'תדפיס'],
  ['מכונת אריזה', 'מכונות אריזה', 'חבילות', 'אורזת', 'תארוז'],
  ['מכונת מילוי', 'מכונות מילוי', 'בקבוקים', 'ממלאת', 'תמלא'],
];
function rates(level, v) {
  const [machine, plural, items, verb, future] = equipment[v % 3],
    r = 3 + (v % 8),
    s = r + 1 + (v % 3),
    t = 3 + (v % 5),
    span = t + 5 + (v % 4);
  if (level === 1)
    return {
      context: `${machine} ${verb} ${r * t} ${items} ב־${t} דקות, בקצב קבוע.`,
      prompt: `כמה ${items} ${future} ב־${span} דקות באותו קצב?`,
      value: r * span,
      unit: items,
      wrong: [r * t, r * (span - t), r * t + (span - t), r, span + t],
      why: [
        `זו הכמות של ${t} דקות. שאלו על ${span} דקות.`,
        `זה רק מה שנוסף אחרי ${t} הדקות הראשונות.`,
        'כאן כל דקה נוספת הוסיפה רק פריט אחד. בדקי כמה מסתיימים בדקה.',
        `זו הכמות בדקה אחת. שאלו על ${span} דקות.`,
        `כאן חיברת דקות. שאלו על ${items}.`,
      ],
      hint: 'כמה פריטים מסתיימים בדקה אחת?',
      explanation: `הקצב הוא ${expr(r * t + ' ÷ ' + t + ' = ' + r)} בדקה. ב־${span} דקות מסתיימים ${r * span} ${items}.`,
    };
  if (level === 2)
    return {
      context: `שתי ${plural} עובדות בקצב קבוע. בכל ${t} דקות הראשונה ${verb} ${r * t} ${items}, והשנייה ${verb} ${s * t}.`,
      prompt: `כמה ${items} יסיימו יחד ב־${span} דקות?`,
      value: (r + s) * span,
      unit: items,
      wrong: [r * span, s * span, (r + s) * t, (r + s) * (span - t), (s - r) * span],
      why: [
        'זו הכמות של הראשונה לבדה. שאלו על שתיהן יחד.',
        'זו הכמות של השנייה לבדה. שאלו על שתיהן יחד.',
        `זו הכמות של שתיהן ב־${t} דקות. שאלו על ${span} דקות.`,
        `כאן חסרות ${t} הדקות הראשונות.`,
        'כששתיהן עובדות יחד מחברים את הקצבים, לא מחסירים.',
      ],
      hint: 'חשבי קצב לדקה לכל מכונה. כששתיהן עובדות יחד, מחברים קצבים.',
      explanation: `המכונות מסיימות ${r} ו־${s} ${items} בדקה. יחד הן מסיימות ${expr('(' + r + ' + ' + s + ') × ' + span + ' = ' + (r + s) * span)} ${items}.`,
    };
  const together = 6 + v;
  return {
    context: `הזמנה כוללת ${r * t + (r + s) * together} ${items}. מכונה אחת מסיימת ${r} בדקה ועובדת לבדה ${t} דקות. מצטרפת מכונה שמסיימת ${s} בדקה. שתיהן ממשיכות יחד בקצב קבוע.`,
    prompt: 'כמה דקות נוספות יידרשו מרגע שהמכונה השנייה הצטרפה?',
    value: together,
    unit: 'דקות',
    wrong: [together + t, together * 2, together - 1, together + 1, t],
    why: [
      'זה כל הזמן, מהדקה הראשונה. שאלו רק על הדקות שאחרי ההצטרפות.',
      'זה יותר מדי זמן. בדקי כמה שתי המכונות מסיימות יחד בדקה.',
      'בדקי: בכל כך מעט דקות ההזמנה עוד לא גמורה.',
      'בדקי: ההזמנה תיגמר עוד לפני כן.',
      'אלה הדקות שהמכונה הראשונה עבדה לבד.',
    ],
    hint: 'הפחיתי מההזמנה את מה שהמכונה הראשונה הספיקה לבד. כעת מצאי את הזמן בקצב המשותף.',
    explanation: `בתחילה הושלמו ${r * t} ${items}. נותרו ${(r + s) * together}, והקצב המשותף הוא ${r + s} בדקה. לכן נדרשות עוד ${together} דקות.`,
  };
}

const purchases = [
  ['מחברות', 'מחברת', 'בחנות כלי הכתיבה'],
  ['מברשות', 'מברשת', 'בחנות היצירה'],
  ['מגבות', 'מגבת', 'בחנות הספורט'],
];
function shopping(level, v) {
  const [items, item, place] = purchases[v % 3],
    price = 7 + v,
    n = 3 + (v % 5),
    delivery = 4 + (v % 6),
    unit = 'ש״ח';
  if (level === 1) {
    const paid = Math.ceil((price * n + delivery + 9) / 50) * 50;
    return {
      context: `${place} הוזמנו ${n} ${items}. מחיר כל ${item} הוא ${price} שקלים. משלוח ההזמנה כולה עולה ${delivery} שקלים. ללקוחה יש ${paid} שקלים.`,
      prompt: 'כמה כסף יישאר לה אחרי התשלום?',
      value: paid - n * price - delivery,
      unit,
      wrong: [
        paid - n * price,
        paid - n * price + delivery,
        n * price + delivery,
        paid - price - delivery,
        paid - delivery,
      ],
      why: [
        'כאן חסר המשלוח. גם עליו משלמים.',
        'על המשלוח משלמים, לכן הוא מקטין את מה שנשאר.',
        'זה מה שמשלמים. שאלו כמה יישאר.',
        `כאן נספרה רק ${item} אחת.`,
        `כאן שולם רק המשלוח. חסר המחיר של ה${items}.`,
      ],
      hint: 'חשבי את עלות ההזמנה כולה. המשלוח מתווסף פעם אחת.',
      explanation: `מחיר הפריטים הוא ${n * price} שקלים. עם המשלוח משלמים ${n * price + delivery}, ולכן נשארים ${paid - n * price - delivery} שקלים.`,
    };
  }
  if (level === 2) {
    const pack = 3 + (v % 3),
      sets = 3 + (v % 4),
      discount = 3 + (v % 4),
      packPrice = pack * price - discount,
      fee = discount + 1,
      count = sets * pack,
      saving = sets * discount - fee;
    return {
      context: `צריך לקנות בדיוק ${count} ${items}. בחנות א כל ${item} עולה ${price} שקלים, עם משלוח חינם. בחנות ב מארז של ${pack} עולה ${packPrice} שקלים, ומשלוח לכל ההזמנה עולה ${fee} שקלים.`,
      prompt: 'בכמה שקלים הקנייה בחנות ב זולה יותר?',
      value: saving,
      unit,
      wrong: [sets * discount, sets * discount + fee, count * price, sets * packPrice + fee, discount],
      why: [
        'כאן חסר המשלוח של חנות ב.',
        'המשלוח מייקר את חנות ב, לכן הוא מקטין את ההפרש.',
        'זה המחיר בחנות א. שאלו על ההפרש.',
        'זה המחיר בחנות ב. שאלו על ההפרש.',
        'זה החיסכון במארז אחד, עוד לפני המשלוח.',
      ],
      hint: 'חשבי כמה מארזים צריך בחנות ב. השווי את שני המחירים הסופיים כולל המשלוח.',
      explanation: `בחנות א משלמים ${count * price}. בחנות ב קונים ${sets} מארזים ומשלמים ${sets * packPrice + fee} כולל משלוח. החיסכון הוא ${saving} שקלים.`,
    };
  }
  const pct = [10, 20, 25][v % 3],
    listed = 20 * (7 + v),
    off = (listed * pct) / 100,
    coupon = 9 + v,
    fee = 5 + (v % 4);
  return {
    context: `סל ${items} עולה ${listed} שקלים. תחילה מקבלים הנחה של ${pct}% ממחיר הסל. אחר כך מפחיתים קופון של ${coupon} שקלים ולבסוף מוסיפים ${fee} שקלים למשלוח.`,
    prompt: 'כמה משלמים בסך הכול?',
    value: listed - off - coupon + fee,
    unit,
    wrong: [
      listed - off,
      listed - off - coupon,
      listed - off + fee,
      listed - coupon + fee,
      listed - off - coupon - fee,
    ],
    why: [
      'כאן ירדה רק הנחת האחוזים. יש גם קופון ומשלוח.',
      'כאן חסר המשלוח.',
      'כאן חסר הקופון.',
      'כאן חסרה הנחת האחוזים.',
      'המשלוח נוסף למחיר, ולא יורד ממנו.',
    ],
    hint: 'הנחת האחוזים חלה על מחיר הסל המקורי. אחריה רשמי את הקופון ואת המשלוח בכיוונים המתאימים.',
    explanation: `הנחת האחוזים היא ${off} שקלים. אחרי הקופון נותר מחיר של ${listed - off - coupon} שקלים. עם המשלוח משלמים ${listed - off - coupon + fee} שקלים.`,
  };
}

const averages = [
  ['קופסאות', 'כפתורים', 'קופסה'],
  ['שקיות', 'גולות', 'שקית'],
  ['קערות', 'אגוזים', 'קערה'],
];
function average(level, v) {
  const [boxes, items, box] = averages[v % 3],
    avg = 15 + v,
    shift = 3 + (v % 5),
    unit = items;
  if (level === 1)
    return {
      context: `ב${box} אחת יש ${avg + shift} ${items}, ובשנייה ${avg - shift}. מעבירים ${items} מהראשונה לשנייה עד שהכמויות שוות.`,
      prompt: `כמה ${items} צריך להעביר?`,
      value: shift,
      unit,
      wrong: [shift * 2, avg, avg - shift, avg + shift, shift + 1],
      why: [
        'זה ההפרש בין השתיים. כשמעבירים, אחת יורדת והשנייה עולה.',
        `זו הכמות שתהיה בסוף בכל ${box}. שאלו כמה מעבירים.`,
        'זו הכמות שיש עכשיו בשנייה. שאלו כמה מעבירים.',
        'זו הכמות שיש עכשיו בראשונה. שאלו כמה מעבירים.',
        'בדקי: אחרי העברה כזאת בשנייה יהיו יותר מאשר בראשונה.',
      ],
      hint: 'כל פריט שעובר מקטין את הכמות באחת ומגדיל את הכמות בשנייה.',
      explanation: `בכל ${box} צריכים להישאר ${avg} ${items}. מהראשונה מעבירים ${expr(avg + shift + ' − ' + avg + ' = ' + shift)}.`,
    };
  if (level === 2) {
    const aa = avg - 4,
      bb = avg + 1,
      cc = avg - 2,
      missing = 4 * avg - aa - bb - cc;
    return {
      context: `ב־4 ${boxes} יש בממוצע ${avg} ${items} לכל ${box}. בשלוש מהן יש ${aa}, ${bb} ו־${cc} ${items}.`,
      prompt: `כמה ${items} יש ב${box} הרביעית?`,
      value: missing,
      unit,
      wrong: [avg, aa, 4 * avg, aa + bb + cc, missing + 4],
      why: [
        'זה הממוצע של כל הארבע. ברביעית יכול להיות מספר אחר.',
        'זו הכמות של הראשונה. שאלו על הרביעית.',
        'זה הסכום של כל הארבע יחד.',
        'זה הסכום של השלוש הראשונות.',
        `בדקי: עם הכמות הזאת הממוצע יוצא גבוה מ־${avg}.`,
      ],
      hint: 'הממוצע מאפשר לחשב את הסכום בכל ארבע האריזות.',
      explanation: `הסכום הדרוש הוא ${4 * avg}. בשלוש הראשונות יש ${aa + bb + cc}, וברביעית יש ${missing}.`,
    };
  }
  const count = 5 + (v % 4),
    rise = 1 + (v % 3),
    removed = avg - 6,
    added = removed + count * rise;
  return {
    context: `ב־${count} ${boxes} היו בממוצע ${avg} ${items}. החליפו ${box} אחת ב${box} עם ${added} ${items}. הממוצע עלה ל־${avg + rise} ${items} ל${box}.`,
    prompt: `כמה ${items} היו ב${box} שהוציאו?`,
    value: removed,
    unit,
    wrong: [added - rise, added, added + count * rise, avg, avg + rise],
    why: [
      `הממוצע עלה בכל ה${boxes}, לא רק באחת.`,
      `זו הכמות ב${box} החדשה. שאלו על זו שהוציאו.`,
      `הממוצע עלה, לכן ב${box} שהוציאו היו פחות ולא יותר.`,
      `זה הממוצע שהיה קודם. שאלו על ${box} אחת.`,
      `זה הממוצע החדש. שאלו על ${box} אחת.`,
    ],
    hint: 'מספר האריזות נשאר קבוע. חשבי בכמה השתנה הסכום כדי לגלות את ההפרש בין שתי האריזות.',
    explanation: `הממוצע עלה ב־${rise}, ולכן הסכום עלה ב־${count * rise}. הישנה הכילה ${expr(added + ' − ' + count * rise + ' = ' + removed)} ${items}.`,
  };
}

const travellers = [
  ['שתי מטיילות', 'המטיילת', 5],
  ['שתי רוכבות אופניים', 'הרוכבת', 15],
  ['שתי מכוניות רובוטיות', 'המכונית', 1],
];
function motion(level, v) {
  const [pair, one, scale] = travellers[v % 3],
    a = scale * (11 + (v % 4)),
    b = scale * (13 + (v % 5)),
    t = 5 + (v % 7),
    head = 2 + (v % 4);
  if (level === 1)
    return {
      context: `${pair} יוצאות מאותה נקודה באותו רגע, בכיוונים הפוכים לאורך שביל ישר. הראשונה עוברת ${a} מטרים בדקה והשנייה ${b}, בקצב קבוע.`,
      prompt: `מה יהיה המרחק ביניהן כעבור ${t} דקות?`,
      value: (a + b) * t,
      unit: 'מטרים',
      wrong: [a * t, b * t, Math.abs(a - b) * t, a + b, (a + b) * (t - 1)],
      why: [
        'זה המרחק שעברה רק הראשונה.',
        'זה המרחק שעברה רק השנייה.',
        'הן נעות בכיוונים הפוכים, לכן המרחקים מתחברים.',
        'זה המרחק אחרי דקה אחת.',
        'קרוב. בדקי שוב כמה דקות עברו.',
      ],
      hint: 'ציירי את נקודת היציאה ביניהן. המרחק כולל את הקטע שעברה כל אחת.',
      explanation: `הראשונה עברה ${a * t} מטרים והשנייה ${b * t}. המרחק ביניהן הוא ${(a + b) * t} מטרים.`,
    };
  if (level === 2)
    return {
      context: `${pair} עומדות במרחק ${(a + b) * t} מטרים זו מזו על שביל ישר. הן יוצאות באותו רגע זו לקראת זו. הראשונה עוברת ${a} מטרים בדקה והשנייה ${b}, בקצב קבוע.`,
      prompt: 'כעבור כמה דקות ייפגשו?',
      value: t,
      unit: 'דקות',
      wrong: [2 * t, t + 1, t - 1, a + b, t + 2],
      why: [
        'זה יותר מדי זמן. שתיהן מתקדמות, לא רק אחת.',
        'בדקי: הן ייפגשו עוד לפני כן.',
        'בדקי: אחרי כל כך מעט דקות עוד נשאר ביניהן מרחק.',
        'זה מספר המטרים שנסגרים בדקה אחת. שאלו על דקות.',
        'בדקי: הן ייפגשו עוד לפני כן.',
      ],
      hint: 'בכל דקה המרחק נסגר משני הקצוות.',
      explanation: `בכל דקה המרחק קטן ב־${a + b} מטרים. עד למפגש חולפות ${expr((a + b) * t + ' ÷ ' + (a + b) + ' = ' + t)} דקות.`,
    };
  const distance = a * head + (a + b) * t,
    firstDistance = a * (head + t);
  return {
    context: `${pair} יוצאות משני קצות שביל ישר שאורכו ${distance} מטרים. ${one} הראשונה יוצאת בקצב ${a} מטרים בדקה. אחרי ${head} דקות השנייה יוצאת לקראתה בקצב ${b} מטרים בדקה. הקצבים קבועים.`,
    prompt: `כמה מטרים עברה ${one} הראשונה עד המפגש?`,
    value: firstDistance,
    unit: 'מטרים',
    wrong: [a * t, b * t, a * head, (a + b) * t, distance],
    why: [
      'כאן חסר מה שהראשונה עברה לבדה בהתחלה.',
      'זה מה שעברה השנייה.',
      'זה רק מה שהראשונה עברה לבדה, לפני שהשנייה יצאה.',
      'זה מה שעברו שתיהן יחד מאז שהשנייה יצאה.',
      'זה אורך כל השביל. חלק ממנו עברה השנייה.',
    ],
    hint: 'הפחיתי מהשביל את הדרך שעברה הראשונה לבדה. בזמן הנותר שתיהן מתקרבות.',
    explanation: `הראשונה הקדימה ב־${a * head} מטרים. נשארו ${(a + b) * t} מטרים, שנסגרו ב־${t} דקות. היא נעה ${head + t} דקות ועברה ${firstDistance} מטרים.`,
  };
}

const designs = [
  ['תג למחנה', 'איורים', 'צבעי רקע', 'סמלי פינה'],
  ['כריכה למחברת', 'דוגמאות', 'צבעי מסגרת', 'סמלי כותרת'],
  ['דגל לקבוצה', 'סמלים', 'צבעי בד', 'סמלי שוליים'],
];
function combinations(level, v) {
  const [object, styles, colors, marks] = designs[v % 3],
    a = 3 + (v % 5),
    b = 4 + (v % 4),
    unit = 'אפשרויות';
  if (level === 1)
    return {
      context: `מעצבים ${object}. בוחרים אפשרות אחת מתוך ${a} ${styles} ואפשרות אחת מתוך ${b} ${colors}. כל שילוב אפשרי.`,
      prompt: 'כמה עיצובים שונים אפשר ליצור?',
      value: a * b,
      unit,
      wrong: [a + b, a * b - 1, a * b + a, a, b],
      why: [
        'כאן חיברת. כל אפשרות מהסוג הראשון מתאימה לכל אפשרות מהסוג השני.',
        'כל שילוב מותר. בדקי אם דילגת על אחד.',
        'כאן נספרו שילובים שלא קיימים. בדקי כמה אפשרויות יש בכל סוג.',
        'זה רק מספר האפשרויות מהסוג הראשון.',
        'זה רק מספר האפשרויות מהסוג השני.',
      ],
      hint: 'בחרי אפשרות אחת מהסוג הראשון ובדקי כמה אפשרויות מהסוג השני מתאימות לה.',
      explanation: `לכל אחת מ־${a} האפשרויות הראשונות יש ${b} אפשרויות צבע. לכן יש ${expr(a + ' × ' + b + ' = ' + a * b)} עיצובים.`,
    };
  if (level === 2) {
    const blocked = 1 + (v % (b - 1));
    return {
      context: `ליצירת ${object} בוחרים אפשרות אחת מתוך ${a} ${styles} ועוד אחת מתוך ${b} ${colors}. מספר הצבעים האסורים לדגם הכוכב הוא ${blocked}. כל השילובים האחרים מותרים.`,
      prompt: 'כמה עיצובים מותרים?',
      value: a * b - blocked,
      unit,
      wrong: [a * b, (a - 1) * b, a * (b - blocked), a * b + blocked, a + b - blocked],
      why: [
        'זה מספר כל השילובים. חלק מהם אסורים.',
        'כאן דגם הכוכב ירד כולו. רק חלק מהצבעים אסורים לו.',
        'כאן הצבעים נאסרו על כל הדגמים. הכלל נוגע רק לדגם אחד.',
        'שילובים אסורים מורידים, לא מוסיפים.',
        'כאן חיברת. כל אפשרות מהסוג הראשון פוגשת כמה צבעים.',
      ],
      hint: 'ספרי תחילה את כל השילובים. הכלל פוסל צבעים רק לדגם אחד.',
      explanation: `בסך הכול היו ${a * b} שילובים. לדגם הכוכב נפסלו ${blocked}, ולכן נשארו ${a * b - blocked} עיצובים.`,
    };
  }
  const n = 4 + (v % 6),
    m = 2 + Math.floor(v / 3),
    pairs = (n * (n - 1)) / 2;
  return {
    context: `ליצירת ${object} בוחרים זוג צבעים שונים מתוך ${n} צבעים. לזוג כחול ואדום יש אותה משמעות כמו לאדום וכחול. מוסיפים אחד מתוך ${m} ${marks}. כל השילובים מותרים.`,
    prompt: 'כמה עיצובים שונים אפשר ליצור?',
    value: pairs * m,
    unit,
    wrong: [2 * pairs * m, pairs, pairs + m, n * m, n * n * m],
    why: [
      'כאן כל זוג צבעים נספר פעמיים.',
      `זה מספר זוגות הצבעים. חסרה הבחירה מתוך ${m} ${marks}.`,
      'כאן חיברת. לכל זוג צבעים מתאים כל אחד מהסימנים.',
      'כאן נבחר צבע אחד בלבד. צריך זוג.',
      'כאן נספרו גם זוגות של צבע עם עצמו.',
    ],
    hint: 'אם מונים גם כחול־אדום וגם אדום־כחול, כל זוג נספר פעמיים.',
    explanation: `יש ${expr(n + ' × ' + (n - 1) + ' ÷ 2 = ' + pairs)} זוגות. לכל זוג אפשר להוסיף אחד מ־${m} סימנים, ולכן יש ${pairs * m} עיצובים.`,
  };
}

const ballots = [
  ['בחרנו שם לחללית.', 'שביט', 'ברק', 'נוגה'],
  ['בחרנו יעד לסיור.', 'הירח', 'מאדים', 'נוגה'],
  ['בחרנו סמל למשלחת.', 'כוכב', 'טיל', 'שמש'],
];
function survey(level, v) {
  const [intro, first, second, third] = ballots[v % ballots.length];
  const a = 5 + v, b = 7 + v, gap = 2 + v;
  const c = level === 2 ? a + b - gap : b + 2 * gap;
  const entries = [[first, a], [second, b], [third, c]];
  const context = intro + ' אלה תוצאות ההצבעה בקולות. ' + entries.map(([name, n]) => name + ' · ' + n).join(', ') + '.';
  const shared = { context, unit: 'קולות', visual: { type: 'bars', intro, entries } };
  if (level === 1) return {
    ...shared,
    prompt: `בכמה קולות עבר ״${third}״ את ״${second}״?`,
    value: c - b, wrong: [c, b, a, c + b, c - a, c - b + 1],
    why: [
      `אלה כל הקולות של ״${third}״. שאלו על ההפרש.`,
      `אלה כל הקולות של ״${second}״. שאלו על ההפרש.`,
      'השאלה היא על שני הפסים האחרים.',
      'כאן חיברת. כדי לדעת בכמה אחד עבר את השני, משווים ביניהם.',
      `כאן השווית ל״${first}״. בדקי על מי שאלו.`,
      'קרוב. ספרי שוב את ההפרש בין שני הפסים.',
    ],
    hint: 'מצאי את שני הפסים שבשאלה. התאימי את תחילת הפס הארוך לפס הקצר ובדקי מה נשאר.',
    explanation: `ל״${third}״ יש ${c} קולות ול״${second}״ יש ${b}. ההפרש הוא ${c - b} קולות.`,
  };
  if (level === 2) return {
    ...shared,
    prompt: `בכמה קולות עברו ״${first}״ ו״${second}״ יחד את ״${third}״?`,
    value: a + b - c, wrong: [a + b, c, a, b, a + b + c, b - a],
    why: [
      `אלה הקולות של שני הראשונים יחד. עכשיו השווי ל״${third}״.`,
      `אלה הקולות של ״${third}״. שאלו על ההפרש.`,
      `אלה רק הקולות של ״${first}״.`,
      `אלה רק הקולות של ״${second}״.`,
      'כאן חיברת את כל הקולות. שאלו על ההפרש.',
      `כאן השווית בין ״${first}״ ל״${second}״. הם נמצאים באותו צד.`,
    ],
    hint: 'חברי את שני הפסים של הקבוצה. השווי את הסכום לפס השלישי.',
    explanation: `בקבוצה יש ${a} ועוד ${b}, כלומר ${a + b} קולות. ל״${third}״ יש ${c}. ההפרש הוא ${a + b - c} קולות.`,
  };
  return {
    ...shared,
    prompt: `כמה קולות צריך להעביר מ״${third}״ ל״${second}״ כדי להשוות ביניהם?`,
    value: gap, wrong: [2 * gap, c, b, gap + 1, b + gap],
    why: [
      'זה ההפרש ביניהם. כשקול עובר, פס אחד מתקצר והשני מתארך.',
      `אלה כל הקולות של ״${third}״. שאלו כמה להעביר.`,
      `אלה כל הקולות של ״${second}״. שאלו כמה להעביר.`,
      `בדקי: אחרי כל כך הרבה העברות הפס של ״${second}״ כבר ארוך יותר.`,
      'זה מספר הקולות שיהיו לכל אחד בסוף. שאלו כמה להעביר.',
    ],
    hint: 'קול שעובר מקצר פס אחד ומאריך את השני. מה קורה להפרש בכל העברה?',
    explanation: `ההפרש הוא ${2 * gap}. כל מעבר מצמצם אותו בשני קולות. אחרי ${gap} העברות לכל אחד משני השמות יהיו ${b + gap} קולות.`,
  };
}

const singularUnits = {
  קולות: 'קול',
  דקות: 'דקה',
  מטרים: 'מטר',
  אפשרויות: 'אפשרות',
  חבילות: 'חבילה',
  ארגזים: 'ארגז',
  מעטפות: 'מעטפה',
  מדבקות: 'מדבקה',
  שתילים: 'שתיל',
  חרוזים: 'חרוז',
  שקים: 'שק',
  מגשים: 'מגש',
  כרטיסים: 'כרטיס',
  עפרונות: 'עיפרון',
  תפוחים: 'תפוח',
  גולות: 'גולה',
  כפתורים: 'כפתור',
  אגוזים: 'אגוז',
  דפים: 'דף',
  בקבוקים: 'בקבוק',
};
const families = {
  inventory,
  mixture,
  shares,
  remainder,
  packing,
  timeline,
  rectangle,
  rates,
  shopping,
  average,
  motion,
  combinations,
  survey,
};

export const quantBank = Object.entries(families).flatMap(([family, make], ordinal) =>
  [1, 2, 3].flatMap((level) =>
    Array.from({ length: 12 }, (_, v) => {
      const id = 'quant-' + family + '-' + level + '-' + String(v + 1).padStart(2, '0');
      const row = make(level, v);
      const wrong = [...new Set(row.wrong)].filter(
        (n) => Number.isSafeInteger(n) && n >= 0 && n !== row.value,
      );
      if (!Number.isSafeInteger(row.value) || row.value < 0 || wrong.length < 3)
        throw Error('Invalid choices for ' + id);
      const answer = (ordinal + level + v) % 4;
      const start = (ordinal + v) % wrong.length;
      const values = Array.from({ length: 3 }, (_, i) => wrong[(start + i) % wrong.length]);
      values.splice(answer, 0, row.value);
      // Each wrong value comes from one slip. The first listed cause explains a shared value.
      const reasons = values.map((n) => (n === row.value ? '' : row.why[row.wrong.indexOf(n)]));
      const format =
        typeof row.unit === 'function'
          ? row.unit
          : (n) => n + ' ' + (n === 1 ? singularUnits[row.unit] || row.unit : row.unit);
      return {
        id,
        family,
        level,
        scene: family + '-' + level + '-' + ((v % 3) + 1),
        context: row.context,
        prompt: row.prompt,
        choices: values.map(format),
        answer,
        hint: row.hint,
        choiceHints: reasons,
        explanation: row.explanation,
        ...(row.visual ? { visual: row.visual } : {}),
      };
    }),
  ),
);
