import { spokenChoices } from './spoken-choices.js';

// Partners share this screen. The two map pins, stamps and lines of a fictional
// broadcast only exist for the current game.
export const duoActivities = [
  {id:'map', title:'מפה במילים', hint:'מפה אחת מציצה לרגע. השנייה נוצרת מתיאור.', voice:'roni'},
  {id:'odd', title:'מי יוצאת דופן?', hint:'ארבע חותמות במגירה של בית הדפוס.', voice:'kepler'},
  {id:'radio', title:'מבזק מהחצר', hint:'עורכת אחת פותחת סיפור. השנייה בוחרת מה יקרה.', voice:'pip'}
];

export const duoSpeech = {
  hall:['roni','יש לידך עוד מישהי או מישהו שמתחשק להם לשחק? שלושה משחקים מחכים לשני אנשים ולמסך אחד.'],
  'map-show':['roni','במפת הפיקניק עיגול מסמן שמיכה ומשולש מסמן אוהל. אחת מציצה במפה. כשהיא מוכנה, לחיצה מסתירה אותה ומעבירה את התור.'],
  'map-place':['roni','המפה עכשיו ריקה. איפה היתה השמיכה? ואיפה האוהל? לפי התיאור של השותפה, געי קודם בתא לעיגול ואז בתא למשולש.'],
  'map-look':['roni','הנה שתי המפות. השמיכה באותה פינה בשתיהן, וגם האוהל. במפה אחת הצצתן, והשנייה נולדה ממילים.'],
  'map-look-circle':['roni','השמיכה פרושה באותה פינה בשתי המפות. האוהל פנה לפינה אחרת במפה שנולדה מהמילים.'],
  'map-look-triangle':['roni','שני האוהלים עומדים באותה פינה. השמיכה מצאה לה מקום אחר במפה שנולדה מהמילים.'],
  'map-look-swap':['roni','שתי המפות מסמנות את אותן פינות. איפה שבאחת עומד אוהל, בשנייה פרושה שמיכה.'],
  'map-look-apart':['roni','הפיקניק עבר מקום. במפה שנולדה מהמילים גם השמיכה וגם האוהל נמצאים בפינות אחרות.'],
  'odd-first':['kepler','במגירה של בית הדפוס מונחות ארבע חותמות. איזו מהן נראית לך כאילו הגיעה ממגירה אחרת? געי בה.'],
  'odd-second':['kepler','המגירה שוב פתוחה. עכשיו השותפה בוחרת חותמת שבלטה לה לעין. הבחירה הראשונה עדיין מכוסה.'],
  'odd-look':['kepler','שתי חותמות שונות יצאו מאותה מגירה. הנה שתיהן, כמו שבחרתן אותן.'],
  'odd-look-same':['kepler','פתחנו את שתי המעטפות ובשתיהן אותה חותמת. מה תפס לכן את העין?'],
  'odd-inspect':['kepler','החותמות עכשיו מקרוב. אפשר לגעת בחותמת כדי לשמוע מה רואים בה.'],
  'radio-first':['pip','רדיו החצר עולה לשידור. העורכת הראשונה בוחרת איזה רגע מהחצר יפתח את המבזק.'],
  'radio-second':['pip','איזה פרט תוסיף העורכת השנייה?'],
  'radio-look':['pip','המבזק שלכן מוכן. ליד כל שורה יש כפתור האזנה. אפשר גם לקריין אותו בעצמכן, כאן בחדר.']
};

export const openings = [
  'נעמה קשרה סרט צהוב לספסל. ״הרכבת יוצאת!״',
  'על המדרכה חיכה עיגול מגיר. גפן כרעה לידו.',
  'רומי התיישבה מול המיקרופון של רדיו החצר ושתקה.'
];

// Each editor gets three continuations of the particular opening. The first
// edition retains the original three twist IDs.
export const twists = [
  ['רז הפכה את הכובע. ״כרטיסים, בבקשה!״',
   'יולי ציירה עוד תחנה בגיר. נעמה עצרה את הרכבת לידה.',
   'יעל התיישבה ליד המסילה. ״אני מחכה לרכבת הבאה.״'],
  ['גפן הוסיפה שפם. פתאום הציץ מהמדרכה חתול עגול.',
   'ליד העיגול נחת עלה. גפן סובבה אותו עד שנהיה סנפיר.',
   'דור חזר עם אבן קטנה. ״זה הירח של החללית שלי.״'],
  ['רומי נקשה שלוש פעמים. מהספסל ענו לה שלוש נקישות.',
   'רומי פתחה פתק. ״אני מקריינת רק את מזג האוויר.״',
   'בזמן שהמיקרופון חיכה, נכנס לשידור ציוץ של דרור.']
];

export const oddShapes = [
  {name:'משולש', label:'משולש אדום קטן מלא', css:'triangle', why:'לחותמת הזאת יש שלוש פינות. לקווים של האחרות אין פינות בכלל.'},
  {name:'עיגול כחול', label:'עיגול כחול קטן מלא', css:'blue', why:'קווי המתאר דומים לאלה של עוד עיגולים במגירה. רק הדיו כאן כחול.'},
  {name:'עיגול חלול', label:'עיגול אדום קטן חלול', css:'ring', why:'באמצע הטבעת מציץ צבע הנייר. שאר החותמות ממלאות גם את האמצע.'},
  {name:'עיגול גדול', label:'עיגול אדום גדול מלא', css:'large', why:'העיגול הזה תופס יותר מקום. גם מרחוק הוא בולט בין שלוש החותמות הקטנות.'}
];

export function radioLine(opening, twist) {
  if (twist === undefined) return {id:'middot-duo-radio-opening-'+(opening+1),voice:'pip',text:openings[opening]};
  return {id:'middot-duo-radio-twist-'+(opening*3+twist+1),voice:'pip',text:twists[opening][twist]};
}

export function duoResultCue(kind, original, picks) {
  if (kind === 'odd') return picks[0] === picks[1] ? 'odd-look-same' : 'odd-look';
  if (kind !== 'map') return 'radio-look';
  const [circle,triangle] = original;
  if (circle === picks[0]) return triangle === picks[1] ? 'map-look' : 'map-look-circle';
  if (triangle === picks[1]) return 'map-look-triangle';
  if (circle === picks[1] && triangle === picks[0]) return 'map-look-swap';
  return 'map-look-apart';
}

export function duoPrompt(scene, opening = 0) {
  const prompt = duoSpeech[scene][1];
  return scene === 'radio-second' ? openings[opening] + ' ' + prompt : prompt;
}

// In the second turn only offer continuations for the opening just chosen.
// Keep the short on-screen prompts separate from the complete spoken menu.
export function duoNarration(scene, opening = 0) {
  const [voice] = duoSpeech[scene];
  const prompt = duoPrompt(scene, opening);
  const id = 'middot-duo-' + scene;
  if (scene === 'radio-second') {
    return {
      id: opening === 0 ? id : id + '-' + (opening + 1),
      voice,
      text: spokenChoices(twists[opening], prompt),
    };
  }
  if (scene === 'radio-first') return {id, voice, text:spokenChoices(openings, prompt)};
  if (scene === 'odd-first' || scene === 'odd-second') {
    return {id, voice, text:spokenChoices(oddShapes.map(s => s.label), prompt)};
  }
  return {id, voice, text:prompt};
}

export const duoVoiceLines = [
  ...Object.keys(duoSpeech).flatMap(key => key === 'radio-second'
    ? openings.map((_, i) => duoNarration(key, i))
    : [duoNarration(key)]),
  ...openings.map((_,i)=>radioLine(i)),
  ...twists.flatMap((options,opening)=>options.map((_,i)=>radioLine(opening,i))),
  ...oddShapes.map((shape,i)=>({id:'middot-duo-odd-detail-'+(i+1),voice:'kepler',text:shape.why}))
];
