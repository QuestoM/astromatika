// Original bilingual scenes. The spelling used in each English line is the exact
// headword so independent sentence practice can hide it without changing grammar.
import { wordScenes } from './vocabulary-scenes.js';
import { cityPhrases } from './vocabulary-phrases.js';

export const examples = Object.fromEntries(`
hello|At the radio, Pip says hello to his new crew.|ליד מכשיר הקשר פיפ אומר שלום לצוות החדש שלו.
goodbye|We wave goodbye as the train leaves.|אנחנו מנופפים לשלום כשהרכבת יוצאת.
please|Can I have the blue pencil, please?|אפשר לקבל את העיפרון הכחול, בבקשה?
thanks|The pilot says thanks when I bring her the map.|הטייסת אומרת תודה כשאני מביא לה את המפה.
yes|Is the gate open? Yes, come in!|השער פתוח? כן, היכנסו!
map|I follow the river on my map.|אני עוקבת אחרי הנהר במפה שלי.
seed|We plant one seed in each pot.|אנחנו שותלים זרע אחד בכל עציץ.
loud|The bell is too loud for the sleeping puppy.|הפעמון מצלצל חזק מדי בשביל הגור הישן.
smooth|The waves made the stone smooth.|הגלים הפכו את האבן לחלקה.
float|A dry leaf can float on a puddle.|עלה יבש יכול לצוף על שלולית.
throw|We throw a soft ball into the basket.|אנחנו זורקים כדור רך לתוך הסל.
remember|I tie a ribbon to remember which bag is mine.|אני קושרת סרט כדי לזכור איזה תיק הוא שלי.
telescope|With a telescope we can see the rings of Saturn.|בעזרת טלסקופ אפשר לראות את הטבעות של שבתאי.
north|The path goes north toward the snowy hill.|השביל מוביל צפונה אל הגבעה המושלגת.
triangle|Fold the square in half to make a triangle.|קפלו את הריבוע לשניים כדי ליצור משולש.
notebook|My notebook holds a drawing of every bird we saw.|במחברת שלי יש ציור של כל ציפור שראינו.
magnet|Try using a magnet to pick up the steel clips.|נסו להרים את אטבי הפלדה בעזרת מגנט.
lantern|We hang a lantern outside the dark tent.|אנחנו תולים עששית מחוץ לאוהל החשוך.
glove|I put a warm glove on my cold hand.|אני שמה כפפה חמה על היד הקרה שלי.
museum|At the museum, we draw a dinosaur skeleton.|במוזיאון אנחנו מציירים שלד של דינוזאור.
drawer|The spare pencils are in the top drawer.|העפרונות הנוספים נמצאים במגירה העליונה.
stairs|We climb the stairs to reach the roof garden.|אנחנו עולים במדרגות כדי להגיע לגינה שעל הגג.
valley|The river runs through a green valley between two hills.|הנהר זורם בעמק ירוק בין שתי גבעות.
thunder|We count the seconds between lightning and thunder.|אנחנו סופרים את השניות בין הברק לרעם.
connect|We connect the two paper rings to make a chain.|אנחנו מחברים את שתי טבעות הנייר כדי ליצור שרשרת.
tighten|Turn the lid to tighten it before you pack the bottle.|סובבו את המכסה כדי להדק אותו לפני שתארזו את הבקבוק.
promise|I promise to water your plant while you are away.|אני מבטיחה להשקות את הצמח שלך בזמן שלא תהיי כאן.
artist|The artist mixes red and blue to make purple.|האמנית מערבבת אדום וכחול כדי לקבל סגול.
midnight|Our clock rings twelve times at midnight.|השעון שלנו מצלצל שתים עשרה פעמים בחצות.
glue|A drop of glue holds the paper wings together.|טיפת דבק מחזיקה את כנפי הנייר יחד.
angle|The two sticks meet at a right angle.|שני המקלות נפגשים בזווית ישרה.
solution|Our bridge kept falling, so we tested a new solution.|הגשר שלנו נפל שוב ושוב, אז בדקנו פתרון חדש.
mistake|I notice a mistake in my sum and count again.|אני מבחינה בטעות בתרגיל שלי וסופרת שוב.
ground|The ripe apple falls from the tree to the ground.|התפוח הבשל נופל מהעץ אל הקרקע.
forward|To reach the flag, move two squares forward.|כדי להגיע לדגל, התקדמו שתי משבצות קדימה.
hide|The little birds hide under the leaves during the storm.|הציפורים הקטנות מסתתרות מתחת לעלים בזמן הסערה.
computer|Our computer stores the pictures from the telescope.|המחשב שלנו שומר את התמונות מהטלסקופ.
pressure|A snowshoe spreads pressure over a larger area.|נעל שלג מפזרת את הלחץ על פני שטח גדול יותר.
crowd|A crowd gathers to watch the kite show.|קהל מתאסף כדי לצפות במופע העפיפונים.
note|I leave a note by the door with the meeting time.|אני משאירה פתק ליד הדלת עם שעת הפגישה.
conversation|A question about stars starts our conversation.|שאלה על כוכבים פותחת את השיחה שלנו.
travel|We travel by train to the science fair.|אנחנו נוסעים ברכבת ליריד המדע.
research|Our class does research on the insects in the garden.|הכיתה שלנו עורכת מחקר על החרקים בגינה.
guest|Our guest shows us how to read a star map.|האורחת שלנו מראה לנו איך לקרוא מפת כוכבים.
prepare|We prepare the soil before planting the beans.|אנחנו מכינים את האדמה לפני שתילת השעועית.
slowly|Pour the water slowly so the sand stays still.|מזגו את המים לאט כדי שהחול יישאר במקומו.
model|Our clay model shows the shape of the island.|דגם החימר שלנו מראה את צורת האי.
wet|We leave our wet boots outside the tent.|אנחנו משאירים את המגפיים הרטובים מחוץ לאוהל.
giant|Our class draws a giant whale across the whole wall.|הכיתה שלנו מציירת לווייתן ענקי על פני הקיר כולו.
repeat|We repeat the test to see if we get the same result.|אנחנו חוזרים על הבדיקה כדי לראות אם נקבל אותה תוצאה.
switch|Press the switch to turn on the reading lamp.|לחצו על המתג כדי להדליק את מנורת הקריאה.
below|A small crab hides below the flat rock.|סרטן קטן מתחבא מתחת לסלע השטוח.
piano|Three students play the same tune on the piano.|שלושה תלמידים מנגנים את אותה מנגינה בפסנתר.
borrow|May I borrow your ruler to measure my drawing?|אפשר לשאול את הסרגל שלך כדי למדוד את הציור שלי?
device|This small device records the temperature every hour.|המכשיר הקטן הזה מתעד את הטמפרטורה כל שעה.
wire|A wire connects the lamp to the battery.|חוט חשמל מחבר את המנורה לסוללה.
dozen|A dozen eggs fill the twelve spaces in the box.|תריסר ביצים ממלאות את שנים עשר המקומות בקופסה.
electricity|The solar panel makes electricity to power our fan.|הלוח הסולרי מייצר חשמל שמפעיל את המאוורר שלנו.
frozen|A frozen puddle looks like a little mirror.|שלולית קפואה נראית כמו מראה קטנה.
rocket|The rocket lifts a weather satellite into space.|הטיל משגר לוויין מזג אוויר לחלל.
stable|We give the tower a wider base to make it stable.|אנחנו מרחיבים את בסיס המגדל כדי שיהיה יציב.
transport|Small boats transport the books across the river.|סירות קטנות מובילות את הספרים אל מעבר לנהר.
elephant|An elephant lifts a branch with its trunk.|פיל מרים ענף בחדק שלו.
string|We tie the kite to a long piece of string.|אנחנו קושרים את העפיפון לחוט ארוך.
net|A soft net keeps the ball inside the playground.|רשת רכה עוצרת את הכדור בתוך המגרש.
enormous|Beside the tiny boat, the whale looks enormous.|ליד הסירה הזעירה, הלווייתן נראה עצום.
poetry|In poetry class, we write four lines about the moon.|בשיעור שירה אנחנו כותבים ארבע שורות על הירח.
brick|One red brick is missing from the wall.|לבנה אדומה אחת חסרה בחומה.
solar|Our solar oven uses sunlight to warm a snack.|התנור הסולרי שלנו משתמש באור השמש כדי לחמם חטיף.
pump|We use a pump to fill the ball with air.|אנחנו משתמשים במשאבה כדי למלא את הכדור באוויר.
puppy|The puppy follows its mother across the grass.|הגור הולך אחרי אימו על פני הדשא.
lamp|I move the lamp closer to see the tiny letters.|אני מקרבת את המנורה כדי לראות את האותיות הזעירות.
ginger|We add fresh ginger to our warm tea.|אנחנו מוסיפים זנגביל טרי לתה החם שלנו.
minimum|The game needs a minimum of two players.|למשחק דרושים לפחות שני שחקנים.
painter|The painter compares the sky with her blue paint.|הציירת משווה את השמיים לצבע הכחול שלה.
approximately|Our walk to the pond takes approximately ten minutes.|ההליכה שלנו לבריכה נמשכת בערך עשר דקות.
volume|We compare the volume of water in two jars.|אנחנו משווים את נפח המים בשתי צנצנות.
echo|I clap once and hear an echo from the cave wall.|אני מוחאת כף פעם אחת ושומעת הד מקיר המערה.
cricket|A cricket chirps in the grass beside our tent.|צרצר מצרצר בדשא ליד האוהל שלנו.
herd|A herd of goats walks slowly down the path.|עדר עיזים הולך לאט במורד השביל.
divide|We divide twelve buttons into three equal groups.|אנחנו מחלקים שנים עשר כפתורים לשלוש קבוצות שוות.
globe|We turn the globe to find the Pacific Ocean.|אנחנו מסובבים את הגלובוס כדי למצוא את האוקיינוס השקט.
chorus|The whole class joins in when the chorus begins.|כל הכיתה מצטרפת כשהפזמון מתחיל.
bake|We bake two small loaves for the picnic.|אנחנו אופים שתי כיכרות לחם קטנות לפיקניק.
pier|From the pier we can watch fish swim below us.|מהמזח אפשר לראות דגים שוחים מתחתינו.
submarine|A submarine can explore deep water below the waves.|צוללת יכולה לחקור מים עמוקים מתחת לגלים.
biology|In biology, we compare the roots of different plants.|בשיעור ביולוגיה אנחנו משווים שורשים של צמחים שונים.
estimate|We estimate the height of the tree before measuring it.|אנחנו מעריכים את גובה העץ לפני שמודדים אותו.
zoom|We zoom in on the photo to count the bird's feathers.|אנחנו מגדילים את התמונה כדי לספור את נוצות הציפור.
foam|White foam gathers on the water as the waves break.|קצף לבן מצטבר על המים כשהגלים נשברים.
stitch|One neat stitch holds the button on my sleeve.|תפר אחד מסודר מחזיק את הכפתור על השרוול שלי.
predator|An owl is a predator that hunts small animals.|ינשוף הוא טורף שצד בעלי חיים קטנים.
bronze|The old bell is made of bronze.|הפעמון הישן עשוי ארד.
berry|A bird picks a red berry from the bush.|ציפור קוטפת גרגיר יער אדום מהשיח.
postcard|I draw the lighthouse on a postcard for my friend.|אני מציירת את המגדלור על גלויה לחברה שלי.
maze|Follow the blue line to find the way out of the maze.|עקבו אחר הקו הכחול כדי למצוא את היציאה מהמבוך.
parachute|The toy parachute opens and the tiny basket falls slowly.|מצנח הצעצוע נפתח והסל הזעיר נופל לאט.
particle|A tiny particle of dust floats in the beam of light.|חלקיק אבק זעיר מרחף באלומת האור.
lighthouse|The bright lighthouse guides boats away from the rocks.|המגדלור המואר מכוון סירות הרחק מהסלעים.
spacecraft|The spacecraft sends a photo of Mars back to Earth.|החללית שולחת תמונה של מאדים בחזרה לכדור הארץ.
flexible|A flexible ruler bends around the curve.|סרגל גמיש מתכופף לאורך העיקול.
fraction|One quarter is the fraction of the pizza I ate.|רבע הוא השבר שמתאר את חלק הפיצה שאכלתי.
librarian|The librarian helps me find a book about insects.|הספרנית עוזרת לי למצוא ספר על חרקים.
gram|One gram is a thousandth of a kilogram.|גרם אחד הוא אלפית הקילוגרם.
hamster|Our hamster stores seeds in its cheeks.|האוגר שלנו אוגר זרעים בלחיים.
chord|Play these three notes together to hear a chord.|נגנו את שלושת הצלילים יחד כדי לשמוע אקורד.
snail|A snail leaves a shiny trail on the wet stone.|חילזון משאיר שובל מבריק על האבן הרטובה.
brook|We cross a shallow brook on three flat stones.|אנחנו חוצים פלג רדוד על שלוש אבנים שטוחות.
pollen|Yellow pollen sticks to the bee's legs.|אבקה צהובה נדבקת לרגלי הדבורה.
jellyfish|A jellyfish drifts past the aquarium window.|מדוזה נסחפת על פני חלון האקווריום.
fern|A green fern grows in the shade under the tree.|שרך ירוק צומח בצל מתחת לעץ.
nectar|The butterfly drinks nectar from a purple flower.|הפרפר שותה צוף מפרח סגול.
oval|Draw an oval around the egg on the page.|ציירו צורה סגלגלה מסביב לביצה שבדף.
accelerate|The little cart begins to accelerate on the slope.|העגלה הקטנה מתחילה להאיץ במדרון.
snowball|We roll a snowball until it is as big as a melon.|אנחנו מגלגלים כדור שלג עד שהוא בגודל מלון.
reptile|A turtle is a reptile with a hard shell.|צב הוא זוחל בעל שריון קשה.
collide|The toy cars collide at the center of the track.|מכוניות הצעצוע מתנגשות במרכז המסלול.
seagull|A seagull lands on the rail beside our boat.|שחף נוחת על המעקה ליד הסירה שלנו.
biologist|The biologist counts frogs without disturbing the pond.|הביולוגית סופרת צפרדעים בלי להפריע לבריכה.
decrease|We decrease the light to see the stars more clearly.|אנחנו מפחיתים את התאורה כדי לראות את הכוכבים בבירור רב יותר.
buoy|A yellow buoy marks the edge of the swimming area.|מצוף צהוב מסמן את קצה אזור השחייה.
walrus|The walrus rests on ice beside the cold sea.|הניבתן נח על קרח ליד הים הקר.
clarinet|The clarinet player blows air across a small reed.|נגנית הקלרינט נושפת אוויר על עלה קטן בפייה.
pelican|A pelican scoops up fish with its large bill.|שקנאי אוסף דגים במקורו הגדול.
magnetism|Our test explores magnetism with iron filings and a magnet.|בניסוי שלנו אנחנו חוקרים מגנטיות בעזרת שבבי ברזל ומגנט.
koala|A koala sleeps high in a eucalyptus tree.|קואלה ישנה גבוה על עץ איקליפטוס.
starfish|A starfish clings to the rock in the tide pool.|כוכב ים נצמד לסלע בבריכת הגאות.
mosaic|We make a mosaic from small pieces of colored glass.|אנחנו יוצרים פסיפס מחתיכות קטנות של זכוכית צבעונית.
bookshop|The bookshop window displays a new book about planets.|בחלון חנות הספרים מוצג ספר חדש על כוכבי לכת.
escalator|We stand on the escalator as it carries us upstairs.|אנחנו עומדים על המדרגות הנעות כשהן מעלות אותנו לקומה הבאה.
sprinkler|The sprinkler sends water across the dry grass.|הממטרה מתיזה מים על הדשא היבש.
lioness|The lioness rests in the shade with her cubs.|הלביאה נחה בצל עם גוריה.
hourglass|Turn the hourglass over and watch the sand fall.|הפכו את שעון החול וצפו בחול היורד.
hinge|A small hinge lets the wooden lid swing open.|ציר קטן מאפשר למכסה העץ להיפתח.
digit|The last digit in the number twenty-four is four.|הספרה האחרונה במספר עשרים וארבע היא ארבע.
tadpole|The tadpole grows legs as it becomes a frog.|לראשן צומחות רגליים כשהוא הופך לצפרדע.
oboe|An oboe plays the first note before the orchestra begins.|אבוב מנגן את הצליל הראשון לפני שהתזמורת מתחילה.
oregano|We sprinkle oregano on the tomato bread.|אנחנו מפזרים אורגנו על לחם העגבניות.
noun|In the sentence about a cat, cat is a noun.|במשפט על חתול, המילה חתול היא שם עצם.
multiplication|We use multiplication to count six rows of five seeds.|אנחנו משתמשים בכפל כדי לספור שש שורות של חמישה זרעים.
cuttlefish|A cuttlefish can change color to blend into the sea floor.|דיונון יכול לשנות צבע ולהשתלב בקרקעית הים.
alphabet|Maya sings the alphabet while pointing to the letters.|מאיה שרה את האלפבית ומצביעה על האותיות.
vowel|The letter A is a vowel in the word cat.|האות A היא תנועה במילה cat.
consonant|The word dog starts with the consonant d.|המילה dog מתחילה בעיצור d.
syllable|Clap once for each syllable in banana.|מחאו כף פעם אחת לכל הברה במילה בננה.
rhyme|The words moon and spoon rhyme.|המילים moon ו־spoon מתחרזות.
punctuation|Add punctuation so the reader knows where the question ends.|הוסיפו סימני פיסוק כדי שיהיה ברור היכן מסתיימת השאלה.
comma|Put a comma between apples and pears in the list.|הוסיפו פסיק בין תפוחים לאגסים ברשימה.
paragraph|Start a new paragraph when the story moves to the garden.|פתחו פסקה חדשה כשהסיפור עובר לגינה.
heading|The heading tells us that this page is about comets.|הכותרת מגלה שהעמוד הזה עוסק בשביטים.
underline|Please underline the name of the planet in blue.|מתחו קו כחול מתחת לשם של כוכב הלכת.
highlight|Use yellow to highlight the most important clue.|הדגישו בצהוב את הרמז החשוב ביותר.
draft|In my first draft the dragon lived in a tiny box.|בטיוטה הראשונה שלי הדרקון גר בקופסה זעירה.
revise|We revise the directions after a friend tries them.|אנחנו משפרים את ההוראות אחרי שחבר מנסה אותן.
dictionary|Noa checks a dictionary to find the meaning of comet.|נועה בודקת במילון מה פירוש המילה comet.
definition|The definition explains the meaning of the new word.|ההגדרה מסבירה את משמעות המילה החדשה.
translate|Can you translate this sign from Hebrew into English?|אפשר לתרגם את השלט הזה מעברית לאנגלית?
spelling|I check the spelling of the word before I send the card.|אני בודקת את האיות של המילה לפני שאני שולחת את הכרטיס.
grammar|We use grammar to put words together in a sentence.|כללי הדקדוק עוזרים לנו לחבר מילים למשפט.
summary|My summary tells the whole story in three lines.|הסיכום שלי מספר את כל הסיפור בשלוש שורות.
outline|Our outline lists the three parts of the talk.|ראשי הפרקים שלנו מציגים את שלושת חלקי ההרצאה.
index|Look up whales in the index at the back of the book.|חפשו לווייתנים במפתח העניינים שבסוף הספר.
diagram|The diagram shows how the gears in the clock fit together.|התרשים מראה איך גלגלי השיניים בשעון משתלבים.
label|Write the plant's name on a label beside the pot.|כתבו את שם הצמח על תווית ליד העציץ.
chart|Our chart shows how much rain fell each month.|התרשים שלנו מראה כמה גשם ירד בכל חודש.
graph|The blue line on the graph rises as the water warms up.|הקו הכחול בגרף עולה ככל שהמים מתחממים.
survey|In our survey we ask each class which fruit it likes best.|בסקר שלנו אנחנו שואלים כל כיתה איזה פרי היא מעדיפה.
source|This old map is a source of information about the town.|המפה הישנה הזאת היא מקור מידע על העיירה.
topic|The topic of our next lesson is life under the sea.|נושא השיעור הבא שלנו הוא החיים מתחת לפני הים.
worksheet|The last puzzle is on the back of the worksheet.|החידה האחרונה נמצאת בצדו האחורי של דף העבודה.
bookmark|I put a bookmark where I stopped reading.|הנחתי סימנייה במקום שבו הפסקתי לקרוא.
eraser|Use the eraser to remove the pencil mark.|השתמשו במחק כדי למחוק את סימן העיפרון.
marker|I draw thick green leaves with a marker.|אני מציירת עלים ירוקים עבים בטוש.
stapler|The stapler joins the pages of our little book.|השדכן מחבר את דפי הספרון שלנו.
locker|I keep my schoolbag in my locker during practice.|בזמן האימון אני שומרת את התיק בתא האישי שלי.
assembly|The whole school sings together at the morning assembly.|כל בית הספר שר יחד בכינוס הבוקר.
recess|At recess our class plays outside.|בהפסקה הכיתה שלנו משחקת בחוץ.
addition|We use addition to find how many shells we have together.|אנחנו משתמשים בחיבור כדי לגלות כמה צדפים יש לנו יחד.
subtraction|We use subtraction to find how many tickets are left.|אנחנו משתמשים בחיסור כדי לגלות כמה כרטיסים נשארו.
multiply|To count four bags of six beads, multiply four by six.|כדי לספור ארבע שקיות ובהן שישה חרוזים בכל אחת, מכפילים ארבע בשש.
sum|The sum of eight and two is ten.|הסכום של שמונה ושתיים הוא עשר.
total|We counted three red kites and two blue ones, for a total of five.|ספרנו שלושה עפיפונים אדומים ושניים כחולים, ובסך הכול חמישה.
product|The product of three and four is twelve.|המכפלה של שלוש וארבע היא שתים עשרה.
quarter|We cut the apple into four equal pieces and share one quarter with Gil.|חתכנו את התפוח לארבעה חלקים שווים ונתנו רבע לגיל.
third|A third of the six toy boats are yellow, so two are yellow.|שליש משש סירות הצעצוע צהובות, כלומר שתי סירות צהובות.
decimal|On this scale the decimal number 1.5 means one and a half kilograms.|במשקל הזה המספר העשרוני 1.5 מציין קילוגרם וחצי.
percent|Fifty percent of the beads means half the beads.|חמישים אחוז מהחרוזים הם מחצית מהחרוזים.
average|The average of two and six is four.|הממוצע של שתיים ושש הוא ארבע.
equal|Fold the paper into two equal parts.|קפלו את הנייר לשני חלקים שווים.
equation|We write the equation 5 + 3 = 8 beside our drawing.|ליד הציור אנחנו כותבים את המשוואה 5 + 3 = 8.
minus|Nine minus three leaves six counters on the table.|תשע פחות שלוש משאיר שש דסקיות על השולחן.
plus|Four plus five is nine.|ארבע ועוד חמש הם תשע.
greater|Eight is greater than five.|שמונה גדול מחמש.
fewer|One basket holds fewer apples than the other.|בסל אחד יש פחות תפוחים מאשר בסל השני.
odd|Seven is odd because one counter is left without a partner.|שבע הוא מספר אי־זוגי כי כשמצמידים דסקיות בזוגות נשארת אחת בלי בת זוג.
evenly|We share the twelve crayons evenly so each child gets three.|אנחנו מחלקים את שנים עשר הצבעים שווה בשווה, וכל ילד מקבל שלושה.
triple|Nine stickers is triple the number of stickers in a pack of three.|תשע מדבקות הן פי שלושה ממספר המדבקות בחבילה של שלוש.
million|A thousand boxes with a thousand beads each hold a million beads.|באלף קופסאות שבכל אחת מהן אלף חרוזים יש מיליון חרוזים.
billion|A billion is one thousand million.|מיליארד הוא אלף מיליונים.
perimeter|We walk around the edge of the garden to measure its perimeter.|אנחנו הולכים מסביב לגינה כדי למדוד את היקפה.
area|Count the square tiles to find the area of the floor.|ספרו את האריחים הריבועיים כדי למצוא את שטח הרצפה.
capacity|The bottle has a capacity of two liters when it is full.|הקיבולת של הבקבוק היא שני ליטרים כשהוא מלא.
unit|Choose a unit of length before measuring the ribbon.|בחרו יחידת אורך לפני מדידת הסרט.
kilogram|A kilogram of rice has the same mass as a thousand grams of rice.|לקילוגרם אורז אותה מסה כמו לאלף גרם אורז.
meter|The strip is one meter long, or one hundred centimeters.|אורך הרצועה הוא מטר אחד, כלומר מאה סנטימטרים.
centimeter|One centimeter on the ruler spans ten tiny millimeter spaces.|סנטימטר אחד על הסרגל משתרע על פני עשרה מרווחים זעירים של מילימטר.
millimeter|The thin pencil line is a millimeter wide.|רוחבו של קו העיפרון הדק הוא מילימטר.
kilometer|We walk one kilometer, which is a thousand meters.|אנחנו הולכים קילומטר אחד, שהם אלף מטר.
liter|Four cups of 250 milliliters each give us one liter of juice.|ארבע כוסות של 250 מיליליטר כל אחת נותנות לנו ליטר אחד של מיץ.
milliliter|The dropper adds one milliliter of blue water to the cup.|הטפטפת מוסיפה לכוס מיליליטר אחד של מים כחולים.
experiment|In our experiment we grow one plant near the window and one in the shade.|בניסוי שלנו אנחנו מגדלים צמח אחד ליד החלון וצמח נוסף בצל.
hypothesis|Our hypothesis is that wet sand holds its shape better than dry sand.|ההשערה שלנו היא שחול רטוב שומר על צורתו טוב יותר מחול יבש.
variable|In this test, the amount of light is the only variable we change.|בבדיקה הזאת כמות האור היא המשתנה היחיד שאנחנו משנים.
sample|We take a small sample of pond water to look for tiny living things.|אנחנו לוקחים דגימה קטנה ממי הבריכה כדי לחפש יצורים זעירים.
lens|Light passes through the curved lens of the magnifying glass.|האור עובר דרך העדשה המעוגלת של הזכוכית המגדלת.
microscope|Through the microscope we can see tiny details on the leaf.|מבעד למיקרוסקופ אפשר לראות פרטים זעירים בעלה.
thermometer|The thermometer tells us how warm the water is.|המדחום מראה לנו מה טמפרטורת המים.
gravity|When I let go of the ball, gravity pulls it down.|כשאני משחררת את הכדור, כוח הכבידה מושך אותו מטה.
friction|The rough path slows our toy car because of friction.|שביל מחוספס מאט את מכונית הצעצוע שלנו בגלל החיכוך.
density|Of two blocks of the same size, the one with more mass has a higher density.|מבין שתי קוביות באותו גודל, לקובייה שמסתה גדולה יותר יש צפיפות גדולה יותר.
solid|Ice is a solid that keeps its shape in a cold room.|קרח הוא מוצק ששומר על צורתו בחדר קר.
liquid|A liquid takes the shape of the bottom of its container.|נוזל מקבל את צורת החלק התחתון של הכלי שבו הוא נמצא.
gas|Helium is a gas that can fill a balloon.|הליום הוא גז שאפשר למלא בו בלון.
vapor|Water vapor in the air can turn into tiny drops on a cold glass.|אדי מים באוויר יכולים להפוך לטיפות קטנות על כוס קרה.
evaporate|Puddles evaporate as liquid water changes into gas.|שלוליות מתאדות כשהמים הנוזליים הופכים לגז.
condense|Water vapor can condense into drops on a cold window.|אדי מים יכולים להתעבות לטיפות על חלון קר.
crystal|Under a magnifying glass, we see the flat sides of the salt crystal.|דרך זכוכית מגדלת אנחנו רואים את הפאות השטוחות של גביש המלח.
mineral|Quartz is a mineral we can find in some rocks.|קוורץ הוא מינרל שאפשר למצוא בסלעים מסוימים.
oxygen|Our bodies use oxygen from the air we breathe.|גופנו משתמש בחמצן מהאוויר שאנו נושמים.
carbon|A diamond is made of carbon.|יהלום עשוי מפחמן.
atom|A single atom of helium is far too small to see with our eyes.|אטום הליום יחיד קטן מכדי שנוכל לראותו בעינינו.
molecule|A water molecule contains one oxygen atom and two hydrogen atoms.|מולקולת מים מורכבת מאטום חמצן אחד ומשני אטומי מימן.
circuit|When we close the switch, the circuit is complete and the lamp lights up.|כשאנחנו סוגרים את המתג המעגל החשמלי נסגר והנורה נדלקת.
insulate|We insulate the box with wool to keep its contents warm.|אנחנו מבודדים את הקופסה בצמר כדי לשמור על חום תכולתה.
absorb|Dry sponges absorb water from a wet table.|ספוגים יבשים סופגים מים משולחן רטוב.
reflect|Mirrors reflect light back toward our eyes.|מראות מחזירות אור לעבר עינינו.
vibrate|I feel the guitar string vibrate under my finger.|אני מרגישה את מיתר הגיטרה רוטט מתחת לאצבעי.
transparent|The bottle is transparent, so we can see the shells inside.|הבקבוק שקוף ולכן אפשר לראות את הצדפים שבתוכו.
opaque|The box is opaque, so light cannot pass through its sides.|הקופסה אטומה לאור, ולכן אור אינו עובר דרך דפנותיה.
magnetic|The magnetic latch keeps the cupboard door closed.|הסוגר המגנטי מחזיק את דלת הארון סגורה.
lunar|The dark patches on the lunar surface are visible from Earth.|את הכתמים הכהים שעל פני הירח אפשר לראות מכדור הארץ.
eclipse|During a lunar eclipse, Earth's shadow falls on the Moon.|בזמן ליקוי ירח צלו של כדור הארץ נופל על הירח.
satellite|The weather satellite sends pictures of clouds back to Earth.|לוויין מזג האוויר שולח תמונות של עננים לכדור הארץ.
galaxy|Our Sun belongs to a galaxy called the Milky Way.|השמש שלנו נמצאת בגלקסיה שנקראת שביל החלב.
constellation|Orion is a constellation we can look for in the night sky.|אוריון הוא קבוצת כוכבים שאפשר לחפש בשמי הלילה.
crater|A round crater on the Moon casts a long shadow.|מכתש עגול על הירח מטיל צל ארוך.
habitat|The pond is a habitat for frogs and dragonflies.|הבריכה היא בית גידול לצפרדעים ולשפיריות.
wildlife|We watch the wildlife from the path so the animals have space.|אנחנו מתבוננים בחיות הבר מהשביל כדי להשאיר להן מרחב.
species|Scientists found two different species of frog near the stream.|החוקרים מצאו שני מינים שונים של צפרדעים ליד הנחל.
ecosystem|In the pond ecosystem, insects feed fish and fish feed birds.|במערכת האקולוגית שבבריכה הדגים אוכלים חרקים והעופות אוכלים דגים.
climate|The desert climate is usually dry over many years.|האקלים המדברי בדרך כלל יבש לאורך שנים רבות.
season|Spring is the season when these flowers open.|האביב הוא העונה שבה הפרחים האלה נפתחים.
drought|After months without rain, the village faces a drought.|לאחר חודשים בלי גשם הכפר מתמודד עם בצורת.
flood|The river rose after heavy rain and caused a flood in the field.|הנהר עלה אחרי גשם כבד וגרם להצפת השדה.
erosion|Running water causes erosion by carrying soil down the hill.|מים זורמים גורמים לסחיפה כשהם נושאים אדמה במורד הגבעה.
pollution|We collect rubbish on the beach to reduce pollution in the sea.|אנחנו אוספים אשפה בחוף כדי להפחית את זיהום הים.
recycle|We recycle old paper so it can become new paper.|אנחנו ממחזרים נייר ישן כדי שיהפוך לנייר חדש.
reuse|I reuse the empty jam jar to store my pencils.|אני משתמשת שוב בצנצנת הריבה הריקה כדי לשמור בה עפרונות.
compost|Vegetable peels break down into compost for our garden.|קליפות ירקות מתפרקות והופכות לקומפוסט לגינה שלנו.
litter|The class picks up the litter left beside the picnic tables.|הכיתה אוספת את הפסולת שהושלכה ליד שולחנות הפיקניק.
conserve|We turn off the tap while we brush our teeth to conserve water.|אנחנו סוגרים את הברז בזמן צחצוח השיניים כדי לחסוך במים.
renewable|Wind is a renewable source of energy.|הרוח היא מקור אנרגיה מתחדש.
freshwater|The pond holds freshwater, unlike the salty sea.|בבריכה יש מים מתוקים, לעומת המים המלוחים שבים.
tide|At high tide the sea covers the flat rocks near the shore.|בזמן גאות הים מכסה את הסלעים השטוחים ליד החוף.
coast|Our train follows the coast, with the sea beside the tracks.|הרכבת שלנו נוסעת לאורך החוף, כשהים לצד המסילה.
glacier|A glacier is a huge mass of ice that moves slowly downhill.|קרחון הוא גוש קרח עצום שנע באיטיות במורד.
volcano|This volcano sent ash and hot lava into the air.|הר הגעש הזה פלט לאוויר אפר ולבה חמה.
earthquake|During the earthquake, the ground shook under the town.|בזמן רעידת האדמה הקרקע רעדה מתחת לעיירה.
meadow|Yellow flowers grow among the grasses in the meadow.|פרחים צהובים צומחים בין העשבים באחו.
swamp|Frogs call from the wet swamp beside the forest.|צפרדעים מקרקרות מתוך הביצה הרטובה שליד היער.
rainforest|Tall trees shade the floor of the rainforest.|עצים גבוהים מצלים על קרקעית יער הגשם.
coral|Under the water we see a fish hiding beside a bright coral.|מתחת למים אנחנו רואים דג מתחבא ליד אלמוג צבעוני.
reef|Several kinds of fish swim around the coral reef.|סביב שונית האלמוגים שוחים דגים ממינים שונים.
pebble|I pick up a smooth pebble at the edge of the stream.|אני מרימה חלוק נחל חלק בשפת הנחל.
fossil|We see a fossil of an ancient shell pressed into the rock.|אנחנו רואים בסלע מאובן של צדף קדום.
sprout|The bean seeds begin to sprout on the damp cloth.|זרעי השעועית מתחילים לנבוט על הבד הלח.
stem|The flower sits at the top of a long green stem.|הפרח נמצא בראש גבעול ירוק וארוך.
trunk|The thick trunk holds up the spreading branches of the oak.|הגזע העבה נושא את ענפי האלון המתפרשים לצדדים.
petal|One pink petal falls from the flower onto my notebook.|עלה כותרת ורוד אחד נושר מהפרח על המחברת שלי.
thorn|A sharp thorn sticks out from the stem of the rose.|קוץ חד בולט מגבעול הוורד.
moss|Soft green moss covers the damp stone.|טחב ירוק ורך מכסה את האבן הלחה.
mushroom|After the rain a mushroom appears beside the old tree.|אחרי הגשם צומחת פטרייה ליד העץ הזקן.
acorn|A tiny oak tree can grow from a single acorn.|עץ אלון קטן יכול לצמוח מבלוט אחד.
mammal|A whale is a mammal that feeds milk to its young.|לווייתן הוא יונק שמאכיל את צאצאיו בחלב.
amphibian|A frog is an amphibian that begins its life as a tadpole.|צפרדע היא בעל חיים מקבוצת הדו־חיים, ובתחילת חייה היא ראשן.
prey|The mouse is prey for the hungry owl.|העכבר הוא טרף לינשוף הרעב.
flock|A flock of birds turns together in the sky.|להקת ציפורים פונה יחד בשמיים.
hive|The bees carry nectar back to their hive.|הדבורים נושאות צוף בחזרה לכוורת שלהן.
burrow|The rabbit disappears into its burrow under the grass.|הארנבון נעלם במחילה שלו שמתחת לדשא.
fin|The shark's fin rises above the water.|סנפיר הכריש בולט מעל פני המים.
beak|The bird uses its beak to pick up a seed.|הציפור משתמשת במקור שלה כדי להרים זרע.
paw|The dog leaves a muddy paw print on the path.|הכלב משאיר על השביל טביעת כף רגל בוצית.
hoof|The horse lifts one hoof so we can see its horseshoe.|הסוס מרים פרסה אחת ואפשר לראות את מנעל הברזל המחובר אליה.
whisker|One long whisker brushes my hand as the cat passes.|שערת שפם ארוכה אחת מלטפת את ידי כשהחתול עובר.
antler|The deer has a branched antler on each side of its head.|לאייל יש קרן מסועפת מכל צד של ראשו.
chick|The fluffy chick stays close to the hen.|האפרוח הפלומתי נשאר קרוב לתרנגולת.
calf|The young calf follows the cow across the field.|העגל הצעיר הולך אחרי הפרה בשדה.
cub|A bear cub tries to climb onto a fallen log.|גור דובים מנסה לטפס על גזע עץ שנפל.
caterpillar|A caterpillar chews the edge of a green leaf.|זחל של פרפר מכרסם את קצהו של עלה ירוק.
spider|The spider waits near the center of its web.|העכביש ממתין ליד מרכז הרשת שלו.
octopus|An octopus has eight arms with rows of suckers.|לתמנון שמונה זרועות ועליהן שורות של כפתורי הצמדה.
seahorse|The seahorse wraps its curling tail around a stem in the water.|סוסון הים כורך את זנבו המתעקל סביב גבעול במים.
penguin|A penguin uses its flippers to swim under the waves.|הפינגווין משתמש בסנפירים שלו כדי לשחות מתחת לגלים.
sparrow|A little brown sparrow hops from the fence to a branch.|דרור חום קטן מנתר מהגדר אל ענף.
owl|The owl turns its head toward a sound in the dark.|הינשוף מסובב את ראשו לעבר צליל בחשכה.
eagle|The eagle spreads its wide wings above the mountain.|העיט פורש את כנפיו הרחבות מעל ההר.
hedgehog|The hedgehog curls up and shows its prickly back.|הקיפוד מתכדר ומציג את גבו הקוצני.
squirrel|A squirrel carries an acorn up the tree.|סנאי נושא בלוט במעלה העץ.
otter|The otter slips into the river and swims after a fish.|הלוטרה מחליקה לנהר ושוחה בעקבות דג.
giraffe|The giraffe stretches its long neck to reach the leaves.|הג׳ירפה מותחת את צווארה הארוך כדי להגיע לעלים.
camel|The camel walks across the sand on wide feet.|הגמל הולך בחול על כפות רגליים רחבות.
keyboard|I type my name using the letters on the keyboard.|אני מקלידה את שמי בעזרת האותיות שעל המקלדת.
monitor|The monitor on our desk shows a large map.|הצג שעל השולחן שלנו מציג מפה גדולה.
screen|Tap the star on the screen to hear its name.|געו בכוכב שעל המסך כדי לשמוע את שמו.
tablet|Our tablet fits in my bag and lets me draw with my finger.|מחשב הלוח שלנו נכנס לתיק ומאפשר לי לצייר באצבע.
printer|The printer puts our drawing onto a sheet of paper.|המדפסת מדפיסה את הציור שלנו על דף נייר.
scanner|The scanner copies my paper drawing into the computer.|הסורק מעביר למחשב העתק של הציור שלי על הנייר.
microphone|I speak into the microphone to record our story.|אני מדברת אל המיקרופון כדי להקליט את הסיפור שלנו.
speaker|Music comes from the speaker beside the computer.|המוזיקה בוקעת מהרמקול שליד המחשב.
headphones|With headphones I can hear the story without waking my sister.|באוזניות אני יכולה לשמוע את הסיפור בלי להעיר את אחותי.
charger|I connect the tablet to its charger when the battery is low.|אני מחברת את מחשב הלוח למטען כשהסוללה כמעט ריקה.
cable|The long cable carries power to the lamp.|הכבל הארוך מעביר חשמל אל המנורה.
plug|The lamp has a plug at the end of its cord.|בקצה הכבל של המנורה יש תקע.
robot|Our robot follows a black line across the floor.|הרובוט שלנו עוקב אחרי קו שחור על הרצפה.
sensor|A sensor turns the light on when someone walks past.|חיישן מדליק את האור כשמישהו עובר.
software|The drawing software lets us mix colors without paint.|תוכנת הציור מאפשרת לנו לערבב צבעים בלי להשתמש בצבע אמיתי.
program|I open a program that shows the night sky.|אני פותחת תוכנית מחשב שמציגה את שמי הלילה.
code|We write code that tells the little robot to turn left.|אנחנו כותבים קוד שמורה לרובוט הקטן לפנות שמאלה.
folder|I keep my space pictures in a folder called Stars.|אני שומרת את תמונות החלל שלי בתיקייה ששמה Stars.
file|Save the drawing as a file so we can open it tomorrow.|שמרו את הציור כקובץ כדי שנוכל לפתוח אותו מחר.
save|I save my story before closing the computer.|אני שומרת את הסיפור לפני שאני סוגרת את המחשב.
delete|I delete the extra copy and keep the finished drawing.|אני מוחקת את העותק המיותר ושומרת את הציור הגמור.
undo|Press the arrow to undo the last brush stroke.|לחצו על החץ כדי לבטל את משיכת המכחול האחרונה.
download|We download the map so we can use it on our trip.|אנחנו מורידים את המפה למכשיר כדי שנוכל להשתמש בה בטיול.
upload|We upload a photo of our class project to the school website.|אנחנו מעלים תמונה של המיזם הכיתתי לאתר בית הספר.
password|I use a password to unlock my account.|אני משתמשת בסיסמה כדי לפתוח את החשבון שלי.
privacy|We ask before sharing a friend's photo to respect their privacy.|אנחנו מבקשים רשות לפני שיתוף תמונה של חברה כדי לכבד את פרטיותה.
digital|The digital clock shows the time with numbers.|השעון הדיגיטלי מציג את השעה בספרות.
pixel|Zoom in until you can see each tiny square pixel in the picture.|הגדילו את התמונה עד שאפשר לראות כל פיקסל מרובע וזעיר.
cursor|Move the cursor over the star before you click.|הזיזו את הסמן אל הכוכב לפני הלחיצה.
icon|Tap the little camera icon to take a picture.|געו בסמל המצלמה הקטן כדי לצלם.
network|The school network connects all the classroom computers.|רשת בית הספר מחברת את כל המחשבים בכיתות.
version|In the new version of the game, the rover can climb hills.|בגרסה החדשה של המשחק רכב השטח יכול לטפס על גבעות.
prototype|Our first prototype is a cardboard model of the bridge.|אב־הטיפוס הראשון שלנו הוא דגם קרטון של הגשר.
skeleton|The skeleton inside our bodies supports us when we stand.|השלד שבתוך גופנו תומך בנו כשאנחנו עומדים.
spine|The bones of the spine run down the middle of the back.|עצמות עמוד השדרה נמצאות לאורך מרכז הגב.
skull|The skull protects the brain inside our head.|הגולגולת מגינה על המוח שבתוך הראש.
joint|The elbow is a joint that lets the arm bend.|המרפק הוא מפרק שמאפשר לזרוע להתכופף.
lung|Each lung fills with air as we breathe in.|כל ריאה מתמלאת באוויר כשאנחנו שואפים.
rib|In the drawing, each rib curves around the chest.|בציור כל צלע מתעקלת סביב בית החזה.
heel|I lift my heel and stand on my toes.|אני מרימה את עקב כף הרגל ועומדת על קצות האצבעות.
palm|A smooth stone rests in the palm of my hand.|אבן חלקה מונחת בכף ידי.
chin|The helmet strap fits under my chin.|רצועת הקסדה עוברת מתחת לסנטר שלי.
forehead|My forehead is the part of my face above my eyebrows.|המצח שלי הוא החלק בפנים שנמצא מעל הגבות.
cheek|A drop of rain rolls down my cheek.|טיפת גשם זולגת על לחיי.
eyebrow|The actor raises one eyebrow to show surprise.|השחקנית מרימה גבה אחת כדי להביע הפתעה.
eyelid|My eyelid closes each time I blink.|העפעף שלי נסגר בכל פעם שאני ממצמצת.
throat|I feel the cool water move through my throat as I swallow.|אני מרגישה את המים הקרירים עוברים בגרוני כשאני בולעת.
blood|The heart pumps blood around the body.|הלב מזרים דם ברחבי הגוף.
heartbeat|After my run, I can feel my heartbeat in my chest.|אחרי הריצה אני יכולה לחוש את פעימות לבי בחזה.
cough|I cover my mouth with my elbow when I cough.|כשאני משתעלת אני מכסה את הפה במרפק.
sneeze|A tickle in my nose makes me sneeze.|דגדוג באף גורם לי להתעטש.
fever|The thermometer shows that I have a fever.|המדחום מראה שחום גופי גבוה.
allergy|Dana has a peanut allergy, so her family checks the snack label.|לדנה יש אלרגיה לבוטנים ולכן משפחתה בודקת את תווית החטיף.
bandage|The nurse wraps a clean bandage around my scraped knee.|האחות כורכת תחבושת נקייה סביב הברך המשופשפת שלי.
recovery|During her recovery, Maya slowly starts to play again.|במהלך ההחלמה מאיה שבה לשחק בהדרגה.
hygiene|Washing our hands before eating is part of good hygiene.|רחיצת ידיים לפני האוכל היא חלק מהרגלי היגיינה טובים.
nutrition|In our nutrition lesson we learn what different foods give our bodies.|בשיעור תזונה אנחנו לומדים מה מספקים לגופנו מאכלים שונים.
vitamin|An orange contains vitamin C.|תפוז מכיל ויטמין סי.
protein|Eggs and beans both contain protein.|ביצים ושעועית מכילות חלבון.
portrait|In the portrait, my grandmother smiles beneath a red hat.|בדיוקן סבתי מחייכת מתחת לכובע אדום.
landscape|Our landscape painting shows a valley, a river, and two hills.|ציור הנוף שלנו מציג עמק, נהר ושתי גבעות.
canvas|The artist paints the blue sky onto a wide canvas.|הציירת מציירת את השמיים הכחולים על בד ציור רחב.
sculpture|We walk around the sculpture to see its shape from every side.|אנחנו מקיפים את הפסל כדי לראות את צורתו מכל צד.
collage|Our collage has scraps of paper, cloth, and silver foil.|בקולאז׳ שלנו יש פיסות נייר, בד ורדיד כסף.
costume|I wear a green costume to play the tree in our show.|אני לובשת תלבושת ירוקה כדי לשחק את העץ בהצגה שלנו.
puppet|The puppet nods when I move my fingers inside it.|הבובה מהנהנת כשאני מזיזה את אצבעותיי בתוכה.
rehearsal|At rehearsal we practice our song before the concert.|בחזרה אנחנו מתאמנים על השיר שלנו לקראת הקונצרט.
applause|We hear loud applause when the dancers take a bow.|אנחנו שומעים מחיאות כפיים רמות כשהרקדנים משתחווים.
choir|Our choir sings the final song in three voices.|המקהלה שלנו שרה את השיר האחרון בשלושה קולות.
orchestra|The orchestra tunes its instruments before the first piece.|נגני התזמורת מכוונים את כליהם לפני היצירה הראשונה.
conductor|The conductor raises her hands and the orchestra begins to play.|המנצחת מרימה את ידיה והתזמורת מתחילה לנגן.
violin|Maya draws the bow across the strings of her violin.|מאיה מעבירה את הקשת על מיתרי הכינור שלה.
flute|The player blows across the opening of the flute.|הנגנית נושפת מעל לפתח של חליל הצד.
trumpet|A bright note rings out from the brass trumpet.|צליל בהיר בוקע מהחצוצרה העשויה פליז.
drum|I tap the drum with two sticks.|אני מקישה על התוף בשני מקלות.
guitar|My brother strums the guitar while we sing.|אחי פורט על הגיטרה בזמן שאנחנו שרים.
composer|The composer writes new music for our school play.|המלחינה כותבת מוזיקה חדשה להצגת בית הספר.
verse|Each verse of the song tells a different part of the story.|כל בית בשיר מספר חלק אחר בסיפור.
beat|We clap our hands to the steady beat of the music.|אנחנו מוחאים כפיים לפי הפעמה הקבועה של המוזיקה.
tempo|The dancers move faster when the tempo increases.|הרקדנים נעים מהר יותר כשמפעם המוזיקה עולה.
tune|I hum the familiar tune before I remember the words.|אני מזמזמת את הלחן המוכר לפני שאני נזכרת במילים.
coach|Our coach shows us how to catch the ball with both hands.|המאמנת שלנו מדגימה כיצד לתפוס את הכדור בשתי ידיים.
teammate|I pass the ball to a teammate near the goal.|אני מוסרת את הכדור לחברה מהקבוצה ליד השער.
referee|The referee blows a whistle to start the game.|השופטת שורקת במשרוקית כדי לפתוח את המשחק.
goal|The player kicks the ball into the goal.|השחקנית בועטת את הכדור לתוך השער.
whistle|A short blast from the whistle tells the runners to stop.|שריקה קצרה במשרוקית מסמנת לרצים לעצור.
medal|The swimmer wears her silver medal around her neck.|השחיינית עונדת את מדליית הכסף שלה על הצוואר.
trophy|Both captains lift the team trophy together.|שתי הקפטניות מניפות יחד את גביע הקבוצה.
relay|In the relay, each runner passes the baton to the next runner.|במרוץ השליחים כל רצה מעבירה את המקל לרצה הבאה.
sprint|We sprint the last few meters to the finish line.|אנחנו רצים במהירות את המטרים האחרונים עד לקו הסיום.
jog|We jog slowly around the field before the match.|אנחנו רצים ריצה קלה מסביב למגרש לפני המשחק.
pace|We choose a steady pace so everyone can finish the walk together.|אנחנו בוחרים קצב הליכה קבוע כדי שכולם יוכלו לסיים יחד.
lap|One lap around the running track brings me back to the starting line.|הקפה אחת סביב מסלול הריצה מחזירה אותי לקו הזינוק.
lane|Each swimmer stays in one lane of the pool.|כל שחיינית שוחה בנתיב אחד בבריכה.
racket|The tennis ball hits the strings of my racket.|כדור הטניס פוגע במיתרי המחבט שלי.
paddle|I dip the paddle into the water to move the canoe forward.|אני טובלת את המשוט במים כדי להניע את הקאנו קדימה.
skate|We skate across the ice on thin metal blades.|אנחנו מחליקים על הקרח בעזרת להבי מתכת דקים.
ski|We ski down the snowy slope in a wide curve.|אנחנו גולשים במגלשיים במורד המושלג בקשת רחבה.
baton|The next runner takes the baton and speeds away.|הרצה הבאה לוקחת את מקל השליחים ומאיצה.
bounce|Watch the rubber ball bounce back up after it hits the floor.|התבוננו בכדור הגומי קופץ שוב למעלה אחרי הפגיעה ברצפה.
dribble|I dribble the basketball by bouncing it beside me as I run.|אני מכדררת את כדור הסל לצדי תוך כדי ריצה.
pass|I pass the ball to a friend who is ready to catch it.|אני מוסרת את הכדור לחברה שמוכנה לתפוס אותו.
aim|We aim the beanbags at the circle on the ground.|אנחנו מכוונים את שקיקי השעועית אל העיגול שעל הקרקע.
target|The round target has a small red circle in the middle.|במרכז המטרה העגולה יש עיגול אדום קטן.
stamina|Walking a little farther each week builds our stamina.|הליכה למרחק קצת יותר גדול בכל שבוע מפתחת את הסיבולת שלנו.
warmup|Our warmup before practice includes a short jog and gentle stretches.|החימום שלנו לפני האימון כולל ריצה קלה ומתיחות עדינות.
help|Two friends help me carry the big box to our classroom.|שני חברים עוזרים לי לשאת את הקופסה הגדולה לכיתה.
turn|At the yellow gate, turn left to reach the playground.|בשער הצהוב פנו שמאלה כדי להגיע למגרש המשחקים.
go|After breakfast we go to the beach to look for shells.|אחרי ארוחת הבוקר אנחנו הולכים לחוף לחפש צדפים.
stop|When the red light comes on, we stop at the crossing.|כשהאור האדום נדלק אנחנו עוצרים ליד מעבר החצייה.
come|Please come to the window and see the rainbow!|בואו לחלון ותראו את הקשת בענן!
walk|We walk along the stream and count the little bridges.|אנחנו הולכים ברגל לאורך הנחל וסופרים את הגשרים הקטנים.
ride|On Fridays I ride my bicycle to the park with Dad.|בימי שישי אני רוכבת על האופניים לפארק עם אבא.
look|Through the little window, look for the bird with a yellow beak.|הביטו מבעד לחלון הקטן וחפשו את הציפור בעלת המקור הצהוב.
see|From the top of the tower we can see our school.|מראש המגדל אפשר לראות את בית הספר שלנו.
watch|We watch the caterpillar slowly crawl up the leaf.|אנחנו מתבוננים בזחל בזמן שהוא זוחל לאט במעלה העלה.
listen|Close your eyes and listen for the soft sound of rain.|עצמו את העיניים והקשיבו לצליל העדין של הגשם.
hear|I hear the bell even before I reach the door.|אני שומעת את הפעמון עוד לפני שאני מגיעה לדלת.
touch|At the museum we can touch a smooth piece of moon rock.|במוזיאון אפשר לגעת בפיסה חלקה של סלע מהירח.
feel|Through the cold glass I can feel the ice inside the cup.|דרך הזכוכית הקרה אני יכולה להרגיש את הקרח שבתוך הכוס.
taste|We taste the soup before adding more salt.|אנחנו טועמים את המרק לפני שמוסיפים עוד מלח.
smell|I smell fresh bread as we pass the bakery.|אני מריחה לחם טרי כשאנחנו עוברים ליד המאפייה.
quiet|The library is quiet enough for us to hear a page turn.|הספרייה שקטה עד שאפשר לשמוע דף מתהפך.
bright|The room is bright when sunlight reaches the white wall.|החדר מואר כשאור השמש מגיע לקיר הלבן.
dark|Without the lamp, the corner under the stairs is dark.|בלי המנורה, הפינה שמתחת למדרגות חשוכה.
soft|The kitten falls asleep on a soft cushion.|החתלתול נרדם על כרית רכה.
rough|The bark feels rough against my palm.|קליפת העץ מחוספסת למגע כף ידי.
warm|The stone is still warm after an afternoon in the sun.|האבן עדיין חמימה אחרי שעמדה בשמש כל אחר הצהריים.
cool|A cool breeze comes through our window after sunset.|רוח קרירה נכנסת מהחלון שלנו אחרי השקיעה.
hot|The soup is hot, so we let it cool before tasting it.|המרק חם ולכן אנחנו נותנים לו להתקרר לפני שטועמים.
cold|My fingers feel cold after I hold the snowball.|קר לי באצבעות אחרי שאני מחזיקה את כדור השלג.
rise|We see the Moon rise above the houses at dusk.|בשעת הדמדומים אנחנו רואים את הירח עולה מעל הבתים.
round|The round window looks like a little moon.|החלון העגול נראה כמו ירח קטן.
full|The basket is full, so the last apple stays on the table.|הסל מלא, ולכן התפוח האחרון נשאר על השולחן.
open|I open the box and find a note under the lid.|אני פותחת את הקופסה ומוצאת פתק מתחת למכסה.
close|We close the gate after the last sheep enters the field.|אנחנו סוגרים את השער אחרי שהכבשה האחרונה נכנסת לשדה.
grow|Our bean plants grow taller each week by the sunny window.|צמחי השעועית שלנו גדלים בכל שבוע ליד החלון המואר.
sink|The little stone starts to sink as soon as it touches the water.|האבן הקטנה מתחילה לשקוע ברגע שהיא נוגעת במים.
melt|We watch the ice cubes melt into a puddle on the plate.|אנחנו מתבוננים בקוביות הקרח שנמסות לשלולית בצלחת.
freeze|On a very cold night, the water in the shallow tray can freeze.|בלילה קר מאוד המים במגש הרדוד יכולים לקפוא.
run|We run the last few steps before the kite lifts off.|אנחנו רצים את הצעדים האחרונים לפני שהעפיפון מתרומם.
jump|I jump over the narrow puddle and land on dry grass.|אני קופצת מעל השלולית הצרה ונוחתת על דשא יבש.
swim|Small fish swim between the rocks at the edge of the pond.|דגים קטנים שוחים בין הסלעים שבשפת הבריכה.
fly|The birds fly over the river together at dawn.|הציפורים עפות יחד מעל הנהר עם שחר.
climb|We climb the stairs to see the view from the tower.|אנחנו מטפסים במדרגות כדי לראות את הנוף מהמגדל.
slide|With socks on, I can slide across the smooth floor.|כשאני גורבת גרביים אני יכולה להחליק על הרצפה החלקה.
fall|Red leaves fall from the tree and cover our path.|עלים אדומים נושרים מהעץ ומכסים את השביל שלנו.
lift|Two of us lift the basket onto the table.|שניים מאיתנו מרימים את הסל אל השולחן.
carry|The ants carry tiny pieces of leaf back to their nest.|הנמלים נושאות פיסות עלה זעירות בחזרה לקן.
push|We push the toy train until its front wheel reaches the bridge.|אנחנו דוחפים את רכבת הצעצוע עד שהגלגל הקדמי מגיע לגשר.
pull|To open the drawer, pull its round handle toward you.|כדי לפתוח את המגירה משכו את הידית העגולה אליכם.
hold|I hold the empty cup steady while my brother pours the juice.|אני מחזיקה את הכוס הריקה יציבה בזמן שאחי מוזג את המיץ.
catch|I catch the soft ball with both hands before it touches the sand.|אני תופסת את הכדור הרך בשתי הידיים לפני שהוא נוגע בחול.
roll|The marbles roll down the cardboard ramp into a box.|הגולות מתגלגלות במורד מסילת הקרטון לתוך קופסה.
bend|We bend the long strip of paper to make an arch.|אנחנו מכופפים את רצועת הנייר הארוכה ויוצרים קשת.
stretch|The elastic bands stretch when we gently pull their ends apart.|הגומיות נמתחות כשאנחנו מושכים בעדינות את קצותיהן לצדדים.
move|When the music starts, we move in a circle around the room.|כשהמוזיקה מתחילה אנחנו נעים במעגל ברחבי החדר.
stand|We stand on the line until the race begins.|אנחנו עומדים על הקו עד שמתחיל המרוץ.
sit|After the long walk, we sit on a bench under the tree.|אחרי ההליכה הארוכה אנחנו יושבים על ספסל מתחת לעץ.
wait|We wait for the glue to dry before lifting the paper bird.|אנחנו מחכים שהדבק יתייבש לפני שמרימים את ציפור הנייר.
start|The players start the game when the referee gives the signal.|השחקנים מתחילים את המשחק כשהשופטת נותנת את האות.
finish|We finish the puzzle by placing the last blue piece.|אנחנו מסיימים את הפאזל כשאנחנו מניחים את החלק הכחול האחרון.
follow|We follow the muddy paw prints until we find the puppy.|אנחנו עוקבים אחרי טביעות הכפות הבוציות עד שאנחנו מוצאים את הגור.
lead|The guide asks me to lead the group down the marked path.|המדריכה מבקשת ממני להוביל את הקבוצה במורד השביל המסומן.
drink|The hikers drink water in the shade before continuing.|המטיילים שותים מים בצל לפני שהם ממשיכים.
eat|We eat our sandwiches on a blanket by the lake.|אנחנו אוכלים את הכריכים שלנו על שמיכה לצד האגם.
cook|On Fridays we cook vegetable soup together in a large pot.|בימי שישי אנחנו מבשלים יחד מרק ירקות בסיר גדול.
mix|We mix red and yellow paint and get orange.|אנחנו מערבבים צבע אדום וצהוב ומקבלים כתום.
pour|Please pour the lemonade into the cup with the blue star.|מזגו את הלימונדה לכוס עם הכוכב הכחול.
sweet|The ripe pear tastes sweet even without added sugar.|לאגס הבשל יש טעם מתוק גם בלי תוספת סוכר.
sour|A drop of lemon juice makes the sauce taste sour.|טיפת מיץ לימון נותנת לרוטב טעם חמוץ.
hungry|After the long walk I am hungry, and my sandwich tastes wonderful.|אחרי ההליכה הארוכה אני רעבה והכריך שלי טעים במיוחד.
thirsty|Our team is thirsty after running, so we fill our water bottles.|חברי הקבוצה צמאים אחרי הריצה, ולכן אנחנו ממלאים את בקבוקי המים.
share|We share one long ribbon by cutting it into two equal pieces.|אנחנו חולקים סרט ארוך אחד וחותכים אותו לשני חלקים שווים.
give|I give my friend a clean sheet of paper for her drawing.|אני נותנת לחברה דף נקי לציור שלה.
take|You may take one orange from the basket for the trip.|אפשר לקחת תפוז אחד מהסל לטיול.
meet|We meet our cousins by the tall clock at the station.|אנחנו פוגשים את בני הדודים ליד השעון הגבוה שבתחנה.
visit|On our class trip we visit a workshop where people make violins.|בטיול הכיתתי אנחנו מבקרים בבית מלאכה שבו בונים כינורות.
ask|I ask the gardener which plant needs a bigger pot.|אני שואלת את הגנן איזה צמח צריך עציץ גדול יותר.
answer|The riddle has an answer hidden in its first line.|לחידה יש תשובה שמסתתרת בשורה הראשונה שלה.
tell|Grandma likes to tell us a story about her first school day.|סבתא אוהבת לספר לנו על היום הראשון שלה בבית הספר.
say|Both friends say thank you after the driver opens the door.|שני החברים אומרים תודה אחרי שהנהגת פותחת את הדלת.
speak|We speak softly so the baby can keep sleeping.|אנחנו מדברים בשקט כדי שהתינוקת תוכל להמשיך לישון.
show|I show my little brother how to fold a paper boat.|אני מראה לאחי הקטן איך לקפל סירת נייר.
brush|The painter uses a thin brush to add the bird's tiny feet.|הציירת מוסיפה את רגלי הציפור הזעירות בעזרת מברשת דקה.
paint|We paint the cardboard castle blue and put stars on its door.|אנחנו צובעים את טירת הקרטון בכחול ומוסיפים כוכבים לדלת.
draw|I draw the path in my notebook so we can find the pond again.|אני מציירת את השביל במחברת כדי שנוכל למצוא שוב את הבריכה.
read|Before the trip we read the short note on our map.|לפני הטיול אנחנו קוראים את ההערה הקצרה שעל המפה.
write|I write the date beside the first flower in my garden notebook.|אני כותבת את התאריך ליד הפרח הראשון במחברת הגינה שלי.
count|We count the forks to see if everyone has one.|אנחנו סופרים את המזלגות כדי לבדוק שלכל אחד יש מזלג.
learn|At the pool we learn how to float on our backs.|בבריכה אנחנו לומדים איך לצוף על הגב.
teach|My friends teach me a clapping game from their school.|חבריי מלמדים אותי משחק מחיאות כפיים מבית הספר שלהם.
choose|I choose the wider box because my model needs more space.|אני בוחרת בקופסה הרחבה יותר כי הדגם שלי צריך יותר מקום.
try|The latch is stuck, so we try lifting it a little.|הבריח תקוע ולכן אנחנו מנסים להרים אותו מעט.
check|Before planting, we check whether the pot has a hole for water.|לפני השתילה אנחנו בודקים אם יש בעציץ חור לניקוז המים.
find|We find the missing marble inside an empty shoe.|אנחנו מוצאים את הגולה האבודה בתוך נעל ריקה.
think|I think about the clues before pointing to a door.|אני חושבת על הרמזים לפני שאני מצביעה על דלת.
guess|We guess how many beans are in the jar before we count them.|אנחנו מנחשים כמה גרגרי שעועית יש בצנצנת לפני שאנחנו סופרים אותן.
forget|I put my library book by the door so I will not forget it.|אני מניחה את ספר הספרייה ליד הדלת כדי שלא אשכח אותו.
explain|Can you explain how your cardboard bridge holds the toy train?|תוכלי להסביר איך גשר הקרטון שלך מחזיק את רכבת הצעצוע?
compare|We compare the two leaves by placing their tips side by side.|אנחנו משווים את שני העלים ומניחים את קצותיהם זה לצד זה.
measure|We measure our shadows with the same tape each afternoon.|אנחנו מודדים את הצללים שלנו באותו סרט מדידה בכל אחר צהריים.
same|Both keys have the same shape, but only one opens the box.|לשני המפתחות אותה צורה, אבל רק אחד פותח את הקופסה.
different|One sock has stripes and the other has dots, so the patterns are different.|על גרב אחת פסים ועל השנייה נקודות, ולכן הדגמים שונים.
empty|After the seeds are planted, the paper packet is empty.|אחרי ששותלים את הזרעים שקית הנייר ריקה.
whole|We can see the whole lake from the top of the hill.|מראש הגבעה אפשר לראות את האגם כולו.
early|We arrive early enough to see the baker take out the first loaf.|אנחנו מגיעים מוקדם ומספיקים לראות את האופה מוציאה את כיכר הלחם הראשונה.
late|The bus arrives late because a fallen branch blocked the road.|האוטובוס מגיע באיחור כי ענף שנפל חסם את הכביש.
big|We need a big sheet of paper to draw our whole neighborhood.|אנחנו צריכים גיליון נייר גדול כדי לצייר את כל השכונה.
small|The note is small enough to fit under my watch.|הפתק קטן מספיק כדי להיכנס מתחת לשעון שלי.
short|The short ribbon reaches the handle but cannot wrap around the box.|הסרט הקצר מגיע לידית, אבל אינו מקיף את הקופסה.
long|A long shadow from the tree reaches all the way to our door.|צל ארוך של העץ מגיע עד לדלת שלנו.
tall|The tall sunflower is higher than the garden fence.|החמנייה הגבוהה מתנשאת מעל גדר הגינה.
low|A low shelf lets the children reach their games.|מדף נמוך מאפשר לילדים להגיע למשחקים שלהם.
wide|The new gate is wide enough for our wagon to pass through.|השער החדש רחב מספיק כדי שהעגלה שלנו תעבור בו.
narrow|We walk one behind the other along the narrow path.|אנחנו הולכים בטור, בזה אחר זה, בשביל הצר.
heavy|The basket feels heavy after we fill it with potatoes.|הסל כבד אחרי שאנחנו ממלאים אותו בתפוחי אדמה.
thin|A thin strip of light comes in under the door.|פס אור דק נכנס מתחת לדלת.
thick|A thick layer of snow covers the bench and hides its seat.|שכבה עבה של שלג מכסה את הספסל ומסתירה את המושב שלו.
deep|We lower the bucket into the deep well until it reaches the water.|אנחנו מורידים את הדלי לתוך הבאר העמוקה עד שהוא מגיע למים.
shallow|In the shallow part of the pool, the water reaches my knees.|בחלק הרדוד של הבריכה המים מגיעים לי עד הברכיים.
want|I want the green crayon because the dragon's scales are green.|אני רוצה את הצבע הירוק כי הקשקשים של הדרקון ירוקים.
need|Our beans need water before they can grow into plants.|זרעי השעועית שלנו זקוקים למים כדי לצמוח.
have|I have two tickets, one for me and one for my sister.|יש לי שני כרטיסים, אחד לי ואחד לאחותי.
do|We do our homework together before we play outside.|אנחנו מכינים את שיעורי הבית יחד לפני שאנחנו יוצאים לשחק.
make|We make a tiny sail from paper and a stick.|אנחנו מכינים מפרש זעיר מנייר וממקל.
know|I know which bag is mine because it has a yellow patch.|אני יודעת איזה תיק שלי כי יש עליו טלאי צהוב.
like|I like this game because everyone gets a turn to hide.|אני מחבבת את המשחק הזה כי לכל אחד יש תור להתחבא.
love|We love the song our grandpa sings when he cooks.|אנחנו אוהבים את השיר שסבא שר כשהוא מבשל.
get|At the entrance I get a ticket with my seat number.|בכניסה אני מקבלת כרטיס עם מספר המושב שלי.
put|After the picnic, we put the empty cups back in the basket.|אחרי הפיקניק אנחנו מניחים את הכוסות הריקות בחזרה בסל.
keep|I keep the tiny shell in a box so it stays safe.|אני שומרת את הצדף הזעיר בקופסה כדי להגן עליו.
bring|Please bring the class map so we can mark our route.|הביאו את המפה הכיתתית כדי שנוכל לסמן את המסלול.
let|They let the smallest child place the star on the model.|הם מאפשרים לילדה הקטנה ביותר להניח את הכוכב על הדגם.
leave|We leave the library just as the rain begins.|אנחנו עוזבים את הספרייה בדיוק כשהגשם מתחיל.
use|We use a ruler to make both strips the same length.|אנחנו משתמשים בסרגל כדי ששתי הרצועות יהיו באותו אורך.
work|The gardeners work together to move the young tree.|הגננים עובדים יחד כדי להעביר את העץ הצעיר.
play|We play a guessing game while we wait for the train.|אנחנו משחקים במשחק ניחושים בזמן ההמתנה לרכבת.
live|Two little owls live in the hollow tree near the field.|שני ינשופים קטנים גרים בעץ החלול ליד השדה.
happy|I feel happy when our missing kitten comes home.|אני שמחה כשהחתלתול שאבד לנו חוזר הביתה.
sad|The child in the story feels sad when her friend moves away.|הילדה בסיפור עצובה כשהחברה שלה עוברת לגור רחוק.
angry|I feel angry when someone knocks over the tower on purpose.|אני כועסת כשמישהו מפיל בכוונה את המגדל.
afraid|At first the puppy is afraid of the drum, so we stop playing it.|בהתחלה הגור מפחד מהתוף, ולכן אנחנו מפסיקים לנגן בו.
brave|It was brave of Maya to sing alone in front of the whole class.|מאיה גילתה אומץ כששרה לבד מול כל הכיתה.
curious|We are curious about the tracks, so we look for them in our animal book.|עקבות החיה מעוררות את סקרנותנו, ולכן אנחנו מחפשים אותן בספר החיות.
calm|After a few slow breaths I feel calm enough to begin again.|אחרי כמה נשימות איטיות אני רגועה מספיק כדי להתחיל מחדש.
excited|We feel excited as the curtain opens for our first school play.|אנחנו נרגשים כשהמסך נפתח בהצגת בית הספר הראשונה שלנו.
proud|I feel proud when the bridge I built holds all five toy cars.|אני גאה כשהגשר שבניתי מחזיק את כל חמש מכוניות הצעצוע.
kind|Our kind neighbor brings a chair for anyone who wants to rest.|השכן האדיב שלנו מביא כיסא לכל מי שרוצה לנוח.
fair|To make the game fair, each player gets the same number of turns.|כדי שהמשחק יהיה הוגן כל שחקן מקבל אותו מספר תורות.
safe|We leave enough space between the tables for a safe path to the door.|אנחנו משאירים מרווח מספיק בין השולחנות כדי שהדרך לדלת תהיה בטוחה.
ready|The tent is up and our bags are inside, so we are ready for the night.|האוהל הוקם והתיקים כבר בפנים, ולכן אנחנו מוכנים ללילה.
careful|Be careful with the wet painting so the colors stay in place.|היזהרו עם הציור הרטוב כדי שהצבעים לא יימרחו.
surprised|We are surprised to find a white feather inside the empty mailbox.|אנחנו מופתעים למצוא נוצה לבנה בתיבת הדואר הריקה.
test|We test the paper boat in a bowl before adding a tiny passenger.|אנחנו בודקים את סירת הנייר בקערה לפני שהנוסע הזעיר עולה אליה.
discover|We discover a small pond when the path turns behind the trees.|אנחנו מגלים בריכה קטנה כשהשביל מתעקל מאחורי העצים.
observe|Through the clear lid, we observe the ants carrying their food.|מבעד למכסה השקוף אנחנו מתבוננים בנמלים נושאות את מזונן.
predict|Before we raise the ramp, we predict which car will travel farther.|לפני שמגביהים את המדרון אנחנו חוזים איזו מכונית תגיע רחוק יותר.
change|The first change we notice in the seed is a tiny white root.|השינוי הראשון שאנחנו רואים בזרע הוא שורש לבן זעיר.
build|We build a little shelter from sticks for the toy explorer.|אנחנו בונים מחסה קטן ממקלות לחוקרת הצעצוע.
create|The artists create a picture of the sea using scraps of blue paper.|האמנים יוצרים תמונה של הים מפיסות נייר כחול.
repair|We repair the torn kite with a patch of light paper.|אנחנו מתקנים את העפיפון הקרוע בטלאי מנייר קל.
attach|I attach the paper tail to the kite with a little tape.|אני מחברת את זנב הנייר לעפיפון בעזרת סרט הדבקה.
fold|We fold the square from corner to corner to make a triangle.|אנחנו מקפלים את הריבוע מפינה לפינה ויוצרים משולש.
tear|I tear the old paper into strips for our collage.|אני קורעת את הנייר הישן לרצועות עבור הקולאז׳ שלנו.
cut|We cut along the dotted line to free the paper star.|אנחנו גוזרים לאורך הקו המקווקו כדי לחלץ את כוכב הנייר.
paste|We paste the pictures in order to tell the story without words.|אנחנו מדביקים את התמונות לפי הסדר כדי לספר את הסיפור בלי מילים.
erase|I erase the extra pencil line before coloring the drawing.|אני מוחקת את קו העיפרון המיותר לפני צביעת הציור.
print|We print one copy of our map for each team.|אנחנו מדפיסים עותק אחד של המפה לכל קבוצה.
copy|I copy the three symbols from the board into my notebook.|אני מעתיקה את שלושת הסמלים מהלוח למחברת.
collect|We collect fallen leaves from three trees for our class display.|אנחנו אוספים עלי שלכת משלושה עצים לתצוגה הכיתתית.
separate|We separate the blue beads from the red ones before counting.|אנחנו מפרידים את החרוזים הכחולים מהאדומים לפני הספירה.
replace|We replace the broken wheel so the toy bus can roll again.|אנחנו מחליפים את הגלגל השבור כדי שאוטובוס הצעצוע יוכל לנסוע שוב.
adjust|We adjust the lamp until its light falls on the page.|אנחנו מכוונים את המנורה עד שהאור שלה נופל על הדף.
loosen|I loosen the knot a little so the ribbon can slide out.|אני מרפה מעט את הקשר כדי שהסרט יוכל להחליק החוצה.
balance|The dancer keeps her balance while standing on one foot.|הרקדנית שומרת על שיווי המשקל כשהיא עומדת על רגל אחת.
rotate|We rotate the model slowly to see the hidden side.|אנחנו מסובבים את הדגם באיטיות כדי לראות את צדו הנסתר.
healthy|The gardener shows us a healthy plant with strong green leaves.|הגנן מראה לנו צמח בריא בעל עלים ירוקים וחזקים.
sick|My brother is sick today, so his friend sends him a drawing.|אחי חולה היום, ולכן חברו שולח לו ציור.
rest|The hikers rest under a tree before they cross the next hill.|המטיילים נחים מתחת לעץ לפני שהם חוצים את הגבעה הבאה.
exercise|We exercise by running, stretching, and playing ball outside.|אנחנו מתאמנים בריצה, במתיחות ובמשחקי כדור בחוץ.
breathe|After the race we sit down and breathe slowly.|אחרי המרוץ אנחנו יושבים ונושמים לאט.
describe|I describe the lost glove so my friend knows what to look for.|אני מתארת את הכפפה האבודה כדי שחברי ידע מה לחפש.
pretend|We pretend the blanket is a sail and our bench is a boat.|אנחנו מעמידים פנים שהשמיכה היא מפרש ושהספסל שלנו הוא סירה.
perform|The musicians perform a cheerful tune at the school concert.|הנגנים מופיעים בקונצרט בית הספר ומנגנים לחן עליז.
smile|A big smile spreads across her face when the paper plane flies.|חיוך גדול מתפשט על פניה כשמטוס הנייר ממריא.
laugh|We laugh when the puppet tries to wear a teacup as a hat.|אנחנו צוחקים כשהבובה מנסה לחבוש ספל תה בתור כובע.
whisper|We whisper the last clue so only our teammate can hear it.|אנחנו לוחשים את הרמז האחרון כדי שרק חברתנו לקבוצה תשמע.
sing|At the end of the play we sing the chorus together.|בסוף ההצגה אנחנו שרים יחד את הפזמון.
dance|We dance in a circle while my cousin plays the drum.|אנחנו רוקדים במעגל בזמן שבת דודתי מנגנת בתוף.
celebrate|We celebrate the end of our reading project with a picnic.|אנחנו חוגגים את סיום מיזם הקריאה שלנו בפיקניק.
invite|We invite the younger class to see our model village.|אנחנו מזמינים את הכיתה הצעירה לראות את דגם הכפר שלנו.
solve|We solve the riddle by putting its three clues together.|אנחנו פותרים את החידה כשאנחנו מחברים את שלושת הרמזים.
true|The claim that all squares have four sides is true.|הטענה שלכל הריבועים יש ארבע צלעות נכונה.
false|The claim that every bird can fly is false because penguins cannot fly.|הטענה שכל ציפור יכולה לעוף אינה נכונה, כי פינגווינים אינם יכולים לעוף.
`.trim().split('\n').map(row => {
  const [word, sentence, translation] = row.split('|');
  return [word, [sentence, translation]];
}).concat(Object.entries(wordScenes).map(([word, {sentence, translation}]) => [word, [sentence, translation]])));

for (const [word, phrase] of Object.entries(cityPhrases)) {
  examples[word] ??= [phrase.gap.replace('____',word), phrase.translation];
}
