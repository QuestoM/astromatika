// Print a text-only recording manifest with node scripts/dialogue-voices.mjs [voices|lex].
// After dialogue edits, compare both manifests to the recorded takes. Check changed
// line and word boundaries by ear before updating dialogue-times.js and dialogue-words.js.
import { pathToFileURL } from 'node:url';
import { books, speakerAt, tokens } from '../dialogue-books.js';
import mixedWords from '../dialogue-mixed-words.js';
import { recordingPlan } from './voice-profiles.mjs';

// Public voice IDs follow the order of the two names in each book.
const cast = {
  en: {
    frame: ['ufIE5LzEQaxC6o6nZyLw', 'xJRXl2nYduTd7GdX8s7Q'],
    scoop: ['J0KADMibqki6Kui5EyUc', 'gwrS2WAgS7ryu6j7RpXm'],
    midnight: ['ufIE5LzEQaxC6o6nZyLw', '1riC9LCgsmhq4ZULTvAz'],
    runway: ['cgSgspJ2msm6clMCkdW9', 'xJRXl2nYduTd7GdX8s7Q'],
  },
  it: {
    frame: ['apHgRpkNENwMHJ2Ehz7x', 'cmjxtmyMzJGqCU2an31y'],
    runway: ['7gpyIxKR4btmRCm20etG', 'yFIyzPMCVx0YH40nkloP'],
    midnight: ['cmjxtmyMzJGqCU2an31y', 'EUB39iBkSWvtMTIGWmNE'],
    scoop: ['apHgRpkNENwMHJ2Ehz7x', 'MBnHDE3TKID0G7FEqhb6'],
  },
};
const directions = {
  frame: ['curious', 'with dry humor'],
  runway: ['playfully', 'brightly'],
  midnight: ['curious', 'with dry humor'],
  scoop: ['excited', 'warmly'],
};
const diction = {en: 'clearly in American English', it: 'clearly in Italian'};

function take(parts, direction, voice_id) {
  const text = parts.join('\n[long pause]\n');
  const {synthesis} = recordingPlan({speaker: 'pip', text}, direction);
  return {...synthesis, voice_id};
}

export function dialoguePlans() {
  const voices = {}, lex = {};
  for (const [lang, actors] of Object.entries(cast)) {
    for (const [id, pair] of Object.entries(actors)) {
      const {pages} = books[lang][id];
      pair.forEach((voice, speaker) => {
        const lines = pages.map((scene, i) => {
          const slot = scene.lines.findIndex((_, index) => speakerAt(scene, index) === speaker);
          return {page: i + 1, slot, text: scene.lines[slot][0]};
        });
        const synthesis = take(lines.map(line => line.text), directions[id][speaker], voice);
        voices[[lang, id, speaker].join('-')] = {lines, synthesis};
      });
    }

    // Keep released packs stable. New books append batches containing only
    // previously unheard words, excluding the mixed-language packs as well.
    const recorded = new Set();
    function addBatch(ids, start, size) {
      const unique = new Set();
      for (const id of ids) {
        for (const {lines} of books[lang][id].pages) {
          for (const [line] of lines) {
            for (const [token] of line.matchAll(tokens)) {
              const word = token.toLowerCase().replaceAll('’', "'");
              if (!recorded.has(word)) unique.add(word);
            }
          }
        }
      }
      const count = Math.ceil(unique.size / size);
      const batches = Array.from({length: count}, () => []);
      [...unique].forEach((word, i) => {
        batches[i % count].push(word);
        recorded.add(word);
      });
      batches.forEach((words, i) => {
        const parts = words.map(word => word[0].toUpperCase() + word.slice(1) + '.');
        const synthesis = take(parts, diction[lang], actors.runway[0]);
        const key = lang + '-' + (start + i);
        if (lex[key] || Object.values(mixedWords[lang]).some(([pack]) => pack === key)) {
          throw new Error('Word pack already in use ' + key);
        }
        lex[key] = {synthesis, words};
      });
    }
    addBatch(['runway', 'scoop', 'midnight'], 0, 47);
    Object.keys(mixedWords[lang]).forEach(word => recorded.add(word));
    addBatch(['frame'], 7, 45);
  }
  return {voices, lex};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plans = dialoguePlans();
  const group = process.argv[2];
  if (group && !Object.hasOwn(plans, group)) throw new Error('Expected voices or lex');
  process.stdout.write(JSON.stringify(group ? plans[group] : plans, null, 2));
}
