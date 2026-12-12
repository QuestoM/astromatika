import { voyagePrompts } from './science-voyage-prompts.js';

// Chapter order matches the six physics unlock levels and the three sky itineraries.
// Each story points to observations children can actually make in its instruments.
export const scienceVoyages = {
  physics: [
    {
      firstStation: 'inertia',
      name: 'רציף השיגור',
      story: 'עקבי אחרי הנקודות שמשאירה המעבורת וגלי מה קורה לתנועה שלה ברגע שהמנוע כבה.',
    },
    {
      firstStation: 'free-fall',
      name: 'מגדל המדידות',
      story: 'תפסי רגע שקשה לתפוס בעין, מרגע הנחיתה של דף מקומט ועד לרגע שבו אות קול מגיע למקלט.',
    },
    {
      firstStation: 'force-mass',
      name: 'סדנת הכפולות',
      story: 'הכפילי את הדחיפה של גלשן או את מספר השיניים בגלגל, וגלי מתי דווקא הגלגל הגדול מסתובב לאט יותר.',
    },
    {
      firstStation: 'ramp-energy',
      name: 'צומת המסלולים',
      story: 'נסי לנבא איפה תיעצר מזחלת ולאן תפנה מחט מצפן ליד חוט עם זרם, ובדקי במכשירים.',
    },
    {
      firstStation: 'pendulum-clock',
      name: 'מאחורי הקלעים',
      story: 'איך מרימים תפאורה בפחות כוח, ואיפה מעמידים מסך כדי שהחץ המוקרן עליו ייראה חד?',
    },
    {
      firstStation: 'collision',
      name: 'חדר הבלשיות',
      story: 'פענחי מה קרה לפי עקבות קטנים, מחץ שמופיע ליד מטען חשמלי ועד חלקיק שמשתחרר מלוח מתכת.',
    },
  ],
  astronomy: [
    {
      firstStation: 'lunar-phases',
      name: 'שמיים מהחלון',
      story: 'הציצי בשמיים של תחנת התצפית וגלי מתי נראה ירח מלא ומתי השמש עולה מעל האופק.',
    },
    {
      firstStation: 'solar-atlas',
      name: 'מסלולי השכנים',
      story: 'מדדי את רוחב צדק בכדורי ארץ, ואת הזמן שלוקח לכוכב לכת רחוק להקיף את השמש בשנות ארץ.',
    },
    {
      firstStation: 'light-travel',
      name: 'גלויות מכוכבים',
      story: 'עקבי אחרי הבזק שמגיע מרחוק וחפשי באור של כוכב רמז לכוכב לכת שעובר לפניו.',
    },
  ],
};

export const scienceVoyageVoiceLines = [
  ...Object.entries(scienceVoyages).flatMap(([area, chapters]) =>
    chapters.map(({name, firstStation}, index) => ({
      id: 'voyage-' + area + '-' + (index + 1),
      speaker: area === 'physics' ? 'nitza' : 'lyra',
      text: name + '. ' + voyagePrompts[firstStation],
    }))
  ),
  {
    id: 'voyage-physics-topics', speaker: 'nitza',
    text: 'מה מסקרן אותך, תנועה וכוחות? אולי גלים ואור? בחרי נושא ותראי אילו ניסויים מחכים בו.',
  },
  {
    id: 'voyage-astronomy-topics', speaker: 'lyra',
    text: 'מה תרצי לחקור בשמיים? בחרי נושא כדי לגלות אילו תצפיות תוכלי לערוך בו.',
  },
  {
    id: 'voyage-physics-stations', speaker: 'nitza',
    text: 'לכל ניסוי כאן יש שאלה משלו. בחרי תחנה פתוחה שהשאלה שלה מסקרנת אותך, וניגש יחד למכשיר.',
  },
  {
    id: 'voyage-astronomy-stations', speaker: 'lyra',
    text: 'הנה התחנות שלנו. בחרי שאלה שמסקרנת אותך ולחצי על התחנה שלה כדי להתחיל בתצפית.',
  },
];
