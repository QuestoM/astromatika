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
      clock.items.push({
        id: family + '-' + level + '-' + i, scene: family + '-' + i, family, level,
        context: reading ? 'זה השעון ברגע ' + event + ' בבוקר.' :
          later ? event + ' בשעה ' + time(start) + '. הפעילות נמשכת ' + duration + ' דקות.' :
            event + ' בשעה ' + time(start) + '. סיימנו בשעה ' + time(end) + '.',
        dial: reading ? start : undefined,
        prompt: reading ? 'איזו שעה כדאי לרשום ביומן?' : later ? 'באיזו שעה נסיים?' : 'כמה דקות נמשכה הפעילות?',
        choices, answer: 0,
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
      measure.items.push({
        id: family + '-' + level + '-' + i, family, level, scene: family + '-' + i,
        context: 'בסדנה יש ' + initial + '.' + (level === 1 ? '' : level === 2 ?
          ' הצוות מביא עוד ' + modifier + '.' : ' לוקחות מתוכם ' + modifier + ' לניסוי.'),
        prompt: 'איזו כמות של ' + object + ' ' + (level === 3 ? 'נשארה' : 'יש עכשיו') + ' בסדנה?',
        choices: [total, total + factor, total + factor / 10, total - factor / 10].map(n => n + ' ' + small),
        answer: 0, hint: 'ביחידה אחת של ' + large + ' יש ' + factor + ' ' + small + '. התחילי בהמרה.',
        explanation: whole + ' ' + large + ' הם ' + whole * factor + ' ' + small + '.' +
          (level === 1 ? '' : (level === 2 ? ' מוסיפות ' : ' מחסרות ') + modifier + ' ומקבלות ' + total + ' ' + small + '.'),
      });
    }
  }
}
