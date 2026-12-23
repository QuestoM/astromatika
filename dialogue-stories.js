// A story opens on its own. This module holds what has arrived so far: the
// lines, the secrets and faces in the art, the timing of the recordings and
// the pronunciation clips. The shelf and the post office map work without any
// of it, so a story is only ever imported by openStory.
import { labels, library } from './dialogue-catalog.js';

export const books = {en:{},it:{}};
export const finds = {};
export const faces = {};
export const timings = {};
export const words = {en:{},it:{}};

const originals = {
  secrets:() => import('./dialogue-secrets.js'),
  cast:() => import('./dialogue-cast.js'),
  times:() => import('./dialogue-times.js'),
  words:[() => import('./dialogue-words.js')],
};
// A word is recorded once, with the first story that needed it. Every later
// story therefore opens the packs recorded before it as well.
const bilingual = {
  times:() => import('./dialogue-mixed-times.js'),
  words:[...originals.words, () => import('./dialogue-mixed-words.js')],
};
const sources = {
  runway:{...originals,en:() => import('./dialogue-runway-en.js'),it:() => import('./dialogue-runway-it.js')},
  midnight:{...originals,en:() => import('./dialogue-midnight-en.js'),it:() => import('./dialogue-midnight-it.js')},
  scoop:{...originals,en:() => import('./dialogue-scoop-en.js'),it:() => import('./dialogue-scoop-it.js')},
  radio:{...bilingual,both:() => import('./dialogue-radio.js'),
    secrets:() => import('./dialogue-radio-secrets.js'),cast:() => import('./dialogue-radio-cast.js')},
  balloon:{...bilingual,both:() => import('./dialogue-balloon.js'),
    secrets:() => import('./dialogue-balloon-secrets.js'),cast:() => import('./dialogue-balloon-cast.js')},
  frame:{both:() => import('./dialogue-frame.js'),
    secrets:() => import('./dialogue-frame-secrets.js'),cast:() => import('./dialogue-frame-cast.js'),
    times:() => import('./dialogue-frame-times.js'),
    words:[...bilingual.words, () => import('./dialogue-frame-words.js')]},
};

// Keep the Hebrew and the embedded expression in separate directional runs.
// Only Latin tokens participate in word tracking, even in a two-language take.
function bothEditions({id,he,names,chapters,terms,pages}) {
  return Object.fromEntries(Object.keys(labels).map(lang => [lang,{id,he,names,chapters,mixed:true,pages:pages.map(scene => {
    const targets = scene.lines.map(line => {
      const key = line.match(/\{(\w+)\}/)?.[1];
      return key ? [terms[key][lang][0],terms[key].tip,terms[key][lang][1]] : null;
    });
    const lines = scene.lines.map((line,i) => [
      line.replace(/\{\w+\}/,targets[i]?.[0]),'',targets[i]?.[2] || ''
    ]);
    return {...scene,lines,targets,phrase:targets.find(Boolean).slice(0,2)};
  })}]));
}

async function collect(lang,id) {
  const source = sources[id];
  const parts = [source.both || source[lang],source.secrets,source.cast,source.times,...source.words];
  const [text,secrets,cast,times,...packs] = (await Promise.all(parts.map(part => part()))).map(module => module.default);
  finds[id] = secrets[id] || secrets;
  faces[id] = cast[id] || cast;
  Object.assign(timings,times);
  for (const pack of packs) for (const key of Object.keys(words)) words[key] = {...pack[key],...words[key]};
  // The text comes last: a story with text has everything it needs.
  if (!source.both) books[lang][id] = text;
  else for (const [key,edition] of Object.entries(text.terms ? bothEditions(text) : text)) books[key][id] = edition;
}
export const storyReady = (lang,id) => Object.hasOwn(books[lang],id);
const opening = new Map();
export function openStory(lang,id) {
  if (storyReady(lang,id)) return Promise.resolve();
  const key = lang+'-'+id;
  if (!opening.has(key)) opening.set(key,collect(lang,id).finally(() => opening.delete(key)));
  return opening.get(key);
}
// Shown interest is enough to start. A failure is reported when she opens it.
export function expectStory(lang,id) {
  if (!navigator.connection?.saveData) openStory(lang,id).catch(() => {});
}

export const address = (lang,id,page) => ['#dialogue',lang,id,page].filter(Boolean).join('/');
export function parseStory([key,story,leaf]) {
  const lang = key === 'it' ? 'it' : 'en';
  const card = library.find(book => book.id === story);
  const id = card ? story : null;
  const page = card && /^[1-9]\d?$/.test(leaf) && +leaf <= card.pages ? +leaf : 1;
  return {lang,id,book:books[lang][id],page};
}

export const tokens = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;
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
  const plain = text => ' ' + (text.toLowerCase().match(tokens) || []).join(' ') + ' ';
  const phrase = plain(scene.phrase[0]);
  return scene.lines.findIndex(([line]) => plain(line).includes(phrase));
}
