const mint = '#71ead1';
const gold = '#ffcb71';
const pale = '#e2efff';
const pink = '#f690b0';
const lilac = '#aeafff';
const navy = '#112740';
const colors = [mint, gold, lilac, pink];
const fmt = value => String(Number(value.toFixed(2)));
const ltr = value => `\u2066${value}\u2069`;
const series = values => ltr(values.map(fmt).join(', '));
const sum = values => values.reduce((total, value) => total + value, 0);

function label(x, y, value, color = pale, size = 15) {
  // The drawing runs left to right. A Hebrew caption still reads from the right,
  // with its number first and its question mark last.
  const direction = /[א-ת]/.test(value) ? 'rtl' : 'ltr';
  return `<text x="${x}" y="${y}" text-anchor="middle" direction="${direction}" fill="${color}" font-size="${size}" font-weight="650">${value}</text>`;
}
function rect(x, y, w, h, color, radius = 4) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${color}"/>`;
}
function line(x1, y1, x2, y2, color, width = 2) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
}
function circle(x, y, r, color) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
}
function polygon(points, color) {
  return `<polygon points="${points}" fill="${color}"/>`;
}
function trap(value, why) {
  return { value: Number(fmt(value)), why };
}
function skill(id, title, intro, make) {
  return { id: `d-${id}`, title, intro, make };
}

// The equally likely unit is explicit, whether it is a card, sector, photo or file.
const chanceCases = [
  ['בשק אסימונים זהים בגודל ובמגע', ['צדף', 'כוכב', 'עוגן'], 'שולפות אחד באקראי'],
  ['לגלגל הוגן פלחים שווים בגודלם', ['ירח', 'שמש', 'שביט'], 'מסובבות פעם אחת'],
  ['במעטפה כרטיסי עקבות', ['שועל', 'קיפוד', 'צבי'], 'מגרילות כרטיס אחד'],
  ['בכל תמונה ממצלמת הלילה חיה אחת', ['תן', 'דרבן', 'נמייה'], 'מגרילות תמונה אחת'],
  ['לרדיו קבצים של צלילים קצרים', ['גשם', 'רוח', 'גלים'], 'מגרילות קובץ אחד'],
  ['על כל כרטיס מהמצפה ציור אחד', ['מאדים', 'נוגה', 'שבתאי'], 'מגרילות כרטיס אחד'],
];
const chanceNotes = [
  'אם נוסיף אסימונים מסוג אחד, ישתנה חלקו בשק.',
  'הציור שבתוך הפלח יכול לגדול בלי לשנות את הסיכוי.',
  'גם שתי עקבות זהות על שני כרטיסים נספרות בנפרד.',
  'חיה שהצטלמה פעמיים משתתפת בהגרלה פעמיים.',
  'אורך הצליל לא קובע כשמגרילים לפי קובץ.',
  'גם תוצאה נדירה יכולה לצאת כבר בניסיון הראשון.',
];
const chanceCounts = [
  [2, 3, 5], [4, 3, 3], [3, 2, 5], [5, 3, 2],
  [4, 7, 9], [6, 3, 11], [4, 8, 13], [10, 7, 8],
  [7, 11, 2], [9, 10, 6], [12, 18, 20], [8, 26, 16],
];
function probability(context, variant) {
  const [setting, names, draw] = chanceCases[context];
  const counts = chanceCounts[variant];
  const total = sum(counts);
  const target = (context + variant) % 3;
  const complement = variant >= 8;
  const favorable = complement ? total - counts[target] : counts[target];
  const answer = favorable * 100 / total;
  const countList = names.map((name, i) => `${name} ${counts[i]}`).join(', ');
  const sought = complement ? `תוצאה שונה מ״${names[target]}״` : `״${names[target]}״`;
  return {
    question: `${setting}. ${countList}. ${draw}. מה הסיכוי לקבל ${sought}, באחוזים?`,
    answer, unit: '%',
    hint: complement ? 'קבצי יחד את שתי הקבוצות שמתאימות לבקשה. מתוך כמה תוצאות אפשריות הן נבחרות?' : 'ספרי כמה תוצאות מתאימות וכמה יש בסך הכול. איזה חלק מהשלם תופסת הקבוצה?',
    work: `מתוך ${total} תוצאות יש ${favorable} מתאימות, כלומר ${answer} אחוזים. ${chanceNotes[context]}`,
    equation: `${favorable} ÷ ${total} × 100 = ${answer}`,
    trap: answer !== 50 ? trap(100 - answer, 'זה הסיכוי לקבוצה המשלימה. בדקי אילו מהתוצאות נכללות בבקשה.') :
      trap(favorable, 'זה מספר התוצאות המתאימות. האחוז מתאר את חלקן מכל התוצאות.'),
    art(step) {
      let x = 20;
      const blocks = counts.map((count, i) => {
        const w = 280 * count / total;
        const selected = complement ? i !== target : i === target;
        const fill = step && !selected ? '#546780' : colors[i];
        const part = rect(x, 22, w - 2, 28, fill, 3) + label(x + w / 2, 42, count, navy);
        x += w;
        return part;
      }).join('');
      const key = names.map((name, i) => circle(29 + i * 96, 74, 5, colors[i]) + label(67 + i * 96, 79, name)).join('');
      return blocks + key + label(160, 104, step === 2 ? `${answer}%` : (step ? 'הקבוצה המבוקשת מול השלם' : 'כל הרצועה היא כל האפשרויות'), step === 2 ? mint : pale);
    },
  };
}

// Four stations are shown in the same order in the text and the bars.
const chartCases = [
  ['ליד מעברי החציה', ['ספרייה', 'חורשה', 'בריכה', 'מגדל'], 'הולכי רגל'],
  ['בסקר סיסים בשכונה', ['דואר', 'בית ספר', 'מתנ״ס', 'ספרייה'], 'קינים'],
  ['במיון פסולת מהחוף', ['פקקים', 'עטיפות', 'שקיות', 'בקבוקים'], 'פריטים'],
  ['ביומן הספרייה הנודדת', ['שוק', 'מתנ״ס', 'גן', 'מרכז נוער'], 'השאלות'],
  ['במשמרות תצפית שוות באורכן', ['ערב', 'לילה', 'חצות', 'שחר'], 'מטאורים'],
  ['בסקר פרפרים לאורך שביל', ['גשר', 'באר', 'חורשה', 'מצוק'], 'תצפיות'],
];
const chartNotes = [
  'כדאי לבדוק את המעברים גם בשעות אחרות.',
  'כך אפשר לסמן אילו בניינים חשובים לקינון.',
  'המיון עוזר לבחור איזה סוג פסולת לצמצם.',
  'מספר ההשאלות עוזר לתכנן את הביקור הבא.',
  'משך התצפית היה שווה בשתי המשמרות.',
  'אותו פרפר יכול להופיע ביותר מתצפית אחת.',
];
function chart(context, variant) {
  const [setting, names, unit] = chartCases[context];
  const low = 5 + context + variant;
  const values = [low + 8 + variant % 4, low, low + 3, low + 13 + context % 3];
  // Rotate the peaks independently of the labels.
  const order = (context + variant) % 4;
  const counts = names.map((_, i) => values[(i + order) % 4]);
  const a = variant % 4;
  const b = (a + (variant % 2 ? 2 : 1)) % 4;
  const adding = variant % 3 === 1;
  const high = Math.max(counts[a], counts[b]);
  const small = Math.min(counts[a], counts[b]);
  const answer = adding ? high + small : high - small;
  const pair = `״${names[a]}״ ו״${names[b]}״`;
  const task = adding ? `כמה נספרו בקבוצות ${pair} יחד?` : `מה הפער בין הקבוצות ${pair}?`;
  return {
    question: `${setting} נרשמו ${unit}. ${names.map((name, i) => `${name} ${counts[i]}`).join(', ')}. ${task}`,
    answer, unit,
    hint: adding ? 'חפשי את שתי העמודות ששמותיהן בשאלה וצרפי את הספירות שלהן.' : 'חפשי את שתי העמודות ששמותיהן בשאלה. כמה חסר מהקצרה כדי להגיע לגבוהה?',
    work: adding ? `בשתי העמודות נספרו ${counts[a]} ו־${counts[b]}, וביחד ${answer}. ${chartNotes[context]}` :
      `מ־${small} עד ${high} הפער הוא ${answer}. ${chartNotes[context]}`,
    equation: adding ? `${high} + ${small} = ${answer}` : `${high} − ${small} = ${answer}`,
    trap: trap(adding ? high - small : high + small, adding ? 'חישבת את המרחק בין הספירות. כאן מבקשים את שתיהן יחד.' : 'חיברת את שתי הספירות. השאלה מבקשת כמה מפריד ביניהן.'),
    art(step) {
      const max = Math.max(...counts);
      let picture = line(10, 79, 310, 79, '#66809d', 1);
      counts.forEach((n, i) => {
        const x = 43 + i * 78;
        const h = 44 * n / max;
        const focus = i === a || i === b;
        picture += rect(x - 15, 79 - h, 30, h, step && !focus ? '#546780' : colors[i], 2);
        picture += label(x, 73 - h, n) + label(x, 98, names[i], pale, 14);
      });
      // The answer goes under the chart. Above it, it ran into the number on a high bar.
      return `<g transform="translate(0 -9)">${picture}</g>` +
        (step === 2 ? label(160, 109, `${answer} ${unit}`, mint) : '');
    },
  };
}

const meanCases = [
  ['ממגש מים התאדו בכל יום', 'מ״ל', 'ליום', 'יום'],
  ['זמני ההמתנה של נוסעות היו', 'דקות', 'לנוסעת', 'נוסעת'],
  ['רובוט נסע בכל הרצה', 'ס״מ', 'להרצה', 'הרצה'],
  ['במגשי המשתלה נספרו', 'נבטים', 'למגש', 'מגש'],
  ['גבהים של גלים מול המזח היו', 'ס״מ', 'לגל', 'גל'],
  ['חיישן השביל ספר בכל שעה', 'רוכבים', 'לשעה', 'שעה'],
];

// Use a balanced set of deviations with zero sum; the middle value is often
// different from the mean. Later questions recover one unreported observation.
const meanNotes = [
  'זה אומדן לכמות שכדאי להכין ליום נוסף.',
  'נוסעת אחת עשויה לחכות יותר מהממוצע.',
  'המרחק הממוצע משקלל גם הרצה שבה גלגל החליק.',
  'כך אפשר לאמוד כמה מגשים דרושים לכיתה.',
  'גם גל גבוה משתתף בחישוב גובה הגל הממוצע.',
  'בשעת עומס עשויים לעבור רוכבים רבים יותר.',
];
const deviations = [
  [-3, 1, 2], [3, -1, -2], [-4, 1, 2, 1], [1, 4, -2, -3],
  [-3, -2, 1, 1, 3], [5, -3, -1, 0, -1], [3, -5, 1, 4, -3], [-3, -3, 2, 6, -2],
  [-4, 1, 3], [2, 4, -1, -5], [-3, 5, 1, -3], [4, -2, -3, 2, -1],
];
function mean(context, variant) {
  const [setup, unit, each, tag] = meanCases[context];
  const center = 8 + context + variant;
  const values = deviations[variant].map(delta => center + delta);
  const n = values.length;
  const missing = variant >= 8;
  const shown = missing ? values.slice(0, -1) : values;
  const total = center * n;
  const known = sum(shown);
  const answer = missing ? values[n - 1] : center;
  return {
    lab:{values,center},
    question: missing ? `${setup} ${series(shown)} ${unit}, ומדידה אחת חסרה. הממוצע לכל ${n} המדידות הוא ${center}. מה חסר?` :
      `${setup} ${series(shown)} ${unit}. מה הממוצע ${each}?`,
    answer, unit,
    hint: missing ? 'דמייני שכל מדידה שווה לממוצע. מצאי את הסכום הכולל, ואז הסירי את מה שכבר נמדד.' :
      'דמייני שמרכזות את כל הכמויות בקופה ומחלקות אותה שווה בשווה בין כל המדידות.',
    work: missing ? `כדי שב־${n} מדידות הממוצע יהיה ${center}, הסכום צריך להיות ${total}. ידוע על ${known}, והיתרה היא ${answer}.` :
      `הסכום ${total}. בחלוקה שווה בין ${n} מדידות מתקבל ${answer} ${unit} ${each}. ${meanNotes[context]}`,
    equation: missing ? `${center} × ${n} − ${known} = ${answer}` : `${total} ÷ ${n} = ${answer}`,
    trap: missing ? trap(center, 'בחרת בממוצע. רק אם יתר המדידות מתאזנות בדיוק סביבו תהיה זו גם המדידה החסרה.') :
      trap(total, 'זה הסכום של כל המדידות. כמה תקבל כל אחת בחלוקה שווה?'),
    art(step) {
      const top = Math.max(...shown, center, missing && step === 2 ? answer : 0) + 3;
      let picture = '', readings = '';
      const spread = 280 / n;
      for (let i = 0; i < n; i++) {
        const x = 20 + (i + 0.5) * spread;
        const visible = !missing || i < n - 1 || step === 2;
        if (visible) {
          const h = 46 * values[i] / top;
          picture += rect(x - 14, 81 - h, 28, h, colors[i % 4], 2);
          readings += label(x, 75 - h, values[i]);
        } else picture += label(x, 66, '?', gold, 17);
        picture += label(x, 103, `${tag} ${i + 1}`, pale, 14);
      }
      picture += line(12, 81, 308, 81, '#66809d', 1);
      if (step === 1) picture += label(160, 16, missing ? 'מה הסכום הדרוש לכל המדידות?' : 'איך נחלק את הסכום שווה בשווה?', gold, 14);
      if (step === 2) picture += line(14, 81 - 46 * center / top, 306, 81 - 46 * center / top, gold) + label(160, 16, `קו הממוצע עובר ב־${center}`, gold);
      // The average runs just above a low bar, where its number stands. The
      // number comes last on a patch of the board, so the line passes behind it.
      return picture + `<g stroke="${navy}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${readings}</g>`;
    },
  };
}

const medianCases = [
  ['אורכי שריונות של צבים במרכז הצלה', 'ס״מ', 'שריון גדול במיוחד'],
  ['מחירי כיכרות לחם באותו משקל', 'ש״ח', 'כיכר יקרה במיוחד'],
  ['זמני המתנה של משפחות בתור ליריד', 'דקות', 'המתנה ארוכה במיוחד'],
  ['מסות של חלוקים מהחוף', 'גרם', 'חלוק כבד במיוחד'],
  ['זמני הליכה של תלמידות לבית הספר', 'דקות', 'הליכה ארוכה במיוחד'],
  ['גובהי שתילים בערוגת הניסוי', 'ס״מ', 'שתיל גבוה במיוחד'],
];
const medianOffsets = [
  [2, 7, 4], [6, 1, 3], [3, 8, 0, 4, 7], [8, 9, 2, 5, 4],
  [3, 1, 4, 8], [11, 5, 3, 1], [3, 4, 8, 0, 6, 2], [8, 1, 2, 7, 6, 4],
  [3, 16, 1, 3, 2], [5, 6, 2, 24], [29, 2, 7, 4, 1], [6, 7, 22, 2, 3, 0],
];
function median(context, variant) {
  const [setup, unit, outlier] = medianCases[context];
  const values = medianOffsets[variant].map(n => n + 3 + context + variant);
  const ordered = [...values].sort((a, b) => a - b);
  const n = values.length;
  const right = Math.floor(n / 2);
  const left = Math.floor((n - 1) / 2);
  const even = left !== right;
  const answer = (ordered[left] + ordered[right]) / 2;
  const misleading = even ? ordered[right] : Math.max(...values);
  const middleMarked = ordered.map((n, i) => i === left ? `[${n}]` : n).join(',');
  return {
    question: `${setup} נמדדו כך. ${series(values)} ${unit}. מה החציון של המדידות?`,
    answer, unit,
    hint: even ? 'סדרי מהקטן לגדול וזַווגי כל קצה עם הקצה השני, עד שיישארו שני האמצעיים.' :
      'סדרי את המדידות בשורה לפי גודל. התקרבי משני קצות השורה בצעדים שווים.',
    work: even ? `באמצע השורה המסודרת נמצאים ${ordered[left]} ו־${ordered[right]}. הממוצע שלהם הוא ${answer}, ולכן זה החציון.` :
      `אחרי הסידור ${answer} נמצא באמצע. גם אם יש ${outlier}, לכל מדידה יש מקום אחד ברשימה.`,
    equation: even ? `(${ordered[left]} + ${ordered[right]}) ÷ 2 = ${answer}` : `${middleMarked} → ${answer}`,
    trap: even ? trap(misleading, 'בחרת במספר האמצעי הגבוה. בסדרה זוגית מוצאים את נקודת האמצע בין שני האמצעיים.') :
      trap(misleading, 'זו המדידה הגדולה ביותר. החציון נמצא באמצע הרשימה כשהיא מסודרת לפי גודל.'),
    art(step) {
      const sorted = step === 2;
      const cards = sorted ? ordered : values;
      const width = 288 / n;
      const header = sorted ? (even ? 'שני המקומות האמצעיים' : 'המקום האמצעי') :
        (step ? 'מאיזה כרטיס כדאי להתחיל את הסידור?' : 'כרטיסי המדידות בסדר שנרשמו');
      let picture = label(160, 22, header, sorted ? mint : pale);
      cards.forEach((value, i) => {
        const x = 16 + width * i;
        const middle = i >= left && i <= right;
        const mark = sorted ? middle : step && value === ordered[0];
        picture += rect(x + 2, 39, width - 4, 39, mark ? gold : '#435975', 6) +
          label(x + width / 2, 65, value, mark ? navy : pale, 17);
      });
      if (sorted) picture += label(160, 103, `החציון ${answer} ${unit}`, mint);
      return picture;
    },
  };
}

const rangeCases = [
  ['מדחום בחממה רשם בסולם צלזיוס', 'מעלות', 13],
  ['מטוס נייר עבר בכל שיגור', 'מטר', 2],
  ['מד קול בחזרת הלהקה הראה', 'דציבל', 54],
  ['במעגן נמדד גובה המים מעל קו קבוע', 'ס״מ', 18],
  ['משך הנסיעה באותו קטע כביש היה', 'דקות', 9],
  ['מד גשם רשם כמויות יומיות של', 'מ״מ', 1],
];
function range(context, variant) {
  const [setup, unit, base] = rangeCases[context];
  const low = base + Math.floor(variant / 2);
  const difference = 4 + (variant * 3 + context) % 9;
  const high = low + difference;
  const middle = low + Math.floor(difference / 2);
  const ordered = [low, high, middle, middle + 1];
  const values = ordered.map((_, i) => ordered[(i + context + variant) % 4]);
  const newReading = variant >= 8;
  const extra = variant % 2 ? middle : high + 2 + variant % 3;
  const finalHigh = newReading ? Math.max(extra, high) : high;
  const answer = finalHigh - low;
  return {
    question: `${setup} ${series(values)} ${unit}. ${newReading ? `נוספה קריאה של ${extra} ${unit}. מה הטווח כעת` : 'מה הטווח, כלומר הפער בין שתי המדידות הקיצוניות'}?`,
    answer, unit,
    hint: 'מצאי את הקריאה הנמוכה ואת הגבוהה. כמה חסר לנמוכה כדי להגיע לגבוהה?',
    work: newReading && extra <= high ? `הקריאה ${extra} נמצאת בין ${low} ל־${high}. היא לא הזיזה אף קצה, ולכן הטווח נשאר ${answer} ${unit}.` :
      `הגבוהה היא ${finalHigh} והנמוכה ${low}. המרחק בין שני הקצוות הוא ${answer} ${unit}.`,
    equation: `${finalHigh} − ${low} = ${answer}`,
    trap: trap(finalHigh, 'מצאת את הקצה הגבוה. מדדי כמה רחוק הוא מהקצה הנמוך.'),
    art(step) {
      const all = newReading ? [...values, extra] : values;
      const maximum = finalHigh + 3;
      const minimum = low - 2;
      const axis = val => 25 + 270 * (val - minimum) / (maximum - minimum);
      let picture = label(160, 22, step === 2 ? `הטווח ${answer} ${unit}` : 'כל סימן מייצג קריאה במד', step === 2 ? mint : pale);
      picture += line(16, 70, 304, 70, '#8195ad');
      // Duplicate observations stack on the same coordinate.
      const seen = new Map();
      all.forEach(value => {
        const x = axis(value);
        const repeats = seen.get(value) || 0;
        const marked = step && (value === low || value === finalHigh);
        picture += circle(x, 60 - repeats * 11, 5, marked ? gold : lilac);
        if (!repeats && (value === low || value === finalHigh)) picture += label(x, 92, value);
        seen.set(value, repeats + 1);
      });
      if (step === 2) picture += line(axis(low), 102, axis(finalHigh), 102, mint, 3) +
        line(axis(low), 98, axis(low), 106, mint) + line(axis(finalHigh), 98, axis(finalHigh), 106, mint);
      return picture;
    },
  };
}

const speedCases = [
  ['רובוט המיפוי', 'ס״מ', 'שניות', 'ס״מ לשנייה', 5, 2],
  ['שבלול במצלמת מעקב', 'ס״מ', 'דקות', 'ס״מ לדקה', 2, 1],
  ['רוכב בשביל האגם', 'ק״מ', 'שעות', 'קמ״ש', 8, 2],
  ['מצוף שנסחף בנחל', 'מטר', 'דקות', 'מטר לדקה', 12, 3],
  ['קרון בדיקה על מסילה', 'מטר', 'שניות', 'מטר לשנייה', 2, 1],
  ['מסוע המזוודות', 'מטר', 'דקות', 'מטר לדקה', 10, 2],
];
function speed(context, variant) {
  const [traveler, distanceUnit, timeUnit, rateUnit, base, increase] = speedCases[context];
  const rate = base + ((variant % 7) + (variant === 4 ? 1 : 0)) * increase;
  const time = 2 + (variant + context) % 4;
  const distance = rate * time;
  const rest = 1 + variant % 2;
  const find = ['rate', 'distance', 'time'][variant % 3];
  const paused = variant >= 9;
  const answer = find === 'rate' ? rate : find === 'distance' ? distance : time;
  const details = paused ? `בסך הכול ${time + rest} ${timeUnit}, מתוכן ${rest} בעצירה.` : `זמן התנועה ${time} ${timeUnit}.`;
  const question = find === 'rate' ? `${traveler} עבר ${distance} ${distanceUnit}. ${details} מה המהירות הממוצעת בזמן התנועה, ב${rateUnit}?` :
    find === 'distance' ? `${traveler} נע במהירות קבועה של ${rate} ${rateUnit}. ${details} מה המרחק שעבר?` :
      (paused ? `${traveler} עבר ${distance} ${distanceUnit} במהירות ${rate} ${rateUnit}, וגם עצר ל־${rest} ${timeUnit}. כמה ${timeUnit} היה בתנועה?` :
        `${traveler} עבר ${distance} ${distanceUnit} במהירות קבועה של ${rate} ${rateUnit}. כמה ${timeUnit} נמשכה התנועה?`);
  const restingHint = paused && find !== 'time' ? 'הפרידי את זמן העצירה מזמן התנועה לפני החישוב.' : '';
  const clue = { rate: 'חלקי את הדרך בזמן התנועה.', distance: 'חברי מרחק שווה לכל יחידת זמן של תנועה.', time: 'כמה קטעים באורך שעוברים ביחידת זמן נכנסים במרחק הכולל?' }[find];
  const operator = find === 'distance' ? `${rate} × ${time}` : find === 'time' ? `${distance} ÷ ${rate}` : `${distance} ÷ ${time}`;
  const mistaken = find === 'rate' ? (paused ? distance / (time + rest) : distance * time) :
    find === 'distance' ? (paused ? rate * (time + rest) : rate + time) : (paused ? time + rest : distance * rate);
  // Use a whole, exact misconception if the moving-and-resting average repeats.
  const exactTrap = Math.abs(mistaken * 100 - Math.round(mistaken * 100)) < 1e-8;
  return {
    question, answer, unit: find === 'rate' ? rateUnit : find === 'distance' ? distanceUnit : timeUnit,
    hint: restingHint ? `${restingHint} ${clue}` : clue,
    work: find === 'rate' ? `בזמן תנועה של ${time} ${timeUnit} נצבר מרחק של ${distance} ${distanceUnit}. בחלוקה לזמן מתקבלת מהירות ${rate} ${rateUnit}.` :
      find === 'distance' ? `בכל יחידת זמן עוברים ${rate} ${distanceUnit}. במשך ${time} ${timeUnit} של תנועה נצברו ${distance} ${distanceUnit}.` :
        `בכל יחידת זמן עוברים ${rate} ${distanceUnit}. ב־${distance} ${distanceUnit} נכנסים ${time} קטעים כאלה.`,
    equation: `${operator} = ${answer}`,
    trap: mistaken === answer ? trap(rate, 'זה המרחק ליחידת זמן אחת. בדקי כמה יחידות זמן נמשכה הנסיעה.') :
      paused && exactTrap ? trap(mistaken, 'בזמן העצירה לא נצבר מרחק. חשבי רק על פרקי הזמן שבהם הייתה תנועה.') :
      trap(exactTrap ? mistaken : distance * time, find === 'distance' ? 'המהירות נותנת מרחק לכל יחידת זמן. כמה פעמים נצבר אותו מרחק?' : 'חפשי כמה נכנס ביחידה אחת או כמה יחידות נכנסות בדרך. איזו פעולה מודדת זאת?'),
    art(step) {
      const reveal = step === 2;
      const countVisible = find !== 'time' || reveal;
      const distanceVisible = find !== 'distance' || reveal;
      const rateVisible = find !== 'rate' || reveal;
      const slots = countVisible ? time : 1;
      let picture = label(160, 21, `${distanceVisible ? distance : '?'} ${distanceUnit}`, reveal ? mint : pale);
      picture += line(22, 49, 298, 49, step ? mint : '#7192a8', 4);
      for (let i = 0; i <= slots; i++) {
        const x = 22 + 276 * i / slots;
        picture += circle(x, 49, 5, (step && i <= 1) ? gold : lilac);
      }
      picture += label(160, 80, `${countVisible ? time : '?'} ${timeUnit} בתנועה`);
      if (step) picture += label(160, 105, `${rateVisible ? rate : '?'} ${rateUnit}`, reveal ? gold : pale);
      return picture;
    },
  };
}

const densityCases = [
  ['שעווה להכנת נר', [0.8, 0.85, 0.9, 0.95]],
  ['חומר ללבנת משחק', [1.2, 1.4, 1.5, 1.6]],
  ['סגסוגת לתליון', [4, 4.5, 5, 5.5]],
  ['עץ לדגם סירה', [0.4, 0.5, 0.6, 0.7]],
  ['תערובת להכנת אריח', [1.5, 1.75, 2, 2.25]],
  ['זכוכית צבעונית', [2.2, 2.4, 2.5, 2.6]],
];
function density(context, variant) {
  const [sample, densities] = densityCases[context];
  const d = densities[(variant + context) % densities.length];
  const vol = [10, 20, 40, 60, 12, 16, 20, 24, 40, 50, 80, 100][variant];
  const mass = Number(fmt(d * vol));
  const find = variant < 4 || variant >= 9 ? 'density' : variant < 7 ? 'mass' : 'volume';
  const half = variant >= 9;
  const answer = find === 'density' ? d : find === 'volume' ? vol : mass;
  const have = `דגימת ${sample}`;
  const question = half ? `${have} אחידה. המסה ${mass} גרם והנפח ${vol} סמ״ק. לקחו מחצית מהדגימה. מה צפיפות החלק שנלקח?` :
    find === 'density' ? `המסה של ${have} היא ${mass} גרם והנפח ${vol} סמ״ק. כמה גרמים יש בסמ״ק אחד בממוצע?` :
      find === 'mass' ? `בכל סמ״ק של ${sample} יש ${d} גרם. מה המסה של דגימה בנפח ${vol} סמ״ק?` :
        `בכל סמ״ק של ${sample} יש ${d} גרם. דגימה שוקלת ${mass} גרם. מה נפחה?`;
  const numerator = half ? mass / 2 : mass;
  const denominator = half ? vol / 2 : vol;
  return {
    question, answer, unit: find === 'density' ? 'גרם לסמ״ק' : find === 'mass' ? 'גרם' : 'סמ״ק',
    hint: half ? 'בחומר אחיד, מה קורה גם למסה וגם לנפח כשלוקחות מחצית? בדקי כמה גרמים נשארו לכל סמ״ק.' :
      find === 'mass' ? 'דמייני קוביות של סמ״ק אחד. כמה מסה תצטבר כשמצרפות את כולן?' :
        find === 'volume' ? 'חלקי את המסה לקבוצות, שבכל אחת מהן המסה של סמ״ק אחד. כמה קבוצות יתקבלו?' :
          'סמ״ק הוא נפח קובייה שכל צלע שלה סנטימטר. איך תחלקי את המסה בין הקוביות?',
    work: half ? `גם המסה וגם הנפח קטנו בחצי. בחלק שנלקח יש ${fmt(numerator)} גרם ב־${denominator} סמ״ק, ועדיין ${d} גרם לכל סמ״ק.` :
      find === 'density' ? `מחלקות ${mass} גרם ב־${vol} סמ״ק. כך מגלות כמה חומר יש בסמ״ק אחד, כלומר את הצפיפות.` :
      find === 'mass' ? `${vol} יחידות נפח, שבכל אחת ${d} גרם, מצטרפות למסה של ${mass} גרם.` :
        `מחלקות ${mass} גרם בקבוצות של ${d} גרם. כל קבוצה תופסת סמ״ק אחד, ולכן הנפח ${vol} סמ״ק.`,
    equation: find === 'density' ? `${fmt(numerator)} ÷ ${denominator} = ${d}` :
      find === 'mass' ? `${vol} × ${d} = ${mass}` : `${mass} ÷ ${d} = ${vol}`,
    trap: half ? (Number.isInteger(d * 50) ? trap(d / 2, 'המסה קטנה בחצי, וגם הנפח קטן בחצי. בדקי מה קרה לכמות החומר בכל סמ״ק.') :
      trap(numerator, 'זו המסה של מחצית הדגימה. כמה מסה יש בכל סמ״ק של החלק הזה?')) :
      find === 'density' ? trap(mass, 'זו המסה של הדגימה כולה. מבקשים את המסה המתאימה ליחידת נפח אחת.') :
        trap(find === 'mass' ? vol + d : mass * d, find === 'mass' ? 'הצפיפות מתארת מסה בכל סמ״ק. נסי לחזור על אותה כמות לכל יחידת נפח.' : 'כמה קבוצות של גרמים בגודל הנתון נכנסות במסה של הדגימה?'),
    art(step) {
      const reveal = step === 2;
      const m = find !== 'mass' || reveal ? fmt(reveal && half ? numerator : mass) : '?';
      const v = find !== 'volume' || reveal ? fmt(reveal && half ? denominator : vol) : '?';
      // Scale pan for mass and perspective cube for occupied space.
      let picture = rect(30, 69, 94, 8, lilac) + rect(57, 75, 40, 5, '#70869e') +
        polygon('50,68 56,46 98,46 104,68', '#607793') + circle(77, 48, 9, gold) +
        label(77, 98, `${m} גרם`) + label(77, 22, 'מסה');
      picture += polygon('205,46 233,32 262,46 234,60', lilac) +
        polygon('205,47 233,61 233,84 205,70', '#7695b7') + polygon('235,61 263,47 263,71 235,84', mint) +
        label(235, 98, `${v} סמ״ק`) + label(235, 22, 'נפח');
      if (step) picture += label(155, 49, half ? '½' : '1', gold, 17) +
        label(155, 68, half ? 'דגימה' : 'סמ״ק', gold, 14);
      // Raised a little, so the finished sentence has a line of its own below.
      return `<g transform="translate(0 -6)">${picture}</g>` +
        (reveal ? label(160, 111, `בכל סמ״ק ${d} גרם`, mint, 14) : '');
    },
  };
}

// First compare two readings. Then a third reading introduces a second variable.
// Final items exchange the roles of the variable changed and the one held fixed.
const experiments = [
  { setup: 'מרחק גלגול של אותה גולה בס״מ', unit: 'ס״מ', x: ['עץ', 'בד'], z: ['שיפוע קל', 'שיפוע חד'], askX: 'בין המשטחים באותו שיפוע', askZ: 'בין השיפועים על אותו משטח', base: 44, dx: -1, dz: 1 },
  { setup: 'מכל חמישים זרעים נספרו הנבטים', unit: 'נבטים', x: ['חול', 'כבול'], z: ['מעט מים', 'הרבה מים'], askX: 'בין הקרקעות באותה השקיה', askZ: 'בין ההשקיות באותה קרקע', base: 17, dx: 1, dz: -1 },
  { setup: 'זמן ההמסה של קוביות קרח זהות בדקות', unit: 'דקות', x: ['עטופה', 'חשופה'], z: ['בשמש', 'בצל'], askX: 'בין עטופה לחשופה באותו מקום', askZ: 'בין המקומות באותה עטיפה', base: 19, dx: -1, dz: 1 },
  { setup: 'זמן נפילת דגמי מצנח בעשיריות שנייה', unit: 'עשיריות שנ׳', x: ['רחב', 'צר'], z: ['מגובה מטר', 'משני מטרים'], askX: 'בין המצנחים מאותו גובה', askZ: 'בין הגבהים באותו סוג מצנח', base: 20, dx: -1, dz: 1 },
  { setup: 'קריאות מד קול מול אותו רמקול בדציבלים', unit: 'דציבל', x: ['קיר בד', 'קיר עץ'], z: ['מטר', 'שני מטרים'], askX: 'בין הקירות באותו מרחק', askZ: 'בין המרחקים באותו קיר', base: 56, dx: 1, dz: -1 },
  { setup: 'כמות המים שעברה במסנן בדקה במ״ל', unit: 'מ״ל', x: ['נייר', 'בד'], z: ['שכבה', 'שתי שכבות'], askX: 'בין החומרים באותו מספר שכבות', askZ: 'בין מספרי השכבות באותו חומר', base: 38, dx: 1, dz: -1 },
];
function experiment(context, variant) {
  const setup = experiments[context];
  const a = setup.base + variant;
  const b = a + (3 + variant % 6) * setup.dx;
  const c = a + (11 + variant % 4) * setup.dz;
  const exchange = variant >= 8;
  const pair = exchange ? [0, 2] : [0, 1];
  const all = [{ x: 0, z: 0, value: a }, { x: 1, z: 0, value: b }, { x: 0, z: 1, value: c }];
  const order = variant < 3 ? [0, 1] : [[2, 0, 1], [1, 2, 0], [1, 0, 2]][variant % 3];
  const fixed = exchange ? setup.x[0] : setup.z[0];
  const other = all[pair[1]].value;
  const answer = Math.abs(a - other);
  const small = Math.min(a, other);
  const high = Math.max(a, other);
  const rows = order.map(i => `${setup.x[all[i].x]} ${setup.z[all[i].z]} ${all[i].value}`);
  return {
    question: `${setup.setup}. ${rows.join(', ')}. מה הפער ${exchange ? setup.askZ : setup.askX}?`,
    answer, unit: setup.unit,
    hint: 'סמני שתי מדידות שבהן התנאי שמבקשים לשמור נשאר זהה. מה השתנה ביניהן בכמות שנמדדה?',
    work: `בשתי המדידות עם התנאי ״${fixed}״ התקבלו ${small} ו־${high}. בניסוי הזה הפער שנמדד הוא ${answer} ${setup.unit}.`,
    equation: `${high} − ${small} = ${answer}`,
    trap: order.length > 2 ? trap(Math.abs(b - c), 'הזוג הזה שונה בשני תנאים יחד. חפשי זוג שבו משתנה רק התנאי שבשאלה.') :
      trap(high + small, 'זה סך שתי התוצאות. השאלה מבקשת בכמה התוצאה השתנתה.'),
    art(step) {
      const slots = 300 / order.length;
      let picture = '';
      order.forEach((i, pos) => {
        const item = all[i];
        const x = 10 + slots * pos;
        const width = slots - 8;
        const cx = x + width / 2;
        const marked = step && pair.includes(i);
        picture += rect(x, 8, width, 88, marked ? '#365c65' : '#30465f', 6);
        picture += label(cx, 31, setup.x[item.x], exchange && marked ? gold : pale);
        picture += label(cx, 54, setup.z[item.z], !exchange && marked ? gold : pale);
        picture += label(cx, 81, item.value, mint, 17);
      });
      if (step === 2) picture += label(160, 110, `הפער ${answer} ${setup.unit}`, mint);
      return picture;
    },
  };
}

const displacementCases = [
  ['אבן מהוואדי', 'אבנים זהות', 'האבן'],
  ['חרוז זכוכית', 'חרוזי זכוכית זהים', 'החרוז'],
  ['בורג פלדה', 'בורגי פלדה זהים', 'הבורג'],
  ['אריח פסיפס', 'אריחי פסיפס זהים', 'האריח'],
  ['משקולת דיג', 'משקולות דיג זהות', 'המשקולת'],
  ['קוביית מתכת', 'קוביות מתכת זהות', 'הקובייה'],
];
function displacement(context, variant) {
  const [object, plural, pronoun] = displacementCases[context];
  const start = 18 + 3 * variant + 2 * context;
  const one = [6, 2, 1, 4, 3, 5][context] + (variant % 4) * 0.5;
  const count = variant >= 4 && variant < 8 ? (variant % 2 ? 4 : 2) : 1;
  const increase = one * count;
  const end = start + increase;
  const find = variant < 4 ? 'one' : variant < 8 ? 'group' : variant < 10 ? 'end' : 'start';
  const answer = find === 'end' ? end : find === 'start' ? start : one;
  const units = count > 1 ? `${count} ${plural}` : object;
  const oneObject = ['אבן אחת', 'חרוז אחד', 'בורג אחד', 'אריח אחד', 'משקולת אחת', 'קובייה אחת'][context];
  const question = find === 'end' ? `במשורה ${start} מ״ל מים. מטבילות בה ${object} בנפח ${one} סמ״ק עד כיסוי מלא. המים לא נשפכים. מה תהיה הקריאה במ״ל?` :
    find === 'start' ? `אחרי טבילה מלאה של ${object} בנפח ${one} סמ״ק המשורה מראה ${end} מ״ל. כמה מ״ל מים היו בה לפני הטבילה?` :
    `המים כיסו לגמרי ${units}. קריאת המשורה עלתה מ־${start} ל־${end} מ״ל. מה הנפח של ${count > 1 ? oneObject : pronoun} בסמ״ק?`;
  const difference = `${fmt(end)} − ${start}`;
  return {
    question, answer, unit: find === 'end' || find === 'start' ? 'מ״ל' : 'סמ״ק',
    hint: find === 'end' ? 'כל סמ״ק שתופס החפץ מעלה את הקריאה במ״ל אחד. מאיזה קו מתחילות?' :
      find === 'start' ? 'הקו הגבוה כולל גם את המקום שהחפץ תופס. איזו פעולה תחזיר לקו הישן?' :
      count > 1 ? 'השינוי בקו המים שייך לכל החפצים שטבלו יחד. כמה ממנו שייך לחפץ אחד?' :
        'המשורה הכילה מים גם לפני הטבילה. חפשי בכמה עלה הקו. מ״ל אחד שווה לנפח של סמ״ק אחד.',
    work: find === 'end' ? `${pronoun} תופס${['ת', '', '', '', 'ת', 'ת'][context]} מקום שהיה שייך למים. ל־${start} מ״ל מוסיפים ${one} ומגיעים לקו ${end} מ״ל.` :
      find === 'start' ? `החפץ העלה את הקו ב־${one} מ״ל. כשמורידים את התוספת מהקריאה ${end} חוזרים ל־${start} מ״ל מים.` :
        count > 1 ? `המים עלו ב־${increase} מ״ל. מחלקות את השינוי בין ${count} חפצים זהים ומקבלות ${one} סמ״ק לחפץ.` :
          `החפץ דחק מים בנפח של ${one} מ״ל. מ״ל וסמ״ק הם שני שמות לאותו גודל של יחידת נפח.`,
    equation: find === 'end' ? `${start} + ${one} = ${end}` : find === 'start' ? `${end} − ${one} = ${start}` :
      count > 1 ? `(${difference}) ÷ ${count} = ${one}` : `${difference} = ${one}`,
    trap: find === 'end' ? trap(start - one, 'החפץ נכנס למים ודוחק אותם. בדקי לאיזה כיוון זז קו המים.') :
      find === 'start' ? trap(end + one, 'הקריאה כבר כוללת את החפץ שבמים. מה יקרה לקו כשנוציא אותו?') :
      count > 1 ? trap(increase, 'זה המקום שתפסו כל החפצים יחד. מבקשים את הנפח של חפץ אחד.') :
      trap(end, 'זו הקריאה של המים והחפץ יחד. הנפח של החפץ מתאים רק לעלייה בקו המים.'),
    art(step) {
      const max = Math.ceil((end + 4) / 5) * 5;
      const y = val => 85 - 62 * val / max;
      let picture = '';
      [start, end].forEach((reading, i) => {
        const x = i ? 192 : 43;
        const hidden = step < 2 ? (i ? find === 'end' : find === 'start') : false;
        const height = hidden ? null : y(reading);
        if (!hidden) {
          picture += rect(x + 2, height, 58, 84 - height, '#426d8d', 0) + line(x + 2, height, x + 60, height, mint);
        }
        picture += line(x, 13, x, 85, pale) + line(x + 62, 13, x + 62, 85, pale) + line(x, 85, x + 62, 85, pale);
        for (let tick = 1; tick <= 5; tick++) picture += line(x + 49, 86 - 12 * tick, x + 61, 86 - 12 * tick, '#7991ac', 1);
        if (i) for (let j = 0; j < count; j++) picture += circle(x + 9 + 10 * j, 78, 4, gold);
        picture += label(x + 31, 106, `${i ? 'אחרי' : 'לפני'} · ${hidden ? '?' : reading}`);
      });
      if (step) {
        picture += line(120, 49, 180, 49, gold) + polygon('180,49 172,45 172,53', gold);
        picture += label(150, 38, step === 2 ? `+${increase}` : 'שינוי', gold);
      }
      return picture;
    },
  };
}

export const data = [
  skill('chance', 'מה הסיכוי?', 'בהגרלה הוגנת כל כרטיס יכול לעלות. איך מספר הכרטיסים שמתאימים לנו משנה את הסיכוי?', probability),
  skill('chart', 'בלשות בתרשים', 'מי עברה ליד הגשר, ומי ליד הבאר? נקרא את השמות ואת גובה העמודות כדי להשוות בין הספירות.', chart),
  skill('mean', 'ממוצע של מדידות', 'דמייני שאספנו את כל המדידות וחילקנו אותן שווה בשווה. כמה היה מגיע לכל אחת?', mean),
  skill('median', 'מי באמצע?', 'מסדרות את המדידות מהקטנה לגדולה ומחפשות את האמצע. כך גם מדידה יוצאת דופן מקבלת מקום אחד.', median),
  skill('range', 'הטווח בין הקצוות', 'כמה רחוקות הקריאה הגבוהה והקריאה הנמוכה זו מזו? המרחק ביניהן מגלה עד כמה המדידות התפרשו.', range),
  skill('speed', 'כמה דרך בכל רגע?', 'אם נדע כמה דרך עבר הרובוט וכמה זמן ארכה הנסיעה, נוכל לגלות כמה דרך עבר בכל שנייה בממוצע.', speed),
  skill('density', 'צפיפות החומר', 'גוש גדול יכול להיות קל. נשווה את המסה של חומרים באותו נפח ונגלה כמה חומר ארוז בכל קובייה קטנה.', density),
  skill('experiment', 'השוואה הוגנת בניסוי', 'איך נדע מה השתנה בניסוי? נמצא זוג מדידות שנבדלות בתנאי אחד בלבד ונבדוק מה הפער בתוצאות.', experiment),
  skill('displace', 'עליית המים במשורה', 'איך מודדות נפח של אבן עקומה? מטבילות אותה כולה במשורה, כלי מדידה מסומן, ובודקות בכמה עלו המים.', displacement),
];
