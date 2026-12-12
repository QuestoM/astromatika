import test from 'node:test';
import assert from 'node:assert/strict';
import { schoolStations } from '../school-tracks.js';
import { questionIndex, startFlight, readResearch, answerQuestion, nextQuestion } from '../research-engine.js';

for (const [id, station] of Object.entries(schoolStations)) {
  test(id + ' has distinct playable choices and advances from examples to independent work', async () => {
    const bank = await station.load();
    const index = questionIndex({ [id]: bank });
    for (const q of bank.items) {
      assert.ok(bank.guides[q.family]);
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4, q.id);
      assert.ok(q.prompt && q.context && q.explanation && q.hint && q.choices[q.answer]);
    }
    for (const family of Object.keys(bank.guides)) {
      const state = readResearch();
      const levels = new Set();
      let independent = 0;
      for (let round = 0; round < 9; round++) {
        const run = startFlight(state, id, index, () => 0.42, id + '/' + family);
        while (state.runs[id]) {
          const q = index.byId.get(run.current.key);
          assert.equal(q.family, family);
          if (q.transfer) assert.equal(state.taught[q.group], true);
          assert.equal(run.current.phase, 'question');
          if (!run.current.hinted) independent++;
          answerQuestion(state, run, index, q.answer);
          levels.add(q.level);
          nextQuestion(state, run, index, () => 0.42);
        }
        if (round === 0) assert.ok(independent > 0, family + ' needs an independent turn');
      }
      assert.deepEqual([...levels].sort(), [1, 2, 3], family);
    }
  });
}

test('new school calculations agree with the quantities and times shown to the child', async () => {
  const quantities = (text) => [...text.matchAll(/\d+/g)].map(match => Number(match[0]));
  const minutes = (token) => {
    const [hours, mins] = token.split(':').map(Number);
    assert.ok(hours >= 0 && hours < 24 && mins >= 0 && mins < 60);
    return hours * 60 + mins;
  };
  const schedule = await schoolStations['class-clock'].load();
  for (const q of schedule.items.filter(q => q.family === 'overlap')) {
    const [a,b,c,d] = q.context.match(/\d\d:\d\d/g).map(minutes);
    const begin = Math.max(a,c), end = Math.min(b,d);
    assert.ok(begin < end);
    const answer = q.choices[q.answer];
    assert.equal(q.level === 3 ? parseInt(answer,10) : minutes(answer), [begin,end,end-begin][q.level-1], q.id);
  }
  for (const q of schedule.items.filter(q => ['timetable', 'countdown'].includes(q.family))) {
    const times = Array.from(q.context.matchAll(/\d\d:\d\d/g), match => minutes(match[0]));
    const durations = quantities(q.context.replace(/\d\d:\d\d/g, ''));
    let correct;
    if (q.family === 'countdown') {
      correct = times[0] - durations.reduce((sum, value) => sum + value, 0);
    } else {
      const departures = times.slice(0, 4);
      const referenceTime = times[4];
      correct = q.level === 3
        ? departures.filter(t => t + durations[0] <= referenceTime).at(-1)
        : departures.find(t => t >= referenceTime + (durations[0] || 0));
    }
    assert.equal(minutes(q.choices[q.answer]), correct, q.id);
  }
  const workshop = await schoolStations['class-measure'].load();
  for (const q of workshop.items.filter(q => q.family === 'fill')) {
    const [cup] = quantities(q.context);
    const capacity = q.context.includes('שני ליטרים') ? 2000 : 1000;
    const poured = quantities(q.prompt)[0] * cup;
    assert.equal(parseInt(q.choices[q.answer],10), [poured, capacity/cup, capacity-poured][q.level-1], q.id);
  }
  for (const q of workshop.items.filter(q => ['ruler', 'balance'].includes(q.family))) {
    const [a, b, c] = quantities(q.context);
    let correct;
    if (q.family === 'ruler') correct = [b - a, a + b, c + (b - a)][q.level - 1];
    else {
      const net = c - a;
      const one = net / b;
      correct = [net, one, c - one][q.level - 1];
    }
    assert.equal(quantities(q.choices[q.answer])[0], correct, q.id);
  }
});

test('English sequence missions depend on the actual order in each dispatch', async () => {
  const { items } = await schoolStations['english-radio'].load();
  const actions = {
    'fold the map': 'לקפל את המפה', 'close the bag': 'לסגור את התיק',
    'clean the lens': 'לנקות את העדשה', 'take a photo': 'לצלם תמונה',
    'plant the seed': 'לטמון את הזרע', 'water the soil': 'להשקות את האדמה',
    'write your name': 'לכתוב את שמך', 'send the letter': 'לשלוח את המכתב',
    'open the tent': 'לפתוח את האוהל', 'unroll the mat': 'לפרוש את המחצלת',
    'fill the cup': 'למלא את הספל', 'ring the bell': 'לצלצל בפעמון',
  };
  for (const q of items.filter(q => q.family === 'sequence')) {
    const instruction = q.context.toLowerCase();
    const mentioned = Object.keys(actions).filter(action => instruction.includes(action))
      .sort((a, b) => instruction.indexOf(a) - instruction.indexOf(b));
    assert.equal(mentioned.length, 2, q.id);
    if (instruction.startsWith('before you') || instruction.includes('only after')) mentioned.reverse();
    const expected = mentioned.map(action => actions[action]).join(', ואז ');
    assert.equal(q.choices[q.answer], expected, q.id);
  }
});

test('twelve topics offer three levels, six settings and a separate worked inquiry', async () => {
  const additions = {
    'english-words': ['places', 'stargazing', 'schoolbag'], 'english-radio': ['questions', 'sequence', 'conversation'],
    'class-clock': ['timetable', 'countdown', 'overlap'], 'class-measure': ['ruler', 'balance', 'fill'],
  };
  for (const [station, topics] of Object.entries(additions)) {
    const bank = await schoolStations[station].load();
    for (const family of topics) {
      const items = bank.items.filter(q => q.family === family);
      for (const level of [1, 2, 3]) {
        assert.equal(new Set(items.filter(q => q.level === level).map(q => q.scene)).size, 6);
      }
      const { example, explanation, inquiry } = bank.guides[family];
      assert.ok(example && explanation && inquiry.context && inquiry.prompt && inquiry.explanation);
      assert.equal(new Set(inquiry.choices).size, 4);
      assert.ok(inquiry.choices[inquiry.answer]);
      assert.ok(items.every(q => q.context !== inquiry.context));
    }
  }
});
