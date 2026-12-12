// Each district is a walk with four stops. The recorded encounter teaches the
// word in context. A different sentence checks whether it transfers elsewhere.
export const districts = [
  {id:'school', title:'יום בבית הספר', pins:[[79,72],[78,25],[23,70],[22,24]]},
  {id:'coast', title:'בדרך אל הים', pins:[[81,64],[74,24],[22,24],[22,70]]},
  {id:'hill', title:'מגלות את העיר', pins:[[77,69],[76,24],[21,64],[26,19]]},
];

export const cityStops = [
  {id:'gate', title:'בשער', intro:'תלמידה חדשה מחפשת את הכיתה. איך מקבלים את פניה?', words:['hello','name','welcome']},
  {id:'class', title:'בכיתה', intro:'יש דף חלק וצריך לצייר כביש ישר. איך תבקשי סרגל מחברה?', words:['pencil','ruler','borrow']},
  {id:'lunch', title:'בהפסקה', intro:'הגיע הזמן לאכול בחצר. מה אפשר להציע למי שיושבת לידך?', words:['water','apple','share']},
  {id:'library', title:'בספרייה', intro:'פיפ מחפש ספר על לווייתנים. איפה הספרנית מציעה לחפש?', words:['quiet','book','shelf']},
  {id:'bus', title:'בתחנה', intro:'האוטובוס מגיע. פיפ צריך למצוא את הקו הנכון ולהציג כרטיס.', words:['bus','wait','ticket']},
  {id:'park', title:'בפארק', intro:'איך מגיעים לעץ התפוזים? עקבי אחרי ההוראות בדרך מעל הבריכה.', words:['bridge','left','right']},
  {id:'market', title:'בשוק', intro:'מצאת מטבע בכיס. איך מבררים כמה עולה אגס?', words:['price','coin','buy']},
  {id:'beach', title:'בחוף', intro:'מי מחק את השם של פיפ מהחול? ומה הוא מבקש כדי להתייבש?', words:['sand','wave','towel']},
  {id:'garden', title:'בגינה', intro:'הכיתה מנסה להנביט שעועית. איך תסבירי מה צריך לשים בעציץ?', words:['soil','seed','grow']},
  {id:'lab', title:'במעבדה', intro:'שני כדורים עומדים ליפול. מה נוכל לנחש, למדוד ולהשוות?', words:['predict','measure','compare']},
  {id:'theater', title:'בתיאטרון', intro:'ההופעה מתחילה בעוד רגע. מי עומדת על הבמה ומי יושב באולם?', words:['stage','curtain','audience']},
  {id:'stars', title:'במצפה', intro:'באיזה מכשיר אפשר לראות את הטבעות של שבתאי?', words:['moon','planet','telescope']},
];

// [headword, recorded line, gloss, listening interpretation, cloze, gloss, foils, clue]
export const cityPhrases = Object.fromEntries([
  ["hello", "Hello! Are you new here?", "שלום! את חדשה כאן?", "פיפ שואל אם את חדשה כאן",
    "I meet my new neighbor and say ____!", "אני פוגשת את השכנה החדשה ואומרת שלום!", ["goodbye","thanks","sorry"], "כשנפגשים מברכים. כשנפרדים אומרים goodbye."],
  ["name", "My name is Pip. What is your name?", "קוראים לי פיפ. איך קוראים לך?", "פיפ שואל לשמך",
    "Please write your ____ here so I know who drew this.", "כתבי כאן את שמך כדי שאדע מי ציירה את זה.", ["color","book","bag"], "כדי לדעת מי ציירה, מחפשים חתימה עם שם."],
  ["welcome", "Welcome to our school!", "ברוכה הבאה לבית הספר שלנו!", "פיפ מקבל אותך לבית הספר",
    "A sign for new pupils says, “____ to our class!”", "בשלט לתלמידות החדשות כתוב ״ברוכות הבאות לכיתה שלנו!״", ["happy","please","sorry"], "אחרי ברכת קבלת הפנים בא המקום שאליו הגעת."],
  ["pencil", "Can I have a pencil, please?", "אפשר לקבל עיפרון בבקשה?", "פיפ מבקש כלי כתיבה",
    "I sharpen my ____ before I draw.", "אני מחדדת את העיפרון לפני שאני מציירת.", ["ruler","book","bag"], "הפעולה sharpen פירושה לחדד. היא רומזת איזה כלי צריך."],
  ["ruler", "I need a ruler to draw a straight line.", "אני צריך סרגל כדי לצייר קו ישר.", "פיפ רוצה לצייר קו ישר",
    "My ____ has marks for each centimeter.", "בסרגל שלי יש סימונים לכל סנטימטר.", ["apple","eraser","scissors"], "הסימונים שמראים את האורך הם הרמז כאן."],
  ["borrow", "May I borrow your ruler until lunch?", "אפשר לשאול את הסרגל שלך עד ארוחת הצהריים?", "פיפ מבקש לשאול סרגל לזמן קצר",
    "Can I ____ your pen? I will give it back soon.", "אפשר לשאול את העט שלך? אחזיר אותו בקרוב.", ["lend","keep","sell"], "מי שמקבלת בהשאלה אומרת borrow. מי שנותנת בהשאלה אומרת lend."],
  ["water", "May I have some water?", "אפשר לקבל קצת מים?", "פיפ מבקש משהו לשתות",
    "I fill my bottle with ____ at the drinking fountain.", "אני ממלאת את הבקבוק במים בברזייה.", ["sand","bread","soup"], "המקום שבו ממלאים את הבקבוק עוזר לבחור את המילה."],
  ["apple", "Would you like an apple?", "תרצי תפוח?", "פיפ מציע פרי",
    "I bite into a red ____ and find seeds inside.", "אני נוגסת בתפוח אדום ומוצאת בתוכו זרעים.", ["egg","carrot","sandwich"], "פרי אדום עם זרעים בפנים מתאים לתיאור."],
  ["share", "Let’s share my sandwich.", "בואי נחלוק את הכריך שלי.", "פיפ מציע להתחלק בכריך",
    "We ____ our cake. Half for you, half for me.", "אנחנו חולקות את העוגה. חצי לך, חצי לי.", ["hide","weigh","drop"], "לכל אחת יש חלק מאותה עוגה."],
  ["quiet", "Please be quiet in the library.", "שמרו בבקשה על שקט בספרייה.", "פיפ מבקש להנמיך את הקול",
    "The baby is sleeping. Please be ____.", "התינוק ישן. שמרו בבקשה על שקט.", ["loud","funny","fast"], "תינוק ישן הוא רמז לעוצמת הקול המתאימה."],
  ["book", "I am looking for a book about whales.", "אני מחפש ספר על לווייתנים.", "פיפ רוצה לקרוא על חיות ים",
    "I turn the last page and close my ____.", "אני הופכת את העמוד האחרון וסוגרת את הספר.", ["window","clock","shoe"], "המילה page היא עמוד. מה מחזיקים כשקוראים עמודים?"],
  ["shelf", "It is on the top shelf.", "הוא על המדף העליון.", "פיפ מכוון אותך לחפש למעלה",
    "The books stand in a row on the wooden ____.", "הספרים עומדים בשורה על מדף העץ.", ["pillow","wall","pencil"], "על הלוח האופקי שבספרייה אפשר להעמיד ספרים."],
  ["bus", "Which bus goes to the park?", "איזה אוטובוס מגיע לפארק?", "פיפ בודק באיזה קו לנסוע",
    "The school ____ picks us up at our stop every morning.", "אוטובוס בית הספר אוסף אותנו בתחנה בכל בוקר.", ["bike","pool","boat"], "המילה stop מציינת כאן את תחנת האיסוף."],
  ["wait", "Let’s wait here for the number six.", "בואי נחכה כאן לקו שש.", "פיפ מציע להישאר עד שקו שש יגיע",
    "The doors are still closed. Let’s ____ until they open.", "הדלתות עדיין סגורות. נחכה עד שהן ייפתחו.", ["sell","sleep","finish"], "המילה until פירושה ״עד ש…״. בינתיים מחכים."],
  ["ticket", "Here is my ticket.", "הנה הכרטיס שלי.", "פיפ מראה את אישור הנסיעה",
    "At the cinema I check my seat number on my ____.", "בקולנוע אני בודקת את מספר המושב בכרטיס שלי.", ["coat","coin","pencil"], "אותה מילה מתאימה לכרטיס נסיעה ולכרטיס כניסה."],
  ["bridge", "Cross the bridge over the pond.", "חצי את הגשר שמעל הבריכה.", "פיפ שולח אותך מעל המים",
    "We walk over the river on a wooden ____.", "אנחנו הולכות על גשר עץ מעל הנהר.", ["hill","tunnel","bench"], "המילה over רומזת שעוברים מעל הנהר."],
  ["left", "Turn left at the fountain.", "פני שמאלה ליד המזרקה.", "במזרקה צריך לפנות שמאלה",
    "The arrow points this way ←. Turn ____.", "החץ מצביע שמאלה. פני שמאלה.", ["right","back","around"], "המילה שאחרי turn אומרת לאיזה כיוון לפנות."],
  ["right", "The orange tree is on your right.", "עץ התפוזים מימינך.", "צריך להביט ימינה כדי לראות את העץ",
    "Follow the arrow → and turn ____.", "עקבי אחרי החץ ופני ימינה.", ["left","back","around"], "המילה right מתארת כאן כיוון. בהקשר אחר היא יכולה לציין גם תשובה נכונה."],
  ["price", "What is the price of this pear?", "מה המחיר של האגס הזה?", "פיפ שואל כמה עולה האגס",
    "The sign says five shekels. That is the ____ of the bread.", "בשלט כתוב חמישה שקלים. זה המחיר של הלחם.", ["weight","color","shape"], "שקלים מודדים מחיר. קילוגרמים מודדים מסה."],
  ["coin", "I found a shiny coin in my pocket.", "מצאתי מטבע מבריק בכיס.", "פיפ מצא כסף בכיסו",
    "I put a round metal ____ in my piggy bank.", "שמתי מטבע מתכת עגול בקופת החיסכון.", ["bill","key","leaf"], "עיגול ממתכת שמתאים לקופת חיסכון הוא מטבע."],
  ["buy", "I would like to buy two peaches.", "אני רוצה לקנות שני אפרסקים.", "פיפ רוצה לרכוש פירות",
    "I pay the baker to ____ a loaf of bread.", "אני משלמת לאופה כדי לקנות כיכר לחם.", ["borrow","sell","hide"], "מי שמשלמת היא הקונה. האופה מוכר."],
  ["sand", "I can write my name in the sand.", "אני יכול לכתוב את שמי בחול.", "פיפ כותב את שמו על החוף",
    "We fill a bucket with ____ to build a castle on the beach.", "אנחנו ממלאות דלי בחול כדי לבנות ארמון בחוף.", ["milk","glass","clouds"], "מהחומר הגרגירי שעל החוף אפשר לבנות ארמון."],
  ["wave", "Here comes a big wave!", "הנה בא גל גדול!", "פיפ מזהה תנועה של הים",
    "A ____ rolls onto the beach and washes away my footprints.", "גל מגיע לחוף ומוחק את עקבותיי.", ["rock","shadow","boat"], "מי הים עולים על החול וחוזרים. מכאן אפשר להבין מה מחק את העקבות."],
  ["towel", "Can you pass me my towel?", "תוכלי להעביר לי את המגבת?", "פיפ רוצה להתנגב",
    "After my shower, I dry my hair with a ____.", "אחרי המקלחת אני מייבשת את השיער במגבת.", ["comb","shoe","bottle"], "הפועל dry אומר לייבש. לשם כך צריך בד שסופג מים."],
  ["soil", "Fill the pot with soil.", "מלאי את העציץ באדמה.", "צריך למלא את העציץ באדמה",
    "The roots take in water from the ____ around them.", "השורשים קולטים מים מהאדמה שסביבם.", ["air","leaves","flowers"], "השורשים נמצאים מתחת לפני הקרקע."],
  ["seed", "Plant one seed in each pot.", "טמני זרע אחד בכל עציץ.", "צריך לשתול זרע אחד בכל עציץ",
    "A tiny ____ can become a tall tree.", "זרע זעיר יכול להפוך לעץ גבוה.", ["stone","coin","raindrop"], "בתוך הזרע מסתתר עובר של צמח."],
  ["grow", "How tall will our beans grow?", "לאיזה גובה יגדלו צמחי השעועית שלנו?", "פיפ תוהה מה יהיה גובה הצמחים",
    "With enough light, these plants ____ taller each week.", "עם מספיק אור הצמחים האלה גדלים לגובה מדי שבוע.", ["shrink","fall","stay"], "המילה taller מראה שהצמח נעשה גבוה יותר."],
  ["predict", "Can you predict which ball will land first?", "תוכלי לחזות איזה כדור ינחת ראשון?", "פיפ מבקש השערה לפני הניסוי",
    "Before the race, we ____ who will win.", "לפני המרוץ אנחנו חוזות מי ינצח.", ["measure","remember","forget"], "המילה before מציינת שעוד לא ראינו את התוצאה."],
  ["measure", "Let’s measure the height of each bounce.", "נמדוד את הגובה של כל קפיצה.", "פיפ מציע לבדוק כמה גבוה הכדור קופץ",
    "I use a tape to ____ the length of the table.", "אני משתמשת בסרט מדידה כדי למדוד את אורך השולחן.", ["guess","change","hide"], "הסרט נותן ערך מספרי במקום ניחוש."],
  ["compare", "Now we can compare our results.", "עכשיו נוכל להשוות את התוצאות שלנו.", "פיפ רוצה לברר מה שונה בין התוצאות",
    "We ____ the two drawings to find five differences.", "אנחנו משוות בין שני הציורים כדי למצוא חמישה הבדלים.", ["mix","erase","fold"], "כדי לזהות הבדלים בודקים שני דברים זה לצד זה."],
  ["stage", "The dancers walk onto the stage.", "הרקדניות עולות על הבמה.", "פיפ מספר איפה הרקדניות מופיעות",
    "The singer stands on the ____ facing the crowd.", "הזמרת עומדת על הבמה ופניה אל הקהל.", ["audience","curtain","ceiling"], "הזמרת צריכה מקום שהקהל יוכל לראות."],
  ["curtain", "The red curtain goes up.", "המסך האדום עולה.", "פיפ רואה את הבד שמסתיר את הבמה מתרומם",
    "When the play ends, the ____ closes and hides the actors.", "כשההצגה נגמרת, המסך נסגר ומסתיר את השחקנים.", ["ticket","stage","audience"], "בתיאטרון הווילון הגדול נקרא גם מסך."],
  ["audience", "The audience starts to clap.", "הקהל מתחיל למחוא כפיים.", "הצופים מגיבים למופע",
    "From the stage I see the ____ sitting in rows.", "מהבמה אני רואה את הקהל יושב בשורות.", ["curtain","spotlight","violin"], "המילה מתארת את כל מי שבאו לצפות או להאזין."],
  ["moon", "The moon looks like a thin smile tonight.", "הירח נראה כמו חיוך דק הלילה.", "פיפ רואה סהר בשמיים",
    "The ____ travels around Earth about once a month.", "הירח מקיף את כדור הארץ בערך פעם בחודש.", ["sun","cloud","rainbow"], "מחזור ההקפה החודשי מאפיין את הירח שלנו."],
  ["planet", "Saturn is a planet with rings.", "שבתאי הוא כוכב לכת עם טבעות.", "פיפ מתאר כוכב לכת עם טבעות",
    "Earth is a ____ that orbits the sun.", "כדור הארץ הוא כוכב לכת המקיף את השמש.", ["star","moon","galaxy"], "השמש היא כוכב. כדור הארץ ושבתאי הם כוכבי לכת."],
  ["telescope", "Look through the telescope to see the rings.", "הביטי דרך הטלסקופ כדי לראות את הטבעות.", "פיפ מציע מכשיר לצפייה מרחוק",
    "We point our ____ at the night sky to see distant stars.", "אנחנו מכוונות את הטלסקופ לשמי הלילה כדי לראות כוכבים רחוקים.", ["microscope","thermometer","ruler"], "מיקרוסקופ עוזר לראות דברים זעירים מקרוב. טלסקופ מאפשר לראות עצמים רחוקים."],
].map(([word, line, lineHe, meaning, gap, translation, foils, clue]) =>
  [word, {line, lineHe, meaning, gap, translation, foils, clue}]));

export const cityStop = id => cityStops.find(stop => stop.id === id);
export function cityScore(state, stop) {
  return stop.words.filter(word => state.words['word-' + word]?.cityProof).length;
}

export function nextCityStop(state) {
  const saved = cityStop(state.run?.visit);
  if (saved) return saved;
  const after = cityStops.findIndex(stop => stop.id === state.last?.visit) + 1;
  const ordered = cityStops.slice(after).concat(cityStops.slice(0,after));
  return ordered.find(stop => cityScore(state,stop) < stop.words.length) || ordered[0];
}

export function prepareVisit(stop, inventory) {
  const words = stop.words.map(name => {
    const source = inventory.find(w => w.id === 'word-' + name);
    const phrase = cityPhrases[name];
    return {id:source.id, en:source.en, he:source.he, band:source.band,
      example:phrase.gap.replace('____',name), exampleHe:phrase.translation,
      dialogue:phrase.line, dialogueHe:phrase.lineHe, meaning:phrase.meaning, clue:phrase.clue, foils:phrase.foils};
  });
  // Interleaving prevents the previous flashcard from answering the next prompt.
  const queue = [];
  for (const [kind, order] of [['flash',[0,1,2]],['listen',[1,2,0]],['context',[2,0,1]],['type',[0,2,1]]]) {
    for (const index of order) queue.push({id:words[index].id,kind});
  }
  return {id:stop.id, words, queue};
}
