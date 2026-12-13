import test from 'node:test';
import assert from 'node:assert/strict';
import { science } from '../science-tracks.js';
import { scienceLessons } from '../science-lessons.js';
import { scienceFieldNotes } from '../science-field-notes.js';
import { scienceVoice } from '../science-narration.js';
import { morseCourseVoice, morseFoundationVoice, typingVoice } from '../station-narration.js';

test('each station narrates the visible demonstration step and reserves answers for explicit help', async () => {
  for (const [area, track] of Object.entries(science)) {
    for (const scene of await track.load()) {
      for (const [phase, key] of Object.entries({ intro:'intro', observe:'look', change:'change', explain:'explain' })) {
        const context = scienceVoice({ area, scene, lesson: { phase } });
        assert.equal(context.id, 'tour-' + scene.id + '-' + key);
        assert.equal(context.text, scienceLessons[scene.id][key]);
        assert.equal(context.speaker, area === 'physics' ? 'nitza' : 'lyra');
      }
      const note = scienceFieldNotes[scene.id];
      const check = scienceVoice({area, scene, lesson:{phase:'check'}});
      const retry = scienceVoice({area, scene, lesson:{phase:'check', revisit:true}});
      assert.ok(check.text.startsWith(note.question));
      assert.ok(check.text.includes('בחרי'));
      assert.ok(check.text.endsWith('אפשרות ראשונה. ' + note.choices[0] + '. אפשרות שנייה. ' + note.choices[1] + '.'));
      assert.equal(retry.text, note.clue + ' ' + check.text);
      for (let index = 0; index < scene.challenges.length; index++) {
        const state = { area, scene, run: { phase:'predict', guided:false, index } };
        const prediction = scienceVoice(state);
        assert.equal(prediction.auto, true);
        assert.equal(prediction.id, area + '-' + scene.id + '-predict-' + index);
        const ordinals = [...prediction.text.matchAll(/אפשרות (ראשונה|שנייה|שלישית)\./gu)].map(match => match[1]);
        assert.deepEqual(ordinals, ['ראשונה','שנייה','שלישית'].slice(0, scene.challenges[index].choices.length));
        assert.ok(prediction.text.split('אפשרות ראשונה.')[0].includes('בחרי'));
        assert.notEqual(prediction.text, scene.challenges[index].hint);
        assert.ok(scienceVoice({ ...state, overlay:'hint' }).id.includes('-hint-'));
        assert.ok(scienceVoice({ ...state, listening:true }).silent);
      }
    }
  }
});

test('Morse signals and timed responses take priority over the voice guide', () => {
  for (const mode of ['playing','answer']) {
    const context = morseFoundationVoice({ screen:'task', mode, phase:{ kind:'receive' } });
    assert.ok(context.silent);
    assert.equal(context.text, '');
  }
  assert.ok(morseCourseVoice({ page:'task', kind:'rx', signal:true }).silent);
  for (const kind of ['model','echo','choice','rx','tx','mix']) {
    const prompt = morseCourseVoice({ page:'task', kind });
    assert.ok(prompt.text);
    assert.equal(prompt.auto, false);
  }
  assert.equal(morseFoundationVoice({ screen:'welcome' }).id, 'morse-welcome');
});

test('typing gives each stage its own briefing and keeps independent typing quiet', () => {
  const ids = new Set();
  for (let stage = 0; stage < 8; stage++) {
    const prompt = typingVoice({ page:'flight', screen:'ready', stage });
    assert.ok(prompt.text);
    ids.add(prompt.id);
  }
  assert.equal(ids.size, 8);
  const independent = typingVoice({ page:'flight', screen:'active', mode:'check' });
  assert.equal(independent.id,'typing-check');
  assert.equal(independent.auto,false);
});
