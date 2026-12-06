import assert from 'node:assert/strict';
import test from 'node:test';
import { scienceConcepts } from '../science-glossary.js';
import { scienceUnits } from '../science-units.js';
import { scienceQuantity, scienceTipPreview, scienceTipReading, scienceTipVoiceLines } from '../science-tip-previews.js';

test('each hover definition is concise, has an audible matching script and explains more than the name', () => {
  const lines = new Map(scienceTipVoiceLines.map(line => [line.id, line]));
  assert.equal(lines.size, scienceTipVoiceLines.length);
  const concepts = Object.entries(scienceConcepts);
  const units = Object.entries(scienceUnits).map(([key, unit]) => ['unit-' + key, unit]);
  for (const [id, entry] of [...concepts, ...units]) {
    const text = scienceTipPreview(id);
    assert.match(text, /[א-ת]{2,}/);
    assert.ok(text.length <= 155, id);
    assert.ok(text !== entry.label && text !== entry.brief, id);
    const equalUnit = id === 'kelvin' || id === 'celsius';
    const cue = lines.get('tip-' + (equalUnit ? 'unit-' : '') + id);
    assert.equal(cue?.speaker, 'nitza', id);
    assert.equal(cue.text, text);
  }
  assert.equal(scienceTipPreview('not-a-science-term'), '');
});

test('actual Kelvin and Celsius readings compare the same temperature in either direction', () => {
  const withoutIsolates = string => string.replace(/[\u2066-\u2069]/gu, '');
  for (const [value, expected] of [[300, '26.85'], [200, '−73.15'], [400, '126.85'], [273.15, '0'], [0, '−273.15']]) {
    assert.equal(withoutIsolates(scienceTipReading('unit-kelvin', value)), value + ' K = ' + expected + ' °C');
    assert.equal(withoutIsolates(scienceTipReading('celsius', expected)), expected + ' °C = ' + value + ' K');
  }
  assert.equal(scienceTipReading('unit-kelvin', -1), '');
  assert.equal(scienceTipReading('celsius', -274), '');
});

test('a contextual example needs a genuine numeric quantity and the unit that names it', () => {
  assert.match(scienceTipReading('unit-speed', '1,116'), /1,116.*מטר בשנייה/);
  assert.match(scienceTipReading('unit-meter', 2), /2 m = 200 cm/);
  assert.equal(scienceTipReading('thermal-speed', 2), '');
  assert.equal(scienceTipReading('unit-hertz', 0), '');
  for (const token of ['', ' ', true, null, undefined, '2–3', '3/4', '1,2', '0x20', Infinity]) {
    assert.equal(scienceQuantity(token), null);
    assert.equal(scienceTipReading('unit-kelvin', token), '');
  }
  assert.equal(scienceQuantity('−73.15'), -73.15);
  assert.equal(scienceQuantity('1,000'), 1000);
});
