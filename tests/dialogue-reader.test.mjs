import test from 'node:test';
import assert from 'node:assert/strict';
import { books, labels, parseStory, speakerAt } from '../dialogue-books.js';
import { silentTrack } from '../dialogue-player.js';
import { endSheet, guessNote, reader } from '../dialogue-view.js';
import { shelfOf } from '../dialogue-shelf.js';

const pages = Object.keys(labels).flatMap(lang => Object.keys(books[lang]).flatMap(id =>
  books[lang][id].pages.map((_, i) => parseStory([lang, id, String(i + 1)]))));
const plain = html => html.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>');

// Reads the markup of a line as a browser would: which text is on screen, and
// where the edge of a word's button is also a place to break the line.
function wrapping(html) {
  const open = [];
  let text = '', tokens = 0, loose = '';
  let edge = false;
  for (const [part, tag, name, attributes] of html.matchAll(/<(\/?[a-z]+)((?:\s[^>]*)?)>|[^<]+/g).map(m => [m[0], m[1], m[1]?.replace('/', ''), m[2]])) {
    if (tag?.startsWith('/')) {
      open.pop();
      if (name === 'button') edge = true;
      continue;
    }
    const glued = open.includes('dt-unit');
    if (tag) {
      if (name === 'button') {
        tokens++;
        if (/\S$/.test(text) && !glued) loose += text.at(-1);
        edge = false;
      }
      open.push(/class="([^"]*)"/.exec(attributes)?.[1] ?? name);
      continue;
    }
    if (edge && /^\S/.test(part) && !glued) loose += part[0];
    if (part) edge = false;
    text += part;
  }
  return {text:plain(text), tokens, loose};
}

test('a mark never starts a line of its own, and every word of the line stays a button', () => {
  for (const info of pages) {
    const {lang, id, book, page} = info;
    const scene = book.pages[page - 1];
    const lines = [...reader(info).matchAll(/<div class="dt-words"[^>]*>(.*?)<\/div>/gs)].map(m => m[1]);
    assert.equal(lines.length, 2);
    lines.forEach((html, slot) => {
      const where = [lang, id, page, slot].join('/');
      const {text, tokens, loose} = wrapping(html);
      assert.equal(text, scene.lines[slot][0], where);
      assert.equal(loose, '', where);
      const target = book.mixed ? scene.targets[slot]?.[0] ?? '' : scene.lines[slot][0];
      assert.equal(tokens, (target.match(/\p{Script=Latin}+(?:['’]\p{Script=Latin}+)*/gu) ?? []).length, where);
      assert.deepEqual([...html.matchAll(/data-word="(\d+)-(\d+)"/g)].map(m => [+m[1], +m[2]]),
        Array.from({length:tokens}, (_, i) => [slot, i]), where);
      // The phrase in a Hebrew line is one direction run, and it may wrap.
      if (book.mixed && target) {
        const run = html.match(/<bdi dir="ltr" lang="\w+">(.*)<\/bdi>/s);
        assert.equal(plain(run[1]), target, where);
        assert.doesNotMatch(html.replace(run[0], ''), /<bdi/, where);
      }
    });
  }
});

test('the loose mark check notices a mark outside its word', () => {
  assert.equal(wrapping('<button>spin</button>, <button>too</button>?').loose, ',?');
  assert.equal(wrapping('“<button>Hi</button>').loose, '“');
  assert.equal(wrapping('<span class="dt-unit"><button>spin</button>,</span> <button>too</button>').loose, '');
});

test('a silent performance lights the other part word by word and waits for hers', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  // A line schedules the next one, so time has to pass in small steps.
  const wait = ms => { for (let past = 0; past < ms; past += 20) t.mock.timers.tick(20); };
  const {lang, id, page, book} = parseStory(['en', 'runway', '1']);
  const words = slot => (book.pages[page - 1].lines[slot][0].match(/[a-z']+/gi) ?? []).length;
  const events = [];
  let resume, ended = 0;
  const start = options => silentTrack({lang, id, page, slots:[0, 1], pace:1,
    stage(slot, word, next) { events.push([slot, word]); resume = next; }, done:() => ended++, ...options});
  start();
  wait(20000);
  for (const slot of [0, 1]) {
    const lit = events.filter(([n, word]) => n === slot && word >= 0).map(([, word]) => word);
    assert.deepEqual(lit, Array.from({length:words(slot)}, (_, i) => i));
  }
  assert.ok(events.findIndex(([slot]) => slot === 1) > events.findLastIndex(([slot]) => slot === 0));
  assert.deepEqual(events.at(-1), [-1, undefined]);
  assert.equal(ended, 1);
  // Her own line has no clock. It ends when she says so.
  events.length = 0;
  start({role:1});
  wait(60000);
  assert.deepEqual(events.at(-1), [1, -1]);
  assert.equal(ended, 1);
  resume();
  assert.equal(ended, 2);
  // Leaving the page stops everything that was still to come.
  events.length = 0;
  const stop = start();
  wait(300);
  stop();
  const before = events.length;
  wait(20000);
  assert.equal(events.length, before);
  assert.equal(ended, 2);
});

test('a guess is answered with the line that character does say, or with the meaning', () => {
  for (const info of pages) {
    const {book, page} = info;
    const scene = book.pages[page - 1];
    for (const slot of [0, 1]) {
      const actor = speakerAt(scene, slot), other = 1 - actor;
      const wrong = plain(guessNote(info, slot, other)), right = plain(guessNote(info, slot, actor));
      assert.ok(wrong.startsWith('זאת לא השורה של ' + book.names[other]), wrong);
      assert.ok(wrong.includes(scene.lines[1 - slot][0]), wrong);
      assert.ok(wrong.endsWith('נסי שוב.'), wrong);
      // A character may call the other by name in the quoted line itself.
      const hint = wrong.replace(scene.lines[1 - slot][0], '');
      assert.ok(!hint.includes(book.names[actor]), 'The hint gives the answer away: ' + wrong);
      assert.ok(right.startsWith('נכון! זאת השורה של ' + book.names[actor]), right);
      if (!book.mixed) assert.ok(right.includes(scene.lines[slot][1]), right);
    }
  }
});

test('the end of a story leads to the same characters in the mail, to another story and back to the start', () => {
  for (const [lang, id] of [['en', 'runway'], ['it', 'balloon']]) {
    const last = books[lang][id].pages.length;
    const html = endSheet(parseStory([lang, id, String(last)]));
    const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(links, [`#dialogue/${lang}/express/${id}/${last}`,
      shelfOf(lang, {id, mode:books[lang][id].mixed ? 'mixed' : 'only'}), `#dialogue/${lang}/${id}/1`]);
  }
});
