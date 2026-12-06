import { topicSpeakers } from './knowledge-narration.js';
import { cases, timelines } from './knowledge-games.js';

// Each change on the table has a visible result. These rehearsal choices never
// enter the evidence used for stars.
export const firstGames = {
  time: {
    character:'lyra', name:'הדואר של לירה', trialAnswer:1, checkAnswer:0,
    steps:{
      show:{ title:'מעטפה בדרך לירח', copy:'לירה צריכה להחתים מעטפה בכוכב סגול. יש כרית דיו וחותמת נקייה. מה יקרה כשתלחצי את החותמת על הנייר?', action:'ללחוץ ולהרים', scene:'stamp-dry' },
      try:{ title:'איפה הכוכב?', copy:'לחצת והרמת את החותמת. המעטפה עדיין לבנה. מה תנסי עכשיו?', choices:['ללחוץ שוב עם החותמת הנקייה','לטבול בכרית הדיו ואז ללחוץ'], scene:'stamp-dry' },
      miss:{ title:'הנייר עדיין לבן', copy:'החותמת לחצה על אותה פינה שוב. הצבע הסגול נשאר בכרית. איך הוא יכול להגיע אל הנייר?', action:'לנסות שוב', scene:'stamp-dry' },
      hit:{ title:'כוכב על המעטפה!', copy:'כרית הדיו צבעה את תחתית החותמת. כשלחצת שוב, הדיו עבר לנייר ונשאר עליו כוכב סגול.', action:'לכרטיס הבא', scene:'stamp-ink' },
      check:{ title:'איך נקשר הסרט?', copy:'למעטפה הבאה מצורף כרטיס ירוק. סרט כבר עובר דרך חור בכרטיס, ובקצהו קשר. מה היה צריך לקרות לפני שהשחילו את הסרט?', choices:['לנקב חור בכרטיס','לקשור את קצות הסרט'], scene:'tag' },
      retry:{ title:'מעקב אחרי הסרט', copy:'הביטי במקום שבו הסרט עובר דרך הנייר. כשהכרטיס היה שלם, מה היה חסר שם?', action:'לחזור לכרטיס', scene:'tag' },
      done:{ title:'הכרטיס מוכן למשלוח', copy:'קודם ניקבו חור, אחר כך השחילו את הסרט ולבסוף קשרו אותו. במכונת הזמן מחכות לך שלוש תחנות. הקישי קודם על מה שקרה ראשון.', action:'למכונת הזמן', scene:'tag' }
    }
  },
  case: {
    character:'roni', name:'המשקפת של רוני', trialAnswer:0, checkAnswer:1,
    steps:{
      show:{ title:'מי חלף ליד החלון?', copy:'רוני צילמה ציפורים מאותו חלון פעמיים. בסרט אחד הן חלפו בבוקר ובשני בהפסקה. פתחי את הסרטים וגלי כמה ציפורים נראו בכל אחד.', action:'לפתוח את הסרטים', scene:'films-closed' },
      try:{ title:'כמה ציפורים בדקה?', copy:'בבוקר נראו שלוש ציפורים בדקה אחת. בהפסקה נראו שש בשלוש דקות. אילו קטעים תרצי להניח זה לצד זה כדי להשוות דקה לדקה?', choices:['את הדקה הראשונה מכל סרט','את שני הסרטים במלואם'], scene:'films-all' },
      miss:{ title:'אחד הסרטים עוד רץ', copy:'הסרט של הבוקר נגמר אחרי דקה. למצלמה של ההפסקה היו עוד שתי דקות לתפוס ציפורים בעדשה. נסי לבחור קטעים באותו אורך.', action:'לחזור לסרטים', scene:'films-all' },
      hit:{ title:'שתי דקות על השולחן', copy:'בדקה הראשונה של הבוקר חלפו שלוש ציפורים. בדקה הראשונה של ההפסקה חלפו שתיים. עכשיו אפשר להשוות את שתי הספירות האלה.', action:'לתיק הבא', scene:'films-equal' },
      check:{ title:'שני שערים בהפסקה', copy:'שתי חברות ספרו באותה דקה כמה ילדים עברו בשער העץ ובשער הכחול. בשער העץ עברו חמישה ובכחול שבעה. איזה משפט ייכנס לדוח?', choices:['בכל הפסקה עוברים יותר ילדים בשער הכחול','בדקה שבדקנו עברו יותר ילדים בשער הכחול'], scene:'gates' },
      retry:{ title:'מתי עמדו החברות בשער?', copy:'לשתי הסופרות יש רישום של דקה אחת מהיום. לדקה הזאת יש מספרים. על ההפסקה של מחר עדיין אין רישום.', action:'לבחור משפט לדוח', scene:'gates' },
      done:{ title:'הדוח הראשון שלך', copy:'בשתי הספירות השעון התחיל ונעצר יחד. הממצא שייך לדקה שבדקתן. בתיק החקירה הבא תוכלי לבחור בעצמך מה לבדוק.', action:'לפתוח תיק חקירה', scene:'gates' }
    }
  }
};

// The hint stays about this particular puzzle and may be opened voluntarily,
// including after a miss. It never changes the completion rule.
export const gameClues = {
  'time-moon-journeys':'ספוטניק היה כדור מתכת קטן ובו משדר. הוא הקיף את הארץ בלי אדם בתוכו. כשהגיע תורו של גגארין, בני אדם עוד לא דרכו על הירח.',
  'time-light-message':'דמייני שהגלאי הוא רשת שתופסת אור. מה צריך לעזוב את הכוכב כדי שמשהו יגיע לרשת?',
  'time-silk':'בתוך הפקעת העש משתנה ומתפתח. הסתכלי מי בונה אותה ומי זקוק לפתח כדי לצאת.',
  'time-rain':'מי הים נוזליים. כדי להגיע לענן, מעט מהמים הופכים לאדים. טיפה תוכל ליפול רק אחרי שנוצרה.',
  'time-plant':'צלקת היא החלק בפרח שקולט גרגרי אבקה. נבט חדש יכול לצאת רק מזרע שכבר נוצר.',
  'time-fossil':'משקע הוא חומר ששוקע ומכסה משהו. כדי שהרוח והמים יחשפו את הצדף, משהו היה צריך לכסות אותו קודם.',
  'time-printing':'האותיות הן כמו חותמות. חשבי באיזה רגע צריך להחליט איפה תעמוד כל אות כדי שיתקבל משפט.',
  'time-ear':'עור התוף נמצא בכניסה לאוזן התיכונה. מאחוריו יש עצמות זעירות, ומעבר להן נמצא השבלול ובו נוזל.',
  'time-glass':'שבר קר אינו מקבל צורה של בקבוק בתבנית. באיזו תחנה החומר כבר חם ורך מספיק לעיצוב?',
  'time-music':'בפונוגרף הצליל נחרט בגליל מסתובב. תקליטור מנגנים בעזרת אור, ואפשר היה להאזין לו בבית עוד לפני שהתחברו לאינטרנט.',
  'time-calendar':'בסוף הסתיו מגיע כסלו. בסוף החורף מגיע אדר, ואחריו ניסן שבאביב. איזה מועד פוגשים בכל חודש?',
  'time-sages':'המשנה חוברה בעת העתיקה. דורות אחר כך חי רש״י בצרפת. כשנולד הרמב״ם בספרד, הפירושים של רש״י כבר היו קיימים.',
  'time-eclipse':'דמייני עיגול שמחליק אל מתחת לשמיכה ויוצא מהצד השני. מתי מכוסה רק קצה, ומתי מכוסה העיגול כולו?',
  'time-bread':'לישה מחברת את חומרי הבצק. בועות הגז מתרחבות בבצק הרך. בתנור הלחם מתייצב והחורים נשארים בפרוסה.',
  'time-stone':'לבה היא חומר מותך שיצא אל פני הקרקע. באיזו תחנה כבר יש סלע קשה שיוכל להישבר לגרגרים?',
  'case-shade':'אם נשנה גם את האור וגם את כמות המים, איך נדע מה השפיע? חפשי שני שתילים שאצלם אפשר לשנות בעיקר את האור.',
  'case-echo':'הד מגיע אחרי שהצליל נע עד הקיר וחוזר. חפשי דרך לשנות את המרחק ולהשוות את זמן ההמתנה.',
  'case-ice':'קובייה גדולה וקובייה קטנה עשויות להפשיר בזמנים שונים גם בלי בד. הסתכלי מה דומה בשתי הקוביות לפני שעוטפים אחת.',
  'case-crater':'אם גם משנים את הכדור וגם משנים את גובה הנפילה, קשה לקשור את המכתש לסיבה אחת. מה כאן השאלה שרצית לבדוק?',
  'case-ink':'שני עיתונים יכולים לפרסם אותה מודעה שקיבלו מאותו מקום. איך אפשר לגלות מאין הגיעה הידיעה לכל עיתון?',
  'case-map':'במפה אחת סנטימטר על הדף עשוי לייצג רחוב, ובאחרת עיר שלמה. הסתכלי ליד הסרגל הקטן שמופיע בכל מפה.',
  'case-shell':'צדף רופף יכול להגיע בכיס של מטייל. מה תגלי אם תסתכלי גם בתוך הסלע ובמקומות נוספים באותה שכבה?',
  'case-track':'השווי לציורים במגדיר גם את צורת העקבה וגם את מידותיה. אם שתי חיות מתאימות, איזה פרט נוסף יכול להכריע?',
  'case-rainfall':'מרזב אוסף גשם מגג גדול ושופך אותו לנקודה אחת. הסתכלי מה נמצא מעל הפתח של כל מד.',
  'case-rhythm':'אפשר להספיק יותר פעימות אם פשוט מקשיבים יותר זמן. חשבי מה כדאי לשמור זהה כשמפעילים את שתי ההקלטות.',
  'case-paper':'האם הגשר השתנה בגלל הקיפול, או בגלל ששמו אותו על תמיכות קרובות יותר? חפשי זוג שבו אפשר להבדיל בין שתי האפשרויות.',
  'case-sample':'בחצרות ובכיתות אחרות עשויות להיות תשובות נוספות. מי עדיין לא קיבלה הזדמנות לענות לשאלה?'
};

const lessonLine = (mode, key, step, character) => ({
  id:'knowledge-first-'+mode+'-'+key, character,
  text:[step.title,step.copy,...(step.choices || [step.action])].map(line=>/[.?!]$/.test(line)?line:line+'.').join(' ')
});
export const knowledgeFirstVoiceLines = [
  ...Object.entries(firstGames).flatMap(([mode,game]) =>
    Object.entries(game.steps).map(([key,step])=>lessonLine(mode,key,step,game.character))),
  ...[...timelines,...cases].map(item=>({
    id:item.id+'-clue', character:topicSpeakers[item.topic], text:gameClues[item.id]
  }))
];

export function nextFirstStep(mode, step, action, pick) {
  const game = firstGames[mode];
  if (!game) return step;
  if (action === 'demo-pick' && (pick === 0 || pick === 1)) {
    if (step === 'try') return pick === game.trialAnswer ? 'hit' : 'miss';
    if (step === 'check') return pick === game.checkAnswer ? 'done' : 'retry';
  }
  if (action === 'demo-next') {
    const next = {show:'try', miss:'try', hit:'check', retry:'check', done:null};
    if (Object.hasOwn(next,step)) return next[step];
  }
  return step;
}

function film(label, minutes) {
  const cells=minutes.map(count=>'<span class="kn-film-cell">'+
    '<span class="kn-birds" aria-hidden="true">'+'<i></i>'.repeat(count)+'</span><b>'+count+'</b></span>').join('');
  return '<div class="kn-film-row"><b>'+label+'</b><div class="kn-film-cells">'+cells+'</div></div>';
}

// The paper marks follow the player's action. Film cells each represent one
// minute, so agreeing to compare equal windows changes the visible evidence.
export function firstTable(scene) {
  let drawing, label;
  if (scene.startsWith('stamp')) {
    const ink=scene==='stamp-ink';
    label=ink?'על פינת המעטפה מודפס כוכב סגול':'מעטפה לבנה, חותמת בצורת כוכב וכרית דיו סגולה';
    drawing='<div class="kn-mail"><span class="kn-envelope">'+(ink?'<i>★</i>':'')+'</span>'+
      '<span class="kn-inkpad"></span><span class="kn-stamp">★</span></div>';
  } else if (scene==='tag') {
    label='כרטיס ירוק שמושחל בו סרט דרך חור';
    drawing='<div class="kn-tag"><span></span><i></i></div>';
  } else if (scene==='gates') {
    label='בדקה אחת עברו חמישה ילדים בשער העץ ושבעה בשער הכחול';
    drawing='<div class="kn-gate-records"><div><strong>5</strong>שער העץ</div><div><strong>7</strong>השער הכחול</div></div>';
  } else if (scene==='films-closed') {
    label='שני סרטים סגורים, בוקר והפסקה';
    drawing='<div class="kn-reels"><span>בוקר</span><span>הפסקה</span></div>';
  } else {
    const equal=scene==='films-equal';
    label=equal?'בדקה הראשונה, שלוש ציפורים בבוקר ושתיים בהפסקה':
      'בבוקר שלוש ציפורים בדקה אחת. בהפסקה, שתיים בדקה הראשונה, אחת בשנייה ושלוש בשלישית';
    drawing='<div class="kn-records"><small>כל משבצת היא דקה</small>'+film('בוקר',[3])+film('הפסקה',equal?[2]:[2,1,3])+'</div>';
  }
  return '<aside class="kn-first-table" role="img" data-first-table="'+scene+'" aria-label="'+label+'">'+drawing+'</aside>';
}
