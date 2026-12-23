import { icon } from './icons.js';
import { recoverModule } from './module-recovery.js';
import { vocabularyRecordings } from './vocabulary-narration.js';
import { cityStops, cityStop, cityScore, districts, nextCityStop } from './vocabulary-map.js';
import {
  actions, atlasShelf, btn, cityMap, count, en, esc, frame, hear, pair, playCard, roundResults, stopLocation, visitResults,
} from './vocabulary-cards.js';
import {
  activeLists, addEntry, advanceRound, answerTurn, beginRound, contextSentence, modes, newList, normalize,
  importVocabularyPaste, parseVocabularyPaste, parkRound, removeEntry, resumeParkedRound, spelling, vocabularyState, wordPool,
} from './vocabulary-engine.js';

if (globalThis.CSS?.supports('container-type', 'size') === false)
  import('./dialogue-older.js').then(({measured}) => measured('vocabulary.css')).catch(() => {});

const opt = (value, label, current) => '<option value="' + esc(value) + '"' +
  (String(value) === String(current) ? ' selected' : '') + '>' + esc(label) + '</option>';
// An option takes no markup, so the range carries its own direction marks.
const bandName = n => 'מילים \u2066' + ((n - 1) * 500 + 1) + '–' + (n * 500) + '\u2069';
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
const modeGuide = {
  mixed:'קודם תכירי כל מילה בכרטיסייה, ואז תפגשי אותה שוב בבחירה, בהאזנה, במשפט או בכתיבה.',
  flash:'תראי מילה באנגלית, תנסי להיזכר בפירוש ותהפכי את הכרטיס כדי לבדוק.',
  meaning:'תקראי מילה באנגלית ותבחרי מה הפירוש שלה.',
  word:'תקראי פירוש בעברית ותבחרי את המילה באנגלית.',
  listen:'תשמעי מילה באנגלית ותבחרי מה הפירוש שלה.',
  type:'תקראי פירוש בעברית ותכתבי את המילה באנגלית.',
  context:'תקראי משפט באנגלית ותבחרי איזו מילה חסרה בו.',
};
export function reviewLabel(record, now = Date.now()) {
  if (!record) return '';
  const until = record.due - now;
  if (until <= 0) return 'הגיע הזמן לחזור למילה';
  if (until <= 3600000) return 'החזרה הקרובה בעוד ' + count(Math.ceil(until / 60000), 'דקה', 'דקות');
  const days = Math.ceil(until / 86400000);
  return days === 1 ? 'החזרה הקרובה ביממה הבאה' : 'החזרה הבאה בעוד ' + (days === 2 ? 'יומיים' : days + ' ימים');
}
const stamp = run => run && [run.id, run.index, run.current.phase, run.current.hinted].join('/');
// These need the published words. Everything else already works on the first map.
const needWords = new Set(['travel','next-stop','setup','study-list','begin','repeat','browse','pick-word','bulk-check','bulk-save',
  'advance','card-next','answer','entry-he','add-selected','choose-list','name']);

// The words arrive on their own (see vocabulary-library.js). Tests may pass the
// finished library instead of a function that downloads it.
export function mountVocabulary(root, api, source) {
  const abort = new AbortController();
  let library = typeof source === 'function' ? null : source;
  let inventory = [], byId = new Map(), readChoices = () => undefined, recordedSpellings, waiting, failed = false;
  const personalAudio = w => w && !!recordedSpellings && !recordedSpellings.has(normalize(w.en));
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
  let busy = false, disposed = false, notice = '', offer = '', phaseBeforeForm = 'lists';
  const query = css => root.querySelector(css);
  const list = () => state.lists[listId];
  const runWord = () => state.run?.wordSnapshots.find(w => w.id === state.run.current.key);
  const followVoice = () => window.AstroVoice?.follow && !window.AstroVoice.muted && !document.hidden;
  const muted = () => !!window.AstroVoice?.muted;
  let spokenCard = '';

  function useLibrary(loaded) {
    library = loaded;
    inventory = library.vocabulary;
    byId = new Map(inventory.map(w => [w.id, w]));
    readChoices = library.vocabularyChoiceReader(inventory);
    recordedSpellings = new Set(inventory.map(w => normalize(w.en)));
  }
  function downloadWords() {
    failed = false;
    source().then(loaded => {
      if (disposed) return;
      useLibrary(loaded);
      const next = waiting;
      stopWaiting();
      if (next) return next();
      // An open card can now say what each of its answers means.
      if (view !== 'play' || query('input')) return narrate();
      refresh();
    }, async error => {
      if (disposed || await recoverModule() || disposed) return;
      failed = true;
      console.error('The word library did not load', error);
      if (waiting) lostWords();
    });
  }
  function stopWaiting() {
    if (!waiting) return;
    waiting = null;
    root.removeAttribute('aria-busy');
    message('');
  }
  function lostWords() {
    stopWaiting();
    message('המילון לא נטען. בדקי את החיבור ונסי שוב.', '<button type="button" data-retry>לטעון שוב</button>');
  }
  // A tap that came before the words is kept, and happens as soon as they are here.
  // Her next tap replaces it.
  function withWords(action) {
    if (library) return action();
    waiting = action;
    root.setAttribute('aria-busy', 'true');
    message('פיפ מביא את המילון…');
    if (failed) downloadWords();
  }
  // The dictionary entry behind an option, preferring the same level of words.
  function lookup(side, value, target) {
    const same = inventory.filter(w => w.id !== target.id && w[side] === value);
    const found = same.find(w => w.band === target.band) || same[0];
    if (found || side === 'he') return found;
    const he = library?.meaningOf(value);
    return he && {en:value, he};
  }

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
    notice = offer = '';
    view = next;
    choicePage = -1;
    render(true);
  }
  // The box a list was last counted for. It can settle a frame after the room around it.
  let listed, counted;
  const box = el => el && el.clientWidth + 'x' + el.clientHeight;
  function rows() {
    const host = query('.vw-rows');
    if (!host) return;
    if (listed !== host) {
      if (listed) observer.unobserve(listed);
      observer.observe(listed = host);
    }
    const data = pageRows();
    const pager = query('.vw-pager');
    pager.hidden = true;
    // The grid decides how many columns and rows this window has room for.
    const capacity = () => {
      const style = getComputedStyle(host), tall = parseFloat(style.getPropertyValue('--row')) || 44;
      const columns = Math.max(1, style.gridTemplateColumns.split(' ').length);
      return columns * Math.max(1, Math.floor((host.clientHeight + 6) / (tall + 6)));
    };
    pager.hidden = data.length <= capacity();
    const size = capacity();
    const pages = Math.max(1, Math.ceil(data.length / size));
    page = Math.min(Math.max(page, 0), pages - 1);
    host.innerHTML = data.slice(page * size, (page + 1) * size).map(row => view === 'lists'
      ? '<button type="button" class="vw-row" data-list="' + esc(row.id) + '"><strong>' + esc(row.name) + '</strong><small>' + count(row.entries.length, 'מילה אחת', 'מילים') + '</small></button>'
      : view === 'bulk-review' ? '<div class="vw-row vw-import-row" data-status="' + row.status +
        '"><small>שורה ' + row.line + '</small>' + (row.reason ? '<span>' + esc(row.reason) + '</span>' :
        en(row.en) + '<span>' + esc(row.he) + '</span>' + (row.status === 'duplicate' ? '<small>כפילות</small>' : '')) + '</div>'
      : view === 'saved' ? '<button type="button" class="vw-row" data-saved="' + esc(row.id) + '"><strong>' +
        esc(cityStop(row.visit)?.title || (row.source === 'core' ? 'מסע המילים' : state.lists[row.listId]?.name || 'הרשימה שלי')) + '</strong><span>' +
        esc(modes[row.mode]) + ' · ' + (row.index + 1) + ' מתוך ' + row.items.length + '</span></button>'
      : '<button type="button" class="vw-row" data-word="' + esc(row.id) + '">' + en(row.en) + '<span>' + esc(row.he) + '</span></button>').join('') ||
      '<p>' + (view === 'lists' ? 'כאן יופיעו רשימות המילים שלך.' : view === 'list' ? 'הרשימה מחכה למילה הראשונה שלך.' : 'לא נמצאו מילים בחיפוש הזה.') + '</p>';
    pager.hidden = pages === 1;
    pager.querySelector('output').textContent = 'עמוד ' + (page + 1) + ' מתוך ' + pages;
    pager.firstElementChild.disabled = page === 0;
    pager.lastElementChild.disabled = page + 1 >= pages;
    counted = box(host);
  }
  const pager = '<div class="vw-rows"></div><nav class="vw-pager" aria-label="עמודים">' +
    btn('prev','הקודם') + '<output></output>' + btn('next','הבא') + '</nav>';
  const bandSelect = () => '<label><span>מדרגה</span><select data-field="band">' + opt(0, 'כל המדרגות', band) +
    Array.from({length:10},(_,i)=>opt(i+1, bandName(i+1), band)).join('') + '</select></label>';
  function topicSelect() {
    const groups = new Set(inventory.filter(w => !band || w.band===band).map(w => w.topic));
    const available = Object.entries(topicNames).filter(([key]) => groups.has(key));
    if (!available.length) return '';
    return '<label><span>נושא</span><select data-field="topic">' + opt('','כל הנושאים',topic) +
      available.map(([key,label])=>opt(key,label,topic)).join('') + '</select></label>';
  }
  const listsSelect = (field, value) => '<select data-field="' + field + '" aria-label="בחירת רשימה">' +
    (field === 'source' ? opt('', 'מסע 5,000 המילים', value) : '') +
    filterList().map(item => opt(item.id, item.name, value)).join('') + '</select>';
  const input = (field, label, value, limit, english = false) => '<label><span>' + esc(label) + '</span><input data-field="' + field +
    '" maxlength="' + limit + '"' + (english ? ' lang="en" dir="ltr" autocapitalize="none" spellcheck="false"' : '') +
    ' autocomplete="off" value="' + esc(value) + '" required></label>';
  const form = (act, content, title) => '<form data-submit="' + act + '">' + content + '<button class="vw-primary" type="submit">' + esc(title) + '</button></form>';
  const searchBar = () => '<label class="vw-search"><span>חיפוש מילה</span><input type="search" data-field="search" dir="auto" value="' + esc(search) + '" placeholder="באנגלית או בעברית"></label>';
  const wordOf = id => byId.get(id) || Object.values(state.lists).flatMap(item => item.entries || []).find(w => w.id === id);
  // A long card is first set tighter. If the window is still too small, it is
  // written again in two parts, with a button between them.
  let split = false;
  function tooLong() {
    const app = query('.vw-app'), card = query('.vw-card'), stage = query('.vw-stage');
    if (!stage) return false;
    const over = () => [card, stage].some(el => el.scrollHeight > el.clientHeight + 1);
    delete app.dataset.tight;
    if (over()) app.dataset.tight = '';
    return over();
  }
  function setupCard(run) {
    const pool = wordPool(state, inventory, {listId,band,topic});
    const eligible = mode === 'context' ? pool.filter(contextSentence) : pool;
    const due = eligible.filter(w => state.words[w.id]?.due <= Date.now()).length;
    const modeOptions = Object.entries(modes).filter(([id]) => id !== 'context' || pool.some(contextSentence)).map(([id,label])=>opt(id,label,mode)).join('');
    return ['בחירת תרגול', frame(null, '<p class="vw-ask">מה נתרגל עכשיו?</p><div class="vw-stage"><div class="vw-settings"><label><span>מאגר מילים</span>' + listsSelect('source', listId) + '</label>' +
      (!listId ? bandSelect() + topicSelect() : '') + '<label><span>סוג התרגול</span><select data-field="mode">' + modeOptions + '</select></label></div>' +
      '<div class="vw-plan"><strong>' + esc(modes[mode]) + ' · ' + count(Math.min(5, eligible.length), 'מילה אחת', 'מילים') + '</strong><p>' + modeGuide[mode] + '</p>' +
      (due ? '<small>' + count(due, 'מילה אחת מחכה לחזרה, ותופיע ראשונה.', 'מילים מחכות לחזרה, והן יופיעו ראשונות.') + '</small>' : '') +
      (run ? '<small>הסיבוב הפתוח יישמר, ואפשר יהיה להמשיך אותו מהמפה.</small>' : '') + '</div></div>' +
      actions(btn('begin','להתחיל סיבוב',true)))];
  }
  function wordCard() {
    const record = state.words[word.id];
    return ['כרטיס מילה', frame(null, '<div class="vw-stage"><div class="vw-bubble">' + pair(word) +
      (word.example ? '<button type="button" class="vw-example" data-action="example">' + en(word.example) + '<small>לתרגום המשפט</small></button>' : '') + '</div>' +
      (record ? '<small class="vw-again">' + count(record.seen, 'פגשת את המילה פעם אחת', 'פעמים פגשת את המילה') + ' · ' + reviewLabel(record) + '</small>' : '') + '</div>' +
      actions(addingTo ? btn('choose-list','להוסיף לרשימה הזאת',true) : '', hear('לשמוע באנגלית','sound',!addingTo),
        origin === 'list' ? btn('edit-entry','עריכת המילה') + btn('remove','הוצאה מהרשימה') : addingTo ? '' : btn('choose-list','להוסיף לרשימה'),
        Object.hasOwn(unitLinks, word.en) && byId.has(word.id) ? '<a class="vw-experiment" href="#class-measure/units/' + unitLinks[word.en] + '">' +
          icon('launch') + 'לניסוי ביחידות מידה</a>' : ''))];
  }
  function screen() {
    const run = state.run;
    const w = runWord(), c = run?.current;
    if (view === 'home') {
      const due = Object.values(state.words).filter(record => record.due <= Date.now()).length;
      const hasParked = Object.keys(state.parked || {}).length > 0;
      const shelves = [
        ['setup', 'launch', 'בחירת תרגול', due ? count(due, 'מילה אחת מחכה לחזרה', 'מילים מחכות לחזרה') : 'בחרי נושא ודרך לשחק'],
        ['browse', 'book', 'מילון 5,000 המילים', 'חפשי מילה ושמעי אותה'],
        ['lists', 'save', 'הרשימות שלי', 'שחקי במילים מהכיתה'],
      ];
      if (run && run.visit !== selectedStop.id) shelves.unshift(['resume', 'orbit', 'המשך תרגול', cityStop(run.visit)?.title || modes[run.mode]]);
      if (hasParked) shelves.push(['saved', 'orbit', 'סיבובים שמורים', 'חזרי לסיבוב קודם']);
      return ['אטלס המילים של פיפ', '<div class="vw-atlas">' + cityMap(state,selectedStop) + atlasShelf(shelves) + '</div>'];
    }
    if (view === 'saved') return ['הסיבובים השמורים', pager];
    if (view === 'setup') return setupCard(run);
    if (view === 'browse') return [addingTo ? 'בחירת מילה לרשימה' : 'מילון 5,000 המילים',
      '<div class="vw-filters">' + searchBar() + bandSelect() + topicSelect() + '</div>' + pager];
    if (view === 'lists') return ['הרשימות שלי', pager + actions(btn('new-list','יצירת רשימה',true))];
    if (view === 'list') return [list()?.name || 'רשימה', pager + actions(
      list()?.entries.length ? btn('study-list','תרגול הרשימה',true) : '', btn('bulk','הדבקת כמה מילים'), btn('list-tools','כלים לרשימה'))];
    if (view === 'bulk') return ['הדבקת כמה מילים', '<p class="vw-import-help">כתבי כל מילה בשורה משלה. בין האנגלית לפירוש כותבים רווח, מקף ורווח. גם חץ או טאב מתאימים. למילה שיש במילון מספיק לכתוב את האנגלית.</p>' +
      '<label class="vw-paste"><span>מילים להוספה</span><textarea data-field="bulk" dir="auto" spellcheck="false" placeholder="hello&#10;moon fox - שועל ירח">' + esc(bulkText) + '</textarea></label>' +
      actions(btn('bulk-check','בדיקת המילים',true), list() && !list().deleted ? '' : btn('lists','בחירת רשימה אחרת'))];
    if (view === 'bulk-review') return ['בדיקת המילים', '<p class="vw-import-counts"><span>להוספה · ' + bulkPreview.added +
      '</span><span>כפילויות · ' + bulkPreview.duplicates + '</span><span>לתיקון · ' + bulkPreview.invalid + '</span></p>' + pager +
      actions(bulkPreview.added && !bulkPreview.invalid ? btn('bulk-save','הוספה לרשימה',true) : '',
        btn('bulk-edit',bulkPreview.invalid ? 'תיקון השורות' : 'עריכת ההדבקה', !!bulkPreview.invalid))];
    if (view === 'list-tools') return [list()?.name || 'רשימה', frame(null, '<p class="vw-ask">מה לעשות ברשימה?</p><div class="vw-stage vw-tools">' + btn('pick-word','הוספה מהמילון',true) + btn('new-entry','הוספת מילה שלי') +
      btn('rename','שינוי שם הרשימה') + btn('confirm-delete','מחיקת הרשימה') + '</div>')];
    if (view === 'name') return [editing ? 'שינוי שם הרשימה' : 'רשימה חדשה', frame(null, '<div class="vw-stage">' +
      form('name',input('name','שם הרשימה',editing ? list().name : '',60),'שמירה') + '</div>')];
    if (view === 'confirm-delete') return ['למחוק את הרשימה ״' + list().name + '״?', frame(null, '<div class="vw-stage"><p>ההתקדמות שלך במילים תישמר גם בלי הרשימה.</p></div>' +
      actions(btn('list','להשאיר את הרשימה',true), btn('delete','למחוק את הרשימה')))];
    if (view === 'entry-en') return ['מילה לרשימה', frame(null, '<div class="vw-stage">' + form('entry-en',input('en','המילה או הביטוי באנגלית',inputEn,80,true),'המשך לפירוש') + '</div>')];
    if (view === 'entry-he') return ['הפירוש של ' + inputEn, frame(null, '<div class="vw-stage">' + form('entry-he',input('he','פירוש בעברית',editing?.he || '',160),'שמירת המילה') + '</div>')];
    if (view === 'word' && word) return wordCard();
    if (view === 'example' && word?.example) return ['המילה במשפט', frame(null, '<div class="vw-stage"><div class="vw-word">' + en(word.example) +
      (word.exampleHe ? '<span>' + esc(word.exampleHe) + '</span>' : '') + '</div></div>' + actions(hear('לשמוע את המילה'),
      '<middot-invitation data-mid-slot="english" data-mid-context="explore" data-mid-return="#english-vocabulary"></middot-invitation>'))];
    if (view === 'choose-list') return ['לאיזו רשימה להוסיף?', frame(null, '<div class="vw-stage">' + pair(word) + (filterList().length ?
      '<label><span>רשימה</span>' + listsSelect('destination', addingTo) + '</label>' : '<p>עוד אין לך רשימות. אפשר ליצור אחת עכשיו.</p>') + '</div>' +
      actions(filterList().length ? btn('add-selected','הוספת המילה',true) : '', btn('new-list','יצירת רשימה חדשה', !filterList().length)))];
    if (view === 'results' && state.last) {
      const place = cityStop(state.last.visit);
      if (place) {
        const written = cityScore(state,place);
        const next = nextCityStop(state,{after:place.id});
        const destination = stopLocation(next);
        const finished = next === place || cityScore(state,next) === next.words.length;
        const crossing = !finished && destination.area !== stopLocation(place).area;
        const onward = finished ? btn('setup','לתרגול במילון',true) :
          btn('next-stop',crossing ? 'למפה של אזור ' + (destination.area+1) : 'לתחנה ' + (destination.index+1),true);
        const retry = written && written < place.words.length ? 'לחיזוק המילים' : 'שוב בתחנה';
        return visitResults(state, place, wordOf, [onward, btn('repeat',retry)]);
      }
      return roundResults(state.last, wordOf, [btn('repeat','עוד סיבוב כזה',true), btn('setup','תרגול אחר'),
        '<middot-invitation data-mid-slot="english" data-mid-context="after-round" data-mid-return="#english-vocabulary"></middot-invitation>']);
    }
    if (view !== 'play' || !w) return ['אטלס המילים', frame(null, '<div class="vw-stage"><p>הסיבוב הזה כבר הסתיים. המפה מחכה לך.</p></div>' + actions(btn('home','למפה',true)))];
    return playCard(run, w, {heard:heardTurn === stamp(run), muted:muted(), lookup, note:c.mode === 'listen' ? audioNote(w) : '',
      compact:split, choicePage});
  }
  // The way back has one place, at the end of the title line of every page.
  function back() {
    const toList = list() && !list().deleted ? ['list','לרשימה'] : ['lists','לרשימות'];
    const [action, label] = ({
      play:['pause','למפה'], browse:addingTo ? toList : ['home','למפה'], list:['lists','לרשימות'], bulk:toList, 'bulk-review':toList,
      'list-tools':toList, 'entry-en':toList, 'entry-he':['entry-en','חזרה'], name:['back-form','חזרה'], word:['back-word','חזרה'],
      example:['word','חזרה'], 'choose-list':['word','חזרה'], home:[], 'confirm-delete':[],
    })[view] || ['home','למפה'];
    return action ? btn(action, label) : '';
  }
  function render(focus = false) {
    if (disposed) return;
    split = false;
    paint();
    if (tooLong() && view === 'play') {
      split = true;
      paint();
      tooLong();
    }
    if (focus) heading()?.focus({preventScroll:true});
    narrate();
  }
  const heading = () => query('.vw-verdict[tabindex]') || query('h1');
  // The same page again, for another size or newer progress. The keyboard stays where it was.
  function refresh() {
    const held = root.contains(document.activeElement) && document.activeElement;
    render();
    if (!held) return;
    const [name, value] = Object.entries(held.dataset)[0] || [];
    ((name && query('[data-' + name + '="' + CSS.escape(value) + '"]')) || heading())?.focus({preventScroll:true});
  }
  function paint() {
    const [title, body] = screen();
    const place = (view === 'play' && cityStop(state.run?.visit)) || (view === 'results' && cityStop(state.last?.visit));
    const written = view === 'home' ? cityStops.reduce((n,s) => n + cityScore(state,s), 0) : 0;
    const total = cityStops.reduce((n,s) => n + s.words.length, 0);
    const c = view === 'play' ? state.run?.current : null;
    root.innerHTML = '<section class="vw-app" data-view="' + view + '"' + (place ? ' data-city="' + place.id + '"' : '') +
      (body.includes('class="vw-card"') ? ' data-framed' : '') + ' data-mode="' + (c ? esc(c.mode) : '') + '" data-phase="' + (c ? esc(c.phase) : '') + '"><header><div class="vw-title"><h1 tabindex="-1">' + esc(title) + '</h1>' +
      (c ? '<small>' + (state.run.index + 1) + ' מתוך ' + state.run.items.length + '</small>' :
        written ? '<small class="vw-written-count">כתבת בעצמך · ' + written + ' מתוך ' + total + '</small>' : '') + '</div>' + back() +
      (c ? '<progress aria-label="התקדמות בסיבוב" max="' + state.run.items.length +
        '" value="' + (state.run.index + Number(c.phase === 'feedback')) + '"></progress>' : '') + '</header><div class="vw-body">' + body + '</div><div class="vw-notice" role="status"></div></section>';
    message(notice, offer);
    rows();
    if (view==='results' && state.last) {
      const postcard=api.postcardForResult?.(state.last.id);
      if (postcard) query('.vw-actions')?.append(postcard);
    }
  }
  function narrate() {
    const place = view === 'play' && cityStop(state.run?.visit);
    const c = state.run?.current, w = runWord();
    const play = view === 'play' && !!w;
    // Her saved card can be on screen before the published answers are here to be read out.
    if (play && c.options && c.phase === 'prompt' && !library) return;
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
      ({setup:'setup', browse:'browse', bulk:'lists', 'bulk-review':'lists', lists:'lists', list:'lists', 'list-tools':'lists', name:'lists',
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
    if (entry && followVoice()) api.playEnglish?.(entry.en, undefined, {automatic:true});
  }
  // extra is markup written here, never text that came from her.
  function message(text, extra = '') {
    notice = text;
    offer = extra;
    const el = query('.vw-notice');
    if (!el) return;
    el.textContent = text;
    if (extra) el.insertAdjacentHTML('beforeend', extra);
  }
  async function mutate(operation, checkpoint = false) {
    if (busy || disposed) return;
    const expected = stamp(state.run);
    busy = true;
    try {
      const apply = () => {
        if (disposed) return;
        state = readForCurrentView();
        notice = offer = '';
        if (checkpoint && stamp(state.run) !== expected) {
          notice = 'המסע עודכן. המשכנו מהכרטיס השמור.';
          view = state.run ? 'play' : state.last ? 'results' : 'home';
        } else {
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
      const cfg = place ? {mode:'mixed', visit:library.prepareVisit(place, inventory, review ? state : null)} :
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
  // With the sound off, a speaker button asks first. Nothing starts to play in a
  // quiet room because of one tap.
  let quietRequest;
  function soundOff(again) {
    if (!muted()) return false;
    quietRequest = again;
    message('הקול כבוי.', btn('unmute','להפעיל קול ולשמוע'));
    return true;
  }
  async function sound() {
    if (soundOff(sound)) return;
    const w = view === 'play' ? runWord() : word;
    if (!w) return;
    const screen = view, target = w.id;
    const stillHere = () => !disposed && view === screen && (view === 'play' ? runWord() : word)?.id === target;
    try {
      const play = api.playEnglish || window.AstroVoice?.playEnglish;
      const spokenAfter = view === 'play' && state.run.current.mode === 'listen' ? readChoices(state.run, true) : undefined;
      const played = play && await play(w.en, spokenAfter);
      if (played === false && stillHere()) message(view === 'play' && state.run.current.mode === 'listen' ?
        'השמע אינו זמין כרגע. אפשר לנסות שוב או לבחור ״להציג את המילה״.' : 'השמע אינו זמין כרגע. אפשר לנסות שוב.');
    } catch {if (stillHere()) message('ההשמעה לא הצליחה. אפשר לנסות שוב.');}
  }
  function sentence() {
    const w = runWord();
    if (!w?.dialogue || soundOff(sentence)) return;
    if (state.run.current.phase === 'prompt') {
      heardTurn = stamp(state.run);
      render();
      query('[data-action=sentence]')?.focus({preventScroll:true});
    }
    const id = 'city-pip-' + w.en, spokenAfter = readChoices(state.run);
    if (window.AstroVoiceLines?.[id]?.src) window.AstroVoice.play(false,{id,speaker:'pip',text:w.dialogue,spokenAfter});
    else api.playEnglish?.(w.dialogue, spokenAfter);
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
    if (!['source','band','topic','mode'].includes(key)) return;
    if (key === 'source') { listId=e.target.value; mode='mixed'; }
    if (key === 'band') { band=Number(e.target.value); topic='';page=0;mode='mixed'; }
    if (key === 'topic') { topic=e.target.value;page=0;mode='mixed'; }
    if (key === 'mode') mode=e.target.value;
    if (key === 'topic' && view === 'browse') { rows(); return; }
    // The plan beside the fields follows every choice, and the field keeps its focus.
    render();
    query('[data-field="' + key + '"]')?.focus({preventScroll:true});
  }, {signal:abort.signal});
  root.addEventListener('submit', e => {
    const act=e.target.dataset.submit;
    if (!act) return;
    e.preventDefault();
    const value=e.target.querySelector('input').value.trim();
    if (!value) return;
    if (needWords.has(act)) withWords(() => submit(act,value));
    else submit(act,value);
  }, {signal:abort.signal});
  function submit(act, value) {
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
  }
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
    stopWaiting();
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
      const id = b.dataset.word, from = view;
      return withWords(() => {
        word=byId.get(id) || list()?.entries.find(w=>w.id===id);
        origin=from;
        if(word)go('word');
      });
    }
    if (b.dataset.answer!==undefined) {mutate(()=>answerTurn(state,Number(b.dataset.answer)),true);return;}
    const name = b.dataset.action;
    if (!name) return;
    if (needWords.has(name)) withWords(() => act(name));
    else act(name);
  }, {signal:abort.signal});
  function act(name) {
    switch(name){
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
        if(name==='setup')listId='';
        mode='mixed';go('setup');break;
      case 'begin': start(mode);break;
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
      case 'choose': choicePage=0;render(true);break;
      case 'choice-prev': choicePage--;render(true);break;
      case 'choice-next': choicePage++;render(true);break;
      case 'read': choicePage=-1;render(true);break;
      case 'hint': mutate(()=>{state.run.current.hinted=true;state.run.updated=Date.now();},true);break;
      case 'flip': mutate(()=>{state.run.current.phase='revealed';state.run.updated=Date.now();},true);break;
      case 'card-next': advanceCard(true);break;
      case 'advance': advanceCard();break;
      case 'sound': sound();break;
      case 'sentence': sentence();break;
      case 'unmute': {
        const play = quietRequest || (state.run?.visit && view === 'play' ? sentence : sound);
        quietRequest = null;
        message('');
        window.AstroVoice?.enableSound();
        play();
        break;
      }
      case 'lists': page=0;search='';addingTo='';go('lists');break;
      case 'list': page=0;search='';addingTo='';go('list');break;
      case 'bulk': case 'bulk-edit': go('bulk');break;
      case 'bulk-check':
        if (!list() || list().deleted) {message('הרשימה נמחקה. ההדבקה תישמר כאן גם אם תבחרי רשימה אחרת.');break;}
        if (!bulkText.trim()) {message('הדביקי לפחות מילה אחת כדי לבדוק את הרשימה.');break;}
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
          notice=count(result.added,'מילה אחת נוספה לרשימה.','מילים נוספו לרשימה.') + (result.duplicates ? ' ' + count(result.duplicates,'מילה אחת כבר הייתה בה.','מילים כבר היו בה.') : '');
        });break;
      case 'list-tools': go('list-tools');break;
      case 'browse': case 'pick-word':
        addingTo=name==='pick-word'?listId:'';band=0;topic='';search='';page=0;go('browse');break;
      case 'prev': page--;rows();break;
      case 'next': page++;rows();break;
      case 'new-list': case 'rename':
        phaseBeforeForm=view;editing=name==='rename'?list():null;go('name');break;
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
  }
  const listening = () => view === 'play' && state.run?.current.mode === 'listen' && state.run.current.phase === 'prompt';
  // Playing Pip's sentence from the header or in follow mode opens the same
  // choices as the card speaker, without interrupting audio or scoring a hint.
  window.addEventListener('academy-voice-change', () => {
    if (!listening() || !state.run.visit || state.run.current.hinted ||
        heardTurn === stamp(state.run) || !window.AstroVoice?.active ||
        document.documentElement.dataset.voiceSpeaker !== 'pip' || document.querySelector('dialog[open]')) return;
    heardTurn = stamp(state.run);
    render();
  }, {signal:abort.signal});
  // A listening card leads with reading while the sound is off, and with the ear when it is on.
  window.addEventListener('academy-audio-mute', () => {
    if (listening()) refresh();
  }, {signal:abort.signal});
  let layoutWidth=root.clientWidth, layoutHeight=root.clientHeight;
  const refit = changed => {
    // A field keeps its cursor and its keyboard while the window changes around it.
    if (changed && view === 'play' && !query('input')) refresh();
    else {
      tooLong();
      if (changed || box(query('.vw-rows')) !== counted) rows();
    }
  };
  const observer = new ResizeObserver(() => {
    const changed = layoutWidth !== root.clientWidth || layoutHeight !== root.clientHeight;
    layoutWidth = root.clientWidth; layoutHeight = root.clientHeight;
    refit(changed);
  });
  // Sent by dialogue-older.js, where the layout follows the size of the room by script.
  document.addEventListener('academy-layout', () => refit(true), {signal:abort.signal});
  observer.observe(root);
  if (library) useLibrary(library);
  render();
  if (!library) downloadWords();
  const dispose = () => { disposed = true; observer.disconnect(); abort.abort(); root.removeAttribute('aria-busy'); };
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
    refresh();
  };
  return dispose;
}
