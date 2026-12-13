import { spokenChoices } from './spoken-choices.js';

// Spell out compact notation so that a device reader does not silently drop
// a minus sign, a fraction bar, a square or a made-up operation symbol.
const names = {
  '×':'כפול', '·':'כפול', '÷':'חלקי', '/':'חלקי', '−':'מינוס', '-':'מינוס',
  '+':'ועוד', '=':'שווה', '²':'בריבוע', '(':'פתח סוגריים', ')':'סגור סוגריים',
  x:'איקס', X:'איקס', Y:'וואי', a:'אֵיי', b:'בִּי', '★':'כוכב', '◆':'מעוין מלא', '◇':'מעוין ריק',
  '→':'ואז', '₪':'שקלים',
};
export function readEquation(value) {
  return String(value).replace(/([0-9a])(?=[abx])/g,'$1×')
    .replace(/לק״מ/g,'לקילומטר').replace(/ק״מ/g,'קילומטרים').replace(/מ׳ בשנייה/g,'מטרים בשנייה')
    .replace(/[×·÷/−+²=()xXYab★◆◇→₪-]/g,ch=>' '+names[ch]+' ')
    .replace(/\s+/g,' ').replace(/ ([.,?])/g,'$1').trim();
}

const reading = value => readEquation(String(value).replace(/\[([^\]]+)\]/g,'בסוגריים $1').replace(/\?/g,' סימן שאלה '));
export function flightQuestionText(q, exam) {
  const {display, pairs, diagram, options} = q;
  const data = [
    display && display.split('\n').map(reading).join('. '),
    pairs?.map(([input, output]) => 'קלט ' + reading(input) + ' פלט ' + reading(output)).join('. '),
    diagram?.bottom && 'בשורה התחתונה ' + diagram.bottom.map(reading).join(', '),
    diagram?.top && 'בשורה העליונה ' + diagram.top.map(reading).join(', '),
    diagram?.operationLabel,
  ].filter(Boolean).join('. ').replace(/\.$/,'');
  const task = exam ? 'בחרי תשובה אחת' : 'בחרי תשובה אחת ולחצי על בדיקה';
  return [q.prompt, data && data+'.', spokenChoices(options.map(reading),task)].filter(Boolean).join(' ');
}
