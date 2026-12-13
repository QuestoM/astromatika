import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../choice-cursor.js', import.meta.url), 'utf8');
const style = readFileSync(new URL('../choice-cursor.css', import.meta.url), 'utf8');

function fixture() {
  const events = {}, observed = new Map(), panel = {querySelector: () => null};
  const parent = {closest: () => panel, parentElement: {}};
  const controls = [0, 1, 2].map(i => ({
    parentElement:parent, hidden:false, disabled:false, attributes:new Set(),
    closest(selector) { return selector.startsWith('[hidden]') && this.hidden ? this : null; },
    setAttribute(k) { this.attributes.add(k); },
    removeAttribute(k) { this.attributes.delete(k); },
    contains(node) { return node === this; },
    getBoundingClientRect() { return {top:i*50,left:0,bottom:i*50+45,right:150,width:150,height:45}; }
  }));
  const window = {innerWidth:320, innerHeight:480, addEventListener(type,fn) { events[type] = fn; }};
  const document = {
    addEventListener:window.addEventListener,
    querySelectorAll(selector) {
      this.selector = selector;
      return selector.endsWith(':enabled') ? controls.filter(c => !c.disabled) : controls;
    },
    elementFromPoint(x, y) { return controls[Math.floor(y/50)]; }
  };
  class MutationObserver {
    constructor(fn) { this.fn = fn; }
    observe(target) { observed.set(target, this.fn); }
    disconnect() { observed.clear(); }
  }
  vm.runInNewContext(source, {window,document,MutationObserver});
  return { ...window.AstroChoiceCursor, controls, events, observed, parent, panel, document, window,
    lit: () => controls.flatMap((c,i) => c.attributes.has('data-spoken-choice') ? [i] : []) };
}

test('only a player mark lights a choice, in screen order, without changing interaction or geometry', () => {
  const {mark,clear,lit,controls,observed} = fixture();
  controls[1].disabled = true;
  assert.deepEqual(lit(), []);
  assert.equal(observed.size,0);
  mark(2,3,'physics-inertia-predict-0');
  assert.deepEqual(lit(),[2]);
  mark(1,3,'physics-observe-inertia-clue');
  assert.deepEqual(lit(),[1]);
  assert.equal(controls[1].disabled,true);
  assert.deepEqual([...controls[1].attributes],['data-spoken-choice']);
  clear();
  clear();
  assert.deepEqual(lit(),[]);
  assert.equal(observed.size,0);
  assert.doesNotMatch(style,/\b(?:border|margin|padding|position|width|height|transform|display|pointer-events|font)\s*:/);
});

test('remaining choices skip the earlier answer without sorting semantic indices', () => {
  const {mark,lit,controls,document} = fixture();
  controls[0].disabled = true;
  mark(0,2,'case-shade-remaining-0');
  assert.deepEqual(lit(),[1]);
  assert.match(document.selector,/data-kn-id="case-shade"/);
  controls[0].disabled = false;
  controls[1].disabled = true;
  mark(1,2,'time-light-message-next');
  assert.deepEqual(lit(),[2]);
  assert.match(document.selector,/data-kn-id="time-light-message"/);
  mark(0,2,'time-light-message');
  assert.deepEqual(lit(),[]);
});

test('ambiguous, paginated, hidden, clipped and covered groups fail closed', () => {
  const id = 'quiz-nat-leaf-sugar';
  for (const change of [
    f => { f.controls[0].hidden = true; },
    f => { f.controls[0].checkVisibility = () => false; },
    f => { f.controls[2].parentElement = {}; },
    f => { f.document.elementFromPoint = () => ({}); },
    f => { f.panel.querySelector = () => ({}); },
    f => { f.window.innerHeight = 110; }
  ]) {
    const f = fixture();
    f.mark(1,3,id);
    assert.deepEqual(f.lit(),[1]);
    change(f);
    f.mark(1,3,id);
    assert.deepEqual(f.lit(),[]);
  }
  for (const args of [[0,3,'unknown'], [0,3,'comic-lyra-3'], [-1,3,id], [1.2,3,id], [3,3,id], [0,2,id], [0,3,null]]) {
    const f = fixture();
    f.mark(0,3,id);
    f.mark(...args);
    assert.deepEqual(f.lit(),[]);
  }
});

test('stage replacement, visibility, viewport and route changes clear with no stale marker', () => {
  const f = fixture();
  for (const reset of [() => f.observed.get(f.parent)(), () => f.observed.get(f.parent.parentElement)(), ...Object.values(f.events)]) {
    f.mark(2,3,'vocabulary-round-core:2/1/prompt');
    assert.deepEqual(f.lit(),[2]);
    reset();
    assert.deepEqual(f.lit(),[]);
    assert.equal(f.observed.size,0);
  }
});

test('each type of cue selects only its own answer controls', () => {
  const {mark,document} = fixture();
  for (const [id,fragment] of Object.entries({
    'knowledge-first-time-try':'demo-pick', 'case-shade-interpret':'data-stage="interpret"',
    'quiz-nat-leaf-sugar':'data-kn-id="nat-leaf-sugar"', 'comic-nitza-12-pick':'cb-actions',
    'physics-thermal-particles-predict-3':'data-sc="answer"', 'astronomy-rotation-predict-7':'data-sc="answer"',
    'physics-observe-free-fall-clue':'reading-answer', 'field-lunar-phases-question':'lesson-answer',
    'fieldcase-prism-ask':'case-answer', 'research-english-radio-between-3-n8ky52':'rq-choice',
    'research/logic/question/choose/1a':'inquiry-reason', 'research/logic/question/reason/1b':'rq-choice',
    'research/class-measure/map/unit-map/abc':'unit-open-', 'unit-density-try-2':'unit-answer-',
    'research-topics-kepler/logic/0':'rq-topic-list', 'five-first-balance-1-try':'orientation-choice',
    'five-hello-linear-race-try':'orientation-choice', 'five-transfer-growth-3-2':'data-transfer-id="five-transfer-growth-3-2"',
    'five-question-linear-2-123-operation':'data-five-option', 'feelings-observe-lost-eraser':'data-fl="observation"',
    'feelings-lens-lost-eraser':'data-fl="lens"', 'feelings-emotion':'data-fl="feeling"',
    'feelings-respond-newcomer-bench':'data-fl="response"', 'mid-hidden-caption-scene':'data-mdt-choice',
    'middot-duo-radio-second-2':'data-duo-cue="radio-second"', 'morse-pick-pair-22':'ms-pair',
    'morse-pick-letters-rx':'mi-choice', 'math-question-0-math-retry':'flight-option',
    'vocabulary-round-core:23/0/prompt':'vw-choices', 'city-pip-thank you':'vw-choices'
  })) {
    document.selector = '';
    mark(0,3,id);
    assert.ok(document.selector.includes(fragment),id);
  }
});
