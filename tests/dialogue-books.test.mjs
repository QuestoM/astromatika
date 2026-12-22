import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { address, books, covers, image, invitations, labels, parseStory, phraseSlot, speakerAt, wordsFor } from '../dialogue-books.js';
import radio from '../dialogue-radio.js';
import balloon from '../dialogue-balloon.js';
import { faces, finds, sceneArt } from '../dialogue-find.js';
import { propIcon } from '../dialogue-props.js';
import { clip, dialogueTrack, segment } from '../dialogue-player.js';
import { indexSheet, reader } from '../dialogue-view.js';
import { shelf } from '../dialogue-shelf.js';
import frameTimes from '../dialogue-frame-times.js';
import frameWords from '../dialogue-frame-words.js';
import timings from '../dialogue-times.js';
import vocabulary from '../dialogue-words.js';
import mixedTimings from '../dialogue-mixed-times.js';
import mixedVocabulary from '../dialogue-mixed-words.js';

const languages = ['en', 'it'];
const originals = ['midnight', 'runway', 'scoop'];
const mixed = {radio, balloon};
const stories = ['frame', ...originals, ...Object.keys(mixed)].sort();
const pageCount = id => mixed[id] ? 48 : 18;
const root = new URL('../', import.meta.url);
const number = page => String(page).padStart(2, '0');
const key = word => word.toLowerCase().replaceAll('’', "'");
const wordsIn = s => s.match(/\p{Script=Latin}+(?:['’]\p{Script=Latin}+)*/gu) ?? [];

test('a blocked dialogue delegates to the shared first-gesture handler only while the page is current', async t => {
  const old = globalThis.cancelAnimationFrame;
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    if (old) globalThis.cancelAnimationFrame=old;
    else delete globalThis.cancelAnimationFrame;
  });
  const track = dialogueTrack({id:'frame', lang:'it', page:1, slots:[0,1], pace:1, stage:()=>{}});
  const audio = {play:()=>Promise.reject(new DOMException('Gesture required','NotAllowedError')), pause(){}};
  const events = [];
  const open = () => track(audio, () => events.push('done'), () => events.push('blocked'));
  const cancel = open();
  await Promise.resolve();
  cancel();
  assert.deepEqual(events,['blocked']);
  const leave = open();
  leave();
  await Promise.resolve();
  assert.deepEqual(events,['blocked']);
});

function tuple(value, length, where) {
  assert.ok(Array.isArray(value), where);
  assert.equal(value.length, length, where);
}

function text(value, where, alphabet = /[א-ת]/) {
  assert.match(value, alphabet, where);
  assert.equal(value, value.trim(), where);
  assert.doesNotMatch(value, /[<>\r\n]/, where);
}

test('the editions share covers, unique WebP panels and characters across the paginated shelves', () => {
  assert.deepEqual(Object.keys(books).sort(), languages);
  assert.deepEqual(Object.keys(covers).sort(), stories);
  assert.deepEqual(Object.keys(invitations).sort(), stories);
  for (const lang of languages) {
    text(labels[lang], lang);
    assert.deepEqual(Object.keys(books[lang]).sort(), stories);
    for (const bridge of [true, false]) {
      const expected = stories.filter(id => !!mixed[id] === bridge);
      const ids = [];
      for (let leaf = 1; leaf <= Math.ceil(expected.length / 4); leaf++) {
        const markup = shelf(lang, bridge, String(leaf));
        ids.push(...Array.from(markup.matchAll(/data-book="([\w-]+)"/g), m => m[1]));
        assert.equal(markup.includes('dt-pager'), expected.length > 4);
      }
      assert.deepEqual(ids.sort(), expected);
    }
  }
  const illustrations = new Set();
  for (const id of stories) {
    const [cover, peek, genre] = covers[id];
    text(genre, id);
    assert.notEqual(cover, peek);
    const {names, he, pages: panels} = books.en[id];
    assert.deepEqual(books.it[id].names, names);
    assert.equal(books.it[id].he, he);
    const {title, hook, skill} = invitations[id];
    assert.deepEqual(Object.keys(title), languages, id);
    for (const lang of languages) text(title[lang], lang + '-' + id, /\p{Script=Latin}/u);
    assert.notEqual(title.it, title.en);
    for (const line of [hook, skill]) text(line, id);
    for (const page of [cover, peek]) assert.ok(Number.isInteger(page) && panels[page - 1], id);
    for (const [i, panel] of panels.entries()) {
      assert.equal(books.it[id].pages[i].alt, panel.alt, id);
      const path = image(id, i + 1);
      assert.equal(path, `./assets/dialogue/${id}/${number(i + 1)}.webp`);
      const bytes = readFileSync(new URL(path, root));
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', path);
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, path);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path);
      // Face and discovery coordinates assume square art.
      const type = bytes.toString('ascii', 12, 16);
      assert.ok(['VP8 ', 'VP8L', 'VP8X'].includes(type), path);
      const [width, height] = type === 'VP8X'
        ? [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)]
        : type === 'VP8L'
          ? [1 + (bytes.readUInt32LE(21) & 0x3fff), 1 + ((bytes.readUInt32LE(21) >> 14) & 0x3fff)]
          : [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
      assert.equal(width, height, path);
      assert.ok(width >= 460, path);
      const digest = createHash('sha256').update(bytes).digest('hex');
      assert.ok(!illustrations.has(digest), 'Duplicate panel ' + path);
      illustrations.add(digest);
    }
  }
});

function checkGloss(line, where) {
  const [spoken,,hints] = line;
  // An independent token count catches a dropped accent or split apostrophe.
  const words = wordsIn(spoken);
  const entries = hints === '' ? [] : hints.split(';');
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

function checkLine(line, where) {
  tuple(line, 3, where);
  const [spoken, translation] = line;
  text(spoken, where, /\p{Script=Latin}/u);
  text(translation, where);
  assert.ok(spoken.length <= 42, where);
  assert.doesNotMatch(spoken, /[\dא-ת]/, where);
  checkGloss(line, where);
}

function checkMixedLine(scene, slot, template, terms, lang, where) {
  const line = scene.lines[slot];
  const tag = template.match(/\{(\w+)\}/);
  // A second placeholder, an unknown foreign word or a missing brace must fail.
  assert.doesNotMatch(template.replace(/\{\w+\}/, ''), /[{}\d\p{Script=Latin}]/u, where);
  text(line[0], where, /\p{L}/u);
  assert.ok(line[0].length <= 51, where);
  if (tag) {
    const term = terms[tag[1]];
    const [phrase, hints] = term[lang];
    assert.deepEqual(scene.targets[slot], [phrase, term.tip, hints], where);
    assert.deepEqual(line, [template.replace(tag[0], phrase), '', hints], where);
  } else {
    assert.equal(scene.targets[slot], null, where);
    assert.deepEqual(line, [template, '', ''], where);
  }
  checkGloss(line, where);
}

for (const [id, source] of Object.entries(mixed)) {
  test(id + ' uses every glossary entry and has six navigable chapters of eight pages', () => {
    tuple(source.chapters, 6, id);
    assert.equal(new Set(source.chapters).size, 6, id);
    tuple(source.pages, 48, id);
    const used = new Set();
    for (const [i, scene] of source.pages.entries()) {
      const script = scene.lines.join(' ');
      text(script, id + ' page ' + (i + 1));
      assert.doesNotMatch(script, /[א-ת]\{|\}[א-ת]/, script);
      const tags = [...script.matchAll(/\{(\w+)\}/g)];
      assert.ok(tags.length >= 1 && tags.length <= 2, script);
      for (const [, name] of tags) used.add(name);
    }
    assert.deepEqual(used, new Set(Object.keys(source.terms)));
    for (const [name, term] of Object.entries(source.terms)) {
      text(term.tip, id + ' ' + name);
      for (const lang of languages) {
        tuple(term[lang], 2, name);
        const [phrase] = term[lang];
        const parts = wordsIn(phrase);
        assert.ok(parts.length >= 1 && parts.length <= 3, phrase);
        assert.equal(parts.join(' '), phrase, name);
      }
    }
    for (const lang of languages) {
      const book = books[lang][id];
      assert.equal(book.mixed, true);
      assert.deepEqual(book.chapters, source.chapters);
      const jumps = [];
      for (const [i, name] of source.chapters.entries()) {
        text(name, id + ' chapter ' + i);
        const index = indexSheet({lang, id, book, page: 8 * i + 1});
        assert.ok(index.includes(name), name);
        const links = Array.from(index.matchAll(/data-jump="(\d+)"/g), m => Number(m[1]));
        tuple(links, 8, name);
        jumps.push(...links);
      }
      assert.deepEqual(jumps, Array.from({length: 48}, (_, i) => i + 1));
    }
  });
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
      text(book.he, edition);
      tuple(book.names, 2, edition);
      for (const name of book.names) text(name, edition);
      assert.notEqual(...book.names);
      tuple(book.pages, pageCount(id), edition);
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
        const source = mixed[id];
        if (source) {
          assert.equal(scene.reverse, source.pages[i].reverse, where);
          tuple(scene.targets, 2, where);
          assert.equal(phraseSlot(scene), scene.targets.findIndex(Boolean), where);
          assert.deepEqual(scene.phrase, scene.targets.find(Boolean).slice(0, 2), where);
        }
        for (const [slot, line] of scene.lines.entries()) {
          assert.equal(speakerAt(scene, slot), order[slot], where);
          const label = where + ' line ' + slot;
          if (source) checkMixedLine(scene, slot, source.pages[i].lines[slot], source.terms, lang, label);
          else checkLine(line, label);
        }
        const rendered = reader({lang, id, book, page});
        const buttons = Array.from(rendered.matchAll(/data-word="(\d+-\d+)"/g), m => m[1]);
        assert.deepEqual(buttons, scene.lines.flatMap((line, slot) =>
          wordsFor(line).map((_, index) => slot + '-' + index)), where);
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
  const seconds = bytes.readUInt32BE(info + 8) * 1152 / rate;
  assert.ok(Number.isFinite(seconds) && seconds > 0, path);
  return seconds;
}

function recording(lang, id, page, slot) {
  const path = `${id}/${lang}/${number(page)}-${slot}.mp3`;
  assert.equal(clip(lang, id, page, slot), './assets/dialogue/' + path);
  return path;
}

test('each scene has a spoken discovery and separate face targets linked to the correct actor', () => {
  assert.deepEqual(Object.keys(finds).sort(), stories);
  assert.deepEqual(Object.keys(faces).sort(), stories);
  const kinds = new Set(['peek', 'zoom', 'bounce', 'spin', 'spark', 'trail', 'sound', 'flutter']);
  const lines = {en: new Set(), it: new Set()};
  for (const id of stories) {
    tuple(finds[id], pageCount(id), id);
    tuple(faces[id], pageCount(id), id);
    for (const actor of [0, 1]) assert.ok(faces[id].some(cast => cast[actor]), id + ' actor ' + actor);
    for (const [i, find] of finds[id].entries()) {
      const page = i + 1, where = id + ' page ' + page;
      tuple(find, 7, where);
      const [x, y, kind, prop, en, it, he] = find;
      text(he, where);
      assert.ok(kinds.has(kind), where);
      // propIcon falls back to a spark for unknown IDs.
      if (prop !== 'spark') assert.notEqual(propIcon(prop), propIcon('spark'), where + ' ' + prop);
      const cast = faces[id][i];
      tuple(cast, 2, where);
      const points = [[x, y], ...cast.filter(pos => pos !== null)];
      for (const [j, point] of points.entries()) {
        tuple(point, 2, where);
        assert.ok(point.every(n => Number.isFinite(n) && n >= 5 && n <= 95), where);
        for (const [a, b] of points.slice(0, j)) {
          assert.ok(Math.hypot(point[0] - a, point[1] - b) >= 13, where + ' overlapping targets');
        }
      }
      for (const [lang, phrase] of Object.entries({en, it})) {
        text(phrase, where, /\p{Script=Latin}/u);
        assert.ok(wordsIn(phrase).length <= 5, phrase);
        assert.ok(!lines[lang].has(phrase), where + ' repeated discovery ' + phrase);
        lines[lang].add(phrase);
        duration(recording(lang, id, page, 'spot'));
        const book = books[lang][id], scene = book.pages[i];
        const html = sceneArt({lang, id, book, page});
        assert.ok(html.includes(phrase) && html.includes(he) && html.includes(propIcon(prop)), where);
        assert.ok(html.includes('data-find') && !html.includes('undefined'), where);
        assert.ok(html.includes('--x:' + x + '%') && html.includes('--y:' + y + '%'), where);
        const actors = Array.from(html.matchAll(/<button\b[^>]*\bdata-line="\d+"[^>]*>/g), m => m[0]);
        assert.equal(actors.length, points.length - 1, where);
        for (const [actor, position] of cast.entries()) {
          if (position === null) continue;
          const slot = scene.reverse ? 1 - actor : actor;
          const button = actors.find(b => b.includes('data-line="' + slot + '"'));
          assert.ok(button?.includes(book.names[actor]), where + ' actor ' + actor);
          assert.ok(button.includes('left:' + position[0] + '%') && button.includes('top:' + position[1] + '%'), where);
        }
      }
    }
  }
});

test('the two voices follow the first and last strips, leaving the middle beat to the reader', () => {
  for (const [i, scene] of books.en.frame.pages.entries()) {
    const strip = ([, y]) => Math.floor(3 * y / 100);
    assert.equal(strip(faces.frame[i][speakerAt(scene, 0)]), 0);
    assert.equal(strip(finds.frame[i]), 1);
    assert.equal(strip(faces.frame[i][speakerAt(scene, 1)]), 2);
    assert.equal(scene.reverse, books.it.frame.pages[i].reverse);
  }
});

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
    test(edition + ' has a recording per line and an ordered highlight per clickable word', () => {
      const timeline = (mixed[id] ? mixedTimings : id === 'frame' ? frameTimes : timings)[edition];
      tuple(timeline, pageCount(id), edition);
      for (const [i, scene] of books[lang][id].pages.entries()) {
        tuple(timeline[i], 2, edition + ' page ' + (i + 1));
        for (const [slot, line] of scene.lines.entries()) {
          const path = recording(lang, id, i + 1, slot);
          const ranges = timeline[i][slot];
          tuple(ranges, wordsFor(line).length, path);
          checkIntervals(ranges, path);
        }
      }
    });
  }

  test(lang + ' has a playable pronunciation for each distinct word and embedded expression', () => {
    const expected = new Set();
    for (const id of originals) {
      for (const scene of books[lang][id].pages) {
        for (const line of scene.lines) {
          for (const {word} of wordsFor(line)) expected.add(key(word));
        }
      }
    }
    assert.deepEqual(new Set(Object.keys(vocabulary[lang])), expected);
    const additions = new Set();
    for (const {terms} of Object.values(mixed)) {
      for (const term of Object.values(terms)) {
        const [phrase] = term[lang];
        for (const word of [phrase, ...wordsIn(phrase)]) {
          if (!expected.has(key(word))) additions.add(key(word));
        }
      }
    }
    assert.deepEqual(new Set(Object.keys(mixedVocabulary[lang])), additions);
    const newWords = new Set();
    for (const scene of books[lang].frame.pages) {
      for (const line of scene.lines) for (const {word} of wordsFor(line)) {
        if (!expected.has(key(word)) && !additions.has(key(word))) newWords.add(key(word));
      }
    }
    assert.deepEqual(new Set(Object.keys(frameWords[lang])), newWords);
    const clips = {...vocabulary[lang], ...mixedVocabulary[lang], ...frameWords[lang]};
    const packs = new Map();
    for (const [word, entry] of Object.entries(clips)) {
      tuple(entry, 3, word);
      const [pack, start, end] = entry;
      const prefix = word.includes(' ') ? '-p' : '-';
      assert.match(pack, new RegExp('^' + lang + prefix + '[0-9]+$'), word);
      assert.deepEqual(segment(lang, word.toUpperCase().replaceAll("'", '’')),
        ['./assets/dialogue/words/' + pack + '.mp3', start, end], word);
      if (!packs.has(pack)) packs.set(pack, []);
      packs.get(pack).push([start, end]);
    }
    for (const [pack, ranges] of packs) {
      checkIntervals(ranges.sort(([a], [b]) => a - b), 'words/' + pack + '.mp3');
    }
  });
}

test('recording a new pronunciation batch preserves the word order of every released pack', async () => {
  const { dialoguePlans } = await import('../scripts/dialogue-voices.mjs');
  const { mixedLexPlans } = await import('../scripts/dialogue-mixed-lex.mjs');
  const { lex } = dialoguePlans();
  const scripts = {...lex, ...mixedLexPlans()};
  const packs = new Map();
  for (const lang of languages) {
    const all = {...vocabulary[lang], ...mixedVocabulary[lang], ...frameWords[lang]};
    for (const [word, [pack, start]] of Object.entries(all)) {
      if (!packs.has(pack)) packs.set(pack, []);
      packs.get(pack).push({word, start});
    }
  }
  assert.deepEqual(Object.keys(scripts).sort(), [...packs.keys()].sort());
  for (const [pack, items] of packs) {
    assert.deepEqual(scripts[pack].words, items.sort((a, b) => a.start - b.start).map(i => i.word), pack);
  }
});

test('the language map, shelves, page counts and deployed API agree on each edition', async () => {
  const {library} = await import('../dialogue-catalog.js');
  const {default:limits} = await import('../api/src/dialogue-limits.js');
  const expected = {};
  for (const lang of Object.keys(labels)) {
    assert.deepEqual(library.map(b=>b.id).sort(), Object.keys(books[lang]).sort());
    for (const {id,he,mode,pages,cover} of library) {
      const book = books[lang][id];
      assert.equal(book.he, he);
      assert.equal(covers[id][0], cover);
      assert.equal(book.pages.length, pages);
      assert.equal(mode,book.mixed?'mixed':'only');
      expected[lang+'-'+id] = pages;
    }
  }
  assert.deepEqual(limits,expected,'Run node scripts/dialogue-limits.mjs after adding or resizing a book');
});
