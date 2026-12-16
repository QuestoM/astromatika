import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { address, books, covers, image, labels, parseStory, phraseSlot, speakerAt, wordsFor } from '../dialogue-books.js';
import timings from '../dialogue-times.js';
import vocabulary from '../dialogue-words.js';

const languages = ['en', 'it'];
const stories = ['midnight', 'runway', 'scoop'];
const pages = 18;
const root = new URL('../', import.meta.url);
const number = page => String(page).padStart(2, '0');
const key = word => word.toLowerCase().replaceAll('’', "'");

function tuple(value, length, where) {
  assert.ok(Array.isArray(value), where);
  assert.equal(value.length, length, where);
}

function text(value, where, alphabet = /[א-ת]/) {
  assert.match(value, alphabet, where);
  assert.equal(value, value.trim(), where);
  assert.doesNotMatch(value, /[<>\r\n]/, where);
}

test('the six editions share covers, unique WebP panels and characters', () => {
  assert.deepEqual(Object.keys(books).sort(), languages);
  for (const lang of languages) {
    text(labels[lang], lang);
    assert.deepEqual(Object.keys(books[lang]).sort(), stories);
  }
  const illustrations = new Set();
  for (const id of stories) {
    const [cover, peek, genre] = covers[id];
    text(genre, id);
    assert.notEqual(cover, peek);
    const {names, he, pages: panels} = books.en[id];
    assert.deepEqual(books.it[id].names, names);
    assert.equal(books.it[id].he, he);
    assert.notEqual(books.it[id].title, books.en[id].title);
    for (const page of [cover, peek]) assert.ok(Number.isInteger(page) && panels[page - 1], id);
    for (const [i, panel] of panels.entries()) {
      assert.equal(books.it[id].pages[i].alt, panel.alt, id);
      const path = image(id, i + 1);
      assert.equal(path, `./assets/dialogue/${id}/${number(i + 1)}.webp`);
      const bytes = readFileSync(new URL(path, root));
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', path);
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, path);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path);
      const digest = createHash('sha256').update(bytes).digest('hex');
      assert.ok(!illustrations.has(digest), 'Duplicate panel ' + path);
      illustrations.add(digest);
    }
  }
});

function checkLine(line, where) {
  tuple(line, 3, where);
  const [spoken, translation, hints] = line;
  text(spoken, where, /\p{Script=Latin}/u);
  text(translation, where);
  assert.ok(spoken.length <= 42, where);
  // An independent token count catches a dropped accent or split apostrophe.
  const words = spoken.match(/\p{Script=Latin}+(?:['’]\p{Script=Latin}+)*/gu);
  assert.doesNotMatch(spoken, /[\dא-ת]/, where);
  const entries = hints.split(';');
  tuple(entries, words.length, where);
  const expected = words.map((word, i) => {
    const label = where + ' ' + word;
    const pair = entries[i].split('|');
    tuple(pair, 2, label);
    const [sound, meaning] = pair;
    text(sound, label);
    assert.doesNotMatch(sound, /[\p{Script=Latin}\d]/u, label);
    text(meaning, label);
    // Shuruk (וּ) also counts as a vowel, e.g. יוּ for "you".
    assert.match(sound, /[\u05b0-\u05bb\u05c7]|וּ/, label);
    return {word, sound, meaning};
  });
  assert.deepEqual(wordsFor(line), expected, where);
}

test('phrase playback distinguishes complete words from word endings and contractions', () => {
  const slot = (first, second, phrase) => phraseSlot({lines: [[first], [second]], phrase: [phrase]});
  assert.equal(slot('Your show.', 'Our show.', 'our show'), 1);
  assert.equal(slot("Dov'è la luna?", 'È qui!', 'È'), 1);
  assert.equal(slot("Dov'è la luna?", 'È qui!', "Dov'è"), 0);
});

for (const lang of languages) {
  for (const id of stories) {
    const book = books[lang][id];
    const edition = lang + '-' + id;
    test(edition + ' opens every page with two speakers, word guides and a phrase from the right line', () => {
      assert.equal(book.id, id);
      text(book.title, edition, /\p{Script=Latin}/u);
      for (const field of ['he', 'hook', 'skill']) text(book[field], edition + ' ' + field);
      tuple(book.names, 2, edition);
      for (const name of book.names) text(name, edition);
      assert.notEqual(...book.names);
      tuple(book.pages, pages, edition);
      for (const [i, scene] of book.pages.entries()) {
        const page = i + 1;
        const where = edition + ' page ' + page;
        const route = address(lang, id, page);
        assert.equal(route, `#dialogue/${lang}/${id}/${page}`);
        assert.deepEqual(parseStory(route.split('/').slice(1)), {lang, id, book, page}, where);
        text(scene.alt, where);
        tuple(scene.lines, 2, where);
        if (scene.reverse !== undefined) assert.equal(typeof scene.reverse, 'boolean', where);
        const order = books.en[id].pages[i].reverse ? [1, 0] : [0, 1];
        for (const [slot, line] of scene.lines.entries()) {
          assert.equal(speakerAt(scene, slot), order[slot], where);
          checkLine(line, where + ' line ' + slot);
        }
        tuple(scene.phrase, 2, where);
        const [phrase, explanation] = scene.phrase;
        text(phrase, where, /\p{Script=Latin}/u);
        text(explanation, where);
        const slot = phraseSlot(scene);
        assert.ok(slot === 0 || slot === 1, where);
        // "our show" must not play the line containing "your show".
        const spoken = scene.lines[slot][0];
        const start = spoken.indexOf(phrase);
        assert.notEqual(start, -1, where);
        assert.doesNotMatch(spoken.slice(0, start), /[\p{L}'’]$/u, where + ' ' + phrase);
        assert.doesNotMatch(spoken.slice(start + phrase.length), /^[\p{L}'’]/u, where + ' ' + phrase);
      }
    });
  }
}

// The generated MP3 files carry MPEG-1 Layer III Info/Xing frame and byte counts.
// Read those locally so that checking all excerpts needs no external media tools.
function duration(path) {
  const bytes = readFileSync(new URL('./assets/dialogue/' + path, root));
  const start = bytes.toString('ascii', 0, 3) === 'ID3'
    ? 10 + bytes.subarray(6, 10).reduce((n, b) => n * 128 + b, 0) : 0;
  assert.equal(bytes.readUInt16BE(start) & 0xfffe, 0xfffa, path);
  const rate = [44100, 48000, 32000][(bytes[start + 2] >> 2) & 3];
  const mono = (bytes[start + 3] >> 6) === 3;
  const info = start + 4 + (mono ? 17 : 32);
  assert.match(bytes.toString('ascii', info, info + 4), /^(Info|Xing)$/, path);
  assert.equal(bytes.readUInt32BE(info + 4) & 3, 3, path);
  assert.equal(bytes.readUInt32BE(info + 12), bytes.length - start, path);
  return bytes.readUInt32BE(info + 8) * 1152 / rate;
}

function checkIntervals(ranges, path) {
  const seconds = duration(path);
  let previousEnd = 0;
  for (const [i, range] of ranges.entries()) {
    const where = path + ' interval ' + i;
    tuple(range, 2, where);
    const [start, end] = range;
    assert.ok(Number.isFinite(start) && Number.isFinite(end), where);
    assert.ok(previousEnd <= start && start < end && end <= seconds, where);
    previousEnd = end;
  }
}

for (const lang of languages) {
  for (const id of stories) {
    const edition = lang + '-' + id;
    test(edition + ' has a complete recording and one ordered highlight per spoken word', () => {
      const timeline = timings[edition];
      tuple(timeline, pages, edition);
      for (const [i, scene] of books[lang][id].pages.entries()) {
        tuple(timeline[i], 2, edition + ' page ' + (i + 1));
        for (const [slot, line] of scene.lines.entries()) {
          const path = `${id}/${lang}/${number(i + 1)}-${slot}.mp3`;
          const ranges = timeline[i][slot];
          tuple(ranges, wordsFor(line).length, path);
          checkIntervals(ranges, path);
        }
      }
    });
  }

  test(lang + ' has one playable, non-overlapping pronunciation per distinct word', () => {
    const expected = new Set();
    for (const id of stories) {
      for (const scene of books[lang][id].pages) {
        for (const line of scene.lines) {
          for (const {word} of wordsFor(line)) expected.add(key(word));
        }
      }
    }
    const clips = vocabulary[lang];
    assert.deepEqual(new Set(Object.keys(clips)), expected);
    const packs = new Map();
    for (const [word, clip] of Object.entries(clips)) {
      tuple(clip, 3, word);
      const [pack, start, end] = clip;
      assert.match(pack, new RegExp('^' + lang + '-[0-9]+$'), word);
      if (!packs.has(pack)) packs.set(pack, []);
      packs.get(pack).push([start, end]);
    }
    for (const [pack, ranges] of packs) {
      checkIntervals(ranges.sort(([a], [b]) => a - b), 'words/' + pack + '.mp3');
    }
  });
}
