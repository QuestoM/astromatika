import runway from './dialogue-runway-en.js';
import midnight from './dialogue-midnight-en.js';
import scoop from './dialogue-scoop-en.js';
import runwayIT from './dialogue-runway-it.js';
import midnightIT from './dialogue-midnight-it.js';
import scoopIT from './dialogue-scoop-it.js';

export const books = {en:{runway,midnight,scoop},it:{runway:runwayIT,midnight:midnightIT,scoop:scoopIT}};
export const labels = {en:'אנגלית', it:'איטלקית'};
export const covers = {runway:[3,4,'קומדיה'],midnight:[2,1,'תעלומה'],scoop:[8,1,'הרפתקה']};
export const image = (id,n) => `./assets/dialogue/${id}/${String(n).padStart(2,'0')}.webp`;
export const address = (lang,id,page) => ['#dialogue',lang,id,page].filter(Boolean).join('/');
export const tokens = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;

export function parseStory([key,story,leaf]) {
  const lang = key === 'it' ? 'it' : 'en';
  const id = Object.hasOwn(books[lang],story) ? story : null;
  const book = books[lang][id];
  const page = book && /^[1-9]\d?$/.test(leaf) && +leaf <= book.pages.length ? +leaf : 1;
  return {lang,id,book,page};
}

// A gloss belongs to one occurrence. "Left" at a fork and "left" at the
// ice cream counter have different meanings, even in the same recording.
export function wordsFor([line,,gloss]) {
  const hints = gloss.split(';');
  return Array.from(line.matchAll(tokens), ([word],i) => {
    const [sound,meaning] = hints[i].split('|');
    return {word, sound, meaning};
  });
}
export const speakerAt = (scene,slot) => scene.reverse ? 1-slot : slot;
export function phraseSlot(scene) {
  // Token boundaries distinguish "our show" from "your show" and preserve
  // apostrophes inside contractions, even when the letter after them is è.
  const words = text => ' ' + text.toLowerCase().match(tokens).join(' ') + ' ';
  const phrase = words(scene.phrase[0]);
  return scene.lines.findIndex(([line]) => words(line).includes(phrase));
}
