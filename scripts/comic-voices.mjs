// Text-only production manifest. Directions are kept out of captions and the
// playback registry. Never generate from profile fields or personal lists.
import { stories } from '../comic-shelf.js';
import { spokenChoices } from '../spoken-choices.js';
import { recordingPlan } from './voice-profiles.mjs';
import { pathToFileURL } from 'node:url';

const labLines = {
  nitza: [
    'סובבי את הגלגל הזהוב עד שהכוכב יגיע לסימן המשולש. שימי לב לאיזה כיוון נע הגלגל הכחול.',
    'הכוכב בדיוק במקום! כשגלגל אחד מסתובב ימינה, הגלגל שלידו מסתובב שמאלה.',
  ],
  lyra: [
    'הזיזי את הירח סביב הארץ עד שתראי את הצורה שבדוגמה. חפשי באיזה צד נמצא החלק המואר.',
    'שתי התמונות זהות! כשהירח מקיף את הארץ, אנחנו רואות בכל פעם חלק אחר מהצד המואר שלו.',
  ],
  pip: [
    'המטוס מוכן להמראה. קראי את הוראת הטיסה באנגלית ובחרי את החץ שמראה לאן לטוס. כשתגיעי, תקבלי הוראה חדשה.',
    'נחתנו! עכשיו נסי לתת לי את הוראת הטיסה האחרונה באנגלית, בלי להציץ.',
  ],
  luma: [
    'התזמורת כבר מכוונת את הכלים. כווני את השעון לתחילת הקונצרט. אפשר להתקדם בחמש או בחמש עשרה דקות, ואפשר גם לחזור חמש דקות אחורה.',
    'בדיוק בזמן לקונצרט! כמה קפיצות של חמש דקות היו מחליפות קפיצה אחת של חמש עשרה דקות?',
  ],
  kepler: [
    'עקבי אחרי המספרים שעל הכוכבים. בכל צעד חוזרים על אותה פעולה. בחרי את המספר הבא כדי להאיר את המשך השביל.',
    'כל הכוכבים נדלקו! אילו היה כאן עוד כוכב, איזה מספר היה מופיע עליו?',
  ],
  roni: [
    'במורס משדרים בעזרת נקודות וקווים. התחילי בסימן הצהוב והמשיכי משמאל לימין. לכל סימן יש כפתור משלו.',
    'השידור נקלט! מעניין אם תוכלי לזהות את האות הראשונה גם בפעם הבאה שתפגשי אותה.',
  ],
};

export function comicLines() {
  const lines=[];
  for (const [speaker,{book,echo}] of Object.entries(stories)) {
    const add=(key,text)=>lines.push({speaker,id:'comic-'+key,text});
    if (speaker==='kepler') {
      add('library','ברוכה הבאה לספריית הקומיקס! בחרי ספר. בכל יום שתיכנסי ייפתח עמוד נוסף בכל סיפור.');
      add('index','בחרי פרק ואז עמוד. סימן וי מסמן עמוד שכבר בחרת בו.');
      add('wait','בכל יום שבו תיכנסי ייפתח עוד עמוד בכל ספר. כל מה שכבר פתחת יישמר.');
    }
    add(speaker+'-lab',labLines[speaker][0]);
    add(speaker+'-found',labLines[speaker][1]);
    book.pages.forEach(([,caption,line,a,left,b,right],i)=>{
      const key=speaker+'-'+(i+1);
      add(key,caption+(/[.!?…״]$/.test(caption)?' ':'. ')+line);
      add(key+'-pick',spokenChoices([a,b], 'בחרי איך להמשיך את הסיפור.'));
      add(key+'-a',left);
      add(key+'-b',right);
    });
    echo.forEach((pair,chapter)=>pair.forEach((text,i)=>add(speaker+'-echo-'+(chapter+1)+'-'+i,text)));
  }
  return lines;
}

export function comicPlan(row) {
  const plan=recordingPlan(row);
  plan.synthesis.prompt=plan.synthesis.prompt.replace(/(\d*)x\b/g,'$1 איקס')
    .replace(/\+/g,' ועוד ').replace(/=/g,' שווה ').replace(/−/g,' פחות ').replace(/\s+/g,' ');
  return {...row,...plan};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const speaker=process.argv[2];
  console.log(JSON.stringify(comicLines().filter(line=>!speaker || speaker===line.speaker).map(comicPlan),null,2));
}
