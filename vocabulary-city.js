// Each district is a walk with four stops. The recorded encounter teaches the
// word in context. A different sentence checks whether it transfers elsewhere.
export const districts = [
  {id:'school', title:'יום בבית הספר', pins:[[79,72],[78,25],[23,70],[22,24]]},
  {id:'coast', title:'בדרך אל הים', pins:[[81,64],[74,24],[22,24],[22,70]]},
  {id:'hill', title:'מגלות את העיר', pins:[[77,69],[76,24],[21,64],[26,19]]},
  {id:'forest', title:'יום בטבע', pins:[[79,72],[77,24],[22,70],[23,24]]},
  {id:'town', title:'ברחוב הראשי', pins:[[79,72],[77,24],[22,70],[23,24]]},
  {id:'festival', title:'פסטיבל הכישרונות', pins:[[79,72],[77,24],[22,70],[23,24]]},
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
  {id:'camp', title:'במחנה', intro:'איפה האוהל של פיפ? לפני שיוצאים לדרך צריך גם לארוז משהו טעים.', words:['tent','zipper','pack']},
  {id:'trail', title:'בשביל', intro:'השביל מתפצל. מה יוביל אותנו לנהר, המצפן או החיצים?', words:['path','compass','follow']},
  {id:'falls', title:'במפל', intro:'מה משמיע רעש כל כך חזק, ואיך נרטבו לפיפ הגרביים?', words:['waterfall','loud','wet']},
  {id:'campfire', title:'ליד המדורה', intro:'השמש שקעה. מה אפשר לראות ומה אפשר להרגיש ליד המדורה?', words:['dark','light','warm']},
  {id:'bakery', title:'במאפייה', intro:'מה עובר על הלחמניות מרגע שמודדים קמח ועד שהן יוצאות מהתנור?', words:['flour','dough','oven']},
  {id:'clothes', title:'בחנות', intro:'השרוולים לוחצים. איך מבקשים חולצה במידה שמתאימה לך?', words:['size','tight','fit']},
  {id:'post', title:'בדואר', intro:'כרטיס ברכה מחכה לצאת לדרך. מה צריך להוסיף למעטפה?', words:['envelope','address','stamp']},
  {id:'clinic', title:'במרפאה', intro:'הארנבת של פיפ לא קופצת היום. איך מתארים מה מציק לה?', words:['rabbit','paw','rest']},
  {id:'studio', title:'בסטודיו', intro:'יש לנו רק אדום וכחול. איך נצייר שמיים סגולים בשעת השקיעה?', words:['mix','purple','paint']},
  {id:'band', title:'עם הלהקה', intro:'הזמרות כבר על הבמה. איך אפשר להצטרף לקצב בלי כלי נגינה?', words:['drum','rhythm','practice']},
  {id:'court', title:'במגרש', intro:'הכדור בדרך אלייך. מה אומרת חברה שרוצה לקבל ממך מסירה?', words:['pass','catch','score']},
  {id:'robotics', title:'במרוץ', intro:'למה הרובוט של פיפ לא זז? גם אחרי התיקון הראשון מחכה עוד הפתעה.', words:['wheel','fix','battery']},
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
  ["tent", "Our tent is under that tall tree.", "האוהל שלנו מתחת לעץ הגבוה ההוא.", "פיפ מצביע על המקום שבו נישן",
    "We sleep in a ____ at the campsite.", "אנחנו ישנות באוהל בחניון הלילה.", ["suitcase","pocket","basket"], "חפשי בשמות החפצים מחסה שאפשר לישון בתוכו."],
  ["zipper", "Can you help me close the zipper?", "תוכלי לעזור לי לסגור את הרוכסן?", "פיפ צריך עזרה בסגירת הרוכסן",
    "The ____ on my jacket is stuck halfway up.", "הרוכסן במעיל שלי תקוע באמצע הדרך.", ["collar","hood","sleeve"], "למעיל ולאוהל יש סוגר דומה. מושכים אותו לאורך שתי שורות של שיניים."],
  ["pack", "Let’s pack a snack for our hike.", "בואי נארוז חטיף לטיול שלנו.", "פיפ רוצה לקחת משהו לאכול בדרך",
    "Before school, I ____ my books in my bag.", "לפני הלימודים אני אורזת את הספרים בתיק.", ["draw","open","read"], "המילים in my bag אומרות לאן הספרים נכנסים."],
  ["path", "Which path leads to the river?", "איזה שביל מוביל לנהר?", "פיפ מברר באיזו דרך ללכת",
    "A narrow ____ leads from our gate to the door.", "שביל צר מוביל מהשער שלנו לדלת.", ["roof","window","chair"], "המילה leads פירושה כאן ״מוביל״. אפשר ללכת בדרך הזאת מהשער עד לדלת."],
  ["compass", "The red needle on my compass points north.", "המחט האדומה במצפן שלי מצביעה צפונה.", "פיפ מסביר איך מוצאים את הצפון",
    "The sailor checks her ____ to find north.", "הימאית בודקת במצפן שלה איפה הצפון.", ["towel","ticket","drum"], "המחט שבמצפן מתיישרת לפי השדה המגנטי של כדור הארץ."],
  ["follow", "Follow the blue arrows to the river.", "עקבי אחרי החיצים הכחולים עד הנהר.", "פיפ מציע ללכת לפי סימנים בצבע כחול",
    "In the dance class, we ____ the teacher’s steps.", "בשיעור הריקוד אנחנו עוקבות אחרי הצעדים של המורה.", ["plant","sell","paint"], "אפשר לעקוב אחרי חיצים בדרך ואפשר גם לחקות צעדי ריקוד."],
  ["waterfall", "Can you hear the waterfall?", "את שומעת את המפל?", "פיפ שואל אם את שומעת את המים הנופלים",
    "The river drops over a cliff and forms a ____.", "הנהר צונח ממצוק ויוצר מפל.", ["forest","field","castle"], "המילה drops מספרת מה המים עושים. גם בתוך waterfall מסתתרת המילה fall, ליפול."],
  ["loud", "It’s so loud, I can hardly hear you!", "כל כך רועש פה, אני בקושי שומע אותך!", "פיפ מתקשה לשמוע מה את אומרת",
    "The music is too ____. Please turn it down.", "המוזיקה חזקה מדי. הנמיכי אותה בבקשה.", ["soft","quiet","slow"], "הבקשה turn it down היא בקשה להנמיך את עוצמת הקול."],
  ["wet", "Even my socks are wet!", "אפילו הגרביים שלי רטובים!", "פיפ מגלה שהמים הגיעו לו עד כפות הרגליים",
    "My hair is still ____ after my swim. I need a towel.", "השיער שלי עדיין רטוב אחרי השחייה. אני צריכה מגבת.", ["dry","short","curly"], "מגבת עוזרת לשנות את המצב מרטוב, wet, ליבש, dry."],
  ["dark", "It’s getting dark in the forest.", "מתחיל להחשיך ביער.", "פיפ שם לב שכבר קשה לראות ביער",
    "The lights go out and the room is ____.", "האורות כבים והחדר חשוך.", ["bright","sunny","noisy"], "המילים go out מתארות כאן אורות שכבים."],
  ["light", "I can see the light from our campfire.", "אני רואה את האור של המדורה שלנו.", "פיפ רואה משהו שמאיר את המחנה",
    "The ____ from my lamp helps me read at night.", "האור מהמנורה שלי עוזר לי לקרוא בלילה.", ["smell","noise","music"], "פעם המדורה מאירה ופעם המנורה. בשני המקרים העיניים נעזרות באור."],
  ["warm", "My hands are warm again.", "הידיים שלי שוב חמימות.", "פיפ כבר לא מרגיש קור בידיים",
    "My soup is ____ now, not too hot and not too cold.", "המרק שלי חמים עכשיו, לא חם מדי ולא קר מדי.", ["frozen","boiling","empty"], "המילה warm מציינת חום מתון, בין קר לחם מאוד."],
  ["flour", "How much flour do we need for these rolls?", "כמה קמח צריך בשביל הלחמניות האלה?", "פיפ מברר איזו כמות של קמח צריך",
    "We grind wheat into ____ to make bread.", "אנחנו טוחנות חיטה לקמח כדי להכין לחם.", ["milk","sugar","salt"], "המילים flour ו־flower נשמעות אותו דבר באנגלית. אחת נכנסת לבצק והשנייה צומחת בגינה."],
  ["dough", "Look how much the dough has grown!", "תראי כמה הבצק תפח!", "פיפ מתפלא שהבצק גדל",
    "We roll out the ____ before we cut out cookies.", "אנחנו מרדדות את הבצק לפני שקורצות עוגיות.", ["oven","plate","fork"], "הביטוי roll out פירושו כאן לרדד, למשל בעזרת מערוך."],
  ["oven", "The baker is taking the rolls out of the oven.", "האופה מוציא את הלחמניות מהתנור.", "פיפ רואה שהלחמניות סיימו להיאפות",
    "The pizza bakes in a hot ____.", "הפיצה נאפית בתנור חם.", ["freezer","sink","drawer"], "המילה bakes מספרת שהפיצה נאפית. באיזה מכשיר אופים?"],
  ["size", "Do you have this shirt in my size?", "יש לך את החולצה הזאת במידה שלי?", "פיפ רוצה לברר אילו מידות יש בחנות",
    "What shoe ____ do you wear? I wear a thirty-six.", "מה מידת הנעליים שלך? אני נועלת מידה שלושים ושש.", ["price","color","name"], "נעליים וחולצות משתמשות בסימונים שונים לציון מידה, אבל השאלה מתחילה באותה מילה."],
  ["tight", "The sleeves are too tight.", "השרוולים צמודים מדי.", "פיפ מרגיש לחץ בזרועות",
    "These shoes are too ____. My toes cannot move.", "הנעליים האלה צמודות מדי. אני לא יכולה להזיז את אצבעות הרגליים.", ["loose","wide","long"], "נסי לדמיין כמה מקום יש לאצבעות בתוך הנעליים."],
  ["fit", "Does the bigger shirt fit you?", "החולצה הגדולה יותר מתאימה לך?", "פיפ בודק אם המעבר למידה גדולה עזר",
    "This key is too big to ____ in the lock.", "המפתח הזה גדול מדי בשביל להתאים למנעול.", ["sing","grow","hide"], "גם מפתח צריך להיות בגודל ובצורה המתאימים."],
  ["envelope", "Let’s put the birthday card in an envelope.", "בואי נכניס את כרטיס יום ההולדת למעטפה.", "פיפ רוצה לעטוף את הברכה לקראת המשלוח",
    "I open the ____ and take out an invitation.", "אני פותחת את המעטפה ומוציאה הזמנה.", ["stamp","address","ticket"], "מה מבין האפשרויות יכול להכיל דף מקופל?"],
  ["address", "Where should I write the address?", "איפה לכתוב את הכתובת?", "פיפ בודק היכן לכתוב לאן המכתב נשלח",
    "The taxi driver asks for the ____ of our hotel.", "נהגת המונית מבקשת את הכתובת של המלון שלנו.", ["height","color","price"], "גם הדוור וגם נהגת המונית נעזרים בשם הרחוב ובמספר הבית."],
  ["stamp", "Put the stamp in the top right corner.", "הדביקי את הבול בפינה הימנית העליונה.", "פיפ מסביר באיזו פינה להדביק בול",
    "This tiny ____ on the postcard has a bird on it.", "על הבול הזעיר שבגלויה מצוירת ציפור.", ["pillow","basket","tent"], "בול יכול להיות יצירת אמנות קטנה. הוא גם מסמן ששילמו על משלוח הדואר."],
  ["rabbit", "My rabbit is hiding in her basket.", "הארנבת שלי מתחבאת בסל שלה.", "פיפ מצא את הארנבת במקום מסתור",
    "Our ____ has long ears and hops across the grass.", "לארנבת שלנו יש אוזניים ארוכות והיא מקפצת על הדשא.", ["fish","snake","turtle"], "המילה hops פירושה מקפצת. גם האוזניים הארוכות עוזרות לזהות את החיה."],
  ["paw", "She won’t put her front paw on the floor.", "היא לא דורכת על כף הרגל הקדמית שלה.", "פיפ רואה שאחת מכפות הרגליים נשארת באוויר",
    "The kitten puts one soft ____ on my hand.", "החתלתול מניח כפת רגל רכה על ידי.", ["wing","beak","fin"], "לחתול יש כפות רגליים, לציפור יש כנפיים ומקור, ולדג סנפירים."],
  ["rest", "The vet says she needs to rest.", "הווטרינר אומר שהיא צריכה לנוח.", "פיפ מספר מה הווטרינר המליץ לעשות",
    "After the long walk, we sit down to ____.", "אחרי ההליכה הארוכה אנחנו מתיישבות לנוח.", ["run","jump","climb"], "אחרי מאמץ, ישיבה לרגע מאפשרת לגוף להתאושש."],
  ["mix", "What happens if we mix red and blue?", "מה קורה אם מערבבים אדום וכחול?", "פיפ מציע לערבב שני צבעים",
    "Please ____ the eggs and milk together in a bowl.", "ערבבי בבקשה את הביצים והחלב יחד בקערה.", ["separate","count","peel"], "אותה פעולה מתאימה למטבח ולסטודיו. המילה together פירושה יחד."],
  ["purple", "We made purple!", "יצא לנו סגול!", "פיפ מכריז איזה צבע התקבל",
    "The grapes are the same color as this ____ balloon.", "הענבים באותו צבע כמו הבלון הסגול הזה.", ["round","tiny","loud"], "רק אחת האפשרויות מציינת צבע. האחרות מתארות צורה, גודל או קול."],
  ["paint", "Let’s paint the sky above the town.", "בואי נצבע את השמיים שמעל העיר.", "פיפ מציע להוסיף צבע לשמיים בציור",
    "We use a brush to ____ the wooden fence blue.", "אנחנו משתמשות במברשת כדי לצבוע את גדר העץ בכחול.", ["build","hear","measure"], "במשפט הזה blue מתאר את הגדר אחרי הפעולה."],
  ["drum", "Can you hear the drum behind the singers?", "את שומעת את התוף מאחורי הזמרות?", "פיפ מחפש צליל של כלי הקשה",
    "The musician hits the ____ with two sticks.", "הנגנית מכה בתוף בשני מקלות.", ["violin","flute","piano"], "שני המקלות הם הרמז לכלי הקשה."],
  ["rhythm", "Clap along to the rhythm.", "מחאי כפיים לפי הקצב.", "פיפ מציע להצטרף במחיאות כפיים",
    "The dancers move their feet to the ____ of the song.", "הרקדניות מזיזות את רגליהן לפי קצב השיר.", ["color","price","smell"], "נסי להקיש על השולחן לפי שיר שאת מכירה. לתבנית ההקשות יש קצב."],
  ["practice", "Let’s practice the last part again.", "בואי נתאמן שוב על הקטע האחרון.", "פיפ רוצה לחזור על סוף היצירה",
    "I ____ my English every day by talking to a friend.", "אני מתאמנת באנגלית מדי יום בשיחה עם חברה.", ["forget","sell","close"], "גם נגינה וגם דיבור משתפרים כשמתאמנים שוב ושוב."],
  ["pass", "Can you pass me the ball?", "תוכלי למסור לי את הכדור?", "פיפ מבקש שהכדור יגיע אליו",
    "At lunch, can you ____ me the salt, please?", "בארוחת הצהריים, תוכלי להעביר לי את המלח בבקשה?", ["sing","ride","write"], "בדומה למסירה של כדור, גם בשולחן האוכל אפשר להעביר חפץ ממישהי למישהי."],
  ["catch", "I had to jump to catch it!", "הייתי צריך לקפוץ כדי לתפוס אותו!", "פיפ מתאר איך הצליח לתפוס את הכדור",
    "I open my hands to ____ a falling leaf.", "אני פורשת ידיים כדי לתפוס עלה נושר.", ["grow","read","sing"], "מה יכול לקרות כשהעלה הנושר מגיע לכפות הידיים?"],
  ["score", "What’s the score now?", "מה התוצאה עכשיו?", "פיפ מתעניין בכמות הנקודות במשחק",
    "At the end of the quiz, my ____ was nine out of ten.", "בסוף החידון הניקוד שלי היה תשע מתוך עשר.", ["clock","team","question"], "תשע מתוך עשר הוא ביטוי שמסכם כמה נקודות קיבלנו."],
  ["wheel", "One wheel on our robot is stuck.", "אחד הגלגלים ברובוט שלנו תקוע.", "פיפ מזהה איזה חלק לא מסתובב",
    "My bicycle has a front ____ and a back one.", "לאופניים שלי יש גלגל קדמי וגלגל אחורי.", ["wing","tail","paw"], "חשבי מה נמצא בשני קצות האופניים ומתגלגל על הכביש."],
  ["fix", "Can we fix it before the race?", "נספיק לתקן את זה לפני המרוץ?", "פיפ תוהה אם יספיקו לטפל בתקלה בזמן",
    "Can you ____ my broken zipper so it closes again?", "תוכלי לתקן את הרוכסן המקולקל שלי כדי שייסגר שוב?", ["sell","break","hide"], "המילה broken פירושה מקולקל. חזרנו לרוכסן של האוהל, והפעם הוא זקוק לתיקון."],
  ["battery", "The wheels can turn, but the battery is empty.", "הגלגלים יכולים להסתובב, אבל הסוללה ריקה.", "פיפ גילה שכל האנרגיה שבסוללה נגמרה",
    "My phone needs charging. The ____ is almost empty.", "צריך להטעין את הטלפון שלי. הסוללה כמעט ריקה.", ["screen","camera","speaker"], "המילה charging מציינת טעינה. הסוללה אוגרת אנרגיה גם בטלפון וגם ברובוט."],
].map(([word, line, lineHe, meaning, gap, translation, foils, clue]) =>
  [word, {line, lineHe, meaning, gap, translation, foils, clue}]));

export const cityStop = id => cityStops.find(stop => stop.id === id);
export function cityScore(state, stop) {
  return stop.words.filter(word => state.words['word-' + word]?.cityProof).length;
}

export function districtStops(area) {
  return cityStops.slice(area * 4, area * 4 + 4);
}

// Opening the atlas resumes a visit. Finishing one instead follows the road
// ahead, even when the engine has restored a different parked activity.
export function nextCityStop(state, {after, area} = {}) {
  const stops = area == null ? cityStops : districtStops(area);
  if (!after) {
    const saved = cityStop(state.run?.visit);
    if (saved && stops.includes(saved)) return saved;
  }
  const start = stops.findIndex(stop => stop.id === (after || state.last?.visit)) + 1;
  const ordered = stops.slice(start).concat(stops.slice(0,start));
  return ordered.find(stop => cityScore(state,stop) < stop.words.length) || ordered[0];
}

export function prepareVisit(stop, inventory, review) {
  const words = stop.words.map(name => {
    const source = inventory.find(w => w.id === 'word-' + name);
    const phrase = cityPhrases[name];
    return {id:source.id, en:source.en, he:source.he, band:source.band,
      example:phrase.gap.replace('____',name), exampleHe:phrase.translation,
      dialogue:phrase.line, dialogueHe:phrase.lineHe, meaning:phrase.meaning, clue:phrase.clue, foils:phrase.foils};
  });
  // Keep all three meanings as plausible listening choices on a shorter retry.
  // The saved queue alone determines which words actually get practised.
  const remaining = review && words.filter(word => !review.words[word.id]?.cityProof);
  if (remaining?.length && remaining.length < words.length) {
    const queue = ['listen','context','type'].flatMap(kind => remaining.map(word => ({id:word.id,kind})));
    return {id:stop.id, words, queue};
  }
  // Interleaving prevents the previous flashcard from answering the next prompt.
  const queue = [];
  for (const [kind, order] of [['flash',[0,1,2]],['listen',[1,2,0]],['context',[2,0,1]],['type',[0,2,1]]]) {
    for (const index of order) queue.push({id:words[index].id,kind});
  }
  return {id:stop.id, words, queue};
}
