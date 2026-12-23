import assert from 'node:assert/strict';
import test from 'node:test';
import { firstDifference, makeStationQueue, MORSE } from '../morse.js';

const ending = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const lettersOf = (word) => [...word].filter((l) => l !== ' ').map((l) => ending[l] || l);

test('every letter is taught and rehearsed in a pair before free decoding or sending', () => {
  const introduced = new Set();
  for (let station = 0; station < 6; station++) {
    const queue = makeStationQueue(station);
    const models = queue.filter((t) => t.kind === 'model' && t.target.length === 1);
    assert.equal(new Set(models.map((t) => t.target)).size, models.length);
    for (const model of models) {
      const l = model.target;
      assert.ok(!introduced.has(l), 'Repeated new letter ' + l);
      const pos = queue.indexOf(model);
      const recall = queue.findIndex((t) => ['rx', 'tx'].includes(t.kind) && t.target === l);
      assert.ok(pos >= 0 && recall > pos);
      const rehearsal = queue.slice(pos + 1, recall).filter((t) => t.target === l);
      for (const kind of ['echo', 'mix']) {
        const methods = rehearsal.filter((t) => t.kind === kind).map((t) => t.method);
        assert.deepEqual(new Set(methods), new Set(['key', 'symbols']), kind + ' ' + l);
      }
      const choice = rehearsal.find((t) => t.kind === 'choice');
      assert.ok(choice?.peer && choice.peer !== l);
      assert.ok(queue.slice(0, recall).some((t) => t.kind === 'model' && t.target === choice.peer));
      assert.ok(
        ['rx', 'tx'].every((k) => queue.slice(recall).some((t) => t.target === l && t.kind === k)),
      );
      introduced.add(l);
    }
    const messageIndex = queue.findIndex((t) => ['rx', 'tx'].includes(t.kind) && t.target.length > 1);
    assert.ok(messageIndex >= 0);
    const gapSteps = queue.slice(0, messageIndex).filter((t) => t.focus === 'spacing');
    assert.ok(gapSteps.some((t) => t.kind === 'model' && t.target.includes(' ')));
    assert.ok(gapSteps.some((t) => t.kind === 'echo' && t.method === 'key'));
    for (const item of queue) {
      for (const l of lettersOf(item.target))
        assert.ok(introduced.has(l), 'Untaught ' + l + ' in ' + item.target);
    }
  }
  assert.deepEqual(introduced, new Set(Object.keys(MORSE)));
});

test('later stations revisit earlier difficulties separately in each direction', () => {
  const evidence = {};
  for (const l of 'ותאנ') {
    evidence[l] = {
      receive: { attempts: 4, clean: l === 'א' ? 0 : 4 },
      send: { attempts: 4, clean: l === 'ת' ? 0 : 4 },
    };
  }
  const queue = makeStationQueue(1, evidence);
  assert.ok(queue.some((t) => t.kind === 'rx' && t.target === 'א'));
  assert.ok(queue.some((t) => t.kind === 'tx' && t.target === 'ת'));
});

test('an observed difficulty can be revisited in both directions when older evidence is missing', () => {
  const repeated = { attempts: 5, clean: 0 };
  const queue = makeStationQueue(1, { נ: { receive: repeated, send: repeated } });
  for (const kind of ['rx', 'tx'])
    assert.ok(
      queue.some((t) => t.kind === kind && t.target === 'נ'),
      kind,
    );
});

test('open alphabet work is preceded by repeated discrimination and production of known signals', async () => {
  const { foundationPhases, foundationRequired } = await import('../morse-intro.js');
  const firstLetterQuiz = foundationPhases.findIndex((phase) => phase.id === 'letters-rx');
  assert.ok(firstLetterQuiz > 0);
  const before = foundationPhases.slice(0, firstLetterQuiz);
  const actions = (phases) => phases.reduce((sum, p) => sum + p.goal * p.patterns.length, 0);
  assert.ok(actions(before) >= 30);
  assert.equal(actions(foundationPhases), foundationRequired);
  const distinctions = before.find((p) => p.id === 'durations');
  assert.ok(distinctions.goal >= 3);
  assert.deepEqual(new Set(distinctions.patterns), new Set(['short', 'long']));
  assert.ok(
    before.some(
      (p) => p.kind === 'echo' && ['sl', 'ls'].every((w) => p.patterns.includes(w)) && p.goal >= 2,
    ),
  );
  assert.ok(
    before.some(
      (p) => p.id === 'spacing' && p.patterns.includes('alef') && p.patterns.includes('vav-tav'),
    ),
  );
});

test('a transmission that missed names the letter and the sign to change', () => {
  const said = (target, sent) => firstDifference(target, sent)?.text ?? null;
  for (const [target, sent, text] of [
    ['א', '.-', null],
    ['תנו אות', '- -. . / .- . -', null],
    // One letter alone: which sign, and what it should have been.
    ['א', '--', 'באות א הסימן הראשון היה ארוך במקום קצר.'],
    ['א', '..', 'באות א הסימן השני היה קצר במקום ארוך.'],
    ['ק', '--..', 'באות ק הסימן הרביעי היה קצר במקום ארוך.'],
    ['ו', '-', 'האות ו יצאה ארוכה במקום קצרה.'],
    ['ת', '.', 'האות ת יצאה קצרה במקום ארוכה.'],
    ['א', '.', 'האות א נעצרה באמצע: חסר בה סימן.'],
    ['א', '.-.', 'אחרי סוף האות א נוסף עוד סימן.'],
    ['א', '. -', 'באמצע האות א הייתה הפסקה, והיא נשמעה כמו סוף אות.'],
    // Inside a message the count starts again in every letter, whatever came before it.
    ['תא', '- --', 'באות א הסימן הראשון היה ארוך במקום קצר.'],
    ['קול רחוק', '--.- . .-.. / .-. .... . --..', 'באות ק הסימן הרביעי היה קצר במקום ארוך.'],
    ['תא', '-', 'השידור נעצר אחרי האות ת. יש עוד אותיות במסר.'],
    ['תא', '- .- .', 'אחרי האות א נוספה עוד אות.'],
    ['תא', '-.-', 'אחרי האות ת חסרה הפסקה, והיא התחברה לאות הבאה.'],
    // The right signs can still run together or fall apart in the pauses.
    ['תנו אות', '- -. . .- . -', 'אחרי האות ו נגמרת מילה. שם צריך הפסקה ארוכה יותר.'],
    ['תנו אות', '- / -. . / .- . -', 'ההפסקה אחרי האות ת הייתה ארוכה מדי, כמו בסוף מילה.'],
  ]) assert.equal(said(target, sent), text, target + ' <- ' + sent);
  // The page marks that same sign in what she sent.
  assert.deepEqual([firstDifference('תא', '- --')].map(({ letter, at, sign }) => [letter, at, sign]), [['א', 1, 0]]);
  assert.equal(firstDifference('ק', '--..').sign, 3);
});

test('every wrong transmission of a letter gets an explanation and a right one gets none', () => {
  for (const [letter, code] of Object.entries(MORSE)) {
    assert.equal(firstDifference(letter, code), null, letter);
    for (const [other, wrong] of Object.entries(MORSE)) {
      if (other === letter) continue;
      const found = firstDifference(letter, wrong);
      assert.ok(found?.text.includes(letter), letter + ' sent as ' + other);
      // Never call a sign wrong when it was sent as it should be.
      if (found.sign >= 0 && found.sign < code.length) assert.notEqual(code[found.sign], wrong[found.sign], letter + ' sent as ' + other);
    }
  }
});

test('only a deliberate request reads untimed Morse choices in their displayed order', async () => {
  const { morseCourseVoice, morseFoundationVoice } = await import('../station-narration.js');
  const { foundationPhases } = await import('../morse-intro.js');
  const heard = new Set();
  for (let station=0;station<6;station++) {
    for (const q of makeStationQueue(station).filter(q=>q.kind==='choice')) {
      for (const choices of [q.choices,[...q.choices].reverse().join('')]) {
        const options = {page:'task',kind:'choice',choices};
        assert.equal(morseCourseVoice({...options,signal:true}).silent,true);
        const line = morseCourseVoice(options);
        assert.equal(line.auto,false);
        assert.match(line.text,/^בחרי .+\. אפשרות ראשונה\. האות .+\. אפשרות שנייה\. האות .+\.$/);
        const reversed = morseCourseVoice({...options, choices:[...choices].reverse().join('')});
        const labels = script => script.text.split(/אפשרות (?:ראשונה|שנייה)\. /).slice(1).map(s=>s.trim());
        assert.deepEqual(labels(line),labels(reversed).reverse());
        heard.add(line.id);
      }
    }
  }
  assert.equal(heard.size,22);
  for (const phase of foundationPhases) {
    const options = {screen:'task',phase,mode:'answer'};
    assert.equal(morseFoundationVoice({...options,mode:'playing'}).silent,true);
    assert.equal(morseFoundationVoice({...options,sending:true}).silent,true);
    const line = morseFoundationVoice(options);
    if (phase.kind!=='receive') assert.equal(line.silent,true);
    else {
      assert.equal(line.auto,false);
      assert.equal(line.text.match(/אפשרות /g).length,phase.patterns.length);
    }
  }
});
