import { icon } from './icons.js';
import { vocabularyChoiceReader, vocabularyRecordings } from './vocabulary-narration.js';
import { cityStops, cityStop, cityScore, districts, districtStops, nextCityStop, prepareVisit } from './vocabulary-city.js';
import {
  activeLists, addEntry, advanceRound, answerTurn, beginRound, contextSentence, modes, newList, normalize,
  importVocabularyPaste, parseVocabularyPaste, parkRound, removeEntry, resumeParkedRound, spelling, vocabularyState, wordPool,
} from './vocabulary-engine.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const en = text => '<bdi dir="ltr" lang="en">' + esc(text) + '</bdi>';
const btn = (act, label, primary = false) => '<button type="button" data-action="' + act + '"' +
  (primary ? ' class="vw-primary"' : '') + '>' + esc(label) + '</button>';
const opt = (value, label, current) => '<option value="' + esc(value) + '"' +
  (String(value) === String(current) ? ' selected' : '') + '>' + esc(label) + '</option>';
const bandName = n => 'מילים ' + ((n - 1) * 500 + 1) + '–' + (n * 500);
const topicNames = {
  greeting:'ברכות והיכרות', travel:'בדרך', senses:'החושים', sky:'שמיים וחלל', home:'בבית',
  nature:'בטבע', animals:'בעלי חיים', movement:'בתנועה', food:'במטבח', people:'אנשים',
  community:'בקהילה', school:'בכיתה', quantity:'מספרים וכמויות', time:'הזמן', shapes:'צורה וצבע',
  make:'יצירה ובנייה', conversation:'שיחה', feelings:'רגשות', science:'מדע וניסוי', stories:'סיפורים',
  daily:'היום שלי', everyday:'יום־יום', explore:'חקירה',
};
const unitLinks = {
  gram:'kilo', kilogram:'kilo', kilogramme:'kilo', kilometer:'kilo', kilometre:'kilo', kilo:'kilo',
  meter:'small', metre:'small', centimeter:'small', centimetre:'small', millimeter:'small', millimetre:'small',
  liter:'litre', litre:'litre', milliliter:'litre', millilitre:'litre', volume:'litre', capacity:'litre',
  measure:'tools', ruler:'tools', thermometer:'tools', length:'tools', mass:'tools', unit:'tools', density:'density',
};
function reviewLabel(record) {
  if (!record) return '';
  const until = record.due - Date.now();
  if (until <= 0) return 'הגיע הזמן לחזור למילה';
  if (until <= 3600000) return 'החזרה הקרובה בעוד ' + Math.ceil(until / 60000) + ' דקות';
  const days = Math.ceil(until / 86400000);
  return days === 1 ? 'החזרה הקרובה ביממה הבאה' : 'החזרה הבאה בעוד ' + days + ' ימים';
}
const speakButton = label => btn('sound', '♪ ' + label);
const stamp = run => run && [run.id, run.index, run.current.phase, run.current.hinted].join('/');

function stopLocation(stop) {
  const index = cityStops.indexOf(stop);
  const area = Math.floor(index / 4), district = districts[area];
  return {district, area, index, pin:district.pins[index % 4]};
}
function districtNavigation(state, area) {
  const first = Math.max(0,Math.min(area - 1,districts.length - 3));
  const signs = districts.slice(first, first + 3).map((place, offset) => {
    const i = first + offset;
    const stops = districtStops(i);
    const count = stops.filter(s => cityScore(state,s) === s.words.length).length;
    const number = 'אזור ' + (i + 1) + ' מתוך ' + districts.length;
    return '<button type="button" data-district="' + i + '" aria-pressed="' + (i === area) +
      '" aria-label="' + number + ' · ' + place.title + ' · הושלמו ' + count + ' מתוך ' + stops.length + ' תחנות">' +
      '<small>' + number + '</small><strong>' + place.title + '</strong>' +
      '<span aria-hidden="true">' + stops.map(s => '<i style="--written:' + cityScore(state,s) / s.words.length * 100 + '%"></i>').join('') + '</span></button>';
  }).join('');
  const arrow = step => {
    const target = districts[area + step];
    const label = step < 0 ? 'לאזור הקודם' : 'לאזור הבא';
    return '<button type="button" data-shift="' + step + '" aria-label="' + label + (target ? ' · ' + target.title : '') +
      '"' + (target ? '' : ' disabled') + '><svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  };
  return '<nav class="vw-districts" aria-label="מסלול הטיול">' + arrow(-1) + signs + arrow(1) + '</nav>';
}

function cityMap(state, stop) {
  const {district, index, area} = stopLocation(stop);
  const start = area * 4;
  const stops = districtStops(area);
  const count = cityScore(state,stop);
  const visited = state.run?.visit === stop.id;
  const saved = visited ? state.run : Object.values(state.parked).find(run => run.visit === stop.id);
  const marks = stops.map((place, i) => {
    const [x,y] = district.pins[i];
    const done = cityScore(state, place) === place.words.length;
    return '<button type="button" data-stop="' + place.id + '" aria-pressed="' + (stop === place) +
      '" style="left:' + x + '%;top:' + y + '%"><b>' + (start+i+1) + '</b><span>' + place.title +
      (done ? '<i aria-label="הושלם">✓</i>' : '') + '</span></button>';
  }).join('');
  const [[x1,y1],[x2,y2],[x3,y3],[x4,y4]] = district.pins;
  const route = `M ${x1} ${y1} Q 62 45 ${x2} ${y2} C 51 24 52 62 ${x3} ${y3} Q 35 46 ${x4} ${y4}`;
  const pinPath = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="' + route + '"></path><path d="' + route + '"></path></svg>';
  const progress = saved ? 'צעד ' + (saved.index+1) + ' מתוך ' + saved.items.length :
    count ? 'כתבת בעצמך ' + count + ' מתוך 3 מילים' : 'נשמע, נבחר ונכתוב 3 מילים';
  const action = saved ? 'להמשיך בתחנה' : count === 3 ? 'לתרגל שוב' : 'לשחק בתחנה';
  return districtNavigation(state,area) +
    '<section class="vw-town"><div class="vw-window"><div class="vw-city-map" role="group" aria-label="תחנות לבחירה">' +
    '<img alt="" src="./assets/english-town/' + district.id + '.webp">' + pinPath + marks + '</div></div>' +
    '<div class="vw-stop" aria-live="polite"><div class="vw-stop-copy"><small>תחנה ' + (index + 1) +
    ' מתוך ' + cityStops.length + '</small><h2>' + stop.title + '</h2>' +
    '<p>' + stop.intro + '</p></div><div class="vw-launch"><small>' + progress + '</small>' +
    btn(visited ? 'resume' : 'travel', action, true) + '</div></div></section>';
}

function cityScene(stop) {
  const {district, pin} = stopLocation(stop);
  return '<div class="vw-city-scene" aria-hidden="true" style="background-image:url(./assets/english-town/' +
    district.id + '.webp);background-position:' + (pin[0]>50?100:0) + '% ' + (pin[1]>50?100:0) +
    '%"><img alt="" src="./assets/crew-pip.webp"></div>';
}

function visitCard(run, word, heard) {
  const current = run.current;
  const stop = cityStop(run.visit);
  const question = current.mode;
  const isListen = question === 'listen';
  const isRecall = question === 'type';
  const isGap = question === 'context';
  const revealed = current.phase === 'revealed';
  const feedback = current.phase === 'feedback';
  const index = run.index + 1;
  const header = stop.title + ' · ' + ({flash:'היכרות',listen:'הבנת הנשמע',context:'מילה במשפט',type:'כתיבה'})[question] +
    ' · ' + index + ' מתוך ' + run.items.length;
  const hear = '<button type="button" class="vw-hear" data-action="sentence">' +
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">' +
    '<path d="M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19"/></svg>' +
    (heard ? 'שוב באנגלית' : 'לשמוע את המשפט') + '</button>';
  const footer = actions => '<div class="vw-actions">' + actions + btn('pause','למפה') + '</div>';
  const body = html => [header, cityScene(stop) + '<section class="vw-city-card">' + html + '</section>'];
  const label = '<div class="vw-word">' + en(word.en) + '<strong>' + esc(word.he) + '</strong></div>';
  if (feedback) {
    const title = current.correct ? 'נכון!' : 'בואי נבדוק יחד';
    let note = esc(isGap ? word.exampleHe : word.dialogueHe);
    if (isRecall && !current.correct) {
      const want = spelling(word.en), typed = spelling(current.answer);
      const first = [...want].findIndex((letter,i) => letter !== typed[i]);
      note = first === -1 ? 'המילה מסתיימת אחרי ' + want.length + ' אותיות.' :
        'במקום ' + (first+1) + ' כותבים ' + en(want[first]) + '.';
    }
    return body('<h2>' + title + '</h2>' + label +
      '<p class="vw-line">' + en(isGap ? word.example : word.dialogue) + '</p><p>' + note + '</p>' +
      (isGap ? '<p class="vw-why">' + esc(word.clue) + '</p>' : '') +
      footer(btn('advance', index === run.items.length ? 'לתוצאות' : 'להמשיך', true) + (isGap ? speakButton('לשמוע מילה') : hear)));
  }
  if (question === 'flash') {
    const phrase = '<bdi dir="ltr" lang="en">' + esc(word.dialogue).replace(/[A-Za-z]+/g,
      token => token.toLowerCase() === word.en ? '<mark>' + token + '</mark>' : token) + '</bdi>';
    return body('<p class="vw-line">' + phrase + '</p>' +
      (revealed ? '<p>' + esc(word.dialogueHe) + '</p>' + label :
        '<p>מה אומר פיפ? הקשיבי ונסי לנחש מה פירוש המילה המסומנת.</p>') +
      '<div class="vw-actions">' + hear + speakButton('רק המילה') + '</div>' +
      footer(btn(revealed ? 'card-next' : 'flip', revealed ? 'המשך' : 'להפוך את הכרטיס', true)));
  }
  if (isRecall) {
    const letters = [...word.en];
    return body('<div class="vw-prompt"><small>כתבי באנגלית את המילה שלמדת</small><strong>' + esc(word.he) +
      '</strong><small>' + letters.length + ' אותיות' + (current.hinted ? ' · מתחילה ב־' + en(letters[0]) : '') + '</small></div>' +
      '<form data-submit="answer"><input data-field="answer" aria-label="המילה באנגלית" lang="en" dir="ltr" ' +
      'autocomplete="off" spellcheck="false" autocapitalize="none" maxlength="80" required value="' + esc(current.draft) + '">' +
      '<button type="submit" class="vw-primary">בדיקה</button></form>' +
      footer(current.hinted ? speakButton('לשמוע את המילה') : btn('hint','רמז')));
  }
  const instruction = isListen ? 'איזה משפט בעברית מתאר את מה ששמעת?' : 'מה חסר במשפט החדש?';
  const text = isListen ? hear + (current.hinted ? '<p class="vw-line">' + en(word.dialogue) + '</p>' : '') :
    '<div class="vw-prompt"><strong>' + en(contextSentence(word)) + '</strong>' +
    (current.hinted ? '<small data-context-gloss>' + esc(word.he) + '</small>' : '') + '</div>';
  const ready = !isListen || heard || current.hinted;
  const buttons = current.options.map((value,i) =>
    '<button data-answer="' + i + '">' + (isListen ? esc(value) : en(value)) + '</button>').join('');
  return body('<p>' + instruction + '</p>' + text +
    (ready ? '<div class="vw-choices">' + buttons + '</div>' : '') +
    footer(current.hinted ? '' : btn('hint', isListen ? 'לקרוא במקום לשמוע' : 'רמז בעברית')));
}
export function mountVocabulary(root, api, inventory) {
  const abort = new AbortController();
  const byId = new Map(inventory.map(w => [w.id, w]));
  const readChoices = vocabularyChoiceReader(inventory);
  const recordedSpellings = new Set(inventory.map(w => normalize(w.en)));
  const personalAudio = w => w && !recordedSpellings.has(normalize(w.en));
  function audioNote(w) {
    if (!w || (!w.id.startsWith('custom-') && state.run?.source !== 'list')) return '';
    if (!personalAudio(w)) return '<small>מילה מהרשימה שלך. אפשר לשמוע את ההגייה של פיפ.</small>';
    return '<small>מילה אישית · ההגייה באנגלית נוצרת כאן במכשיר. לחצי כדי לשמוע אותה.</small>';
  }
  let state = vocabularyState(api.load()), view = api.path?.[0] === 'resume' && state.run ? 'play' : 'home';
  let selectedStop = (api.path?.[0] === 'city' && cityStop(api.path[1])) || nextCityStop(state);
  let heardTurn = '';
  let listId = '', band = 0, topic = '', mode = 'mixed', choicePage = -1;
  let finishedSettings;
  let search = '', page = 0, word = null, origin = 'browse', addingTo = '', inputEn = '', editing = null;
  let bulkText = '', bulkPreview;
  let busy = false, disposed = false, notice = '', phaseBeforeForm = 'lists';
  const query = css => root.querySelector(css);
  const list = () => state.lists[listId];
  const runWord = () => state.run?.wordSnapshots.find(w => w.id === state.run.current.key);
  const followVoice = () => window.AstroVoice?.follow && !window.AstroVoice.muted && !document.hidden;
  let spokenCard = '';

  function showStop(next, focus, previous = selectedStop) {
    if (!next) return;
    const before = stopLocation(previous), after = stopLocation(next);
    selectedStop = next;
    if (view === 'home') render();
    else go('home');
    const target = query(focus) || query('[data-district][aria-pressed=true]');
    target?.focus({preventScroll:true});
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const map = query('.vw-city-map');
    if (!map?.animate) return;
    if (before.area !== after.area) {
      // The outgoing layer is a single decorative image. Its buttons and
      // accessible names are gone before the next district can receive input.
      const backdrop = document.createElement('img');
      backdrop.alt = '';
      backdrop.className = 'vw-outgoing';
      backdrop.src = './assets/english-town/' + before.district.id + '.webp';
      map.before(backdrop);
      const sign = Math.sign(after.area - before.area);
      const pan = {duration:480,easing:'cubic-bezier(.2,.7,.2,1)'};
      const offset = pct => ({transform:'translateX(' + pct + '%)'});
      backdrop.animate([offset(0),offset(sign * 100)],pan).onfinish = () => backdrop.remove();
      map.animate([offset(-sign * 100),offset(0)],pan);
    }
    if (previous !== next) {
      query('[data-stop][aria-pressed=true] b')?.animate([
        {transform:'translateY(-5px) scale(.87)'}, {transform:'translateY(2px) scale(1.06)'}, {transform:'none'}
      ], {delay:before.area===after.area?0:275,duration:270});
    }
  }
  function changeDistrict(area, focus = '[data-district][aria-pressed=true]') {
    if (!districts[area] || area === stopLocation(selectedStop).area) return;
    showStop(nextCityStop(state,{area}),focus);
  }
  function followRoad() {
    const from = cityStop(state.last?.visit);
    showStop(nextCityStop(state,{after:from.id}),'[data-stop][aria-pressed=true]',from);
  }
  function readForCurrentView() {
    const fresh = vocabularyState(api.load());
    const id = view === 'play' && state.run?.id;
    // Each device may be playing a different saved round. Keep its open card
    // on screen when synchronization selects the other device's round.
    if (id && fresh.run?.id !== id && fresh.parked[id]) resumeParkedRound(fresh, id);
    return fresh;
  }
  const filterList = () => activeLists(state);
  const pageRows = () => {
    if (view === 'lists') return filterList();
    if (view === 'bulk-review') return [...bulkPreview.rows.filter(row => row.status === 'invalid'),
      ...bulkPreview.rows.filter(row => row.status !== 'invalid')];
    if (view === 'saved') return [state.run, ...Object.values(state.parked || {})].filter(Boolean);
    const entries = view === 'list' ? list()?.entries || [] : inventory;
    const needle = normalize(search);
    const pool = view === 'browse' ? entries.filter(w => (!band || Number(w.band) === band) && (!topic || topic === w.topic)) : entries;
    if (!needle) return pool;
    const exact = [], prefixes = [], others = [];
    for (const w of pool) {
      const en = normalize(w.en), he = normalize(w.he);
      if (en === needle || he === needle) exact.push(w);
      else if (en.startsWith(needle) || he.startsWith(needle)) prefixes.push(w);
      else if (en.includes(needle) || he.includes(needle)) others.push(w);
    }
    return [...exact, ...prefixes, ...others];
  };
  function go(next) {
    notice = '';
    view = next;
    choicePage = -1;
    render(true);
  }
  function rows() {
    const host = query('.vw-rows');
    if (!host) return;
    const data = pageRows();
    const pager = query('.vw-pager');
    pager.hidden = true;
    const capacity = () => Math.max(1, Math.floor((host.clientHeight + 4) / 44));
    pager.hidden = data.length <= capacity();
    const size = capacity();
    const pages = Math.max(1, Math.ceil(data.length / size));
    page = Math.min(Math.max(page, 0), pages - 1);
    host.innerHTML = data.slice(page * size, (page + 1) * size).map(row => view === 'lists'
      ? '<button class="vw-row" data-list="' + esc(row.id) + '"><strong>' + esc(row.name) + '</strong><small>' + row.entries.length + ' מילים</small></button>'
      : view === 'bulk-review' ? '<div class="vw-row vw-import-row" data-status="' + row.status +
        '"><small>שורה ' + row.line + '</small>' + (row.reason ? '<span>' + esc(row.reason) + '</span>' :
        en(row.en) + '<span>' + esc(row.he) + '</span>' + (row.status === 'duplicate' ? '<small>כפילות</small>' : '')) + '</div>'
      : view === 'saved' ? '<button class="vw-row" data-saved="' + esc(row.id) + '"><strong>' +
        esc(cityStop(row.visit)?.title || (row.source === 'core' ? 'מסע המילים' : state.lists[row.listId]?.name || 'הרשימה שלי')) + '</strong><span>' +
        esc(modes[row.mode]) + ' · ' + (row.index + 1) + ' / ' + row.items.length + '</span></button>'
      : '<button class="vw-row" data-word="' + esc(row.id) + '">' + en(row.en) + '<span>' + esc(row.he) + '</span></button>').join('') ||
      '<p>' + (view === 'lists' ? 'כאן יופיעו רשימות המילים שלך.' : view === 'list' ? 'הרשימה מחכה למילה הראשונה שלך.' : 'לא נמצאו מילים בחיפוש הזה.') + '</p>';
    pager.hidden = pages === 1;
    pager.querySelector('output').textContent = (page + 1) + ' / ' + pages;
    pager.firstElementChild.disabled = page === 0;
    pager.lastElementChild.disabled = page + 1 >= pages;
  }
  const pager = '<div class="vw-rows"></div><nav class="vw-pager" aria-label="עמודים">' +
    btn('prev','הקודם') + '<output></output>' + btn('next','הבא') + '</nav>';
  const bandSelect = () => '<label>מדרגה <select data-field="band">' + opt(0, 'כל המדרגות', band) +
    Array.from({length:10},(_,i)=>opt(i+1, bandName(i+1), band)).join('') + '</select></label>';
  function topicSelect() {
    const groups = new Set(inventory.filter(w => !band || w.band===band).map(w => w.topic));
    const available = Object.entries(topicNames).filter(([key]) => groups.has(key));
    if (!available.length) return '';
    return '<label>נושא <select data-field="topic">' + opt('','כל הנושאים',topic) +
      available.map(([key,label])=>opt(key,label,topic)).join('') + '</select></label>';
  }
  const listsSelect = (field, value) => '<select data-field="' + field + '" aria-label="בחירת רשימה">' +
    (field === 'source' ? opt('', 'מסע 5,000 המילים', value) : '') +
    filterList().map(item => opt(item.id, item.name, value)).join('') + '</select>';
  const input = (field, label, value, limit, english = false) => '<label>' + esc(label) + '<input data-field="' + field +
    '" maxlength="' + limit + '"' + (english ? ' lang="en" dir="ltr" autocapitalize="none" spellcheck="false"' : '') +
    ' autocomplete="off" value="' + esc(value) + '" required></label>';
  const form = (act, content, title) => '<form data-submit="' + act + '">' + content + '<button class="vw-primary" type="submit">' + esc(title) + '</button></form>';
  const footer = html => '<div class="vw-actions">' + html + '</div>';
  const searchBar = () => '<label class="vw-search">חיפוש מילה<input type="search" data-field="search" dir="auto" value="' + esc(search) + '" placeholder="באנגלית או בעברית"></label>';
  function screen() {
    const run = state.run;
    const w = runWord(), c = run?.current;
    if (view === 'home') {
      const due = Object.values(state.words).filter(record => record.due <= Date.now()).length;
      const hasParked = Object.keys(state.parked || {}).length > 0;
      const shelves = [
        ['setup', 'launch', 'בחירת תרגול', due ? 'לחזרה היום · ' + due + ' מילים' : 'בחרי נושא ודרך לשחק'],
        ['browse', 'book', 'מילון 5,000 המילים', 'חפשי מילה ושמעי אותה'],
        ['lists', 'save', 'הרשימות שלי', 'שחקי במילים מהכיתה'],
      ];
      if (run && run.visit !== selectedStop.id) shelves.unshift(['resume', 'orbit', 'המשך תרגול', cityStop(run.visit)?.title || modes[run.mode]]);
      if (hasParked) shelves.push(['saved', 'orbit', 'סיבובים שמורים', 'חזרי לסיבוב קודם']);
      const shelf = shelves.map(([action, symbol, title, description]) =>
        '<button type="button" data-action="' + action + '">' + icon(symbol) + '<span><strong>' +
        title + '</strong><small>' + description + '</small></span></button>').join('');
      return ['אטלס המילים של פיפ', '<div class="vw-atlas">' + cityMap(state,selectedStop) +
        '<nav class="vw-atlas-shelf" aria-label="דפי האטלס">' + shelf + '</nav></div>'];
    }
    if (view === 'saved') return ['הסיבובים השמורים', pager + footer(btn('home','חזרה לאטלס'))];
    if (view === 'setup') {
      const pool = wordPool(state, inventory, {listId,band,topic});
      const modeOptions = Object.entries(modes).filter(([id]) => id !== 'context' || pool.some(w => contextSentence(w))).map(([id,label])=>opt(id,label,mode)).join('');
      return ['בחירת תרגול', '<div class="vw-settings"><label>מאגר מילים ' + listsSelect('source', listId) + '</label>' +
        (!listId ? bandSelect() + topicSelect() : '') + '<label>סוג התרגול <select data-field="mode">' + modeOptions + '</select></label></div>' +
        (run ? '<p>הסיבוב הנוכחי יישמר ואפשר יהיה להמשיך אותו מהאטלס.</p>' : '') + footer(btn('begin','להתחיל סיבוב',true) + btn('home','חזרה לאטלס'))];
    }
    if (view === 'browse') return [addingTo ? 'בחירת מילה לרשימה' : 'מילון 5,000 המילים',
      '<div class="vw-filters">' + searchBar() + bandSelect() + topicSelect() + '</div>' + pager + footer(btn(addingTo?'list':'home',addingTo?'חזרה לרשימה':'חזרה לאטלס'))];
    if (view === 'lists') return ['הרשימות שלי', pager + footer(btn('new-list','יצירת רשימה',true) + btn('home','חזרה לאטלס'))];
    if (view === 'list') return [list()?.name || 'רשימה', pager + footer(
      (list()?.entries.length ? btn('study-list','תרגול הרשימה',true) : '') + btn('bulk','הדבקת כמה מילים') + btn('list-tools','כלים לרשימה') + btn('lists','לכל הרשימות'))];
    if (view === 'bulk') return ['הדבקת כמה מילים', '<p class="vw-import-help">כל מילה בשורה משלה. בין האנגלית לפירוש כותבים רווח, מקף ורווח. גם חץ או טאב מתאימים. למילה מהמילון מספיק השם באנגלית.</p>' +
      '<label class="vw-paste">מילים להוספה<textarea data-field="bulk" dir="auto" spellcheck="false" placeholder="hello&#10;moon fox - שועל ירח">' + esc(bulkText) + '</textarea></label>' +
      footer(btn('bulk-check','בדיקת המילים',true) + (list() && !list().deleted ? btn('list','חזרה לרשימה') : btn('lists','בחירת רשימה אחרת')))];
    if (view === 'bulk-review') return ['בדיקת המילים', '<p class="vw-import-counts">להוספה · ' + bulkPreview.added +
      '　כפילויות · ' + bulkPreview.duplicates + '　לתיקון · ' + bulkPreview.invalid + '</p>' + pager +
      footer((bulkPreview.added && !bulkPreview.invalid ? btn('bulk-save','הוספה לרשימה',true) : '') +
        btn('bulk-edit',bulkPreview.invalid ? 'תיקון השורות' : 'עריכת ההדבקה') + btn('list','חזרה לרשימה'))];
    if (view === 'list-tools') return [list()?.name || 'רשימה', footer(btn('pick-word','הוספה מהמילון',true) + btn('new-entry','הוספת מילה שלי') +
      btn('rename','שינוי שם הרשימה') + btn('confirm-delete','מחיקת הרשימה') + btn('list','חזרה לרשימה'))];
    if (view === 'name') return [editing ? 'שינוי שם הרשימה' : 'רשימה חדשה',
      form('name',input('name','שם הרשימה',editing ? list().name : '',60),'שמירה') + footer(btn('back-form','חזרה'))];
    if (view === 'confirm-delete') return ['למחוק את הרשימה ״' + list().name + '״?', '<p>היסטוריית התרגול של המילים תישמר.</p>' +
      footer(btn('list','להשאיר את הרשימה',true) + btn('delete','למחוק את הרשימה'))];
    if (view === 'entry-en') return ['מילה לרשימה',form('entry-en',input('en','המילה או הביטוי באנגלית',inputEn,80,true),'המשך לפירוש') + footer(btn('list','חזרה לרשימה'))];
    if (view === 'entry-he') return ['הפירוש של ' + inputEn,form('entry-he',input('he','פירוש בעברית',editing?.he || '',160),'שמירת המילה') + footer(btn('entry-en','חזרה למילה'))];
    if (view === 'word' && word) {
      const record = state.words[word.id];
      return ['כרטיס מילה', '<div class="vw-word">' + en(word.en) + '<strong>' + esc(word.he) + '</strong>' +
        (record ? '<small>מפגשים עם המילה · ' + record.seen + ' · ' + reviewLabel(record) + '</small>' : '') + '</div>' + footer(speakButton('לשמוע באנגלית') +
        (word.example ? btn('example','המילה במשפט') : '') +
        (Object.hasOwn(unitLinks, word.en) && byId.has(word.id) ? '<a class="vw-experiment" href="#class-measure/units/' + unitLinks[word.en] + '">' +
          icon('launch') + 'לניסוי ביחידות מידה</a>' : '') +
        (origin === 'list' ? btn('edit-entry','עריכת המילה') + btn('remove','הוצאה מהרשימה') :
          btn('choose-list', addingTo ? 'להוסיף לרשימה הזאת' : 'להוסיף לרשימה',true)) + btn('back-word','חזרה'))];
    }
    if (view === 'example' && word?.example) return ['המילה במשפט', '<div class="vw-word">' + en(word.example) +
      (word.exampleHe ? '<span>' + esc(word.exampleHe) + '</span>' : '') + '</div>' + footer(speakButton('לשמוע את המילה') + btn('word','חזרה למילה') + '<middot-invitation data-mid-slot="english" data-mid-context="explore" data-mid-return="#english-vocabulary"></middot-invitation>')];
    if (view === 'choose-list') return ['לאיזו רשימה להוסיף?', (filterList().length ?
      '<label>רשימה ' + listsSelect('destination', addingTo) + '</label>' + footer(btn('add-selected','הוספת המילה',true)) : '') +
      footer(btn('new-list','יצירת רשימה חדשה') + btn('word','חזרה למילה'))];
    if (view === 'results' && state.last) {
      const last = state.last;
      const place = cityStop(last.visit);
      if (place) {
        const count = cityScore(state,place);
        const skills = place.words.map(name => '<li>' + en(name) + '<span>' + esc(byId.get('word-'+name).he) + '</span>' +
          '<small>' + (state.words['word-' + name]?.cityProof ? '✓ כתבת בעצמך' : 'נתרגל שוב') + '</small></li>').join('');
        const next = nextCityStop(state,{after:place.id});
        const destination = stopLocation(next);
        const finished = next === place || cityScore(state,next) === next.words.length;
        const crossing = !finished && destination.area !== stopLocation(place).area;
        const onward = finished ? btn('setup','לתרגול במילון',true) :
          btn('next-stop',crossing ? 'למפה של אזור ' + (destination.area+1) : 'לתחנה ' + (destination.index+1),true);
        const retry = count && count < place.words.length ? 'לחיזוק המילים' : 'שוב בתחנה';
        return ['סוף הביקור ' + place.title, cityScene(place) + '<section class="vw-city-card"><h2>' +
          last.right + ' מתוך ' + last.tried + ' תשובות נכונות</h2><ul class="vw-written">' + skills +
          '</ul><small class="vw-star-note">כוכב לכל מילה חדשה שזיהית או כתבת בעצמך בפעם הראשונה.</small>' +
          footer(onward + btn('repeat',retry) + (crossing ? '' : btn('home','למפה'))) + '</section>'];
      }
      return ['הסיבוב הושלם', '<div class="vw-summary">' + (last.tried ? '<strong>' + last.right + ' מתוך ' + last.tried + ' תשובות נכונות</strong><p>' +
        last.independent + ' פתרונות עצמאיים</p>' : '') + (last.cards ? '<p>כרטיסיות שפגשת · ' + last.cards + '</p>' : '') +
        '</div>' + footer(btn('repeat','להמשיך באותו תרגול',true) + btn('setup','לבחור תרגול אחר') + btn('home','לאטלס המילים') + '<middot-invitation data-mid-slot="english" data-mid-context="after-round" data-mid-return="#english-vocabulary"></middot-invitation>')];
    }
    if (view === 'compare' && w && c?.phase === 'feedback') {
      let detail;
      if (c.mode === 'type') {
        const want=spelling(w.en), typed=spelling(c.answer);
        let i=0;
        while (i < want.length && i < typed.length && want[i] === typed[i]) i++;
        detail=i === want.length ? '<p>המילה מסתיימת אחרי ' + want.length + ' אותיות.</p>' :
          '<p>במקום ' + (i+1) + ' במילה כותבים ' + en(want[i]) + '.</p>';
      } else {
        const side = ['word','context'].includes(c.mode) ? 'en' : 'he';
        const selected=c.options[c.answer];
        const other=[...run.wordSnapshots, ...inventory].find(x => x.id !== w.id && x[side] === selected);
        detail=other ? '<p>הבחירה שלך מתאימה למילה ' + en(other.en) + ' שפירושה ״' + esc(other.he) + '״.</p>' : '';
      }
      return ['בדיקה חוזרת', '<div class="vw-word">' + en(w.en) + '<strong>' + esc(w.he) + '</strong></div>' +
        detail + footer(speakButton('לשמוע את המילה') + btn('feedback','חזרה לכרטיס',true))];
    }
    if (view !== 'play' || !w) return ['אטלס המילים', footer(btn('home','לבית האטלס',true))];
    if (cityStop(run.visit)) return visitCard(run,w,heardTurn === stamp(run));
    const count = (run.index + 1) + ' מתוך ' + run.items.length;
    const title = modes[c.mode] + ' · ' + count;
    if (c.phase === 'feedback') {
      return [c.mode === 'flash' ? 'הכרטיס נשמר' : c.correct ? 'נכון!' : 'נפגוש את המילה שוב',
        '<div class="vw-word">' + en(w.en) + '<strong>' + esc(w.he) + '</strong>' +
        (w.example ? '<span>' + en(w.example) + '</span>' : '') + '</div>' + footer(btn('advance',run.index + 1 === run.items.length ? 'לתוצאות' : 'המשך במסע',true) +
        (c.correct === false ? btn('compare', c.mode === 'type' ? 'לבדוק את האיות' : 'להשוות בין המילים') : '') + speakButton('לשמוע את המילה') + btn('pause','עצירה'))];
    }
    if (c.mode === 'flash') return [title, '<div class="vw-word">' + en(w.en) + (c.phase === 'revealed' ?
      '<strong>' + esc(w.he) + '</strong>' + (w.example ? '<span>' + en(w.example) + '</span>' : '') : '<small>נסי להיזכר בפירוש</small>') +
      '</div>' + footer(btn(c.phase==='revealed'?'card-next':'flip',c.phase==='revealed'?'הכרטיס הבא':'להפוך את הכרטיס',true) + speakButton('לשמוע באנגלית') + btn('pause','עצירה'))];
    const prompt = c.mode === 'meaning' ? en(w.en) : c.mode === 'word' || c.mode === 'type' ? esc(w.he) :
      c.mode === 'context' ? en(contextSentence(w)) :
      c.hinted ? en(w.en) : speakButton('לשמוע את המילה');
    const audioHelp = c.mode === 'listen' ? audioNote(w) : '';
    const helper = c.mode === 'listen' ? 'איזו מילה שמעת? בחרי את הפירוש שלה.' : c.mode === 'meaning' ? 'מה פירוש המילה?' :
      c.mode === 'word' ? 'איזו מילה באנגלית מתאימה?' : c.mode === 'context' ? 'איזו מילה משלימה את המשפט?' : 'איך כותבים את המילה באנגלית?';
    const letters = [...w.en];
    const typeClue = c.mode === 'type' ? '<small>' + letters.filter(ch=>ch!==' ').length + ' אותיות</small>' : '';
    const hints = !c.hinted || c.mode === 'listen' ? '' : c.mode === 'context' ?
      '<small data-context-gloss>פירוש המילה החסרה · ' + esc(w.he) + '</small>' :
      '<small>תחילת המילה · ' + en(letters.slice(0,2).join('')) + '</small>';
    const option = (text,i) => '<button data-answer="' + i + '">' +
      (['word','context'].includes(c.mode) ? en(text) : esc(text)) + '</button>';
    const compact = c.options && (c.options.some(text => text.length > 54) || w.he.length > 90 ||
      (root.clientHeight < 270 && (c.options.some(text => text.length > 32) || (c.mode==='context' && w.example?.length > 80))));
    if (compact && choicePage >= 0) {
      const last=c.options.length-1, i=Math.min(choicePage,last);
      return ['אפשרות ' + (i+1) + ' מתוך ' + c.options.length,
        '<div class="vw-option">' + option(c.options[i],i) + '</div>' + footer(
        (i ? btn('choice-prev','האפשרות הקודמת') : '') + (i < last ? btn('choice-next','האפשרות הבאה') : '') + btn('read','חזרה לשאלה'))];
    }
    const choices = compact ? footer(btn('choose','לבחירת תשובה',true)) : c.mode === 'type' ? form('answer',input('answer','התשובה שלי',c.draft || '',80,true),'בדיקה') :
      '<div class="vw-choices">' + c.options.map(option).join('') + '</div>';
    return [title,'<div class="vw-prompt"><small>' + helper + '</small><strong>' + prompt + '</strong>' + typeClue + hints + audioHelp + '</div>' + choices +
      footer((!c.hinted && ['listen','word','type','context'].includes(c.mode) ? btn('hint',c.mode==='listen'?'להציג את המילה':c.mode==='context'?'רמז בעברית':'רמז') : '') +
      (c.mode==='meaning' ? speakButton('להאזנה') : '') + btn('pause','עצירה'))];
  }
  function render(focus = false) {
    if (disposed) return;
    const [title, body] = screen();
    const place = (view === 'play' && cityStop(state.run?.visit)) || (view === 'results' && cityStop(state.last?.visit));
    const written = view === 'home' ? cityStops.reduce((n,s) => n + cityScore(state,s), 0) : 0;
    const total = cityStops.reduce((n,s) => n + s.words.length, 0);
    root.innerHTML = '<section class="vw-app" data-view="' + view + '"' + (place ? ' data-city="' + place.id + '"' : '') + ' data-mode="' +
      (view === 'play' ? esc(state.run?.current?.mode) : '') + '"><header><h1 tabindex="-1">' + esc(title) + '</h1>' +
      (written ? '<small class="vw-written-count">כתבת בעצמך · ' + written + ' מתוך ' + total + '</small>' : '') +
      (view === 'play' && state.run ? '<progress aria-label="התקדמות בסיבוב" max="' + state.run.items.length +
        '" value="' + (state.run.index + Number(state.run.current.phase === 'feedback')) + '"></progress>' : '') + '</header><div class="vw-body">' + body + '</div><div class="vw-notice" role="status">' + esc(notice) + '</div></section>';
    rows();
    if (view==='results' && state.last) {
      const postcard=api.postcardForResult?.(state.last.id);
      if (postcard) query('.vw-actions')?.append(postcard);
    }
    if (focus) query('h1')?.focus({preventScroll:true});
    narrate(place);
  }
  function narrate(place) {
    const c = state.run?.current, w = runWord();
    const play = view === 'play' && !!w;
    const model = play && place && c.phase === 'prompt' && (c.mode === 'listen' || c.mode === 'flash');
    const welcome = !spokenCard && api.path?.[0] !== 'city' && !state.run && !state.last;
    const cue = view === 'home' ? welcome ? 'city' : 'station-' + selectedStop.id :
      view === 'results' && state.last?.visit ? 'finish' :
      place && c.phase === 'prompt' && c.mode === 'listen' ? 'hear' :
      place && c.phase === 'feedback' && c.mode === 'context' ? 'revisit' :
      place && c.phase === 'prompt' && c.mode === 'flash' ? 'model' :
      place && c.phase === 'prompt' && c.mode === 'context' ? 'gap' :
      play ? c.phase === 'feedback' ? (c.correct ? 'correct' : 'again') :
      c.phase === 'revealed' ? 'revealed' : c.mode === 'listen' && personalAudio(w) ? 'personal' : c.mode :
      ({compare:'again', setup:'setup', browse:'browse', bulk:'lists', 'bulk-review':'lists', lists:'lists', list:'lists', 'list-tools':'lists', name:'lists',
        'confirm-delete':'lists', 'entry-en':'lists', 'entry-he':'lists', 'choose-list':'lists', saved:'saved', results:'results'})[view];
    // A resized viewport, explicit replay or hint is still the same turn.
    // Only published choice labels are read, never DOM text or a child's input.
    const key = play ? [state.run.id,state.run.index,c.phase].join('/') :
      view === 'home' ? 'map-' + selectedStop.id : view;
    if (spokenCard === key) return;
    spokenCard = key;
    const name = cue === 'context' ? 'context-clue' : cue || 'browse';
    const guideId = 'vocabulary-pip-' + name;
    const recordingId = model ? 'city-pip-' + w.en : guideId;
    const text = model ? w.dialogue : vocabularyRecordings[guideId]?.text;
    // Only a public dictionary entry may start automatically, and only when
    // its pronunciation is the exercise or the word is already visible.
    const hearWord = play && state.run.source === 'core' &&
      ((!place && c.phase === 'prompt' && ['listen','flash'].includes(c.mode)) ||
      (place && c.phase === 'revealed'));
    const entry = hearWord ? byId.get(w.id) : view === 'word' && origin === 'browse' ? byId.get(word?.id) : null;
    const spokenAfter = play ? readChoices(state.run) : undefined;
    api.setNarration?.({id:'vocabulary-' + key, speaker:'pip', guideId, recordingId, text, spokenAfter, auto:!entry});
    if (entry && followVoice()) api.playEnglish?.(entry.en, play ? readChoices(state.run, true) : undefined);
  }
  function message(text) {
    notice = text;
    const el = query('.vw-notice');
    if (el) el.textContent = text;
  }
  async function mutate(operation, checkpoint = false) {
    if (busy || disposed) return;
    const expected = stamp(state.run);
    busy = true;
    try {
      const apply = () => {
        if (disposed) return;
        state = readForCurrentView();
        if (checkpoint && stamp(state.run) !== expected) {
          notice = 'המסע עודכן. המשכנו מהכרטיס השמור.';
          view = state.run ? 'play' : state.last ? 'results' : 'home';
        } else {
          notice = '';
          operation();
          api.save(state);
        }
        render(true);
      };
      if (navigator.locks?.request) await navigator.locks.request('astromatika-vocabulary-save', apply);
      else apply();
    } finally { busy = false; }
  }
  function start(selectedMode, place, review = false) {
    mutate(() => {
      const cfg = place ? {mode:'mixed', visit:prepareVisit(place, inventory, review ? state : null)} :
        {mode:selectedMode, band:listId ? 0 : band, topic:listId ? '' : topic, listId};
      const matches = run => run && (place ? run.visit === place.id :
        !run.visit && run.mode === cfg.mode && run.band === cfg.band && run.listId === cfg.listId && (run.topic || '') === cfg.topic);
      if (!matches(state.run)) {
        const parked = Object.values(state.parked || {}).find(matches);
        if (parked) resumeParkedRound(state, parked.id);
        else if (wordPool(state, inventory, cfg).some(w => selectedMode !== 'context' || contextSentence(w))) parkRound(state);
        else {notice='כדי להתחיל צריך להוסיף לרשימה מילה שמתאימה לתרגול.';return;}
      }
      if (!beginRound(state, inventory, cfg)) {
        notice = 'כדי להתחיל, צריך להוסיף לרשימה לפחות מילה אחת שמתאימה לתרגול.';
        return;
      }
      view = 'play';
    });
  }
  function advanceCard(flash = false) {
    choicePage = -1;
    mutate(() => {
      const run = state.run;
      if (flash && !answerTurn(state, null)) return;
      advanceRound(state, inventory);
      if (state.last?.id === run.id) {
        finishedSettings = {id:run.id, listId:run.listId, band:run.band, topic:run.topic, mode:run.mode};
        view = 'results';
      }
    }, true);
  }
  function putWord(destination) {
    const target = state.lists[destination];
    if (!target || target.deleted || !word) return;
    const added = addEntry(target, word.en, word.he, inventory);
    listId = target.id; search = ''; page = 0; addingTo = ''; view = 'list';
    notice = added ? 'המילה נוספה לרשימה.' : 'המילה כבר ברשימה.';
  }
  async function sound() {
    const w = ['play','compare'].includes(view) ? runWord() : word;
    if (!w) return;
    const screen = view, target = w.id;
    const stillHere = () => !disposed && view === screen && (['play','compare'].includes(view) ? runWord() : word)?.id === target;
    try {
      const play = api.playEnglish || window.AstroVoice?.playEnglish;
      const spokenAfter = view === 'play' && state.run.current.mode === 'listen' ? readChoices(state.run, true) : undefined;
      const played = play && await play(w.en, spokenAfter);
      if (played === false && stillHere()) message(view === 'play' && state.run.current.mode === 'listen' ?
        'השמע אינו זמין כרגע. אפשר לנסות שוב או לבחור ״להציג את המילה״.' : 'השמע אינו זמין כרגע. אפשר לנסות שוב.');
    } catch {if (stillHere()) message('ההשמעה לא הצליחה. אפשר לנסות שוב.');}
  }
  root.addEventListener('input', e => {
    if (e.target.dataset.field === 'bulk') bulkText=e.target.value;
    if (e.target.dataset.field === 'answer' && view === 'play' && !busy && !disposed) {
      const latest = readForCurrentView();
      if (latest.run && stamp(latest.run) === stamp(state.run)) {
        latest.run.current.draft = e.target.value;
        latest.run.updated = Date.now();
        state = latest;
        api.save(state);
      }
    }
    if (e.target.dataset.field === 'search') {search = e.target.value; page = 0; rows();}
  }, {signal:abort.signal});
  root.addEventListener('change', e => {
    const key = e.target.dataset.field;
    if (key === 'source') { listId=e.target.value; mode='mixed'; render(); }
    if (key === 'band') { band=Number(e.target.value); topic='';page=0; mode='mixed';render(); }
    if (key === 'topic') { topic=e.target.value;page=0;mode='mixed';if(view==='browse') rows();else render(); }
    if (key === 'mode') mode=e.target.value;
  }, {signal:abort.signal});
  root.addEventListener('submit', e => {
    const act=e.target.dataset.submit;
    if (!act) return;
    e.preventDefault();
    const value=e.target.querySelector('input').value.trim();
    if (!value) return;
    if (act==='answer') {
      const w = runWord();
      if (w && spelling(value) !== spelling(w.en) &&
          [...state.run.wordSnapshots, ...inventory].some(other => spelling(other.en) === spelling(value) && normalize(other.he) === normalize(w.he))) {
        message('גם המילה הזאת מתאימה! נסי להיזכר במילה נוספת, או פתחי רמז.'); return;
      }
      mutate(()=>answerTurn(state,value),true);return;
    }
    if (act==='name') {
      mutate(()=>{
        let target;
        if (editing) {target=list(); if (!target || target.deleted) {view='lists';return;}
          target.name=value;target.updated=Date.now();}
        else target=newList(state,value);
        editing=null;
        if (!target) return;
        if (phaseBeforeForm==='choose-list' && word) {putWord(target.id);return;}
        listId=target.id; page=0; view='list';
      });
    }
    if (act==='entry-en') {inputEn=value;go('entry-he');}
    if (act==='entry-he') {
      mutate(()=>{
        const target=list();
        if (!target || target.deleted) {view='lists';return;}
        if (editing && normalize(inputEn)===normalize(editing.en) && normalize(value)===normalize(editing.he)) {
          view='list';editing=null;return;
        }
        const added = addEntry(target,inputEn,value,inventory);
        if (!added) {notice='המילה והפירוש כבר קיימים ברשימה.';return;}
        if (editing) removeEntry(target,editing.id);
        editing=null;view='list';page=0;notice='המילה נשמרה.';
      });
    }
  }, {signal:abort.signal});
  root.addEventListener('keydown', e => {
    if (view !== 'home' || !e.target.closest('.vw-districts') || e.altKey || e.metaKey || e.ctrlKey) return;
    const shift = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    if (!shift) return;
    e.preventDefault();
    changeDistrict(stopLocation(selectedStop).area + shift);
  }, {signal:abort.signal});
  let gesture;
  root.addEventListener('pointerdown', e => {
    gesture = e.isPrimary && e.pointerType !== 'mouse' && e.target.closest('.vw-window') ?
      {x:e.clientX, y:e.clientY, id:e.pointerId} : null;
  }, {signal:abort.signal});
  root.addEventListener('pointerup', e => {
    const origin = gesture;
    gesture = null;
    if (e.pointerId !== origin?.id || view !== 'home') return;
    const dx = e.clientX - origin.x;
    if (Math.abs(dx) > Math.max(48,Math.abs(e.clientY-origin.y)*2)) {
      changeDistrict(stopLocation(selectedStop).area + Math.sign(dx));
    }
  }, {signal:abort.signal});
  root.addEventListener('click', e=>{
    const b=e.target.closest('button');
    if (!b || !root.contains(b) || b.disabled) return;
    if (b.dataset.stop) return showStop(cityStop(b.dataset.stop),'[data-stop][aria-pressed=true]');
    if (b.dataset.district) return changeDistrict(Number(b.dataset.district));
    if (b.dataset.shift) return changeDistrict(stopLocation(selectedStop).area + Number(b.dataset.shift),
      '[data-shift="' + b.dataset.shift + '"]:enabled');
    if (b.dataset.saved) {
      const id = b.dataset.saved;
      mutate(()=>{if (state.run?.id !== id) resumeParkedRound(state,id);if (state.run?.id===id) view='play';});return;
    }
    if (b.dataset.list) {listId=b.dataset.list;page=0;search='';addingTo='';go('list');return;}
    if (b.dataset.word) {
      origin=view;
      word=byId.get(b.dataset.word) || list()?.entries.find(w=>w.id===b.dataset.word);
      if(word)go('word');return;
    }
    if (b.dataset.answer!==undefined) {mutate(()=>answerTurn(state,Number(b.dataset.answer)),true);return;}
    switch(b.dataset.action){
      case 'home':
        addingTo='';
        if (view === 'results' && cityStop(state.last?.visit)) followRoad();
        else go('home');
        break;
      case 'travel': start('mixed',selectedStop);break;
      case 'next-stop': {
        const next=nextCityStop(state,{after:state.last.visit});
        if (stopLocation(next).area !== stopLocation(cityStop(state.last.visit)).area) followRoad();
        else { selectedStop=next; start('mixed',next); }
        break;
      }
      case 'setup': case 'study-list':
        if(b.dataset.action==='setup')listId='';
        mode='mixed';go('setup');break;
      case 'begin': start(query('[data-field=mode]').value);break;
      case 'repeat': {
        if (state.last.visit) {selectedStop=cityStop(state.last.visit);start('mixed',selectedStop,true);break;}
        const cfg = finishedSettings?.id === state.last?.id ? finishedSettings : state.last;
        listId = cfg.listId || ''; band = cfg.band || 0; topic = cfg.topic || ''; mode = cfg.mode;
        if (wordPool(state, inventory, {listId, band, topic}).some(w => mode !== 'context' || contextSentence(w))) start(mode);
        else {
          listId = ''; band = 0; topic = ''; mode = 'mixed'; go('setup');
          message('המילים מהסיבוב הזה כבר לא זמינות. בחרי מילים לסיבוב הבא.');
        }
        break;
      }
      case 'saved': page=0;go('saved');break;
      case 'example': go('example');break;
      case 'resume': go('play');break;
      case 'pause': selectedStop=cityStop(state.run?.visit) || selectedStop;go('home');break;
      case 'compare': go('compare');break;
      case 'feedback': go('play');break;
      case 'choose': choicePage=0;render(true);break;
      case 'choice-prev': choicePage--;render(true);break;
      case 'choice-next': choicePage++;render(true);break;
      case 'read': choicePage=-1;render(true);break;
      case 'hint': mutate(()=>{state.run.current.hinted=true;state.run.updated=Date.now();},true);break;
      case 'flip': mutate(()=>{state.run.current.phase='revealed';state.run.updated=Date.now();},true);break;
      case 'card-next': advanceCard(true);break;
      case 'advance': advanceCard();break;
      case 'sound': sound();break;
      case 'sentence': {
        const w = runWord();
        if (!w?.dialogue) break;
        const voice = window.AstroVoice;
        if (voice?.muted) {message('השמע מושתק. אפשר להפעיל קול בראש המסך או לקרוא את המשפט.');break;}
        heardTurn = stamp(state.run);
        render();
        query('[data-action=sentence]')?.focus({preventScroll:true});
        const id = 'city-pip-' + w.en;
        const spokenAfter = readChoices(state.run);
        if (window.AstroVoiceLines?.[id]?.src) voice.play(false,{id,speaker:'pip',text:w.dialogue,spokenAfter});
        else api.playEnglish?.(w.dialogue, spokenAfter);
        break;
      }
      case 'lists': page=0;search='';addingTo='';go('lists');break;
      case 'list': page=0;search='';addingTo='';go('list');break;
      case 'bulk': case 'bulk-edit': go('bulk');break;
      case 'bulk-check':
        if (!list() || list().deleted) {message('הרשימה נמחקה. ההדבקה תישמר כאן גם אם תבחרו רשימה אחרת.');break;}
        if (!bulkText.trim()) {message('הדביקו לפחות מילה אחת כדי לבדוק את הרשימה.');break;}
        bulkPreview=parseVocabularyPaste(bulkText,list(),inventory);
        page=0;go('bulk-review');break;
      case 'bulk-save':
        mutate(()=>{
          const target=list();
          if (!target || target.deleted) {
            view='bulk';notice='הרשימה נמחקה. הטקסט שהודבק עדיין כאן ואפשר להעתיק אותו לרשימה אחרת.';return;
          }
          const result=importVocabularyPaste(bulkText,target,inventory);
          if (result.invalid) {bulkPreview=result;page=0;view='bulk-review';return;}
          bulkText='';bulkPreview=null;page=0;view='list';
          notice='מילים שנוספו · ' + result.added + '　כפילויות שדולגו · ' + result.duplicates;
        });break;
      case 'list-tools': go('list-tools');break;
      case 'browse': case 'pick-word':
        addingTo=b.dataset.action==='pick-word'?listId:'';band=0;topic='';search='';page=0;go('browse');break;
      case 'prev': page--;rows();break;
      case 'next': page++;rows();break;
      case 'new-list': case 'rename':
        phaseBeforeForm=view;editing=b.dataset.action==='rename'?list():null;go('name');break;
      case 'back-form': go(phaseBeforeForm);break;
      case 'new-entry': editing=null;inputEn='';go('entry-en');break;
      case 'entry-en': go('entry-en');break;
      case 'edit-entry': editing=word;inputEn=word.en;go('entry-en');break;
      case 'word': go('word');break;
      case 'remove':
        mutate(()=>{const target=list();if(!target || target.deleted){view='lists';return;}
          removeEntry(target,word.id);view='list';});
        break;
      case 'choose-list': if(addingTo)mutate(()=>putWord(addingTo));else go('choose-list');break;
      case 'add-selected': {const to=query('[data-field=destination]').value;mutate(()=>putWord(to));break;}
      case 'back-word': go(origin);break;
      case 'confirm-delete': go('confirm-delete');break;
      case 'delete':
        mutate(()=>{const target=list();if(target) {target.deleted=true;target.updated=Date.now();}
          page=0;listId='';addingTo='';view='lists';});
        break;
    }
  }, {signal:abort.signal});
  // Playing Pip's sentence from the header or in follow mode opens the same
  // choices as the card speaker, without interrupting audio or scoring a hint.
  window.addEventListener('academy-voice-change', () => {
    if (view !== 'play' || !state.run?.visit || state.run.current.mode !== 'listen' ||
        state.run.current.phase !== 'prompt' || state.run.current.hinted ||
        heardTurn === stamp(state.run) || !window.AstroVoice?.active ||
        document.documentElement.dataset.voiceSpeaker !== 'pip' || document.querySelector('dialog[open]')) return;
    heardTurn = stamp(state.run);
    render();
  }, {signal:abort.signal});
  let layoutWidth=root.clientWidth, layoutHeight=root.clientHeight;
  const observer = new ResizeObserver(() => {
    const changed = layoutWidth !== root.clientWidth || layoutHeight !== root.clientHeight;
    layoutWidth = root.clientWidth; layoutHeight = root.clientHeight;
    if (changed && view === 'play' && state.run?.current?.options) render();
    else rows();
  });
  observer.observe(root);
  render();
  const dispose = () => { disposed = true; observer.disconnect(); abort.abort(); };
  dispose.refreshProgress = () => {
    const previous = state;
    state = readForCurrentView();
    // Same-profile synchronization can arrive between the two personal-card fields.
    // Keep the actual input element, selection and IME composition until submission.
    if (['name', 'entry-en', 'entry-he', 'bulk'].includes(view)) return;
    if (view === 'bulk-review') {
      if (!list() || list().deleted) {
        view='bulk';notice='הרשימה נמחקה. אפשר לבחור רשימה אחרת להדבקה.';
      } else bulkPreview=parseVocabularyPaste(bulkText,list(),inventory);
      render();return;
    }
    if (view === 'browse') { rows(); return; }
    if (view === 'play') {
      if (state.last?.id === previous.run?.id && state.run?.id !== previous.run?.id) view = 'results';
      else if (!state.run) view = 'home';
      else if (stamp(state.run) === stamp(previous.run)) {
        const before = { ...previous.run.current, draft: undefined };
        const after = { ...state.run.current, draft: undefined };
        if (JSON.stringify(before) === JSON.stringify(after)) {
          const field = query('[data-field="answer"]');
          if (field && field !== document.activeElement) field.value = state.run.current.draft || '';
          return;
        }
      }
      choicePage = -1;
    } else if (['list', 'list-tools', 'confirm-delete'].includes(view) && (!list() || list().deleted)) {
      view = 'lists';
    } else if ((view === 'word' || view === 'example') && origin === 'list') {
      const entry = !list()?.deleted && list()?.entries.find(item => item.id === word.id);
      if (entry) word = byId.get(entry.id) || entry;
      else view = list() && !list().deleted ? 'list' : 'lists';
    }
    render();
  };
  return dispose;
}
