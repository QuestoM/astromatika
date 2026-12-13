import test from 'node:test';
import assert from 'node:assert/strict';
import { stories } from '../comic-shelf.js';
import { comicLines } from '../scripts/comic-voices.mjs';
import { feelingCases } from '../feelings-cases.js';
import { feelings, feelingsGuideLines, observations } from '../feelings-narration.js';
import { middotCards, middotVoiceLines } from '../middot-cards.js';
import { duoNarration, duoPrompt, duoVoiceLines, oddShapes, openings, twists } from '../middot-duo-content.js';

const ordinals = ['ראשונה', 'שנייה', 'שלישית', 'רביעית', 'חמישית', 'שישית'];
function checkMenu(line, labels) {
  const { id, text } = line;
  const [instruction, ...parts] = text.split(' אפשרות ');
  assert.match(instruction, /[.!?…]״?$/u, id);
  assert.equal(parts.length, labels.length, id);
  labels.forEach((label, i) => {
    const expected = ordinals[i] + '. ' + label;
    assert.equal(parts[i], /[.!?…]״?$/u.test(label) ? expected : expected + '.', id);
  });
}

test('comic pages give both choices in button order and keep both outcomes for later', () => {
  const lines = new Map(comicLines().map(line => [line.id, line]));
  for (const [speaker, { book }] of Object.entries(stories)) {
    book.pages.forEach(([, , , a, resultA, b, resultB], i) => {
      const key = 'comic-' + speaker + '-' + (i + 1);
      const pick = lines.get(key + '-pick');
      assert.equal(pick.speaker, speaker, key);
      assert.match(pick.text, /^בחרי איך להמשיך את הסיפור\./u);
      checkMenu(pick, [a, b]);
      assert.equal(lines.get(key + '-a').text, resultA);
      assert.equal(lines.get(key + '-b').text, resultB);
    });
  }
});

test('Luma reads the displayed observation order, both perspectives, six emotions and both responses', () => {
  const lines = new Map(feelingsGuideLines.map(line => [line.id, line]));
  checkMenu(lines.get('feelings-emotion'), feelings);
  for (const story of feelingCases) {
    checkMenu(lines.get('feelings-observe-' + story.id), observations(story).map(o => o.text));
    checkMenu(lines.get('feelings-lens-' + story.id), story.lenses);
    checkMenu(lines.get('feelings-respond-' + story.id), story.responses.map(r => r.line));
  }
});

test('each social story asks its own question before naming the two ungraded alternatives', () => {
  const lines = new Map(middotVoiceLines.map(line => [line.id, line]));
  for (const story of middotCards) {
    const scene = lines.get(story.id + '-scene');
    assert.ok(scene.text.includes(story.question + ' בחרי מה יקרה עכשיו.'), story.id);
    checkMenu(scene, story.choices.map(choice => choice.label));
  }
});

test('partner choices never reveal a hidden stamp or continuations for a different radio opening', () => {
  const lines = new Map(duoVoiceLines.map(line => [line.id, line]));
  assert.equal(lines.size, duoVoiceLines.length);
  for (const turn of ['odd-first', 'odd-second']) {
    const cue = duoNarration(turn);
    checkMenu(cue, oddShapes.map(shape => shape.label));
    for (let i = 0; i < oddShapes.length; i++) assert.deepEqual(duoNarration(turn, i), cue);
    assert.deepEqual(cue, lines.get(cue.id));
  }
  checkMenu(duoNarration('radio-first'), openings);
  for (const [i, opening] of openings.entries()) {
    const cue = duoNarration('radio-second', i);
    const prompt = duoPrompt('radio-second', i);
    assert.ok(prompt.startsWith(opening), cue.id);
    assert.ok(cue.text.startsWith(prompt), cue.id);
    assert.deepEqual(cue, lines.get(cue.id));
    checkMenu(cue, twists[i]);
  }
});
