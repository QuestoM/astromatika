import runway from './dialogue-runway-en.js';
import midnight from './dialogue-midnight-en.js';
import scoop from './dialogue-scoop-en.js';
import runwayIT from './dialogue-runway-it.js';
import midnightIT from './dialogue-midnight-it.js';
import scoopIT from './dialogue-scoop-it.js';
import {frame, frameIT} from './dialogue-frame.js';
import radio from './dialogue-radio.js';
import balloon from './dialogue-balloon.js';

export const books = {en:{frame,runway,midnight,scoop},it:{frame:frameIT,runway:runwayIT,midnight:midnightIT,scoop:scoopIT}};
import { labels } from './dialogue-catalog.js';
export { labels, image } from './dialogue-catalog.js';
export const covers = {frame:[3,9,'פנטזיה'],runway:[3,4,'קומדיה'],midnight:[2,1,'תעלומה'],scoop:[8,1,'הרפתקה']};
export const address = (lang,id,page) => ['#dialogue',lang,id,page].filter(Boolean).join('/');
export const tokens = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;

// Keep the Hebrew and the embedded expression in separate directional runs.
// Only Latin tokens participate in word tracking, even in a two-language take.
for (const story of [radio,balloon]) {
  const {id,he,title,hook,skill,names,chapters,cover,peek,genre,terms} = story;
  covers[id] = [cover,peek,genre];
  for (const lang of Object.keys(labels)) {
    const pages = story.pages.map(scene => {
      const targets = scene.lines.map(line => {
        const key = line.match(/\{(\w+)\}/)?.[1];
        return key ? [terms[key][lang][0],terms[key].tip,terms[key][lang][1]] : null;
      });
      const lines = scene.lines.map((line,i) => [
        line.replace(/\{\w+\}/,targets[i]?.[0]),'',targets[i]?.[2] || ''
      ]);
      return {...scene,lines,targets,phrase:targets.find(Boolean).slice(0,2)};
    });
    books[lang][id] = {id,he,title:title[lang],hook,skill,names,chapters,pages,mixed:true};
  }
}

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
  const words = text => ' ' + (text.toLowerCase().match(tokens) || []).join(' ') + ' ';
  const phrase = words(scene.phrase[0]);
  return scene.lines.findIndex(([line]) => words(line).includes(phrase));
}
