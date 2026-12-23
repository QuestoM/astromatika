import { balanceAlgebraView, balanceOrientationView } from './five-balance.js';

const esc = value => String(value).replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[ch]);
let serial = 0;

function preview(p, phase, action) {
  // Change only the known weights. The same hidden mass determines the
  // direction of tilt before and after a learner tries an operation.
  const g = {...p.g};
  if (action === 'add') {
    g.rightUnits += g.leftUnits;
    g.leftUnits *= 2;
  } else if (action === 'both' || action === 'left') {
    if (action === 'both') g.rightUnits -= g.leftUnits;
    g.leftUnits = 0;
  }
  const view = balanceAlgebraView({...p, g}, phase);
  if (phase==='concrete') view.description = balanceOrientationView(g,'trial').description;
  return view;
}

function definitions(key) {
  const ramp = (id, colors, horizontal = false) =>
    '<linearGradient id="'+key+id+'" x2="'+(horizontal?1:0)+'" y2="'+(horizontal?0:1)+'">'+
    colors.map((color,i) => '<stop offset="'+(i/(colors.length-1))+'" stop-color="'+color+'"/>').join('')+
    '</linearGradient>';
  return '<defs>'+
    ramp('metal',['#784029','#c77a35','#ffe09a','#faaf50','#9a522e'],true)+
    ramp('pan',['#fff7cc','#ffc366','#b66932','#68362d'])+
    ramp('steel',['#eef8f6','#c3d9d7','#93b1b3'])+
    ramp('parcel',['#cf985f','#bb8354','#9d6a40'])+
    '</defs>';
}

// The bottom of each object sits at y=0. Parcels and weights look the same as in
// the drawing she has just balanced, because they are the same objects.
function parcel(x, y, value, size, key) {
  return '<g class="fl-scale-box" transform="translate('+x+' '+y+') scale('+size+')">'+
    '<rect x="-23" y="-45" width="46" height="44" rx="4" fill="url(#'+key+'parcel)" stroke="#ffdc9e" stroke-width="1.8"/>'+
    '<path d="M-4 -44H4V-34H-4Z" fill="#eed19c"/><path d="M-21.5 -34H21.5" stroke="#805538" stroke-width="1.6"/>'+
    '<text y="-9" font-size="27" fill="#182a39">'+esc(value)+'</text></g>';
}

function weight(units, x, size, key, motion='') {
  return '<g transform="translate('+x+' 0) scale('+size+')">'+
    (motion==='lift' ? '<g class="fl-scale-lift" opacity="0" aria-hidden="true">' :
      '<g class="fl-scale-weight '+motion+'" data-mass="'+esc(units)+'">')+
    '<path d="M-9 -39V-48A9 9 0 0 1 9 -48V-39" fill="none" stroke="#d0e5e6" stroke-width="5"/>'+
    '<path d="M-20 -41Q-19 -44 -14 -44H14Q19 -44 20 -41L29 -7Q30 -1 23 -1H-23Q-30 -1 -29 -7Z" fill="url(#'+key+'steel)" stroke="#f4fbfa" stroke-width="1.8"/>'+
    '<text y="-12" font-size="28" fill="#193844">'+esc(units)+'</text></g></g>';
}

function objects(boxes, units, mass, key, action, delta) {
  const stacked = boxes > 3;
  const columns = stacked ? Math.ceil(boxes / 2) : boxes;
  const size = stacked ? .81 : boxes === 3 && action === 'add' ? .8 : 1;
  const gap = 51 * size;
  const weights = action === 'add' ? [units - delta, delta] : units ? [units] : [];
  const w = action === 'add' && boxes === 3 ? .75 : 1;
  const width = columns * gap + weights.length * 63 * w;
  const start = -width / 2;
  let items = '';
  for (let i=0; i<boxes; i++) {
    const y = -Math.floor(i/columns) * size * 47;
    items += parcel(start + (i%columns + .5) * gap, y, mass, size, key);
  }
  if (action==='remove' && boxes) items = '<g class="fl-scale-slide">'+items+'</g>';
  for (const [i, amount] of weights.entries()) {
    const x = start + columns * gap + (i + .5) * 63 * w;
    items += weight(amount, x, w, key, i ? 'fl-scale-in' : '');
  }
  // A removed mass lifts out of the pan. It is decoration only, hidden in
  // the resting state and when motion is reduced.
  if (action === 'remove') {
    items += weight(delta, boxes ? columns * gap / 2 : 57, .9, key, 'lift');
  }
  return items;
}

function pan(side, result, action, delta, key, angle, symbol) {
  const left = side==='left', boxes = left ? result.lb : result.rb, units = left ? result.lu : result.ru;
  const motion = action==='both' || (left && action==='left') ? 'remove' : action;
  // Counter-rotate each pan about its attachment to keep the cargo upright.
  return '<g data-pan="'+side+'" data-boxes="'+esc(boxes)+'" data-units="'+esc(units)+'" transform="translate('+(left?-154:154)+' 0)">'+
    '<g class="fl-scale-tray" transform="rotate('+(-angle)+')">'+
    '<path d="M-30 -18L-10 1Q0 12 10 1L30 -18Z" fill="url(#'+key+'metal)" stroke="#472f31" stroke-width="3"/>'+
    '<circle r="7" fill="#4c3440" stroke="#ffd982" stroke-width="3"/>'+
    '<path d="M-111 -30L-96 -17Q-91 -14 -80 -14H80Q91 -14 96 -17L111 -30Z" fill="url(#'+key+'pan)" stroke="#492b2c" stroke-width="3"/>'+
    '<rect x="-113" y="-32" width="226" height="7" rx="3.5" fill="#ffe098" stroke="#8f542c" stroke-width="2"/>'+
    '<path d="M-109 -31H109" stroke="#ffffc8" stroke-width="2.5" stroke-linecap="round"/>'+
    '<g transform="translate(0 -32)">'+objects(boxes,units,symbol,key,motion,delta)+'</g></g></g>';
}

function dial(key, angle) {
  return '<ellipse cx="280" cy="198" rx="95" ry="9" fill="#082839" opacity=".5"/>'+
    '<path d="M221 193Q258 174 263 145L268 82H292L297 145Q302 174 339 193Z" fill="url(#'+key+'metal)" stroke="#49303a" stroke-width="3"/>'+
    '<rect x="211" y="186" width="138" height="13" rx="6" fill="url(#'+key+'pan)" stroke="#4e3230" stroke-width="3"/>'+
    '<path d="M236 83A53 53 0 0 1 324 83L280 126Z" fill="#ffe9b0" stroke="#9e582f" stroke-width="4"/>'+
    '<path d="M249 79L255 85M311 79L305 85M263 69L266 77M297 69L294 77M280 66V77" stroke="#5b3933" stroke-width="4" stroke-linecap="round"/>'+
    '<g transform="translate(280 117)"><g class="fl-scale-needle" transform="rotate('+(angle*4)+')">'+
    '<path d="M-5 0L0 -44L5 0Z" fill="#a02c32" stroke="#731f28" stroke-width="2"/></g>'+
    '<circle r="7" fill="#fff0b0" stroke="#674133" stroke-width="3"/></g>';
}

// The pans keep the two colours that name them in the drawing.
const leftTint = '#ffcb8f', rightTint = '#9defd1';
function label(x, text, tint) {
  return '<rect x="'+(x-92)+'" y="5" width="184" height="38" rx="14" fill="#0a2639" stroke="#548288" stroke-width="1.5"/>'+
    '<text x="'+x+'" y="34" font-size="30" fill="'+tint+'">'+esc(text)+'</text>';
}

export function scaleView(p, phase, action='start') {
  if (!['operation','concrete'].includes(phase) || p.level!==0 || !['left','both','add'].includes(action)) action='start';
  const {description, equation, result} = preview(p,phase,action);
  const [left, op, right] = equation.split(/ ([<=>]) /);
  const angle = op==='=' ? 0 : op==='<' ? 6 : -6;
  const key = 'fls'+(++serial)+'-';
  const choosing = phase==='equation' || phase==='concrete';
  const symbol = result.substituted ? result.m : phase==='concrete' ? '?' : 'x';
  // During equation selection show the actual inventory only. The written
  // equation appears after the learner has chosen it.
  const labels = choosing ? label(126,'כף שמאל',leftTint) + label(434,'כף ימין',rightTint)
    : label(126,left,leftTint) + label(434,right,rightTint) +
      '<text x="280" y="39" font-size="45" fill="'+(angle?'#ffaf8e':'#91ffdb')+'">'+esc(op)+'</text>';
  return '<svg class="fl-scale" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 210" width="100%" height="100%" direction="ltr" text-anchor="middle" role="img" '+
    'aria-label="'+esc(description)+'" data-scale-action="'+action+'" data-balanced="'+!angle+'">'+
    definitions(key)+labels+dial(key,angle)+
    '<g transform="translate(280 153)"><g class="fl-scale-arm" transform="rotate('+angle+')">'+
    '<rect x="-165" y="-8" width="330" height="16" rx="8" fill="url(#'+key+'pan)" stroke="#422a31" stroke-width="3"/>'+
    pan('left',result,action,p.g.leftUnits,key,angle,symbol)+pan('right',result,action,p.g.leftUnits,key,angle,symbol)+'</g>'+
    '<circle r="22" fill="url(#'+key+'metal)" stroke="#492d2b" stroke-width="3"/>'+
    '<circle r="15" fill="#19475a" stroke="#fff1b9" stroke-width="2"/>'+
    '<path d="M0 -12L3 -3L11 0L3 3L0 12L-3 3L-11 0L-3 -3Z" fill="#ffe598"/></g></svg>';
}
