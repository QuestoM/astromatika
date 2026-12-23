import { numbers } from './practice-numbers.js';
import { algebra } from './practice-algebra.js';
import { space } from './practice-space.js';
import { data } from './practice-data.js';
import { readEquation } from './math-speech.js';

export const tracks = [
  {name:'מספרים', full:'שברים, יחסים ואחוזים', art:'scale-courtyard', skills:numbers},
  {name:'אלגברה', full:'מדפוסים למשוואות', art:'linear-race', skills:algebra},
  {name:'גאומטריה', full:'צורות ומידות', art:'growth-mosaic', skills:space},
  {name:'נתונים', full:'בלשיות הנתונים', art:'graph-beacons', skills:data}
];
export const skills = tracks.flatMap(t => t.skills);
export const ids = skills.map(s => s.id);
export const byId = Object.fromEntries(skills.map(s => [s.id, s]));

export function spokenMath(value) {
  return readEquation(value.replace(/סמ[״"]ק אחד/g,'סנטימטר מעוקב אחד')
    .replace(/ומ?סמ[״"]ק הם/g,'וסנטימטר מעוקב הם')
    .replace(/\[(\d+)\]/g,' $1 ').replace(/(\d),(?=\d)/g,'$1, ')
    .replace(/סמ[״"]ק/g,'סנטימטרים מעוקבים').replace(/(\d+):(\d+)/g,'$1 ל־$2').replace(/[\u2066-\u2069]/g,'')
    .replace(/ס[״"]מ/g,'סנטימטרים').replace(/סמ[״"]ר/g,'סנטימטרים רבועים')
    .replace(/מ[״"]ר/g,'מטרים רבועים').replace(/מ[״"]ל/g,'מיליליטר')
    .replace(/קמ[״"]ש/g,'קילומטרים בשעה').replace(/ק[״"]ג/g,'קילוגרם')
    .replace(/מס׳/g,'מספר').replace(/מ׳/g,'מטרים').replace(/שנ׳/g,'שניות')
    .replace(/%/g,' אחוזים').replace(/°/g,' מעלות').replace(/≈/g,' שווה בערך ')
    .replace(/π/g,' פאי ').replace(/³/g,' בשלישית ').replace(/([0-9])\.(\d+)/g, (_,a,b) => a+' נקודה '+[...b].join(' ')));
}
export const instructions = {
  'small-open':'נסתכל על דוגמה קטנה עם מספרים אחרים. מה אפשר לגלות בציור?',
  'small-move':'שימי לב מה השתנה בציור. כבר יש לך רעיון?',
  'small-finish':'עכשיו אפשר לחזור לחידה. הדוגמה תחכה לך כאן.',
  'lab-a-meet':'עכשיו את שולטת בזמן. הזיזי את הסמן עד ששני הפסים מגיעים לאותו מקום. מה יקרה אם תתקדמי עוד צעד?',
  'lab-s-rectangle':'יש לך חוט סגור. שחקי באורך וברוחב של המלבן בלי להוסיף חוט. באיזו צורה תצליחי להקיף הכי הרבה משבצות שלמות?',
  'lab-n-part':'שני את מספר הקבוצות הצבועות. האם תצליחי לשחזר את השבר מהחידה? שימי לב מה קורה לכמות שנשארת בחוץ.',
  'lab-d-mean':'הזיזי את הקו עד שהחלקים שמעליו יוכלו למלא בדיוק את מה שחסר מתחתיו. איפה עובר הקו הזה?',
  'even-a-meet':'בול! שני הצדדים שווים עכשיו. מצאת את הערך של איקס שפותר את המשוואה.',
  'even-s-rectangle':'זה השטח הגדול ביותר שאפשר לקבל כאן. הצלעות שוות, או שההבדל ביניהן רק סנטימטר אחד. ההיקף נשאר קבוע.',
  'even-s-rectangle-m':'זה השטח הגדול ביותר שאפשר לקבל כאן. הצלעות שוות, או שההבדל ביניהן רק מטר אחד. ההיקף נשאר קבוע.',
  'even-n-part':'הצלחת לשחזר את השבר. הכמות הצבועה ומה שנשאר בחוץ משלימים יחד את השלם.',
  'even-d-mean':'בדיוק! אפשר להעביר את מה שבולט מעל הקו ולמלא את כל המקומות החסרים. גובה הקו הוא הממוצע.',
  'earned':'פתרת לבד בשלושה סיפורים שונים, וחזרת לנושא ביום אחר. שני כוכבים חדשים נוספו ליומן שלך!',
  'later':'יש לך כבר שני סיפורים שפתרת לבד. ביום אחר ננסה שוב, עם סיפור חדש.',

  map:'במגרש האימונים שלי יש ארבעה מסלולים. בחרי מספר במפה לאימון בנושא אחד, או נסי אימון מעורב שיחזיר לך גם חידות מפעמים קודמות.',
  guided:'הפעם פותרות יחד. היעזרי בציור וברמז, והקלידי את המספר שמצאת.',
  solo:'עכשיו תורך. הקלידי מספר. לסיום, בחרי בבדיקה.',
  clue:'בואי נסתכל שוב על הציור. אחרי הרמז תוכלי לנסות את הדרך הזאת בעצמך בחידה אחרת.',
  correct:'בדיוק! בואי נראה איך אפשר להגיע לתוצאה הזאת.',
  helped:'מצאת את התשובה עם עזרה! בפעם הבאה ננסה את הרעיון הזה גם בלי רמז.',
  missed:'עוד לא הגענו לתוצאה. בואי נגלה איזה צעד כדאי לנסות בפעם הבאה.',
  summary:'הגענו לסוף האימון. כל עיגול מספר איך פתרת חידה אחת. אפשר להתאמן שוב, או לחזור ביום אחר כדי לבדוק מה נשאר בזיכרון.',
  levels:'באימון הראשון רואים דוגמה, מנסות יחד, ואז פותרות לבד. כדי להרוויח שני כוכבים בנושא, פתרי לבד בשלושה סיפורים שונים, בשני ימים לפחות.',
  replace:'יש לך אימון פתוח. אפשר להמשיך אותו או להתחיל מחדש. מה שכבר פתרת נשמר בחשבון.',
};
export function practiceCues() {
  const line = (id, text) => ({id:'practice-'+id,speaker:'kepler',text});
  return [...Object.entries(instructions).map(([k,v])=>line(k,v)),
    ...skills.flatMap(s=>{
      const demo=s.make(0,0);
      return [
        line(s.id,s.intro),
        line(s.id+'-demo', 'נראה דוגמה. '+spokenMath(demo.question)+' לחצי כדי לראות איך פותרים.'),
        line(s.id+'-solve', spokenMath(demo.work)+' '+spokenMath(demo.equation)+'.')
      ];
    })];
}
