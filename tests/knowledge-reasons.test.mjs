import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, gameOptions } from '../knowledge-games.js';
import { caseReasons } from '../knowledge-reasons.js';

test('every evidence case has distinct, screen-sized explanations and hints', () => {
  assert.deepEqual(Object.keys(caseReasons).sort(), cases.map(c => c.id).sort());
  const seen = new Set();
  for (const { id, options, correct, inference } of cases) {
    const { whyTest, tries, whyClaim, overreach } = caseReasons[id];
    assert.equal(tries.length, options.length, id);
    assert.equal(tries[correct], null, id);
    for (const line of [whyTest, whyClaim, overreach, ...tries.filter((_, i) => i !== correct)]) {
      assert.match(line, /[א-ת]/u, id);
      assert.equal(line.trim(), line, id);
      assert.ok(line.length <= 78, id + ' — ' + line);
      assert.doesNotMatch(line, /[<>\r\n]|https?:/iu, id);
      assert.ok(!seen.has(line), 'Repeated feedback — ' + line);
      seen.add(line);
    }
    assert.ok(!overreach.includes(inference), id + ' gives away the inference');
    for (const hint of tries.filter(Boolean)) {
      assert.ok(!hint.includes(options[correct]), id + ' gives away the test');
    }
  }
});

// Match a cue from each distractor to the specific mistake the hint should
// address. This catches swapping two valid hints even when null stays put.
const mistakes = {
  'case-shade':    [['צמחים שונים', 'סוג'], ['שמח', 'שמח']],
  'case-echo':     [['חזק', 'חזקה'], ['שני כלים', 'הכלי']],
  'case-ice':      [['בשמש', 'בשמש'], ['גדולה', 'גדולה']],
  'case-crater':   [['החול', 'חול'], ['צבע', 'אדום']],
  'case-ink':      [['גדולה', 'הגדילו'], ['ציור', 'ציור']],
  'case-map':      [['צבעים', 'שחור ולבן'], ['הרחוב', 'רחוב']],
  'case-shell':    [['מטיילת', 'מטיילת'], ['שלט', 'שלט']],
  'case-track':    [['השמים', 'שמיים'], ['השביל', 'השביל']],
  'case-rainfall': [['ברזים', 'ברזים'], ['לעץ', 'עלים']],
  'case-rhythm':   [['בתים', 'בתים'], ['האזינו', 'אנשים']],
  'case-paper':    [['קרטון', 'קרטון'], ['אורך', 'הרחקת']],
  'case-sample':   [['שחקניות', 'שחקניות'], ['קנתה', 'קנתה']]
};

test('each displayed choice leads to the right feedback by original option index', () => {
  for (const item of cases) {
    const { id, correct } = item;
    const { tries } = caseReasons[id];
    const prompts = new Map(mistakes[id]);
    for (const { i, label } of gameOptions(item, 'investigate')) {
      if (i === correct) {
        assert.equal(tries[i], null, id);
        continue;
      }
      const word = [...prompts.keys()].find(key => label.includes(key));
      assert.ok(word, id + ' — missing distractor check for ' + label);
      assert.ok(tries[i]?.includes(prompts.get(word)), id + ' — wrong hint for ' + label);
      prompts.delete(word);
    }
    assert.equal(prompts.size, 0, id);
  }
});
