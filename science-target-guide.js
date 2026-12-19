import { targetDialValues } from './science-targets.js';

// What to look for, in the language of the scene. The meter supplies the
// value and units. The causal explanation comes after an actual comparison.
export const lookFor = {
  inertia: 'דמייני שער צילום בחלל. איפה תהיה המעבורת בתום חמש שניות?',
  'force-mass': 'שני גלשנים יוצאים יחד. כמה רחוק יגיע גלשן הניסוי בשתי שניות?',
  'free-fall': 'שני דפים נופלים. עקבי אחרי הדף השטוח ומדדי כמה זמן לוקח לו לנחות.',
  'ramp-energy': 'השעון מתחיל כשהקרונית משתחררת ועוצר כשהיא מגיעה לתחתית המסילה.',
  'lever-balance': 'כמו בנדנדה בגינה, כל צד מושך למטה. כשהקורה ישרה שני הצדדים מאוזנים.',
  'wave-rope': 'דמייני גלים בים. הרווח בין שתי פסגות סמוכות הוא אורך גל אחד.',
  'sound-medium': 'מהרגע שהקריאה יוצאת ועד שהמקלט שומע אותה עובר זמן. אותו נמדוד.',
  'mirror-ray': 'מצאי את הקו המקווקו במראה. מה הזווית בינו לבין הקרן שחוזרת?',
  'electric-loop': 'דמייני כביש מעגלי. הזרם מספר כמה מטען עובר בנקודה אחת בכל שנייה.',
  'compass-current': 'המחט פונה בדרך כלל צפונה. בכמה מעלות היא זזה כשזורם חשמל בתיל?',
  'thermal-particles': 'כל כדור הוא אטום. הכתום עוזר לעקוב, והמהירות על הסרגל מייצגת את הגז כולו.',
  'liquid-pressure': 'כמו באוזניים כשצוללים בבריכה, החיישן מרגיש את הלחץ שמוסיף הנוזל שמעליו.',
  'charge-forces': 'שני הכדורים דוחים זה את זה גם בלי לגעת. כמה חזקה הדחיפה?',
  collision: 'עגלה אחת פוגעת בשנייה. עקבי אחרי עגלת הזהב ובדקי את מהירותה אחרי המפגש.',
  buoyancy: 'דמייני קוביית קרח בכוס. איזה חלק מהקובייה נמצא מתחת לפני הנוזל?',
  melting: 'אחרי שש דקות של חימום, כמה גרם מהקרח כבר הפכו למים?',
  photons: 'מנות אור פוגעות בלוח. ספרי את האלקטרונים שיוצאים ממנו, גם אם יצאו רק מעט.',
  'spring-scale': 'תולים סל על קפיץ. בכמה התארך הקפיץ לעומת אורכו בלי הסל?',
  'gear-train': 'גלגל שיניים אחד מסובב את שכנו. כמה סיבובים עושה השכן בדקה?',
  'friction-brake': 'המזחלת נכנסת לאזור הבלימה. מה המרחק משם עד שהיא נעצרת?',
  'pendulum-clock': 'כמו בנדנדה, יציאה מקצה אחד וחזרה לאותו קצה הן נדנוד שלם. כמה זמן הוא נמשך?',
  'pulley-lift': 'הארגז קשור לחבל שעובר בגלגלות. כמה חזק צריך למשוך כדי להרים אותו?',
  'echo-ranging': 'צעקת מול קיר ושמעת את עצמך שוב. כמה זמן עבר בדרך אל הקיר ובחזרה?',
  'refraction-tank': 'הקרן משנה כיוון בכניסה לחומר. מדדי את הזווית בין הקרן שבתוכו לאנך.',
  'converging-lens': 'דמייני מקרן בקולנוע. באיזה מרחק מהעדשה צריך להציב מסך כדי לראות תמונה חדה?',
  'tuning-beats': 'שני צלילים כמעט זהים מתחזקים ונחלשים יחד. כמה פעמים זה קורה בשנייה?',
  'mixing-cups': 'מערבבים מים חמים וקרים. מה יראה המדחום אחרי הערבוב?',
  'gas-piston': 'דמייני מזרק סגור שיש בו אוויר. באיזה לחץ הגז דוחף את הדפנות?',
  'parallel-branches': 'יש שתי דרכים לזרם החשמלי. מדדי רק את הזרם במסלול העליון.',
  'capacitor-charge': 'לפני צילום צריך לטעון את המבזק. איזה מתח יש בקבל בתום ארבע שניות?',
  rotation: 'דמייני שאת מצלמת שקיעה. הזווית בין קו האופק לשמש מספרת כמה היא גבוהה בשמיים.',
  'lunar-phases': 'הביטי בירח כפי שהוא נראה מהארץ. עיגול מואר שלם הוא 100% וחצי עיגול הוא 50%.',
  seasons: 'לטיול שלנו יש זמן מהזריחה עד השקיעה. כמה זמן נמשך היום בתחנה הצפונית?',
  'orbital-periods': 'הקפה שלמה של השמש היא שנה בכוכב הלכת. כמה שנות ארץ עוברות בינתיים?',
  'light-travel': 'דמייני גלויה שנשלחה בהבזק אור. באיזו שנה נוכל לראות אותה כאן?',
  'stellar-spectrum': 'מצאי את הפסגה הגבוהה בתרשים. איזה אורך גל נמצא ממש מתחתיה?',
  transit: 'כוכב לכת חולף לפני כוכב ומסתיר קצת מאורו. איזה אחוז מהאור חסר בשיא המעבר?',
  'solar-atlas': 'דמייני שהרוחב של כדור הארץ הוא סרגל אחד. כמה סרגלים כאלה נמתחים לרוחב כוכב הלכת?',
};

// Isolate one cause. Show two real, contrasting settings on the very same
// instrument. Never include a working answer or depend on the learner's draft.
// Change a fixed condition only if the current one masks the effect (e.g.
// resistance with an open switch or a lamp too dim to eject electrons).
export function comparison(scene, round, index = 0) {
  const dial = round.adjustable[index];
  const other = scene.controls.find(c => c.id !== dial.id);
  const held = other ? [round.start[other.id], ...targetDialValues(scene.id, other)] : [null];
  for (const v of new Set(held)) {
    const base = other ? {...round.start, [other.id]:v} : {...round.start};
    const readings = dial.values.map(x => {
      const params = {...base, [dial.id]:x};
      return {params, result:round.result(params)};
    }).filter(r => r.result !== round.goal);
    let pair, spread = 0;
    for (const a of readings) for (const b of readings) {
      const gap = Math.abs(b.result-a.result);
      if (gap <= spread) continue;
      if (scene.id === 'lever-balance' && a.result * b.result >= 0) continue;
      pair = [a, b];
      spread = gap;
    }
    if (pair) return {dial, other, pair};
  }
  return null;
}

// A lesson about increasing one quantity does not explain a comparison
// that holds it constant. Name the control that actually changed.
const observations = {
  'force-mass': {force:'המסה נשארה קבועה. דחיפה חזקה יותר הביאה את הגלשן רחוק יותר באותן שתי שניות.'},
  'lever-balance': {
    arm:'המשקולת לא נעשתה כבדה יותר. הרחקנו אותה מהציר והצד הימני ירד. נסי לשבת רחוק יותר מהאמצע בנדנדה.',
    mass:'מקום הישיבה נשאר קבוע. הגדלנו את המסה בצד ימין והצד הזה ירד, כמו כשחברה מצטרפת לנדנדה.',
  },
  'ramp-energy': {length:'גובה ההתחלה נשאר קבוע. הקרונית נסעה במסילה ארוכה ומתונה יותר והגיעה מאוחר יותר.'},
  'wave-rope': {speed:'היד נעה באותו קצב. גל מהיר יותר מספיק להתרחק לפני שמגיעה הפסגה הבאה, ולכן הרווח גדל.'},
  'charge-forces': {distance:'הכדורים התרחקו. הם עדיין דוחים זה את זה, אבל הכוח נחלש.'},
  melting:{mass:'החימום זהה. כשיש מעט קרח הוא עלול להיגמר עוד לפני שהזמן נגמר. עם יותר קרח אפשר להמיס עוד.'},
  'spring-scale': {force:'תלינו עומס גדול יותר על אותו קפיץ. הוא נמתח יותר והסל ירד.'},
  'gear-train': {rpm:'לא החלפנו גלגלים. סובבנו את הראשון מהר יותר, ולכן גם הגלגל השני השלים יותר סיבובים בדקה.'},
  'friction-brake': {speed:'המשטח נשאר זהה. המזחלת נכנסה מהר יותר ונזקקה לדרך ארוכה יותר כדי לעצור.'},
  'pendulum-clock': {gravity:'אורך החוט זהה. כשהכבידה חזקה יותר המטוטלת חוזרת אל נקודת המוצא מוקדם יותר.'},
  'pulley-lift': {weight:'אותם חבלים מחזיקים עכשיו מטען כבד יותר. כדי להרים אותו צריך למשוך חזק יותר.'},
  'echo-ranging': {sound:'הקיר נשאר במקומו. כשהקול עובר מהר יותר, ההד חוזר מוקדם יותר.'},
  'refraction-tank': {angle:'האור פוגע בחומר בזווית גדולה יותר ביחס לאנך. גם בתוך החומר הקרן מתרחקת מהאנך.'},
  'converging-lens': {focal:'החפץ לא זז. החלפנו לעדשה שאורך המוקד שלה גדול יותר. כדי לקבל תמונה חדה נרחיק את המסך.'},
  'mixing-cups': {cold:'כמות המים החמים זהה. הוספנו יותר מים קרים, וטמפרטורת התערובת ירדה.'},
  'gas-piston': {temp:'הנפח נשאר קבוע. בחימום החלקיקים נעים מהר יותר והלחץ גדל.'},
  'parallel-branches': {resistor:'מתח הסוללה נשאר קבוע. הגדלנו את ההתנגדות במסלול העליון והזרם בו נחלש.'},
  'capacitor-charge': {capacitance:'כשהקיבול גדול יותר דרוש יותר מטען כדי להגיע לאותו מתח. אחרי ארבע שניות המתח עדיין נמוך יותר.'},
  seasons:{season:'התחנה הצפונית נשארה במקום. ביוני יש בה יותר שעות אור מאשר בדצמבר.'},
  'light-travel': {year:'המרחק לא השתנה. שלחנו את הגלויה מאוחר יותר, ולכן היא גם הגיעה מאוחר יותר.'},
};

export function observation(round,dial) {
  return observations[round.id]?.[dial.id] || round.why;
}
