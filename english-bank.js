// Each row pairs a word with a new context for transfer. Distractors stay in the same family.
const cargo = {
  schoolbag: {
    title: 'מה שכחנו בתיק?',
    example: 'זוכרת מה צריך לשיעור חשבון? מחברת היא notebook. כשאת רואה note בתוך המילה, חשבי על פתק שכתבת.',
    explanation: 'דמייני שאת פותחת את הקלמר. מה עושים בכל אחד מהחפצים?',
    rows: [
      ['eraser', 'מחק', 'כתבת בעיפרון יום שלישי במקום יום שני. במה תשתמשי כדי לתקן?'],
      ['glue', 'דבק', 'גזרת תמונות לעיתון הכיתה. מה יחבר אותן לדף?'],
      ['sharpener', 'מחדד', 'חוד העיפרון נשבר באמצע הציור. מה יכין לו חוד חדש?'],
      ['folder', 'תיקייה', 'יש לך שישה דפי עבודה נפרדים. במה תתייקי אותם יחד?'],
      ['bookmark', 'סימנייה', 'הצלצול קטע את הסיפור בדיוק במתח. מה תשאירי בין הדפים כדי לחזור לאותו מקום?'],
      ['calculator', 'מחשבון', 'על איזה מכשיר קטן יש מקשים עם מספרים ועם סימן שווה?'],
    ],
    inquiry: {
      context: 'נועה ראתה בשלט את המילים book ו־mark, ספר וסימן. אחר כך מצאה בקשה: Put a bookmark on page ten.',
      prompt: 'איך שתי המילים עוזרות להבין את הבקשה?',
      choices: ['לסמן מקום בספר', 'להחזיר ספר למדף', 'לבחור שם לספר', 'לקרוא עשרה ספרים'],
      answer: 0,
      explanation: 'שתי המילים מתחברות למילה חדשה, bookmark. סימנייה שומרת לנו מקום בספר.',
      hint: 'חברי את שתי המשמעויות, ספר וסימן, למילה אחת. לאיזו פעולה היא מתאימה?',
    },
  },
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
  places: {
    title: 'קוראות שלטים בתחנה',
    example: 'בשלט שליד המדפים כתוב shop. בחנות קונים ציוד.',
    explanation: 'מדמיינות מה הצוות צריך לעשות ומחפשות את שם המקום שבו אפשר לעשות זאת.',
    rows: [
      ['library', 'ספרייה', 'הצוות רוצה לשאול ספרי סיפורים ולהחזיר אותם בתום המסע. לאן ניגש?'],
      ['kitchen', 'מטבח', 'פיפ רוצה לאפות לחם וצריך חדר עם תנור, כיור ומשטח להכנת הבצק.'],
      ['garden', 'גינה', 'בידינו זרעים ומשפך. באיזה מקום נשקה את הערוגות?'],
      ['stage', 'במה', 'הווילון עומד להיפתח. איפה יעמדו השחקניות כדי שכל הקהל יראה אותן?'],
      ['clinic', 'מרפאה', 'הטייסת הגיעה לתור שקבעה אצל הרופאה. איזה שלט היא מחפשת?'],
      ['workshop', 'בית מלאכה', 'הצוות בונה מדף מעץ וזקוק לשולחן עבודה, מסור ומלחציים.'],
    ],
  },
  stargazing: {
    title: 'ציוד לתצפית לילה',
    example: 'על הכיסא כתוב chair. זה המקום שבו נשב בזמן התצפית.',
    explanation: 'לכל פריט תפקיד בתצפית. מקשרות בין המילה באנגלית לבין הדרך שבה משתמשים בפריט.',
    rows: [
      ['telescope', 'טלסקופ', 'אנחנו רוצות לראות מכתשים רחוקים על הירח דרך עינית ועדשה.'],
      ['notebook', 'מחברת', 'חיפשנו דפים כרוכים וריקים כדי לתעד את התצפיות במילים ובציורים.'],
      ['blanket', 'שמיכה', 'קר בחוץ בזמן התצפית. פיפ רוצה להתכסות בכיסוי בד גדול וחמים.'],
      ['torch', 'פנס', 'בדרך חזרה חשוך. נרצה להאיר את השביל במכשיר קטן שמחזיקים ביד.'],
      ['compass', 'מצפן', 'לפני שמסמנים כוכב על המפה צריך לגלות איפה הצפון. המחט המגנטית תעזור.'],
      ['tripod', 'חצובה', 'המצלמה זזה בתצפית הארוכה. לאיזה מעמד בעל שלוש רגליים נחבר אותה?'],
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
  questions: {
    title: 'מה שואלים בקשר?',
    example: 'Who sent the map? מחפשים שם של מישהי או מישהו. נוכל לענות Pip.',
    explanation: 'מילת השאלה רומזת איזה מידע חסר. מקום, זמן, סיבה ואדם דורשים תשובות שונות.',
    rows: [
      ['where', 'איפה', 'Where is the bag?', 'מבקשים את מקום התיק', 'Where is our flag? Is it by the door?', 'לספר היכן הדגל נמצא'],
      ['when', 'מתי', 'When does the show start?', 'מבקשים את זמן תחילת ההצגה', 'When does the bus leave? We need a time.', 'למסור את שעת היציאה'],
      ['who', 'מי', 'Who has the key?', 'מבקשים לזהות את מי שמחזיק במפתח', 'Who drew this map? We want to thank them.', 'למצוא את שם מי שצייר את המפה'],
      ['why', 'למה', 'Why did we stop?', 'מבקשים את הסיבה לעצירה', 'Why is the light off? Tell us the reason.', 'להסביר מדוע האור כבוי'],
      ['how many', 'כמה פריטים', 'How many cups are on the table?', 'מבקשים את מספר הספלים', 'How many boats came back? Count them for the log.', 'לספור סירות ולמסור מספר'],
      ['which', 'איזו מבין האפשרויות', 'Which box is yours, the red one or the blue one?', 'מבקשים לבחור בין הקופסה האדומה לכחולה', 'Which path did you take, the short one or the long one?', 'לציין איזה משני השבילים נבחר'],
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
        const offered = [0, 1, 3, 5].map(offset => rows[(i + offset) % rows.length]);
        const choices = offered.map(other => make(other, level).solution);
        // A wrong pick still teaches the word or the message it belongs to.
        const vocabulary = row.length === 3;
        const teach = (other, step) => vocabulary
          ? (step === 1 ? 'המילה באנגלית ל״' + other[1] + '״ היא ' + other[0] + '.' : other[0] + ' פירושו ' + other[1] + '.')
          : step === 1 ? 'המילה באנגלית ל״' + other[1] + '״ היא ' + other[0] + '.'
            : 'זה מתאים להודעה אחרת: ' + other[2 * (step - 1)];
        const reasons = step => offered.map((other, j) => j ? teach(other, step) : '');
        const item = { id: row[0] + '-' + level, scene: row[0], family, level, ...task, choices,
          lesson: { title: guide.title, example: row[0] + ' — ' + row[1],
            explanation: row.length === 6 ? guide.explanation : row[2] },
          choiceHints: reasons(level),
          // Only single words have a pronunciation clip.
          ...((vocabulary || level === 1) && row[0] !== 'how many' && { say: row[0] }),
          answer: 0, explanation: task.explanation || (row[0] + ' פירושו ' + row[1] + '.') };
        items.push(item);
        if (level === 1) {
          items.push({ ...item, id: row[0] + '-message', transfer: true,
            choiceHints: reasons(vocabulary ? 1 : 2),
            say: vocabulary ? row[0] : undefined,
            hint: vocabulary ? item.hint : make(row, 2).hint,
            context: vocabulary ? 'Find the ' + row[0] + '.' : row[2],
            prompt: vocabulary ? (family === 'places' ? 'איזה מקום מבקשים שתמצאי?' : 'איזה פריט מבקשים שתמצאי?') : 'מה פירוש ההודעה מגשר הפיקוד?',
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
    solution: meaning, hint: 'המילה מתאימה לסיפור הזה: ' + clue };
  if (level === 2) return { context: 'ברשימה בעברית מופיעה המילה ״' + meaning + '״.',
    prompt: 'איזו תווית באנגלית מתאימה?', solution: word, hint: 'המילה באנגלית מתחילה באות ' + word[0] + '.' };
  return { context: clue, prompt: 'איזו מילה באנגלית מתאימה לתיאור?', solution: word,
    hint: 'בעברית זה ' + meaning + '. איך אומרים את זה באנגלית?' };
});
export const radio = bank(messages, (row, level) => ({
  context: row[2 * (level - 1)], solution: row[2 * level - 1],
  prompt: level === 1 ? 'מה פירוש המילה שקלטנו?' : 'מה מבקשים מאיתנו בהודעה?',
  hint: level === 1 ? 'הנה המילה בתוך משפט: ' + row[2] : 'חפשי בהודעה את ' + row[0] + '. הפירוש הוא ״' + row[1] + '״.',
  explanation: row[2 * (level - 1)] + ' — ' + row[2 * level - 1] + '.',
}));

// Keep the same communicative need across three different exchanges. A response
// must fit the question even when the speaker changes the words she uses.
radio.guides.conversation = {
  title: 'מה עונים לחברה?',
  example: 'Is this your pencil? מישהי רוצה לדעת אם העיפרון שלך. אפשר לענות Yes, it is. כלומר כן, הוא שלי.',
  explanation: 'נסי לדמיין מה החברה תעשה כשתשמע את התשובה. האם עכשיו יש לה את המידע שחיפשה?',
  inquiry: {
    context: 'מאיה שאלה Can I sit here? וחברה ענתה Sorry, this seat is taken.',
    prompt: 'מה למדה מאיה מהתשובה?',
    choices: ['איך קוראים לחברה', 'שהמקום כבר תפוס', 'מתי מתחיל השיעור', 'שהכיסא נשבר'],
    answer: 1,
    explanation: 'המילה seat פירושה מקום ישיבה. כשאומרים על כיסא שהוא taken, מישהו כבר תפס אותו.',
    hint: 'התשובה מתחילה ב־Sorry. מה זה אומר על הבקשה לשבת?',
  },
};
const conversations = [
  {
    id:'lend', clue:'בקשה לשאול חפץ לזמן קצר', when:'כשמבקשים לשאול חפץ', hint:'חשבי אם החברה מבקשת מידע או צריכה שתיתני לה משהו.',
    turns:[
      ['Can I borrow a pen?', 'Sure, here you go.', 'היא רוצה לשאול עט. הנה, קחי, היא תשובה שמלווה מסירה.'],
      ['Could you lend me your ruler?', 'Yes, give it back after class.', 'ביקשו ממך להשאיל סרגל. את מסכימה ומבקשת אותו בחזרה אחרי השיעור.'],
      ['I left my crayons at home. May I use yours?', 'Of course. Pick a color.', 'הצבעים נשכחו בבית. את מציעה לחברה לבחור צבע משלך.'],
    ],
  },
  {
    id:'directions', clue:'חיפוש מקום', when:'כשמחפשים מקום', hint:'דמייני חברה שעומדת במסדרון ומנסה למצוא משהו.',
    turns:[
      ['Where is the library?', 'Next to the office.', 'שאלו איפה הספרייה. היא ליד המזכירות.'],
      ['How do I get to the gym?', 'Go straight and turn left.', 'החברה מחפשת דרך לאולם הספורט. המשיכי ישר ופני שמאלה.'],
      ['I can’t find the art room. Which way should I go?', 'Up the stairs, then right.', 'היא מחפשת את חדר האמנות. עלי במדרגות ואחר כך פני ימינה.'],
    ],
  },
  {
    id:'time', clue:'בירור שעה', when:'כששואלים מתי', hint:'בדקי אם התשובה תעזור לחברה לדעת מתי להגיע.',
    turns:[
      ['What time is lunch?', 'At twelve.', 'שאלו באיזו שעה אוכלים. התשובה היא בשתים עשרה.'],
      ['When does practice start?', 'At half past four.', 'מתי מתחיל האימון? חצי שעה אחרי ארבע, כלומר בארבע וחצי.'],
      ['I missed the first bus. When is the next one?', 'In ten minutes.', 'היא פספסה את האוטובוס. האוטובוס הבא יגיע בעוד עשר דקות.'],
    ],
  },
  {
    id:'choose', clue:'בחירה בין שתי אפשרויות', when:'כשבוחרים בין שתי אפשרויות', hint:'חפשי שתי אפשרויות ובדקי איזו מהן מופיעה בתשובה.',
    turns:[
      ['Tea or water?', 'Water, please.', 'הציעו שתי אפשרויות לשתייה. בחרת במים והוספת בבקשה.'],
      ['Would you like an apple or a pear?', 'An apple sounds good.', 'הציעו תפוח או אגס. הביטוי sounds good מראה שתפוח מוצא חן בעינייך.'],
      ['We have time for one game. Would you rather play cards or chess?', 'Let’s play chess.', 'יש זמן למשחק אחד. הציעו קלפים או שחמט ואת בוחרת בשחמט.'],
    ],
  },
  {
    id:'count', clue:'בירור כמות', when:'כששואלים כמה', hint:'בדקי אם ביקשו ממך לספור.',
    turns:[
      ['How many sisters do you have?', 'Two sisters.', 'שאלו כמה אחיות יש לך. התשובה היא שתי אחיות.'],
      ['How many tickets do we need?', 'Three, one for each of us.', 'ביקשו את מספר הכרטיסים הדרוש. שלושה כרטיסים, אחד לכל אחת.'],
      ['There are six of us and only four chairs. How many more do we need?', 'Two more chairs.', 'יש שש חברות וארבעה כיסאות. המילה more מכוונת לשני הכיסאות החסרים.'],
    ],
  },
  {
    id:'reason', clue:'בקשה להסבר', when:'כשמבקשים סיבה', hint:'חפשי בתשובה סיבה למשהו שקרה.',
    turns:[
      ['Why are you wet?', 'Because it’s raining.', 'שאלו למה את רטובה. כי יורד גשם.'],
      ['Why are we whispering?', 'The baby is asleep.', 'שאלו למה לוחשות. התינוק ישן. אפשר לתת סיבה גם בלי המילה because.'],
      ['What made you run all the way to school?', 'I thought I was late.', 'כששואלים What made you run רוצים לדעת למה רצת. חשבתי שאני מאחרת, ולכן רצתי עד בית הספר.'],
    ],
  },
];
for (const [index, scene] of conversations.entries()) {
  for (const [step, [context, reply, explanation]] of scene.turns.entries()) {
    const offered = [0, 1, 2, 4].map(offset => conversations[(index + offset) % conversations.length]);
    const choices = offered.map(other => other.turns[step][1]);
    radio.items.push({
      id:'dialog-' + scene.id + '-' + (step + 1), scene:'dialog-' + scene.id,
      family:'conversation', level:step + 1, context, prompt:'איזו תשובה מתאימה לשיחה?',
      choices, answer:choices.indexOf(reply), explanation, hint:scene.hint,
      choiceHints: offered.map(other => other === scene ? '' : 'התשובה הזאת מתאימה ' + other.when + '. בדקי מה שאלו כאן.'),
      lesson:{...radio.guides.conversation, title:scene.clue},
    });
  }
}

// The four plans refer to the same two actions so recognizing a noun alone cannot solve the order.
const commandPairs = [
  ['map', 'Fold the map', 'לקפל את המפה', 'Close the bag', 'לסגור את התיק'],
  ['camera', 'Clean the lens', 'לנקות את העדשה', 'Take a photo', 'לצלם תמונה'],
  ['garden', 'Plant the seed', 'לטמון את הזרע', 'Water the soil', 'להשקות את האדמה'],
  ['letter', 'Write your name', 'לכתוב את שמך', 'Send the letter', 'לשלוח את המכתב'],
  ['tent', 'Open the tent', 'לפתוח את האוהל', 'Unroll the mat', 'לפרוש את המחצלת'],
  ['cup', 'Fill the cup', 'למלא את הספל', 'Ring the bell', 'לצלצל בפעמון'],
];
radio.guides.sequence = {
  title: 'שתי הוראות לפי הסדר',
  example: 'First count the stars. Then draw the moon. תחילה סופרים כוכבים ואחר כך מציירים את הירח.',
  explanation: 'המילים first ו־then מסמנות את הפעולה הראשונה והבאה אחריה. המילה before אומרת ״לפני״ ומחברת שתי פעולות במשפט אחד.',
};
for (const [i, [scene, actionA, labelA, actionB, labelB]] of commandPairs.entries()) {
  const order = (first, second) => first + ', ואז ' + second;
  const plans = [order(labelA, labelB), order(labelB, labelA), 'רק ' + labelA, 'רק ' + labelB];
  for (const level of [1, 2, 3]) {
    // Alternate the requested order independently of the grammar or displayed button positions.
    const reverse = (i + level) % 2 === 0;
    const [first, second] = reverse ? [actionB, actionA] : [actionA, actionB];
    const context = level === 1 ? 'First, ' + first.toLowerCase() + '. Then, ' + second.toLowerCase() + '.' :
      level === 2 ? 'Before you ' + second.toLowerCase() + ', ' + first.toLowerCase() + '.' :
        'Do both jobs. ' + second + ', but only after you ' + first.toLowerCase() + '.';
    const pattern = ['first מסמן מה עושים תחילה, ו־then מסמן מה עושים אחר כך.',
      'המילה before מציינת מה צריך לקרות לפני הפעולה שמופיעה אחריה.',
      'הביטוי only after אומר שמותר לבצע את הפעולה הראשונה במשפט רק אחרי הפעולה שבסופו.'][level - 1];
    const answer = Number(reverse);
    const choiceHints = plans.map((_, j) => j === answer ? '' : j < 2
      ? 'אלה הפעולות הנכונות. בדקי איזו מהן קורית קודם.' : 'בהודעה יש שתי פעולות. כאן יש רק אחת.');
    radio.items.push({
      id: 'sequence-' + scene + '-' + level, family: 'sequence', scene: 'sequence-' + scene, level,
      context, prompt: 'איזו תוכנית מבצעת את כל ההודעה לפי הסדר?', choices: plans, answer, choiceHints,
      hint: pattern, explanation: pattern + ' לכן הסדר כאן הוא ' + plans[answer] + '.',
    });
  }
}

words.guides.places.inquiry = {
  context: 'פיפ מחזיק ספר בידו. פתק אחד אומר Take the book to the library. פתק שני אומר Take the book from the library.',
  prompt: 'לפי איזה פתק פיפ צריך להביא את הספר אל הספרייה?',
  choices: ['לפי הפתק הראשון', 'לפי הפתק השני', 'לפי שני הפתקים', 'לפי אף פתק'], answer: 0,
  explanation: 'בשני הפתקים מופיעה library. המילה to מכוונת אל הספרייה, ו־from אומרת שהספר יוצא ממנה.',
  hint: 'השווי בין שני הפתקים. רק מילה אחת בהם שונה.',
};
words.guides.stargazing.inquiry = {
  context: 'בלילה פיפ מבקש Bring the tripod for the telescope. מבין שתי המילים החדשות, telescope הוא הטלסקופ ו־tripod היא החצובה.',
  prompt: 'מה בדיוק מבקש פיפ להביא?',
  choices: ['את הטלסקופ בשביל החצובה', 'את החצובה בשביל הטלסקופ', 'רק את העינית', 'את כל ציוד התצפית'], answer: 1,
  explanation: 'אחרי Bring מופיע הפריט המבוקש, the tripod. ההמשך for the telescope מסביר בשביל מה צריך אותו.',
  hint: 'בדקי איזו מילה מופיעה מיד אחרי Bring the בהודעה.',
};
radio.guides.questions.inquiry = {
  context: 'פיפ ענה At noon, כלומר בצהריים. שתי שאלות נקלטו בקשר, אבל רק אחת ביקשה זמן.',
  prompt: 'לאיזו שאלה מתאימה התשובה שלו?',
  choices: ['Who opened the door?', 'Where is the door?', 'When did the door open?', 'Why is the door open?'], answer: 2,
  explanation: 'When מבקשת זמן, ולכן ״בצהריים״ עונה עליה. על שאלה שמתחילה ב־Where עונים בתיאור מקום.',
  hint: 'המילה ״בצהריים״ אומרת מתי זה קרה. איזו מילת שאלה באנגלית שואלת על זמן?',
};
radio.guides.sequence.inquiry = {
  context: 'לומה אמרה Before you draw the moon, count the stars. פיפ טוען שהציור קודם כי המילה draw מופיעה קודם.',
  prompt: 'איזו הוראה שומרת על הסדר של לומה?',
  choices: ['First draw, then count.', 'Draw and count at the same time.', 'Only draw the moon.', 'First count, then draw.'], answer: 3,
  explanation: 'המשפט מתחיל ב־Before you draw, כלומר לפני הציור. הפעולה שצריך לבצע לפניו היא הספירה.',
  hint: 'המילה Before פירושה לפני. מה לומה מבקשת לעשות לפני הציור?',
};
