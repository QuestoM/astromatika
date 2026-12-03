// Each row pairs a word with a new context for transfer. Distractors stay in the same family.
const cargo = {
  tools: {
    title: 'כלים לתיקון', example: 'על המגירה כתוב lamp. בפנים יש מנורה.',
    explanation: 'אפשר להיעזר במה שעושים עם הכלי כדי להיזכר בשמו.',
    rows: [
      ['rope', 'חבל', 'צריך לקשור שתי סירות זו לזו.'],
      ['brush', 'מברשת', 'גרגרי אבק מכסים את העדשה. צריך להבריש אותם בעדינות.'],
      ['key', 'מפתח', 'דלת המחסן נעולה. מה נכניס למנעול?'],
      ['hammer', 'פטיש', 'מסמר בולט מהארגז. צריך לדפוק אותו פנימה.'],
      ['ruler', 'סרגל', 'צריך למדוד את האורך של חלק חילוף קטן.'],
      ['scissors', 'מספריים', 'צריך לגזור פתח עגול במפת הנייר.'],
    ],
  },
  clothes: {
    title: 'בגדים למסע', example: 'המילה coat פירושה מעיל. ניקח אותו כשקר בחוץ.',
    explanation: 'חושבות על החלק בגוף שהבגד מכסה.',
    rows: [
      ['hat', 'כובע', 'השמש חזקה ופיפ רוצה לכסות את הראש.'],
      ['gloves', 'כפפות', 'אצבעות הידיים של הטייסת מתקררות.'],
      ['boots', 'מגפיים', 'צריך לעבור בשלולית עמוקה ולשמור על רגליים יבשות.'],
      ['scarf', 'צעיף', 'רוח קרה נושבת. פיפ רוצה לעטוף את הצוואר.'],
      ['socks', 'גרביים', 'לפני שנועלים נעליים מכסים את כפות הרגליים.'],
      ['belt', 'חגורה', 'המכנסיים רחבים מדי. מה נהדק סביב המותניים?'],
    ],
  },
  nature: {
    title: 'יומן הטבע', example: 'ביומן כתוב flower. ליד המילה מצויר פרח.',
    explanation: 'מחפשות את הפרט בתיאור שמזהה את מה שראינו.',
    rows: [
      ['leaf', 'עלה', 'משהו ירוק ודק נשר מענף העץ.'],
      ['seed', 'זרע', 'נטמון אותו באדמה ונשקה עד שיציץ ממנו נבט.'],
      ['shell', 'צדף', 'על החוף מצאנו בית קשיח וריק של רכיכה.'],
      ['feather', 'נוצה', 'הציפור עפה והשאירה על השביל חלק קל מכנפה.'],
      ['cloud', 'ענן', 'כתם לבן מטיל צל ממעל וממנו עשוי לרדת גשם.'],
      ['nest', 'קן', 'בין הענפים מצאנו בית שבנתה ציפור לגוזלים.'],
    ],
  },
};

const messages = {
  actions: {
    title: 'פועלים לפי הוראה', example: 'Read the map פירושו קראי את המפה.',
    explanation: 'המילה הראשונה בהוראה מספרת מה לעשות.',
    rows: [
      ['open', 'לפתוח', 'Open the box.', 'לפתוח את הקופסה', 'The box is closed. Please open it.', 'לפתוח את הקופסה הסגורה'],
      ['close', 'לסגור', 'Close the door.', 'לסגור את הדלת', 'Cold air is coming in. Close the door.', 'לסגור את הדלת כדי לעצור את הרוח'],
      ['count', 'לספור', 'Count the stars.', 'לספור את הכוכבים', 'How many stars can you see? Count them.', 'לספור כמה כוכבים רואים'],
      ['draw', 'לצייר', 'Draw the moon.', 'לצייר את הירח', 'We have paper and a pencil. Draw the moon.', 'להכין ציור של הירח'],
      ['wash', 'לשטוף', 'Wash the cup.', 'לשטוף את הספל', 'The cup is dirty. Wash it before lunch.', 'לנקות את הספל לקראת הארוחה'],
      ['find', 'למצוא', 'Find the map.', 'למצוא את המפה', 'Where is our map? Please find it.', 'לחפש את המפה שנעלמה'],
    ],
  },
  position: {
    title: 'מוצאים את המקום', example: 'The coat is on the chair. המילה on אומרת שהמעיל על הכיסא.',
    explanation: 'מאתרות את מילת המקום ואת העצם שאחריה.',
    rows: [
      ['under', 'מתחת', 'Look under the desk.', 'מתחת לשולחן הכתיבה', 'The key fell. It is under the desk.', 'לחפש את המפתח מתחת לשולחן'],
      ['behind', 'מאחורי', 'Look behind the box.', 'מאחורי הקופסה', 'Walk around the box. The bag is behind it.', 'לחפש את התיק מאחורי הקופסה'],
      ['inside', 'בפנים', 'Look inside the bag.', 'בתוך התיק', 'Open the bag. The map is inside.', 'להוציא את המפה מתוך התיק'],
      ['between', 'בין', 'Look between the chairs.', 'בין הכיסאות', 'There are two chairs. The book is between them.', 'לבדוק ברווח שבין שני הכיסאות'],
      ['above', 'מעל', 'Look above the door.', 'מעל הדלת', 'Raise your eyes. The sign is above the door.', 'להביט בשלט שמעל הדלת'],
      ['beside', 'ליד', 'Look beside the tree.', 'ליד העץ', 'Walk to the tree. The bike is beside it.', 'לגשת לאופניים שליד העץ'],
    ],
  },
};
function bank(groups, make) {
  const items = [];
  const guides = {};
  for (const [family, { rows, ...guide }] of Object.entries(groups)) {
    guides[family] = guide;
    for (const [i, row] of rows.entries()) {
      for (const level of [1, 2, 3]) {
        const task = make(row, level);
        const choices = [0, 1, 3, 5].map(offset => make(rows[(i + offset) % rows.length], level).solution);
        const item = { id: row[0] + '-' + level, scene: row[0], family, level, ...task, choices,
          lesson: { title: guide.title, example: row[0] + ' — ' + row[1],
            explanation: row.length === 6 ? guide.explanation : row[2] },
          answer: 0, explanation: task.explanation || (row[0] + ' פירושו ' + row[1] + '.') };
        items.push(item);
        if (level === 1) {
          const vocabulary = row.length === 3;
          items.push({ ...item, id: row[0] + '-message', transfer: true,
            context: vocabulary ? 'Find the ' + row[0] + '.' : row[2],
            prompt: vocabulary ? 'איזה פריט מבקשים שתמצאי?' : 'מה פירוש ההודעה מגשר הפיקוד?',
            choices: choices.map((meaning, j) => vocabulary ? meaning : rows[(i + [0, 1, 3, 5][j]) % rows.length][3]),
            explanation: vocabulary ? 'פיפ ביקש למצוא ' + row[1] + '.' : row[2] + ' — ' + row[3] + '.',
          });
        }
      }
    }
  }
  return { items, guides };
}
export const words = bank(cargo, ([word, meaning, clue], level) => {
  if (level === 1) return { context: 'על התווית כתוב ' + word + '.', prompt: 'מה מסמנת התווית?',
    solution: meaning, hint: 'אמרי את המילה בקול וחשבי על הציוד מהמשפחה הזאת.' };
  if (level === 2) return { context: 'ברשימה בעברית מופיעה המילה ״' + meaning + '״.',
    prompt: 'איזו תווית באנגלית מתאימה?', solution: word, hint: 'דמייני את הפריט וחפשי את שמו באנגלית.' };
  return { context: clue, prompt: 'איזו מילה באנגלית מתאימה לתיאור?', solution: word,
    hint: 'תני לפריט שם בעברית לפני שתבחרי את התווית.' };
});
export const radio = bank(messages, (row, level) => ({
  context: row[2 * (level - 1)], solution: row[2 * level - 1],
  prompt: level === 1 ? 'מה פירוש המילה שקלטנו?' : 'מה מבקשים מאיתנו בהודעה?',
  hint: level === 1 ? 'היעזרי בדוגמה מהמשפחה של המילה.' : 'קראי שוב וחפשי מילה שאת כבר מכירה מתוך ההודעה.',
  explanation: row[2 * (level - 1)] + ' — ' + row[2 * level - 1] + '.',
}));
