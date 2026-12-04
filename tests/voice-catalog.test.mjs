import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { astronomyLessons, scienceLessons } from '../science-lessons.js';
import { science } from '../science-tracks.js';
import { scienceVoice } from '../science-narration.js';
import { stationVoiceLines } from '../station-voice-lines.js';
import { recordedExplanation, recordedQuestion, researchRecordings } from '../research-narration.js';
import { research } from '../research-tracks.js';

const sandbox = {window:{}};
runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'), sandbox);
const lines = sandbox.window.AstroVoiceLines;
const speakers = new Set(['kepler','lyra','roni','nitza','luma','pip']);

function assertRecording({ id, text, speaker }) {
  const clip = lines[id];
  assert.ok(clip, 'Missing recording for ' + id);
  assert.equal(clip.text, text, id);
  assert.equal(clip.speaker, speaker, id);
}

test('every registered recording has its own packaged MP3 and spoken text', async () => {
  const packaged = new Set(await readdir(new URL('../assets/voices/', import.meta.url)));
  for (const [id, clip] of Object.entries(lines)) {
    assert.match(id, /^[a-z][a-z0-9-]*$/, id);
    assert.ok(speakers.has(clip.speaker), id);
    assert.match(clip.text, /[א-ת]/, id);
    assert.equal(clip.src, './assets/voices/' + id + '.mp3');
    assert.ok(packaged.delete(id + '.mp3'), id);
  }
  assert.equal(packaged.size, 0, 'Unregistered audio files increase the public download without a player');
});

test('every science tour step and welcome is recorded for the right guide', () => {
  for (const [scene, lesson] of Object.entries(scienceLessons)) {
    for (const phase of ['intro','look','change','explain']) {
      const clip = lines['tour-' + scene + '-' + phase];
      assert.equal(clip?.text, lesson[phase], scene + ' ' + phase);
      assert.equal(clip.speaker, Object.hasOwn(astronomyLessons, scene) ? 'lyra' : 'nitza');
    }
  }
  for (const welcome of researchRecordings)
    assert.equal(lines[welcome.id]?.text, welcome.text, welcome.id);
});

test('each playable science challenge, hint and notebook discovery has the matching guide recording', async () => {
  for (const [area, track] of Object.entries(science)) {
    for (const scene of await track.load()) {
      const check = (state) => assertRecording(scienceVoice({ area, scene, ...state }));
      check({ overlay: 'model' });
      check({ overlay: 'fact' });
      check({ book: true, notebookScene: scene });
      for (const [index, challenge] of scene.challenges.entries()) {
        if (challenge.kind !== 'mystery') check({ run: { index, phase: 'tune' } });
        check({ run: { index, phase: 'predict' } });
        check({ run: { index, phase: 'predict' }, overlay: 'hint' });
        check({ run: { index, phase: 'result' } });
      }
    }
  }
});

test('every station instruction is recorded by its crew member', () => {
  for (const [id, text] of Object.entries(stationVoiceLines)) {
    const area = id.split('-')[0];
    const speaker = { astronomy: 'lyra', physics: 'nitza', morse: 'roni', typing: 'roni' }[area];
    assert.ok(speaker, id);
    assertRecording({ id, text, speaker });
  }
});

test('recorded reasoning, English and classroom questions match the actual option set', async () => {
  for (const domain of ['logic','english-words','english-radio','class-clock','class-measure']) {
    const { items } = await research[domain].load();
    for (const item of items) {
      const question = { ...item, domain };
      for (const spoken of [recordedQuestion(question), recordedExplanation(question)]) {
        assert.equal(lines[spoken.id]?.text, spoken.text, spoken.id);
        assert.equal(lines[spoken.id].speaker, spoken.speaker);
      }
    }
  }
});
