import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { areas, gameHref, gamesIn, tracks } from '../catalog.js';
import { MORSE } from '../morse.js';

const root = new URL('../', import.meta.url);

test('the shipped learner UI has no hard-coded off-site navigation', () => {
  // Source metadata and media URLs may be external. Check destinations only.
  // The viewport suite also checks resolved links after rendering.
  const external = /(?:\bhref\s*[:=]\s*|\bsetAttribute\(\s*['"]href['"]\s*,\s*|\bwindow\.open\(\s*)['"`]?\s*(?:https?:)?\/\//i;
  const offenders = [];
  for (const name of readdirSync(root).filter(file => /\.(?:js|html)$/.test(file))) {
    const lines = readFileSync(new URL(name, root), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (external.test(line)) offenders.push(name + ':' + (index + 1));
    });
  }
  assert.deepEqual(offenders, []);
});

test('shipped raster artwork is encoded as WebP or JPEG', () => {
  const assets = readdirSync(new URL('assets/', root), { recursive: true }).map(path => 'assets/' + path);
  const entries = readdirSync(root).filter(name => /\.(?:html|js|css)$/i.test(name));

  // Not artwork on a page: iOS reads this one file by itself when the academy
  // is added to the home screen, and Apple documents PNG as its format.
  const homeScreenIcon = 'assets/app/apple-touch-icon.png';
  function checkRaster(format, bytes, name) {
    if (name === homeScreenIcon) {
      assert.equal(bytes.toString('latin1', 1, 4), 'PNG', name);
      assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [180, 180], name);
      assert.ok(![4, 6].includes(bytes[25]), 'iOS paints transparent corners black');
    } else if (format === 'webp') {
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', name);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', name);
    } else {
      assert.ok(format === 'jpg' || format === 'jpeg', 'Expected WebP or JPEG artwork: ' + name);
      assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff], name);
    }
  }

  for (const name of [...entries, ...assets]) {
    const format = extname(name).slice(1).toLowerCase();
    if (/^(?:webp|jpe?g|png|apng|gif|avif|bmp|tiff?|ico)$/.test(format)) {
      checkRaster(format, readFileSync(new URL(name, root)), name);
    } else if (/^(?:html|js|css|svg)$/.test(format)) {
      const source = readFileSync(new URL(name, root), 'utf8');
      for (const [, mime, payload] of source.matchAll(/data:image\/([\w.+-]+);base64,([a-z\d+/=]+)/gi)) {
        if (mime !== 'svg+xml') checkRaster(mime.toLowerCase(), Buffer.from(payload, 'base64'), name);
      }
    }
  }
});

function assertSiblingIds(items) {
  assert.equal(new Set(items.map((item) => item.id)).size, items.length);
  for (const item of items) assert.match(item.id, /^[a-z][a-z0-9-]*$/);
}

test('area, subject and topic links are unambiguous and every game has artwork and an entry point', () => {
  assertSiblingIds(areas);
  for (const area of areas) {
    assert.ok(existsSync(new URL('assets/' + area.art, root)), area.art);
    assertSiblingIds(area.subjects);
    for (const subject of area.subjects) {
      assertSiblingIds(subject.topics);
      for (const topic of subject.topics) {
        assertSiblingIds(topic.games);
        for (const game of topic.games) {
          assert.ok(existsSync(new URL('assets/' + game.art, root)), game.art);
          assert.ok(Object.hasOwn(tracks, game.track), game.id);
        }
      }
    }
  }
});

test('the four original stars each open their own game', () => {
  const math = areas.flatMap(gamesIn).filter((game) => game.track === 'math');
  assert.deepEqual(
    math.map(gameHref).sort(),
    [0, 1, 2, 3].map((i) => './math.html?world=' + i),
  );
});

test('first visit, old math saves and final Morse assessment have distinct summaries', () => {
  for (const track of Object.values(tracks)) assert.equal(track.summary({}).done, 0);
  assert.equal(tracks.math.summary({ completed: { '0-0': true, '3-2': true, '0-8': true } }).done, 2);
  const course = { completed: [0, 1, 2, 3, 4, 5] };
  assert.equal(tracks.morse.summary(course).done, 6);
  assert.equal(tracks.morse.summary({ ...course, certified: true }).done, 7);
  assert.equal(tracks.typing.summary({ completed: 8 }).done, 8);
});

test('Hebrew Morse assigns a unique signal to every basic letter in transmission order', () => {
  assert.deepEqual(Object.keys(MORSE).sort(), [...'אבגדהוזחטיכלמנסעפצקרשת'].sort());
  assert.equal(new Set(Object.values(MORSE)).size, 22);
  assert.deepEqual(
    [...'ותאנ'].map((c) => MORSE[c]),
    ['.', '-', '.-', '-.'],
  );
  for (const signal of Object.values(MORSE)) assert.match(signal, /^[.-]{1,4}$/);
});

test('a branch with a dedicated map or only one game has one playable destination', async () => {
  const { catalogRoute, catalogDestination } = await import('../catalog.js');
  assert.equal(catalogRoute(['area', 'thinking']).destination, null);
  assert.equal(catalogRoute(['area', 'thinking', 'math']).destination, null);
  assert.equal(catalogRoute(['area', 'thinking', 'math', 'reasoning']).destination, './math.html');
  assert.equal(catalogRoute(['area', 'thinking', 'math', 'word-problems']).destination, '#quant');
  assert.equal(catalogRoute(['area', 'thinking', 'verbal', 'word-relations']).destination, '#analogies');
  assert.equal(catalogRoute(['area', 'thinking', 'verbal', 'word-detectives']).destination, '#context');
  assert.equal(catalogRoute('area/skills/communication/hebrew-morse'.split('/')).destination, '#morse');
  assert.equal(catalogRoute('area/skills/computing'.split('/')).destination, '#typing');
  assert.equal(catalogRoute('area/skills'.split('/')).destination, null);
  assert.equal(catalogRoute('area/thinking/not-a-subject'.split('/')), null);
  const expanded = { subjects: [...areas[0].subjects, { id: 'new-subject', topics: [] }] };
  assert.equal(catalogDestination(expanded), null);
});

test('Morse journal distinguishes assisted practice from independent hearing and sending', () => {
  const summary = tracks.morse.summary;
  const beginner = summary({ foundation: { started: true, step: 2, completed: false } });
  assert.equal(beginner.resume, true);
  assert.equal(beginner.done, 0);
  assert.match(beginner.label, /יסודות/);
  assert.match(summary({ foundation: { started: true, completed: true } }).journal, /השלמת/);
  const letters = summary({
    evidence: {
      ו: { copies: 5, receive: { clean: 2 }, send: { clean: 1 } },
      ת: { mixed: 2, receive: { clean: 0 }, send: { clean: 2 } },
      נ: { models: 1, copies: 2, errors: 5, receive: { clean: 0 } },
    },
  });
  assert.match(letters.journal, /פענוח עצמאי · 1 מתוך 22/);
  assert.match(letters.journal, /שידור עצמאי · 2 מתוך 22/);
  assert.equal(letters.done, 0);
  assert.equal(summary({ completed: [0, 1, 2, 3, 4, 5], certified: true }).done, 7);
});

test('all school and English stations keep distinct flight IDs and use the account notebook', async () => {
  for (const area of areas.filter(a => ['classroom', 'english'].includes(a.id))) {
    assert.equal(gamesIn(area).length, 3);
    for (const game of gamesIn(area)) {
      const t = tracks[game.track];
      assert.equal(t.area, area.id);
      if (game.track === 'market') {
        assert.equal(t.storage, 'astromatika.market.v1');
        assert.equal(t.total,24);
        continue;
      }
      if (game.track === 'english-vocabulary') {
        assert.equal(t.storage, 'astromatika.vocabulary.v1');
        assert.equal(t.summary({run:{index:1}}).resume, true);
        continue;
      }
      assert.equal(t.storage, 'astromatika.research.v1');
      assert.equal(t.summary({ runs: { [game.track]: { index: 1 } } }).resume, true);
    }
  }
  assert.equal(tracks.math.summary({ completed: { '2-0': true, '2-0-field': true } }).done, 2);
});
