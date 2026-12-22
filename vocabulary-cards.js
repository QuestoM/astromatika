// The pages of the atlas that a visit and a word round share: the city map, the
// practice card and the page that closes a round. Plain strings, so that a test
// can read what every card explains.
import { icon } from './icons.js';
import { cityScore, cityStop, cityStops, districts, districtStops } from './vocabulary-map.js';
import { contextSentence, modes, normalize, spelling } from './vocabulary-engine.js';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
export const en = text => '<bdi dir="ltr" lang="en">' + esc(text) + '</bdi>';
export const btn = (act, label, primary = false) => '<button type="button" data-action="' + act + '"' +
  (primary ? ' class="vw-primary"' : '') + '>' + esc(label) + '</button>';
const speaker = '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round"><path d="M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19"/></svg>';
export const hear = (label, act = 'sound', primary = false) => '<button type="button" class="vw-hear' + (primary ? ' vw-primary' : '') +
  '" data-action="' + act + '">' + speaker + '<span>' + esc(label) + '</span></button>';
// A small speaker beside the thing it says, so that no label has to explain it.
const say = (act, label) => '<button type="button" class="vw-say" data-action="' + act + '" aria-label="' + label + '" title="' + label + '">' + speaker + '</button>';
export const actions = (...buttons) => '<div class="vw-actions">' + buttons.join('') + '</div>';
export const count = (n, one, many) => n === 1 ? one : n + ' ' + many;

export function stopLocation(stop) {
  const index = cityStops.indexOf(stop);
  const area = Math.floor(index / 4), district = districts[area];
  return {district, area, index, pin:district.pins[index % 4]};
}

// The picture beside a card: the stop she is visiting, or Pip's own library.
export function frame(stop, html) {
  let look = 'url(./assets/area-english.webp);background-position:14% 50%;background-size:cover';
  if (stop) {
    const {district, pin} = stopLocation(stop);
    look = 'url(./assets/english-town/' + district.id + '.webp);background-position:' + (pin[0] > 50 ? 100 : 0) + '% ' + (pin[1] > 50 ? 100 : 0) + '%';
  }
  return '<div class="vw-scene" aria-hidden="true" style="background-image:' + look + '"><img alt="" src="./assets/crew-pip.webp"></div>' +
    '<section class="vw-card">' + html + '</section>';
}

function districtNavigation(state, area) {
  const first = Math.max(0,Math.min(area - 1,districts.length - 3));
  const signs = districts.slice(first, first + 3).map((place, offset) => {
    const i = first + offset;
    const stops = districtStops(i);
    const finished = stops.filter(s => cityScore(state,s) === s.words.length).length;
    const number = 'אזור ' + (i + 1) + ' מתוך ' + districts.length;
    return '<button type="button" data-district="' + i + '" aria-pressed="' + (i === area) +
      '" aria-label="' + number + ' · ' + place.title + ' · הושלמו ' + finished + ' מתוך ' + stops.length + ' תחנות">' +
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

export function cityMap(state, stop) {
  const {district, index, area} = stopLocation(stop);
  const start = area * 4;
  const stops = districtStops(area);
  const written = cityScore(state,stop);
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
  // During a visit the English words stay off the map, because the last step
  // asks her to write them from memory.
  const words = saved ? '' : '<ul class="vw-stop-words" aria-label="המילים בתחנה">' + stop.words.map(name => {
    const done = state.words['word-' + name]?.cityProof;
    return '<li' + (done ? ' data-written' : '') + '>' + en(name) + (done ? '<i aria-label="כתבת בעצמך">✓</i>' : '') + '</li>';
  }).join('') + '</ul>';
  const progress = saved ? 'עצרת בצעד ' + (saved.index+1) + ' מתוך ' + saved.items.length :
    written ? 'כתבת בעצמך ' + written + ' מתוך 3 מילים' : 'נשמע, נבחר ונכתוב 3 מילים';
  const action = saved ? 'להמשיך בתחנה' : written === 3 ? 'לתרגל שוב' : 'לשחק בתחנה';
  return districtNavigation(state,area) +
    '<section class="vw-town"><div class="vw-window"><div class="vw-city-map" role="group" aria-label="תחנות לבחירה">' +
    '<img alt="" src="./assets/english-town/' + district.id + '.webp">' + pinPath + marks + '</div></div>' +
    '<div class="vw-stop" aria-live="polite"><div class="vw-stop-copy"><small>תחנה ' + (index + 1) +
    ' מתוך ' + cityStops.length + '</small><h2>' + stop.title + '</h2>' +
    '<p>' + stop.intro + '</p>' + words + '</div><div class="vw-launch"><small>' + progress + '</small>' +
    btn(visited ? 'resume' : 'travel', action, true) + '</div></div></section>';
}

// Whole words only, so that "he" never lights up inside "the".
function marked(sentence, word) {
  return '<bdi dir="ltr" lang="en">' + sentence.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g).map(part =>
    word && normalize(part) === normalize(word) ? '<mark>' + esc(part) + '</mark>' : esc(part)).join('') + '</bdi>';
}
const said = (sentence, word, hebrew, spoken) => '<div class="vw-said"><div><p class="vw-line">' + marked(sentence, word) + '</p>' +
  (hebrew ? '<p class="vw-means">' + esc(hebrew) + '</p>' : '') + '</div>' + (spoken ? say('sentence','לשמוע את המשפט') : '') + '</div>';
export const pair = (word, spoken) => '<div class="vw-said"><div class="vw-word">' + en(word.en) + '<strong>' + esc(word.he) + '</strong></div>' +
  (spoken ? say('sound','לשמוע את המילה') : '') + '</div>';

// What her answer means, and what this card asked for. A wrong answer is a real
// word or a real sentence, so it gets a meaning of its own.
export function explainAnswer(run, word, lookup = () => undefined) {
  const c = run.current;
  if (c.phase !== 'feedback' || c.correct !== false) return '';
  if (c.mode === 'type') {
    const want = spelling(word.en), typed = spelling(c.answer);
    let at = 0;
    while (at < want.length && want[at] === typed[at]) at++;
    const spelled = (text, label) => '<span>' + label + ' <bdi dir="ltr" lang="en">' + esc(text.slice(0,at)) +
      (text[at] ? '<mark>' + esc(text[at]) + '</mark>' + esc(text.slice(at+1)) : '') + '</bdi></span>';
    const start = at ? 'ההתחלה ' + en(want.slice(0,at)) + ' נכונה. ' : '';
    return '<p class="vw-spelled">' + spelled(typed,'כתבת') + spelled(want,'כותבים') + '</p><p>' + start +
      (at === want.length ? 'המילה נגמרת כאן.' : (at ? 'אחריה באה האות' : 'המילה מתחילה באות') + '&nbsp;' + en(want[at]) + '.') + '</p>';
  }
  const chosen = c.options[c.answer];
  if (run.visit && c.mode === 'listen') {
    const other = run.wordSnapshots.find(w => w.meaning === chosen);
    return '<p>בחרת ״' + esc(chosen) + '״.' + (other ? ' בשביל זה פיפ היה אומר ' + en(other.dialogue) : '') + '</p>';
  }
  if (c.mode === 'word' || c.mode === 'context') {
    const meaning = run.wordSnapshots.find(w => w.en === chosen)?.he || lookup('en', chosen, word)?.he;
    return '<p>בחרת ' + en(chosen) + '.' + (meaning ? ' הפירוש שלה הוא ״' + esc(meaning) + '״.' : '') + '</p>';
  }
  const other = run.wordSnapshots.find(w => w.id !== word.id && w.he === chosen) || lookup('he', chosen, word);
  return '<p>בחרת ״' + esc(chosen) + '״. ' + (other ? 'זה הפירוש של ' + en(other.en) + '.' : 'זה פירוש של מילה אחרת.') + '</p>';
}

const steps = {flash:'היכרות', listen:'הבנת הנשמע', context:'מילה במשפט', type:'כתיבה'};

function feedbackCard(run, word, stop, lookup, compact, page) {
  const c = run.current, last = run.index + 1 === run.items.length;
  const verdict = c.mode === 'flash' ? 'הכרטיס נשמר' : !c.correct ? 'בואי נסתכל שוב' :
    c.hinted ? 'נכון, עם רמז' : c.mode === 'type' ? 'נכון! כתבת בעצמך' : 'נכון!';
  const sentence = stop && c.mode !== 'context' ? said(word.dialogue, word.en, word.dialogueHe, true) :
    word.example ? said(word.example, word.en, word.exampleHe) : '';
  const again = run.items.indexOf(word.id, run.index + 1) > 0;
  const why = explainAnswer(run, word, lookup);
  const clue = stop && c.mode === 'context' ? '<p class="vw-why">' + esc(word.clue) + '</p>' : '';
  // In a very small window the sentence gets a page of its own.
  const second = compact && page >= 0;
  return '<h2 class="vw-verdict" tabindex="-1" data-correct="' + c.correct + '">' + verdict + '</h2>' +
    '<div class="vw-stage">' + (why && !second ? '<div class="vw-chosen">' + why + '</div>' : '') +
    '<div class="vw-lesson">' + (second ? '' : pair(word, true)) + (compact && !second ? '' : sentence + clue) + '</div>' +
    (again ? '<small class="vw-again">עוד נפגוש את המילה הזאת בסיבוב.</small>' : '') + '</div>' +
    actions(btn('advance', last ? 'לתוצאות' : 'להמשיך', true),
      compact && (sentence || clue) ? second ? btn('read','חזרה להסבר') : btn('choose','למשפט') : '');
}

// options: heard (Pip's line was played on this card), muted, lookup, note (about
// the voice of a personal word). compact splits a card that is too long for its
// window, and choicePage is the part of it that is open (-1 is the first one).
export function playCard(run, word, {heard = false, muted = false, lookup, note = '', compact = false, choicePage = -1} = {}) {
  const c = run.current, stop = cityStop(run.visit);
  const title = stop ? stop.title + ' · ' + steps[c.mode] : modes[c.mode];
  const card = html => [title, frame(stop, html)];
  const ask = text => '<p class="vw-ask">' + text + '</p>';
  if (c.phase === 'feedback') return card(feedbackCard(run, word, stop, lookup, compact, choicePage));

  if (c.mode === 'flash') {
    const turned = c.phase === 'revealed';
    const next = btn(turned ? 'card-next' : 'flip', turned ? 'לכרטיס הבא' : 'להפוך את הכרטיס', true);
    if (stop) return card(ask(turned ? 'הנה הפירוש. נסי לומר את המילה בקול.' : 'מה פיפ אומר? נסי לנחש מה פירוש המילה המסומנת.') +
      '<div class="vw-stage"><div class="vw-bubble" data-says>' + said(word.dialogue, word.en, turned && word.dialogueHe, true) + '</div>' +
      (turned ? pair(word, true) : '') + '</div>' + actions(next));
    const second = compact && choicePage >= 0;
    return card(ask(turned ? 'הנה הפירוש. נסי לומר את המילה בקול.' : 'נסי להיזכר בפירוש, ואז הפכי את הכרטיס.') +
      '<div class="vw-stage"><div class="vw-bubble">' + (turned ? (second ? '' : pair(word, true)) + (word.example && (second || !compact) ? said(word.example, word.en, word.exampleHe) : '') :
        '<div class="vw-said"><div class="vw-word">' + en(word.en) + '</div>' + say('sound','לשמוע את המילה') + '</div>') + '</div></div>' +
      actions(next, turned && compact && word.example ? second ? btn('read','חזרה למילה') : btn('choose','למשפט') : ''));
  }

  if (c.mode === 'type') {
    const letters = [...word.en];
    const hint = stop ? 'מתחילה ב־' + en(letters[0]) : 'תחילת המילה ' + en(letters.slice(0,2).join(''));
    return card(ask('איך כותבים את זה באנגלית?') +
      '<div class="vw-stage"><div class="vw-prompt"><strong>' + esc(word.he) + '</strong><small>' +
      letters.filter(ch => ch !== ' ').length + ' אותיות' + (c.hinted ? ' · ' + hint : '') + '</small></div></div>' +
      '<form data-submit="answer"><input data-field="answer" aria-label="המילה באנגלית" lang="en" dir="ltr" autocomplete="off" ' +
      'spellcheck="false" autocapitalize="none" enterkeyhint="go" maxlength="80" required value="' + esc(c.draft) + '">' +
      '<button type="submit" class="vw-primary">בדיקה</button></form>' +
      actions(c.hinted ? stop ? hear('לשמוע את המילה') : '' : btn('hint','רמז')));
  }

  const english = c.mode === 'word' || c.mode === 'context';
  const option = (text, i) => '<button type="button" data-answer="' + i + '">' + (english ? en(text) : esc(text)) + '</button>';
  if (compact && choicePage >= 0) {
    const last = c.options.length - 1, i = Math.min(choicePage,last);
    return ['אפשרות ' + (i+1) + ' מתוך ' + c.options.length, frame(stop, '<div class="vw-stage vw-option">' + option(c.options[i],i) + '</div>' +
      actions(i < last ? btn('choice-next','האפשרות הבאה') : '', i ? btn('choice-prev','האפשרות הקודמת') : '', btn('read','חזרה לשאלה')))];
  }
  const answers = compact ? '<div class="vw-actions">' + btn('choose','לבחירת תשובה',true) + '</div>' :
    '<div class="vw-choices">' + c.options.map(option).join('') + '</div>';

  // Pip's sentence comes first and its answers follow, so the ear works before
  // the eye. With the sound off, reading becomes the way in.
  if (stop && c.mode === 'listen') {
    if (!heard && !c.hinted) return card(ask(muted ? 'הקול כבוי. אפשר לקרוא מה פיפ אומר, או להפעיל קול.' : 'הקשיבי לפיפ. מה הוא רוצה לומר?') +
      '<div class="vw-stage"><div class="vw-bubble vw-listen" data-says>' + (muted ? btn('hint','לקרוא את המשפט',true) : hear('לשמוע את פיפ','sentence',true)) + '</div></div>' +
      actions(muted ? hear('להפעיל קול ולשמוע','unmute') : btn('hint','לקרוא במקום לשמוע')));
    return card(ask('מה פיפ רוצה לומר?') + '<div class="vw-stage"><div class="vw-bubble" data-says>' +
      (c.hinted ? said(word.dialogue, '', '', true) : hear('לשמוע שוב','sentence')) + '</div></div>' + answers +
      actions(c.hinted ? '' : btn('hint','לקרוא את המשפט')));
  }

  const listening = c.hinted ? 'מה פירוש המילה?' : muted ? 'הקול כבוי. אפשר להציג את המילה, או להפעיל קול.' :
    'הקשיבי למילה ובחרי את הפירוש שלה.';
  const question = {listen:listening, meaning:'מה פירוש המילה?',
    word:'איזו מילה באנגלית מתאימה?', context:'איזו מילה חסרה במשפט?'}[c.mode];
  const spoken = say('sound','לשמוע את המילה');
  const prompt = c.mode === 'meaning' ? en(word.en) + spoken : c.mode === 'word' ? esc(word.he) :
    c.mode === 'context' ? en(contextSentence(word)) :
    c.hinted ? en(word.en) + spoken : muted ? btn('hint','להציג את המילה',true) : hear('לשמוע את המילה','sound',true);
  const hint = !c.hinted || c.mode === 'listen' ? '' : c.mode === 'context' ?
    '<small data-context-gloss>המילה החסרה פירושה ״' + esc(word.he) + '״</small>' :
    '<small>המילה מתחילה ב־' + en([...word.en].slice(0,2).join('')) + '</small>';
  const help = c.hinted || c.mode === 'meaning' ? '' : c.mode === 'listen' ? muted ? hear('להפעיל קול ולשמוע','unmute') : btn('hint','להציג את המילה') :
    btn('hint', c.mode === 'context' ? 'רמז בעברית' : 'רמז');
  return card(ask(question) + '<div class="vw-stage"><div class="vw-prompt"><strong>' + prompt + '</strong>' + hint +
    (c.mode === 'listen' ? note : '') + '</div></div>' + answers + actions(help));
}

const status = {
  own:'✓ בעצמך', later:'✓ בניסיון נוסף', hint:'✓ עם רמז', miss:'נתרגל שוב', card:'פגשת בכרטיסייה',
};
// One line for each word of a finished round, from the answers it recorded.
export function wordResults(last) {
  const byWord = new Map();
  for (const result of last.results || []) byWord.set(result.key, [...(byWord.get(result.key) || []), result]);
  return [...byWord].map(([id, results]) => {
    const tries = results.filter(r => r.correct !== null);
    const own = tries.findIndex(r => r.correct && !r.assisted);
    return {id, outcome:!tries.length ? 'card' : own === 0 ? 'own' : own > 0 ? 'later' : tries.some(r => r.correct) ? 'hint' : 'miss'};
  });
}
const ledger = rows => '<ul class="vw-written">' + rows.map(({word, outcome, label}) =>
  '<li data-outcome="' + outcome + '"><p>' + en(word.en) + ' ' + esc(word.he) + '</p><small>' + label + '</small></li>').join('') + '</ul>';
const score = last => last.tried ? '<h2 class="vw-verdict">ענית נכון על ' + last.right + ' מתוך ' + last.tried + '</h2>' : '<h2 class="vw-verdict">' +
  count(last.cards, 'פגשת כרטיסייה אחת', 'כרטיסיות שפגשת') + '</h2>';

export function visitResults(state, place, wordOf, buttons) {
  const rows = place.words.map(name => {
    const own = state.words['word-' + name]?.cityProof;
    return {word:wordOf('word-' + name) || {en:name, he:''}, outcome:own ? 'own' : 'miss', label:own ? '✓ כתבת בעצמך' : 'נתרגל שוב'};
  });
  return ['סוף הביקור ' + place.title, frame(place, score(state.last) + '<div class="vw-stage">' + ledger(rows) +
    '<small class="vw-star-note">כוכב לכל מילה חדשה שזיהית או כתבת בעצמך בפעם הראשונה.</small></div>' + actions(...buttons))];
}
export function roundResults(last, wordOf, buttons) {
  const rows = wordResults(last).map(({id, outcome}) => ({word:wordOf(id), outcome, label:status[outcome]})).filter(row => row.word);
  return ['הסיבוב הושלם', frame(null, score(last) + '<div class="vw-stage">' + ledger(rows) + '</div>' + actions(...buttons))];
}

export function atlasShelf(items) {
  return '<nav class="vw-atlas-shelf" aria-label="דפי האטלס">' + items.map(([action, symbol, title, description]) =>
    '<button type="button" data-action="' + action + '">' + icon(symbol) + '<span><strong>' +
    esc(title) + '</strong><small>' + esc(description) + '</small></span></button>').join('') + '</nav>';
}
