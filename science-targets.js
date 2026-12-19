import { controlLabel, defaults } from './science-engine.js';
import { mechanicsModels, flatPaperTime } from './physics-mechanics.js';
import { ropeWave, soundPulse, mirrorRay, directCurrent, compassField,
  heliumGas, waterPressure, electricForce } from './physics-phenomena.js';
import { collisionValues, floatValues, meltValues, photoValues, solarValues } from './science-frontiers.js';
import { benchModels } from './physics-bench-models.js';
import { instrumentData } from './physics-instrument-data.js';
import { solarAltitude, litMoonFraction, seasonalSun, periodYears,
  peakNanometres, arrivalYear, transitFlux } from './astronomy-scenes.js';

// Each target is the result of a real configuration of the instrument. A flag
// tests the reading to displayed precision, never the designer's exact recipe.
// Facts, units and sources are those of the linked station (SCIENCE_DESIGN.md).
// The first dial is the first skill. A second dial, if present, is unlocked
// only after three hands-on attempts at the same observable.
const {coastSample, sledSample, rampSample} = mechanicsModels;
const experiments = {
  inertia: ['עברי ליד הדגל אחרי 5 שניות', 'מרחק', 'מ׳',
    'דחיפה ארוכה יותר נותנת מהירות גדולה יותר. גם כשהמנוע כבוי המעבורת ממשיכה לנוע.',
    (p,t)=>coastSample(p.pulse,t).distance],
  'force-mass': ['הביאי את הגלשן לקו הצילום', 'מרחק ב־2 שניות', 'מ׳',
    'באותה דחיפה, גלשן כבד עובר מרחק קצר יותר. אפשר לפצות על כך בדחיפה חזקה יותר.',
    (p,t)=>sledSample(p.force,p.mass,t).distance],
  'free-fall': ['הנחיתי דף שטוח בזמן', 'זמן נחיתה', 'שנ׳',
    'מגובה רב יותר לדף יש דרך ארוכה יותר. האוויר מאט את הדף השטוח.',
    flatPaperTime],
  'ramp-energy': ['שגרי קרונית לתחתית בזמן', 'זמן גלישה', 'שנ׳',
    'באותו אורך מסילה, התחלה גבוהה יותר עושה את המדרון תלול יותר והגלישה מתקצרת.',
    (p,t)=>rampSample(p.height,p.length,t).bottomTime],
  'lever-balance': ['אזני את הנדנדה', 'נטייה', '°',
    'משמאל יש 2 ק״ג במרחק 30 ס״מ. כדי לאזן, משקולת קלה יותר צריכה לשבת רחוק יותר מהאמצע.',
    (p,t)=>mechanicsModels.leverSample(p.mass,p.arm/100,t).angle*180/Math.PI, 1],
  'wave-rope': ['כווני את הרווח בין הפסגות', 'אורך גל', 'מ׳',
    'כשהגל נע באותה מהירות ומנערים יותר פעמים בשנייה, הפסגות מתקרבות.',
    p=>ropeWave(p.frequency,0,0,p.speed).wavelength],
  'sound-medium': ['שלחי קריאת הצלה למקלט', 'זמן הגעה', 'שנ׳',
    'מקלט רחוק מחכה לצליל זמן רב יותר. במים הצליל כאן עובר מהר יותר מאשר באוויר.',
    p=>soundPulse(p.medium?'water':'air',0,p.distance).arrival],
  'mirror-ray': ['כווני את הקרן החוזרת', 'זווית החזרה', '°',
    'גם כשהמראה נוטה, הקרן נכנסת ויוצאת באותה זווית ביחס לקו המקווקו.',
    p=>mirrorRay(p.tilt).reflection,0],
  'electric-loop': ['כווני את הזרם במעגל', 'זרם', 'אמפר',
    'כשהמפסק סגור, התנגדות גדולה יותר מקטינה את הזרם. כשהוא פתוח אין זרם.',
    p=>directCurrent(6,p.resistance,!!p.closed).current],
  'compass-current': ['הסיטי את מחט המצפן', 'סטייה מהצפון', '°',
    'ככל שהתיל קרוב יותר והזרם חזק יותר, המחט סוטה יותר מהצפון. כאן מודדים רק את גודל הסטייה.',
    p=>Math.abs(compassField(p.current,p.radius/100).bearing),0],
  'thermal-particles': ['תני לגז את הקצב המבוקש', 'מהירות אופיינית', 'מ׳/שנ׳',
    'בחימום הגז המהירות האופיינית עולה. השובל הכתום מראה דרך של אטום אחד בחצי שנייה.',
    p=>heliumGas(p.temperature).rmsSpeed,0],
  'liquid-pressure': ['כווני את עומק החיישן', 'תוספת לחץ', 'קילופסקל',
    'ככל שיורדים עמוק יותר יש יותר נוזל מעל החיישן. באותו עומק, מים לוחצים יותר מהשמן שבניסוי.',
    p=>waterPressure(p.depth,p.liquid?800:1000)/1000,1],
  'charge-forces': ['כווני את הדחייה בין הכדורים', 'כוח דחייה', 'מיליניוטון',
    'כששני המטענים זהים והמרחק ביניהם קטן בחצי, הדחייה מתחזקת פי ארבעה.',
    p=>electricForce(1,p.sign,p.distance)*1000,1],
  collision: ['הקפיצי את עגלת הזהב', 'מהירות הזהב', 'מ׳/שנ׳',
    'ככל שעגלת הזהב כבדה יותר היא יוצאת לאט יותר. פגוש נצמד מצרף אליה גם את העגלה השנייה.',
    (p,t)=>collisionValues(p,t).vb],
  buoyancy: ['כווני את השקיעה של המצוף', 'חלק שקוע', '%',
    'קובייה צפופה יותר שוקעת עמוק יותר. בנוזל צפוף יותר אותה קובייה יכולה לבלוט יותר החוצה.',
    (p,t)=>100*floatValues(p,t).sub,0],
  melting: ['המסי קרח תוך 6 דקות', 'כמות שנמסה', 'גרם',
    'חימום חזק יותר ממיס יותר קרח באותו זמן, עד שכל הקרח במכל נמס.',
    (p,t)=>1000*meltValues(p,t).liquidMass,1],
  photons: ['שחררי אלקטרונים מהלוח', 'אלקטרונים', '',
    'רק פוטון עם מספיק אנרגיה יכול לשחרר אלקטרון. כשצבע האור מתאים, גם הקצב משנה.',
    (p,t)=>photoValues(p,t).count,0],
  rotation: ['צלמי את השמש בגובה הנכון', 'גובה מעל האופק', '°',
    'בבוקר השמש מטפסת ובערב יורדת. היא יכולה להופיע באותו גובה בשעות שונות.',
    p=>solarAltitude(p.hour),0],
  'lunar-phases': ['צלמי ירח באור המתאים', 'חלק מואר', '%',
    'השמש מאירה חצי מהירח. מיום ליום רואים מכאן חלק אחר מהצד המואר.',
    p=>100*litMoonFraction(p.phase/8),0],
  seasons: ['תכנני טיול יום בצפון', 'שעות אור בצפון', 'דקות',
    'ביוני, ככל שמתרחקים צפונה מקו המשווה היום מתארך. בדצמבר קורה ההפך.',
    p=>60*seasonalSun(p.season/4,p.latitude).daylightHours,0],
  'orbital-periods': ['קבעי מתי תסתיים שנה', 'משך הקפה', 'שנות ארץ',
    'רחוק יותר מהשמש המסלול ארוך יותר וגם המהירות קטנה יותר. לוקח יותר זמן לחזור לנקודת ההתחלה.',
    p=>periodYears(p.au)],
  'light-travel': ['שלחי גלויה שתגיע בזמן', 'שנת הגעה', '',
    'על כל שנת אור של מרחק, האור שיוצר את הגלויה צריך עוד שנה בדרך.',
    p=>arrivalYear(p.year,p.distance),0],
  'stellar-spectrum': ['מצאי את הכוכב המתאים', 'אורך הגל בשיא', 'ננומטר',
    'בכוכב חם יותר שיא האור בתרשים עובר לאורך גל קצר יותר.',
    p=>peakNanometres(p.temp),0],
  transit: ['צרי צל על פני כוכב', 'ירידה באור', '%',
    'כוכב לכת גדול יותר יכול להסתיר יותר אור. במעבר בקצה רק חלק ממנו נמצא מול הכוכב.',
    p=>100*(1-transitFlux(p.radius/100,p.impact))],
  'solar-atlas': ['מצאי כוכב לפי הרוחב שלו', 'קוטר ביחס לארץ', '',
    'כדור הארץ הוא יחידת הרוחב שלנו. מספר גדול מ־1 מציין כוכב לכת רחב מכדור הארץ.',
    p=>solarValues(p.planet,4).ratio,3],
};

const workshops = {
  'spring-scale': ['הורידי את הסל עד לקו', 'מתיחת הקפיץ', 'אותו משקל מותח קפיץ רך יותר למרחק גדול יותר.'],
  'gear-train': ['כווני את גלגל השיניים', 'מהירות הסיבוב', 'כשגלגל גדול מסובב גלגל קטן ממנו, הגלגל הקטן משלים יותר סיבובים.'],
  'friction-brake': ['עצרי את המזחלת בדגל', 'מרחק עצירה', 'באותה מהירות התחלתית, יותר חיכוך עוצר את המזחלת במרחק קצר יותר.'],
  'pendulum-clock': ['תקני את שעון המגדל', 'זמן לנדנוד שלם', 'באותו מקום, חוט ארוך יותר מאט את קצב הנדנוד. גם כוח הכבידה משפיע על הקצב.'],
  'pulley-lift': ['הרימי ציוד לבמה', 'כוח נחוץ', 'יותר קטעי חבל תומכים מפחיתים את הכוח הדרוש. בתמורה צריך למשוך חבל ארוך יותר.'],
  'echo-ranging': ['החזירי הד בזמן', 'זמן עד להד', 'הקול צריך להגיע לקיר וגם לחזור. קיר רחוק פי שניים מכפיל את זמן ההמתנה באותו תווך.'],
  'refraction-tank': ['שלחי אור לתוך המכל', 'זווית השבירה', 'באותה זווית כניסה, הגדלת מקדם השבירה מסיטה את הקרן קרוב יותר לאנך.'],
  'converging-lens': ['הקריני תמונה חדה על מסך', 'מרחק התמונה', 'קירוב החפץ לעדשה לכיוון המוקד מרחיק את התמונה מהעדשה.'],
  'tuning-beats': ['כווני דופק לשיר', 'פעימות בשנייה', 'הפעימות חוזרות לפי ההפרש בין שני התדרים. כשההפרש גדל שומעים יותר פעימות בשנייה.'],
  'mixing-cups': ['הכיני אמבט לרובוט', 'חום התערובת', 'כל תוספת של מים חמים מקרבת את התערובת לטמפרטורה שלהם.'],
  'gas-piston': ['התאימי את הלחץ בבוכנה', 'לחץ הגז', 'באותה טמפרטורה, כשאותה כמות של גז נדחסת לחצי נפח הלחץ מוכפל.'],
  'parallel-branches': ['כווני את המסלול העליון', 'זרם עליון', 'ככל שמתח הסוללה עולה, עובר יותר זרם דרך אותו נגד.'],
  'capacitor-charge': ['טעני את מבזק המצלמה', 'מתח אחרי 4 שניות', 'הקבל אוגר מטען. כשמגדילים את ההתנגדות לוקח יותר זמן להגיע לאותו מתח.'],
};
for (const [id,[action,label,why]] of Object.entries(workshops)) {
  const [key,,unit]=instrumentData[id].output;
  experiments[id]=[action,label,unit,why,(p,t)=>benchModels[id](p,t)[key]];
}

// A limited range makes every tick on a phone reachable. Where the second
// quantity cannot affect the metric we keep it fixed rather than offer a dummy control.
const choices = {
  inertia: {pulse:[0,.25,.5,.75,1,1.25,1.5,1.75,2]},
  'sound-medium': {medium:[0,1]},
  'charge-forces': {sign:[1]},
  'compass-current': {current:[0,1,2,3]},
  'tuning-beats': {amplitude:[1]},
  'ramp-energy': {length:[3,4,5,6]},
  rotation:{hour:[6,7,8,9,10,11,12,13,14,15,16,17,18]},
  seasons:{season:[1,3], latitude:[0,10,20,30,40,50]},
  transit:{impact:[0,.75,1]},
  'light-travel':{year:[2000,2010,2020,2030]},
};
const secondaryFirst = new Set(['lever-balance','electric-loop','sound-medium','seasons','melting','photons']);
export function targetDialValues(id,c) {
  return choices[id]?.[c.id] ?? c.options?.map(o=>o.value) ??
    Array.from({length:1+Math.round((c.max-c.min)/c.step)},(_,i)=>+(c.min+i*c.step).toFixed(5));
}

// Only advance the gauge where there is a measurement at that instant.
// A full-period result or a peak in a spectrum is not a progress percentage.
const temporal = new Set(['inertia','force-mass','lever-balance','collision','melting','photons']);
const timedFinish = new Set(['free-fall','ramp-energy']);
const specialSetup = {
  photons:{color:2}, seasons:{season:1}, 'electric-loop':{closed:1},
};
export const roundLength = 5;
export function targetRound(scene, number) {
  const previous = new Set();
  let round;
  for (let i = number - number % roundLength; i <= number; i++) {
    round = newTarget(scene, i, previous);
    previous.add(round.goal);
  }
  return round;
}

// A rehearsal belongs to the flag just reached, even after the fifth light.
// Vary its givens and target, without introducing a new control or removing
// the forecast. For a seesaw the goal is always balance, so vary the load.
export function practiceRound(scene, previous, settings=previous.solution) {
  const next=targetRound(scene,previous.number+1);
  return newTarget(scene,previous.number,new Set([previous.goal]),{previous,next,settings});
}

function newTarget(scene, number, previous, practice) {
  const variant=practice ? practice.previous.variant+1 : 0;
  const {id}=scene;
  const [task,label,unit,why,read,precision=2]=experiments[id];
  const result=params=>Number(read(params,scene.duration).toFixed(precision));
  const sample = temporal.has(id) ? (p,t) => Number(read(p,t).toFixed(precision)) :
    timedFinish.has(id) ? (p,t) => Math.min(result(p), Number(t.toFixed(precision))) : null;
  const stage=number%roundLength, cycle=Math.floor(number/roundLength)+variant;
  const start={...defaults(scene), ...specialSetup[id]};
  const dials=scene.controls.map(c=>({...c, values:targetDialValues(id,c)}));
  if(secondaryFirst.has(id)) dials.reverse();
  const [first,second]=dials;
  const double=stage>=3 && second && second.values.length>1;
  // An alternate given, such as a lab on the moon, is also practice
  // applying a one-dial skill to a changed environment.
  for(const dial of dials) if(!dial.values.includes(start[dial.id])) start[dial.id]=dial.values[0];
  const adjustable=double ? [...dials] : [first];
  const pick=(arr,n)=>arr[n%arr.length];
  if (second && stage>0 && !double && id!=='lever-balance') {
    const candidates=second.values.filter(v=>{
      const set=new Set(first.values.map(x=>result({...start,[first.id]:x,[second.id]:v})));
      return set.size>1;
    });
    if(candidates.length) start[second.id]=pick(candidates,stage+cycle);
  }
  const values=first.values.flatMap(x=>(double ? second.values : [null]).map(y=>({
    ...start, [first.id]:x,...(double ? {[second.id]:y} : {}),
  })));
  // The seesaw starts with equal masses. Each following attempt must balance
  // a different load. In the final two trials the distance is fixed instead.
  if (id==='lever-balance') {
    const mass=practice ? [2,1,3].find(m=>m!==practice.previous.solution.mass && m!==practice.next.solution.mass)
      : pick([2,1,3],stage+cycle);
    start.mass=mass;
    start.arm=10;
    if(double) {
      start.arm=60/mass;
      start.mass=mass===1?3:1;
      adjustable.splice(0,1);
    }
  } else if (double && id==='electric-loop') start.closed=0;
  else if (double && id==='photons') start.color=0;
  else if (double && id==='melting') start.mass=50;
  const configurations=id==='lever-balance' ?
    adjustable[0].values.map(x=>({...start,[adjustable[0].id]:x})) : values;
  const measured=configurations.map(params=>({params,value:result(params)}));
  const range=measured.map(row=>row.value);
  // For a one-dial rehearsal, start from the last working setting.
  // This also frees the normal starting value for a new three-tick puzzle.
  if(practice && id!=='lever-balance' && !double) {
    const carry=practice.settings[first.id];
    const at=result({...start,[first.id]:carry});
    if(measured.some(row=>row.value>0 && row.value!==at && !previous.has(row.value))) start[first.id]=carry;
  }
  const initial=result(start);
  let options=measured.filter(({value})=>value!==initial && (id==='lever-balance' ? value===0 : value>0));
  const fresh = options.filter(a=>!previous.has(a.value));
  if (fresh.length) options = fresh;
  // Avoid rehearsing the exact answer to the next scored challenge.
  if(practice) {
    const distinct=options.filter(a=>a.value!==practice.next.goal);
    if(distinct.length) options=distinct;
  }
  // When there are two dials, prefer a destination that really needs both.
  if(double) {
    const both=options.filter(a=>!measured.some(b=>b.value===a.value&&dials.some(c=>b.params[c.id]===start[c.id])));
    if(both.length) options=both;
  }
  if(!options.length) options=measured.filter(({value})=>value!==initial);
  if(!options.length) throw new Error('No measurable change in '+id);
  const chosen=pick(options,stage + cycle * (stage+1) + 1);
  const fixed=second && dials.find(d=>!adjustable.includes(d));
  return {
    id, task, label, unit, why, stage, number, variant, result, sample, adjustable, initial, start,
    fixed:fixed ? fixed.label+' · '+controlLabel(fixed,start[fixed.id]) : '',
    forecast:stage<2||stage===3, goal:chosen.value, solution:chosen.params,
    // A balanced seesaw always sits at the center, including a trial where
    // all other available configurations tip the same way.
    low:id==='lever-balance' ? -12 : sample ? Math.min(0,...range) : Math.min(...range),
    high:id==='lever-balance' ? 12 : Math.max(...range),
  };
}
