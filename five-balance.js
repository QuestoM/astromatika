// Both the instrument and its walkthrough use the same counts. A "unit" is
// one unit of known mass; an unknown box has identical mass on either pan.
const boxCount = count => count === 1 ? 'קופסה אחת' : count === 2 ? 'שתי קופסאות' : count + ' קופסאות';
const unitCount = count => count === 1 ? 'יחידת מסה אחת' : count + ' יחידות מסה';
const timesX = boxes => boxes === 1 ? 'x' : boxes + 'x';
const side = (boxes, units) => boxes ? timesX(boxes) + (units ? ' + ' + units : '') : String(units);
const numericSide = (boxes, units, mass) => boxes ? boxes + ' × ' + mass + (units ? ' + ' + units : '') : String(units);
const symbol = (left, right) => left < right ? '<' : left > right ? '>' : '=';

function contents(boxes, units) {
  if (!boxes) return units ? unitCount(units) : 'כף ריקה';
  return boxCount(boxes) + (units ? ' ועוד ' + unitCount(units) : '');
}

export const balanceVoiceLines = [
  ['start','נרצה לגלות כמה שוקלת קופסה אחת. על הכף השמאלית והימנית אפשר לראות קופסאות ומשקולות. כל קופסה סגורה שוקלת כמו כל קופסה אחרת. המספר שעל משקולת אומר כמה יחידות מסה יש בה. הכפות בדוגמה מאוזנות.'],
  ['remove-boxes','הסרנו מכל כף אותו מספר קופסאות זהות. התבונני בכל כף מחדש. כשהורדנו מסה שווה משני הצדדים, המאזניים נשארו מאוזנים.'],
  ['remove-units','הסרנו משקולות באותה מסה משתי הכפות. עכשיו כל הקופסאות בצד אחד, וכל המסה הידועה בצד השני.'],
  ['groups','חילקנו את שתי הכפות לאותו מספר קבוצות שוות. לכל קופסה בכף השמאלית מתאימה מנה אחת של משקולות בכף הימנית.'],
  ['one-group','נשארה מנה אחת מכל צד. המספר שעל המשקולת מראה כמה יחידות מסה שוקלת קופסה אחת.'],
  ['verify','החזרנו את שתי הכפות למצבן הראשון והצבנו את המסה שמצאנו בכל קופסה. כשהסכומים שווים, הפתרון מתאים למאזניים המקוריים.'],
  ['weigh','המחוון קובע איזו מסה מנסים להציב בכל קופסה. הזיזי אותו והתבונני בכפות. הכף הכבדה יורדת. כאשר המוט אופקי והסכומים שווים, ההשערה מתאימה.'],
  ['cancel','בחרי כמה קופסאות וכמה יחידות מסה להסיר מכל כף. בכל הזזה משני הצדדים יורדת אותה כמות. חפשי מצב שבו נשארות קופסאות בשמאל ומשקולות בימין.'],
  ['free','המחוון הראשון משנה את המסה של כל הקופסאות. המחוון השני משנה רק את המשקולות בכף הימנית. אחרי שאת משנה צד אחד, נסי לאזן בעזרת הצד השני.'],
].map(([phase,text]) => ({id:'five-balance-step-' + phase, character:'kepler', text}));

export const balanceBridgeVoice = {
  id:'five-first-balance-to-x', character:'kepler',
  text:'נרצה לגלות כמה שוקלת קופסה אחת. במקום סימן השאלה נכתוב עכשיו את האות אִיקְס. היא שם קצר למסה שמסתתרת בכל קופסה. על המשקולות כתוב כמה הן שוקלות. המוט ישר, ולכן המסה הכוללת שווה בשתי הכפות.',
};

function makeView(g, stage, values = {}) {
  const {
    lb = g.leftBoxes, rb = g.rightBoxes, lu = g.leftUnits, ru = g.rightUnits,
    mass = g.mass, groups = 0, splitWeights = false, substituted = false, showTotals = false,
  } = values;
  const leftTotal = lb * mass + lu, rightTotal = rb * mass + ru;
  const knownLeft = lu ? [lu] : [];
  // Separate the matching removable weights in a worked example. Their sum
  // always remains the displayed total on that pan.
  const knownRight = groups ? Array(groups).fill(ru / groups)
    : splitWeights && lu > 0 && ru > lu ? [lu, ru - lu] : ru ? [ru] : [];
  const result = {stage, lb, rb, lu, ru, m:mass, l:leftTotal, r:rightTotal,
    groups, knownLeft, knownRight, substituted, showTotals};
  const inventory = 'שמאל: ' + contents(lb,lu) + ' · ימין: ' + contents(rb,ru);
  const reading = showTotals ? 'סך המסה בשמאל: ' + leftTotal + ' · בימין: ' + rightTotal
    : groups ? groups + ' קבוצות שוות בכל כף · בכל קבוצה קופסה אחת מול ' + unitCount(ru / groups)
    : inventory;
  const comparison = leftTotal === rightTotal ? 'הכפות מאוזנות.' : leftTotal > rightTotal ? 'הכף השמאלית כבדה יותר.' : 'הכף הימנית כבדה יותר.';
  const measured = substituted ? ' בכל קופסה ' + unitCount(mass) + '.' : '';
  const description = inventory + '.' + measured + ' ' + comparison + (groups || showTotals ? ' ' + reading + '.' : '');
  const left = substituted ? numericSide(lb,lu,mass) : side(lb,lu);
  const right = substituted ? numericSide(rb,ru,mass) : side(rb,ru);
  return {result, reading, description, equation:left + ' ' + symbol(leftTotal,rightTotal) + ' ' + right};
}

export function balanceInstrument(p, settings) {
  const g = p.g;
  const removing = p.level === 2 && !p.free;
  return makeView(g, removing ? 'cancel' : 'weigh', {
    lb:g.leftBoxes - (settings.boxes || 0), rb:g.rightBoxes - (settings.boxes || 0),
    lu:g.leftUnits - (settings.units || 0), ru:(settings.weight ?? g.rightUnits) - (settings.units || 0),
    mass:settings.mass ?? g.mass, showTotals:!removing,
  });
}

// A first encounter is entirely concrete: the learner sees individual metal
// weights, closed parcels, and the direction of tilt. Only a later lesson
// introduces a letter or a symbolic equation.
export function balanceOrientationView(g, when, change = {}) {
  const lb=change.lb ?? g.leftBoxes, rb=change.rb ?? g.rightBoxes;
  const left=change.leftWeights ?? (g.leftUnits?[g.leftUnits]:[]);
  const right=change.rightWeights ?? (g.rightUnits?[g.rightUnits]:[]);
  const units=weights=>weights.reduce((total,unit)=>total+unit,0);
  const stage='first-'+when;
  const view=makeView(g,stage,{lb,rb,lu:units(left),ru:units(right),mass:change.mass ?? g.mass});
  const {l,r}=view.result;
  Object.assign(view.result,{beginner:true,addedDisk:Boolean(change.addedDisk),highlight:change.highlight,knownLeft:left,knownRight:right});
  const inventory=(boxes,weights)=>{
    const parts=[];
    if(boxes)parts.push(boxCount(boxes));
    for(const weight of weights)parts.push('משקולת של '+unitCount(weight));
    return parts.join(' ועוד ')||'כף ריקה';
  };
  view.reading=l===r?'שתי הכפות באותו גובה · המסה הכוללת שווה':
    l>r?'כף שמאל נמוכה יותר · היא נושאת יותר מסה':'כף ימין נמוכה יותר · היא נושאת יותר מסה';
  const disks=change.addedDisk?' על כל אחת מהקופסאות מונחת עכשיו דיסקית של יחידת מסה אחת.':'';
  const weightFocus=left.length+right.length===1?'מסומנת המשקולת עם המספר':'מסומנות המשקולות עם המספרים';
  const focus={box:'מסומנות הקופסאות הסגורות',weight:weightFocus,beam:'מסומן המוט שמחבר את הכפות'}[change.highlight];
  view.description='בכף השמאלית '+inventory(lb,left)+'. בכף הימנית '+inventory(rb,right)+'.'+disks+' '+view.reading+'.'+(focus?' '+focus+'.':'');
  if(focus)view.reading=focus;
  delete view.equation;
  return view;
}

// Active equation choices show the source arrangement. An active value prompt
// shows the remaining boxes and the whole remaining mass, before division.
export function balanceAlgebraView(p, phase) {
  const g = p.g;
  if (phase === 'value') return makeView(g, 'remaining', {
    lb:g.leftBoxes - g.rightBoxes, rb:0, lu:0, ru:g.rightUnits - g.leftUnits,
  });
  if (phase === 'proof') return makeView(g, 'verify', {substituted:true, showTotals:true});
  return makeView(g, 'source');
}

export function balanceLesson(p) {
  const g = p.g, count = g.leftBoxes - g.rightBoxes, remaining = g.rightUnits - g.leftUnits;
  const groups = {...g, leftBoxes:count, rightBoxes:0, leftUnits:0, rightUnits:remaining};
  const total = g.leftBoxes * g.mass + g.leftUnits;
  const steps = [];
  const stage = (id, title, instruction, view, action) => {
    const voiceId = id==='start'?balanceBridgeVoice.id:'five-balance-step-'+id;
    steps.push({id, title, instruction, view, equation:view.equation, action, voiceId});
  };
  stage('start','מה מונח על הכפות?',
    'נרצה לגלות כמה שוקלת קופסה אחת. במקום סימן השאלה כתבנו על כל קופסה x. זה שם קצר למסה שמסתתרת בה.',
    makeView(g,'start',{splitWeights:true}),
    g.rightBoxes ? 'הסירי ' + boxCount(g.rightBoxes) + ' מכל כף' : 'הסירי ' + unitCount(g.leftUnits) + ' מכל כף');
  if (g.rightBoxes) {
    stage('remove-boxes','הקופסאות המשותפות ירדו',
      'הסרנו ' + boxCount(g.rightBoxes) + ' מכל כף. בשמאל ' + (count===1?'נשארה ':'נשארו ') + boxCount(count) + '. המשקולות נשארו במקומן.',
      makeView(g,'remove-boxes',{lb:count, rb:0, splitWeights:true}), 'הסירי ' + unitCount(g.leftUnits) + ' מכל כף');
  }
  stage('remove-units','רק קופסאות מול משקולות',
    'מימין היו ' + unitCount(g.rightUnits) + '. הסרנו ' + g.leftUnits + ' מכל כף. עכשיו ' + boxCount(count) + ' ' + (count===1?'מאזנת ':'מאזנות ') + unitCount(remaining) + '.',
    makeView(groups,'remove-units'), count > 1 ? 'חלקי ל־' + count + ' קבוצות שוות' : 'בדקי בכפות המקוריות');
  if (count > 1) {
    const grouped = makeView(groups,'groups',{groups:count});
    grouped.equation = count + 'x ÷ ' + count + ' = ' + remaining + ' ÷ ' + count;
    stage('groups','מנה שווה לכל קופסה',
      'חילקנו ' + remaining + ' יחידות ל־' + count + ' קבוצות שוות. מול כל קופסה נמצאת משקולת של ' + unitCount(g.mass) + '.',
      grouped, 'השאירי קבוצה אחת בכל כף');
    stage('one-group','כמה שוקלת קופסה אחת?',
      'נשארה קופסה אחת מול ' + unitCount(g.mass) + '. חילקנו את שני האגפים ב־' + count + ', ולכן גם המנה היחידה מאוזנת.',
      makeView(g,'one-group',{lb:1,rb:0,lu:0,ru:g.mass}), 'בדקי בכפות המקוריות');
  }
  const verified = makeView(g,'verify',{substituted:true,showTotals:true});
  stage('verify','מציבים בחזרה',
    'חזרנו למאזניים המקוריים. הצבנו ' + g.mass + ' בכל קופסה וקיבלנו ' + unitCount(total) + ' בכל אחת מהכפות.',verified);
  return steps;
}

export function balanceModelVoice(p) {
  return 'five-balance-step-' + (p.free ? 'free' : p.level === 2 ? 'cancel' : 'weigh');
}

export function balanceLabCue(p, phase) {
  if (phase === 'model' && p.free) return 'הזיזי מחוון אחד בכל פעם. איזו כף יורדת ואיך אפשר להחזיר אותה לגובה השנייה?';
  if (phase === 'model' && p.level === 2) return 'כל צעד במחוון העליון מסיר קופסה מכל צד. כל צעד בתחתון מסיר יחידת מסה מכל צד.';
  if (phase === 'model') return 'המחוון הוא הניחוש שלך למסה של קופסה אחת. כף כבדה יורדת. בזמן איזון מופיע סימן שוויון.';
  if (phase === 'equation') return 'ספרי בנפרד את הקופסאות ואת המשקולות בכל כף. הקופסאות הזהות מיוצגות באותה אות.';
  if (phase === 'operation') return 'כדי לשמור על איזון, הפעולה חייבת להשפיע באותה מידה על שתי הכפות.';
  if (phase === 'value') return 'המסה שנשארה בצד ימין שייכת לכל הקופסאות שנותרו בשמאל. איזו מנה שייכת לקופסה אחת?';
  return 'הציבי את המסה שמצאת בכל הקופסאות ובדקי שוב את הסכום בכל כף.';
}
