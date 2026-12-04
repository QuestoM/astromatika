// A small physical experiment before the algebra. The known weights are individual
// objects: moving a weight keeps its printed number, while adding one creates a
// new object on the pan. None of the observations needs the closed box's mass.
import { balanceBridgeVoice, balanceOrientationView } from './five-balance.js';

const workshops = [
  {
    g:{mass:4,leftBoxes:2,rightBoxes:0,leftUnits:0,rightUnits:8},
    change:{rightWeights:[8,2]},
    question:'כמה שוקלת קופסת הגירים הסגורה?',
    goal:'לפנייך שתי קופסאות גירים זהות. ננסה לגלות כמה שוקלת קופסה אחת בלי לפתוח אותה. שתי הכפות באותו גובה, לכן הן נושאות אותה מסה.',
    legend:[
      ['קופסה עם ?', 'סימן השאלה על הקרטון אומר שהמסה שלה מסתתרת. כל הקופסאות מכילות בדיוק אותו דבר.'],
      ['משקולת עם 8', 'המספר על המשקולת הוא המסה שלה. משקולת אחת שכתוב עליה 8 שוקלת שמונה יחידות.'],
      ['המוט באמצע', 'כשהוא ישר, המסה הכוללת שווה בשתי הכפות. גם שני חפצים יכולים לשקול כמו חפץ אחד.'],
    ],
    tryQuestion:'נוסיף משקולת קטנה של 2 יחידות לכף הימנית בלבד. מה יקרה ברגע שנניח אותה?',
    choices:['הכף הימנית תרד','שתי הכפות יישארו באותו גובה'],
    correct:0,
    feedback:[
      'הנה המשקולת החדשה ליד ה־8. הכף הימנית ירדה כי הוספנו לה מסה. הקופסאות בשמאל נשארו כפי שהיו.',
      'עקבי אחרי הכף שמתחת לשתי המשקולות. היא נמוכה יותר עכשיו. המוט נטה ברגע שהוספנו מסה בימין.',
    ],
    tryVoice:'נוסיף משקולת של שתי יחידות לכף הימנית בלבד. לפני שמניחות, מה לדעתך יקרה? האם הכף הימנית תרד, או ששתיהן יישארו באותו גובה?',
  },
  {
    g:{mass:3,leftBoxes:3,rightBoxes:1,leftUnits:0,rightUnits:6},
    change:{lb:2,rb:0},
    question:'איך אפשר לשקול קופסה כשיש קופסאות בשני הצדדים?',
    goal:'נחפש כמה שוקלת קופסת חרוזים אחת. הקופסאות סגורות וזהות. המוט ישר, ולכן כל מה שבשמאל יחד שוקל כמו כל מה שבימין יחד.',
    legend:[
      ['קופסה עם ?', 'גם הקופסה בימין מכילה בדיוק כמו כל קופסה בשמאל. עדיין לא ידוע כמה שוקלת אחת מהן.'],
      ['משקולת עם 6', 'המשקולת היחידה בימין שוקלת שש יחידות. אפשר לקרוא את המסה על המשקולת.'],
      ['שתי כפות באותו גובה', 'המוט ישר. שלושה חפצים בשמאל מאזנים שני חפצים בימין כי המסה הכוללת שווה.'],
    ],
    tryQuestion:'ניקח קופסה אחת משמאל וקופסה אחת מימין. מה יקרה למאזניים?',
    choices:['הכף שנשארו בה יותר קופסאות תרד','שתי הכפות יישארו באותו גובה'],
    correct:1,
    feedback:[
      'הנה שתי הקופסאות מול המשקולת. המוט עדיין ישר. לקחנו מכל צד קופסה זהה, ולכן הורדנו מכל צד אותה מסה.',
      'המוט נשאר ישר! הורדנו קופסה זהה משני הצדדים. שתי הקופסאות שנשארו בשמאל מאזנות את המשקולת בימין.',
    ],
    tryVoice:'ניקח קופסה אחת מכל צד. נסי לדמיין את המוט. האם הצד שיישארו בו יותר קופסאות ירד, או ששתי הכפות יישארו באותו גובה?',
  },
  {
    g:{mass:4,leftBoxes:3,rightBoxes:1,leftUnits:2,rightUnits:10},
    change:{leftWeights:[],rightWeights:[10,2]},
    question:'איך נמצא את המסה שמסתתרת בכל קופסה?',
    goal:'על הכפות יש קופסאות ברגים סגורות ומשקולות. בכל קופסה בדיוק אותם ברגים. כדי לגלות כמה שוקלת אחת, נתחיל ממה שהמוט מספר לנו.',
    legend:[
      ['הקופסאות הסגורות', 'סימן השאלה מסמן את המסה שעוד נגלה. גם בקופסה שבימין יש בדיוק אותה מסה.'],
      ['המספרים 2 ו־10', 'אלה משקולות. הקטנה בשמאל שוקלת שתי יחידות. הגדולה בימין שוקלת עשר יחידות.'],
      ['המוט הישר', 'כל מה שבשמאל יחד שוקל כמו כל מה שבימין יחד. אם כף אחת תיעשה כבדה יותר, היא תרד.'],
    ],
    tryQuestion:'נעביר את המשקולת שכתוב עליה 2 משמאל לימין. איזו כף תהיה נמוכה יותר?',
    choices:['כף ימין, שאליה העברנו את המשקולת','כף שמאל, שיש עליה יותר קופסאות'],
    correct:0,
    feedback:[
      'המשקולת עברה לצד ימין. שמאל איבד שתי יחידות וימין קיבל שתיים. הכף הימנית כבדה יותר ולכן ירדה.',
      'בכף השמאלית עדיין יש יותר קופסאות, אבל הביטי במוט. כף ימין ירדה. היא קיבלה את המשקולת הקטנה ושמאל נעשה קל יותר.',
    ],
    tryVoice:'נעביר את המשקולת של שתי יחידות משמאל לימין. איזו כף תהיה נמוכה יותר? זו שקיבלה את המשקולת, או זו שנשארו בה יותר קופסאות?',
  },
  {
    g:{mass:3,leftBoxes:2,rightBoxes:1,leftUnits:0,rightUnits:3},
    change:{mass:4,addedDisk:true},
    question:'מה יקרה אם נוסיף לכל קופסה בדיוק אותו דבר?',
    goal:'נסי לבנות מאזניים משלך. אפשר לשנות את המסה של כל הקופסאות יחד, או להחליף רק את המשקולת בימין. קודם נכיר את המאזניים כשהם מאוזנים.',
    legend:[
      ['קופסה עם ?', 'בכל קופסה מסתתרת אותה מסה. שינוי במסה של קופסה יחול על כל הקופסאות בשתי הכפות.'],
      ['משקולת עם 3', 'זו מסה ידועה של שלוש יחידות. אפשר להחליף אותה בלי לשנות את הקופסאות.'],
      ['המוט הישר', 'שתי הקופסאות שבשמאל מאזנות כרגע את הקופסה והמשקולת שבימין.'],
    ],
    tryQuestion:'נניח על כל קופסה דיסקית אחת, ששוקלת יחידה אחת. איפה תתווסף יותר מסה?',
    choices:['בשמאל, כי יש שם יותר קופסאות','בשני הצדדים תתווסף אותה מסה'],
    correct:0,
    feedback:[
      'ראי את הדיסקיות על הקופסאות. בשמאל נוספו שתיים ובימין אחת. כף שמאל ירדה. המשקולת בימין נשארה במקומה.',
      'כל קופסה קיבלה אותה דיסקית. בשמאל יש שתי קופסאות, ולכן נוספו שם שתי יחידות. בימין נוספה רק אחת. כף שמאל ירדה.',
    ],
    tryVoice:'נניח על כל קופסה דיסקית אחת, ששוקלת יחידה אחת. באיזו כף תתווסף יותר מסה? בשמאל, שיש בה יותר קופסאות, או שבשני הצדדים תתווסף אותה מסה?',
  },
];

const parts=['box','weight','beam'];
const spokenLabels=[
  ['קופסה עם סימן שאלה','משקולת עם שמונה','המוט באמצע'],
  ['קופסה עם סימן שאלה','משקולת עם שש','שתי כפות באותו גובה'],
  ['הקופסאות הסגורות','המספרים שתיים ועשר','המוט הישר'],
  ['קופסה עם סימן שאלה','משקולת עם שלוש','המוט הישר'],
];

function voiceIds(level) {
  const prefix='five-first-balance-'+(level===3?'free':level+1)+'-';
  const objects=parts.map(mark=>prefix+'legend-'+mark);
  return {mission:prefix+'mission',legend:objects[0],objects,try:prefix+'try',feedback:[prefix+'a',prefix+'b']};
}

export const balanceFirstVoiceLines = workshops.flatMap((w,level)=>{
  const voice=voiceIds(level);
  return [
    [voice.mission,w.question+' '+w.goal], [voice.try,w.tryVoice],
    ...w.legend.map(([,meaning],i)=>[voice.objects[i],spokenLabels[level][i]+'. '+meaning.replace('עליה 8','עליה שמונה')]),
    ...voice.feedback.map((id,i)=>[id,w.feedback[i]]),
  ].map(([id,text])=>({id,character:'kepler',text}));
}).concat(balanceBridgeVoice);

export function balanceOrientation(level,variant='default') {
  const index=variant==='free'?3:level;
  const w=workshops[index];
  if(!w)throw new RangeError('Unknown balance orientation level');
  const problem={id:'balance',level,g:w.g};
  const voice=voiceIds(index);
  return {
    question:w.question,goal:w.goal,
    legend:w.legend.map(([name,meaning],i)=>{
      const mark=parts[i];
      return {name,meaning,mark,voiceId:voice.objects[i],view:balanceOrientationView(w.g,'before',{highlight:mark})};
    }),
    tryQuestion:w.tryQuestion,choices:w.choices,correct:w.correct,feedback:w.feedback,
    problem,before:balanceOrientationView(w.g,'before'),after:balanceOrientationView(w.g,'after',w.change),
    voice,
  };
}
