import { spokenChoices } from './spoken-choices.js';

const instructions = {
  analogies: 'בחרי זוג עם אותו קשר ובאותו כיוון',
  context: 'בחרי את המשפט המתאים למברק',
  quant: 'חשבי ובחרי את התשובה המתאימה',
  logic: 'בחרי את התשובה שמתאימה לכל הרמזים',
  'english-words': 'בחרי את התשובה שמתאימה לתיאור',
  'english-radio': 'בחרי את התשובה שמתאימה להודעה',
  'class-clock': 'בדקי את הזמנים ובחרי תשובה',
  'class-measure': 'שימי לב ליחידות המידה ובחרי תשובה',
};

export const researchRecordings = [
  { id: 'research-analogies-welcome', speaker: 'kepler', text: 'במצפה הקשרים נשווה בין זוגות מילים. נתחיל במשפט קטן שמחבר את שתי המילים, ונחפש זוג אחר שבו אותו משפט עובד.' },
  { id: 'research-context-welcome', speaker: 'kepler', text: 'לארכיון הגיעו מילים שאף אחת מאיתנו לא מכירה. נקרא את הסיפור כמו בלשיות. איזה פרט בו מגלה מה המילה יכולה לומר?' },
  { id: 'research-quant-welcome', speaker: 'kepler', text: 'במחסן המשלחות מחכות בעיות מהדרך. נקרא מה קרה לצוות, נזהה מה רוצים לדעת, ואז נחליט איזה חישוב יעזור לנו.' },
  { id: 'research-logic-welcome', speaker: 'kepler', text: 'ברוכות הבאות ללשכת בלשי ההיגיון. כל רמז מאפשר לפסול אפשרות או לבנות סדר. נבדוק יחד איזו מסקנה באמת נובעת מן העדויות.' },
  { id: 'research-expedition-welcome', speaker: 'kepler', text: 'יוצאות למסע בין שלוש תחנות. נפענח מילים, נחפש קשרים ונפתור בעיות למשלחת. אפשר לעצור בדרך ולהמשיך מאותה חידה.' },
  { id: 'research-english-words-welcome', speaker: 'pip', text: 'כאן פיפ! יש לי שיעור חשבון, וכל התוויות על הציוד באנגלית. הקשיבי למילה ובחרי מה לארוז בתיק. בהמשך נזהה את המילים גם בתוך משפטים.' },
  { id: 'research-english-radio-welcome', speaker: 'pip', text: 'קיבלתי הודעה מחברה באנגלית! הקשיבי לה ובחרי מה לענות. למשל, אם היא שואלת איפה הספרייה, עזרי לה למצוא את הדרך.' },
  { id: 'research-class-clock-welcome', speaker: 'luma', text: 'אני לומה. לפני השיגור צריך לסדר את לוח הזמנים. נקרא את המחוגים, נעקוב אחרי הדקות ונגלה אם הצוות יספיק להגיע בזמן.' },
  { id: 'research-class-measure-welcome', speaker: 'luma', text: 'בסדנת הציוד שלי בודקות אם יש מספיק חבל, חומר או נוזל למשימה. נסתכל מקרוב על כלי המדידה ונשווה כמויות באותה יחידה.' },
];

export const researchTopicRecordings = [
  { id:'research-topics-kepler', speaker:'kepler', text:'בחרי נושא שמסקרן אותך, והחידה הראשונה תיפתח. אם תרצי לראות נושאים נוספים, דפדפי. ליד כל נושא שכבר תרגלת תוכלי לראות כמה רמות פיצחת.' },
  { id:'research-topics-pip', speaker:'pip', text:'כאן פיפ. איזה נושא נארוז לסיבוב באנגלית? לחצי עליו כדי להתחיל. אפשר לדפדף ולראות אילו נושאים כבר תרגלת.' },
  { id:'research-topics-luma', speaker:'luma', text:'בחרי במה תרצי להתנסות. אפשר לפתוח את הסדנה או לבחור נושא לסיבוב של חמש חידות. לחיצה על הנושא מתחילה את המשחק.' },
  { id:'research-expedition-routes', speaker:'kepler', text:'למסע הזה יש שני מסלולים. במסלול בקצב שלך, החידות מתאימות את עצמן למה שכבר תרגלת. במסלול האתגר מחכות שלוש דרגות קושי. כל מסע כולל עשרים חידות.' },
];

export const researchWorkshopRecordings = [
  { id:'research-kilo-scale', speaker:'luma', text:'בכל שקית יש מאתיים וחמישים גרם. הניחי בכל פעם שקית אחת על כף המאזניים. כמה שקיות יביאו אותך לקילוגרם? הסתכלי איך המשקל משתנה. אפשר לרוקן את הכף ולנסות שוב.' },
  { id:'research-kilo-discovery', speaker:'luma', text:'ארבע שקיות של מאתיים וחמישים גרם ממלאות יחד קילוגרם אחד. קילו פירושו אלף. לכן קילוגרם הוא אלף גרם, וקילומטר הוא אלף מטרים.' },
];

export function narrateResearch(root, mode, view, phase, itemId) {
  const welcome = researchRecordings.find(line => line.id === 'research-' + mode + '-welcome');
  if (view === 'welcome' && !phase) return welcome;
  const parts = [];
  const title = root.querySelector('.rq-document h2, .rq-launch h2, .rq-head h1');
  if (title) parts.push(title.textContent);
  const template = root.querySelector('.rq-reader template');
  if (phase === 'unit-map' && template) {
    const units = Array.from(template.content.querySelectorAll('[data-rq^="unit-open-"]'), button =>
      button.textContent.split(' · ')[0]);
    if (units.length) parts.push(spokenChoices(units, 'בחרי נושא למדידה'));
  } else if (template) {
    for (const block of template.content.children) {
      const caption = block.querySelector('.rq-caption');
      const phrase = caption ? caption.textContent + '. ' + block.textContent.slice(caption.textContent.length).trim() : block.textContent;
      parts.push(block.getAttribute('aria-label') || phrase);
    }
  }
  const choices = Array.from(root.querySelectorAll('.rq-choice'), button =>
    button.querySelector('span')?.textContent.replaceAll('←', ', ואז '));
  if (choices.length) {
    const {domain = mode, instruction} = root.querySelector('.rq-play')?.dataset || {};
    parts.push(spokenChoices(choices, phase === 'reason' ? 'בחרי את ההסבר המתאים' : instruction || instructions[domain]));
  }
  if (phase === 'choose') {
    const paths = Array.from(root.querySelectorAll('.rq-actions [data-rq^="inquiry-"]'), b => b.textContent);
    if (paths.length) parts.push(spokenChoices(paths, 'בחרי מה לחקור הפעם'));
  }
  if (view === 'result' && !phase) parts.push(root.querySelector('.rq-launch p')?.textContent);
  const text = parts.filter(Boolean).join('. ').replace(/([.!?])\s*\./g, '$1').trim();
  const hash = Array.from(text).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0);
  return { id: ['research', mode, itemId || view, phase || view, hash.toString(36)].join('/'),
    speaker: welcome?.speaker || 'kepler', guideId: 'research-' + mode + '-welcome', text };
}

const recordedStations = new Set(['logic', 'english-words', 'english-radio', 'class-clock', 'class-measure']);
const checksum = text => Array.from(text).reduce((n, ch) => Math.imul(n, 31) + ch.charCodeAt(0) | 0, 0) >>> 0;

// A clip containing ordinal numbers needs the very same permutation on the
// buttons. Derive it from the item id, never from the correct answer.
export function recordedOrder(q) {
  if (!q?.id || !(q.instruction || recordedStations.has(q.domain))) return null;
  return stableOrder(q);
}

export function stableOrder(q) {
  const order = q.choices.map((_,i) => i).sort((a,b) =>
    q.choices[a] < q.choices[b] ? -1 : q.choices[a] > q.choices[b] ? 1 : 0);
  const shift = checksum(q.id) % order.length;
  return [...order.slice(shift), ...order.slice(0, shift)];
}

// A saved flight may still carry a different permutation. Keep it intact and
// read that card from its buttons instead of playing an incompatible clip.
export function recordedQuestion(q, displayedOrder) {
  const order = recordedOrder(q);
  if (!order || (displayedOrder && order.some((n,i) => displayedOrder[i] !== n))) return null;
  let dial = '';
  if (Number.isInteger(q.dial)) {
    const h = Math.floor(q.dial / 60) % 12, minute = q.dial % 60;
    dial = ' המחוג הקצר ' + (minute ? 'בין ' + (h || 12) + ' ל־' + (h + 1) : 'על ' + (h || 12)) +
        ', והמחוג הארוך על ' + (minute / 5 || 12) + '. ';
  }
  const choices = order.map(index => q.choices[index]);
  const context = q.context?.trim();
  const text = [context && !/[.!?…][״"׳”»)]?$/u.test(context) ? context + '.' : context,
    dial.trim(), q.prompt, spokenChoices(choices, q.instruction || instructions[q.domain])].filter(Boolean).join(' ');
  return { id: 'research-' + q.domain + '-' + q.id.replace(/\s+/g, '-') + '-' + checksum(text).toString(36),
    speaker: researchRecordings.find(line => line.id === 'research-' + q.domain + '-welcome').speaker, text };
}

// Only call from the post-answer feedback screen. Equal explanations share one clip per character.
export function recordedExplanation(q) {
  if (!q || !(q.instruction || recordedStations.has(q.domain)) || !q.explanation) return null;
  const speaker = researchRecordings.find(line => line.id === 'research-' + q.domain + '-welcome').speaker;
  const text = q.explanation.trim();
  return { id: 'research-explain-' + speaker + '-' + checksum(text).toString(36), speaker, text };
}
