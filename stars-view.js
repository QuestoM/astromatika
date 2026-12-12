import { constellations } from './academy-stars.js';

const number = n => n.toLocaleString('he-IL');
const amount = n => n === 1 ? 'כוכב אחד' : number(n) + ' כוכבים';
const star = '<span class="as-symbol" aria-hidden="true">✦</span>';
const origin = '#log/stars';
const link = (href, label, cls='as-link') => '<a class="'+cls+'" href="'+href+'">'+label+'</a>';
const balance = n => '<span class="as-balance">'+star+'<bdi>'+number(n)+'</bdi> '+(n===1?'כוכב למידה':'כוכבי למידה')+'</span>';
const page = (state, screen, content) => '<div class="as-journal as-'+screen+
  '" data-passport-voice="academy-stars" data-star-total="'+state.stars+'" data-star-page="'+screen+'">'+content+'</div>';

export function starJournalLabel(n) {
  return n === 0 ? 'יומן הכוכבים' : 'הכוכבים שלי · ' + number(n);
}

function picker(label, items, route, current) {
  return '<label class="as-select"><span>'+label+'</span><select data-star-destination aria-label="'+label+'">'+
    items.map(item=>'<option value="'+route+item.id+'"'+(item.id===current?' selected':'')+'>'+item.title+'</option>').join('')+
    '</select></label>';
}

// The brass arc measures only the stretch between two real album thresholds.
// The glass shows a chart only after the corresponding observation is earned.
function starInstrument(state) {
  const {stars, unlocked, next} = state;
  const chart = unlocked.at(-1);
  const lower = next ? chart?.at || 0 : constellations.at(-2).at;
  const upper = next?.at ?? constellations.at(-1).at;
  const angle = 270 * Math.min(1, (stars - lower) / (upper - lower));
  const href = chart ? origin+'/album/'+chart.at : origin+'/rules/knowledge';
  const label = chart ? 'לתצפית באלבום · '+chart.title : 'איך מרוויחים כוכב ראשון?';
  const glass = chart
    ? '<img class="as-optic-chart" src="./assets/constellations/'+chart.chart+'.webp" alt="">'
    : '<span class="as-iris" aria-hidden="true"></span>';

  return '<a class="as-telescope" href="'+href+'" aria-label="'+label+'" '+
    'style="--as-arc:'+angle+'deg"><span class="as-mount" aria-hidden="true"></span>'+
    '<span class="as-optic" aria-hidden="true"><span class="as-graduations"></span>'+
    '<span class="as-measure"></span><span class="as-needle"></span>'+
    '<span class="as-glass">'+glass+'</span>'+
    '<span class="as-scale-start">'+number(lower)+'</span><span class="as-scale-end">'+number(upper)+'</span>'+
    '</span><span class="as-plate">'+label+' <i aria-hidden="true">←</i></span></a>';
}

function overview(state) {
  const {stars, unlocked, next, goal} = state;
  const last = unlocked.at(-1);
  const progress = next
    ? '<span>התצפית הבאה</span><h2>'+next.title+'</h2>'+
      '<progress aria-label="בדרך אל '+next.title+'" value="'+(stars-(last?.at||0))+'" max="'+
      (next.at-(last?.at||0))+'"></progress><strong>עוד '+amount(next.at-stars)+' לפתיחה</strong>'
    : '<h2>כל קבוצות הכוכבים באלבום שלך!</h2><span>אפשר להמשיך לאסוף כוכבים בתחנות.</span>';
  return page(state,'overview',
    '<nav class="as-top">'+link('#log','← ליומן הטיסה','as-back')+link('#log/atlas','לאטלס המסעות','as-back')+'</nav>'+
    '<header class="as-sky as-observatory"><div class="as-observatory-copy"><h1>יומן הכוכבים שלי</h1>'+
    balance(stars)+'<div class="as-target">'+progress+'</div></div>'+starInstrument(state)+'</header>'+
    '<div class="as-bottom"><div class="as-suggestion"><h2>מה לנסות עכשיו?</h2><p>'+goal.text+'</p>'+
    link(goal.href,'למשחק ←')+'</div><nav class="as-tabs" aria-label="ביומן הכוכבים">'+
    link(origin+'/rules/knowledge','איך הרווחתי כוכבים?')+link(origin+'/album','אלבום שמי הלילה · '+unlocked.length+' מתוך '+constellations.length)+'</nav></div>');
}

function rulesView(state,id) {
  const area = state.areas.find(a=>a.id===id) || state.areas[0];
  const selector = picker('תחנה',state.areas,origin+'/rules/',area.id);
  const rows = area.rules.map(r=>'<li><span>'+r.label+'</span><small>'+amount(r.points)+' לכל הישג כזה</small>'+
    '<strong aria-label="'+r.earned+' הישגים שהושלמו">'+star+' <bdi>'+number(r.earned*r.points)+'</bdi></strong></li>').join('');
  return page(state,'rules',
    '<nav class="as-top">'+link(origin,'← לכל הכוכבים','as-back')+selector+'</nav>'+
    '<div class="as-rules-body"><header class="as-intro"><h1>'+area.title+'</h1>'+balance(area.stars)+
    '<p>כל הישג מזכה פעם אחת.</p>'+link(area.href,'לפתיחת התחנה ←')+'</header>'+
    '<ul class="as-lines" aria-label="איך מרוויחים כאן כוכבים">'+rows+'</ul></div>');
}

function albumView(state, at) {
  const library = state.unlocked.slice().reverse();
  const item = library.find(c=>String(c.at)===at) || library[0];
  const choose = library.length > 1 ? picker('קבוצת כוכבים',library.map(c=>({id:String(c.at),title:c.title})),
    origin+'/album/',String(item.at)) : '';
  return page(state,'album',
    '<nav class="as-top">'+link(origin,'← לכל הכוכבים','as-back')+choose+'</nav><article class="as-letter">'+
    (item ? '<div class="as-photo as-chart"><img src="./assets/constellations/'+item.chart+'.webp" alt="מפת הכוכבים של '+item.title+'"></div>' :
      '<div class="as-photo" role="img" aria-label="מצפה הכוכבים של לירה"></div>')+'<div><span>אלבום שמי הלילה</span><h1>'+
    (item ? item.title : 'התצפית הראשונה שלי')+'</h1><p>'+
    (item ? item.clue : 'כשתאספי את הכוכב הראשון, נפתח כאן יחד קבוצת כוכבים ורעיון לתצפית.')+'</p>'+
    (item ? '<small>נפתח בזכות '+amount(item.at)+'</small>' : link(state.goal.href,'לתחנה שבה אפשר להרוויח כוכב ←'))+
    '</div></article>');
}

export function starsView(state, section, item) {
  if (section === 'rules') return rulesView(state,item);
  if (section === 'album') return albumView(state,item);
  return overview(state);
}
