// Learning order combines authored starter groups and common everyday headwords.
// Attribution and licenses for the adapted data are in assets/english/SOURCES.md.
import { examples } from './vocabulary-examples.js';
import { foilMeanings, wordScenes } from './vocabulary-scenes.js';
const rows = `hello	שלום	greeting
goodbye	להתראות	greeting
please	בבקשה	greeting
thanks	תודה	greeting
yes	כן	greeting
no	לא	greeting
sorry	סליחה	greeting
welcome	ברוכים הבאים	greeting
friend	חבר או חברה	greeting
name	שם	greeting
help	לעזור	greeting
again	שוב	greeting
map	מפה	travel
path	שביל	travel
left	שמאלה	travel
right	ימינה	travel
straight	ישר	travel
turn	לפנות	travel
near	קרוב	travel
far	רחוק	travel
here	כאן	travel
there	שם, במקום ההוא	travel
where	איפה	travel
go	ללכת	travel
stop	לעצור	travel
come	לבוא	travel
walk	ללכת ברגל	travel
road	כביש	travel
street	רחוב	travel
bridge	גשר	travel
train	רכבת	travel
bus	אוטובוס	travel
ticket	כרטיס	travel
station	תחנה	travel
ride	לנסוע או לרכוב	travel
north	צפון, או לכיוון צפון	travel
south	דרום	travel
east	מזרח	travel
west	מערב	travel
look	להסתכל	senses
see	לראות	senses
watch	להביט בתשומת לב	senses
listen	להקשיב	senses
hear	לשמוע	senses
touch	לגעת	senses
feel	להרגיש	senses
taste	לטעום	senses
smell	להריח	senses
sound	צליל	senses
quiet	שקט	senses
loud	חזק בעוצמת הקול	senses
bright	בהיר ומואר	senses
dark	חשוך	senses
soft	רך	senses
rough	מחוספס	senses
smooth	חלק למגע	senses
warm	חמים	senses
cool	קריר	senses
hot	חם	senses
cold	קר	senses
sun	שמש	sky
moon	ירח	sky
star	כוכב	sky
sky	שמיים	sky
cloud	ענן	sky
light	אור	sky
shadow	צל	sky
planet	כוכב לכת	sky
space	חלל	sky
earth	כדור הארץ	sky
telescope	טלסקופ	sky
orbit	מסלול הקפה	sky
night	לילה	sky
day	יום	sky
rise	לעלות	sky
round	עגול	sky
full	מלא	sky
half	חצי	sky
home	בית	home
house	בית מגורים	home
room	חדר	home
door	דלת	home
window	חלון	home
floor	רצפה	home
wall	קיר	home
roof	גג	home
table	שולחן	home
chair	כיסא	home
bed	מיטה	home
shelf	מדף	home
box	קופסה	home
key	מפתח	home
bag	תיק	home
cup	ספל	home
plate	צלחת	home
spoon	כף	home
fork	מזלג	home
bowl	קערה	home
bottle	בקבוק	home
open	לפתוח	home
close	לסגור	home
inside	בפנים	home
outside	בחוץ	home
under	מתחת	home
above	מעל	home
behind	מאחורי	home
between	בין	home
beside	לצד	home
tree	עץ	nature
leaf	עלה	nature
seed	זרע	nature
flower	פרח	nature
plant	צמח	nature
root	שורש	nature
forest	יער	nature
grass	דשא	nature
garden	גינה	nature
soil	אדמה	nature
water	מים	nature
rain	גשם	nature
wind	רוח	nature
snow	שלג	nature
ice	קרח	nature
river	נהר	nature
sea	ים	nature
lake	אגם	nature
island	אי	nature
mountain	הר	nature
hill	גבעה	nature
rock	סלע	nature
sand	חול	nature
stone	אבן	nature
wave	גל	nature
beach	חוף	nature
grow	לגדול	nature
float	לצוף	nature
sink	לשקוע	nature
melt	להימס	nature
freeze	לקפוא	nature
animal	בעל חיים	animals
bird	ציפור	animals
dog	כלב	animals
cat	חתול	animals
fish	דג	animals
horse	סוס	animals
sheep	כבשה	animals
cow	פרה	animals
duck	ברווז	animals
rabbit	ארנב	animals
fox	שועל	animals
bear	דוב	animals
lion	אריה	animals
turtle	צב	animals
frog	צפרדע	animals
whale	לווייתן	animals
dolphin	דולפין	animals
butterfly	פרפר	animals
bee	דבורה	animals
ant	נמלה	animals
wing	כנף	animals
tail	זנב	animals
nest	קן	animals
egg	ביצה	animals
run	לרוץ	movement
jump	לקפוץ	movement
swim	לשחות	movement
fly	לעוף	movement
climb	לטפס	movement
slide	להחליק	movement
fall	ליפול	movement
lift	להרים	movement
carry	לשאת	movement
push	לדחוף	movement
pull	למשוך	movement
hold	להחזיק	movement
throw	לזרוק	movement
catch	לתפוס	movement
roll	להתגלגל	movement
bend	לכופף	movement
stretch	להימתח	movement
move	לזוז	movement
stand	לעמוד	movement
sit	לשבת	movement
wait	לחכות	movement
start	להתחיל	movement
finish	לסיים	movement
follow	לעקוב אחרי	movement
lead	להוביל	movement
food	אוכל	food
bread	לחם	food
rice	אורז	food
apple	תפוח	food
pear	אגס	food
banana	בננה	food
orange	תפוז	food
lemon	לימון	food
grape	ענב	food
fruit	פרי	food
carrot	גזר	food
potato	תפוח אדמה	food
tomato	עגבנייה	food
corn	תירס	food
bean	שעועית	food
milk	חלב	food
cheese	גבינה	food
butter	חמאה	food
salt	מלח	food
sugar	סוכר	food
honey	דבש	food
flour	קמח	food
soup	מרק	food
juice	מיץ	food
drink	לשתות	food
eat	לאכול	food
cook	לבשל	food
mix	לערבב	food
pour	למזוג	food
sweet	מתוק	food
sour	חמוץ	food
hungry	רעב	food
thirsty	צמא	food
family	משפחה	people
mother	אמא	people
father	אבא	people
sister	אחות	people
brother	אח	people
baby	תינוק	people
child	ילד או ילדה	people
adult	אדם מבוגר	people
grandmother	סבתא	people
grandfather	סבא	people
parent	הורה	people
neighbor	שכן או שכנה	community
teacher	מורה	people
student	תלמיד או תלמידה	people
team	צוות	people
together	ביחד	people
alone	לבד	people
share	לחלוק	people
give	לתת	people
take	לקחת	people
meet	לפגוש	people
visit	לבקר	people
ask	לשאול	people
answer	תשובה	people
tell	לספר	people
say	לומר	people
speak	לדבר	people
show	להראות	people
book	ספר	school
page	עמוד בספר	school
word	מילה	school
letter	אות	school
story	סיפור	school
picture	תמונה	school
pencil	עיפרון	school
pen	עט	school
paper	נייר	school
ruler	סרגל	school
clock	שעון	school
notebook	מחברת	school
brush	מברשת	school
paint	לצבוע	school
draw	לצייר	school
read	לקרוא	school
write	לכתוב	school
count	לספור	school
learn	ללמוד	school
teach	ללמד	school
choose	לבחור	school
try	לנסות	school
check	לבדוק	school
find	למצוא	school
think	לחשוב	school
guess	לנחש	school
remember	לזכור	school
forget	לשכוח	school
explain	להסביר	school
compare	להשוות	school
measure	למדוד	school
question	שאלה	school
idea	רעיון	school
example	דוגמה	school
reason	סיבה	school
lesson	שיעור	school
one	אחד	quantity
two	שניים	quantity
three	שלושה	quantity
four	ארבעה	quantity
five	חמישה	quantity
six	שישה	quantity
seven	שבעה	quantity
eight	שמונה	quantity
nine	תשעה	quantity
ten	עשרה	quantity
hundred	מאה	quantity
thousand	אלף	quantity
first	ראשון	quantity
last	אחרון	quantity
next	הבא	quantity
more	יותר	quantity
less	פחות	quantity
many	הרבה דברים שאפשר לספור	quantity
much	הרבה, בכמות	quantity
few	מעטים	quantity
some	כמה, חלק מתוך	quantity
all	הכול	quantity
each	כל אחד	quantity
both	שניהם	quantity
enough	מספיק	quantity
same	אותו הדבר	quantity
different	שונה	quantity
pair	זוג	quantity
empty	ריק	quantity
whole	שלם	quantity
double	כפול	quantity
zero	אפס	quantity
time	זמן	time
minute	דקה	time
hour	שעה	time
second	שנייה	time
today	היום	time
tomorrow	מחר	time
yesterday	אתמול	time
morning	בוקר	time
evening	ערב	time
afternoon	אחר הצהריים	time
week	שבוע	time
month	חודש	time
year	שנה	time
early	מוקדם	time
late	מאוחר	time
before	לפני	time
after	אחרי	time
now	עכשיו	time
soon	בקרוב	time
already	כבר	time
always	תמיד	time
never	אף פעם	time
sometimes	לפעמים	time
often	לעיתים קרובות	time
spring	אביב	time
summer	קיץ	time
autumn	סתיו	time
winter	חורף	time
big	גדול	shapes
small	קטן	shapes
short	קצר	shapes
long	ארוך	shapes
tall	גבוה	shapes
low	נמוך	shapes
wide	רחב	shapes
narrow	צר	shapes
heavy	כבד	shapes
thin	דק	shapes
thick	עבה	shapes
deep	עמוק	shapes
shallow	רדוד	shapes
circle	עיגול	shapes
square	ריבוע	shapes
triangle	משולש	make
line	קו	shapes
point	נקודה	shapes
edge	קצה	shapes
corner	פינה	shapes
side	צד	shapes
shape	צורה	shapes
red	אדום	shapes
blue	כחול	shapes
green	ירוק	shapes
yellow	צהוב	shapes
black	שחור	shapes
white	לבן	shapes
pink	ורוד	shapes
purple	סגול	shapes
brown	חום	shapes
gray	אפור	shapes
color	צבע	shapes
i	אני	conversation
you	את, אתה או אתם	conversation
we	אנחנו	conversation
they	הם או הן	conversation
he	הוא	conversation
she	היא	conversation
it	זה או זו	conversation
me	אותי או לי	conversation
us	אותנו או לנו	conversation
my	שלי	conversation
your	שלך	conversation
our	שלנו	conversation
their	שלהם או שלהן	conversation
this	זה	conversation
that	ההוא, הדבר שם	conversation
these	אלה	conversation
those	ההם, הדברים שם	conversation
a	לפני שם של דבר אחד	conversation
an	לפני שם של דבר אחד שמתחיל בצליל תנועה	conversation
the	ה הידיעה	conversation
and	ו החיבור	conversation
or	או	conversation
but	אבל	conversation
because	כי	conversation
if	אם	conversation
with	עם	conversation
without	בלי	conversation
from	מאת או מתוך	conversation
to	אל	conversation
of	של	conversation
for	בשביל	conversation
on	על	conversation
in	בתוך	conversation
at	במקום או בזמן מסוים	conversation
by	ליד או באמצעות	conversation
about	על אודות	conversation
until	עד	conversation
through	דרך	conversation
what	מה	conversation
why	למה	conversation
when	מתי	conversation
who	מי	conversation
which	איזה או איזו	conversation
how	איך	conversation
is	הוא או היא, בתיאור בהווה	conversation
are	הם או הן, בתיאור בהווה	conversation
am	צורת ההווה של להיות אחרי אני	conversation
be	להיות	conversation
can	יכול או יכולה	conversation
must	חייב או חייבת	conversation
want	לרצות	conversation
need	להצטרך	conversation
have	יש, להחזיק	conversation
do	לעשות	conversation
make	להכין או ליצור	conversation
know	לדעת	conversation
like	לחבב	conversation
love	לאהוב	conversation
get	לקבל	conversation
put	להניח	conversation
keep	לשמור	conversation
bring	להביא	conversation
let	לאפשר	conversation
leave	לעזוב	conversation
use	להשתמש	conversation
work	לעבוד	conversation
play	לשחק	conversation
live	לגור או לחיות	conversation
happy	שמח	feelings
sad	עצוב	feelings
angry	כועס	feelings
afraid	מפחד	feelings
brave	אמיץ	feelings
curious	סקרן	feelings
calm	רגוע	feelings
excited	נרגש	feelings
proud	גאה	feelings
kind	אדיב	feelings
fair	הוגן	feelings
safe	בטוח מסכנה	feelings
ready	מוכן	feelings
careful	זהיר	feelings
surprised	מופתע	feelings
energy	אנרגיה	community
force	כוח	science
speed	מהירות	science
weight	משקל	science
mass	מסה	science
length	אורך	science
distance	מרחק	science
temperature	טמפרטורה	science
heat	חום	science
magnet	מגנט	science
battery	סוללה	science
wheel	גלגל	science
mirror	מראה	science
glass	זכוכית	science
wood	עץ כחומר	science
metal	מתכת	science
plastic	פלסטיק	science
cloth	בד	science
rope	חבל	science
tool	כלי עבודה	science
test	לבדוק בניסוי	science
discover	לגלות	stories
observe	להתבונן	science
predict	לחזות	science
change	שינוי	science
result	תוצאה	science
pattern	דפוס חוזר	science
signal	אות או איתות	science
out	החוצה	daily
back	בחזרה	daily
mean	להתכוון	daily
any	כלשהו	daily
still	עדיין	daily
nothing	שום דבר	daily
done	גמור	daily
dad	אבא	daily
world	עולם	daily
might	עשוי, יכול להיות ש	daily
another	עוד אחד	daily
own	שייך לעצמי	daily
woman	אישה	daily
hi	היי, שלום	daily
best	הטוב ביותר	daily
mom	אמא	daily
real	אמיתי	daily
such	כזה	daily
pretty	יפה	daily
bit	חתיכה קטנה	daily
yet	עדיין	daily
while	בזמן ש	daily
wife	רעיה	daily
matter	עניין	daily
ago	לפני זמן	daily
hope	לקוות	daily
later	מאוחר יותר	daily
music	מוזיקה	daily
probably	כנראה	daily
stuff	דברים	daily
pay	לשלם	daily
whatever	מה שלא יהיה	daily
shut	לסגור	daily
deal	עסקה	daily
quite	למדי	daily
anyway	בכל מקרה	daily
party	מסיבה	daily
least	הכי מעט	daily
husband	בעל, בן זוג	daily
though	אף על פי ש	daily
able	מסוגל	daily
town	עיירה	daily
wow	וואו, קריאת התפעלות	daily
send	לשלוח	daily
news	חדשות	daily
hurry	למהר	daily
become	להפוך ל	daily
along	לאורך	daily
fact	עובדה	stories
captain	קפטן, מנהיג הקבוצה	daily
feeling	רגש	daily
lose	לאבד	daily
sort	למיין	daily
perfect	מושלם	daily
special	מיוחד	daily
perhaps	אולי	daily
scared	מפוחד	daily
past	העבר	daily
top	החלק העליון	daily
human	בן אדם	daily
hang	לתלות	daily
meeting	פגישה	daily
voice	קול	daily
rather	די, במידה מסוימת	daily
lucky	בר מזל	daily
somewhere	במקום כלשהו	daily
worth	שווה	daily
president	נשיא	daily
none	אף אחד	daily
amazing	מדהים	daily
worried	מודאג	daily
missing	חסר	daily
wedding	חתונה	daily
tired	עייף	daily
worse	גרוע יותר	daily
court	מגרש ספורט או בית משפט	daily
building	בניין	daily
birthday	יום הולדת	daily
born	נולד	daily
imagine	לדמיין	daily
clothes	בגדים	daily
expect	לצפות שמשהו יקרה	daily
entire	שלם	daily
across	מעבר ל	daily
buddy	חבר	daily
spend	לבלות זמן או להוציא כסף	daily
anywhere	בכל מקום	daily
dangerous	מסוכן	daily
interesting	מעניין	daily
marriage	נישואים	daily
lunch	ארוחת צהריים	daily
interested	מתעניין	daily
detective	בלש	daily
major	עיקרי	daily
difficult	קשה	daily
relax	להירגע	daily
brain	מוח	community
fix	לתקן	daily
service	שירות	daily
agent	סוכן	daily
scene	סצנה	daily
honest	ישר ואמין	daily
especially	במיוחד	daily
art	אמנות	daily
impossible	בלתי אפשרי	daily
obviously	כמובן, באופן ברור	daily
neither	אף אחד משניים	daily
accept	לקבל הצעה	daily
besides	מלבד	daily
appreciate	להעריך	daily
congratulations	ברכות	daily
decision	החלטה	daily
slow	איטי	daily
partner	שותף	daily
search	לחפש	daily
shoes	נעליים	daily
owe	להיות חייב	daily
worst	הגרוע ביותר	daily
patient	סבלני	daily
escape	להימלט	daily
everywhere	בכל מקום	daily
risk	סיכון	daily
awesome	נהדר	daily
apart	בנפרד	daily
earlier	מוקדם יותר	daily
suit	חליפה	daily
bell	פעמון	daily
hero	גיבור	daily
chicken	תרנגולת	daily
upstairs	בקומה העליונה	daily
favorite	אהוב במיוחד	daily
silly	שטותי	daily
breakfast	ארוחת בוקר	daily
engine	מנוע	daily
video	סרטון	daily
however	עם זאת	daily
familiar	מוכר	daily
insurance	ביטוח	daily
woods	חורשה	daily
pleased	מרוצה	daily
statement	הצהרה	daily
delicious	טעים מאוד	daily
particular	מסוים	daily
site	אתר	daily
knowledge	ידע	daily
pity	חמלה	daily
ashamed	מתבייש	daily
assume	להניח הנחה	daily
glasses	משקפיים	daily
carefully	בזהירות	daily
location	מיקום	daily
useless	חסר תועלת	daily
meal	ארוחה	daily
jacket	מעיל קצר	daily
badly	בצורה גרועה	daily
confused	מבולבל	daily
television	טלוויזיה	daily
golden	זהוב	daily
wherever	בכל מקום שבו	daily
clever	פיקח	daily
trap	מלכודת	daily
mystery	תעלומה	daily
courage	אומץ	daily
rat	חולדה	daily
monday	יום שני	daily
tuesday	יום שלישי	daily
wednesday	יום רביעי	daily
thursday	יום חמישי	daily
friday	יום שישי	daily
saturday	יום שבת	daily
sunday	יום ראשון	daily
nation	אומה	daily
victory	ניצחון	daily
palace	ארמון	daily
shopping	קניות	daily
neighborhood	שכונה	daily
midnight	חצות	daily
aside	הצידה	daily
mail	דואר	daily
vacation	חופשה	daily
firm	יציב	daily
talent	כישרון	daily
license	רישיון	daily
cooking	בישול	daily
union	איחוד	daily
studio	סטודיו	daily
iron	ברזל	daily
pride	גאווה	daily
ear	אוזן	daily
grateful	אסיר תודה	daily
extremely	במידה רבה מאוד	daily
capable	מסוגל	daily
deeply	לעומק	daily
unbelievable	קשה להאמין	daily
candy	ממתק	daily
decent	ראוי	daily
desperate	נואש	daily
dramatic	דרמטי	daily
refuse	לסרב	daily
properly	כראוי	daily
mostly	בעיקר	daily
directly	ישירות	daily
someday	יום אחד בעתיד	daily
stranger	אדם זר	daily
internet	אינטרנט	daily
material	חומר	daily
convince	לשכנע	daily
ordinary	רגיל	daily
successful	מצליח	daily
cleaning	ניקיון	daily
exact	מדויק	daily
expert	מומחה	daily
score	ניקוד	daily
receive	לקבל דבר שנשלח	daily
pilot	טייס	daily
darkness	חשכה	daily
range	טווח	daily
pot	סיר	daily
parking	חניה	daily
circumstances	נסיבות	daily
unusual	יוצא דופן	daily
stairs	מדרגות	daily
equipment	ציוד	daily
rude	גס רוח	daily
connected	מחובר	daily
snake	נחש	daily
actor	שחקן תיאטרון או קולנוע	daily
newspaper	עיתון	daily
charming	מקסים	daily
fishing	דיג	daily
attitude	גישה	daily
negative	שלילי	daily
bored	משועמם	daily
understanding	הבנה	daily
fully	לחלוטין	daily
international	בינלאומי	daily
hug	חיבוק	daily
design	לעצב	daily
provide	לספק	daily
seek	לחפש	daily
earn	להרוויח	daily
trash	אשפה	daily
fashion	אופנה	daily
previously	קודם לכן	daily
education	חינוך	daily
library	ספרייה	daily
failure	כישלון	daily
confidence	ביטחון עצמי	daily
actual	ממשי	daily
mental	שקשור לחשיבה	daily
setting	סביבה או רקע	daily
entirely	לגמרי	daily
disappointed	מאוכזב	daily
alert	ערני	daily
ability	יכולת	daily
doll	בובה	daily
intend	להתכוון	daily
ignore	להתעלם	daily
useful	שימושי	daily
attempt	ניסיון	daily
online	מחובר לאינטרנט	daily
just	רק, בדיוק	daily
will	מילת עזר לתיאור העתיד	daily
people	אנשים	daily
even	אפילו	daily
phone	טלפון	daily
fine	בסדר	daily
ever	אי פעם	daily
lot	כמות גדולה	daily
wrong	שגוי	daily
person	אדם	daily
face	פנים	daily
being	יצור חי	daily
off	כבוי	daily
great	נהדר	daily
call	לקרוא למישהו או להתקשר	daily
talk	לדבר	daily
course	מסלול או קורס	daily
care	אכפתיות	daily
return	לחזור	daily
cash	כסף מזומן	daily
toothbrush	מברשת שיניים	everyday
toothpaste	משחת שיניים	everyday
soap	סבון	everyday
towel	מגבת	everyday
shower	מקלחת	everyday
sinkhole	בולען	everyday
blanket	שמיכה	everyday
pillow	כרית	everyday
mattress	מזרן	everyday
curtain	וילון	everyday
drawer	מגירה	everyday
cabinet	ארון	everyday
ceiling	תקרה	everyday
balcony	מרפסת	everyday
elevator	מעלית	everyday
staircase	גרם מדרגות	everyday
kitchen	מטבח	everyday
bathroom	חדר רחצה	everyday
bedroom	חדר שינה	everyday
entrance	כניסה	everyday
exit	יציאה	everyday
garage	מוסך או חניה מקורה	everyday
oven	תנור אפייה	everyday
refrigerator	מקרר	everyday
freezer	מקפיא	everyday
kettle	קומקום	everyday
stove	כיריים	everyday
pan	מחבת	everyday
tray	מגש	everyday
lid	מכסה	everyday
napkin	מפית	everyday
basket	סל	everyday
bucket	דלי	everyday
sponge	ספוג	everyday
broom	מטאטא	everyday
laundry	כביסה	everyday
button	כפתור	everyday
zipper	רוכסן	everyday
lace	שרוך	everyday
sock	גרב	everyday
shirt	חולצה	everyday
skirt	חצאית	everyday
coat	מעיל	everyday
sweater	סוודר	everyday
belt	חגורה	everyday
glove	כפפה	everyday
helmet	קסדה	everyday
scarf	צעיף	everyday
uniform	מדים	everyday
pocket	כיס	everyday
shoe	נעל	everyday
boot	מגף	everyday
hat	כובע	everyday
dress	שמלה	everyday
size	מידה	everyday
backpack	תרמיל	explore
bicycle	אופניים	explore
scooter	קורקינט	explore
sidewalk	מדרכה	explore
crosswalk	מעבר חצייה	explore
traffic	תנועה בכביש	explore
passenger	נוסע	explore
driver	נהג	explore
airport	נמל תעופה	explore
airplane	מטוס	explore
boat	סירה	explore
port	נמל	explore
ship	אונייה	explore
sail	להפליג	explore
journey	מסע	explore
trip	טיול	explore
route	נתיב	explore
destination	יעד	explore
adventure	הרפתקה	explore
guide	מדריך	explore
museum	מוזיאון	explore
exhibit	מוצג	explore
hike	טיול רגלי	explore
camp	מחנה	explore
tent	אוהל	explore
lantern	עששית	explore
flashlight	פנס	explore
camera	מצלמה	explore
binoculars	משקפת	explore
compass	מצפן	explore
insect	חרק	explore
feather	נוצה	explore
fur	פרווה	explore
shell	קונכייה או שריון	explore
branch	ענף	explore
bark	קליפת עץ	explore
puddle	שלולית	explore
stream	נחל	explore
waterfall	מפל	explore
pond	בריכה קטנה	explore
valley	עמק	explore
desert	מדבר	explore
cliff	מצוק	explore
cave	מערה	explore
storm	סערה	explore
thunder	רעם	explore
lightning	ברק	explore
rainbow	קשת בענן	explore
mist	ערפל קל	explore
sunrise	זריחה	explore
sunset	שקיעה	explore
forecast	תחזית	explore
build	לבנות	make
create	ליצור	make
repair	לתקן	make
attach	לחבר	make
fold	לקפל	make
tear	לקרוע	make
cut	לחתוך	make
paste	להדביק	make
glue	דבק	make
tape	סרט הדבקה	make
scissors	מספריים	make
thread	חוט תפירה	make
needle	מחט	make
fabric	אריג	make
yarn	חוט לסריגה	make
knot	קשר בחבל	make
cardboard	קרטון	make
clay	חימר	make
bead	חרוז	make
sketch	שרטוט	make
erase	למחוק	make
print	להדפיס	make
copy	להעתיק	make
connect	לחבר	make
collect	לאסוף	make
separate	להפריד	make
replace	להחליף	make
adjust	לכוון	make
tighten	להדק	make
loosen	לשחרר	make
balance	שיווי משקל	make
rotate	לסובב	make
direction	כיוון	make
angle	זווית	make
cube	קובייה	make
sphere	כדור תלת־ממדי	make
rectangle	מלבן	make
surface	פני שטח	make
bottom	תחתית	make
middle	אמצע	make
center	מרכז	make
opposite	ממול או הפוך	make
match	להתאים	make
classroom	כיתה	community
playground	מגרש משחקים	community
principal	מנהל בית ספר	community
classmate	חבר לכיתה	community
volunteer	מתנדב	community
artist	אמן	community
scientist	מדען	community
engineer	מהנדס	community
chef	שף	community
baker	אופה	community
farmer	חקלאי	community
dentist	רופא שיניים	community
nurse	אח או אחות במרפאה	community
doctor	רופא	community
clinic	מרפאה	community
hospital	בית חולים	community
appointment	פגישה שנקבע לה תור	community
healthy	בריא	community
sick	חולה	community
rest	לנוח	community
exercise	להתאמן	community
breathe	לנשום	community
breath	נשימה	community
pulse	דופק	community
headache	כאב ראש	community
knee	ברך	community
elbow	מרפק	community
ankle	קרסול	community
wrist	פרק כף היד	community
shoulder	כתף	community
chest	חזה	community
thumb	אגודל	community
finger	אצבע ביד	community
toe	אצבע ברגל	community
mouth	פה	community
teeth	שיניים	community
tongue	לשון	community
nose	אף	community
eye	עין	community
hair	שיער	community
skin	עור	community
heart	לב	community
stomach	בטן	community
bone	עצם	community
muscle	שריר	community
character	דמות	stories
author	מחבר	stories
poem	שיר כתוב	stories
chapter	פרק	stories
sentence	משפט	stories
title	כותרת	stories
cover	כריכה	stories
beginning	התחלה	stories
ending	סיום	stories
describe	לתאר	stories
dialogue	דו שיח	stories
message	הודעה	stories
joke	בדיחה	stories
secret	סוד	stories
surprise	הפתעה	stories
promise	הבטחה, או להבטיח	stories
imagination	דמיון	stories
pretend	להעמיד פנים	stories
perform	להופיע	stories
stage	במה	stories
audience	קהל	stories
instrument	כלי נגינה או מכשיר	stories
melody	מנגינה	stories
rhythm	קצב	stories
laughter	צחוק	stories
smile	חיוך	stories
laugh	לצחוק	stories
whisper	ללחוש	stories
sing	לשיר	stories
dance	לרקוד	stories
celebrate	לחגוג	stories
invite	להזמין	stories
invitation	הזמנה	stories
celebration	חגיגה	stories
solve	לפתור	stories
solution	פתרון	stories
clue	רמז	stories
opinion	דעה	stories
evidence	ראיה	stories
detail	פרט	stories
meaning	משמעות	stories
true	נכון	stories
false	לא נכון	stories
alphabet	אלפבית, סדר האותיות בשפה	school
vowel	תנועה, כמו הצליל אַ או אִי	school
consonant	עיצור, כמו הצליל מְ או סְ	school
syllable	הברה, חלק במילה שאומרים בפעימה אחת	school
rhyme	חרוז, מילים שסופן נשמע דומה	school
punctuation	סימני פיסוק, למשל נקודה ופסיק	school
comma	פסיק	school
paragraph	פסקה	school
heading	כותרת של חלק בטקסט	school
underline	למתוח קו מתחת למילה	school
highlight	להדגיש או לסמן בצבע	school
draft	טיוטה, גרסה ראשונה של כתיבה	school
revise	לתקן ולשפר טקסט או תוכנית	school
dictionary	מילון	school
definition	הגדרה, הסבר למשמעות של מילה	school
translate	לתרגם משפה לשפה	school
spelling	איות, סדר האותיות במילה	school
grammar	דקדוק, כללי בניית מילים ומשפטים	school
summary	סיכום קצר של העיקר	school
outline	ראשי פרקים או קווי מתאר	school
index	מפתח עניינים בסוף ספר	school
diagram	תרשים שמסביר מבנה או רעיון	school
label	תווית, למשל שם ליד חלק בתרשים	school
chart	תרשים להצגת מידע	school
graph	גרף להצגת נתונים	school
survey	סקר, איסוף תשובות ממספר אנשים	school
research	מחקר, בדיקה מסודרת של שאלה	school
source	מקור שממנו בא מידע	school
topic	נושא	school
worksheet	דף עבודה	school
bookmark	סימנייה	school
eraser	מחק	school
marker	טוש לסימון או לציור	school
stapler	שדכן לחיבור דפים	school
locker	תא אישי לשמירת חפצים	school
assembly	כינוס, למשל מפגש של כל בית הספר	school
recess	הפסקה בין שיעורים	school
addition	חיבור בחשבון	quantity
subtraction	חיסור בחשבון	quantity
multiply	להכפיל	quantity
divide	לחלק	quantity
sum	סכום, תוצאה של חיבור	quantity
total	הכמות הכוללת	quantity
product	מכפלה בחשבון, וגם מוצר	quantity
fraction	שבר, דרך לתאר חלק מתוך שלם	quantity
quarter	רבע	quantity
third	שליש, וגם שלישי בסדר	quantity
decimal	עשרוני, בשיטה המבוססת על עשר	quantity
percent	אחוז, חלק אחד מתוך מאה	quantity
average	ממוצע	quantity
estimate	לאמוד, לחשב בערך	quantity
equal	שווה	quantity
equation	משוואה	quantity
digit	ספרה	quantity
minus	מינוס, סימן חיסור	quantity
plus	פלוס, סימן חיבור	quantity
greater	גדול יותר	quantity
fewer	פחות פריטים שסופרים	quantity
odd	אי־זוגי במספרים, וגם מוזר	quantity
evenly	באופן שווה	quantity
triple	פי שלושה	quantity
million	מיליון	quantity
billion	מיליארד	quantity
dozen	תריסר, קבוצה של שנים עשר	quantity
perimeter	היקף, אורך הקו מסביב לצורה	quantity
area	שטח או אזור	quantity
volume	נפח, וגם עוצמת קול	quantity
capacity	קיבולת, הכמות שכלי יכול להכיל	quantity
unit	יחידה, למשל יחידת מידה	quantity
kilogram	קילוגרם, אלף גרם	quantity
gram	גרם, יחידת מסה	quantity
meter	מטר, יחידת אורך	quantity
centimeter	סנטימטר, מאית המטר	quantity
millimeter	מילימטר, אלפית המטר	quantity
kilometer	קילומטר, אלף מטר	quantity
liter	ליטר, יחידת נפח	quantity
milliliter	מיליליטר, אלפית הליטר	quantity
experiment	ניסוי	science
hypothesis	השערה שאפשר לבדוק	science
variable	משתנה, גודל שיכול לקבל ערכים שונים	science
sample	דגימה, חלק קטן שנלקח לבדיקה	science
lens	עדשה	science
microscope	מיקרוסקופ, מכשיר שמגדיל פרטים זעירים	science
thermometer	מדחום, מכשיר למדידת טמפרטורה	science
gravity	כבידה, כוח משיכה בין גופים	science
friction	חיכוך	science
density	צפיפות, כמות המסה ביחידת נפח	science
pressure	לחץ, למשל לחץ האוויר בגלגל	science
solid	מוצק	science
liquid	נוזל	science
gas	גז	science
vapor	אדים, חומר במצב גזי	science
evaporate	להתאדות, להפוך מנוזל לגז	science
condense	להתעבות, להפוך מגז לנוזל	science
crystal	גביש	science
mineral	מינרל, חומר טבעי בעל הרכב אופייני	science
oxygen	חמצן	science
carbon	פחמן	science
atom	אטום	science
molecule	מולקולה, אטומים המחוברים זה לזה	science
electricity	חשמל	science
circuit	מעגל, למשל מעגל חשמלי	science
wire	חוט מתכת, למשל חוט חשמל	science
insulate	לבודד, למשל מפני חום	science
absorb	לספוג	science
reflect	להחזיר אור או להשתקף	science
vibrate	לרטוט	science
transparent	שקוף	science
opaque	אטום לאור	science
flexible	גמיש	science
magnetic	מגנטי	science
solar	שמשי, קשור לשמש	science
lunar	ירחי, קשור לירח	science
eclipse	ליקוי חמה או ליקוי ירח	science
satellite	לוויין	science
galaxy	גלקסיה, מערכת גדולה של כוכבים	science
constellation	קבוצת כוכבים בעלת שם	science
crater	מכתש	science
habitat	בית גידול	nature
wildlife	חיות בר	nature
species	מין של יצור חי	nature
ecosystem	מערכת אקולוגית, יצורים וסביבתם	nature
climate	אקלים, דפוס מזג האוויר לאורך שנים	nature
season	עונה בשנה	nature
drought	בצורת	nature
flood	שיטפון או הצפה	nature
erosion	סחיפה של קרקע וסלע	nature
pollution	זיהום הסביבה	nature
recycle	למחזר	nature
reuse	להשתמש שוב	nature
compost	קומפוסט, דשן משאריות אורגניות	nature
litter	פסולת שהושלכה בסביבה	nature
conserve	לשמור על משאב ולהשתמש בו בחסכנות	nature
renewable	מתחדש, למשל מקור אנרגיה מתחדש	nature
freshwater	מים מתוקים, כמו ברוב הנהרות	nature
tide	גאות ושפל	nature
coast	חוף, אזור היבשה שליד הים	nature
glacier	קרחון	nature
volcano	הר געש	nature
earthquake	רעידת אדמה	nature
meadow	אחו, שדה עשב פתוח	nature
swamp	ביצה, שטח רטוב ובוצי	nature
rainforest	יער גשם	nature
coral	אלמוג	nature
reef	שונית	nature
pebble	אבן קטנה או חלוק נחל	nature
fossil	מאובן	nature
pollen	אבקה של פרחים	nature
sprout	נבט, וגם לנבוט	nature
stem	גבעול	nature
trunk	גזע עץ, וגם חדק של פיל	nature
petal	עלה כותרת של פרח	nature
thorn	קוץ	nature
moss	טחב	nature
mushroom	פטרייה	nature
acorn	בלוט, פרי עץ האלון	nature
mammal	יונק, בעל חיים שיונק חלב מאמו כשהוא צעיר	animals
reptile	זוחל	animals
amphibian	דו־חי, כמו צפרדע	animals
predator	טורף	animals
prey	טרף, בעל חיים שניצוד	animals
herd	עדר	animals
flock	להקה של ציפורים או עדר כבשים	animals
hive	כוורת	animals
burrow	מחילה באדמה	animals
fin	סנפיר	animals
beak	מקור של ציפור	animals
paw	כף רגל של בעל חיים	animals
hoof	פרסה	animals
whisker	שערת שפם של בעל חיים	animals
antler	קרן מסועפת של אייל	animals
chick	אפרוח או גוזל	animals
calf	עגל או עגלה, וגם שוק הרגל	animals
cub	גור של חיית בר	animals
tadpole	ראשן, שלב צעיר בחיי צפרדע	animals
caterpillar	זחל של פרפר או עש	animals
spider	עכביש	animals
octopus	תמנון	animals
jellyfish	מדוזה	animals
seahorse	סוסון ים	animals
penguin	פינגווין	animals
sparrow	דרור	animals
owl	ינשוף	animals
eagle	עיט	animals
hedgehog	קיפוד	animals
squirrel	סנאי	animals
otter	לוטרה	animals
giraffe	ג׳ירפה	animals
elephant	פיל	animals
camel	גמל	animals
keyboard	מקלדת	make
monitor	צג מחשב, וגם לעקוב	make
screen	מסך	make
tablet	מחשב לוח, טאבלט	make
printer	מדפסת	make
scanner	סורק	make
microphone	מיקרופון	make
speaker	רמקול, וגם מי שמדבר	make
headphones	אוזניות	make
charger	מטען חשמלי	make
cable	כבל	make
plug	תקע, וגם לחבר לשקע	make
device	מכשיר	make
robot	רובוט	make
sensor	חיישן	make
software	תוכנה	make
program	תוכנית, למשל תוכנת מחשב	make
code	קוד, למשל הוראות לתוכנה	make
folder	תיקייה	make
file	קובץ	make
save	לשמור	make
delete	למחוק	make
undo	לבטל את הפעולה האחרונה	make
download	להוריד קובץ למכשיר	make
upload	להעלות קובץ מהמכשיר	make
password	סיסמה	make
privacy	פרטיות	make
digital	דיגיטלי	make
pixel	פיקסל, נקודה זעירה בתמונה דיגיטלית	make
cursor	סמן על המסך	make
icon	סמל קטן, למשל סמל ליישום	make
network	רשת	make
version	גרסה	make
prototype	אב־טיפוס, דגם ראשוני לניסוי	make
skeleton	שלד	community
spine	עמוד השדרה	community
skull	גולגולת	community
joint	מפרק	community
lung	ריאה	community
rib	צלע בגוף	community
heel	עקב כף הרגל	community
palm	כף היד, וגם דקל	community
chin	סנטר	community
forehead	מצח	community
cheek	לחי	community
eyebrow	גבה	community
eyelid	עפעף	community
throat	גרון	community
blood	דם	community
heartbeat	פעימת לב	community
cough	שיעול, וגם להשתעל	community
sneeze	עיטוש, וגם להתעטש	community
fever	חום גוף גבוה	community
allergy	אלרגיה	community
bandage	תחבושת	community
recovery	החלמה או התאוששות	community
hygiene	היגיינה, הרגלים השומרים על ניקיון ובריאות	community
nutrition	תזונה	community
vitamin	ויטמין	community
protein	חלבון	community
portrait	דיוקן, תמונה של דמות	stories
landscape	נוף או ציור נוף	stories
canvas	בד ציור	stories
sculpture	פסל או אמנות הפיסול	stories
collage	קולאז׳, יצירה מחלקים מודבקים	stories
mosaic	פסיפס	stories
costume	תלבושת לדמות או להופעה	stories
puppet	בובה שמפעילים בהצגה	stories
rehearsal	חזרה לקראת הופעה	stories
applause	מחיאות כפיים	stories
choir	מקהלה	stories
orchestra	תזמורת	stories
conductor	מנצח או מנצחת על תזמורת, וגם מוליך	stories
violin	כינור	stories
flute	חליל	stories
trumpet	חצוצרה	stories
drum	תוף	stories
piano	פסנתר	stories
guitar	גיטרה	stories
composer	מלחין או מלחינה	stories
chorus	פזמון חוזר או מקהלה	stories
verse	בית בשיר	stories
beat	פעמה במוזיקה, וגם לנצח במשחק	stories
tempo	מפעם, מהירות הנגינה של קטע	stories
tune	לחן, וגם לכוון כלי נגינה	stories
coach	מאמן או מאמנת	movement
teammate	חבר או חברה לקבוצה	movement
referee	שופט או שופטת במשחק	movement
goal	שער במשחק, וגם מטרה	movement
whistle	משרוקית, וגם לשרוק	movement
medal	מדליה	movement
trophy	גביע ניצחון	movement
relay	מרוץ שליחים	movement
sprint	ריצה מהירה למרחק קצר	movement
jog	לרוץ ריצה קלה	movement
pace	קצב ההתקדמות	movement
lap	הקפה, וגם חיק	movement
lane	נתיב, למשל מסלול בבריכת שחייה	movement
racket	מחבט	movement
paddle	משוט קצר, וגם לחתור	movement
skate	להחליק על מחליקיים	movement
ski	סקי, וגם לגלוש בשלג	movement
baton	מקל שליחים, וגם שרביט ניצוח	movement
bounce	לקפוץ בחזרה אחרי פגיעה במשטח	movement
dribble	לכדרר	movement
pass	למסור כדור, וגם לעבור	movement
aim	לכוון אל מטרה	movement
target	מטרה	movement
stamina	סיבולת	movement
warmup	חימום לפני פעילות	movement
not	לא
so	כך
up	למעלה
well	טוב
as	כמו
good	טוב
then	אז
really	באמת
man	גבר
too	גם
way	דרך
down	למטה
very	מאוד
only	רק
over	מעל
little	קטן
thank	להודות
sure	בטוח
thing	דבר
life	חיים
maybe	אולי
other	אחר
away	הרחק
thought	מחשבה
better	עדיף
new	חדש
money	כסף
around	סביב
place	מקום
guy	בחור
old	ישן או מבוגר
nice	נחמד
believe	להאמין
girl	ילדה
someone	מישהו
every	כל
stay	להישאר
bad	רע
understand	להבין
car	מכונית
son	בן
dead	מת
mind	שכל
boy	ילד
job	עבודה
most	הכי
miss	להחטיא
actually	למעשה
once	פעם
head	ראש
also	גם
tonight	הערב
hard	קשה
school	בית ספר
end	סוף
problem	בעיה
lost	אבוד
police	משטרה
excuse	לסלוח
business	עסק
case	מקרה
die	למות
worry	לדאוג
hand	יד
beautiful	יפה
young	צעיר
part	חלק
exactly	בדיוק
kid	ילד
happen	לקרות
hit	להכות
easy	קל
somebody	מישהו
mine	שלי
body	גוף
sleep	לישון
chance	הזדמנות
dear	יקיר
fun	כיף
important	חשוב
set	מערכת
number	מספר
daughter	בת
hurt	להכאיב
wish	משאלה
moment	רגע
fight	להיאבק
married	נשוי
fire	אש
game	משחק
nobody	אף אחד
almost	כמעט
truth	אמת
lady	גברת
anymore	יותר
shot	זריקה
trouble	צרה
break	לשבור
war	מלחמה
city	עיר
trust	אמון
office	משרד
high	גבוה
couple	זוג
free	לשחרר
either	אחד משניים
power	עוצמה
bye	להתראות
buy	לקנות
front	חזית
hate	לשנוא
country	ארץ
clear	בהיר
order	סדר
lord	אדון
funny	מצחיק
alive	חי
pick	לבחור
cause	לגרום
ahead	קדימה
king	מלך
plan	לתכנן
dinner	ארוחת ערב
running	ריצה
boss	בוס
serious	רציני
company	חברה
uncle	דוד
poor	עני
possible	אפשרי
win	לזכות
glad	שמח
control	שליטה
drive	לנהוג
luck	מזל
air	אוויר
finally	בסוף
fast	מהיר
seem	להיראות
till	עד
sense	לחוש
lie	שקר
known	ידוע
dream	לחלום
sign	לחתום
bet	להתערב
coffee	קפה
date	פגישה
given	נתון
fault	תקלה
song	שיר
future	עתיד
wonderful	נהדר
drop	להפיל
step	צעד
absolutely	בהחלט
clean	נקי
piece	חתיכה
land	לנחות
wonder	פלא
quick	מהיר
figure	צורה
state	מדינה
strong	חסון
act	לפעול
weird	מוזר
law	חוק
report	כתבה
choice	בחירה
chief	ראש
strange	מוזר
general	גנרל
pain	כאב
class	כיתה
wake	להעיר
busy	עסוק
mistake	טעות
kiss	לנשוק
age	גיל
marry	להתחתן
sell	למכור
system	מערכת
suppose	להניח
movie	סרט קולנוע
completely	לגמרי
totally	לגמרי
forgive	לסלוח
information	מידע
instead	במקום
definitely	בטח
security	אבטחה
certainly	כמובן
film	סרט
wear	ללבוש
hotel	בית מלון
terrible	נורא
history	היסטוריה
seriously	ברצינות
forever	לעולם
except	מלבד
lovely	נחמד
handle	ידית
protect	להגן
swear	להישבע
situation	מצב
ring	טבעת, וגם לצלצל
army	צבא
fool	שוטה
attention	תשומת לב
club	מועדון
simple	פשוט
group	קבוצה
single	יחיד
sitting	ישיבה
join	להצטרף
fear	פחד
peace	שלום
normal	נורמלי
present	מתנה
enjoy	ליהנות
ground	קרקע
charge	לטעון סוללה, וגם תשלום
honor	כבוד
radio	רדיו
ball	כדור
quickly	מהר
gold	זהב
bar	מוט
mark	סימן
accident	תאונה
government	ממשלה
certain	ודאי
agree	להסכים
stick	מקל
offer	הצעה
smart	חכם
personal	אישי
record	להקליט
hide	להתחבא או להסתיר
bank	בנק
public	ציבורי
list	רשימה
tea	תה
forward	קדימה
park	פארק, וגם להחנות רכב
soul	נפש
rich	עשיר
respect	כבוד
mess	בלגן
tough	קשוח
cell	תא
within	בתוך
card	כרטיס
girlfriend	חברה
broken	שבור
judge	לשפוט
dare	להעז
relationship	קשר
prove	להוכיח
private	פרטי
seat	מושב
position	עמדה
realize	להבין פתאום
machine	מכונה
pleasure	תענוג
college	מכללה
cry	לבכות
boyfriend	חבר
queen	מלכה
apartment	דירה
upset	נסער
cute	חמוד
evil	רע
professor	פרופסור
contact	מגע
cop	שוטר
huge	ענקי
holy	קדוש
store	חנות
jail	כלא
lawyer	עורך דין
doubt	ספק
continue	להמשיך
shop	חנות
village	כפר
quit	להתפטר
field	שדה
difference	הבדל
plane	מטוס
gift	מתנה
truck	משאית
board	לוח
grab	לאחוז
stuck	תקוע
magic	קסם
support	לתמוך
reach	להגיע
immediately	תכף
experience	ניסיון או חוויה, וגם להתנסות
computer	מחשב
dirty	מלוכלך
arrest	לעצור
suddenly	פתאום
usually	בדרך כלל
knock	לדפוק
aunt	דודה
fat	שמן
final	סופי
address	כתובת
nervous	עצבני
decide	להחליט
press	ללחוץ
bother	להפריע
foot	כף רגל
blame	אשמה
type	להקליד
mission	משימה
heaven	שמים
race	מרוץ
further	הלאה
action	מעשה
price	מחיר
otherwise	אחרת
fit	להתאים
favor	טובה
notice	להבחין, וגם הודעה
director	מנהל
guard	לשמור
begin	להתחיל
spot	נקודה או כתם
innocent	תמים
narrator	מספר או מספרת של סיפור
enemy	אויב
battle	קרב
allow	להרשות
gay	הומו או לסבית
department	מחלקה
guilty	אשם
duty	חובה
destroy	להרוס
bunch	צרור
admit	להודות
witness	עד
arm	זרוע
steal	לגנוב
kick	לבעוט
twice	פעמיים
cross	לחצות
indeed	אכן
pregnant	הרה
waste	לבזבז
prince	נסיך
form	ליצור
mention	להזכיר
hole	נקב
track	לעקוב
lock	לנעול
leg	רגל
written	כתוב
complete	להשלים
fresh	טרי
weapon	כלי נשק
study	ללמוד
burn	להישרף
crowd	המון
spirit	נשמה
danger	סכנה
cost	לעלות
level	שלב
ray	קרן
band	להקה
apparently	כנראה
flight	טיסה
nature	טבע
raise	להעלות
client	לקוח
suspect	לחשוד
simply	פשוט
medical	רפואי
shame	בושה
majesty	הוד
famous	מפורסם
awful	נורא
large	גדול
grace	חן
weekend	סוף שבוע
lay	להניח
plenty	המון
faith	אמונה
beg	להתחנן
responsible	אחראי
military	צבא
opportunity	הזדמנות
common	נפוץ
justice	צדק
hall	היכל
main	ראשי
knife	סכין
necessary	הכרחי
princess	נסיכה
rose	ורד
note	פתק, וגם תו במנגינה
due	אמור לקרות במועד שנקבע
correct	נכון
apologize	להתנצל
language	שפה
several	כמה
restaurant	מסעדה
blind	עיוור
ghost	רוח רפאים
tight	צמוד
conversation	שיחה
hanging	תלוי
health	בריאות
rule	כלל
cousin	בן דוד
somehow	איכשהו
account	חשבון
angel	מלאך
practice	להתאמן
manager	מנהל
pardon	סליחה
vote	להצביע
super	מעולה, ממש טוב
natural	טבעי
cake	עוגה
freedom	חרות
operation	מבצע
challenge	אתגר
meat	בשר
monster	מפלצת
photo	תמונה
sight	מראה
fantastic	פנטסטי
serve	להגיש
investigation	חקירה
pack	לארוז
nonsense	שטות
project	פרויקט
trick	תחבולה
travel	לנסוע
criminal	פלילי
survive	לשרוד
feed	להזין
oil	שמן
forgotten	נשכח
remain	להישאר
original	מקורי
credit	אשראי
view	נוף
fill	למלא
condition	תנאי
sheriff	שריף
recognize	לזהות
jealous	מקנא
society	חברה
comfortable	נוח
guest	אורח
dry	יבש
release	לשחרר
pray	להתפלל
universe	יקום
prepare	להכין
wash	לשטוף
usual	רגיל
prefer	להעדיף
aware	מודע
base	בסיס
proof	הוכחה
cream	שמנת
noise	רעש
social	חברתי
brilliant	מבריק
tie	לקשור
purpose	תכלית
lately	לאחרונה
suggest	להציע
joy	שמחה
issue	סוגיה
process	תהליך
weak	חלש
lonely	בודד
happiness	שמחה
tiny	זעיר
property	רכוש
settle	להתיישב במקום קבוע
gang	כנופיה
bite	לנשוך
surgery	ניתוח
babe	תינוק או תינוקת
ancient	קדמון
handsome	נאה
staff	צוות
introduce	להציג
fate	גורל
recently	לאחרונה
slowly	לאט
alarm	אזעקה
member	חבר
enter	להיכנס
pig	חזיר
model	מודל
medicine	תרופה
access	גישה
flat	שטוח
easily	בקלות
style	סגנון
spare	נוסף למקרה הצורך
speech	נאום
shake	לרעוד
remind	להזכיר
post	עמוד
damage	להזיק
silence	שקט
success	הצלחה
wet	רטוב
amount	כמות
manage	להסתדר
safety	בטיחות
block	לחסום
contract	חוזה
dig	לחפור
trade	סחר
football	כדורגל
reality	מציאות
spread	לפרוש
sudden	פתאומי
castle	טירה
hidden	חבוי
personally	אישית
permission	רשות
regret	להתחרט
subject	נושא
ill	חולה
mood	מצב רוח
owner	בעל
loss	אבדה
secretary	מזכיר
revenge	נקמה
rent	לשכור
connection	קשר
assistant	עוזר
foreign	זר
century	מאה
farm	משק
obvious	ברור
goodness	טוב
university	אוניברסיטה
genius	גאון
ruin	להרוס או לקלקל
liar	שקרן
tour	טיול
thief	גנב
competition	תחרות
smith	נפח
crash	להתרסק
lower	להנמיך
defense	הגנה
event	אירוע
royal	מלכותי
cheap	זול
romantic	רומנטי
fortune	מזל
avoid	להימנע
telephone	לטלפן
giant	ענקי
scare	להפחיד
period	תקופה
political	פוליטי
player	שחקן
repeat	לחזור על דבר
suck	למצוץ
proper	תקין
bath	אמבטיה
horn	קרן
eventually	לימים
fixed	קבוע
request	בקשה
data	מידע
positive	חיובי
deliver	למסור
temple	מקדש
scary	מפחיד
regular	רגיל
official	רשמי
switch	מתג
grave	קבר
chase	מרדף
role	תפקיד
affair	עניין
shock	הלם
pizza	פיצה
image	תמונה או דמות
suffer	לסבול
appear	להופיע
chocolate	שוקולד
mercy	רחמים
poison	רעל
drove	נהג ברכב
wound	לפצוע
hunt	לצוד
disease	מחלה
winner	מנצח
council	מועצה
crack	סדק
threat	איום
jenny	אתון
physical	גופני
below	מתחת
march	לצעוד
advantage	יתרון
pure	טהור
dawn	שחר
effect	השפעה או תוצאה
spell	לאיית, וגם לחש קסמים
awake	ער
violence	אלימות
modern	מודרני
concern	דאגה
available	זמין
factory	מפעל
value	ערך, וגם להעריך
central	מרכזי
taxi	מונית
desire	לחפוץ
monkey	קוף
miracle	נס
hook	וו
protection	הגנה
treatment	טיפול
disappear	להיעלם
treasure	אוצר
rescue	להציל
chatter	לברבר
governor	מושל
text	טקסט
literally	פשוטו כמשמעו
remove	להסיר
performance	הופעה
rate	קצב
scream	לצרוח
vehicle	כלי רכב
dean	דיקן
tied	קשור
load	להעמיס
former	לשעבר
holiday	חג
sue	לתבוע
arrive	להגיע
tip	קצה
fail	להיכשל
bride	כלה
penny	פני
claim	לטעון
friendship	ידידות
theme	נושא מרכזי
dragon	דרקון
cast	צוות השחקנים
junior	זוטר
silent	שקט
punch	אגרוף
intelligence	תבונה
borrow	לקחת בהשאלה
popular	פופולרי
witch	מכשפה
warn	להזהיר
dust	אבק
presence	נוכחות
therefore	לכן
technology	טכנולוגיה
toast	לקלות
wise	חכם
wolf	זאב
precious	יקר ערך
exchange	להחליף
beast	בהמה
drag	לגרור
cab	מונית
creature	יצור
fourth	רביעי
shift	משמרת
direct	ישיר
row	שורה
twenty	עשרים
series	סדרה
section	קטע
sale	מכירה
destiny	גורל
cure	מרפא
armed	חמוש
rare	נדיר
grade	ציון
tower	מגדל
schedule	לוח זמנים
victor	מנצח
sacrifice	להקריב
prisoner	אסיר
pie	פשטידה
effort	מאמץ
youth	נעורים
ambulance	אמבולנס
sin	חטא
progress	התקדמות
campaign	מערכה
vision	חזון
reporter	כתב
alien	חייזר, וגם זר
defend	להגן
trace	עקבה
magazine	מגזין
dump	מזבלה
merry	שמח
zone	אזור
senior	ותיק
emperor	קיסר
incident	תקרית
lily	שושן
friendly	ידידותי
chosen	נבחר
anger	כעס
spy	מרגל
sharp	חד
kingdom	ממלכה
sometime	מתישהו
similar	דומה
chain	שרשרת
bull	פר
gorgeous	יפהפה
writer	סופר
empire	אימפריה
hire	לשכור
estate	נחלה
movement	תנועה
object	פריט
loser	מפסידן
politics	פוליטיקה
despite	למרות
conference	ועידה
episode	פרק בסדרה
prize	פרס
debt	חוב
approach	להתקרב
stock	מלאי
normally	בדרך כלל
authority	סמכות
current	נוכחי, וגם זרם
nightmare	סיוט
glory	תפארת
agency	סוכנות
border	גבול
reputation	מוניטין
yard	חצר
beloved	אהוב
lack	מחסור
flesh	בשר
secure	לאבטח
emotional	רגשי
reward	פרס
theater	תאטרון
extraordinary	יוצא מן הכלל
chat	שיחה
mummy	מומיה
bay	מפרץ
slip	להחליק
background	רקע
garbage	זבל
panic	פניקה
agreement	הסכם
tiger	טיגריס
culture	תרבות
saint	קדוש
task	משימה
district	מחוז
naturally	באופן טבעי
guarantee	לערוב
gather	לאסוף
policy	מדיניות
childhood	ילדות
bow	להשתחוות
disaster	אסון
revolution	מהפכה
crown	כתר
identity	זהות
impressive	מרשים
committee	ועדה
delivery	משלוח
advance	להתקדם
swing	להתנדנד
capital	עיר בירה, וגם הון
dirt	לכלוך
deny	להכחיש
urgent	דחוף
explanation	הסבר
slave	עבד
cruel	אכזרי
mask	מסכה
behave	להתנהג
bury	לקבור
massive	מסיבי
struggle	להיאבק
dish	תבשיל
channel	אפיק
swimming	שחייה
daily	יומי
basement	מרתף
navy	חיל ים
article	מאמר
transfer	להעביר
quality	איכות
roman	רומי
shy	ביישן
closet	ארון
coward	פחדן
flash	הבזק
siren	צפירה
supply	אספקה
sensitive	רגיש
dollar	דולר
tone	טון
demand	לדרוש
confess	להודות
drama	דרמה
sandwich	כריך
package	חבילה
possibility	אפשרות
express	להביע
miserable	עלוב
shine	לזרוח
assault	תקיפה
argue	לטעון
trail	שביל
accent	מבטא
mobile	נייד
customer	לקוח
charity	צדקה
flag	דגל
wallet	ארנק
shout	לצעוק
reaction	תגובה
concert	קונצרט
singer	זמר
diamond	יהלום
defeat	תבוסה
ceremony	טקס
fifth	חמישי
crisis	משבר
bud	ניצן
commissioner	נציב
rip	לקרוע
mysterious	מסתורי
sweat	להזיע
comfort	נוחות
surrender	להיכנע
crush	למחוץ
stress	לחץ נפשי
comrade	חבר
noble	אציל
legend	אגדה
golf	גולף
tax	מס
insist	להתעקש
selfish	אנוכי
champion	אלוף
therapy	טיפול
sauce	רוטב
servant	משרת
generation	דור
financial	כספי
script	תסריט
degree	מעלה, למשל במעלות חום
painful	מכאיב
religion	דת
fuel	דלק
influence	להשפיע
virus	וירוס
plain	פשוט
recent	מהזמן האחרון
contest	תחרות
distant	רחוק
motion	תנועה
seal	כלב ים
standard	תקן
inform	להודיע
gentle	עדין
status	מעמד
purse	ארנק
confession	הודאה
response	תגובה
turkey	תרנגול הודו
toy	צעצוע
generous	נדיב
link	קשר
underground	מתחת לאדמה
religious	דתי
surveillance	מעקב
vampire	ערפד
routine	שגרתי
tribe	שבט
deputy	סגן
headquarters	מפקדה
spit	לירוק
bug	חרק
nerve	עצב
stake	יתד
proceed	להתקדם
traitor	בוגד
patience	סבלנות
cage	כלוב
concentrate	להתרכז
sport	ספורט
basic	יסודי
electric	חשמלי
pleasant	נעים
nail	מסמר
western	מערבי
environment	סביבה
ease	להקל
interrupt	להפריע
beep	צפצוף
election	בחירות
complex	מורכב
frozen	קפוא
skip	לדלג
conscience	מצפון
hail	ברד
wrap	לעטוף
reasonable	סביר
festival	פסטיבל
bishop	בישוף
defendant	נאשם
benefit	תועלת
territory	שטח
apology	התנצלות
thus	כך
mouse	עכבר
pit	בור
rotten	רקוב
paradise	גן עדן
organization	ארגון
exam	בחינה
comment	הערה
activity	פעילות
frame	מסגרת
knight	אביר
habit	הרגל
shelter	מקלט
flow	לזרום
prevent	למנוע
lend	להשאיל
monk	נזיר
produce	להפיק
existence	קיום
belly	בטן
actress	שחקנית
chairman	יושב ראש
tattoo	לקעקע
fence	גדר
confident	בטוח בעצמו
mistaken	שגוי
limit	להגביל
policeman	שוטר
precisely	בדיוק
underwear	בגדים תחתונים
reveal	לחשוף
personality	אישיות
worker	עובד
pope	אפיפיור
intelligent	נבון
relief	הקלה
host	מנחה
patrol	סיור
circus	קרקס
signature	חתימה
pat	לטפוח
yell	לצעוק
pitch	גובה הצליל
hammer	פטיש
helicopter	מסוק
charm	להקסים
kit	ערכה
photograph	תצלום
offense	עבירה
citizen	אזרח
twelve	שנים עשר
humanity	אנושות
profile	פרופיל
gene	גן תורשתי
shed	סככה
minor	קטין
scientific	מדעי
rocket	רקטה
intense	עז
respond	להגיב
thirty	שלושים
investigate	לחקור
stable	יציב
capture	ללכוד או לתפוס
bush	שיח
increase	להגביר
chop	לקצוץ
commercial	מסחרי
engagement	אירוסין
worthy	ראוי
scale	מאזני שקילה
academy	אקדמיה
transport	להוביל, וגם תחבורה
shark	כריש
succeed	להצליח
destruction	הרס
romance	רומן
pin	סיכה
drill	מקדחה
necklace	שרשרת לצוואר
loyalty	נאמנות
junk	גרוטאה
southern	דרומי
liver	כבד, איבר בגוף
surgeon	מנתח
dancer	רקדן
remote	רחוק
sandy	חולי
strategy	אסטרטגיה
album	אלבום
helpful	מועיל
powder	אבקה
alley	סמטה
pole	מוט
fighter	לוחם
highway	כביש מהיר
blade	להב
diet	תפריט תזונתי
jet	מטוס סילון או זרם נוזל
moral	מוסרי
grief	יגון
random	אקראי
active	פעיל
driven	מונע
novel	רומן
peaceful	שקט
aid	סיוע
core	ליבה
jam	ריבה
punish	להעניש
tap	ברז
string	חוט
bitter	מר
propose	להציע
abuse	להתעלל
beard	זקן
salary	שכר
disturb	להפריע
maintain	לתחזק
wealth	הון
possession	בעלות
upper	עליון
tale	סיפור
colleague	עמית
warehouse	מחסן
shore	חוף
net	רשת
insult	להעליב
heal	להבריא
appeal	לערער
crane	עגורן
enormous	עצום
testimony	עדות
praise	שבח
fraud	הונאה
raw	לא מבושל
tense	מתוח
management	הנהלה
assignment	מטלה
comedy	קומדיה
facility	מתקן
appropriate	הולם
symbol	סמל
ambassador	שגריר
pile	ערמה
soda	סודה
differently	אחרת
tube	שפופרת
superior	נעלה
expression	הבעה
currently	כיום
throne	כס
deadly	קטלני
tooth	שן
wicked	רע
native	יליד
poetry	שירה
goddess	אלילה
anxious	חרד
basketball	כדורסל
appearance	מראה חיצוני
musical	מחזמר
payment	תשלום
structure	מבנה
lazy	עצל
squeeze	לסחוט
admire	להעריץ
entry	כניסה
injury	פציעה
burden	נטל
mount	לטפס על
motel	מוטל
cinema	קולנוע
reception	קבלה
statue	פסל
brick	לבנה
abandon	לנטוש
recommend	להמליץ
pill	גלולה
delay	לעכב
rub	לשפשף
badge	תג
function	לתפקד
foundation	יסוד
labor	עבודה
waiter	מלצר
log	בול עץ, וגם יומן רישום
polish	לצחצח
weed	עשב שוטה
pub	פאב
budget	תקציב
temporary	זמני
effective	יעיל
lamb	שה
plot	עלילה
proposal	הצעה
recover	להתאושש
leak	לדלוף
item	פריט
affect	להשפיע
forbidden	אסור
patch	טלאי
necessarily	בהכרח
creative	יצירתי
betray	לבגוד
cowboy	רועה בקר
discovery	תגלית
pump	משאבה, או לשאוב
counter	דלפק, וגם מונה
coin	מטבע
marine	ימי
sack	שק
require	לדרוש
medication	תרופה
analysis	ניתוח נתונים או פרטים
employee	עובד
height	גובה
chemical	כימי
fund	קרן
phase	שלב
fleet	צי
editor	עורך
whip	שוט
region	אזור
temper	מזג
discussion	דיון
operate	לתפעל
contrary	מנוגד
nut	אגוז
tennis	טניס
delicate	עדין
grandson	נכד
method	שיטה
permit	להתיר
northern	צפוני
nowadays	כיום
zoo	גן חיות
technique	טכניקה
diary	יומן
wagon	קרון
click	קליק
forgiveness	סליחה
permanent	קבוע
interfere	להתערב
polite	אדיב
swallow	לבלוע
conduct	לנהל
avenue	שדרה
investment	השקעה
absurd	חסר היגיון
tag	תג
ash	אפר
leather	עור
conspiracy	קשר חשאי
guardian	אפוטרופוס
terror	אימה
tire	צמיג
parade	תהלוכה
halt	לעצור
steam	אדי מים
pearl	פנינה
soccer	כדורגל
cattle	בקר
fairly	די
fee	דמי תשלום
radiation	קרינה
specifically	במפורש
explode	להתפוצץ
hunger	רעב
develop	להתפתח
severe	חמור
vital	חיוני
bureau	לשכה
cart	עגלה
nap	תנומה
announce	להכריז
luggage	כבודה
groom	חתן
lighter	מצית
alliance	ברית
drown	לטבוע
alike	דומה
dough	בצק
spiritual	רוחני
arrival	הגעה
stink	צחנה
shield	מגן
scan	לסרוק
electronic	אלקטרוני
counsel	לייעץ
dignity	כבוד
gossip	רכילות
humble	צנוע
impress	להרשים
bump	בליטה
supreme	עליון
excitement	התרגשות
document	מסמך
broad	רחב
stare	לבהות
hut	צריף
puppy	כלבלב
announcement	הכרזה
deposit	הפקדה
advise	לייעץ
lecture	להרצות
skinny	רזה
include	לכלול
assistance	סיוע
determine	לקבוע
lamp	מנורה
practical	מעשי
rubber	גומי
beam	אלומת אור
poet	משורר
counselor	יועץ
carpet	שטיח
eastern	מזרחי
toss	להטיל
lip	שפה
anonymous	אלמוני
error	טעות
visitor	מבקר
react	להגיב
protest	מחאה
embrace	לחבק
theft	גנבה
harsh	קשוח
faithful	נאמן
flame	להבה
photographer	צלם
silk	משי
cemetery	בית קברות
emotion	רגש
era	תקופה
swell	לתפוח
feast	סעודה חגיגית
application	אפליקציה
profession	מקצוע
bench	ספסל
aircraft	כלי טיס
significant	משמעותי
embassy	שגרירות
display	להציג
twin	תאום
sorrow	צער
quote	ציטוט
bargain	עסקה משתלמת
pepper	פלפל, תבלין או ירק
scar	צלקת
envelope	מעטפה
belief	אמונה
rusty	חלוד
alternative	חלופה
folk	עממי
cruise	שיוט
primary	עיקרי
motorcycle	אופנוע
cargo	מטען
barrel	חבית
dull	קהה
grip	אחיזה
rumor	שמועה
eleven	אחד עשר
ginger	זנגביל
gallery	גלריה
fist	אגרוף
improve	להשתפר
creation	בריאה
tension	מתח
certificate	תעודה
bold	אמיץ
envy	קנאה
dial	חוגה
coal	פחם
paranoid	פרנואידי
villa	וילה
faint	להתעלף
comic	קומי
forbid	לאסור
perspective	נקודת מבט
pierce	לנקב
cycle	מחזור
accidentally	בטעות, בלי להתכוון
conclusion	מסקנה
importance	חשיבות
sweep	לטאטא
hatred	שנאה
tub	גיגית
campus	קמפוס
institute	מכון
therapist	מטפל
compete	להתחרות
compliment	להחמיא
worship	לסגוד
residence	מגורים
myth	מיתוס
formal	רשמי
technical	טכני
rod	מוט
shepherd	רועה
brutal	אכזרי
retire	לפרוש
overcome	להתגבר
inspiration	השראה
suggestion	הצעה
dummy	בובת דמה
sailor	מלח
bass	בס
picnic	פיקניק
idol	אליל
rank	דרגה
strict	מחמיר
clerk	פקיד
consciousness	תודעה
examine	לבדוק
passage	מעבר
outer	חיצוני
element	יסוד
balloon	בלון
spray	תרסיס
eternity	נצח
crawl	לזחול
slice	לפרוס
lick	ללקק
concrete	בטון
sausage	נקניק
genetic	גנטי
subway	רכבת תחתית
creep	להתגנב
scheme	תוכנית
invasion	פלישה
discipline	משמעת
absence	היעדרות
philosophy	פילוסופיה
reed	קנה סוף
scent	ריח
naive	נאיבי
daylight	אור יום
consent	הסכמה
puzzle	חידה
disagree	לא להסכים
wizard	אשף
celebrity	ידוען
convenient	נוח
bonus	בונוס
sector	מגזר
income	הכנסה
suspicion	חשד
recipe	מתכון
lobby	מבואה
declare	להכריז
hockey	הוקי
bubble	בועה
maximum	מקסימום
carriage	כרכרה
cellar	מרתף
mortal	בן תמותה
associate	לקשור
honesty	כנות
mature	בשל
deed	מעשה
pirate	שודד ים
platform	רציף
illusion	אשליה
mill	טחנה
mole	חפרפרת
prosecution	תביעה
fatal	קטלני
enterprise	מיזם
lesbian	לסבית
roast	צלי
website	אתר אינטרנט
negotiate	לנהל משא ומתן
collapse	להתמוטט
minimum	מינימום
civilization	תרבות
wealthy	עשיר
depression	דיכאון
sleepy	ישנוני
static	סטטי
disgrace	חרפה
approval	אישור
snack	חטיף
ditch	תעלה
chuckle	לצחקק
bore	לשעמם
waitress	מלצרית
rebel	מורד או מורדת
reply	לענות
sympathy	אהדה
column	טור
sigh	אנחה
hallway	מסדרון
confusion	בלבול
forty	ארבעים
brass	פליז
tasty	טעים
chemistry	כימיה
ego	אגו
tan	להשתזף
companion	חבר
worm	תולעת
establish	לכונן
presentation	מצגת
administration	מינהל, ניהול
lawn	מדשאה
opponent	יריב
convention	ועידה
innocence	תמימות
painter	צייר
assist	לעזור
civilian	אזרח שאינו חייל
seventh	שביעי
championship	אליפות
ballet	בלט
curiosity	סקרנות
corps	חיל
fog	ערפל
flu	שפעת
hint	רמז
peanut	בוטן
bracelet	צמיד
contain	להכיל
arrogant	יהיר
receipt	קבלה
homeland	מולדת
leap	קפיצה
jar	צנצנת
approximately	בערך
colony	מושבה
violet	סגול
harvest	לקצור
relaxed	רגוע
buffalo	תאו
armor	שריון
leadership	מנהיגות
racist	גזען
occupied	תפוס או עסוק
correctly	נכון
villain	נבל
factor	גורם
reserve	שמורה
independence	עצמאות
medium	בינוני
reliable	אמין
breach	להפר
echo	הד
manual	ידני
pursue	לרדוף
revolutionary	מהפכן
tribal	שבטי
occur	להתרחש
stamp	בול
torch	לפיד
annual	שנתי
stall	דוכן
legacy	מורשת
riot	מהומה
literature	ספרות
transmission	העברה
sequence	רצף
sole	סוליה
anxiety	חרדה
tolerate	לסבול
dice	קוביות משחק
orphan	יתום
scenario	תרחיש
lipstick	שפתון
hobby	תחביב
hatch	לבקוע
fragile	שביר
fiction	ספרות בדיונית
pose	תנוחה
salute	להצדיע
cent	סנט
calendar	לוח שנה
suitable	מתאים
fluid	חומר זורם
scholarship	מלגה
translation	תרגום
cricket	צרצר
initial	ראשוני
laboratory	מעבדה
hostile	עוין
cultural	תרבותי
update	עדכון
rash	פריחה
representative	נציג
distress	מצוקה
telegram	מברק
dip	לטבול
magician	קוסם
conquer	לכבוש
jealousy	קנאה
pudding	רפרפת
bloom	לפרוח
corporation	תאגיד
disorder	הפרעה
sadness	צער
cease	להפסיק
prescription	מרשם
marina	מעגנה
oak	אלון
sofa	ספה
conscious	בהכרה
olive	זית
straw	קש
dam	סכר
accuse	להאשים
weigh	לשקול
cue	אות
loop	לולאה
salmon	דג סלמון
bizarre	מוזר
wig	פאה
confidential	חסוי
pursuit	מרדף
invention	המצאה
replacement	החלפה
flee	להימלט
slim	רזה
objective	יעד
restore	להחזיר
corridor	מסדרון
embarrass	להביך
database	מאגר מידע
encourage	לעודד
expense	הוצאה
occasionally	לפעמים
intact	שלם
identical	זהה
clip	אטב
resign	להתפטר
organic	אורגני
mug	ספל
iris	קשתית
crow	עורב
fountain	מזרקה
observation	תצפית
legitimate	לגיטימי
sting	עקיצה
brake	בלם
vengeance	נקמה
vacuum	ריק, וגם לשאוב אבק
endure	לשאת
potter	קדר
corrupt	להשחית
investigator	חוקר
gap	פער
institution	מוסד
custom	מנהג
pension	פנסיה
reduce	להפחית
peg	יתד
accountant	רואה חשבון
stadium	אצטדיון
ignorant	חסר ידע
salvation	ישועה
maintenance	תחזוקה
discount	הנחה
modest	צנוע
grain	גרגיר
pinky	זרת
cord	חבל דק או כבל חשמל
origin	מוצא
corruption	שחיתות
shutter	תריס
canal	תעלה
shade	צל
guidance	הדרכה
hence	לפיכך
rival	יריב
wander	לנדוד
purchase	לקנות
cult	כת
granddaughter	נכדה
supervisor	מפקח
submit	להגיש
resident	תושב
stew	נזיד
frequency	תדירות
spark	ניצוץ
globe	גלובוס
peak	פסגה
hollow	חלול
radical	רדיקלי
stunning	מדהים
breed	גזע של בעלי חיים
architect	אדריכל
delta	דלתא
dose	מנה
haul	לגרור
bolt	בריח
autograph	חתימה
essence	מהות
wardrobe	ארון בגדים
pumpkin	דלעת
interior	פנים
anchor	לעגון
urge	דחף
strain	מאמץ
compassion	חמלה
examination	מבחן
additional	נוסף
ridge	רכס
heavenly	שמימי
canyon	קניון
rack	מתקן אחסון
decade	עשור
pigeon	יונה
stir	לבחוש
fitting	הולם
tuna	טונה
cardinal	חשמן
altar	מזבח
lounge	טרקלין
dimension	ממד
choke	לחנוק
rug	שטיח
jaw	לסת
mortgage	משכנתה
rapidly	במהירות
shipment	משלוח
vest	אפוד
relation	יחס
fare	מחיר הנסיעה
mechanical	מכני
artificial	מלאכותי
burial	קבורה
vow	נדר
bake	לאפות
layer	שכבה
swan	ברבור
dispatch	לשלוח
consideration	שיקול
transplant	להשתיל
loneliness	בדידות
frost	כפור
registration	הרשמה
asylum	מקלט
blunt	קהה
barrier	מחסום
supposedly	לכאורה
hunch	תחושת בטן
stain	כתם
syndrome	תסמונת
hairy	שעיר
childish	ילדותי
ambush	לארוב
politician	פוליטיקאי
violation	הפרה
pod	תרמיל זרעים
universal	אוניברסלי
cane	קנה
avenge	לנקום
doe	איילה
outcome	תוצאה
exotic	אקזוטי
eighth	שמיני
stack	ערמה
departure	יציאה
finch	פרוש
surf	לגלוש
frighten	להפחיד
spaghetti	ספגטי
generator	מחולל
federation	פדרציה
untie	להתיר קשר
hay	חציר
continent	יבשת
organize	לארגן
noisy	רעשני
robe	גלימה
voyage	מסע
grill	לצלות
occupation	מקצוע
shin	קדמת הרגל מתחת לברך
define	להגדיר
urine	שתן
reject	לדחות
hurricane	הוריקן
publish	לפרסם
ironic	אירוני
farther	רחוק יותר
coconut	קוקוס
acknowledge	להכיר בעובדה
sip	לגימה
terminal	סופי
exhibition	תערוכה
supermarket	מרכול
pier	מזח
hereby	בזאת
psychology	פסיכולוגיה
keeper	שומר
collector	אספן
physician	רופא
exposure	חשיפה
glow	לזהור
submarine	צוללת
proposition	טענה
joker	בדחן
astronaut	אסטרונאוט
porch	מרפסת
boil	לרתוח
garlic	שום
sushi	סושי
shaft	פיר
treaty	אמנה
dagger	פגיון
handwriting	כתב יד
mock	ללגלג
virtue	מידה טובה
attraction	משיכה
peel	לקלף
petrol	בנזין
peach	אפרסק
selection	בחירה
alongside	ליד
nerd	חנון
grasp	לתפוס
quarrel	ריב
fury	זעם
lively	מלא חיים
sticky	דביק
reign	למשול
primitive	קדום
mint	נענע
fuse	נתיך
recognition	הכרה
shovel	את חפירה
atomic	אטומי
urban	עירוני
caution	זהירות
obligation	חובה
sleeve	שרוול
millionaire	מיליונר
cheerful	שמח
comet	שביט
offend	להעליב
instructor	מדריך
drift	להיסחף
doom	אבדון
edition	מהדורה
preacher	דרשן
demonstrate	להדגים
beggar	קבצן
raven	עורב שחור גדול
activate	להפעיל
swap	להחליף
blink	למצמץ
injection	זריקה
reform	רפורמה
formation	יצירה
unemployed	מובטל
antique	עתיק
hysterical	היסטרי
employment	תעסוקה
dodge	להתחמק
mule	פרד
vegetable	ירק
phenomenon	תופעה
ape	קוף אדם
probe	גשושית
rebellion	מרד
barber	מעצב שיער לגברים
aged	זקן
stray	תועה
void	ריק
rabbi	רב
infinite	אינסופי
veil	הינומה
mentor	מדריך
arena	זירה
battalion	גדוד
acquaintance	מכר
dinosaur	דינוזאור
container	מכל
cupboard	ארון
surgical	כירורגי
elderly	זקן
crop	יבול
dove	יונה, כמו יונת השלום
lizard	לטאה
tab	לשונית
comb	מסרק
norm	נורמה
superb	נפלא
righteous	צדיק
refuge	מפלט
onion	בצל
thirst	צמא
select	לבחור
visa	אשרה
spice	תבלין
herb	צמח תבלין או מרפא
invent	להמציא
thirteen	שלושה עשר
mustard	חרדל
transportation	תחבורה
weep	לבכות
trainer	מאמן
janitor	איש תחזוקה
jasmine	יסמין
womb	רחם
blossom	לפרוח
eighteen	שמונה עשר
aspect	היבט
relate	לקשור
lemonade	לימונדה
biology	ביולוגיה
fundamental	יסודי
splash	להשפריץ
exile	גלות
aspirin	אספירין
authentic	אמיתי ומקורי
summit	פסגה
province	מחוז
strawberry	תות שדה
swift	מהיר
token	אסימון
diagnosis	אבחנה
ninth	תשיעי
extension	הארכה
recommendation	המלצה
toll	אגרה
petition	עצומה
jasper	ישפה
boxer	מתאגרף
mechanism	מנגנון
sage	חכם
weekly	שבועי
obtain	להשיג
fourteen	ארבעה עשר
gorilla	גורילה
flirt	לפלרטט
establishment	הקמה
dwarf	גמד
lump	גוש
diplomatic	דיפלומטי
fax	פקס
partial	חלקי
gaze	מבט
donate	לתרום
relieve	להקל
vegetarian	צמחוני
robber	שודד
convent	מנזר
poppy	פרג
conservative	שמרן
dismiss	לשלח
slavery	עבדות
parallel	מקביל
pyramid	פירמידה
hum	לזמזם
cement	מלט
comedian	קומיקאי
inventory	מלאי
imaginary	דמיוני
cereal	דגני בוקר או דגן
portion	מנה
zoom	להתקרב בתמונה
despise	לבוז
babysitter	שמרטף
wrath	כעס עז
impulse	דחף
sew	לתפור
nickel	ניקל
rag	סמרטוט
confuse	לבלבל
bathtub	אמבטיה
regime	משטר
contempt	בוז
wage	שכר
relatively	יחסית
brigade	חטיבה
merchandise	סחורה
slippery	חלקלק
lookout	תצפיתן או נקודת תצפית
foam	קצף
glimpse	הצצה
compensation	תמורה
sane	שפוי
currency	מטבע
radius	רדיוס, המרחק ממרכז המעגל לשפתו
peek	להציץ
toad	קרפדה
souvenir	מזכרת
stitch	תפר, או לתפור
mercury	כספית
monastery	מנזר
ignorance	בורות
creator	יוצר
artery	עורק
distribution	הפצה
juicy	עסיסי
foreigner	זר
employer	מעסיק
preparation	הכנה
juvenile	צעיר
kitten	חתלתול
contribution	תרומה
tractor	טרקטור
devotion	נאמנות
ox	שור
vase	אגרטל
glance	להציץ
collective	משותף לקבוצה
willow	עץ ערבה
server	שרת
mat	מחצלת
introduction	מבוא
barge	דוברה, סירה שטוחה להובלה
absent	נעדר
prophecy	נבואה
strap	רצועה
embarrassment	מבוכה
vanilla	וניל
beacon	משואה
handkerchief	מטפחת
translator	מתרגם
understandable	מובן
yuan	יואן
banner	כרזה או דגל
publicly	בפומבי
academic	אקדמאי
transition	מעבר
category	קטגוריה
cautious	זהיר
banquet	סעודה
admission	כניסה או קבלה למקום
pharmacy	בית מרקחת
altitude	גובה מעל פני הים או הקרקע
grind	לטחון
sniff	לרחרח
cabbage	כרוב
parlor	טרקלין
feminine	נשי
partly	חלקית
insight	תובנה
ripe	בשל
decline	לדחות
inherit	לרשת
fang	ניב
gigantic	ענקי
tenth	עשירי
headmaster	מנהל בית ספר
yield	להניב או לתת זכות קדימה
mosque	מסגד
chilly	צונן
pickle	מלפפון חמוץ
secondary	משני
monthly	חודשי
tickle	לדגדג
cuff	חפת
propaganda	תעמולה
doorstep	מפתן הדלת
cathedral	קתדרלה
slot	חריץ
reader	קורא
seventeen	שבעה עשר
roam	לנדוד
extract	תמצית
unity	אחדות
riddle	חידה
sunglasses	משקפי שמש
geek	חובב נלהב של תחום מסוים
publisher	מוציא לאור
falcon	בז
infant	תינוק
humiliate	להשפיל
hydrogen	מימן
vocal	קולי
kindergarten	גן ילדים
dripping	טפטוף
merciful	רחום
adapt	להתאים
frontier	אזור גבול
isolation	בידוד
ribbon	סרט
buckle	אבזם
yogurt	יוגורט
packet	חפיסה
kite	עפיפון
lime	ליים, פרי הדר ירוק
remorse	חרטה
beaver	בונה
determination	נחישות
heap	ערמה
catastrophe	אסון
bronze	ארד, מתכת העשויה בעיקר מנחושת ובדיל
surround	להקיף
gutter	מרזב
consolation	תנחומים
fright	בהלה
berry	גרגר יער
verge	סף
contribute	לתרום
disk	דיסק
hamburger	המבורגר
redemption	פדיון
plasma	פלזמה
gender	מגדר
dispute	לריב
bind	לכרוך
crust	קרום או החלק הקשה בלחם
bundle	צרור
meteor	מטאור
postcard	גלויה
convert	להמיר
mathematics	מתמטיקה
abbey	מנזר
heartless	חסר לב
protector	שומר
unload	לפרוק
regional	אזורי
secrecy	סודיות
thesis	טענה מרכזית או עבודת מחקר
leverage	מנוף
postpone	לדחות
lotus	לוטוס
optimistic	אופטימי
maze	מבוך
fireplace	אח
pupil	תלמיד או אישון העין
swollen	נפוח
disturbance	הפרעה
crocodile	תנין
salty	מלוח
soy	סויה
contractor	קבלן
arch	קשת
velvet	קטיפה
filter	מסנן
percentage	שיעור באחוזים
crate	ארגז
cradle	עריסה
leopard	נמר
aggression	תוקפנות
scenery	נוף
rainy	גשום
leash	רצועה
blackout	הפסקת חשמל
raft	רפסודה
basil	בזיליקום
buffet	מזנון
cocoa	קקאו
perception	תפיסה
dense	צפוף
pending	ממתין להחלטה
crunch	לנגוס בקול פצפוץ
bulb	נורה או בצל של צמח
philosopher	פילוסוף
veteran	ותיק
sinner	חוטא
flint	אבן צור
membership	חברות
manuscript	כתב יד
perish	לגווע
undress	להתפשט
monument	אנדרטה
depart	לעזוב
invade	לפלוש
assemble	להרכיב
shortcut	קיצור דרך
amusement	שעשוע
limp	לצלוע
matrix	מטריצה
descent	ירידה
parachute	מצנח
hump	חטוטרת
preach	להטיף
voodoo	וודו
drummer	מתופף
advocate	פרקליט
hypocrite	צבוע
asthma	אסתמה, מחלת דרכי הנשימה
siege	מצור
cobra	קוברה
noodle	אטרייה
rattle	רעשן
declaration	הצהרה
bypass	לעקוף
manly	גברי
groan	אנחה
consequence	השלכה
pitcher	קנקן
courtyard	חצר
emerge	להתגלות
ache	לכאוב
oppose	להתנגד
venom	ארס
particle	חלקיק
meaningful	משמעותי
dowry	נדוניה
faculty	פקולטה
bummer	באסה
queue	תור
external	חיצוני
cruelty	אכזריות
quarantine	הסגר
headline	כותרת
squash	דלעת
occasional	מזדמן
prop	אביזר
separately	לחוד
athletic	אתלטי
worthwhile	כדאי
precision	דיוק
revelation	התגלות
doggy	כלבלב
wager	להתערב
dye	צבע
damp	לח
thigh	ירך
accusation	האשמה
woe	צער
oral	בעל פה או קשור לפה
apron	סינר
vein	וריד
steep	תלול
pastry	מאפה
accidental	מקרי
uptight	עצבני
mourn	להתאבל
peck	לנקר במקור
presumably	כפי הנראה
assumption	הנחה
squid	דיונון
tornado	טורנדו
plum	שזיף
quarry	מחצבה
receiver	מקלט
harness	לרתום
scold	לנזוף
certainty	ודאות
upright	זקוף
typewriter	מכונת כתיבה
glee	שמחה
coyote	זאב ערבות
dwell	לשכון
squat	לכרוע
transaction	עסקה
destructive	הרסני
prosperity	שגשוג
literary	ספרותי
excess	יתר
unemployment	אבטלה
arrogance	יהירות
dependent	תלוי
generate	ליצור
residue	שארית
scarlet	אדום עז
commotion	מהומה
bumper	פגוש
mare	סוסה
input	קלט
recite	לדקלם
slash	לוכסן
exaggerate	להגזים
purity	טהרה
mechanics	מכניקה
colorful	צבעוני
rook	צריח
boulevard	שדרה
acquire	לרכוש
dedicate	להקדיש
pi	פאי, היחס בין היקף מעגל לקוטרו
clarity	בהירות
critic	מבקר
anatomy	אנטומיה
threshold	סף
abdomen	בטן
soak	להשרות בנוזל
lighthouse	מגדלור
chronic	כרוני
resemblance	דמיון
ingredient	מרכיב
clarify	להבהיר
spectacle	מחזה
slope	מדרון
awareness	מודעות
revenue	הכנסה
user	משתמש
cracker	קרקר
chubby	שמנמן
genie	שד
frequent	תדיר
negotiation	משא ומתן
spacecraft	חללית
persistent	מתמיד
bruise	חבורה
arc	קשת
captive	שבוי
canteen	חדר אוכל או מימייה
acute	חד
cork	פקק
icy	מכוסה קרח או קר מאוד
bladder	שלפוחית
caretaker	מטפל
programming	תכנות
metallic	מתכתי
composition	הרכב או יצירה
doorway	פתח
hideout	מחבוא
lea	אחו
mosquito	יתוש
fragrance	ניחוח
refugee	פליט
prominent	בולט
consul	קונסול
examiner	בוחן
prosecute	לתבוע
plaster	טיח או גבס, וגם פלסטר
volcanic	קשור להר געש
carve	לגלף
chunk	חתיכה
commerce	מסחר
conceal	להסתיר
sentiment	רגש
pea	אפונה
parcel	חבילה
scroll	לגלול
revolt	להתקומם
offspring	צאצא
monstrous	מפלצתי
intervene	להתערב
boredom	שעמום
tolerance	סובלנות
vertical	אנכי
acceptance	קבלה
traveler	נוסע
emerald	ברקת
instruction	הדרכה
wand	שרביט
consume	לצרוך
gel	ג׳ל
authorization	הרשאה
probability	הסתברות
accessory	אביזר
distribute	להפיץ
stability	יציבות
flea	פרעוש
stench	צחנה
pluck	למרוט
silently	בשקט גמור
surge	נחשול
sauna	סאונה
cone	חרוט
extinction	הכחדה
insert	להחדיר
bourgeois	בורגני
melon	מלון
knob	ידית עגולה
domain	תחום
conclude	להסיק
leisure	פנאי
goodwill	רצון טוב
sow	לזרוע
wrestle	להיאבק
err	לטעות
nightingale	זמיר
parasite	טפיל
tweet	ציוץ
ownership	בעלות
raspberry	פטל
racial	גזעי
surname	שם משפחה
subtitle	כתובית
tremble	לרעוד
shortage	מחסור
maneuver	תמרון
sweetness	מתיקות
remark	להעיר
logo	לוגו
texture	מרקם
decree	צו
rewrite	לשכתב
nag	נודניק
pip	חרצן
marrow	מח עצם
telegraph	טלגרף
cluster	אשכול
nineteen	תשעה עשר
wrapping	עטיפה
tar	זפת
honk	לצפור
stance	עמדה
blur	לטשטש
pasha	פחה
descend	לרדת
inject	להזריק
unprecedented	חסר תקדים
cockroach	תיקן
billionaire	מיליארדר
cooperative	משתף פעולה
diploma	תעודת סיום
rural	כפרי
millennium	אלף שנים
usher	סדרן
rejoice	לשמוח
consumption	צריכה
metropolis	מטרופולין
squirt	להשפריץ
blaze	ללהוט
fiber	סיב
circumstance	נסיבה
shred	לקרוע לרצועות קטנות
eighty	שמונים
salsa	סלסה
duration	משך
heater	תנור
abyss	תהום
aurora	זוהר קוטבי
sleigh	מזחלת
graphic	ציורי
creativity	יצירתיות
chariot	מרכבה
celestial	שמימי
furnace	כבשן
cuddle	להתכרבל
bankruptcy	פשיטת רגל
lever	מנוף
moth	עש
barren	עקר
alligator	אליגטור
blush	להסמיק
technician	טכנאי
cuisine	מטבח
array	מערך
continuous	מתמשך
synthetic	מלאכותי
maple	אדר
attendance	נוכחות
moan	אנחה
linen	פשתן
defect	פגם
pest	מזיק
ethical	מוסרי
spectrum	טווח, למשל טווח צבעי האור
educate	ללמד ולחנך
newborn	תינוק שזה עתה נולד
badger	גירית
boundary	גבול
bookstore	חנות ספרים
clause	סעיף
slogan	סיסמה
velocity	מהירות בכיוון מסוים
builder	בנאי
ivory	שנהב
allegedly	לכאורה
rotation	סיבוב
aging	הזדקנות
mango	מנגו
omen	סימן המבשר על העתיד
decay	דעיכה
miniature	מיניאטורה, דגם מוקטן
mutiny	מרד
toaster	טוסטר
mystical	רוחני ומסתורי
antenna	אנטנה
plantation	מטע
edit	לערוך
superficial	שטחי
rust	חלודה
trustworthy	אמין
coaster	תחתית לכוס
amuse	לשעשע
assign	להקצות
vine	גפן
transmit	להעביר
violate	להפר
strengthen	לחזק
removal	הסרה
sensitivity	רגישות
dew	טל
harp	נבל, כלי מיתרים
superstition	אמונה תפלה
sincerity	כנות
casualty	נפגע
quantity	כמות
weave	לארוג
seemingly	לכאורה
platinum	פלטינה
exhaust	להתיש
consumer	צרכן
electromagnetic	אלקטרומגנטי
relic	שריד
smuggle	להבריח
spade	את חפירה
saucer	צלוחית
pillar	עמוד
ratio	יחס
cupid	קופידון
scalp	קרקפת
disciple	תלמיד
inhale	לשאוף
helm	הגה
hedge	גדר חיה
viper	צפע
tofu	טופו
resemble	להידמות
sticker	מדבקה
reaper	קוצר
supplier	ספק
vegan	טבעוני
oracle	אורקל
amulet	קמע
gateway	שער
pavement	מדרכה
zebra	זברה
analyst	מנתח
modesty	צניעות
assess	להעריך
librarian	ספרן
suffice	להספיק
jug	קנקן
duplicate	עותק נוסף
capitalism	קפיטליזם
livestock	מקנה
dictate	להכתיב
organism	יצור חי
scarecrow	דחליל
redeem	לפדות
pioneer	חלוץ
thrive	לשגשג
sect	כת
temporal	זמני
dictator	דיקטטור
giggle	לצחקק
fasten	להדק
wallpaper	טפט
output	פלט
construct	לבנות
implant	להשתיל
reconstruction	שחזור
enlightenment	השכלה
barefoot	יחף
drastic	קיצוני
mascot	קמע
advertisement	מודעה
minimal	מינימלי
greenhouse	חממה
comprehend	להבין
partially	חלקית
blacksmith	נפח
presidency	נשיאות
devote	להקדיש
improvise	לאלתר
squeak	לחרוק
cucumber	מלפפון
adequate	הולם
forum	פורום
bleach	להלבין
playful	שובב
trader	סוחר
drugstore	בית מרקחת
commentator	פרשן
cushion	כר
tsar	צאר
cavity	חלל
monopoly	מונופול
entity	ישות
controller	בקר
rung	שלב בסולם
seventy	שבעים
ninety	תשעים
moist	לח
infinity	אינסוף
penance	כפרה
investor	משקיע
prairie	ערבה
component	מרכיב
gauge	מד
abstract	מופשט
mythology	מיתולוגיה
pianist	פסנתרן
hamster	אוגר
lullaby	שיר ערש
oasis	נווה מדבר
indifferent	אדיש
aloud	בקול רם
energetic	נמרץ
archive	ארכיון
covenant	ברית
forgery	זיוף
vector	וקטור
informer	מלשין
tram	חשמלית
tile	אריח
resource	משאב
coalition	קואליציה
dialect	ניב
sorcerer	מכשף
tsunami	צונמי
incorrect	שגוי
agricultural	חקלאי
scramble	לטרוף
wedge	טריז
caste	מעמד חברתי תורשתי
sanity	שפיות
tribunal	בית דין
lark	עפרוני
politely	בנימוס
basin	אגן
aide	עוזר
masculine	זכרי
spleen	טחול
smear	למרוח
raccoon	דביבון
invalid	לא תקף
diplomat	דיפלומט
insulin	אינסולין
iceberg	קרחון
cellular	תאי
stumble	למעוד
stump	גדם
flourish	לפרוח
bitterness	מרירות
accuracy	דיוק
ore	עפרה
curl	סלסול
uprising	מרד
ration	מנה
ethnic	אתני
dissolve	להמיס
racism	גזענות
gymnastics	התעמלות
attachment	התקשרות
persuasive	משכנע
administrative	מנהלי
crispy	פריך
stoop	להתכופף
chord	אקורד
torso	הגוף ללא הראש והגפיים
compassionate	רחום
eel	צלופח
hub	מרכז פעילות
furry	פרוותי
edible	אכיל
delusion	אשליה
snail	שבלול
fiend	שד
peril	סכנה
plaintiff	תובע
accord	הסכם
brook	פלג
civic	אזרחי
hypnosis	היפנוזה
hostility	עוינות
orchid	סחלב
disability	נכות
broccoli	ברוקולי
pottery	קדרות
wilt	לנבול
cactus	קקטוס
dictatorship	דיקטטורה
orchard	מטע עצי פרי
axis	ציר
exhale	לנשוף
rinse	לשטוף
caramel	קרמל
manure	זבל אורגני לדישון
compatible	מתאים
obsessive	אובססיבי
python	פיתון
rake	לגרוף
cholesterol	כולסטרול
plank	קרש
demolition	הריסה
mantle	אדרת
interaction	השפעה הדדית
devour	לטרוף
govern	למשול
gill	זים
handicap	מגבלה
prosper	לשגשג
seaweed	אצה
creed	אמונה
horseman	פרש
eyeball	גלגל העין
urgency	דחיפות
stomp	לרקוע
maternal	אמהי
pouch	כיס
encore	הדרן
takeoff	המראה
vineyard	כרם
mayonnaise	מיונז
bowel	מעי
advertise	לפרסם
evolutionary	אבולוציוני
saline	מלוח
barbarian	ברברי
thunderclap	רעם
baptism	טבילה
restoration	שחזור
afterward	לאחר מכן
expectation	ציפייה
notary	נוטריון
reap	לקצור
deceit	רמאות
peninsula	חצי אי
radiator	רדיאטור
stun	להמם
somber	נוגה
felon	פושע
passive	סביל
manipulation	מניפולציה
reduction	הפחתה
rigid	קשיח
checkpoint	נקודת ביקורת
undermine	לערער
enforce	לאכוף
catalog	קטלוג
municipal	עירוני
paradox	פרדוקס
rabies	כלבת
desirable	רצוי
muscular	שרירי
garment	בגד
enlightened	נאור
preference	העדפה
oblivion	שכחה
cot	עריסה
mortar	טיט לבנייה
interruption	הפרעה
pathologist	פתולוג
knit	לסרוג
fern	שרך
legislation	חקיקה
kosher	כשר
plateau	רמה מישורית
quota	מכסה
apparatus	מכשור
genre	סוגה
symptom	תסמין
suffocate	להיחנק
discrimination	אפליה
moisture	לחות
instruct	להדריך
humane	בעל חמלה
optimism	אופטימיזם
swarm	נחיל
nectar	צוף
judicial	משפטי
researcher	חוקר
righteousness	צדק
customary	נהוג
simplicity	פשטות
potty	סיר לילה
fertilizer	דשן
implement	ליישם
supervise	להשגיח
airfield	שדה תעופה
joyous	שמח
completion	סיום
tortoise	צב יבשה
limousine	לימוזינה
brochure	חוברת
coupon	תלוש
interface	ממשק
installation	התקנה
livelihood	מחיה
catfish	שפמנון
negligence	רשלנות
meatball	כדור בשר
pompous	נפוח
cider	סיידר תפוחים
abundance	שפע
almond	שקד
pant	להתנשם
rebirth	תקומה
malicious	זדוני
labyrinth	מבוך
frail	שברירי
ruse	תחבולה
ideology	אידאולוגיה
undergo	לעבור
oval	סגלגל, בצורת ביצה
sled	מזחלת
hysteria	היסטריה
seaman	ימאי
mortality	תמותה
beseech	להפציר
monarchy	מונרכיה
evaluate	לאמוד
mammoth	ממותה
electrician	חשמלאי
serenity	שקט
onward	קדימה
plow	לחרוש
tanker	מכלית
snowman	איש שלג
wasp	צרעה
maturity	בגרות
surfer	גולש
impostor	מתחזה
bridegroom	חתן
delicacy	עדינות
insomnia	נדודי שינה
harmonica	מפוחית פה
heartache	כאב לב
democrat	דמוקרט
pasture	מרעה
talisman	קמע
takeover	השתלטות
grinder	מטחנה
linger	להשתהות
accelerate	להאיץ
accordion	אקורדיון
coil	סליל
barbaric	ברברי
odor	ריח
anew	מחדש
spam	ספאם
esteem	להעריך
indigenous	ילידי
leukemia	סרטן הדם
skid	להחליק
perpetual	תמידי
kimono	קימונו
amaze	להדהים
swimsuit	בגד ים
cholera	כולרה
cedar	ארז
firefighter	כבאי
sequel	המשך
compact	לדחוס
abomination	תועבה
sturdy	חסון
authorize	להסמיך
leech	עלוקה
scapegoat	שעיר לעזאזל
captivity	שבי
snowball	כדור שלג
aroma	ניחוח
commodity	מצרך
ballad	בלדה
weaken	להחליש
patiently	בסבלנות
atheist	אתאיסט
algebra	אלגברה
celery	סלרי
emphasis	דגש
hoist	להניף
moderate	מתון
namely	כלומר
persuasion	שכנוע
piglet	חזרזיר
custard	רפרפת
untrue	שקרי
bland	תפל
enjoyment	הנאה
lagoon	לגונה
directive	צו
delegate	נציג
walnut	אגוז מלך
spokesman	דובר
malt	לֶתֶת, דגן מונבט ומיובש
hectic	קדחתני
dormant	רדום
homosexuality	הומוסקסואליות
fender	פגוש
surplus	עודף
ostrich	יען
doctrine	דוקטרינה
accessible	נגיש
sewage	ביוב
surreal	הזוי
charisma	כריזמה
nucleus	גרעין, למשל גרעין של תא
socket	שקע
upward	למעלה
penicillin	פניצילין
murmur	למלמל
blockade	לחסום
deserter	עריק
imam	אימאם
washer	דסקית
paternity	אבהות
spur	לדרבן
barley	שעורה
humidity	לחות
glide	לגלוש
implore	להתחנן
crusher	מגרסה
checkers	דמקה
migration	נדידה
grasshopper	חגב
gullible	קל להטעיה
hereditary	תורשתי
friar	נזיר
innovative	חדשני
muzzle	מחסום
viewer	צופה
envoy	שליח
taboo	טאבו
faucet	ברז
consensus	קונצנזוס
widespread	נפוץ
provider	ספק
ignite	להצית
quake	לרעוד
contradict	לסתור
pathology	פתולוגיה
emery	שמיר
sibling	אח או אחות
proclaim	להכריז
sash	אבנט
saxophone	סקסופון
visibility	ראות
indifference	אדישות
seriousness	רצינות
rickshaw	ריקשה
comprehensive	מקיף
confiscate	להחרים
baboon	בבון
ion	יון
veto	וטו
downward	למטה
palate	חך
stature	קומה
vibration	תנודה
attentive	קשוב
sculptor	אמן או אמנית פיסול
tulip	צבעוני, סוג של פרח
sharpen	להשחיז
cosmetic	תמרוק
induce	לגרום
timetable	לוח זמנים
analogy	אנלוגיה
apprehend	לתפוס
contradiction	סתירה
grapefruit	אשכולית
acceleration	תאוצה
collide	להתנגש
variation	שינוי או הבדל
abode	מעון
sledge	מזחלת
memento	מזכרת
ravine	גיא
snort	לנשוף בקול דרך האף
chandelier	נברשת
starling	זרזיר
dual	כפול
unravel	לפרום
wither	לנבול
trough	שוקת
measles	חצבת
gnome	גמד
benign	שפיר
vocation	מקצוע
polygraph	פוליגרף
seagull	שחף
erect	להקים
cranberry	חמוצית
fir	אשוח
selfishness	אנוכיות
faction	פלג
hairstyle	תסרוקת
directory	מדריך
wrinkle	להתקמט
ammonia	אמוניה
jubilee	יובל
stronghold	מבצר
carousel	קרוסלה
proverb	פתגם
contemplate	לשקול
biologist	ביולוג
elm	בוקיצה
conspicuous	בולט
soprano	סופרן
adjacent	סמוך
yearn	לכמוה
fluent	רהוט
unconditional	ללא תנאי
cubicle	תא
entourage	פמליה
acquisition	רכישה
thaw	להפשיר
utopia	אוטופיה
veterinarian	וטרינר
lucid	צלול
mime	חקיין בתנועות גוף
temperament	מזג
hurl	להשליך
decrease	להפחית
treasurer	גזבר
tenure	קביעות
redundant	מיותר
cocoon	פקעת
superiority	עליונות
lodging	לינה
forsake	להפקיר
evade	להתחמק
tuberculosis	שחפת
jackal	תן
psychiatry	פסיכיאטריה
odyssey	אודיסאה
robust	חסון
mundane	שגרתי
reside	לגור
injunction	צו
bison	ביזון
windmill	טחנת רוח
chivalry	אבירות
novice	טירון
rustle	לרשרש
condescending	מתנשא
pamphlet	חוברת
brood	לדגור
overtake	לעקוף
continuity	רצף
eggplant	חציל
scorn	בוז
synagogue	בית כנסת
stutter	גמגום
bombshell	פצצה
mishap	תקלה
pedestal	כן
elastic	גמיש
remainder	שארית
lateral	צדדי
flashback	פלשבק
citadel	מצודה
stork	חסידה
dazzle	לסנוור
endorse	לתמוך
monologue	מונולוג
prompt	מהיר
occurrence	מקרה
ponytail	קוקו
menopause	גיל המעבר
calculator	מחשבון
obituary	מודעת אבל
braid	לקלוע
fleece	צמר כבשים
oily	שמנוני
discard	לזרוק
wring	לסחוט
emissary	שליח
censorship	צנזורה
astronomer	אסטרונום
ascend	לעלות
reinforce	לתגבר
continuum	רצף
wreath	זר
cavalier	פרש
advancement	התקדמות
beneficiary	מוטב
buoy	מצוף
lenient	סלחן, לא מחמיר
telepathy	טלפתיה
demolish	להרוס
loudspeaker	רמקול
hyena	צבוע
milkman	חלבן
arithmetic	חשבון
geology	גאולוגיה
brittle	שביר
walrus	ניבתן
coarse	גס
facade	חזית
flux	שטף
pliers	צבת
gland	בלוטה
plural	רבים
scrawny	צנום
eulogy	הספד
autism	אוטיזם
petroleum	נפט
moped	טוסטוס
barbershop	מספרה
exaggeration	הגזמה
graze	לרעות
clarinet	קלרינט
boycott	להחרים
obstinate	עקשן
diaphragm	סרעפת
silky	משיי
encyclopedia	אנציקלופדיה
alchemy	אלכימיה
spectator	צופה
supplement	תוספת
withhold	למנוע
asphalt	אספלט
turnover	מחזור
cyclone	ציקלון
aspire	לשאוף
sentinel	זקיף
emphasize	להבליט
evasion	התחמקות
hammock	ערסל
gallop	לדהור
prolong	להאריך
anonymity	אלמוניות
buttercup	נורית
hoe	לעדור
mane	רעמה
spout	זרבובית
contend	לטעון
switchboard	מרכזיית טלפונים
facilitate	להקל
locomotive	קטר
bedding	כלי מיטה
folklore	פולקלור
courteous	אדיב
agile	זריז
integration	אינטגרציה
disruption	שיבוש
diligent	חרוץ
intestine	מעי
watery	מימי
astrology	אסטרולוגיה
lofty	נעלה
asbestos	אזבסט
licorice	שוש
trample	לדרוס
stubbornness	עקשנות
pelican	שקנאי
irrigation	השקיה
cookbook	ספר בישול
loophole	פרצה
resurrect	להחיות
geographic	גאוגרפי
subordinate	כפוף
brightness	בהירות
similarity	דמיון
swindler	נוכל
adventurer	הרפתקן
excavation	חפירה
embezzlement	מעילה
drainage	ניקוז
forgetful	שכחן
assert	לטעון
pansy	אמנון ותמר
tenor	טנור
splendor	פאר
trampoline	טרמפולינה
autobiography	אוטוביוגרפיה
alloy	סגסוגת
niche	נישה
chalice	גביע
feverish	קודח
saffron	זעפרן
framework	מסגרת
cauldron	קדרה
flammable	דליק
notification	הודעה
navel	טבור
sickly	חולני
suburb	פרבר
mocha	מוקה
humid	לח
blackboard	לוח
snooze	לנמנם
processor	מעבד
firefly	גחלילית
subdue	להכניע
poultry	עוף
henna	חינה
wickedness	רשעות
cauliflower	כרובית
repel	לדחות
doghouse	מלונה
nourishment	מזון
magnetism	מגנטיות
widen	להרחיב
remission	הפוגה במחלה
lecturer	מרצה
membrane	קרום
blower	מפוח
activation	הפעלה
flamingo	פלמינגו
expulsion	הרחקה
diagnose	לאבחן
topping	תוספת
optic	אופטי
moat	חפיר
pimple	פצעון
overflow	לגלוש
radish	צנון
violinist	כנר
alto	אלט
stub	בדל
derivative	נגזרת
umpire	שופט
eloquent	רהוט
transformer	שנאי
soot	פיח
physiology	פיזיולוגיה
sloth	עצלן
lupus	זאבת
gazelle	צבי
repetition	חזרה
enzyme	אנזים
dragonfly	שפירית
dill	שמיר
correspond	להתכתב
trustee	נאמן
caper	צלף
bogey	שד
wren	גדרון
boomerang	בומרנג
readiness	מוכנות
attribute	לייחס, למשל לייחס הצלחה לתרגול
intermission	הפסקה
bile	מרה
sanction	סנקציה
sprain	נקע
landfill	מטמנה
resonance	תהודה
heartburn	צרבת
presenter	מגיש
expire	לפוג
absolution	כפרה
narcissistic	נרקיסיסטי
flexibility	גמישות
adolescence	גיל ההתבגרות
lament	להתאבל
puree	מחית
leprosy	צרעת
sickle	מגל
cardigan	קרדיגן
forearm	אמה
gourd	דלעת
elevate	לרומם
babble	לברבר
pancreas	לבלב
alchemist	אלכימאי
koala	קואלה
parchment	קלף
magnesium	מגנזיום
kiosk	קיוסק
rudeness	גסות
shard	רסיס
tablecloth	מפה
vanguard	חיל חלוץ
comprehension	הבנה
expiration	תפוגה
packer	עובד או עובדת אריזה
wobble	להתנדנד
libel	לשון הרע
starch	עמילן
ebony	עץ הובנה
slingshot	קלע
axle	סרן
lieu	מקום
smog	ערפיח
amethyst	אחלמה
wart	יבלת
adoptive	של אימוץ, כמו הורה מאמץ
stead	מקום
wallow	להתבוסס
imprison	לאסור
overlap	לחפוף
placenta	שליה
palette	לוח צבעים
miser	קמצן
participant	משתתף
horseshoe	פרסת ברזל
sailboat	מפרשית
acupuncture	דיקור סיני
necktie	עניבה
enlarge	להגדיל
apostle	שליח
storyteller	מספר סיפורים
befriend	להתיידד עם
illuminate	להאיר
clasp	לחבוק
contingent	תלוי
desist	להפסיק
alleyway	סמטה
questionnaire	שאלון
satchel	תיק
layman	הדיוט
policewoman	שוטרת
rouse	לעורר
firstborn	בכור
hatter	כובען
ascent	עלייה
seam	תפר
illustrate	להמחיש
coincidental	מקרי
partition	חיץ
tenacious	עקשן
plait	צמה
octave	אוקטבה
dissertation	עבודת מחקר
censor	לצנזר
blackness	שחור
manger	אבוס
seniority	ותק
pistachio	פיסטוק
snooker	סנוקר
starfish	כוכב ים
induction	השראה
programmer	מתכנת
revoke	לשלול
hearth	אח ביתית
procure	להשיג
counterattack	התקפת נגד
incarceration	מאסר
paternal	אבהי
nimble	זריז
juniper	ערער
prism	מנסרה
supremacy	עליונות
regenerate	להתחדש
pawnshop	בית עבוט
monstrosity	מפלצת
exempt	לפטור
bourgeoisie	בורגנות
sonata	סונטה, יצירה מוזיקלית בכמה פרקים
bookkeeper	מנהל חשבונות
accumulate	להצטבר
wheelbarrow	מריצה
continuation	המשך
atonement	כפרה
moderation	מתינות
comical	קומי
lilac	לילך
resin	שרף
spirituality	רוחניות
compress	לדחוס
chamomile	קמומיל
seer	חוזה
symmetrical	סימטרי
inverted	הפוך
mucus	ריר
cardiologist	קרדיולוג
polyester	פוליאסטר
bookshop	חנות ספרים
bray	לנעור
blister	שלפוחית
invasive	חודרני
microchip	שבב
bracket	סוגר
bloc	גוש מדיני
converge	להתכנס
repertoire	רפרטואר
escalator	דרגנוע
agitation	אי־שקט
flicker	להבהב
tremor	רעידה
botanical	בוטני
flipper	סנפיר
lode	עורק של עפרה
skyscraper	גורד שחקים
imperialism	אימפריאליזם
apprehension	חשש
sprinkler	ממטרה
computing	מחשוב
adulthood	בגרות
pesticide	חומר הדברה
custodian	אחראי תחזוקה או משגיח
preferable	עדיף
grapevine	גפן
periodic	מחזורי
simultaneous	בו־זמני
congratulation	ברכה
crease	קמט
indigo	אינדיגו
cantor	חזן
enclosure	מכלאה
gully	ערוץ
discriminate	להפלות
sandbox	ארגז חול
defer	לדחות
quarterly	אחת לרבעון
legislative	חקיקתי
sustenance	מחיה
desertion	זניחה
conspire	לקשור קשר
sledgehammer	קורנס
stethoscope	סטטוסקופ
nozzle	פייה
strait	מצר
prod	לדרבן
discourse	שיח
typhus	טיפוס
cleave	לבקוע
expectancy	תוחלת
couscous	קוסקוס
cartilage	סחוס
helix	סליל
headstone	מצבה
glider	דאון
veranda	מרפסת
lioness	לביאה
emit	לפלוט
goulash	גולש
hater	שונא
mover	מוביל
hourglass	שעון חול
legislature	רשות מחוקקת
stigma	סטיגמה
sportsman	ספורטאי
paradigm	פרדיגמה
yolk	חלמון
launder	לכבס
remnant	שריד
covet	לחמוד
lull	רגיעה
quotation	ציטוט
politeness	אדיבות
extort	לסחוט
migrate	לנדוד
mouthpiece	פייה של כלי נגינה
disintegrate	להתפרק
phonograph	פונוגרף
magpie	עקעק
fable	משל
misbehave	להתפרע
restrict	להגביל
pulpit	דוכן
lukewarm	פושר
kohl	כחל
wholeheartedly	בלב שלם
dysentery	דיזנטריה
autonomy	אוטונומיה
feline	חתולי
sawmill	מפעל לניסור עצים
aversion	סלידה
anvil	סדן
entirety	מכלול
picturesque	ציורי
surfboard	גלשן
hinge	ציר
confound	לבלבל
tundra	טונדרה
lemur	למור
deduce	להסיק
loom	נול
cinematic	קולנועי
enslave	לשעבד
classification	מיון
trachea	קנה הנשימה
agility	זריזות
freshness	רעננות
sandal	סנדל
bequeath	להוריש
pivot	ציר
crepe	קרפ
meager	דל
insurrection	התקוממות
seclusion	התבודדות
unanimously	פה אחד
drizzle	טפטוף
presumption	הנחה מוקדמת
precedence	קדימות
goalkeeper	שוער
quiver	לרעוד
acrobat	לוליין
hoard	לאגור
scorch	לחרוך
inexpensive	זול
botany	בוטניקה
stillness	דממה
mouthwash	מי פה
feminism	פמיניזם
retina	רשתית
instinctive	אינסטינקטיבי
sieve	נפה
earpiece	אפרכסת
candlestick	פמוט
fanatical	קנאי
inter	לקבור
quince	חבוש
strudel	שטרודל
satire	סאטירה
summarize	לתמצת
query	לשאול
sheath	נדן
spatula	מרית
poltergeist	שד
affront	עלבון
legitimacy	לגיטימיות
persevere	להתמיד
continuance	המשך
parody	פרודיה
webcam	מצלמת אינטרנט
cypress	ברוש
influenza	שפעת
mulberry	תות עץ
respite	מנוחה
toughen	להקשיח
wok	ווק
nourish	להזין
bullion	מטיל
haughty	יהיר
briar	חוח
convene	להתכנס
effectiveness	מידת ההצלחה
boatman	סיראי
restriction	הגבלה
churn	מחבצה
lurk	לארוב
backgammon	שש בש
saboteur	מחבל
slant	לנטות
scribe	סופר
torrent	שטף
origami	אוריגמי
pathogen	גורם מחלה
fatherly	אבהי
parenthood	הורות
anime	אנימה
shoelace	שרוך
ember	גחלת
prevailing	רווח
forklift	מלגזה
improvisation	אלתור
turret	צריח
ecology	אקולוגיה
opt	לבחור
immerse	לטבול
granola	גרנולה
haggle	להתמקח
resuscitate	להחיות
abstain	להימנע
betrothal	ארוסין
infancy	ינקות
tarantula	טרנטולה
apathy	אפתיה
teaspoon	כפית
snipe	לצלוף
woodpecker	נקר
tendon	גיד
browse	לעיין
exclusion	הרחקה
clarification	הבהרה
fabricate	לפברק
refute	לסתור
prohibit	לאסור
educator	מחנך
escalation	הסלמה
arid	צחיח
desolation	שממה
scythe	חרמש
carpentry	נגרות
artichoke	ארטישוק
booklet	חוברת
softness	רכות
availability	זמינות
windpipe	קנה הנשימה
ladle	מצקת
sentimentality	רגשנות
steppe	ערבה
shamrock	תלתן
expenditure	הוצאה
succulent	בשרני
lymph	לימפה
falafel	פלאפל
keystone	אבן הראשה
sanctimonious	מתחסד
goblet	גביע
marginal	שולי
absurdity	הבל
pragmatic	פרגמטי
carrion	נבלה
gravestone	מצבה
sill	אדן חלון
ventricle	חדר בלב
illustration	איור
swivel	להסתובב
tempura	טמפורה
dogma	עיקר אמונה נוקשה
tester	בוחן
synchronize	לסנכרן
eyelash	ריס
annoyance	הצקה
ethanol	אתנול
welder	רתך
limitation	הגבלה
meaty	בשרי
template	תבנית
knighthood	אבירות
embankment	סוללה
magnificence	תפארת
menstrual	וסתי
infantile	אינפנטילי
acronym	ראשי תיבות
assimilate	להיטמע
leftist	שמאלני
pennant	דגלון
illumination	הארה
tamer	מאלף
governmental	ממשלתי
shire	פלך
intermediary	מתווך
immersion	טבילה
oboe	אבוב
traverse	לצלוח
derive	לגזור
fleshy	בשרני
pantomime	פנטומימה
oregano	אורגנו
separatist	בדלן
poplar	צפצפה
forester	יערן
fullness	מלאות
echelon	דרג
exemption	פטור
dependence	תלות
schnitzel	שניצל
scribble	קשקוש
fatherhood	אבהות
catty	עוקצני
compile	לקבץ
router	נתב
quay	רציף
gatekeeper	שוער
margarine	מרגרינה
continual	המשכי
pulley	גלגלת
unending	אינסופי
infer	להסיק
progeny	צאצא
glossy	מבריק
noun	שם עצם
baguette	בגט
soya	סויה
originate	לנבוע
notwithstanding	למרות
multiplication	כפל
meme	מם
philistine	פלשתי
gnaw	לכרסם
pastoral	פסטורלי
transistor	טרנזיסטור
institutional	מוסדי
compatibility	התאמה
motherly	אמהי
optimum	מיטב
guidebook	מדריך
variance	שונות
hallucinate	להזות
sonnet	סונטה, שיר בן ארבע עשרה שורות
archeology	ארכאולוגיה
middleweight	משקל בינוני
omission	השמטה
substitution	החלפה
gentile	גוי
marzipan	מרציפן
falsehood	שקר
lyre	כלי מיתר עתיק
apothecary	רוקח
skit	מערכון
syllabus	תוכנית הקורס
neurosurgery	נוירוכירורגיה
wormwood	לענה
loader	מעמיס
inclusive	כולל
convergence	התכנסות
comparatively	יחסית
lapel	דש
leek	כרשה
locust	ארבה
elliptical	סגלגל
caricature	קריקטורה
repress	להדחיק
glade	קרחת יער
archipelago	קבוצת איים
browser	דפדפן
baritone	בריטון
greenery	ירק
exertion	מאמץ
shear	לגזוז
chiffon	שיפון, בד דק ואוורירי
redundancy	עודפות
volition	רצון
turpentine	טרפנטין
repayment	החזר
pensioner	פנסיונר
cornea	קרנית
abound	לשפוע
stammer	לגמגם
disqualify	לפסול
parasitic	טפילי
javelin	כידון
mariner	מלח
flax	פשתן
ditty	פזמון
thimble	אצבעון
infringement	הפרה
speculative	ספקולטיבי
zigzag	לזגזג
carat	קרט
ligament	רצועה המחברת עצמות
foreground	קדמת התמונה
clod	רגב
radiate	להקרין
reddish	אדמדם
carnivore	טורף
parable	משל
outwards	החוצה
visage	פרצוף
cloakroom	מלתחה
lightness	קלות
excavator	מחפר
alfalfa	אספסת
affirmation	אישור
kiln	כבשן
defrost	להפשיר
cumin	כמון
synthesis	סינתזה
faithfulness	נאמנות
rickety	רעוע
governance	אופן הניהול והממשל
manna	מן
cask	חבית
diagonal	אלכסון
renown	תהילה
mountainous	הררי
gush	לנבוע
caregiver	מטפל
sparse	דליל
wean	לגמול
cherub	כרוב
thistle	קוץ
harbinger	מבשר
harvester	קוצר
worsen	להרע
bombard	להפגיז
coffeehouse	בית קפה
pudgy	שמנמן
mandolin	מנדולינה
sideboard	מזנון
passable	עביר
anchovy	אנשובי
aerosol	תרסיס
photosynthesis	פוטוסינתזה
cellulite	צלוליט
snorkel	שנורקל
authoritative	סמכותי
rectangular	מלבני
unoccupied	פנוי
engulf	לבלוע
rampart	סוללה
chrysanthemum	חרצית
extradite	להסגיר
wristband	צמיד
detainee	עצור
papyrus	פפירוס
alabaster	בהט
whitewash	סיד
incursion	פלישה
excise	בלו
preface	הקדמה
rhapsody	רפסודיה
omit	להשמיט
behemoth	יצור ענקי
cuttlefish	דיונון
recede	לסגת
astrophysics	אסטרופיזיקה
nit	ביצת כינה
prevalent	נפוץ`;
const capitalized = new Set(['i', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'roman']);
export const vocabulary = rows.split('\n').map((row, index) => {
  const [headword, he, topic] = row.split('\t');
  const [example, exampleHe] = Object.hasOwn(examples, headword) ? examples[headword] : [];
  return { id: 'word-' + headword, en: capitalized.has(headword) ? headword[0].toUpperCase() + headword.slice(1) : headword, he,
    band: Math.floor(index / 500) + 1, topic: topic || undefined, example, exampleHe,
    // The wrong options written for this word's own sentence, where there are any.
    foils: Object.hasOwn(wordScenes, headword) ? wordScenes[headword].foils : undefined };
});
const meanings = new Map(vocabulary.map(word => [word.en.toLowerCase(), word.he]));
export const meaningOf = english => meanings.get(english.toLowerCase()) || foilMeanings[english];
