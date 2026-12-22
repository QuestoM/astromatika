import assert from 'node:assert/strict';
import test from 'node:test';
import { instrumentData } from '../physics-instrument-data.js';
import { science } from '../science-tracks.js';
import { isolateAmounts, unitReadingParts } from '../science-unit-readings.js';
import { scienceUnits } from '../science-units.js';

test('the units printed on physics dials and workshop readings each open a single matching definition', async () => {
  const quantities = new Set();
  for (const scene of await science.physics.load()) {
    for (const control of scene.controls) if (control.unit) quantities.add(control.unit);
  }
  for (const station of Object.values(instrumentData)) {
    for (const [, , , unit] of station.dials) quantities.add(unit);
    quantities.add(station.output[2]);
  }
  const countsAndRatios = new Set(['', 'שיניים', 'קטעים', 'ביחס לראשון']);
  for (const unit of quantities) {
    if (countsAndRatios.has(unit)) continue;
    const found = unitReadingParts('2 ' + unit).filter(part => part.id);
    assert.equal(found.length, 1, unit);
    assert.equal(found[0].text, unit, 'do not split a compound unit into shorter units');
    assert.ok(scienceUnits[found[0].id].brief, unit);
  }
});

test('all accepted aliases, including the international notations, resolve unambiguously after a number', () => {
  for (const [id, unit] of Object.entries(scienceUnits)) {
    for (const text of new Set([...unit.aliases, unit.notation])) {
      const result = unitReadingParts('2 ' + text).filter(part => part.id);
      assert.deepEqual(result, [{id, text}], text);
    }
  }
  assert.equal(scienceUnits.speed.brief, 'מטרים בשנייה');
  assert.equal(scienceUnits.speed.example, '2 m/s');
});

test('an amount keeps its sign, its range and its symbol in one run from left to right', () => {
  const runs = text => isolateAmounts(text).replace(/\u2066/g, '<').replace(/\u2069/g, '>');
  for (const amount of ['0.5 Hz', '-3 A', '−15 °', '45°', '3 Ω', '20°C', '50%', '12:00', '380–780', '4'])
    assert.equal(runs(amount), '<' + amount + '>');
  assert.equal(runs('תגדל ל־45°'), 'תגדל ל־<45°>');
  assert.equal(runs('בקירוב 380–780 ננומטרים.'), 'בקירוב <380–780> ננומטרים.');
  assert.equal(runs('2 ק״ג · 20 ס״מ'), '<2> ק״ג · <20> ס״מ');
  assert.equal(runs('מדידה ב׳'), 'מדידה ב׳');
});
