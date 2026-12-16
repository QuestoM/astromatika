// Print the supplemental pronunciation manifest with node scripts/dialogue-mixed-lex.mjs.
// Keep the original word packs intact. Record each expression in one breath.
// For the English solo clips, cut "live" from "We're live" and the verb "close"
// from "Close your eyes" so the pronunciation matches the story.
import { pathToFileURL } from 'node:url';
import radio from '../dialogue-radio.js';
import balloon from '../dialogue-balloon.js';
import { tokens } from '../dialogue-books.js';
import vocabulary from '../dialogue-words.js';
import { recordingPlan } from './voice-profiles.mjs';

// Match the two pronunciation voices in dialogue-voices.mjs.
const readers = {
  en: ['cgSgspJ2msm6clMCkdW9', 'clearly in American English'],
  it: ['7gpyIxKR4btmRCm20etG', 'clearly in Italian'],
};

function addTakes(plans, lang, entries, phrases) {
  const [voice_id, direction] = readers[lang];
  const count = Math.ceil(entries.size / (phrases ? 24 : 40));
  const batches = Array.from({length: count}, () => []);
  [...entries.keys()].forEach((key, i) => batches[i % count].push(key));
  batches.forEach((words, i) => {
    const pack = lang + '-' + (phrases ? 'p' + i : 6 + i);
    const text = words.map(key => entries.get(key) + '.').join('\n[long pause]\n');
    const {synthesis} = recordingPlan({speaker: 'pip', text}, direction);
    plans[pack] = {synthesis: {...synthesis, voice_id}, words};
  });
}

export function mixedLexPlans() {
  const plans = {};
  for (const lang of Object.keys(readers)) {
    const words = new Map(), phrases = new Map();
    function include(entries, text) {
      const key = text.toLowerCase().replaceAll('’', "'");
      if (!Object.hasOwn(vocabulary[lang], key) && !entries.has(key)) {
        entries.set(key, text[0].toUpperCase() + text.slice(1));
      }
    }
    for (const book of [radio, balloon]) {
      for (const [id, term] of Object.entries(book.terms)) {
        const [text] = term[lang];
        const parts = text.match(tokens);
        if (!parts || parts.join(' ') !== text) throw new Error(`Invalid term ${book.id}/${id}/${lang}`);
        for (const word of parts) include(words, word);
        if (parts.length > 1) include(phrases, text);
      }
    }
    addTakes(plans, lang, words, false);
    addTakes(plans, lang, phrases, true);
  }
  return plans;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(JSON.stringify(mixedLexPlans(), null, 2));
}
