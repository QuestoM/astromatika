import test from 'node:test';
import assert from 'node:assert/strict';
import { ending, games } from '../arcade-room.js';
import { arcadeVoiceLines } from '../arcade-prompts.js';

const said = id => arcadeVoiceLines.find(line => line.id === id).text;
const damageReason = 'פגעת במחסום אדום.';

test('the advice on the screen is the one that Roni reads', () => {
  for (const id of Object.keys(games)) {
    const { reason, advice, cue, deviceText } = ending(id, { damageReason, lesson: '' });
    assert.equal(reason, 'פגעת במחסום אדום. זה היה הלב האחרון.');
    assert.equal(cue, 'arcade-' + id + '-end');
    assert.ok(advice.length > 15 && said(cue).endsWith(' ' + advice), advice);
    // The recording says it all. Nothing is left for the device voice.
    assert.equal(deviceText, undefined);
  }
});

test('advice about this very fall is never read over by different advice', () => {
  const lesson = 'הטורבו פעל כשפגעת במחסום. שמרי אותו לדרך פנויה.';
  for (const id of Object.keys(games)) {
    const { advice, cue, deviceText } = ending(id, { damageReason, lesson });
    assert.equal(advice, lesson);
    assert.equal(cue, 'arcade-end');
    for (const other of Object.keys(games)) {
      const general = ending(other, { damageReason, lesson: '' }).advice;
      assert.ok(!said(cue).includes(general), general);
    }
    // She can still hear the reason and the advice, word for word.
    assert.equal(deviceText, 'פגעת במחסום אדום. זה היה הלב האחרון. ' + lesson);
  }
});
