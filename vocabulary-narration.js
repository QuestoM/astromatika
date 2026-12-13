import { cityPhrases, cityStops } from './vocabulary-city.js';
import { contextSentence } from './vocabulary-engine.js';
import { wordScenes } from './vocabulary-scenes.js';
import { spokenChoices } from './spoken-choices.js';

// Pip's recorded instructions can accompany a changing card without naming the
// hidden word, a child's list title, or any part of a typed answer.
const lines = {
  ...Object.fromEntries(cityStops.map(stop => ['station-' + stop.id, stop.title + '. ' + stop.intro])),
  hear: 'לחצי כדי לשמוע את המשפט באנגלית. מה פיפ רוצה לומר? בחרי את התשובה שמתארת את המצב. אפשר להקשיב שוב, או לפתוח את המשפט הכתוב.',
  revisit: 'בואי נבדוק מה עזר להבין את המשפט. קראי את ההסבר בעברית ונסי לומר את המשפט באנגלית בקול שלך.',
  city: 'בואי לטייל איתי באנגלית! בחרי תחנה במפה. בכל תחנה נשמע שלוש מילים במשפטים, ונשתמש בהן בעצמנו.',
  model: 'לחצי על הרמקול כדי לשמוע את המשפט באנגלית. הפכי את הכרטיס כדי לגלות מה הוא אומר.',
  gap: 'מה קורה כאן? קראי את המשפט החדש ובחרי את המילה המתאימה. אם תרצי רמז, לחצי על רמז בעברית.',
  finish: 'סיימנו את הביקור! בואי נראה אילו מילים כבר הצלחת לכתוב בעצמך. אפשר לבחור עוד תחנה במפה, או לנסות שוב.',
  welcome: 'היי, כאן פיפ! בואי נכיר כמה מילים באנגלית. נהפוך כרטיס, נקשיב למילה, ואז נראה מה נזכור גם בלי להציץ.',
  setup: 'מה תרצי לתרגל היום? אפשר לבחור מדרגה, נושא או רשימה משלך. במסע שלי נפגוש כל מילה בכמה דרכים.',
  browse: 'איזו מילה מסקרנת אותך? אפשר לחפש באנגלית או בעברית. פתחי את הכרטיס כדי לשמוע את המילה או לשמור אותה ברשימה.',
  lists: 'יש מילים שלמדת בכיתה או מצאת בסיפור? צרי להן רשימה. אפשר לבחור מילים מתוך האטלס וגם לכתוב מילה משלך.',
  flash: 'קראי את המילה או לחצי כדי לשמוע אותה. איזה פירוש עולה לך לראש? כשתרצי לבדוק, הפכי את הכרטיס.',
  revealed: 'הנה הפירוש. נסי לומר את המילה באנגלית בקול שלך. כשתרצי להמשיך, עברי לכרטיס הבא.',
  meaning: 'איזה פירוש מתאים למילה באנגלית? אפשר גם לבקש לשמוע אותה לפני שבוחרים.',
  word: 'קראי את המילה בעברית. חפשי בין האפשרויות את המילה באנגלית שמתאימה לה.',
  listen: 'לחצי על כפתור ההאזנה ושמעי את המילה באנגלית. אפשר להקשיב שוב לפני שבוחרים את הפירוש בעברית.',
  personal: 'זו מילה מהרשימה שלך. אפשר לנסות לשמוע אותה בקול האנגלי של המכשיר. אם הקול אינו זמין, בחרי להציג את המילה.',
  type: 'איזו מילה באנגלית מתאימה לפירוש שלפנייך? נסי לכתוב אותה מהזיכרון. אם תצטרכי התחלה, מחכה לך רמז.',
  context: 'קראי את המשפט באנגלית. מילה אחת חסרה. איזו מהאפשרויות מתאימה גם לפירוש בעברית וגם למשפט?',
  'context-clue': 'קראי את המשפט באנגלית ודמייני מה קורה בו. איזו מילה ממלאת את המקום הריק? אם תרצי רמז, תוכלי לפתוח את הפירוש בעברית.',
  correct: 'נכון! נסי לומר את המילה באנגלית פעם אחת לפני שנמשיך.',
  again: 'בואי נסתכל שוב על המילה ועל הפירוש שלה. אפשר גם להקשיב להגייה. נפגוש אותה בהמשך בדרך אחרת.',
  results: 'סיימת את הסיבוב! כאן אפשר לראות כמה מילים זיהית בעצמך, וכמה כרטיסיות כבר פגשת בדרך.',
  saved: 'כאן נמצאים הסיבובים ששמרת. בחרי מסע או רשימה ותוכלי להמשיך בדיוק מהכרטיס שהשארת פתוח.',
};
export const vocabularyRecordings = Object.fromEntries(Object.entries(lines).map(([key,text]) =>
  ['vocabulary-pip-' + key, {speaker:'pip', text}]));

// Build the allow-list from the published atlas and scenes, never from the
// saved round. Private lists, free answers and feedback stay out of the reader.
export function vocabularyChoiceReader(inventory) {
  const entries = new Map(inventory.map(entry => [entry.id,entry]));
  const english = new Set(inventory.map(entry => entry.en));
  const hebrew = new Set(inventory.map(entry => entry.he));
  const meanings = new Set(Object.values(cityPhrases).map(scene => scene.meaning));
  for (const scene of [...Object.values(wordScenes), ...Object.values(cityPhrases)]) {
    for (const foil of scene.foils) english.add(foil);
  }
  return function choices(run, afterWord = false) {
    const c = run?.current;
    if (run?.source !== 'core' || run.listId || c?.phase !== 'prompt' || !c.options?.length) return;
    const word = entries.get(c.key);
    if (!word) return;
    const city = run.visit && cityPhrases[word.en];
    const allowed = c.mode === 'context' || c.mode === 'word' ? english : city ? meanings : hebrew;
    if (!c.options.every(value => allowed.has(value))) return;
    if (city && c.mode === 'listen') {
      // The English clip itself is the puzzle. Never recite its gloss or clue.
      return spokenChoices(c.options, 'בחרי מה פיפ התכוון לומר');
    }
    if (c.mode === 'listen' || c.mode === 'meaning') {
      const prompt = afterWord ? '' : word.en + '. ';
      return prompt + spokenChoices(c.options, 'בחרי את הפירוש של המילה ששמעת');
    }
    if (c.mode === 'word') {
      return spokenChoices(c.options, 'בחרי את המילה באנגלית שפירושה ' + word.he);
    }
    if (c.mode === 'context') {
      const gap = city ? city.gap : contextSentence(word);
      if (!gap?.includes('____')) return;
      return 'במקום המילה החסרה תשמעי בְּלַנְק. ' + gap.replaceAll('____', 'blank') + ' ' +
        spokenChoices(c.options, 'בחרי את המילה שתשלים את המשפט');
    }
  };
}
