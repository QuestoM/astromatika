import test from 'node:test';
import assert from 'node:assert/strict';
import {books, tokens} from '../dialogue-books.js';
import {compareWords} from '../dialogue-match.js';

function check(lang, target, transcript, status, hits) {
  const expected = hits ?? (target.match(tokens) || []).map(() => status === 'all');
  assert.deepEqual(compareWords(lang, target, transcript), {status, hits:expected}, target);
}

test('every spoken line and focus phrase returns one hit per reader word', () => {
  for (const [lang, titles] of Object.entries(books)) {
    for (const book of Object.values(titles)) {
      for (const {lines, phrase} of book.pages) {
        for (const [target] of [...lines, phrase]) {
          const speech = target.match(tokens)?.join(' ');
          if (speech) check(lang, target, speech, 'all');
        }
      }
    }
  }
});

test('English ASR spellings keep the same spoken line and word positions', () => {
  for (const [target, speech] of [
    ['Mia, what’s in the box?', 'MIA what is in the box'],
    ["I'm ready. Let's go!", 'I am ready, let us go.'],
    ['We are here', 'We’re here.'],
    ["You're brave.", 'Youre brave'],
    ["I've got it", 'Ive got it'],
    ["Aren't those your spoons?", 'Are not those your spoons?'],
    ["I didn't eat it.", 'I didnt eat it'],
    ["He's moved into your cone!", 'He has moved into your cone.'],
    ["The moon's back!", 'the moon is back'],
    ["I can't hear", 'I cannot hear'],
    ["I'll try", "I ' ll try."],
    ['Look out, Mr. Green!', 'Look out Mister Greene'],
    ['Zoe, wait!', 'Zoey wait'],
    ['One, two, three...', '1, 2, 3!'],
    ['One, two, three...', '123'],
    ['Count 3 scoops', 'Count three scoops'],
    ['Okay. Goodbye!', 'OK, good bye.'],
    ['ואז היא אמרה ״Turn left!״', 'Turn Left'],
  ]) check('en', target, speech, 'all');
});

test('Italian accepts ASR spacing, numbers, accents and elisions', () => {
  for (const [target, speech] of [
    ["Dov'è finita la luna?", 'Dove è finita la luna'],
    ["Dov'è la luna?", 'Dov e la luna'],
    ["Dov'è la luna?", 'Dovè la luna'],
    ["Cos'hai sul naso?", 'Cosa hai sul naso?'],
    ["L'ho fatto per te.", 'L ho fatto per te!'],
    ["Non l'ho mangiata io, giuro!", "non l’ ho mangiata io giuro"],
    ['Ce l’ha in testa!', "ce l'ha in testa."],
    ['Perché l’ha presa?', 'perche l ha presa'],
    ['Perché l’ha presa?', 'Perché la presa'],
    ['Perché l’ha presa?', 'Per che la presa'],
    ['Hai paura?', 'Ai paura'],
    ["Mia, cosa c'è?", 'mia cosa ce'],
    ['Sì, grazie.', 'Si\u0300 grazie'],
    ['Laggiù!', 'LAGGIU'],
    ['Uno, due, tre', '1, 2, 3.'],
  ]) check('it', target, speech, 'all');
});

test('partial recognition consumes each occurrence once and preserves whole contractions', () => {
  check('en', 'Go, go, go!', 'Go, go.', 'some', [true, true, false]);
  check('en', 'Turn left', 'Turn right', 'some', [true, false]);
  check('en', 'Try it on!', 'Try on', 'some', [true, false, true]);
  check('en', "I'm here", 'I hear am here', 'some', [false, true]);
  check('it', "L'hai preso?", 'Hai preso?', 'some', [false, true]);
  check('it', 'Gira a sinistra', 'Gira a destra', 'some', [true, true, false]);
  assert.notEqual(compareWords('en', 'First turn left', 'Turn left first').status, 'all');
});

test('extra speech, repeated lines and negations cannot produce approval', () => {
  for (const [target, speech] of [
    ['I can hear', "I can't hear"],
    ["I can't hear", 'I can hear'],
    ['Hold on!', "Don't hold on!"],
    ['Wait for me', 'Never wait for me'],
    ['No way!', 'Way!'],
    ['You said no', 'No, you said'],
    ['Turn left', 'Left turn left'],
    ['Turn left', 'Turn left left'],
    ['Turn left', 'Turn left and right'],
    ['Turn left', 'Turn 2 left'],
    ['Count 3 scoops', 'Count two scoops'],
    ['Go', 'לא Go'],
    ['Look', 'Looking'],
    ['Go', 'Go Go'],
  ]) check('en', target, speech, 'uncertain');
  check('it', "Non l'ho mangiata io", "L'ho mangiata io", 'uncertain');
  check('it', 'Vieni con me', 'non vieni con me', 'uncertain');
});

test('unusable results never echo transcript or return scores', () => {
  for (const input of ['', null, undefined, '…', 'ספר', 'hello '.repeat(300), '[silence]']) {
    check('en', 'Go', input, 'uncertain');
  }
  check('en', 'רק עברית', 'spoken', 'uncertain');
  check('en', 'Music', '[music]', 'uncertain');
  check('xx', 'Okay', 'Okay', 'uncertain');
  check('en', 'Here I am', 'here private name', 'some', [true, false, false]);
});
