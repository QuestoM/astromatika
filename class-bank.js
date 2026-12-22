import { hopsBetween } from './research-drawings.js';

// Local time within one day. Keep the displayed dial and the arithmetic on the same minute count.
const time = (minutes) => String(Math.floor(minutes / 60)).padStart(2, '0') + ':' +
  String(minutes % 60).padStart(2, '0');
const events = ['יציאת הסיור', 'פתיחת המצפה', 'המראת המעבורת', 'תחילת הניסוי', 'שידור המברק', 'פתיחת הסדנה'];
const clockGuides = {
  reading: { title: 'קוראות מחוגים', example: 'כשהמחוג הקצר מצביע על 8 והארוך על 12, השעה 08:00.',
    explanation: 'הקצר מראה שעות. סופרות חמש דקות לכל מספר שאליו הגיע הארוך, החל מ־12.' },
  later: { title: 'מתי נסיים?', example: 'יצאנו בשעה 09:45 לעשרים דקות. ברבע השעה הראשון הגענו ל־10:00.',
    explanation: 'נשארו עוד חמש דקות, לכן נסיים בשעה 10:05.' },
  elapsed: { title: 'כמה זמן עבר?', example: 'בין 08:50 ל־09:10 יש עשר דקות עד השעה העגולה ועוד עשר אחריה.',
    explanation: 'מחברות את שני החלקים ומקבלות עשרים דקות.' },
};
export const clock = { guides: clockGuides, items: [] };
for (const family of Object.keys(clockGuides)) {
  for (const level of [1, 2, 3]) {
    for (const [i, event] of events.entries()) {
      const minute = [[0, 30], [15, 45], [5, 20, 35, 50, 25, 55]][level - 1];
      const start = (6 + i) * 60 + minute[i % minute.length];
      const duration = (level === 1 ? 10 : level === 2 ? 35 : 65) + i * 5;
      const end = start + duration;
      const reading = family === 'reading', later = family === 'later';
      const choices = reading || later ? [0, -5, 30, -60].map(d => time((reading ? start : end) + d)) :
        [duration, duration + 10, duration - 5, duration + 30].map(n => n + ' דקות');
      // Say what to look at again. The size of the slip would give the answer away.
      const recount = Math.floor(start / 60) < Math.floor((end - 1) / 60)
        ? ' ספרי קודם עד השעה העגולה, ואז ממנה עד הסיום.' : ' ספרי שוב בקפיצות של חמש דקות.';
      const choiceHints = ['', ...(reading ? [
        'קרוב מאוד. ספרי שוב את הקפיצות של המחוג הארוך. כל מספר הוא חמש דקות.',
        'בדקי שוב על איזה מספר מצביע המחוג הארוך.',
        'הדקות נכונות. בדקי שוב איזו שעה מראה המחוג הקצר.',
      ] : later ? [
        'קרוב מאוד. ספרי שוב, בקפיצות של חמש דקות.',
        'זה מאוחר מדי. בדקי כמה דקות נמשכת הפעילות.',
        end - 60 < start ? 'השעה הזאת היא עוד לפני ההתחלה.' :
          'זה מוקדם מדי. בדקי מה קורה כשעוברים שעה עגולה.',
      ] : ['זה יותר מדי זמן.' + recount, 'זה מעט מדי זמן.' + recount, 'זה הרבה יותר מדי זמן.' + recount])];
      clock.items.push({
        id: family + '-' + level + '-' + i, scene: family + '-' + i, family, level,
        context: reading ? 'זה השעון ברגע ' + event + ' בבוקר.' :
          later ? event + ' בשעה ' + time(start) + '. הפעילות נמשכת ' + duration + ' דקות.' :
            event + ' בשעה ' + time(start) + '. סיימנו בשעה ' + time(end) + '.',
        dial: reading ? start : undefined,
        ...(!reading && { drawing: { type: 'hops', at: hopsBetween(start, end) } }),
        prompt: reading ? 'איזו שעה כדאי לרשום ביומן?' : later ? 'באיזו שעה נסיים?' : 'כמה דקות נמשכה הפעילות?',
        choices, choiceHints, answer: 0,
        hint: reading ? 'התחילי במחוג השעות הקצר. כל מספר שהמחוג הארוך עובר מוסיף חמש דקות.' :
          later ? 'התחילי בשעת היציאה והתקדמי בקפיצות של דקות.' : 'התקדמי משעת ההתחלה עד לשעת הסיום וספרי את הדקות.',
        explanation: reading ? 'המחוג הארוך מצביע על ' + (start % 60 / 5 || 12) + ', כלומר ' +
          (start % 60) + ' דקות אחרי השעה ' + Math.floor(start / 60) + '.' :
          'מ־' + time(start) + ' עד ' + time(end) + ' עוברות ' + duration + ' דקות.',
      });
    }
  }
}
const quantities = {
  length: { title: 'אורך', small: 'ס״מ', large: 'מטר', factor: 100, objects: ['חבל', 'בד', 'כבל', 'סרט', 'צינור', 'חוט'],
    example: 'אורך הסרט הוא מטר אחד ועוד 20 ס״מ. מטר אחד שווה 100 ס״מ.',
    explanation: 'מחברות 100 ועוד 20 ומקבלות 120 ס״מ.' },
  mass: { title: 'מסה', small: 'גרם', large: 'ק״ג', factor: 1000, objects: ['אורז', 'קמח', 'סוכר', 'מלח', 'קקאו', 'חול'],
    example: 'בכלי יש קילוגרם אורז ועוד 200 גרם. קילוגרם אחד שווה 1,000 גרם.',
    explanation: 'מחברות 1,000 ועוד 200 ומקבלות 1,200 גרם.' },
  volume: { title: 'נפח', small: 'מ״ל', large: 'ליטר', factor: 1000, objects: ['מים', 'מיץ', 'שמן', 'חלב', 'צבע', 'דיו'],
    example: 'במכל יש ליטר מים ועוד 250 מ״ל. ליטר אחד שווה 1,000 מ״ל.',
    explanation: 'מחברות 1,000 ועוד 250 ומקבלות 1,250 מ״ל.' },
};
export const measure = { guides: {}, items: [] };
for (const [family, { title, small, large, factor, objects, example, explanation }] of Object.entries(quantities)) {
  measure.guides[family] = { title, example, explanation };
  for (const [i, object] of objects.entries()) {
    for (const level of [1, 2, 3]) {
      const extra = (i + 1) * factor / 10, whole = 1 + Math.floor(i / 2);
      const total = level === 1 ? whole * factor : level === 2 ? whole * factor + extra : whole * factor - extra;
      const initial = whole + ' ' + large + ' של ' + object;
      const modifier = extra + ' ' + small;
      const part = (n, kind) => ({ n, kind, unit: small });
      const units = Array(whole).fill({ ...part(factor, 'whole'), label: '1 ' + large });
      const parts = level === 1 ? units : level === 2 ? [...units, { ...part(extra, 'add'), label: 'עוד' }] :
        [...units.slice(1), part(factor - extra, 'whole'), part(extra, 'gone')];
      measure.items.push({
        id: family + '-' + level + '-' + i, family, level, scene: family + '-' + i,
        context: 'בסדנה יש ' + initial + '.' + (level === 1 ? '' : level === 2 ?
          ' הצוות מביא עוד ' + modifier + '.' : ' לוקחות מתוכם ' + modifier + ' לניסוי.'),
        drawing: { type: 'blocks', parts, ...(level === 3 && { total: 'נשארו ' + total + ' ' + small }) },
        prompt: 'איזו כמות של ' + object + ' ' + (level === 3 ? 'נשארה' : 'יש עכשיו') + ' בסדנה?',
        choices: [total, total + factor, total + factor / 10, total - factor / 10].map(n => n + ' ' + small),
        choiceHints: ['', 'זה יותר מדי. בדקי כמה ' + small + ' יש ב־' + whole + ' ' + large + '.',
          ...['זה יותר מדי. ', 'זה מעט מדי. '].map(slip => slip + (level === 1
            ? 'כאן רק מחליפים את היחידה. לא הוסיפו ולא לקחו.'
            : 'בדקי שוב כמה ' + small + ' ' + (level === 2 ? 'הוסיפו.' : 'לקחו.')))],
        answer: 0, hint: 'ביחידה אחת של ' + large + ' יש ' + factor + ' ' + small + '. התחילי בהמרה.',
        explanation: (whole === 1 ? large + ' אחד הוא ' : whole + ' ' + large + ' הם ') + whole * factor + ' ' + small + '.' +
          (level === 1 ? '' : (level === 2 ? ' מוסיפות ' : ' מחסרות ') + modifier + ' ומקבלות ' + total + ' ' + small + '.'),
      });
    }
  }
}

// The available time is the overlap, not the length of either activity.
clock.guides.overlap = {
  title: 'מתי נוכל להיפגש?',
  example: 'את פנויה משלוש עד חמש. חברה פנויה מארבע עד שש. הזמן המשותף מתחיל בארבע ומסתיים בחמש.',
  explanation: 'מתחילות כששתיכן כבר פנויות ומסיימות כשאחת מכן צריכה לצאת.',
  inquiry: {
    context:'מיכל מגיעה לספרייה בשתיים ויוצאת בארבע. תמר תגיע בשלוש ותצא בחמש.',
    prompt:'מה יוסיף להן זמן קריאה יחד?',
    choices:['מיכל תגיע בשעה אחת','תמר תגיע בשתיים','תמר תצא בשש','מיכל תצא בשלוש'],
    answer:1, explanation:'אם תמר תגיע בשתיים, שתיהן יהיו בספרייה משתיים עד ארבע. הן ירוויחו שעה שלמה יחד.',
    hint:'ציירי את הזמן של כל אחת. מתי הן יחד, ואיזה שינוי מאריך את הזמן הזה?',
  },
};
const meetups = [
  ['library','לקרוא בספרייה',14*60,30,45,15],
  ['show','להתאמן על הצגה',15*60+15,45,30,20],
  ['garden','להשקות את הגינה',8*60+20,20,25,10],
  ['music','לנגן יחד',16*60+40,15,40,30],
  ['project','להכין דגם לכיתה',13*60+50,25,50,20],
  ['chess','לשחק שחמט',11*60+30,10,35,15],
];
for (const [i,[scene, activity, start, wait, together, after]] of meetups.entries()) {
  const meet = start + wait, leave = meet + together, end = leave + after;
  const first = time(start) + ' עד ' + time(leave);
  const second = time(meet) + ' עד ' + time(end);
  const free = [{ from: start, to: leave }, { from: meet, to: end }];
  const drawing = { type: 'lanes', common: [meet, leave],
    people: [{ name: 'את', ...free[i % 2] }, { name: 'תמר', ...free[1 - i % 2] }] };
  const context = 'את ותמר רוצות ' + activity + '. את פנויה מ־' +
    (i % 2 ? second : first) + '. תמר פנויה מ־' + (i % 2 ? first : second) + '.';
  const tasks = [
    ['מה השעה המוקדמת ביותר שבה תוכלו להתחיל יחד?', [meet,start,leave,end].map(time),
      'בדקי מי פנויה אחרונה.', 'רק ב־' + time(meet) + ' שתיכן כבר פנויות.',
      ['בשעה הזאת רק אחת מכן פנויה. חכי עד שגם השנייה תתפנה.',
        'בשעה הזאת אחת מכן כבר צריכה לצאת. שאלו מתי מתחילים.',
        'בשעה הזאת גם האחרונה כבר יוצאת. שאלו מתי מתחילים.']],
    ['עד איזו שעה לכל המאוחר תוכלו להישאר יחד?', [leave,end,start,meet].map(time),
      'מי צריכה לצאת ראשונה?', 'ב־' + time(leave) + ' אחת מכן כבר צריכה לצאת. כאן מסתיים המפגש.',
      ['לפני השעה הזאת אחת מכן כבר הלכה. בדקי מי צריכה לצאת קודם.',
        'בשעה הזאת אחת מכן עוד לא פנויה. שאלו מתי נפרדים.',
        'כאן המפגש מתחיל. שאלו מתי נפרדים.']],
    ['כמה דקות לכל היותר תוכלו לבלות יחד?',
      [together,together+wait,together+after,end-start].map(n=>n+' דקות'),
      'סמני מתי שתיכן כבר שם ומתי הראשונה צריכה ללכת.',
      'שתיכן פנויות מ־' + time(meet) + ' עד ' + time(leave) + '. אלה ' + together + ' דקות.',
      ['כאן נספר גם הזמן שלפני ששתיכן פנויות.',
        'כאן נספר גם הזמן אחרי שאחת מכן הלכה.',
        'כאן נספר הזמן של שתיכן מההתחלה ועד הסוף. ספרי רק כששתיכן שם.']],
  ];
  for (const [step,[prompt, choices, hint, explanation, slips]] of tasks.entries()) {
    clock.items.push({id:'meet-'+scene+'-'+step, scene:'meet-'+scene, family:'overlap',
      context, drawing, prompt, choices, choiceHints:['', ...slips], hint, explanation, answer:0, level:step+1});
  }
}

measure.guides.fill = {
  title: 'בקבוק אחד, כמה כוסות?',
  example: 'ליטר מיץ הוא אלף מיליליטר. בכוס נכנסים מאתיים מיליליטר. חמש כוסות מלאות ירוקנו את הבקבוק.',
  explanation: 'נפח המשקה שווה למספר הכוסות המלאות כפול הנפח בכל כוס, ועוד מה שנשאר בבקבוק.',
  inquiry: {
    context:'לפיקניק יש לנו ליטר מים. החלפנו כוסות של מאה מיליליטר בכוסות של מאתיים מיליליטר.',
    prompt:'איזה שינוי יקרה אם נמלא כל כוס עד הסוף?',
    choices:['נמלא פי שניים כוסות','נמלא חצי ממספר הכוסות','נמלא אותו מספר כוסות','נמלא כוס אחת פחות'],
    answer:1, explanation:'כל כוס מחזיקה פי שניים מים. אותו ליטר ימלא חמש כוסות גדולות במקום עשר קטנות.',
    hint:'חשבי כמה כוסות של 100 מ״ל ממלאים מליטר, ואז כמה כוסות של 200 מ״ל.',
  },
};
const drinks = [
  ['lemon','לימונדה',100,1,4], ['orange','מיץ תפוזים',200,1,3],
  ['water','מים',250,2,6], ['grape','מיץ ענבים',125,1,5],
  ['tea','תה קר',200,2,7], ['apple','מיץ תפוחים',250,1,2],
];
for (const [scene, drink, cup, litres, poured] of drinks) {
  const capacity = litres * 1000, used = poured * cup, left = capacity - used;
  const context = 'בבקבוק יש ' + (litres === 1 ? 'ליטר אחד' : 'שני ליטרים') +
    ' של ' + drink + '. כל כוס מכילה ' + cup + ' מ״ל.';
  const tasks = [
    ['כמה מ״ל נחוצים למילוי ' + poured + ' כוסות?',used,cup,' מ״ל',
      'חברי את נפח הכוס שוב לכל כוס נוספת.',
      'בכל כוס יש ' + cup + ' מ״ל. נכפיל ב־' + poured + ' ונקבל ' + used + ' מ״ל.',
      ['הכמות הזאת תמלא פחות כוסות.', 'הכמות הזאת תמלא יותר כוסות.']],
    ['כמה כוסות מלאות אפשר למזוג מהבקבוק כולו?',capacity/cup,1,' כוסות',
      'המירי את כל הבקבוק למיליליטרים וחלקי בנפח הכוס.',
      'בבקבוק ' + capacity + ' מ״ל. נחלק ב־' + cup + ' ונקבל ' + capacity/cup + ' כוסות מלאות.',
      ['אחרי הכוסות האלה עוד נשאר משקה בבקבוק.', 'אין בבקבוק מספיק משקה לכל הכוסות האלה.']],
    ['מזגנו ' + poured + ' כוסות מלאות. כמה מ״ל נשארו בבקבוק?',left,cup,' מ״ל',
      'כמה מזגת לכוסות בסך הכול? החסירי מהכמות ההתחלתית.',
      'מזגנו ' + used + ' מ״ל מתוך ' + capacity + ' מ״ל. נשארו ' + left + ' מ״ל.',
      ['זה מעט מדי. בדקי כמה נמזג לכוסות.', 'זה יותר ממה שנשאר. בדקי כמה נמזג לכוסות.']],
  ];
  const cups = (count, kind) => Array(count).fill({ n: cup, kind, unit: 'מ״ל' });
  const drawings = [
    { parts: cups(poured, 'whole'), total: 'יחד ' + used + ' מ״ל' },
    { parts: cups(capacity / cup, 'whole'), total: capacity / cup + ' כוסות, יחד ' + capacity + ' מ״ל' },
    { parts: [...cups(poured, 'gone'), { n: left, kind: 'add', unit: 'מ״ל', label: 'נשארו' }], total: 'בבקבוק היו ' + capacity + ' מ״ל' },
  ];
  for(const [step,[prompt,value,delta,unit,hint,explanation,[low,high]]] of tasks.entries()) {
    const choices = [0,-1,1,2].map(offset => (value + offset * delta) + unit);
    measure.items.push({id:'fill-'+scene+'-'+step, scene:'fill-'+scene, family:'fill',
      context, drawing:{ type:'blocks', ...drawings[step] }, prompt, choices, choiceHints:['',low,high,high], hint, explanation, answer:0, level:step+1});
  }
}

clock.guides.timetable = {
  title: 'בוחרות נסיעה לפי לוח',
  example: 'הקרון יוצא ב־09:10, ב־09:25 וב־09:40. הגעת לרציף ב־09:18. הקרון הראשון שתספיקי אליו יוצא ב־09:25.',
  explanation: 'מאתרות את שעת ההגעה על ציר הזמן ומתקדמות ליציאה הבאה בלוח. כשיש פגישה בקצה השני, בודקות גם מתי הנסיעה מסתיימת.',
};
const services = [
  ['forest', 'רכבת היער', 'הסיור בין הצמרות', 8 * 60 + 5, 15],
  ['moon', 'מעבורת הירח', 'ההליכה אל המכתש', 9 * 60 + 25, 12],
  ['reef', 'סירת השונית', 'התצפית בדגים', 10 * 60 + 42, 10],
  ['hill', 'רכבל ההר', 'המפגש בפסגה', 11 * 60 + 35, 20],
  ['museum', 'אוטובוס המוזיאון', 'הסדנה בגלריה', 13 * 60 + 50, 8],
  ['star', 'קרון המצפה', 'התצפית בכוכבים', 18 * 60 + 15, 25],
];
for (const [i, [scene, name, event, first, gap]] of services.entries()) {
  const departures = Array.from({ length: 4 }, (_, j) => first + gap * j);
  const choices = departures.map(time);
  const board = 'בלוח של ' + name + ' רשומות היציאות ' + choices.join(', ') + '. ';
  const entry = { family: 'timetable', scene: 'timetable-' + scene, choices };
  const arrive = departures[i % 3] + 3;
  const startWalk = departures[i % 2] + 2, walk = gap + 2;
  const latest = 1 + i % 2, trip = 12 + i * 3;
  const deadline = departures[latest] + trip + 4;
  const around = (answer, before, after) =>
    choices.map((_, j) => j < answer ? before : j > answer ? after : '');
  const later = 'גם אליה תספיקי, אבל יש יציאה מוקדמת יותר שמתאימה.';
  clock.items.push(
    { ...entry, id: 'timetable-' + scene + '-1', level: 1,
      context: board + 'הגעת לרציף בשעה ' + time(arrive) + '.',
      prompt: 'מהי היציאה הראשונה שתספיקי אליה?', answer: i % 3 + 1,
      drawing: { type: 'hops', at: [arrive, departures[i % 3 + 1]], notes: ['המתנה'] },
      choiceHints: around(i % 3 + 1, 'היציאה הזאת כבר עברה כשהגעת לרציף.', later),
      hint: 'אתרי בלוח את היציאה הראשונה שמגיעה אחרי שעת ההגעה שלך.',
      explanation: 'בשעה ' + time(arrive) + ' היציאה של ' + choices[i % 3] + ' כבר עברה. הבאה היא ' + choices[i % 3 + 1] + '.' },
    { ...entry, id: 'timetable-' + scene + '-2', level: 2,
      context: board + 'יצאת ברגל לרציף ב־' + time(startWalk) + '. ההליכה נמשכת ' + walk + ' דקות.',
      prompt: 'מהי היציאה הראשונה שתספיקי אליה?', answer: i % 2 + 2,
      drawing: { type: 'hops', at: [startWalk, startWalk + walk, departures[i % 2 + 2]], notes: ['הליכה', 'המתנה'] },
      choiceHints: around(i % 2 + 2, 'בשעה הזאת עוד לא הגעת לרציף. בדקי מתי תסיימי ללכת.', later),
      hint: 'חשבי באיזו שעה תגיעי לרציף. רק אז בדקי את לוח היציאות.',
      explanation: 'תגיעי ב־' + time(startWalk + walk) + '. היציאה הקודמת כבר עברה, והראשונה שעדיין מחכה לך בלוח היא ' + choices[i % 2 + 2] + '.' },
    { ...entry, id: 'timetable-' + scene + '-3', level: 3,
      context: board + 'משך הנסיעה הוא ' + trip + ' דקות. צריך להגיע לפעילות ״' + event + '״ עד השעה ' + time(deadline) + '.',
      prompt: 'מהי היציאה המאוחרת ביותר שתביא אותך בזמן?', answer: latest,
      drawing: { type: 'hops', at: [departures[latest], departures[latest] + trip, deadline], notes: ['נסיעה', 'נשאר זמן'] },
      choiceHints: around(latest, 'היא תביא אותך בזמן, אבל אפשר לצאת גם מאוחר יותר.',
        'היא תגיע אחרי שעת היעד. הוסיפי לה את זמן הנסיעה ובדקי.'),
      hint: 'החסירי את זמן הנסיעה משעת היעד. חפשי בלוח את היציאה האחרונה לפני הזמן שמצאת או בדיוק בו.',
      explanation: 'צריך לצאת עד ' + time(deadline - trip) + '. היציאה של ' + choices[latest] + ' תגיע ב־' + time(departures[latest] + trip) + '. הבאה תגיע אחרי שעת היעד.' },
  );
}

clock.guides.countdown = {
  title: 'מתכננות מהסוף להתחלה',
  example: 'השיגור ב־11:00. קודם צריך עשר דקות לבדיקה ועוד חמש דקות לחגירת החגורות. מתחילות ב־10:45.',
  explanation: 'מסדרות את הפעולות על ציר הזמן. כשמבקשים את שעת ההתחלה האחרונה האפשרית, הולכות לאחור משעת היעד.',
};
const preparations = [
  ['concert', 'ההופעה', 'לכוון את הכלים', 'לפרוש את התווים'],
  ['race', 'המרוץ', 'לבדוק את האופניים', 'לחבוש קסדה'],
  ['picnic', 'הפיקניק', 'לארוז כריכים', 'למלא בקבוקים'],
  ['video', 'ההקרנה', 'למתוח את המסך', 'לכוון את המקרן'],
  ['sail', 'ההפלגה', 'לסדר את החבלים', 'ללבוש חגורות הצלה'],
  ['fair', 'היריד', 'לפרוש מפות על הדוכנים', 'להציב את השלטים'],
];
for (const [i, [scene, event, taskA, taskB]] of preparations.entries()) {
  const deadline = 60 * (9 + i) + 5 * (i % 3);
  const a = 10 + i * 2, b = 4 + i, reserve = 5 + i;
  for (const level of [1, 2, 3]) {
    const total = a + (level >= 2 ? b : 0) + (level === 3 ? reserve : 0);
    const answer = deadline - total;
    let context = 'שעת הפתיחה של ' + event + ' היא ' + time(deadline) + '. דרושות ' + a + ' דקות כדי ' + taskA + '.';
    if (level >= 2) context += ' אחר כך דרושות ' + b + ' דקות כדי ' + taskB + '.';
    if (level === 3) context += ' הצוות רוצה לסיים את ההכנות לפחות ' + reserve + ' דקות לפני הפתיחה.';
    clock.items.push({
      id: 'countdown-' + scene + '-' + level, scene: 'countdown-' + scene, family: 'countdown', level,
      context, prompt: 'באיזו שעה לכל המאוחר נתחיל בהכנות?',
      choices: [answer, deadline, deadline + total, level === 1 ? answer - 5 : answer + b].map(time), answer: 0,
      drawing: { type: 'hops', at: [answer, answer + a, ...(level > 1 ? [answer + a + b] : []), ...(level > 2 ? [deadline] : [])],
        notes: level === 1 ? ['ההכנה'] : ['הכנה ראשונה', 'הכנה שנייה', 'זמן פנוי'] },
      choiceHints: ['', 'זו כבר שעת הפתיחה. ההכנות צריכות להסתיים לפניה.',
        'זה אחרי הפתיחה. מתחילים להכין לפני שעת היעד, לא אחריה.',
        level === 1 ? 'השעה הזאת מספיקה, אבל אפשר להתחיל מאוחר יותר.' : 'כאן חסר הזמן של אחת ההכנות.'],
      hint: 'סמני את שעת הפתיחה. לכי אחורה בזמן דרך כל מה שצריך לקרות לפניה.',
      explanation: (level === 1 ? 'צריך לפנות ' + a + ' דקות.' :
        'שתי ההכנות נמשכות יחד ' + (a + b) + ' דקות.' + (level === 3 ? ' עם הזמן הפנוי צריך לפנות ' + total + ' דקות.' : '')) +
        ' אם נתחיל ב־' + time(answer) + ', נהיה מוכנות ב־' + time(answer + (level === 1 ? a : a + b)) + '.',
    });
  }
}

measure.guides.ruler = {
  title: 'סרגל שמתחיל באמצע',
  example: 'קצה אחד של סרט מונח על הסימון 4 ס״מ, והקצה השני על 11 ס״מ. בין הקצוות יש שבעה מרווחים של סנטימטר.',
  explanation: 'הסימונים מתארים מיקום. אורך הוא המרחק בין שני מיקומים. כשמזיזים את שני הקצוות יחד, האורך נשמר.',
};
const lengths = [['strip', 'רצועת נייר'], ['ribbon', 'סרט בד'], ['straw', 'קש שתייה'],
  ['ruler', 'מקל עץ'], ['cord', 'שרוך נעל'], ['pipe', 'צינור גמיש']];
for (const [i, [scene, object]] of lengths.entries()) {
  const origin = i + 2, length = i + 8, end = origin + length, move = 2 * i + 3;
  const at = (n) => n + ' ס״מ';
  const entry = { family: 'ruler', scene: 'ruler-' + scene };
  measure.items.push(
    { ...entry, id: 'ruler-' + scene + '-1', level: 1,
      context: 'הנחנו ' + object + ' לאורך סרגל. הקצוות נמצאים בסימונים ' + at(origin) + ' ו־' + at(end) + '.',
      prompt: 'מה האורך בין שני הקצוות?', choices: [length, end, end + origin, length + 1].map(at), answer: 0,
      drawing: { type: 'ruler', from: origin, to: end },
      choiceHints: ['', 'זה הסימון שליד הקצה השני. בדקי מאיפה מתחיל החפץ.',
        'כאן חיברת את שני הסימונים. האורך הוא המרחק ביניהם.', 'קרוב. ספרי את הרווחים בין הקווים, לא את הקווים.'],
      hint: 'ספרי את המרווחים מהמקום שבו מתחיל החפץ עד למקום שבו הוא מסתיים.',
      explanation: 'הקצה מתחיל ב־' + at(origin) + '. מן הסימון הזה עד ' + at(end) + ' עוברים ' + length + ' מרווחים של סנטימטר.' },
    { ...entry, id: 'ruler-' + scene + '-2', level: 2,
      context: 'האורך של ' + object + ' הוא ' + at(length) + '. הנחנו קצה אחד על ' + at(origin) + ' ויישרנו את החפץ לעבר המספרים הגדלים.',
      prompt: 'על איזה סימון יגיע הקצה השני?', choices: [end, length, length - origin, end + 1].map(at), answer: 0,
      drawing: { type: 'ruler', from: origin, to: end },
      choiceHints: ['', 'זה האורך של החפץ. בדקי על איזה סימון מונח הקצה הראשון.',
        'החפץ פונה לעבר המספרים הגדלים, לכן מתקדמים ולא חוזרים.', 'קרוב. ספרי את הרווחים בין הקווים, לא את הקווים.'],
      hint: 'התחילי בסימון הנתון והתקדמי ממנו כאורך החפץ.',
      explanation: 'מתחילות בסימון ' + origin + ', מתקדמות ' + length + ' מרווחים ומגיעות לסימון ' + at(end) + '.' },
    { ...entry, id: 'ruler-' + scene + '-3', level: 3,
      context: 'הקצוות של ' + object + ' נמצאים על ' + at(origin) + ' ו־' + at(end) + '. הזזנו את החפץ בלי למתוח אותו. כעת הקצה הראשון על ' + at(origin + move) + '.',
      prompt: 'על איזה סימון נמצא כעת הקצה השני, בכיוון המספרים הגדלים?', choices: [end + move, end, length, end + move + origin].map(at), answer: 0,
      drawing: { type: 'ruler', from: origin + move, to: end + move, before: [origin, end] },
      choiceHints: ['', 'כאן היה הקצה השני לפני ההזזה.', 'זה האורך של החפץ. שאלו על המקום של הקצה.',
        'זה רחוק מדי. בדקי בכמה זז הקצה הראשון.'],
      hint: 'האורך נשמר בזמן ההזזה. בדקי בכמה עבר הקצה הראשון והזיזי באותו מרחק את הקצה השני.',
      explanation: 'הקצה הראשון התקדם ' + at(move) + '. גם הקצה השני התקדם ' + at(move) + ', מן הסימון ' + end + ' לסימון ' + (end + move) + '.' },
  );
}

measure.guides.balance = {
  title: 'מפענחות את המשקל',
  example: 'קופסה ריקה שוקלת 20 גרם. עם שתי גולות זהות המשקל מראה 50 גרם. שתי הגולות יחד שוקלות 30 גרם, וכל אחת 15 גרם.',
  explanation: 'המספר על המשקל כולל את הכלי. מחסרות את מסת הכלי כדי למצוא את התכולה. כשהפריטים זהים אפשר לחלק את התכולה למספר הפריטים.',
};
const collections = [
  ['beads', 'חרוזים'], ['coins', 'מטבעות'], ['blocks', 'קוביות'], ['marbles', 'גולות'], ['buttons', 'כפתורים'], ['clips', 'אטבים'],
];
for (const [i, [scene, objects]] of collections.entries()) {
  const tare = 18 + 3 * i, unit = 4 + i, count = 3 + i % 3, net = unit * count, gross = tare + net;
  const grams = (n) => n + ' גרם';
  const entry = { family: 'balance', scene: 'balance-' + scene };
  const box = { n: tare, kind: 'tare', unit: 'גרם', label: 'הקופסה' };
  const pieces = (n, kind) => Array(n).fill({ n: unit, kind, unit: 'גרם' });
  const drawing = { type: 'blocks', parts: [box, ...pieces(count, 'whole')], total: 'המשקל מראה ' + grams(gross) };
  const context = 'קופסה ריקה שוקלת ' + grams(tare) + '. אחרי שמניחים בה ' + count + ' ' + objects +
    ' בעלי מסה שווה, המשקל מראה ' + grams(gross) + '.';
  measure.items.push(
    { ...entry, id: 'balance-' + scene + '-1', level: 1,
      context, prompt: 'כמה שוקלת כל התכולה יחד?', choices: [net, gross, gross + tare, unit].map(grams), answer: 0,
      drawing, choiceHints: ['', 'במספר הזה נכללת גם הקופסה.', 'כאן הקופסה נספרה פעמיים. שאלו רק על מה שבתוכה.',
        'זה פריט אחד. שאלו על כל התכולה יחד.'],
      hint: 'בשקילה השנייה נכללה גם הקופסה הריקה. כמה גרמים הוספנו לה?',
      explanation: 'מתוך ' + grams(gross) + ', הקופסה עצמה שוקלת ' + grams(tare) + '. נשארים ' + grams(net) + ' לתכולה.' },
    { ...entry, id: 'balance-' + scene + '-2', level: 2,
      context, prompt: 'כמה שוקל פריט אחד מתוך הקופסה?', choices: [unit, count + unit, net, gross].map(grams), answer: 0,
      drawing, choiceHints: ['', 'זה כבד מדי לפריט אחד. חלקי את התכולה שווה בשווה.', 'זו כל התכולה יחד. שאלו על פריט אחד.',
        'כאן נכללים גם הקופסה וגם כל הפריטים.'],
      hint: 'מצאי את המשקל של כל הפריטים בלי הקופסה, ואחר כך חלקי אותו שווה בשווה.',
      explanation: 'כל התכולה שוקלת ' + grams(net) + '. מחלקות ל־' + count + ' פריטים שווים ומקבלות ' + grams(unit) + ' לפריט.' },
    { ...entry, id: 'balance-' + scene + '-3', level: 3,
      context: context + ' הוצאנו פריט אחד והשארנו את כל השאר בקופסה.',
      prompt: 'מה יראה עכשיו המשקל?', choices: [gross - unit, net - unit, gross - count, gross + unit].map(grams), answer: 0,
      drawing: { type: 'blocks', parts: [box, ...pieces(count - 1, 'whole'), ...pieces(1, 'gone')], total: 'המשקל מראה ' + grams(gross - unit) },
      choiceHints: ['', 'הקופסה עדיין על המשקל. גם היא נשקלת.', 'כאן ירד מספר הפריטים. בדקי כמה שוקל פריט אחד.',
        'הוצאנו פריט, לכן המשקל צריך לרדת.'],
      hint: 'מצאי כמה שוקל פריט אחד. המשקל ממשיך לשקול גם את הקופסה.',
      explanation: 'משקל הפריטים יחד הוא ' + grams(net) + ', כלומר ' + grams(unit) + ' לפריט. הורדנו פריט אחד מהמשקל הקודם, ונשארו ' + grams(gross - unit) + '.' },
  );
}

clock.guides.timetable.inquiry = {
  context: 'שתי רכבות יוצאות לאותו יעד. המקומית יוצאת ב־09:00 ונוסעת 45 דקות. המהירה יוצאת ב־09:15 ונוסעת 20 דקות.',
  prompt: 'באיזו רכבת נגיע קודם?',
  choices: ['במהירה, כי תגיע ב־09:35', 'במקומית, כי היא יוצאת קודם', 'שתיהן יגיעו ב־09:45', 'צריך לדעת את אורך המסילה'],
  answer: 0, explanation: 'המקומית תגיע ב־09:45. המהירה יוצאת מאוחר יותר אבל תגיע ב־09:35, עשר דקות לפניה.',
  hint: 'חשבי לכל רכבת את שעת ההגעה: שעת היציאה ועוד משך הנסיעה.',
};
clock.guides.countdown.inquiry = {
  context: 'נשארו 12 דקות לפתיחת הדוכן. תליית השלט נמשכת 7 דקות וסידור התגיות 8 דקות. לומה מתחילה לתלות את השלט ופיפ מתחיל לסדר את התגיות באותו רגע.',
  prompt: 'כמה דקות יישארו מרגע ששניהם יסיימו עד לפתיחה?',
  choices: ['3 דקות', '4 דקות', '5 דקות', 'יחסרו 3 דקות'], answer: 1,
  explanation: 'הם עובדים במקביל. השלט מוכן אחרי 7 דקות, והתגיות אחרי 8. לאחר 8 דקות הכול מוכן, ונשארות 4 דקות לפתיחה.',
  hint: 'הם עובדים באותו זמן. מי מסיים אחרון?',
};
measure.guides.ruler.inquiry = {
  context: 'תחילת הסרגל נשברה. עדיין אפשר לקרוא את כל הסימונים מ־6 ס״מ עד 20 ס״מ.',
  prompt: 'איך אפשר לבדוק בעזרתו אם אורך העיפרון בדיוק 10 ס״מ?',
  choices: ['להצמיד את הקצה הראשון ל־6 ולבדוק אם השני על 10', 'להצמיד את שני הקצוות לסימון 10', 'להצמיד את הקצה הראשון ל־6 ולבדוק אם השני על 16', 'אפשר למדוד רק בסרגל שמתחיל באפס'],
  answer: 2, explanation: 'בין 6 ל־16 יש עשרה מרווחים של סנטימטר. אפשר להתחיל בכל סימון קריא כל עוד נשאר מקום לחפץ.',
  hint: 'נסי להתחיל מ־6 ולספור 10 סנטימטרים. לאן מגיעים?',
};
measure.guides.balance.inquiry = {
  context: 'לומה שקלה קערה ריקה ולחצה על כפתור האיפוס כשהקערה על המשקל. הצג הראה 0. היא הוסיפה לקערה אגוזים והצג הראה 120 גרם.',
  prompt: 'מה שוקל 120 גרם?',
  choices: ['רק הקערה', 'הקערה והאגוזים יחד', 'כל אגוז בפני עצמו', 'כל האגוזים יחד'], answer: 3,
  explanation: 'אחרי האיפוס המשקל מודד את התוספת לקערה. האגוזים הם הדבר היחיד שהתווסף מאז האיפוס.',
  hint: 'הצג הראה 0 כשהקערה כבר הייתה על המשקל. מה נוסף אחר כך?',
};
