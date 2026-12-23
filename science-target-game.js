import { initialScience, controlLabel } from './science-engine.js';
import { physicsAccess } from './physics-progression.js';
import { targetRound, practiceRound, roundLength } from './science-targets.js';
import { comparison, lookFor, observation } from './science-target-guide.js';
import { targetVoices } from './science-target-voice.js';
import { markUnitText, writeUnitReading, keepPunctuation, unitReadingParts } from './science-unit-readings.js';
import { scienceUnits } from './science-units.js';
import { scienceTipNarration } from './science-tip-narration.js';
import { markConcepts, mountConceptHelp } from './concept-help.js';
import { scienceConcepts, stationConcepts } from './science-glossary.js';
import { setDrawingScale } from './space-art.js';

const entries = {
  ...scienceConcepts, ...Object.fromEntries(Object.entries(scienceUnits).map(([id, unit]) => ['unit-' + id, unit])),
  'unit-kelvin': { ...scienceUnits.kelvin, more: scienceConcepts.kelvin.more },
  'unit-celsius': { ...scienceUnits.celsius, more: scienceConcepts.celsius.more },
};
const speech = s => unitReadingParts(s).map(p => p.id ? ' ' + scienceUnits[p.id].brief : p.text).join('');
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
const level = n => Math.floor(n / roundLength) + 1;
const guide = {
  inertia: 'הזיזי את המחוון עד שהעיגול ייכנס לטבעת הזהב. אז שגרי את המעבורת.',
  'lever-balance': 'כמו בנדנדה בגינה, אפשר לשבת קרוב לאמצע או רחוק ממנו. גררי את המשקולת הימנית עד לאיזון.',
  'electric-loop': 'כווני את ההתנגדות. קרבי את העיגול לדגל ואז הפעילי את המעגל.',
  'thermal-particles': 'גררי את המדחום כדי לכוון את המהירות. אפשר לגעת באטום כדי לעקוב אחריו.',
  'wave-rope': 'הזיזי את המחוון כדי לקרב או להרחיק שתי פסגות בחבל.',
  'lunar-phases': 'מצאי יום שבו הירח נראה מואר בדיוק כמו שביקשה הצלמת.',
};
// Short causal hints follow the setting the learner can actually change.
// In a two-dial challenge the closest working combination may use either dial.
const tips = {
  pulse:['קצרי את הדחיפה.', 'נסי דחיפה ארוכה יותר.'],
  height:['נסי להתחיל נמוך יותר.','נסי להתחיל גבוה יותר.'],
  temperature:['נסי לקרר את הגז.', 'נסי לחמם את הגז.'],
  frequency:['האטי את ניעור החבל.', 'נערי את החבל מהר יותר.'],
  depth:['קרבי את החיישן לפני הנוזל.', 'העמיקי את החיישן.'],
  distance:['נסי מרחק קצר יותר.', 'נסי מרחק גדול יותר.'],
  resistance:['נסי התנגדות קטנה יותר.', 'נסי התנגדות גדולה יותר.'],
  closed:['פתחי את המפסק.', 'סגרי את המפסק.'],
  hour:['נסי שעה מוקדמת יותר.', 'נסי שעה מאוחרת יותר.'],
  phase:['נסי כמה ימים קודם.', 'נסי כמה ימים אחר כך.'],
  force:['הקטיני את הכוח.', 'הגדילי את הכוח.'],
  speed:['נסי מהירות נמוכה יותר.', 'נסי מהירות גבוהה יותר.'],
  year:['שלחי מוקדם יותר.', 'שלחי מאוחר יותר.'],
  power:['החלישי את החימום.', 'הגבירי את החימום.'],
  arm:['קרבי את המשקולת לציר.', 'הרחיקי את המשקולת מהציר.'],
  hot:['הוסיפי פחות מים חמים.', 'הוסיפי יותר מים חמים.'],
  cold:['הוסיפי פחות מים קרים.', 'הוסיפי יותר מים קרים.'],
};
const startButton = {
  inertia:'שגרי את המעבורת', 'force-mass':'הזניקי את הגלשן', 'free-fall':'שחררי את הדפים',
  'lever-balance':'שחררי את הנדנדה', 'wave-rope':'נערי את החבל', 'ramp-energy':'שחררי את הקרונית',
  'sound-medium':'שלחי קריאה', 'mirror-ray':'הדליקי את הפנס',
  'echo-ranging':'השמיעי צליל', 'thermal-particles':'מדדי מהירות', 'light-travel':'שלחי את הגלויה',
  rotation:'צלמי את השמש', 'lunar-phases':'צלמי את הירח', 'electric-loop':'מדדי זרם',
  'spring-scale':'תלי את הסל', 'gear-train':'סובבי', 'pulley-lift':'הרימי את המטען',
  'mixing-cups':'ערבבי', 'friction-brake':'שחררי את המזחלת', 'charge-forces':'שחררי את הכדורים',
};
const shortLabels = {
  'lever-balance': {arm:'מרחק מהאמצע בצד ימין'},
  'compass-current':{radius:'מרחק המצפן מהתיל'},
  'tuning-beats':{difference:'הפרש התדרים'},
  rotation:{hour:'שעת הצילום'},
  seasons:{latitude:'מרחק מקו המשווה במעלות',season:'עונת השנה'},
  transit:{radius:'רדיוס ביחס לכוכב',impact:'גובה המעבר'},
  'solar-atlas':{planet:'כוכב לכת'},
};

// Routes and drafts remain attached to the same station as the investigation.
// This game never increments discoveries, clean predictions or seals.
export function mountTarget(root, api, area, scene) {
  const { id } = scene;
  const $ = selector => root.querySelector(selector);
  const physics = area === 'physics';
  const storageKey = 'astromatika.' + area + '.v1';
  const route = '#' + area + '/' + id;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();
  const opt = { signal:abort.signal };
  let round, best, settings, attempts, hit, helped, lastShot, updated, fromMission;
  let example = null;
  let pending = 0, frame = 0, t = 0, running = false;
  const initial = initialScience(api.load());
  const allowed = state => !physics || physicsAccess(state.scenes).available(id);

  root.classList.add('sc-host');
  root.dataset.science = area;
  root.innerHTML = `<section class="tg-game" aria-label="קליעה למטרה" style="--sc-ambient:url(./assets/${physics ? 'mechanics-bench' : 'sky-gallery'}.webp)">
    <header class="tg-head">
      <a class="tg-back">→ ${physics ? 'לניסוי' : 'לתצפית'}</a>
      <h1>${scene.title}</h1>
      <div class="tg-step" role="img"><span></span><b></b></div>
      <div class="tg-lights" aria-hidden="true">${'<i></i>'.repeat(roundLength)}</div>
    </header>
    <div class="tg-deck">
      <section class="tg-lab" aria-label="לוח המדידה">
        <div class="tg-view"><canvas role="img" width="800" height="400"></canvas>
          <span class="tg-veil" hidden>המכשיר ייחשף בהפעלה</span>
        </div>
        <div class="tg-gauge">
          <div class="tg-metrics">
            <div><span class="tg-mark">⚑</span><span class="tg-objective"></span> <strong class="tg-goal"></strong></div>
            <div><span class="tg-reading-type"></span> <strong class="tg-reading"></strong></div>
          </div>
          <div class="tg-track" dir="ltr" aria-hidden="true">
            <i class="tg-zone"></i><i class="tg-last" hidden></i><i class="tg-rider"></i>
          </div>
        </div>
      </section>
      <section class="tg-pilot">
        <div class="tg-intro">
          <div class="tg-host"><img src="./assets/crew-${physics ? 'nitza' : 'lyra'}.webp" alt=""><span>קליעה למטרה</span></div>
          <h2></h2>
          <p class="tg-message" role="status"></p>
        </div>
        <p class="tg-recap" hidden></p>
        <div class="tg-pad"><p class="tg-fixed"></p><div class="tg-dials"></div></div>
        <div class="tg-actions">
          <button type="button" class="tg-go"></button>
          <button type="button" class="tg-practice" hidden></button>
          <button type="button" class="tg-help">איך זה עובד?</button>
        </div>
        <p class="tg-rule"></p>
      </section>
      <section class="tg-pilot tg-example" hidden aria-labelledby="tg-example-title">
        <div class="tg-intro">
          <div class="tg-host"><img src="./assets/crew-${physics ? 'nitza' : 'lyra'}.webp" alt=""><span>ניסיון בלי ניקוד</span></div>
          <h2 id="tg-example-title"></h2>
          <p class="tg-message" id="tg-example-observe"></p>
        </div>
        <div class="tg-pad">
          <p class="tg-fixed"></p>
          <div class="tg-dial">
            <div><label for="tg-example-dial"></label><strong></strong></div>
            <div class="tg-range" dir="ltr">
              <button type="button" data-example-at="0" aria-label="בחזרה למדידה הראשונה">−</button>
              <input id="tg-example-dial" aria-describedby="tg-example-observe" type="range" min="0" max="1" step="1">
              <button type="button" data-example-at="1" aria-label="למדידה השנייה">+</button>
            </div>
          </div>
        </div>
        <div class="tg-actions">
          <button type="button" class="tg-return">בחזרה לאתגר</button>
          <button type="button" class="tg-switch">מחוון אחר</button>
        </div>
      </section>
    </div>
  </section>`;
  const shell = $('.tg-game'), canvas = $('canvas'), go = $('.tg-go'), help = $('.tg-help');
  const practice = $('.tg-practice');
  const pilot = $('.tg-pilot'), demo = $('.tg-example'), slider = $('#tg-example-dial');
  const ctx = canvas.getContext('2d');
  const glossary = mountConceptHelp(root, {
    entries, fallbackFocus: () => go,
    topics: key => key.startsWith('unit-') ? [] : stationConcepts[id]?.terms || [],
    narration: (key, expanded) => scienceTipNarration(key, expanded, area),
  });
  const view = scene.createView?.(draw);
  function save() {
    clearTimeout(pending);
    pending = 0;
    const state = initialScience(api.load());
    if (!allowed(state)) return;
    const other = state.scenes[id] || {};
    // A concurrent attempt on another device may be ahead of this one.
    if (newer(other.target)) return restore(other.target);
    // The saved checkpoint stays on the completed flag. Reload, leaving the
    // game and a remote save can never turn practice into an earned flag.
    if (round.variant) return;
    const run = other.run && ['tune','predict'].includes(other.run.phase) ?
      {...other.run, helped:true} : other.run;
    updated = Math.max(Date.now(), updated + 1);
    state.scenes[id] = {
      ...other, ...(run ? {run} : {}),
      revision: Math.max(updated, count(other.revision) + 1),
      target:{ best, updated, fromMission, hit, attempts, helped, lastShot, settings:{...settings} },
    };
    state.last = id;
    state.lastMode = 'target';
    api.save(state);
  }
  function newer(row) {
    return row && (count(row.best) > best || (row.best === best && count(row.updated) > updated));
  }
  function refresh() {
    const state = initialScience(api.load());
    if (!allowed(state)) {
      cancelAnimationFrame(frame);
      location.hash = '#' + area;
    } else if (newer(state.scenes[id]?.target)) {
      clearTimeout(pending);
      pending = 0;
      restore(state.scenes[id].target);
    }
  }
  function restore(record = {}) {
    if (example) hideExample();
    cancelAnimationFrame(frame);
    running = false;
    delete shell.dataset.ghost;
    best = count(record.best);
    updated = count(record.updated);
    fromMission = !!record.fromMission;
    hit = !!record.hit && best > 0;
    round = targetRound(scene, best - Number(hit));
    attempts = count(record.attempts);
    helped = !!record.helped;
    settings = {...round.start};
    for (const c of round.adjustable) {
      const value = record.settings?.[c.id];
      if (c.values.includes(value)) settings[c.id] = value;
    }
    lastShot = Number.isFinite(record.lastShot) ? record.lastShot : null;
    if (hit && round.result(settings) !== round.goal) {
      // An older checkpoint may predate a change of model or goal.
      return restore({best,updated,fromMission});
    }
    t = hit || lastShot === round.result(settings) ? scene.duration : 0;
    $('.tg-back').href = route + (fromMission ? '/mission' : '');
    render();
    speak();
  }
  function quantity(n) {
    if (id === 'seasons') return n < 60 ? n + ' דק׳' : Math.floor(n/60) + (n%60 ? ' ש׳ ' + (n%60) + ' דק׳' : ' שעות');
    if (id === 'lever-balance') return n === 0 ? 'איזון' : n < 0 ? 'שמאל למטה' : 'ימין למטה';
    return String(n) + (round.unit ? ' ' + round.unit : '');
  }
  function speak(auto = true) {
    if (round.variant && hit) {
      const text = 'בול גם בתרגול! ' + round.why + ' אפשר להמשיך או לנסות עוד תרגול.';
      const recordingId = 'target-'+area+'-practice';
      api.setNarration?.({id:recordingId+'-'+id, recordingId, ...targetVoices[recordingId], deviceText:speech(text), exactOnly:true, auto});
      return;
    }
    const special = round.stage === 0 && targetVoices['target-' + area + '-' + id];
    const key = hit ? round.stage === roundLength - 1 ? 'finish' : 'hit' :
      lastShot !== null ? lastShot < round.goal ? 'low' : 'high' :
      helped && round.result(settings) === round.goal ? 'help' : special ? id :
      !round.forecast ? 'hidden' : round.stage === 3 && round.adjustable.length > 1 ? 'twin' :
      round.stage === 0 || id === 'lever-balance' ? 'start' : 'again';
    const clip = 'target-' + area + '-' + key;
    const target = round.label + ' למטרה, ' + quantity(round.goal);
    const spokenAfter = hit ? round.why :
      (lastShot !== null ? 'נמדד, ' + quantity(lastShot) + '. ' : '') +
      (special ? '' : round.task + '. ') + target + '.';
    api.setNarration?.({id:clip, ...targetVoices[clip], spokenAfter:speech(spokenAfter), exactOnly:true, auto});
  }
  function dialLabel(c) {
    return shortLabels[id]?.[c.id] || c.label;
  }
  // The example borrows the instrument, never the student's settings,
  // score, current flag or last measurement. A new remote draft takes priority.
  function openExample(index = 0) {
    const trial = comparison(scene, round, index);
    if (!trial) return;
    glossary.close(false);
    api.stopNarration?.();
    example = {...trial, index, at:0};
    shell.dataset.frozen = 'false';
    pilot.hidden = true;
    demo.hidden = false;
    $('.tg-veil').hidden = true;
    $('.tg-last').hidden = true;
    $('.tg-rider').hidden = false;
    $('.tg-mark').textContent = '┃';
    $('.tg-objective').textContent = 'בהתחלה';
    $('.tg-reading-type').textContent = 'עכשיו';
    writeUnitReading($('.tg-goal'),quantity(trial.pair[0].result));
    $('#tg-example-title').textContent = 'דוגמה · ' + round.label;
    const fixed = demo.querySelector('.tg-fixed');
    fixed.hidden = !trial.other;
    if (trial.other) writeUnitReading(fixed,dialLabel(trial.other)+' · '+
      controlLabel(trial.other,trial.pair[0].params[trial.other.id]));
    demo.querySelector('label').textContent = dialLabel(trial.dial);
    slider.setAttribute('aria-label','דוגמה · '+dialLabel(trial.dial));
    $('.tg-switch').hidden = round.adjustable.length < 2;
    showMeasurement(0);
    slider.focus({preventScroll:true});
    narrateExample();
  }
  function narrateExample(auto = true) {
    const clip = 'target-'+area+(example.at ? '-compare' : '-try');
    const text = [round.label,$('#tg-example-observe').textContent,
      dialLabel(example.dial)+' '+demo.querySelector('.tg-dial strong').textContent,
      'בהתחלה '+quantity(example.pair[0].result), 'עכשיו '+quantity(example.pair[example.at].result)];
    api.setNarration?.({id:clip+'-'+example.index,recordingId:clip,...targetVoices[clip],
      deviceText:speech(text.join('. ')),exactOnly:true,auto});
  }
  function showMeasurement(at) {
    example.at = at;
    shell.dataset.example = at ? 'compared' : 'first';
    const {dial, pair} = example;
    const value = pair[at].params[dial.id];
    const label = controlLabel(dial,value);
    slider.value = at;
    slider.style.setProperty('--fill', at ? '100%' : '0%');
    slider.setAttribute('aria-valuetext',label+' · '+round.label+' '+speech(quantity(pair[at].result)));
    slider.previousElementSibling.disabled = !at;
    slider.nextElementSibling.disabled = !!at;
    writeUnitReading(demo.querySelector('.tg-dial strong'),String(label));
    const observe = $('#tg-example-observe');
    observe.textContent = at ? observation(round,dial) : lookFor[id]+' לחצי על הפלוס כדי להשוות.';
    markUnitText(observe);
    markConcepts(observe.parentNode,stationConcepts[id]?.terms || [],scienceConcepts);
    keepPunctuation(observe.parentNode);
    writeUnitReading($('.tg-reading'), quantity(pair[at].result));
    const first = pair[0].result < pair[1].result ? 12 : 88;
    $('.tg-zone').style.left = first+'%';
    $('.tg-rider').style.left = (at ? 100-first : first)+'%';
    draw();
  }
  function hideExample() {
    glossary.close(false);
    api.stopNarration?.();
    example = null;
    delete shell.dataset.example;
    pilot.hidden = false;
    demo.hidden = true;
    $('.tg-mark').textContent = '⚑';
  }
  function returnToChallenge() {
    hideExample();
    render();
    speak();
    help.focus({preventScroll:true});
  }
  slider.addEventListener('input',()=>{
    api.stopNarration?.();
    showMeasurement(Number(slider.value));
  },opt);
  slider.addEventListener('change',()=>narrateExample(!!example.at),opt);
  demo.addEventListener('click',event=>{
    const btn = event.target.closest('[data-example-at]');
    if (!btn || btn.disabled) return;
    showMeasurement(Number(btn.dataset.exampleAt));
    narrateExample(!!example.at);
    slider.focus({preventScroll:true});
  },opt);
  $('.tg-return').addEventListener('click',returnToChallenge,opt);
  $('.tg-switch').addEventListener('click',()=>openExample(1-example.index),opt);
  shell.addEventListener('keydown',e=>{
    if(e.key==='Escape' && example && !e.defaultPrevented && !root.querySelector('dialog[open]')) {
      e.preventDefault();
      returnToChallenge();
    }
  },opt);
  function render() {
    shell.dataset.practice = String(!!round.variant);
    const place = round.variant ? 'תרגול' : 'דגל ' + (round.stage + 1) + ' מתוך ' + roundLength;
    $('.tg-step').setAttribute('aria-label', 'סבב ' + level(round.number) + ' · ' + place);
    $('.tg-step span').textContent = 'סבב ' + level(round.number);
    $('.tg-step b').textContent = place;
    // What a hit is and what the lights count, once at the start of each round.
    $('.tg-rule').textContent = round.variant ? 'תרגול לא מדליק אור ולא מוחק אור שכבר נדלק.'
      : round.stage === 0 ? 'בול הוא מדידה ששווה בדיוק ליעד. כל בול מדליק אור, וחמישה אורות משלימים סבב.' : '';
    $('.tg-host span').textContent = round.variant ? 'תרגול נוסף' : 'קליעה למטרה';
    $('.tg-objective').textContent = 'יעד · ' + round.label;
    writeUnitReading($('.tg-goal'), quantity(round.goal));
    $('.tg-zone').style.left = position(round.goal);
    $('.tg-dials').innerHTML = round.adjustable.map((c,i) =>
      `<div class="tg-dial">
        <div><label for="tg-dial-${i}">${dialLabel(c)}</label><strong></strong></div>
        <div class="tg-range" dir="ltr">
          <button data-step="-1" aria-label="צעד אחד שמאלה · ${dialLabel(c)}">−</button>
          <input id="tg-dial-${i}" type="range" min="0" step="1" max="${c.values.length-1}" data-tg="${i}">
          <button data-step="1" aria-label="צעד אחד ימינה · ${dialLabel(c)}">+</button>
        </div>
      </div>`).join('');
    $('.tg-fixed').hidden = !round.fixed || hit;
    writeUnitReading($('.tg-fixed'), round.fixed);
    update();
  }
  function position(n) {
    return (100 * (n-round.low) / (round.high-round.low)) + '%';
  }
  function feedback() {
    if (hit) return round.why;
    if (running) return id === 'inertia' ? 'הזמן בדגם רץ מהר. עקבי אחרי המעבורת כשהמנוע כבה.' :
      'עקבי אחרי המכשיר. איפה ייעצר הסמן?';
    if (helped && round.result(settings) === round.goal) return 'כך אפשר להגיע לדגל. הפעילי את המכשיר וראי מה קורה.';
    if (lastShot !== null) {
      const lead = id === 'lever-balance' ? (lastShot < 0 ? 'שמאל ירד.' : 'ימין ירד.') :
        (lastShot < round.goal ? 'עוד לא הגעת לדגל.' : 'עברת את הדגל.') +
          (round.unit ? ' הפער: ' + quantity(Number(Math.abs(round.goal - lastShot).toFixed(4))) + '.' : '');
      const next = round.adjustable.find(c=>settings[c.id] !== round.solution[c.id]);
      if (!next) return lead;
      if (attempts > 1) return lead + ' בדוגמה שבכפתור ״איך זה עובד?״ אפשר להשוות שתי מדידות.';
      const up = next.values.indexOf(settings[next.id]) < next.values.indexOf(round.solution[next.id]);
      const fallback = round.adjustable.length === 1 ? 'הזיזי את המחוון' :
        next === round.adjustable[0] ? 'הזיזי את המחוון העליון' : 'הזיזי את המחוון התחתון';
      return lead + ' ' + (tips[next.id]?.[Number(up)] || fallback + (up ? ' ימינה.' : ' שמאלה.'));
    }
    if (!round.forecast && !helped) return 'הסמן מתחבא עד ההפעלה. כווני לפי מה שגילית קודם.';
    if (round.result(settings) === round.goal) return 'העיגול על הדגל! הפעילי את המכשיר כדי לבדוק.';
    if (round.adjustable.length > 1) return 'הפעם יש שני מחוונים. כווני אותם עד שהעיגול יגיע לדגל.';
    if (round.stage === 0) return guide[id] || lookFor[id]+' כווני את העיגול לדגל.';
    return 'הזיזי את המחוון עד שהעיגול יגיע לדגל. אז הפעילי את המכשיר.';
  }
  function update() {
    $('.tg-pad').hidden = hit;
    $('.tg-rule').hidden = hit || !$('.tg-rule').textContent;
    const summary = $('.tg-recap');
    summary.hidden = !hit;
    if (hit) {
      const parts = round.adjustable.map(c=>dialLabel(c) + ' · ' + controlLabel(c,settings[c.id]));
      writeUnitReading(summary, parts.join('   /   ') + '   ←   ' + quantity(round.goal));
    }
    const finish = hit && round.stage === roundLength-1;
    const measured = hit || lastShot !== null;
    const value = round.result(settings);
    const hidden = !round.forecast && !running && !measured && !helped;
    $('.tg-veil').hidden = !hidden;
    shell.dataset.frozen = String(hidden);
    const visible = measured || (!running && (round.forecast || helped));
    shell.dataset.hit = String(hit);
    $('.tg-lights').querySelectorAll('i').forEach((lamp, i) => {
      lamp.className = i < round.stage + Number(hit || !!round.variant) ? 'lit' : i === round.stage ? 'current' : '';
    });
    shell.dataset.running = String(running);
    shell.dataset.miss = String(!hit && measured);
    $('.tg-reading-type').textContent = measured ? 'נמדד' : running ? 'מודדות' : 'תחזית';
    writeUnitReading($('.tg-reading'), visible ? quantity(value) : '?');
    const rider = $('.tg-rider');
    rider.hidden = !visible;
    rider.style.left = position(value);
    const ghost = $('.tg-last');
    ghost.hidden = measured || !attempts || lastShot !== null || shell.dataset.ghost === undefined;
    $('.tg-intro h2').textContent = hit ? (round.variant ? 'בול גם בתרגול!' : finish ? 'כל האורות דולקים!' : 'בול!') : round.task;
    const message = $('.tg-message');
    const line = feedback();
    if (message.dataset.line !== line) {
      message.dataset.line = line;
      message.textContent = line;
      markUnitText(message);
      markConcepts(message.parentNode, stationConcepts[id]?.terms || [], scienceConcepts);
      keepPunctuation(message.parentNode);
    }
    root.querySelectorAll('[data-tg]').forEach((el,i) => {
      const c = round.adjustable[i], v = settings[c.id];
      el.value = c.values.indexOf(v);
      el.style.setProperty('--fill', (100*el.value/el.max) + '%');
      el.setAttribute('aria-valuetext',controlLabel(c,v));
      el.disabled = running;
      el.previousElementSibling.disabled = running || el.value === '0';
      el.nextElementSibling.disabled = running || el.value === el.max;
      writeUnitReading(el.closest('.tg-dial').querySelector('strong'),String(controlLabel(c,v)));
    });
    go.textContent = hit ? (finish ? 'סבב נוסף' : 'לדגל הבא ←') :
      running ? 'בדרך לדגל…' : startButton[id] || 'הפעילי ובדקי';
    go.disabled = running;
    practice.hidden = !hit && !round.variant;
    practice.disabled = running;
    practice.textContent = hit ? 'עוד תרגול' : round.stage === roundLength-1 ? 'לסבב הבא' : 'לדגל הבא';
    practice.setAttribute('aria-label',hit ? 'עוד תרגול באותה רמה' : practice.textContent+' · סיום התרגול');
    help.textContent = hit ? (finish ? 'בחזרה לתחנה' : 'הילוך חוזר') : 'איך זה עובד?';
    help.disabled = running;
    draw();
  }
  function draw() {
    if (!round || !ctx || abort.signal.aborted) return;
    const width = Math.max(800, Math.round(canvas.clientWidth * Math.min(2,devicePixelRatio)));
    if (width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width/2);
    }
    const k = width / 800;
    ctx.save();
    ctx.setTransform(k,0,0,k,0,0);
    ctx.clearRect(0,0,800,400);
    setDrawingScale(ctx, Math.min(canvas.clientWidth / 800, canvas.clientHeight / 400));
    // During the prediction, keep the instrument on its initial conditions.
    // Only launching an attempt reveals the previously hidden outcome.
    const frozen = !round.forecast && !running && !hit && !helped && lastShot === null;
    const p = example ? example.pair[example.at].params : frozen ? round.start : settings;
    const at = example ? scene.duration : t;
    scene.draw(ctx,p,at,view);
    if (!example && (id === 'inertia' || id === 'force-mass')) {
      const ship = id === 'inertia';
      const x = ship ? 74 + round.goal*95 : 73 + round.goal*74;
      const y = ship ? 130 : 110;
      ctx.strokeStyle = hit ? '#80ffbc' : '#ffe077';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x,y+30);
      ctx.lineTo(x+33,y+15);
      ctx.closePath();
      ctx.fill();
      ctx.setLineDash([5,6]);
      ctx.beginPath();
      ctx.moveTo(x,y+30);
      ctx.lineTo(x,ship ? 235 : 181);
      ctx.stroke();
    }
    ctx.restore();
    if (!running) canvas.setAttribute('aria-label', !example && frozen ? 'המכשיר ייחשף בהפעלה' : scene.readout(p,at));
  }
  function launch(replay = false) {
    api.stopNarration?.();
    running = true;
    t = 0;
    lastShot = null;
    update();
    let start;
    let lastMeter = -Infinity;
    const step = now => {
      start ??= now;
      const portion = reduced.matches ? 1 : Math.min(1,(now-start)/1750);
      t = scene.duration * portion;
      if (portion < 1) {
        if (round.sample) {
          const at = round.sample(settings,t);
          const rider = $('.tg-rider');
          rider.hidden = false;
          rider.style.left = position(at);
          if (now - lastMeter > 95) {
            writeUnitReading($('.tg-reading'),quantity(at));
            lastMeter = now;
          }
        }
        draw();
        frame = requestAnimationFrame(step);
        return;
      }
      running = false;
      if (!replay) {
        attempts++;
        lastShot = round.result(settings);
        hit = lastShot === round.goal;
        if (hit && !round.variant) best++;
      }
      update();
      save();
      speak();
      go.focus({preventScroll:true});
    };
    frame = requestAnimationFrame(step);
  }
  function advance() {
    restore({best, updated, fromMission});
    save();
    $('[data-tg]').focus({preventScroll:true});
  }
  go.addEventListener('click',() => {
    if (running) return;
    if (hit) advance();
    else launch();
  },opt);
  practice.addEventListener('click',() => {
    if (running) return;
    if (!hit) {
      if (round.variant) advance();
      return;
    }
    // A setting different from our example may have reached the same
    // measurement (e.g. morning and evening sun at the same altitude).
    round = practiceRound(scene,round,settings);
    settings = {...round.start};
    attempts = 0;
    helped = hit = false;
    lastShot = null;
    t = 0;
    delete shell.dataset.ghost;
    render();
    speak();
    $('[data-tg]').focus({preventScroll:true});
  },opt);
  help.addEventListener('click',() => {
    if (running) return;
    if (hit) {
      if (round.stage === roundLength-1) location.hash = $('.tg-back').hash;
      else launch(true);
      return;
    }
    openExample();
  },opt);
  function change(patch) {
    const edits = round.adjustable.filter(c => Number.isFinite(patch[c.id]));
    if (example || !edits.length || running || hit) return;
    api.stopNarration?.();

    const resetVoice = lastShot !== null || helped;
    if (lastShot !== null) {
      shell.dataset.ghost = '';
      $('.tg-last').style.left = position(lastShot);
    }
    for (const c of edits) {
      const v = patch[c.id];
      settings[c.id] = c.values.reduce((a,b) => Math.abs(v-a) <= Math.abs(v-b) ? a : b);
    }
    lastShot = null;
    t = 0;
    update();
    if (resetVoice) speak(false);
    clearTimeout(pending);
    pending = setTimeout(save,300);
  }
  $('.tg-dials').addEventListener('input',e => {
    if (!e.target.matches('[data-tg]')) return;
    const c = round.adjustable[Number(e.target.dataset.tg)];
    change({[c.id]:c.values[Number(e.target.value)]});
  },opt);
  $('.tg-dials').addEventListener('click',e => {
    if (!e.target.matches('[data-step]')) return;
    const el = e.target.parentElement.querySelector('input');
    const c = round.adjustable[Number(el.dataset.tg)];
    change({[c.id]:c.values[Number(el.value) + Number(e.target.dataset.step)]});
  },opt);
  // Reuse each instrument’s normalized hit geometry. The canvas is letterboxed
  // in tall viewports. Never map a tap in those margins to the nearest setting.
  function gesture(e) {
    if (example || running || hit || shell.dataset.frozen === 'true') return;
    const box = canvas.getBoundingClientRect();
    const k = Math.min(box.width/800,box.height/400);
    const x = (e.clientX-box.left-(box.width-800*k)/2)/(800*k);
    const y = (e.clientY-box.top-(box.height-400*k)/2)/(400*k);
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    if (e.type === 'pointerdown' && view?.pickAtom?.(800*x,400*y,t,settings.temperature,Math.min(36,Math.max(14,12/k)))) {
      draw();
      return;
    }
    change(scene.gesture(x,y,settings,view,t) || {});
  }
  if (scene.gesture) {
    canvas.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      gesture(e);
    },opt);
    canvas.addEventListener('pointermove',e=>{
      if (e.buttons === 1 && canvas.hasPointerCapture(e.pointerId)) gesture(e);
    },opt);
  }
  root.addEventListener('change',() => { if (pending) save(); },opt);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && pending) save();
  },opt);
  window.addEventListener('storage',e => { if (e.key === storageKey && !window.AstroAccounts?.status().user) refresh(); },opt);
  window.addEventListener('academy-progress-updated',e => { if (e.detail.keys.includes(storageKey)) refresh(); },opt);
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  document.fonts.ready.then(draw);
  const old = initial.scenes[id];
  restore({...old?.target, fromMission:initial.last === id && initial.lastMode === 'target' ?
    old?.target?.fromMission : !!(old?.run && !old.run.scored) || (initial.last === id && initial.lastMode === 'mission')});
  save();
  return () => {
    if (pending) save();
    cancelAnimationFrame(frame);
    observer.disconnect();
    abort.abort();
    glossary.dispose();
    view?.dispose();
    root.classList.remove('sc-host');
  };
}
