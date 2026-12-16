// Print a text-only recording manifest with node scripts/dialogue-voices.mjs [voices|lex].
// After dialogue edits, compare both manifests to the recorded takes. Check changed
// line and word boundaries by ear before updating dialogue-times.js and dialogue-words.js.
import { pathToFileURL } from 'node:url';
import { books, speakerAt, tokens } from '../dialogue-books.js';
import { recordingPlan } from './voice-profiles.mjs';

// Public voice IDs follow the order of the two names in each book.
const cast = {
  en: {
    scoop: ['J0KADMibqki6Kui5EyUc', 'gwrS2WAgS7ryu6j7RpXm'],
    midnight: ['ufIE5LzEQaxC6o6nZyLw', '1riC9LCgsmhq4ZULTvAz'],
    runway: ['cgSgspJ2msm6clMCkdW9', 'xJRXl2nYduTd7GdX8s7Q'],
  },
  it: {
    runway: ['7gpyIxKR4btmRCm20etG', 'yFIyzPMCVx0YH40nkloP'],
    midnight: ['cmjxtmyMzJGqCU2an31y', 'EUB39iBkSWvtMTIGWmNE'],
    scoop: ['apHgRpkNENwMHJ2Ehz7x', 'MBnHDE3TKID0G7FEqhb6'],
  },
};
const directions = {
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

    // The word recordings use first occurrence in this order, distributed
    // round-robin over takes of up to 47 words. Changing it shifts the timestamps.
    const unique = new Set();
    for (const id of ['runway', 'scoop', 'midnight']) {
      for (const {lines} of books[lang][id].pages) {
        for (const [line] of lines) {
          for (const [word] of line.matchAll(tokens)) unique.add(word.toLowerCase().replaceAll('’', "'"));
        }
      }
    }
    const count = Math.ceil(unique.size / 47);
    const batches = Array.from({length: count}, () => []);
    [...unique].forEach((word, i) => batches[i % count].push(word));
    batches.forEach((words, i) => {
      const parts = words.map(word => word[0].toUpperCase() + word.slice(1) + '.');
      const synthesis = take(parts, diction[lang], actors.runway[0]);
      lex[lang + '-' + i] = {synthesis, words};
    });
  }
  return {voices, lex};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plans = dialoguePlans();
  const group = process.argv[2];
  if (group && !Object.hasOwn(plans, group)) throw new Error('Expected voices or lex');
  process.stdout.write(JSON.stringify(group ? plans[group] : plans, null, 2));
}
