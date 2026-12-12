import { instrumentData } from './physics-instrument-data.js';
// Plain-language conceptual keys, available on demand beside each instrument's assumptions.
export const ideas = {
  ...Object.fromEntries(Object.entries(instrumentData).map(([id,data])=>[id,data.idea])),
  inertia:
    'מהירות מתארת כמה מהר ולאיזה כיוון גוף נע. כשאין כוח שקול, המהירות נשמרת גם אחרי שהדחיפה נגמרת.',
  'force-mass':
    'תאוצה היא שינוי במהירות. אותו כוח משנה מהר יותר את המהירות של גוף שמסתו קטנה יותר. מודדים כוח בניוטון.',
  'free-fall':
    'כבידה מושכת את שני הדפים. האוויר מפעיל כוח שמתנגד לנפילתם. קימוט הדף משנה את צורתו בלי לשנות את המסה.',
  'ramp-energy':
    'לגוף מורם יש אנרגיה בזכות גובהו. בירידה ללא חיכוך אנרגיית הגובה הופכת לאנרגיית תנועה. מודדים אנרגיה בג׳ול.',
  'lever-balance':
    'כוח יכול לסובב קורה סביב הציר שלה. ככל שמפעילים אותו רחוק יותר מהציר, השפעתו המסובבת גדלה. ההשפעה נקראת מומנט.',
  collision:
    'תנע תלוי במסה ובמהירות, ויש לו כיוון. בזמן מגע שתי העגלות מעבירות תנע זו לזו. על מסילה בלי כוח חיצוני לאורך התנועה, סכום התנעים נשמר.',
  'wave-rope':
    'כל נקודה במיתר נעה למעלה ולמטה. הצורה של הגל מתקדמת לאורך המיתר. תדירות היא מספר התנודות בשנייה, ואורך גל הוא המרחק בין שני שיאים סמוכים.',
  'sound-medium':
    'קול הוא הפרעה שעוברת בין חלקיקים בחומר. זמן ההגעה תלוי במרחק ובמהירות הקול בחומר. בריק אין חלקיקים שיעבירו את ההפרעה.',
  'mirror-ray':
    'קו דמיוני הניצב למראה עוזר למדוד את זווית האור. הזווית שבה הקרן מגיעה לקו שווה לזווית שבה היא מתרחקת ממנו.',
  'electric-loop':
    'זרם מציין כמה מטען עובר בנקודה בכל שנייה. מודדים אותו באמפר. במעגל הזה צריך מסלול סגור כדי שהזרם יתמיד.',
  'compass-current':
    'מחט מצפן מסתדרת עם השדה המגנטי הכולל במקום שבו היא נמצאת. זרם בתיל יוצר סביבו שדה שמצטרף לשדה הרקע.',
  'thermal-particles':
    'גם גז שנראה רגוע מלא בחלקיקים נעים. כשהטמפרטורה עולה, האנרגיה הממוצעת של תנועתם גדלה. קלווין היא יחידה למדידת טמפרטורה.',
  'liquid-pressure':
    'לחץ הוא כוח ליחידת שטח. ככל שיורדים לעומק גדול יותר, עמוד הנוזל שמעל החיישן מוסיף לחץ.',
  'charge-forces':
    'יש מטען חיובי ומטען שלילי. מטענים זהים בסימנם דוחים זה את זה, והפוכים מושכים. המרחק משנה את עוצמת הכוח.',
  buoyancy:
    'גוף שקוע תופס מקום שיכול היה להיות מלא בנוזל. הנוזל דוחף את הגוף כלפי מעלה בכוח השווה למשקל הנוזל שנדחה. צפיפות היא מסה ליחידת נפח.',
  melting:
    'חום הוא אנרגיה שעוברת בגלל הבדל בטמפרטורה. בהמסת קרח האנרגיה יכולה לשנות את מצב הצבירה בזמן שהטמפרטורה נשארת קבועה.',
  photons:
    'אור מגיע במנות אנרגיה שנקראות פוטונים. צבע האור קשור לאנרגיה של כל מנה. כדי לשחרר אלקטרון בודד מהלוח שבניסוי, דרושה מנה גדולה מספיק.',
  rotation:
    'כדור הארץ מסתובב סביב צירו. כשמקום מסוים פונה אל השמש יש בו יום, וכשהוא פונה ממנה יש בו לילה. השעה המוצגת היא שעת שמש מקומית.',
  'lunar-phases':
    'השמש מאירה חצי מהירח. כאשר הירח מקיף אותנו, אנחנו רואות חלק משתנה מהחצי המואר. כך נוצרים המופעים הרגילים של הירח.',
  seasons:
    'ציר הסיבוב של הארץ נטוי ביחס למסלולה. בחצי הכדור הפונה יותר לשמש בקיץ, השמש גבוהה יותר והיום ארוך יותר.',
  'orbital-periods':
    'זמן הקפה הוא הזמן שלוקח לכוכב לכת להשלים סיבוב שלם סביב הכוכב שלו. סביב אותה שמש, למסלול רחב יותר יש זמן הקפה ארוך יותר.',
  'light-travel':
    'שנת אור היא מרחק: הדרך שהאור עובר בשנה. הבזק שנשלח ממרחק שלוש שנות אור יגיע אלינו אחרי שלוש שנים.',
  'stellar-spectrum':
    'ספקטרום מראה כמה אור מגיע באורכי גל שונים. פני שטח חמים יותר פולטים יותר אנרגיה ושיא הפליטה שלהם זז לאורכי גל קצרים יותר.',
  transit:
    'כשכוכב לכת חולף מול הכוכב שלו מנקודת המבט שלנו, הוא מסתיר חלק מהאור. מדידה חוזרת של הבהירות יכולה לחשוף מעבר כזה גם בלי לראות את כוכב הלכת בנפרד.',
  'solar-atlas':
    'כוכב לכת יכול להיות גדול אבל קרוב יותר לשמש מכוכב לכת קטן. קוטר מודד את הרוחב של הגוף עצמו. מרחק מהשמש נמדד בסרגל נפרד.',
};

// Each invitation leads to another concrete investigation inside the academy.
export const relatedInstruments = {
  'mirror-ray': { href: '#astronomy/light-travel', label: 'עקבי אחרי זמן הנסיעה של האור' },
  'light-travel': { href: '#physics/mirror-ray', label: 'כווני מראה והחזירי קרן אור' },
  photons: { href: '#astronomy/stellar-spectrum', label: 'גלי מה הצבע מספר על כוכב' },
  'stellar-spectrum': { href: '#physics/photons', label: 'בדקי מה משתנה בפוטון כשהצבע משתנה' },
  inertia: { href: '#astronomy/orbital-periods', label: 'השווי זמני הקפה סביב השמש' },
  'orbital-periods': { href: '#physics/inertia', label: 'בדקי כיצד נעה מעבורת בלי כוח שקול' },
  'solar-atlas': {
    href: '#astronomy/transit',
    label: 'גלי איך קוטר של כוכב לכת משנה את כמות האור שהוא מסתיר',
  },
  transit: { href: '#astronomy/solar-atlas', label: 'השווי קטרים של כוכבי לכת מוכרים' },
  'force-mass': { href: '#physics/inertia', label: 'בדקי כמה זמן צריך לדחוף מעבורת' },
  'free-fall': { href: '#physics/ramp-energy', label: 'השווי בין נפילה לגלישה במדרון' },
  'ramp-energy': { href: '#physics/friction-brake', label: 'גלי לאן נעלמת אנרגיית התנועה בבלימה' },
  'lever-balance': { href: '#physics/pulley-lift', label: 'גלי איך מרימים מטען בפחות כוח' },
  'wave-rope': { href: '#physics/tuning-beats', label: 'השווי בין תנודות של שני קולנים' },
  'sound-medium': { href: '#physics/echo-ranging', label: 'מדדי מרחק בעזרת צליל חוזר' },
  'electric-loop': { href: '#physics/parallel-branches', label: 'נסי לפצל את הזרם לשני ענפים' },
  'compass-current': { href: '#physics/electric-loop', label: 'בדקי איך משנים את עוצמת הזרם' },
  'thermal-particles': { href: '#physics/gas-piston', label: 'בדקי מה קורה לגז כשדוחסים אותו' },
  'liquid-pressure': { href: '#physics/buoyancy', label: 'בדקי איך סוג הנוזל משפיע על הציפה' },
  'charge-forces': { href: '#physics/compass-current', label: 'גלי איך המרחק משפיע גם על מצפן' },
  'collision': { href: '#physics/force-mass', label: 'השווי איך נעות שתי מסות באותה דחיפה' },
  'buoyancy': { href: '#physics/liquid-pressure', label: 'מדדי את הלחץ מתחת לפני המים' },
  'melting': { href: '#physics/mixing-cups', label: 'השווי טמפרטורות בערבוב מים' },
  'spring-scale': { href: '#physics/lever-balance', label: 'נסי לשקול בעזרת קורה במקום קפיץ' },
  'gear-train': { href: '#physics/lever-balance', label: 'בדקי איך מרחק מהציר משפיע על סיבוב' },
  'friction-brake': { href: '#physics/inertia', label: 'ראי מה קורה לתנועה בלי חיכוך' },
  'pendulum-clock': { href: '#physics/wave-rope', label: 'ספרי תנודות גם בחבל' },
  'pulley-lift': { href: '#physics/spring-scale', label: 'מדדי כוח בעזרת מתיחת קפיץ' },
  'echo-ranging': { href: '#physics/sound-medium', label: 'השווי את מהירות הקול במים ובאוויר' },
  'refraction-tank': { href: '#physics/converging-lens', label: 'גלי איך עדשה משנה את כיוון האור' },
  'converging-lens': { href: '#physics/refraction-tank', label: 'עקבי אחרי קרן במעבר בין חומרים' },
  'tuning-beats': { href: '#physics/wave-rope', label: 'בדקי איך התדירות משנה את הגל' },
  'mixing-cups': { href: '#physics/melting', label: 'גלי מתי חימום לא מעלה טמפרטורה' },
  'gas-piston': { href: '#physics/thermal-particles', label: 'עקבי אחרי אטום בתוך תא סגור' },
  'parallel-branches': { href: '#physics/electric-loop', label: 'בדקי מה קורה כשיש לזרם רק דרך אחת' },
  'capacitor-charge': { href: '#physics/electric-loop', label: 'בדקי איך התנגדות משפיעה על הזרם' },
  'rotation': { href: '#astronomy/seasons', label: 'השווי את אורך היום בקיץ ובחורף' },
  'lunar-phases': { href: '#astronomy/rotation', label: 'גלי למה אצלנו בבית האור משתנה כל יום' },
  'seasons': { href: '#astronomy/rotation', label: 'עקבי אחרי השמש במשך יממה' },
};
