import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { explainAnswer, playCard, wordResults, roundResults, cityMap } from '../vocabulary-cards.js';
import { reviewLabel } from '../vocabulary-game.js';
import { cityStops } from '../vocabulary-map.js';
import { prepareVisit } from '../vocabulary-phrases.js';
import { foilMeanings, wordScenes } from '../vocabulary-scenes.js';
import { vocabulary, meaningOf } from '../vocabulary-data.js';
import { answerTurn, beginRound, contextSentence, vocabularyState } from '../vocabulary-engine.js';

const byWord = new Map(vocabulary.map(w => [w.id.slice(5), w]));
// The same lookup the game uses: an entry of the dictionary, else a meaning kept with the scenes.
const lookup = (side, value, target) => vocabulary.find(w => w.id !== target.id && w[side] === value) ||
  (side === 'en' && meaningOf(value) ? {en:value, he:meaningOf(value)} : undefined);
const plain = html => html.replace(/<[^>]+>/g, '').replaceAll('&nbsp;', ' ').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
const visit = stop => {
  const state = vocabularyState();
  beginRound(state, vocabulary, {visit:prepareVisit(stop, vocabulary)}, 0);
  return state.run;
};
const open = (run, word, current) => Object.assign(run, {current:{key:word.id, phase:'prompt', hinted:false, ...current}});

test('a wrong choice in the city always says what that choice means', () => {
  for (const stop of cityStops) {
    const run = visit(stop);
    for (const word of run.wordSnapshots) {
      const meanings = run.wordSnapshots.map(w => w.meaning), right = meanings.indexOf(word.meaning);
      meanings.forEach((meaning, answer) => {
        open(run, word, {mode:'listen', options:meanings, correctIndex:right, phase:'feedback', answer, correct:answer === right});
        const text = plain(explainAnswer(run, word, lookup));
        if (answer === right) return assert.equal(text, '');
        assert.ok(text.includes(meaning) && text.includes(run.wordSnapshots[answer].dialogue), word.en + ' ' + text);
        const card = plain(playCard(run, word, {lookup})[1]);
        for (const part of [word.en, word.he, word.dialogue, word.dialogueHe]) assert.ok(card.includes(part), word.en + ' lacks ' + part);
      });
      const options = [word.en, ...word.foils];
      options.slice(1).forEach((option, i) => {
        open(run, word, {mode:'context', options, correctIndex:0, phase:'feedback', answer:i + 1, correct:false});
        const text = plain(explainAnswer(run, word, lookup));
        assert.match(text, new RegExp('^בחרת ' + option + '\\. הפירוש שלה הוא ״[^״]*[א-ת][^״]*״\\.$', 'u'));
        const card = plain(playCard(run, word, {lookup})[1]);
        for (const part of [word.en, word.he, word.example, word.clue]) assert.ok(card.includes(part), word.en + ' lacks ' + part);
      });
    }
  }
});

test('every wrong option written for a sentence is a different word with a meaning of its own', () => {
  for (const [headword, scene] of Object.entries(wordScenes)) {
    const word = byWord.get(headword);
    assert.ok(word, headword + ' is not in the dictionary');
    assert.ok(contextSentence(word).includes('____'), headword);
    assert.equal(new Set([word.en.toLowerCase(), ...scene.foils.map(w => w.toLowerCase())]).size, 4, headword);
    for (const foil of scene.foils) {
      assert.match(meaningOf(foil) || '', /[א-ת]/u, headword + ' / ' + foil);
      assert.notEqual(meaningOf(foil), word.he, headword + ' / ' + foil);
    }
  }
  for (const word of Object.keys(foilMeanings)) assert.equal(byWord.has(word), false, word + ' already has a meaning in the dictionary');
});

test('a spelling mistake points at its first letter', () => {
  const word = byWord.get('hello');
  const explain = answer => plain(explainAnswer({wordSnapshots:[word], current:{key:word.id, mode:'type', phase:'feedback', answer, correct:false}}, word));
  assert.equal(explain('hexlo'), 'כתבת hexloכותבים helloההתחלה he נכונה. אחריה באה האות l.');
  assert.equal(explain('hell'), 'כתבת hellכותבים helloההתחלה hell נכונה. אחריה באה האות o.');
  assert.equal(explain('helloo'), 'כתבת hellooכותבים helloההתחלה hello נכונה. המילה נגמרת כאן.');
  assert.equal(explain('yello'), 'כתבת yelloכותבים helloהמילה מתחילה באות h.');
  assert.ok(!explainAnswer({wordSnapshots:[word], current:{key:word.id, mode:'type', phase:'feedback', answer:'<b>', correct:false}}, word).includes('<b>'));
});

test('a question never shows its answer before a hint', () => {
  for (const stop of cityStops) {
    const run = visit(stop);
    for (const word of run.wordSnapshots) {
      const meanings = run.wordSnapshots.map(w => w.meaning);
      for (const muted of [false, true]) {
        open(run, word, {mode:'listen', options:meanings, correctIndex:0});
        const quiet = playCard(run, word, {muted})[1];
        assert.ok(!plain(quiet).includes(word.dialogue), word.en);
        assert.ok(!quiet.includes('data-answer'), 'the choices wait until Pip was heard or read');
        // With the sound off, reading is the way in. With the sound on, it is the ear.
        assert.match(quiet, muted ? /class="vw-primary"[^>]*>לקרוא את המשפט/ : /vw-hear vw-primary" data-action="sentence"/);
      }
      open(run, word, {mode:'type'});
      assert.ok(!plain(playCard(run, word)[1]).toLowerCase().includes(word.en), word.en);
      open(run, word, {mode:'context', options:[word.en, ...word.foils], correctIndex:0});
      const gap = plain(playCard(run, word)[1]);
      assert.ok(!gap.includes(word.he) && !gap.includes(word.clue) && !gap.includes(word.exampleHe), word.en);
    }
  }
});

test('a listening question tells her what to do with the sound on, off, and once the word is shown', () => {
  const state = vocabularyState();
  beginRound(state, vocabulary, {mode:'listen'}, 0, () => .4);
  const {run} = state, word = run.wordSnapshots.find(w => w.id === run.current.key);
  const question = (options, hinted) => {
    run.current.hinted = hinted;
    const html = playCard(run, word, {lookup, ...options})[1];
    return {ask:plain(html.match(/<p class="vw-ask">.*?<\/p>/s)[0]), html};
  };
  const heard = question({}, false), quiet = question({muted:true}, false);
  assert.match(heard.ask, /^הקשיבי למילה/u);
  assert.match(heard.html, /data-action="sound"[^>]*vw-primary|vw-primary[^>]*data-action="sound"/);
  // With the sound off nobody is asked about a word she could not have heard.
  assert.match(quiet.ask, /^הקול כבוי/u);
  assert.match(quiet.html, /data-action="hint"[^>]*vw-primary|vw-primary[^>]*data-action="hint"/);
  assert.match(quiet.html, /data-action="unmute"/);
  for (const card of [heard, quiet]) assert.ok(!plain(card.html).includes(word.en), word.en);
  for (const muted of [false, true]) {
    const shown = question({muted}, true);
    assert.equal(shown.ask, 'מה פירוש המילה?');
    assert.ok(plain(shown.html).includes(word.en));
  }
});

test('a finished round names what she did alone, with a hint and what comes back', () => {
  const result = (key, correct, assisted = false) => ({key, mode:'type', correct, assisted});
  const last = {tried:5, right:4, results:[result('word-moon',true), result('word-star',true,true), result('word-sun',false),
    {key:'word-sky', mode:'flash', correct:null, assisted:false}, result('word-rain',false), result('word-rain',true)]};
  assert.deepEqual(wordResults(last).map(r => [r.id, r.outcome]),
    [['word-moon','own'],['word-star','hint'],['word-sun','miss'],['word-sky','card'],['word-rain','later']]);
  const html = roundResults(last, id => ({en:id.slice(5), he:'פירוש'}), [])[1];
  assert.ok(plain(html).includes('ענית נכון על 4 מתוך 5'));
  assert.deepEqual(html.match(/<li .*?<\/li>/gs).map(row => row.split('</p>').map(plain)), [
    ['moon פירוש','✓ בעצמך'], ['star פירוש','✓ עם רמז'], ['sun פירוש','נתרגל שוב'], ['sky פירוש','פגשת בכרטיסייה'], ['rain פירוש','✓ בניסיון נוסף']]);
});

test('the map offers the words of a stop, and hides them while she is being asked to write them', () => {
  const stop = cityStops[0], state = vocabularyState();
  assert.ok(plain(cityMap(state, stop)).includes(stop.words.join('')));
  state.words['word-' + stop.words[0]] = {cityProof:true};
  assert.equal((cityMap(state, stop).match(/data-written/g) || []).length, 1);
  beginRound(state, vocabulary, {visit:prepareVisit(stop, vocabulary)}, 0);
  assert.ok(!cityMap(state, stop).includes('vw-stop-words'));
  assert.ok(cityMap(state, stop).includes('להמשיך בתחנה'));
});

test('review times and counts are written for one as well as for many', () => {
  assert.equal(reviewLabel({due:60000}, 0), 'החזרה הקרובה בעוד דקה');
  assert.equal(reviewLabel({due:600000}, 0), 'החזרה הקרובה בעוד 10 דקות');
  assert.equal(reviewLabel({due:86400000}, 0), 'החזרה הקרובה ביממה הבאה');
  assert.equal(reviewLabel({due:2 * 86400000}, 0), 'החזרה הבאה בעוד יומיים');
  assert.equal(reviewLabel({due:7 * 86400000}, 0), 'החזרה הבאה בעוד 7 ימים');
  assert.equal(reviewLabel({due:0}, 0), 'הגיע הזמן לחזור למילה');
});

test('names of days and languages keep their capital letter and are still typed freely', () => {
  for (const day of ['sunday','monday','tuesday','wednesday','thursday','friday','saturday']) {
    const word = byWord.get(day);
    assert.equal(word.en, day[0].toUpperCase() + day.slice(1));
    const state = vocabularyState();
    beginRound(state, [word], {mode:'type'}, 0);
    assert.ok(answerTurn(state, day, 0));
    assert.equal(state.run.current.correct, true);
  }
});

// The city map is the first thing on screen. The dictionary, its sentences and
// their wrong options are about four times its size and arrive on their own.
test('the first screen of the atlas does not wait for the dictionary', async () => {
  const seen = new Set();
  const read = async file => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    for (const [, next] of code.matchAll(/^(?:import|export)\s[^;]*?from\s*'\.\/([^']+)'/gm)) await read(next);
    for (const [, next] of code.matchAll(/^import '\.\/([^']+)'/gm)) await read(next);
  };
  await read('vocabulary-game.js');
  assert.ok(seen.has('vocabulary-cards.js') && seen.has('vocabulary-map.js'));
  for (const heavy of ['vocabulary-data.js','vocabulary-examples.js','vocabulary-scenes.js','vocabulary-phrases.js','vocabulary-library.js']) {
    assert.ok(!seen.has(heavy), heavy + ' is part of the first screen again');
  }
});
