import assert from 'node:assert/strict';
import test from 'node:test';
import { cases, timelines, gameOptions, knowledgeGuideLines } from '../knowledge-games.js';
import { facts } from '../knowledge-bank.js';
import { firstGames, knowledgeFirstVoiceLines } from '../knowledge-first.js';
import { knowledgeNarration, topicSpeakers } from '../knowledge-narration.js';
import { gameNarration } from '../knowledge-room.js';

function assertChoices({id, text}, labels) {
  const ordinal = ['ראשונה', 'שנייה', 'שלישית'];
  const prefix = text.slice(0, text.indexOf('אפשרות ראשונה.'));
  assert.match(prefix, /בחרי|התחילי בלחיצה/, id);
  const numbered = labels.map((label, i) =>
    'אפשרות ' + ordinal[i] + '. ' + label + (/[.?!]$/.test(label) ? '' : '.')).join(' ');
  assert.equal(text, prefix + numbered, id + ' has an action and one correctly ordered announcement per choice');
}

test('every exhibit quiz and workshop question distinguishes the action from the numbered answers', () => {
  for (const fact of facts) {
    const cue = knowledgeNarration(fact, 'quiz');
    assert.equal(cue.speaker, topicSpeakers[fact.topic]);
    assert.ok(cue.text.startsWith(fact.question + ' '));
    assertChoices(cue, fact.answers);
  }
  for (const [mode, game] of Object.entries(firstGames)) {
    for (const [key, step] of Object.entries(game.steps)) {
      if (!step.choices) continue;
      const cue = knowledgeFirstVoiceLines.find(line => line.id === 'knowledge-first-' + mode + '-' + key);
      assert.equal(cue.character, game.character);
      assert.ok(cue.text.includes(step.copy));
      assertChoices(cue, step.choices);
    }
  }
});

test('game recordings enumerate each visible choice in order without a fixed answer position', () => {
  for (const [stage, items] of [['order', timelines], ['investigate', cases], ['interpret', cases]]) {
    const positions = new Set();
    const length = stage === 'interpret' ? 2 : 3;
    for (const item of items) {
      const options = gameOptions(item, stage);
      const spokenId = stage === 'interpret' ? item.id + '-interpret' : item.id;
      const cue = gameNarration(item, {stage, picks:[]});
      assert.equal(cue.id, spokenId);
      assertChoices(cue, options.map(option => option.label));
      assert.deepEqual(options.map(option => option.i).sort(), [...Array(length).keys()], spokenId);
      if (stage === 'order') assert.notDeepEqual(options.map(option => option.label), item.steps, spokenId);
      const answer = stage === 'investigate' ? item.correct : 0;
      positions.add(options.findIndex(option => option.i === answer));
    }
    assert.equal(positions.size, length, 'every answer position occurs in the ' + stage + ' guides');
  }
});

test('after a placement or reload the timeline reads only events still in play', () => {
  for (const item of timelines) {
    const options = gameOptions(item, 'order');
    const current = {mode:'time', stage:'order', picks:[0]};
    const remaining = options.filter(({i}) => i !== 0).map(({label}) => label);
    const restored = gameNarration(item, current);
    assertChoices(restored, remaining);
    for (const status of ['placed','retry']) {
      const cue = gameNarration(item, current, {status});
      assert.equal(cue.afterId, restored.id);
      assertChoices(cue, remaining);
    }
    const last = gameNarration(item, {...current, picks:[0,1]});
    assert.ok(!last.text.includes(item.steps[2]), 'never supply the final step for the learner');
    assert.equal(last.afterId, undefined);
  }
});

test('investigation retries rule out only the selected distractor and never give away the last option', () => {
  for (const item of cases) {
    const options = gameOptions(item, 'investigate');
    const wrong = options.map(({i}) => i).filter(i => i !== item.correct);
    for (const i of wrong) {
      const cue = gameNarration(item, {stage:'investigate', picks:[i]});
      const follow = knowledgeGuideLines.find(line => line.id === cue.afterId);
      assert.equal(cue.id, item.id + '-retry-' + i);
      assert.equal(follow.character, cue.speaker);
      assert.ok(cue.text.endsWith(follow.text));
      assertChoices(cue, options.filter(o => o.i !== i).map(o => o.label));
      const last = gameNarration(item, {stage:'investigate', picks:[i, wrong.find(other => other !== i)]});
      assert.equal(last.afterId, undefined);
      assert.ok(!last.text.includes(item.options[item.correct]));
    }
    const inference = gameNarration(item, {stage:'interpret', picks:[1]});
    assert.equal(inference.id, item.id + '-overreach');
    assert.ok(!inference.text.includes(item.inference));
  }
});
