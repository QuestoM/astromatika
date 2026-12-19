// The recorded cues describe the action. The changing numbers and units
// remain available in the exercise and through the optional device reader.
const generic = {
  start: 'ננסה לקלוע למטרה? הזיזי את המחוון עד שהסמן יגיע לדגל. אז לחצי על כפתור ההפעלה.',
  again: 'הדגל זז! כווני שוב ובדקי אם הסמן מגיע אליו.',
  hidden: 'עכשיו הסמן מתחבא. כווני את המכשיר וגלי איפה הוא יעצור.',
  twin: 'הפעם יש שני מחוונים. מה יקרה אם תשני רק אחד מהם?',
  low: 'התוצאה נמוכה מהמטרה. הזיזי קצת את המחוון ובדקי אם התקרבת.',
  high: 'התוצאה גבוהה מהמטרה. נסי לשנות את הכיוון ובדקי מה קורה.',
  hit: 'בול! אור אחד נדלק. יש לך מטרה חדשה.',
  practice: 'בול! פגעת במטרה. רוצה לנסות עוד אחת?',
  finish: 'כל האורות דולקים! את יכולה לצאת לאתגר נוסף או לחזור לניסוי.',
  help: 'הנה דרך אחת להגיע לדגל. עקבי אחרי הסמן, ואז נסי בעצמך במטרה חדשה.',
};
const openings = {
  physics: {
    inertia:'המעבורת צריכה לעבור ליד הדגל בדיוק אחרי חמש שניות. כווני את משך הדחיפה ושגרי אותה.',
    'lever-balance':'מי תצליח לאזן את הנדנדה? הזיזי את המשקולת ימינה או שמאלה עד ששני הצדדים יתאזנו.',
    'wave-rope':'מוכנה לרקוד עם החבל? הזיזי את מחוון הקצב עד שהרווח בין שתי פסגות יתאים למטרה.',
    'thermal-particles':'עקבי אחרי האטום הכתום. כווני את הטמפרטורה ונסי להגיע למהירות שכתובה על הדגל.',
    'electric-loop':'המעגל מחכה לזרם הנכון. הזיזי את מחוון ההתנגדות עד שהסמן יגיע לדגל.',
  },
  astronomy: {
    'lunar-phases':'רוצות לצלם את הירח! הזיזי את המחוון עד שהחלק המואר יגיע לגודל המבוקש.',
    rotation:'הצלמת מוכנה. בחרי שעה שבה השמש בגובה המתאים לצילום.',
  },
};
export const targetVoices = Object.fromEntries(Object.entries(openings).flatMap(([area, special])=>
  Object.entries({...generic, ...special}).map(([name, text])=>['target-'+area+'-'+name, {
    speaker: area==='physics' ? 'nitza' : 'lyra', text,
  }])
));
