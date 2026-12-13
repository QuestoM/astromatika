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
  if (template) {
    for (const block of template.content.children) {
      const caption = block.querySelector('.rq-caption');
      const phrase = caption ? caption.textContent + '. ' + block.textContent.slice(caption.textContent.length).trim() : block.textContent;
      parts.push(block.getAttribute('aria-label') || phrase);
    }
  }
  const choices = root.querySelectorAll('.rq-choice');
  for (const button of choices) {
    const text = button.querySelector('span')?.textContent.replaceAll('←', ', ואז ');
    parts.push('אפשרות ' + button.getAttribute('aria-keyshortcuts') + '. ' + text);
  }
  if (phase === 'choose') parts.push('אפשר לבדוק את הרעיון, לנסות אותו במקרה חדש, או לחזור לסיבוב.');
  if (view === 'result' && !phase) parts.push(root.querySelector('.rq-launch p')?.textContent);
  const text = parts.filter(Boolean).join('. ').replace(/([.!?])\s*\./g, '$1').trim();
  const hash = Array.from(text).reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0);
  return { id: ['research', mode, itemId || view, phase || view, hash.toString(36)].join('/'),
    speaker: welcome?.speaker || 'kepler', guideId: 'research-' + mode + '-welcome', text };
}

const recordedStations = new Set(['logic', 'english-words', 'english-radio', 'class-clock', 'class-measure']);
const checksum = text => Array.from(text).reduce((n, ch) => Math.imul(n, 31) + ch.charCodeAt(0) | 0, 0) >>> 0;

// This same function supplies the production recording manifest and the lookup at play time.
// Read option texts by name without assigning them positions in the shuffled on-screen list.
export function recordedQuestion(q) {
  if (!q || !recordedStations.has(q.domain) || !q.id) return null;
  let dial = '';
  if (Number.isInteger(q.dial)) {
    const h = Math.floor(q.dial / 60) % 12, minute = q.dial % 60;
    dial = ' המחוג הקצר ' + (minute ? 'בין ' + (h || 12) + ' ל־' + (h + 1) : 'על ' + (h || 12)) +
        ', והמחוג הארוך על ' + (minute / 5 || 12) + '. ';
  }
  const choices = [...q.choices].sort((a,b) => a < b ? -1 : a > b ? 1 : 0);
  // Vary the first spoken alternative independently of which option is correct.
  const shift = checksum(q.id) % choices.length;
  const text = [q.context, dial, q.prompt, 'האפשרויות הן: ' + [...choices.slice(shift), ...choices.slice(0, shift)].join('. ') + '.']
    .filter(Boolean).join(' ');
  return { id: 'research-' + q.domain + '-' + q.id.replace(/\s+/g, '-') + '-' + checksum(text).toString(36),
    speaker: researchRecordings.find(line => line.id === 'research-' + q.domain + '-welcome').speaker, text };
}

// Only call from the post-answer feedback screen. Equal explanations share one clip per character.
export function recordedExplanation(q) {
  if (!q || !recordedStations.has(q.domain) || !q.explanation) return null;
  const speaker = researchRecordings.find(line => line.id === 'research-' + q.domain + '-welcome').speaker;
  const text = q.explanation.trim();
  return { id: 'research-explain-' + speaker + '-' + checksum(text).toString(36), speaker, text };
}
