import { balanceFirstVoiceLines, balanceOrientation } from './five-balance-orientation.js';
import { makeFiveProblem, readFive } from './five-model.js';
import { orientationContent, orientationVoiceLines as otherVoiceLines } from './five-orientation-content.js';

export const orientationVoiceLines = [...balanceFirstVoiceLines, ...otherVoiceLines];

// Fixed first experiments keep the visible prediction, spoken numbers, and
// resulting picture in agreement. The later practice uses independent seeds.
const exhibits = {
  'linear-1': {
    seed:581, before:{dist:0}, after:{dist:1}, marks:['route','dot','slider'],
    captions:['עוד לא רכבנו. החשבון מראה ארבעה שקלים.','רכבנו קילומטר אחד. החשבון מראה שישה שקלים.'],
  },
  'linear-2': {
    seed:13, before:{dist:0}, after:{dist:1}, marks:['runner','line','slider'],
    captions:['הכתומה בזינוק. הסגולה מחכה שישה מטרים לפניה.','הכתומה במטר הרביעי והסגולה בשמיני. נשאר ביניהן רווח של ארבעה מטרים.'],
  },
  'linear-3': {
    seed:842, before:{base:0,rate:2}, after:{base:3,rate:2}, marks:['ticket','line','slider'],
    captions:['הקו הכתום מציע ארבעה ועשרה שקלים. שתי הקבלות גבוהות יותר.','החשבון הקצר עלה לשבעה שקלים והארוך לשלושה עשר. הקו עובר בשתי הקבלות.'],
  },
  'linear-free': {
    seed:581, before:{base:4,rate:2}, after:{base:7,rate:2}, marks:['line','origin','slider'],
    captions:['מחיר הפתיחה בכתומה הוא ארבעה שקלים.','מחיר הפתיחה בכתומה עלה לשבעה שקלים. הקו הסגול לא זז.'],
  },
  'linear-race': {
    seed:13, before:{dist:0,lead:2}, after:{dist:0,lead:6}, marks:['runner','route','slider'],
    captions:['לפני הזינוק הסגולה עומדת שני מטרים לפני הכתומה.','הסגולה עומדת כעת שישה מטרים לפני הכתומה. השעון עוד לא התחיל.'],
  },
  'graph-1': {
    seed:245, before:{x:0,y:0}, after:{x:1,y:0}, marks:['dot','width','height'],
    captions:['החבילה במרכז המפה. הכתובת מתחילה באפס ומסתיימת באפס.','החבילה משבצת אחת ימינה מהמרכז. המספר הראשון אחד, והשני עדיין אפס.'],
  },
  'graph-2': {
    seed:26289, before:{x:-2,y:0}, after:{x:0,y:0}, marks:['origin','dot','slider'],
    captions:['העיגול מונח על תחנה א׳, שתי משבצות משמאל למרכז.','העיגול הגיע למרכז. תחנה א׳ נשארה שתי משבצות משמאלו.'],
  },
  'graph-3': {
    seed:693, before:{x:-2,y:-2}, after:{x:0,y:0}, marks:['route','dot','slider'],
    captions:['העיגול נמצא בקצה הדרך, אצל חברה א׳.','העיגול באמצע הקו המקווקו. הדרך ממנו לא׳ שווה לדרך ממנו לב׳.'],
  },
  'scale-1': {
    seed:35, before:{width:2,height:3}, after:{width:4,height:3}, marks:['grid','area','slider'],
    captions:['לשני השלטים אותו גודל. בכל אחד שלוש שורות של שתי משבצות.','רק השלט מימין התרחב. יש בו ארבע משבצות בכל אחת משלוש השורות.'],
  },
  'scale-2': {
    seed:9, before:{width:3,height:2}, after:{width:4,height:2}, marks:['route','readout','slider'],
    captions:['כדי להקיף את השלט מימין דרוש סרט באורך עשר יחידות.','כעת דרוש סרט באורך שתים עשרה יחידות להקפת כל ארבע הצלעות.'],
  },
  'scale-3': {
    seed:6, before:{width:2,height:2}, after:{width:2,height:3}, marks:['tile','area','slider'],
    captions:['בדגם ארבע משבצות. הן מסודרות בשתי שורות.','בדגם שלוש שורות. בשורה החדשה נוספו שתי משבצות.'],
  },
  'scale-free': {
    seed:6, before:{width:2,height:2}, after:{width:3,height:2}, marks:['area','route','slider'],
    captions:['לרצפה ארבע משבצות. מסביב לה עוברים שמונה קטעים באורך משבצת.','לרצפה שש משבצות. מסביב לה עוברים כעת עשרה קטעים כאלה.'],
  },
  'chance-1': {
    seed:30, before:{star:1}, after:{star:2}, marks:['token','slider','readout'],
    captions:['בשק כוכב אחד ושלושה עיגולים.','עכשיו יש שני כוכבים ושני עיגולים. יש להם אותו סיכוי לצאת.'],
  },
  'chance-2': {
    seed:6, before:{star:1,dot:2}, after:{star:2,dot:2}, marks:['bag','bag','readout'],
    captions:['השקים זהים. בכל אחד כוכב אחד ושני עיגולים.','בשק שלך שני כוכבים ושני עיגולים. בשק לדוגמה נשאר כוכב אחד.'],
  },
  'chance-3': {
    seed:62, before:{star:0}, after:{star:1}, marks:['bag','bag','readout'],
    captions:['בשק א׳ כוכב אחד ושני עיגולים. בשק ב׳ שלושה עיגולים.','בשני השקים יש עכשיו כוכב אחד ושני עיגולים. זוג כוכבים אפשרי.'],
  },
  'chance-free': {
    seed:30, before:{star:1}, after:{star:3}, marks:['bag','slider','star'],
    captions:['בשק ארבעה אסימונים. אחד מהם כוכב.','בשק שלושה כוכבים ועיגול אחד. גם העיגול יכול לעלות בהגרלה.'],
  },
  'growth-1': {
    seed:43, before:{n:1}, after:{n:2}, marks:['grid','tile','slider'],
    captions:['זאת התמונה הראשונה של הרצפה. יש בה שלושה אריחים.','התמונה הבאה מציגה את שלושת האריחים הישנים וגם את שני החדשים.'],
  },
  'growth-2': {
    seed:28, before:{n:1}, after:{n:2}, marks:['grid','tile','slider'],
    captions:['בתחילת הניסוי ריבוע של שתי שורות ובכל אחת שני אריחים.','לריבוע נוספו חמישה אריחים. השורה והטור החדשים חולקים אריח בפינה.'],
  },
  'growth-3': {
    seed:52, before:{n:1}, after:{n:2}, marks:['height','width','slider'],
    captions:['החצר מתחילה בשורה אחת של שני אריחים.','בחצר שתי שורות של שלושה אריחים. גם הגובה וגם הרוחב גדלו.'],
  },
  'growth-free': {
    seed:52, before:{n:2,extra:1}, after:{n:2,extra:2}, marks:['tile','slider','width'],
    captions:['בחצר שתי שורות של שלושה אריחים.','שתי השורות התארכו. עכשיו בכל שורה ארבעה אריחים.'],
  },
};

// Entries are actual drawn geometry. Controls that will first appear in the
// learner's own task intentionally have no canvas highlight.
const pictured = {
  'linear-1':['bottom-axis','price-dot'],
  'linear-2':['runners','both-lines'],
  'linear-3':['receipts','price-line'],
  'linear-free':['both-lines','opening','rate'],
  'linear-race':['runners','lead'],
  'graph-1':['marker','x-axis','y-axis'],
  'graph-2':['station','marker'],
  'graph-3':['segment','marker'],
  'scale-1':['plan','model'],
  'scale-2':['perimeter'],
  'scale-3':['tile','model'],
  'scale-free':['model','perimeter'],
  'chance-1':['tokens',null,'stars'],
  'chance-2':['left-bag','right-bag','stars'],
  'chance-3':['left-bag','right-bag'],
  'chance-free':['bag'],
  'growth-1':['tile','last-row'],
  'growth-2':['floor','new-edge'],
  'growth-3':['height','width'],
  'growth-free':['last-row'],
};

function plainView(problem, settings, caption) {
  const physical = readFive(problem, settings);
  return {...physical, reading:caption, description:caption};
}

export function fiveOrientation(gameId, level, variant='default') {
  if (gameId === 'balance') return balanceOrientation(level, variant);
  const free = variant === 'free' || variant === 'race';
  const room = free ? (gameId === 'graph' ? '1' : variant) : String(level + 1);
  const key = gameId + '-' + room;
  const text = orientationContent[key], experiment = exhibits[key];
  if (!experiment) throw new RangeError('Unknown first experiment: ' + key);
  const problem = makeFiveProblem(gameId, free ? 0 : level, experiment.seed, free, variant === 'race' ? 'race' : 'default');
  const before = plainView(problem, experiment.before, experiment.captions[0]);
  return {
    ...text, problem,
    legend:text.legend.map((item, i) => {
      const mark = experiment.marks[i];
      const future = mark === 'slider' || (key === 'chance-free' && i === 2) ||
        (key === 'growth-free' && i === 2);
      const highlight = pictured[key]?.[i];
      const view = highlight ? {...before, result:{...before.result, highlight},
        description:item.name + '. ' + item.meaning + ' ' + before.description} : undefined;
      return {...item, mark, future, view};
    }),
    before,
    after:plainView(problem, experiment.after, experiment.captions[1]),
  };
}
