import assert from 'node:assert/strict';
import test from 'node:test';
import { research } from '../research-tracks.js';
import { presented, questionIndex } from '../research-engine.js';
import { clockTime, hopsBetween, solutionDrawing } from '../research-drawings.js';
import { benchAction, benchStart, benchView, rulerReading } from '../research-bench.js';
import { unitLessons } from '../unit-workshop.js';
import { ink, receiptLabel } from '../research-game.js';
import { createInquiry } from '../research-inquiry.js';

const banks = Object.fromEntries(await Promise.all(Object.entries(research)
  .filter(([, station]) => station.load).map(async ([id, station]) => [id, await station.load()])));
const index = questionIndex(banks);
const plain = text => text.normalize('NFD').replace(/[\u0591-\u05c7]/g, '');
// Whole words and whole numbers, so 15 is not found inside 150.
const names = (text, answer) => new RegExp('(?<![\\p{L}\\d.:,])' +
  plain(answer).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\d]|[.:,]\\d)', 'u').test(plain(text));

test('every wrong answer gets something to check that does not give the solution away', () => {
  const missing = [], leaks = [];
  let own = 0;
  for (const base of index.byId.values()) for (const variant of base.variantGroup || index.variants[base.domain] ? [0, 1, 7] : [0]) {
    const q = presented(index, { key: base.key, variant });
    const reasons = q.choiceHints;
    if (reasons) {
      assert.equal(reasons.length, q.choices.length, q.key);
      assert.equal(reasons[q.answer], '', q.key + ' has nothing to correct at the right answer');
    }
    for (const i of q.choices.keys()) {
      if (i === q.answer) continue;
      const text = reasons?.[i] || q.hint;
      if (reasons?.[i]) own++;
      if (!text?.trim()) missing.push(q.key + ' ' + i);
      else if (names(text, q.choices[q.answer]) && !names(text, q.choices[i])) leaks.push(q.key + ' · ' + text + ' · ' + q.choices[q.answer]);
    }
  }
  // The check of the idea, one of the two ways to explore a solved puzzle, follows the same rule.
  for (const q of index.byId.values()) {
    const idea = createInquiry(index, q, banks[q.domain].guides[q.family], 'reason');
    if (!idea.hint?.trim()) missing.push(q.key + ' idea');
    else if (names(idea.hint, idea.choices[idea.answer])) leaks.push(q.key + ' · ' + idea.hint + ' · ' + idea.choices[idea.answer]);
  }
  assert.deepEqual(missing, []);
  assert.deepEqual(leaks, []);
  assert.ok(own > 2000, 'Reasons are written for the particular choice');
});

test('the workshop explains every wrong choice and draws the numbers of the case', () => {
  let drawn = 0;
  for (const [topic, lesson] of Object.entries(unitLessons)) for (const [i, task] of [lesson.guided, ...lesson.cases].entries()) {
    const at = topic + ' ' + i;
    assert.equal(task.choiceHints.length, task.choices.length, at);
    for (const [choice, reason] of task.choiceHints.entries()) {
      if (choice === task.answer) { assert.equal(reason, '', at); continue; }
      assert.ok(reason.length > 20, at + ' ' + choice);
      assert.ok(!names(reason, task.choices[task.answer]), at + ' names the answer: ' + reason);
    }
    assert.equal(new Set(task.choiceHints).size, task.choices.length, at + ' answers each choice separately');
    if (!task.drawing) continue;
    drawn++;
    const { parts, total } = task.drawing, sum = kinds => parts.filter(p => kinds.includes(p.kind)).reduce((n, p) => n + p.n, 0);
    const all = sum(['whole', 'add', 'gone']), left = sum(['whole', 'add']);
    assert.match(solutionDrawing(task), /role="img" aria-label="[^"]{8,}"/, at);
    assert.ok(names(total, all.toLocaleString('en-US')), at + ' ' + total);
    const answer = task.choices[task.answer], number = Number(answer.replace(/,/g, '').match(/^\d+/)?.[0]);
    if (Number.isNaN(number)) assert.equal({ 'עוד שתיים': 2, 'חמישה': 5 }[answer], parts.filter(p => p.kind === (answer === 'חמישה' ? 'whole' : 'add')).length, at);
    else if (/ועוד/.test(answer)) assert.equal(answer.match(/\d+/g).map(Number).reduce((cm, mm) => cm * 10 + mm), all, at);
    else assert.ok([all, left, sum(['add'])].includes(number), at + ' ' + answer);
  }
  assert.equal(drawn, 13, 'Every case with numbers has its bars');
});

test('English, numbers and calculations keep their order inside a Hebrew line', () => {
  const english = text => '<bdi lang="en" dir="ltr">' + text + '</bdi>', number = text => '<bdi dir="ltr">' + text + '</bdi>';
  // The full stop closes the Hebrew sentence, so it stays outside the English word.
  assert.equal(ink('על התווית כתוב eraser.'), 'על התווית כתוב ' + english('eraser') + '.');
  assert.equal(ink('הפריט הוא the tripod. ההמשך'), 'הפריט הוא ' + english('the tripod') + '. ההמשך');
  // A whole English sentence keeps its own mark, is never cut at a comma and moves to the next line in one piece.
  assert.equal(ink('אפשר לענות Yes, it is. כלומר כן'),
    'אפשר לענות ' + english('Yes, it is.').replace('>', ' class="rq-said">') + ' כלומר כן');
  assert.equal(ink('First count the stars. Then draw.'), english('First count the stars. Then draw.'));
  assert.equal(ink('המילים Find ו־Wash'), 'המילים ' + english('Find') + ' ו־' + english('Wash'));
  assert.equal(ink('בשעות 08:05, 08:20.'), 'בשעות ' + number('08:05') + ', ' + number('08:20') + '.');
  assert.equal(ink('נשארו \u2066101 − 10 = 91\u2069 דקות'), 'נשארו <bdi dir="ltr" class="rq-sum">101 − 10 = 91</bdi> דקות');
  assert.equal(ink('<b> ו־50%'), '&lt;b&gt; ו־'.replace('b', english('b')) + number('50%'));
  // Nothing but the marks around the pieces may change in any text of the banks.
  const bare = html => html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name]);
  for (const q of index.byId.values()) for (const text of [q.context, q.prompt, q.explanation, q.hint, ...q.choices])
    if (text) assert.equal(bare(ink(text, q)), text.replace(/[\u2066\u2069]/g, ''), q.key);
});

test('no analogy answer repeats a word from the question', () => {
  for (const q of index.byDomain.analogies) {
    if (!q.pair) continue;
    const stem = new Set(q.pair.flatMap(words => plain(words).split(/[\s־]+/)));
    const repeated = plain(q.choices[q.answer]).split(/[\s—–־]+/)
      .filter(word => stem.has(word) && !['על', 'של', 'עם', 'לא', 'בידי'].includes(word));
    assert.deepEqual(repeated, [], q.id);
  }
});

test('solution pictures are drawn from the same numbers as the answer', () => {
  const seen = {};
  const minutes = text => { const [h, m] = text.split(':').map(Number); return h * 60 + m; };
  for (const q of index.byId.values()) {
    const d = q.drawing;
    if (!d) { assert.equal(solutionDrawing(q), ''); continue; }
    seen[d.type] = (seen[d.type] || 0) + 1;
    const html = solutionDrawing(q), answer = q.choices[q.answer];
    assert.match(html, /role="img" aria-label="[^"]{8,}"/, q.key);
    assert.ok(!/undefined|NaN/.test(html), q.key);
    if (d.type === 'hops') {
      assert.ok(d.at.every((value, i) => !i || value > d.at[i - 1]), q.key + ' runs forward');
      if (q.family === 'later') assert.equal(clockTime(d.at.at(-1)), answer, q.key);
      if (q.family === 'elapsed') assert.equal(d.at.at(-1) - d.at[0], Number(answer.match(/\d+/)[0]), q.key);
      if (['timetable', 'countdown'].includes(q.family)) assert.ok(d.at.some(value => names(answer, clockTime(value))) || q.family === 'timetable', q.key);
      if (q.family === 'timetable' && /^\d\d:\d\d$/.test(answer)) assert.ok(d.at.includes(minutes(answer)), q.key);
    }
    if (d.type === 'lanes') {
      const [from, to] = d.common;
      assert.equal(from, Math.max(...d.people.map(p => p.from)), q.key);
      assert.equal(to, Math.min(...d.people.map(p => p.to)), q.key);
      assert.ok(from < to, q.key);
    }
    if (d.type === 'ruler') {
      assert.ok([d.to - d.from, d.from, d.to].includes(Number(answer.match(/\d+/)[0])), q.key);
      // On the narrowest drawing, 270px, the numbers are 12px high and do not touch.
      const size = Number(html.match(/--number:([\d.]+)px/)[1]), width = Number(html.match(/viewBox="0 0 (\d+)/)[1]);
      assert.ok(size * 270 / width >= 11.9, q.key + ' prints small numbers');
      const labels = [...html.matchAll(/<text x="([\d.]+)"([^>]*)>(\d+)</g)].map(([, x, more, n]) => {
        const wide = n.length * size * 0.6, share = /anchor:end/.test(more) ? 1 : /anchor:start/.test(more) ? 0 : 0.5;
        return { n, left: x - wide * share, right: x - wide * share + wide };
      });
      for (const n of [d.from, d.to, ...(d.before || [])]) assert.ok(labels.some(label => label.n === String(n)), q.key + ' names ' + n);
      assert.ok(labels[0].n === '0' && labels[0].left > 2, q.key + ' shows where the ruler begins');
      labels.slice(1).forEach((label, i) => assert.ok(label.left > labels[i].right,
        q.key + ' prints ' + labels[i].n + ' over ' + label.n));
    }
    if (['length', 'mass', 'volume'].includes(q.family)) {
      // Every whole unit is named, and the solid blocks add up to the answer.
      const [, whole, large] = q.context.match(/בסדנה יש (\d) (\S+) של/);
      const units = d.parts.filter(p => p.label === '1 ' + large);
      assert.equal(units.length, Number(whole) - Number(q.level === 3), q.key);
      assert.ok(units.every(p => p.n === (large === 'מטר' ? 100 : 1000)), q.key);
      assert.equal(d.parts.filter(p => p.kind !== 'gone').reduce((sum, p) => sum + p.n, 0), parseInt(answer), q.key);
      assert.equal(d.total, q.level === 3 ? 'נשארו ' + answer : undefined, q.key);
    } else if (d.type === 'blocks') {
      const counted = d.parts.filter(p => p.kind !== 'gone').reduce((sum, p) => sum + p.n, 0);
      const all = d.parts.reduce((sum, p) => sum + p.n, 0);
      assert.ok([counted, all].some(n => names(d.total, String(n))), q.key + ' ' + d.total);
    }
    if (d.type === 'chips') assert.ok(d.items.some(item => item.hit && plain(answer).includes(plain(item.text))), q.key);
  }
  assert.deepEqual(Object.keys(seen).sort(), ['blocks', 'chips', 'hops', 'lanes', 'ruler']);
  assert.deepEqual(hopsBetween(465, 610), [465, 480, 540, 600, 610]);
  assert.deepEqual(hopsBetween(480, 500), [480, 500]);
});

test('a finished round names every puzzle, also when all five are about one topic', () => {
  for (const [domain, bank] of Object.entries(banks)) for (const [family, guide] of Object.entries(bank.guides)) {
    const five = [...index.byId.values()].filter(q => q.domain === domain && q.family === family).slice(0, 5);
    const labels = five.map((q, i) => receiptLabel(q, guide, i + 1));
    assert.ok(labels.every(label => label && !/undefined/.test(label)), domain + '/' + family);
    if (!five[0].say && !five[0].word) assert.equal(new Set(labels).size, five.length, domain + '/' + family + ' ' + labels);
    if (!five.some(q => q.pair || q.word || q.say || q.lesson))
      assert.ok(five.every(q => receiptLabel(q, guide) === guide.title), domain + '/' + family);
  }
});

test('the bench can be tried in any order and shows what its state says', () => {
  const exits = '<button class="rq-next">ננסה יחד</button>';
  const reading = (topic, state) => benchView(topic, state, exits).body.match(/<output[^>]*>(.*)<\/output>/)[1].replace(/<[^>]+>/g, '');
  for (const topic of Object.keys(unitLessons)) {
    const view = benchView(topic, topic === 'kilo' ? {} : benchStart(topic), exits);
    assert.equal(view.done, false, topic);
    assert.equal(view.body.split('rq-primary').length, 2, topic + ' shows one next step');
    assert.match(view.body, /<h2 tabindex="-1">/);
    assert.ok(!/undefined|NaN/.test(view.body), topic);
  }
  let state = benchStart('small');
  for (const act of ['mm-10', 'mm-10', 'mm-10', 'mm-1']) state = benchAction(state, act);
  assert.equal(state.mm, 30, 'The strip stops at the end of the ruler');
  assert.equal(benchAction(state, 'mm-start').mm, 0);
  assert.equal(rulerReading(4).replace(/<[^>]+>/g, ''), '4 מ״מ');
  assert.equal(rulerReading(14).replace(/<[^>]+>/g, ''), '14 מ״מ = 1 ס״מ ועוד 4 מ״מ');
  assert.equal(rulerReading(20).replace(/<[^>]+>/g, ''), '20 מ״מ = 2 ס״מ');
  state = benchStart('litre');
  for (let n = 1; n <= 3; n++) {
    state = benchAction(state, 'pour');
    assert.equal(reading('litre', state), n * 250 + ' מ״ל');
  }
  state = benchAction(benchAction(state, 'pour'), 'pour');
  assert.match(reading('litre', state), /4 × 250 = 1,000/);
  assert.equal(benchView('litre', state, exits).done, true);
  assert.equal(benchAction(state, 'empty').cups, 0);
  // Whatever she tries first, the next step is the thing she has not tried yet.
  assert.match(benchView('density', benchAction(benchStart('density'), 'weigh-sand'), exits).body, /class="rq-primary"[^>]*>שקלי את הכותנה/);
  state = benchAction(benchAction(benchStart('density'), 'weigh-cotton'), 'weigh-sand');
  assert.match(reading('density', state), /חול 160 גרם, כותנה 5 גרם/);
  assert.match(benchView('density', state, exits).body, /class="rq-primary">ננסה יחד/);
  // A cup rests on its scales exactly when they show its mass.
  const cups = weighed => [...benchView('density', weighed.reduce(benchAction, benchStart('density')), exits).body
    .matchAll(/translate\(\d+ (-?\d+)\)"><path class="(sand|cotton)".+?class="light"[^>]*>(\d*)</g)].map(([, y, kind, mass]) => [kind, Number(y), mass]);
  assert.deepEqual(cups([]), [['sand', -4, ''], ['cotton', -4, '']]);
  assert.deepEqual(cups(['weigh-cotton']), [['sand', -4, ''], ['cotton', 6, '5']]);
  assert.deepEqual(cups(['weigh-cotton', 'weigh-sand']), [['sand', 6, '160'], ['cotton', 6, '5']]);
  assert.match(reading('tools', benchAction(benchStart('tools'), 'tool-ruler')), /אורך: 20 ס״מ/);
});
