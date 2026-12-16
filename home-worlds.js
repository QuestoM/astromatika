// Each featured scene opens the same playable route described on the home map.
export const homeWorlds = {
  thinking: {
    title: 'כוכב הסדרות', question: 'מספר נעלם משורת הכוכבים. איזה חוק מחבר בין המספרים שנשארו?',
    action: 'לפתור את החידה', speech: 'נעלם לי מספר! בואי לכוכב הסדרות. נגלה אילו מספרים מסתתרים בין הכוכבים.',
    speaker: 'kepler',
  },
  skills: {
    title: 'תחנת הקשר', question: 'התחנה קולטת צליל קצר וצליל ארוך. איזו אות רוני מנסה לשדר?',
    action: 'לפענח שידור', speech: 'כאן רוני מתחנת הקשר. נקודה וקו יכולים להפוך לאות. בואי נשדר ונקשיב יחד.',
    speaker: 'roni',
  },
  physics: {
    title: 'דחיפה אחת בחלל', question: 'המנוע של המעבורת כבה. מה יקרה לה עכשיו?',
    href: '#physics/inertia', action: 'להפעיל את הניסוי',
    speech: 'כאן ניצה, והמעבורת מוכנה. ניתן לה דחיפה אחת ונעקוב אחריה גם אחרי שהמנוע יכבה.',
    speaker: 'nitza',
  },
  astronomy: {
    title: 'שני מבטים על הירח', question: 'מלמעלה רואים כדור. מה יראו דרך הטלסקופ שעל כדור הארץ?',
    href: '#astronomy/lunar-phases', action: 'להציץ בטלסקופ',
    speech: 'כאן לירה במצפה. בואי נעקוב אחרי הירח מלמעלה ונציץ בטלסקופ. מעניין מה נראה מכל כיוון.',
    speaker: 'lyra',
  },
  classroom: {
    title: 'שעון השיגור', question: 'המחוג הקטן כבר עבר את השעה. איפה צריך לעמוד המחוג הגדול?',
    action: 'לכוון את השעון', speech: 'כאן לומה. לשעון השיגור יש שני מחוגים, וכל אחד מספר משהו אחר על הזמן. בואי נכוון אותו.',
    speaker: 'luma',
  },
  english: {
    title: 'קומיקס מדבר', question: 'איך נשמעת אותה שיחה באנגלית ובאיטלקית? הקשיבי לדמויות ונסי לדבר איתן.',
    href: '#dialogue', action: 'לבחור קומיקס',
    speech: 'כאן פיפ. איך נשמעת אותה שיחה באנגלית ובאיטלקית? בחרי קומיקס, הקשיבי לדמויות ונסי לדבר איתן.',
    speaker: 'pip',
  },
};

export const homeFeatureVoiceLines = [
  { id:'home', speaker:'kepler', text:'ברוכה הבאה למשחוק! אני פרופסור קפלר. לאן נצא היום? החצים מחליפים מסע, הכפתור הצהוב מתחיל לשחק, ולחיצה על תמונה פותחת את העולם של אותה דמות.' },
  { id:'workbench-home', speaker:'kepler', text:'ברוכה הבאה למשחוק! על שולחן המשחק מחכים לך אימון שליפה בלוח הכפל, קורה שצריך לאזן, וחידה בדרך לחמש יחידות. אפשר גם לבחור דמות ולצאת איתה לעולם שלה.' },
  { id:'workbench-games', speaker:'kepler', text:'מה מתחשק לך לעשות? לפצח חידה, לחקור בניסוי, או להתאמן על משהו שתרצי לזכור. בחרי דרך משחק. אפשר גם לבחור מקצוע ולראות מה מחכה בו.' },
  ...Object.entries(homeWorlds).map(([world, scene]) => ({
    id:'home-feature-' + world, speaker:scene.speaker, text:scene.speech,
  })),
];
