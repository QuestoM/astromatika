// The curriculum owns progress and badges. This directory owns the learner's
// browse paths. Reading and daily activities are real destinations too, even
// though they share a save record or don't award a score.
import { areas, tracks, gamesIn, gameHref, recentMathMission } from './catalog.js';
import { comicKey, lastComicBookmark } from './comic-progress.js';
import { comicTitles } from './comic-titles.js';
import { dialogueKey } from './dialogue-progress.js';
import { library as books } from './dialogue-catalog.js';
import { fiveGames } from './five-curriculum.js';

export const playModes = [
  {id:'puzzle', title:'לפצח חידה'},
  {id:'explore', title:'לחקור ולנסות'},
  {id:'practice', title:'להתאמן'},
  {id:'action', title:'לשבור שיא'},
];
const arcadeGames = ['sky','cat','reef'];
export function playMode(id) {
  if (arcadeGames.includes(id)) return 'action';
  if (['physics','astronomy','class-measure','knowledge','body','comics','feelings','middot'].includes(id)) return 'explore';
  if (['times','morse','typing','english-vocabulary','english-words','english-radio','class-clock','en','it'].includes(id)) return 'practice';
  return 'puzzle';
}
export function browseHref(area = '', mode = '') {
  return '#games' + (mode ? '/' + (area || 'all') + '/' + mode : area ? '/' + area : '');
}

// Keep activity names short enough to identify even on the smallest game tiles.
// Each saved track has exactly one parent. Four mathematical planets are one
// selectable map at home, individually searchable in the index.
const groups = [
  ['math','מתמטיקה','thinking',['times','math','five','quant','daily']],
  ['arcade','משחקי אקשן','skills',arcadeGames],
  ['thinking','חידות והיגיון','thinking',['mind','analogies','context','logic','expedition']],
  ['classroom','חיי היום־יום','classroom',['market','class-clock','class-measure']],
  ['skills','תכנות ותקשורת','skills',['rover','typing','morse']],
  ['english','שפות','english',['en','it','english-vocabulary','english-words','english-radio']],
  ['physics','פיזיקה','physics',['physics']],
  ['astronomy','חלל','astronomy',['astronomy']],
  ['body','גוף האדם','body',['body']],
  ['knowledge','סקרנות וסיפורים','thinking',['knowledge','comics','feelings','middot']],
];
export const subjects = groups.map(([id,title,host,keys])=>({id,title,host,keys}));
export const parentOf = key => subjects.find(subject=>subject.keys.includes(key));
const extras = {
  sky:['מרוץ העננים','#arcade/sky','arcade-sky.webp'],
  cat:['חתולה על הגגות','#arcade/cat','arcade-cat.webp'],
  reef:['סודות השונית','#arcade/reef','arcade-reef.webp'],
  daily:['האתגר היומי','./math.html?mode=daily','field-atlas/cabinet-night.webp'],
  en:['קומיקס באנגלית','#dialogue/en','dialogue/frame/03.webp'],
  it:['קומיקס באיטלקית','#dialogue/it','dialogue/runway/03.webp'],
  comics:['ספריית הקומיקס','#comics','comic/kepler-1.webp'],
  feelings:['מחליפות עדשה','#knowledge/feelings','knowledge/feelings.webp'],
  middot:['מה קרה אחר כך?','#knowledge/middot','knowledge/middot.webp'],
};
const cards = {
  sky:[null,'הטיסי את הרחפת דרך הטבעות והתחמקי מהמכשולים האדומים.','arcade-sky','מירוץ מרוץ טיסה טייסת טבעות מהירות רחפת טורבו מטוס חללית ענן עננים'],
  cat:[null,'קפצי מגג לגג ואספי פנסים. נסי לקפוץ שוב כשאת באוויר!','arcade-cat','חתול ריצה קפיצה כפולה פלטפורמות לרוץ לקפוץ גג גגות'],
  reef:[null,'כמה פנינים תצליחי לאסוף בין המדוזות? כוכב הים יגן עלייך.','arcade-reef','צלילה שחייה צב ים צדפה דג דגים מדוזה מדוזות אוקיינוס מים'],
  times:['לוח הכפל בשליפה','כמה זה שבע כפול שמונה? חזרי על המכפלות עד שהתשובה תגיע מיד.','math-times','כפולות מכפלות כפל לכפול חישוב חשבון שינון multiplication times tables math maths מהיר'],
  math:['חידות במספרים','מה מסתתר במכונת המספרים? גלי את החוק בארבעה כוכבים של חידות.','math-reasoning','סדרות פעולות מכונות מסלולים מספרים חשבון maths arithmetic'],
  five:['הדרך ל־5 יחידות','מי תשיג את מי במרוץ? התחילי בציור, וגלי איך לבנות ממנו משוואה.','math-five','חמש אלגברה algebra משוואה משוואות נעלם איקס x גרף גרפים פונקציה מאזניים הסתברות סיכוי סיכויים קואורדינטות וקטור נקודות גיאומטריה גאומטריה הנדסה שטח היקף קנה מידה אחוזים הכנה לתיכון חטיבת ביניים בגרות maths'],
  quant:['בעיות מילוליות','כמה ציוד אפשר לקחת בסירה? תכנני משלחת בלי לעבור את מגבלת המשקל.','math-word-problems','חשבון שאלות מילוליות חיבור חיסור כפל חילוק חלוקה שארית שברים אחוזים ממוצע שטח היקף מלבן גיאומטריה גאומטריה הנדסה מהירות מרחק קצב זמן תרשים סקר כסף maths word problems'],
  daily:[null,'איזה אתגר מסתתר היום בין הכוכבים?','map-daily','מתמטיקה יומית חידה יומית חשבון daily maths'],
  mind:['מועדון החידות','קפלי נייר בדמיון, סובבי קוביות ופצחי את הקוד לכספת של קפלר.','thinking-visual','דמיון מרחבי חשיבה פסיפס קוביות קובייה קוביה גלגל גלגלים גלגלי קיפול נייר אוריגמי סימטריה סיבוב צורות כספת צופן משקל רכבת puzzle'],
  analogies:[null,'מפתח פותח מנעול. איזה זוג מילים מתחבר באותה דרך?','verbal-word-relations','אנלוגיות אנלוגיה חשיבה מילולית מילים אוצר מילים עברית לשון'],
  context:[null,'מה פירוש המילה המומצאת? חפשי רמזים בתוך הודעה שקיבלת.','verbal-word-detectives','מילים שפה עברית לשון הבנת הנקרא קריאה לקרוא פירוש'],
  logic:['בלשי ההיגיון','מי הגיעה ראשונה? סדרי את העדויות ובדקי מה אפשר לדעת בוודאות.','verbal-logic-clues','הגיון לוגיקה מסקנות מרמזים בלשית תעלומה סדר logic'],
  expedition:['מסע משולב','מה קורה כשמספרים ומילים נפגשים? נסי לפצח עשרים חידות במסע אחד.','thinking-expedition','חקר מספרים ומילים מעורב'],
  'class-clock':[null,'את חוזרת מחוג, וחברה צריכה לצאת. כמה דקות באמת נשארו לכן לשחק יחד?','classroom-time','שעות דקות שעה דקה שעונים מחוגים שעון זמנים משך לוח זמנים clock time'],
  'class-measure':[null,'יש ליטר מיץ וכוסות קטנות. לכמה חברות הוא יספיק? מדדי וחלקי.','classroom-measurement','מדידה מדידות נפח משקל אורך סנטימטר ס״מ מטר קילומטר קילוגרם קילו גרם ליטר מיליליטר המרה המרת יחידות סרגל measure'],
  market:[null,'בדוכן מחשבים עודף. בפיצרייה הזמינו חצי פיצה עם זיתים. כמה פרוסות תכיני?','classroom-shopping','שבר שברים חצי רבע שליש פיצה פיצרייה כסף קניות תקציב shopping money budget fractions שקל שקלים מחיר עודף מבצעים הנחה חשבון'],
  rover:[null,'שישה רובוטים תקועים בחלל. תכנתי את הרובוט של רוני כדי להחזיר אותם הביתה.','skills-programming','רובוט קוד פקודות לולאה לולאות אלגוריתם ניווט מחשב מחשבים לתכנת מבוך robot code coding programming תכנות תוכנה'],
  typing:[null,'איזו אצבע מגיעה לכל אות? למדי להקליד הודעה בלי להביט במקלדת.','skills-touch-typing','מקלדת מחשב מחשבים אותיות אצבעות הקלדה מהירה תא הטייס typing keyboard'],
  morse:[null,'צליל קצר וצליל ארוך. איזו אות רוני מנסה לשדר?','skills-hebrew-morse','קוד רדיו שידור צופן אותיות האזנה הקשבה תחנת הקשר morse'],
  en:[null,'הקשיבי לדמויות ונסי לדבר במקומן באנגלית. נגיעה במילה תגלה את הפירוש.','english-en-only','english אנגלית דיבור לדבר שיחה הקשבה comic דואר משלוחים'],
  it:[null,'איך נשמעת אותה שיחה באיטלקית? בחרי סיפור ונסי לדבר במקום אחת הדמויות.','english-it-only','italiano italian איטלקית דיבור לדבר שיחה הקשבה comic דואר משלוחים'],
  'english-vocabulary':['העיר של פיפ','מה מבקשים ממך בשער בית הספר? הקשיבי באנגלית ובחרי איך להגיב.','english-atlas','אנגלית אטלס המילים אוצר מילים כרטיסיות הקשבה english words abc'],
  'english-words':[null,'מה אורזים לבית הספר? התאימי מילים לחפצים וחפשי אותן במשפטים.','english-vocabulary','english אנגלית words abc אוצר מילים'],
  'english-radio':['שיחות באנגלית','חברה מבקשת לשאול עט באנגלית. מה תעני לה?','english-instructions','הוראות דיבור לדבר שיחה שמע הקשבה english אנגלית'],
  physics:[null,'מה יקרה כשהמנוע של המעבורת יכבה? בחרי ניסוי, שני דבר אחד ובדקי מה השתנה.','area-physics','ניסוי ניסויים מדע מדעים פיסיקה חלקיקים אטומים מאזניים קלווין חשמל מעגל חשמלי מטען אור קרן מראה עדשה קול צליל גלים תנועה כוח כח כוחות משיכה כבידה אנרגיה חיכוך נפילה מנוף גלגלת קפיץ מטוטלת מגנט מצפן ציפה לחץ חום טמפרטורה קרח התכה התנגשות גלגל גלגלים גלגלי science physics'],
  astronomy:[null,'הירח עגול כל הזמן. למה לפעמים רואים רק סהר? הציצי בטלסקופ וחקרי את השמיים.','area-astronomy','כוכבים כוכב לכת כוכבי לכת פלנטה פלנטות מאדים צדק שבתאי נוגה אורנוס נפטון ירח שמש חלל מערכת השמש כדור הארץ עונות השנה יום ולילה טלסקופ קשת צבעים מדע מדעים אסטרונומיה space moon planets science astronomy'],
  body:[null,'איך החמצן מהאוויר מגיע עד הרגליים? הובילי כדורית דם מהריאות לשריר.','home-feature-body','בריאות מדע מדעים ביולוגיה אנטומיה anatomy human science מוח עצבים לב דם חמצן ריאות נשימה שריר שרירים עצם עצמות שלד ברך יד עור שיער עין עיניים אוזן אוזניים אף ריח טעם שן שיניים עיכול בטן שינה עקיצה יתושה קרסול'],
  knowledge:[null,'איך שממית מצליחה לרוץ על התקרה? חפשי את הרמז בכפות הרגליים שלה.','map-discover','ידע כללי תגלית תגליות ראיות עובדות מדע מדעים היסטוריה חיה חיות בעלי חיים צמחים טבע ים אוקיינוס כדור הארץ הר געש חלל המצאה המצאות ממציאים מדענים אנשים מקומות שפה תרבות יהדות חגים מכונת הזמן science animals history'],
  comics:[null,'מה היה קורה אילו בחרת אחרת? בסוף כל פרק אפשר להציץ גם בסוף השני.','comic-library','סיפור סיפורים קומיקס ספר ספרים קריאה לקרוא עברית comics'],
  feelings:[null,'שתי חברות רואות אותו רגע ומרגישות אחרת. מה כל אחת חושבת שקרה?','feelings-intro','רגש רגשות אפרת חברות חברה ריב כעס להקשיב להבין'],
  middot:[null,'לפעמים סיפור שלם משתנה בגלל משפט אחד. מה תבחרי להגיד?','middot-guide','חברות חברה מידות סיפור סיפורים ביחד כבוד אדיבות עזרה לעזור נתינה'],
};

// She may remember who was there and not what the game is called. The host of a shelf opens most
// of its games; a game that another member of the crew opens is found by her name.
const hosts = {thinking:'קפלר', skills:'רוני', classroom:'לומה', english:'פיפ', physics:'ניצה', body:'ניצה', astronomy:'לירה'};
const guides = {feelings:'לומה', middot:'רוני'};
// Each number planet has its own card in the search.
const planetWords = {
  sequences:'סדרה סדרות דפוס דפוסים חוקיות המשך',
  operators:'פעולה פעולות סימנים חיבור חיסור כפל חילוק פלוס מינוס סוגריים תרגילים חשבון arithmetic',
  machines:'מכונה מכונות קלט פלט פונקציה פונקציות חוק',
  routes:'מסלול מסלולים מבוך חצים רשת דרך מפה מפות',
};

// Where a word stands decides the order of the answers. A search word says what a game is about.
// A word in "stories" is true of the game and is not what it is about, so it counts for half:
// the game is found by it and stands after the games that are about that word.
const inside = {
  // The foreign comics tell stories with Hebrew beside them. The Hebrew stories come first.
  en:'סיפור סיפורים עברית', it:'סיפור סיפורים עברית',
  // Reading a clock is not reading. The comics come first for "לקרוא".
  'class-clock':'לקרוא',
  // The puzzle club turns shapes in the mind. Geometry as she learns it at school is in the
  // maths games, and they come first.
  mind:'גיאומטריה גאומטריה',
  // The market counts money by adding and subtracting. The planet of the operations is about
  // the sums themselves and comes first.
  market:'חיבור חיסור',
  // The rooms of the road to 5 units are names she sees on its map.
  five:fiveGames.map(room=>room.title).join(' '),
};
// The planets are number puzzles. For "חשבון" they come after the games that practise sums;
// the planet of the operations is about the sums themselves and has the word among its own.
const planetInside = {sequences:'חשבון arithmetic', machines:'חשבון arithmetic', routes:'חשבון arithmetic'};

const representatives = new Map(areas.flatMap(gamesIn).map(g=>[g.track,g]));
export function directory(read) {
  const cache=new Map();
  const get=key=>{ if(!cache.has(key)) cache.set(key,read(key)||{}); return cache.get(key); };
  const rows = subjects.map(subject => {
    const games = subject.keys.map(id=>{
      const [label,description,cue,keywords]=cards[id];
      const t = tracks[id];
      const [extra,href,cover]=extras[id] || [null,t.href,t.art];
      // What a game saved decides only its note and where to continue. A document this version
      // cannot read, from an older tab or another device, leaves the game listed as not yet played.
      let resumeHref='', note='', bookmark=null;
      try {
        const state=t ? get(t.storage) : {};
        const summary=t?.summary(state);
        resumeHref = summary?.resume ? t.resumeHref?.(state) || href : '';
        note = summary?.done || summary?.resume ? summary.label : '';
        if (id==='math' && recentMathMission(state)==='daily') resumeHref='';
        if (id==='daily') {
          const math=get(tracks.math.storage);
          if (recentMathMission(math)==='daily' && tracks.math.summary(math).resume) resumeHref='./math.html?mode=resume';
        }
        bookmark = id==='comics' && lastComicBookmark(get(comicKey));
        if (bookmark) {
          resumeHref='#comics/'+bookmark.id+'/'+bookmark.page;
          note=comicTitles[bookmark.id]+' · עמוד '+bookmark.page;
        }
        if (id==='it'||id==='en') {
          const records=get(dialogueKey).books;
          const recent=books.map(book=>{
            const {page,seen,at}=records?.[id+'-'+book.id] || {};
            return {...book,page,seen,at:Number.isFinite(at)?at:0};
          }).filter(b=>Array.isArray(b.seen) && b.seen.length && Number.isInteger(b.page) && b.page>=1 && b.page<=b.pages && (b.page!==b.pages || b.seen.length<b.pages))
            .sort((a,b)=>b.at-a.at)[0];
          if (recent) {
            resumeHref='#dialogue/'+id+'/'+recent.id+'/'+recent.page;
            note=recent.he+' · עמוד '+recent.page;
          }
        }
      } catch { resumeHref=''; note=''; bookmark=null; }
      return {id,subject:subject.title,title:label || extra || t.title,description,
        cue:/^(math-|thinking-|classroom-|skills-|verbal-|english-)/.test(cue)?'map-pin-'+cue:cue,mode:playMode(id),
        keywords: [keywords,t?.title,guides[id] || hosts[subject.host],subject.id==='arcade'?'ארקייד משחק חופשי arcade action':''].filter(Boolean).join(' '),
        stories: [...(id==='comics'?Object.values(comicTitles):id==='en'||id==='it'?books.map(b=>b.he):[]),inside[id]].filter(Boolean).join(' '),
        track:t?id:id==='daily'?'math':undefined,href,cover:bookmark?'comic/'+bookmark.id+'-'+Math.ceil(bookmark.page/5)+'.webp':
          id==='math'?'journeys/area-math.webp':representatives.get(id)?.art || cover,
        note,resumeHref};
    });
    return {...subject,games};
  });
  return rows;
}

export function searchEntries(group,read) {
  return group.games.flatMap(item=>{
    if (item.id!=='math') return [item];
    const state=read(tracks.math.storage) || {};
    return areas.flatMap(gamesIn).filter(g=>Number.isInteger(g.world)).map(g=>{
      const count=suffix=>Array.from({length:6},(_,n)=>state.completed?.[g.world+'-'+n+suffix]===true).filter(Boolean).length;
      const classic=count(''),field=count('-field');
      // In a planet's name the word "כוכב" says only that it is one of the four, so the search
      // reads it as a word of the shelf: for "כוכבים" the observatory comes before the planets.
      return {...item,id:g.id,title:g.title,cover:g.art,description:g.description,href:gameHref(g),
        searchTitle:g.title.replace(/^כוכב /,''),stories:['כוכב',planetInside[g.id]].filter(Boolean).join(' '),
        keywords:planetWords[g.id]+' חידה חידות מספרים math maths '+hosts.thinking,
        note:classic||field?'חידות '+classic+'/6 · שטח '+field+'/6':'',
        resumeHref:String(recentMathMission(state)||'').startsWith(g.world+'-')?item.resumeHref:''};
    });
  });
}
