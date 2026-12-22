import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { labels, library } from '../dialogue-catalog.js';

const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
const names = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);
// Everything that arrives together with a module, before anyone chooses again.
async function together(entry) {
  const seen = new Set();
  const visit = async name => {
    if (seen.has(name)) return;
    seen.add(name);
    const text = await read(name);
    for (const next of names(text, /(?:^|\n)\s*(?:import|export)[^;'"()]*?['"]\.\/([\w-]+\.js)['"]/g)) await visit(next);
  };
  await visit(entry);
  return seen;
}
const storyFiles = /^dialogue-(?:runway|midnight|scoop|frame|radio|balloon|secrets|cast|times|words|mixed)(?:-|\.js)/;

test('the shelf, the reader, the mail and the studio open without any story text or word table', async () => {
  for (const entry of ['dialogue-room.js', 'dialogue-reader.js', 'dialogue-express.js', 'dialogue-studio.js']) {
    const files = [...await together(entry)];
    assert.ok(files.includes('dialogue-stories.js'), entry);
    assert.deepEqual(files.filter(name => storyFiles.test(name) || name === 'dialogue-books.js'), [], entry);
  }
  const shelf = await together('dialogue-room.js');
  for (const later of ['dialogue-reader.js', 'dialogue-express.js', 'dialogue-studio.js', 'dialogue-view.js', 'dialogue-props.js'])
    assert.equal(shelf.has(later), false, 'The shelf waits for ' + later);
  let weight = 0;
  for (const name of shelf) weight += Buffer.byteLength(await read(name));
  assert.ok(weight < 45_000, 'The shelf waits for ' + weight + ' bytes of source');
});

test('each story opened alone brings its lines, faces, secrets, timings and every pronunciation', async () => {
  for (const {id, pages} of library) for (const lang of Object.keys(labels)) {
    const room = await import('../dialogue-stories.js?alone=' + lang + '-' + id);
    const info = () => room.parseStory([lang, id, String(pages)]);
    assert.equal(room.storyReady(lang, id), false);
    // The address is understood before the story is here.
    assert.deepEqual(info(), {lang, id, book:undefined, page:pages});
    const first = room.openStory(lang, id);
    assert.equal(room.openStory(lang, id), first, 'The same story was requested twice');
    await first;
    assert.equal(room.storyReady(lang, id), true);
    const {book} = info();
    assert.equal(book.pages.length, pages);
    assert.deepEqual(Object.keys(room.books[lang]), [id], 'Another story came along');
    assert.equal(room.finds[id].length, pages);
    assert.equal(room.faces[id].length, pages);
    assert.equal(room.timings[lang + '-' + id].length, pages);
    for (const scene of book.pages) for (const line of scene.lines)
      for (const {word} of room.wordsFor(line))
        assert.equal(room.words[lang][word.toLowerCase().replaceAll('’', "'")]?.length, 3, lang + '-' + id + ' ' + word);
  }
});

test('unknown stories and pages lead to the shelf or the first page', async () => {
  const {parseStory} = await import('../dialogue-stories.js');
  assert.deepEqual(parseStory(['xx', 'toString', '3']), {lang:'en', id:null, book:undefined, page:1});
  assert.equal(parseStory(['it', 'mixed']).id, null);
  assert.equal(parseStory(['it', 'runway']).page, 1);
  for (const leaf of ['0', '19', '1e1', '-2', '03', 'last']) assert.equal(parseStory(['it', 'runway', leaf]).page, 1, leaf);
  assert.equal(parseStory(['it', 'radio', '48']).page, 48);
});
