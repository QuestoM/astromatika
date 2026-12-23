import {tokens} from './dialogue-stories.js';

// Keep ASR spelling variants narrow. A different word one letter away
// (left/lift, can/can't) can change what the character is asking for.
const numbers = {
  en:'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '),
  it:'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti'.split(' '),
};
const forms = {
  en:{
    ok:'okay', mister:'mr', zoey:'zoe', greene:'green', goodbye:'good bye',
    im:'i am', youre:'you are', theyre:'they are', lets:'let us',
    ive:'i have', youve:'you have', weve:'we have', theyve:'they have',
    itll:'it will', youll:'you will', theyll:'they will', theres:'there is',
    whats:'what is', thats:'that is', wheres:'where is', its:'it is',
    cant:'can not', cannot:'can not', wont:'will not', shant:'shall not',
  },
  it:{
    zoey:'zoe', greene:'green', sig:'signor', dov:'dove', cos:'cosa',
    'dov e':'dove e', 'cos hai':'cosa hai', ce:'c e', perche:'per che',
    lho:'l ho', lhai:'l hai', lha:'l ha',
    // Silent h makes these ASR spellings indistinguishable by ear.
    ai:'hai', lo:'l ho', la:'l ha', lai:'l hai',
  },
};

function clean(text) {
  return text.replace(/[‘’ʼ´]/g, "'").toLowerCase().replace(/\bdov[èé]/g, "dov'e")
    .normalize('NFKD').replace(/\p{M}/gu, '');
}

function parts(lang, word, next) {
  if (/^\d+$/.test(word)) {
    if (word === '123') return numbers[lang].slice(1, 4);
    return [numbers[lang][word] ?? word];
  }
  const key = lang === 'it' ? word.replaceAll("'", ' ') : word.replaceAll("'", '');
  if (Object.hasOwn(forms[lang], key)) return forms[lang][key].split(' ');
  if (lang === 'it') return key.split(' ');
  const negative = /^(did|do|does|is|are|was|were|would|should|could|have|has|had|must|need)nt$/.exec(key);
  if (negative) return [negative[1], 'not'];
  const contraction = /^(.+)'(re|ll|ve|s)$/.exec(word);
  if (contraction) {
    const verb = {re:'are', ll:'will', ve:'have', s:/^(moved|been|gone|done|got)$/.test(next) ? 'has' : 'is'};
    return [contraction[1], verb[contraction[2]]];
  }
  return [word];
}

// Longest common subsequence of complete on-screen words. Each expansion
// must be contiguous, and a spoken occurrence can only be consumed once.
function aligned(words, heard) {
  const n = words.length, m = heard.length;
  const best = Array.from({length:n + 1}, () => new Uint16Array(m + 1));
  const fits = (i, j) => words[i].every((part, offset) => heard[j + offset] === part);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      best[i][j] = Math.max(best[i + 1][j], best[i][j + 1],
        fits(i, j) ? 1 + best[i + 1][j + words[i].length] : 0);
    }
  }
  const hits = words.map(() => false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (fits(i, j) && best[i][j] === 1 + best[i + 1][j + words[i].length]) {
      hits[i] = true;
      j += words[i++].length;
    } else if (best[i][j] === best[i + 1][j]) i++;
    else j++;
  }
  return hits;
}

const negative = /^(no|not|never|nothing|nobody|nowhere|non|mai|niente|nessuno|neanche)$/;
const polarity = words => words.map((word, i) => negative.test(word) ? i + word : '').join('');
const targetTerms = new RegExp(tokens.source + '|[0-9]+', 'g');

// Only the target's Latin words have controls in the reader. Never return
// recognized text. 'uncertain' also covers extra speech after a whole line.
export function compareWords(lang, target, transcript) {
  const source = typeof target === 'string' ? target.match(targetTerms) || [] : [];
  const printable = (_, i) => !/^\d/.test(source[i]);
  const slots = source.filter(printable);
  const uncertain = {status:'uncertain', hits:slots.map(() => false)};
  if (!slots.length || source.length > 96 || !Object.hasOwn(numbers, lang) ||
      typeof transcript !== 'string' || transcript.length > 800) return uncertain;
  // A sound tag such as "[music]" is not evidence of the spoken word.
  if (/\[.*?\]|<.*?>/.test(transcript)) return uncertain;
  const input = clean(transcript).replace(/(\p{L})\s*'\s*(?=\p{L})/gu, "$1'");
  const speech = input.match(/\p{L}+(?:'\p{L}+)*|\p{N}+/gu) || [];
  if (!speech.length || speech.length > 128 || /[^\x00-\x7f]/.test(speech.join(''))) return uncertain;
  const expand = (word, i, list) => parts(lang, word, list[i + 1]);
  const words = source.map(clean).map(expand);
  const expected = words.flat(), heard = speech.flatMap(expand);
  if (expected.length === heard.length && expected.every((part, i) => part === heard[i])) {
    return {status:'all', hits:slots.map(() => true)};
  }
  if (polarity(expected) !== polarity(heard)) return uncertain;
  const hits = aligned(words, heard).filter(printable);
  return hits.some(Boolean) && !hits.every(Boolean) ? {status:'some', hits} : uncertain;
}
