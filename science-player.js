import { secretSlot } from './secrets-catalog.js';
import { scienceVoice } from './science-narration.js';
import { replyBefore } from './answer-voices.js';
import { diagramLabels, setDrawingScale } from './space-art.js';
import { isolateAmounts, writeUnitReading, markUnitText, keepPunctuation, unitReadingParts, diagramReadingsVoice } from './science-unit-readings.js';
import { scienceUnits } from './science-units.js';
import { scienceTipNarration } from './science-tip-narration.js';
import { markConcepts, mountConceptHelp } from './concept-help.js';
import { scienceConcepts, stationConcepts } from './science-glossary.js';
import { scienceLessons } from './science-lessons.js';
import { physicsObservations, observationWindow } from './physics-observations.js';
import { scienceMapView, paintScienceMap, paintStationPreview, launchStation } from './science-voyage-map.js';
import { scienceVoyages } from './science-voyages.js';
import { scienceFieldNotes } from './science-field-notes.js';
import { science } from './science-tracks.js';
import { physicsAccess, physicsLevelFor, physicsLevels, sealGoal } from './physics-progression.js';
import { ideas, relatedInstruments } from './science-ideas.js';
import {
  controlLabel as labelValue,
  initialScience,
  lessonInProgress,
  needsFirstLesson,
  startLesson,
  sceneRecord,
  defaults,
  settings,
  snap,
  scenario,
  comparedDials,
  prepared,
  beginMission,
  commitPrediction,
  scienceChoiceOrder,
  finishComparison,
  finishObservation,
} from './science-engine.js';
import { progressSignature } from './progress-snapshot.js';
import { paginateBlocks } from './page-fragments.js';
import { load } from './storage.js';
import { everydayScience, everydayNarration, everydayPair } from './science-everyday.js';
import { extraDiscoveries } from './science-discoveries.js';
import { measures, dialName } from './science-measures.js';
import { icon } from './icons.js';

const glossaryEntries = {
  ...scienceConcepts,
  ...Object.fromEntries(Object.entries(scienceUnits).map(([id, entry]) => ['unit-' + id, entry])),
  'unit-kelvin': { ...scienceUnits.kelvin, more: scienceConcepts.kelvin.more },
  'unit-celsius': { ...scienceUnits.celsius, more: scienceConcepts.celsius.more },
};
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const btn = (act, txt, primary = false, attrs = '') =>
  '<button type="button" data-sc="' +
  act +
  '" ' +
  (primary ? 'class="sc-primary" ' : '') +
  attrs +
  '>' +
  esc(txt) +
  '</button>';
const link = (href, txt, primary = false) =>
  '<a class="sc-link' + (primary ? ' sc-primary' : '') + '" href="' + href + '">' + esc(txt) + '</a>';
// Name the physical action, so the first tap can answer the opening question.
const launchLabels = {
  inertia: 'שגרי את המעבורת',
  'force-mass': 'דחפי את הגלשנים',
  'free-fall': 'שחררי את הדפים',
  'ramp-energy': 'שחררי את הקרונית',
  'lever-balance': 'שחררי את הקורה',
  'wave-rope': 'הניעי את החבל',
  'sound-medium': 'שלחי צליל',
  'mirror-ray': 'האירי על המראה',
  'electric-loop': 'בדקי אם יש זרם',
  'compass-current': 'בדקי את המצפן',
  'thermal-particles': 'עקבי אחרי האטום',
  'liquid-pressure': 'מדדי את הלחץ',
  'charge-forces': 'בדקי את הכוחות',
  collision: 'הזניקי את העגלה',
  buoyancy: 'שחררי את הקובייה',
  melting: 'חממי את הקרח',
  photons: 'האירי על הלוח',
  'spring-scale': 'תלי את הסל',
  'gear-train': 'סובבי את הגלגל',
  'friction-brake': 'שגרי את המזחלת',
  'pendulum-clock': 'שחררי את המטוטלת',
  'pulley-lift': 'משכי בחבל',
  'echo-ranging': 'שלחי אות קולי',
  'refraction-tank': 'שלחי קרן אור',
  'converging-lens': 'האירי דרך העדשה',
  'tuning-beats': 'מדדי את הפעימות',
  'mixing-cups': 'מזגי את המים',
  'gas-piston': 'הפעילי את הבוכנה',
  'parallel-branches': 'מדדי את הזרם',
  'capacitor-charge': 'טעני את הקבל',
  rotation: 'סובבי את כדור הארץ',
  'lunar-phases': 'עקבי אחרי הירח',
  seasons: 'הריצי שנה שלמה',
  'orbital-periods': 'התחילי בהקפה',
  'light-travel': 'שלחי הבזק',
  'stellar-spectrum': 'מדדי את אור הכוכב',
  transit: 'עקבי אחרי האור',
  'solar-atlas': 'מדדי את הרוחב',
};
const p = (content) => '<p>' + esc(content) + '</p>';
// The visible order can be shuffled. Quote the saved, canonical choice only
// after answering, and distinguish it from the conclusion and its evidence.
const responseLine = (label, choice, missed = false) =>
  '<p class="sc-response ' + (missed ? 'sc-chosen' : 'sc-confirmed') + '"><strong>' +
  esc(label) + '</strong> <bdi>״' + esc(isolateAmounts(choice)) + '״</bdi></p>';
// An older cached recording list may have only the explanation. Never trade
// it for a verdict on its own, or preface a requested hint with "try again".
function withVerdict(cue, verdict) {
  if (!verdict || !window.AstroVoiceLines?.[cue.id]?.src) return cue;
  const response = replyBefore(cue.speaker, verdict, cue);
  return window.AstroVoiceLines[response.id]?.src ? { ...cue, ...response } : cue;
}
export function mountScience(root, api, area, scenes) {
  const meta = science[area],
    byId = new Map(scenes.map((s) => [s.id, s]));
  const path = api.path || [],
    requestedScene = byId.get(path[0]),
    mission = path[1] === 'mission';
  let store = initialScience(api.load());
  const isPhysics = area === 'physics';
  let celebrateChapter = 0;
  let access = physicsAccess(isPhysics ? store.scenes : {});
  const allowed = id => !isPhysics || access.available(id);
  let scene = requestedScene && allowed(requestedScene.id) ? requestedScene : undefined;
  const demonstration = requestedScene && scenario(requestedScene, { index: 0 });
  const fieldNote = requestedScene && scienceFieldNotes[requestedScene.id];
  const observation = isPhysics && requestedScene && physicsObservations[requestedScene.id];
  const readingWindow = observation && observationWindow(observation.region);
  let magnifiedReading = false;
  let readingCaptionOpen = false;
  let book = path[0] === 'notebook',
    overlay = '',
    drawingReturn = '',
    drawingRows = [],
    mapPage = 0,
    mapVoice = null,
    observedPaper = [],
    bookIndex = 0,
    noteView = book ? 'case' : 'fact',
    caseChoice = null,
    trialIndex = 0,
    readPage = 0,
    taskReading = false,
    dialsApart = '',
    toldAt = '',
    told = [],
    side = 'b',
    large = false;
  let rec = sceneRecord(scene && store.scenes[scene.id]);
  let savedScene = progressSignature(scene && store.scenes[scene.id]);
  let disposed = false,
    frame = 0,
    layoutFrame = 0,
    saveTimer = 0,
    playing = false,
    prevClock = null,
    t = 0,
    lastText = -1,
    audio = null,
    receiverBus = null,
    endSample = null,
    heard = false;
  let freeParams = scene ? settings(scene, rec.free?.params) : {};
  let hand = null;
  let sound = false,
    currentPanelKey = '',
    compareT = 0,
    comparePair = null,
    compareFrame = 0,
    compareClock = null,
    comparePlaying = false;
  let instrumentView = scene?.createView?.(scheduleLayout);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    abort = new AbortController(),
    opt = { signal: abort.signal };
  const $ = (s) => root.querySelector(s),
    teaching = () => lessonInProgress(rec.lesson),
    active = () => (mission && scene && !teaching() ? rec.run : null);
  const exploring = () => rec.lesson?.phase === 'observe' && rec.lesson.explore === true;
  const readingInstrument = () => observation && ['reading', 'readback'].includes(rec.lesson?.phase);
  function neutralHelpOnly() {
    const run = active();
    return teaching() && rec.lesson.phase === 'check' ||
      run && (!run.guided || run.phase === 'predict') && !['result', 'reveal'].includes(run.phase);
  }
  function stationGlossary() {
    if (book || overlay === 'book') return stationConcepts[orderedStations[bookIndex]];
    if (scene && (!overlay || overlay === 'fact' || overlay === 'model') && !neutralHelpOnly()) {
      return stationConcepts[scene.id];
    }
  }
  const glossary = mountConceptHelp(root, {
    entries: glossaryEntries,
    fallbackFocus: () => $('.sc-panel h2'),
    topics: id => id.startsWith('unit-') ? [] : stationGlossary()?.terms || [],
    allowDepth: () => !neutralHelpOnly(),
    narration: (id, expanded) => scienceTipNarration(id, expanded, area),
    onOpen() {
      stopSample();
      if (comparePlaying) {
        stopCompare();
        const playButton = $('[data-sc="compare-play"]');
        if (playButton) playButton.textContent = reviewPlayLabel();
      }
      if (!playing) return;
      stop(true);
      for (const button of root.querySelectorAll('[data-sc="play"]')) {
        button.textContent = teaching() || mission ? 'המשיכי את המדידה' : freePlayLabel();
      }
      publishVoice();
    },
  });
  const route = (id = '', guided = false) =>
    '#' + area + (id ? '/' + id : '') + (guided ? '/mission' : '');
  root.classList.add('sc-host');
  root.dataset.science = area;
  const currentRecord = (id) => sceneRecord(store.scenes[id]);
  const chapterGroups = isPhysics ? physicsLevels : meta.groups;
  const orderedStations = chapterGroups.flatMap(group => group.ids);
  if (book) {
    const firstNote = byId.has(path[1]) ? path[1] : store.last;
    bookIndex = Math.max(0, orderedStations.indexOf(firstNote));
  }
  const stationChapter = requestedScene ? chapterGroups.findIndex(group => group.ids.includes(requestedScene.id)) : -1;
  if (scene) {
    restoreRecord(store.scenes[scene.id]);
    if (mission && path[2] === 'next') {
      if (!teaching() && rec.run?.scored) {
        rec.run = null;
        beginMission(scene, rec);
        t = 0;
      }
      history.replaceState(history.state, '', route(scene.id, true));
    }
    if (!teaching() && !mission && rec.run && ['tune', 'predict'].includes(rec.run.phase)) rec.run.helped = true;
    persist(true);
  }
  function restoreRecord(record) {
    rec = sceneRecord(record);
    // A previous visit may contain a saved experiment without a lesson field.
    // Its existing route and checkpoint take precedence over first-visit guidance.
    if (needsFirstLesson(scene, rec)) rec.lesson = startLesson(scene);
    if (teaching()) {
      rec.lesson.params = settings(scene, rec.lesson.params);
      t = Math.min(scene.duration, Math.max(0, rec.lesson.t || 0));
    } else if (mission) {
      beginMission(scene, rec);
      t = Math.min(scene.duration, Math.max(0, rec.run.t || 0));
    } else {
      freeParams = settings(scene, rec.free?.params);
      t = Math.min(scene.duration, Math.max(0, rec.free?.t || 0));
    }
  }
  function persist(entering = false) {
    if (!scene) return;
    if (teaching()) rec.lesson.t = t;
    else if (mission && rec.run) rec.run.t = t;
    else rec.free = { params: { ...freeParams }, t };
    const fresh = initialScience(api.load());
    if (isPhysics && !physicsAccess(fresh.scenes).available(scene.id)) return;
    const other = fresh.scenes[scene.id];
    const snapshot = progressSignature(other);
    if (snapshot !== savedScene) {
      // Adopt a genuinely different checkpoint from the other tab or device.
      store = fresh;
      savedScene = snapshot;
      restoreRecord(other);
      return;
    }
    const mode = mission ? 'mission' : 'free';
    if (progressSignature(rec) !== snapshot) {
      rec.revision = Math.max(Date.now(), (rec.revision || 0) + 1);
      fresh.scenes[scene.id] = rec;
      savedScene = progressSignature(rec);
    } else if (!entering || (fresh.last === scene.id && fresh.lastMode === mode)) {
      return;
    }
    fresh.last = scene.id;
    fresh.lastMode = mode;
    store = fresh;
    if (isPhysics) access = physicsAccess(fresh.scenes);
    api.save(fresh);
  }
  function deferSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 180);
  }
  function holdValue() {
    const control = scene.controls.find((c) => c.id === scene.holdControl);
    return snap(control, (performance.now() - hand.started) / 1000);
  }
  function indicateThrust() {
    const id = scene.holdControl,
      v = freeParams[id];
    const input = $('.sc-visible [data-param="' + id + '"]'),
      out = $('.sc-visible [data-value="' + id + '"]');
    const display = labelValue(
      scene.controls.find((c) => c.id === id),
      v,
    );
    if (input) syncControl(scene.controls.find((c) => c.id === id), v);
    else writeUnitReading(out, display);
    syncBoard();
  }
  function releaseHand(key) {
    if (!hand || hand.key !== key) return;
    freeParams[scene.holdControl] = holdValue();
    hand = null;
    indicateThrust();
    const thrust = $('[data-hand]');
    if (thrust) thrust.setAttribute('aria-pressed', 'false');
    if (reduced.matches) t = scene.duration;
    paint(true);
    persist();
  }
  function beginHand(key) {
    if (hand || mission || teaching() || !scene.holdControl || overlay) return;
    stop();
    hand = { key, started: performance.now() };
    freeParams[scene.holdControl] = 0;
    t = 0;
    indicateThrust();
    const thrust = $('[data-hand]');
    if (thrust) thrust.setAttribute('aria-pressed', 'true');
    paint(true);
    if (!reduced.matches) {
      playing = true;
      prevClock = performance.now();
      frame = requestAnimationFrame(tick);
    }
    const pb = $('[data-sc="play"]');
    if (pb) pb.textContent = freePlayLabel();
  }
  function stop(save = false) {
    if (hand) releaseHand(hand.key);
    playing = false;
    prevClock = null;
    cancelAnimationFrame(frame);
    if (save) persist();
  }
  function valuesForFrame() {
    if (teaching()) {
      if (rec.lesson.phase === 'change') return rec.lesson.params;
      if (rec.lesson.phase === 'check' || rec.lesson.phase === 'explain') return demonstration[side];
      return rec.lesson.phase === 'repeat' ? demonstration.b : demonstration.a;
    }
    if (!mission) return freeParams;
    const r = rec.run,
      { a, b } = scenario(scene, r);
    if (r.phase === 'observe' || r.phase === 'predict') return a;
    if (r.phase === 'tune') return a;
    if (r.phase === 'result' && side === 'a') return a;
    return b;
  }
  function frameTime() {
    if (teaching()) return t;
    if (!mission) return t;
    const r = rec.run;
    if (r.phase === 'tune') return scene.duration;
    if (r.phase === 'predict' || r.phase === 'result') return scene.duration;
    return t;
  }
  // Letterbox in world coordinates; input uses the identical transform in reverse.
  function draw(canvas, s, params, at, sharedScale) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width * dpr)),
      h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const mainLesson = canvas.classList.contains('sc-instrument') && teaching() && !overlay;
    const closeup = mainLesson && readingInstrument() && magnifiedReading;
    const [viewX, viewY, worldWidth, worldHeight] = closeup ? readingWindow : [0, 0, 800, 400];
    const k = Math.min(w / worldWidth, h / worldHeight, (sharedScale ?? Infinity) * dpr);
    ctx.save();
    ctx.translate((w - worldWidth * k) / 2, (h - worldHeight * k) / 2);
    ctx.scale(k, k);
    ctx.translate(-viewX, -viewY);
    setDrawingScale(ctx, k / dpr);
    ctx.beginPath();
    ctx.rect(viewX, viewY, worldWidth, worldHeight);
    ctx.clip();
    // During a ruler-reading task, leave the scale visible before displaying
    // its written answer. The equivalent text is one tap away in the caption.
    if (mainLesson && rec.lesson.phase === 'reading' && !readingCaptionOpen && s.drawObservation) {
      s.drawObservation(ctx, params, at, instrumentView);
    } else {
      s.draw(ctx, params, at, instrumentView);
    }
    if (mainLesson && (!readingInstrument() || rec.lesson.readingClue || rec.lesson.phase === 'readback' || closeup)) {
      const [x, y, width, height] = readingInstrument() ? observation.region : scienceLessons[s.id].focus;
      const locator = canvas.parentElement.querySelector('[data-sc="lesson-object"]');
      if (locator) {
        // The hit area follows the drawn object through letterboxing and screen rotation.
        const scale = k / dpr;
        const hitWidth = Math.min(rect.width, Math.max(36, width * scale));
        const hitHeight = Math.min(rect.height, Math.max(36, height * scale));
        const centerX = rect.width / 2 + (x + width / 2 - 400) * scale;
        const centerY = rect.height / 2 + (y + height / 2 - 200) * scale;
        locator.style.left = Math.max(0, Math.min(rect.width - hitWidth, centerX - hitWidth / 2)) + 'px';
        locator.style.top = Math.max(0, Math.min(rect.height - hitHeight, centerY - hitHeight / 2)) + 'px';
        // Small labels can cover the entire paper or other specimen on a
        // phone. The frame and the matching panel action remain available.
        const above = centerY - hitHeight / 2 >= 30;
        const below = rect.height - centerY - hitHeight / 2 >= 30;
        locator.dataset.badge = scale < .48 || (!above && !below) ? 'none' : above ? 'above' : 'below';
        locator.style.width = hitWidth + 'px';
        locator.style.height = hitHeight + 'px';
      }
      // Corner marks point at the observation without covering the moving instrument.
      ctx.beginPath();
      for (const [cx, cy, dx, dy] of [
        [x, y, 1, 1], [x + width, y, -1, 1],
        [x, y + height, 1, -1], [x + width, y + height, -1, -1],
      ]) {
        ctx.moveTo(cx + dx * 15, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * 15);
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1c2737';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#fff19e';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
  function instrumentReading(params, at) {
    const run = active();
    const reading = run && (run.phase === 'result' || run.phase === 'reveal')
      ? scene.challenges[run.index].resultReading : null;
    return (reading ?? scene.readout)(params, at);
  }
  function paint(force = false) {
    const c = $('.sc-instrument');
    if (!scene || !c) return;
    const vals = valuesForFrame(),
      at = frameTime();
    draw(c, scene, vals, at);
    if (force || Math.abs(at - lastText) > 0.12) {
      lastText = at;
      if (scene.curiosity && !mission) {
        const slot = $('.sc-etching [data-secret-slot]');
        if (slot) {
          const canExplore = !playing && (!teaching() || ['change', 'explain'].includes(rec.lesson.phase));
          const hidden = !(canExplore && scene.curiosity.visible(vals, at));
          if (slot.hidden !== hidden) slot.hidden = hidden;
        }
      }
      syncTrialNote();
      const reading = isolateAmounts(instrumentReading(vals, at));
      const out = $('.sc-reading');
      writeUnitReading(out, reading);
      let looking = '';
      if (teaching() && rec.lesson.phase === 'observe') looking = scienceLessons[scene.id].look + ' ';
      if (teaching() && rec.lesson.phase === 'landmark') looking = fieldNote.object + '. ' + fieldNote.landmark + ' ';
      c.setAttribute('aria-label', scene.title + '. ' + looking + reading);
      const scrub = $('[data-scrub]');
      if (scrub) {
        scrub.value = String(Math.round((at / scene.duration) * 100));
        scrub.style.setProperty('--at', at / scene.duration);
      }
    }
  }
  function receiverCue(before, after) {
    if (!sound || window.AstroVoice?.muted || !audio || heard || !scene.audioArrival) return;
    const arrival = scene.audioArrival(valuesForFrame());
    if (arrival === null) return;
    if (before <= arrival && after >= arrival) {
      heard = true;
      const osc = audio.createOscillator(),
        g = audio.createGain(),
        now = audio.currentTime;
      osc.frequency.value = 460;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g).connect(receiverBus);
      osc.start(now);
      osc.stop(now + 0.15);
      osc.onended = () => {
        osc.disconnect();
        g.disconnect();
      };
    }
  }
  function sampleButton() {
    const button = $('[data-sc="instrument-sample"]');
    if (!button || !scene?.audition) return;
    button.disabled = !!window.AstroVoice?.muted;
    button.textContent = button.disabled ? 'הצליל מושתק' : endSample ? 'עצירת הצליל' : scene.audition.label;
    button.setAttribute('aria-pressed', String(!!endSample));
  }
  function stopSample() {
    if (!endSample) return;
    endSample();
    endSample = null;
    sampleButton();
  }
  function toggleSample() {
    if (endSample) return stopSample();
    if (!scene?.audition || neutralHelpOnly() || window.AstroVoice?.muted) return;
    window.AstroVoice?.stop();
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const cancel = scene.audition.play(audio, valuesForFrame(), stopSample);
    endSample = cancel;
    audio.resume().catch(() => { if (endSample === cancel) stopSample(); });
    sampleButton();
  }
  // A fast event (e.g. two seconds of motion) can finish before the spoken
  // observation. Keep the cue, timeline and keyboard focus until the learner
  // asks to inspect the result. Only update controls, never restart narration.
  function syncFirstLook() {
    if (!exploring()) return;
    const atEnd = t >= scene.duration;
    for (const button of root.querySelectorAll('[data-sc="play"]')) {
      button.textContent = playing ? 'השהיה' : reduced.matches
        ? atEnd ? 'להתחלה' : 'לסוף המדידה'
        : atEnd ? 'שוב מההתחלה' : t ? 'המשך המדידה' : 'הפעלה';
      button.classList.toggle('sc-primary', !rec.lesson.viewed || large);
    }
    const inspect = $('[data-sc="lesson-review"]');
    if (inspect) inspect.hidden = !rec.lesson.viewed;
  }
  function ended() {
    stop();
    if (exploring()) {
      const pausing = document.activeElement?.dataset.sc === 'play';
      rec.lesson.viewed = true;
      persist();
      syncFirstLook();
      // Nothing is left to pause. The next step comes under the same finger.
      if (pausing) $('[data-sc="lesson-review"]')?.focus({ preventScroll: true });
      return;
    }
    if (teaching()) {
      rec.lesson.phase = rec.lesson.phase === 'observe' ? (observation ? 'reading' : 'change') : 'check';
      large = false;
      side = 'b';
    } else if (mission) {
      if (rec.run.phase === 'observe') {
        finishObservation(scene, rec.run);
        t = scene.duration;
      } else if (rec.run.phase === 'reveal') {
        rec.run.t = t;
        const hadSeal = rec.mastered;
        finishComparison(scene, rec);
        if (isPhysics && !hadSeal && rec.mastered) {
          const fresh = initialScience(api.load()).scenes;
          const before = physicsAccess(fresh).seals;
          const count = physicsAccess({ ...fresh, [scene.id]: rec }).seals;
          if (count > before && physicsLevels.some(level => level.seals === count)) {
            rec.run.openedLevelAt = count;
            celebrateChapter = count;
          }
        }
        side = 'b';
      }
    }
    persist();
    render(true);
  }
  function tick(now) {
    if (disposed || !playing) return;
    if (prevClock === null) prevClock = now;
    const before = t;
    t = Math.min(scene.duration, t + (now - prevClock) / 1000);
    prevClock = now;
    if (hand) {
      freeParams[scene.holdControl] = holdValue();
      indicateThrust();
    }
    receiverCue(before, t);
    paint(t === scene.duration);
    if (t >= scene.duration) {
      ended();
      return;
    }
    frame = requestAnimationFrame(tick);
  }
  function freePlayLabel() {
    if (playing) return 'השהיה';
    if (scene.freeTrial && t === 0) return scene.freeTrial.release;
    if (reduced.matches) return t >= scene.duration ? 'לתמונת ההתחלה' : 'לתמונת הסיום';
    return t >= scene.duration ? 'שוב מההתחלה' : 'הפעילי את המכשיר';
  }
  function play() {
    if (playing) {
      stop(true);
      render();
      $('[data-sc="play"]')?.focus({ preventScroll: true });
      return;
    }
    if (reduced.matches) {
      if ((exploring() || (!mission && !teaching())) && t >= scene.duration) {
        t = 0;
        paint(true);
        persist();
        render();
        $('[data-sc="play"]')?.focus({ preventScroll: true });
        return;
      }
      t = scene.duration;
      paint(true);
      ended();
      return;
    }
    if (t >= scene.duration) t = 0;
    playing = true;
    prevClock = null;
    heard = false;
    render(false);
    $('[data-sc="play"]')?.focus({ preventScroll: true });
    frame = requestAnimationFrame(tick);
  }
  // Settings with a shared unit print it once, beside the chosen value.
  function optionFaces(c) {
    const parts = c.options.map(o => /^([\d.,]+)(?:\s+(.+))?$/u.exec(o.label));
    const shared = parts.every(Boolean) && new Set(parts.map(part => part[2])).size === 1;
    return { shared, faces: c.options.map((o, i) => shared ? parts[i][1] : o.label) };
  }
  const dialPosition = (c, value) => (value - c.min) / (c.max - c.min);
  // A few settings are all in sight and one tap away. A continuous one is a dial.
  function controlMarkup(c, value, target) {
    const goal = target === undefined ? '' : '<small class="sc-target" id="sc-goal-' + c.id + '" data-target="' + target +
      '" data-reached="' + (value === target) + '">יעד · ' + esc(isolateAmounts(labelValue(c, target))) + '</small>';
    const described = goal ? ' aria-describedby="sc-goal-' + c.id + '"' : '';
    const { shared, faces } = c.options ? optionFaces(c) : { shared: true };
    const name = '<span id="sc-name-' + c.id + '">' + esc(c.label) + '</span>';
    const head = '<div class="sc-control-head"><span class="sc-param-label">' +
      (c.options ? name : '<label for="sc-param-' + c.id + '">' + esc(c.label) + '</label>') + goal + '</span>' +
      (shared ? '<output aria-live="off" data-value="' + c.id + '">' + esc(isolateAmounts(labelValue(c, value))) + '</output>' : '') +
      '</div>';
    const open = '<div class="sc-control" data-keep-together' + (goal ? ' data-goal' : '') + ' aria-label="' + esc(c.label) + '">';
    if (c.options) return open + head +
      '<div class="sc-options" data-count="' + c.options.length + '" role="radiogroup" aria-labelledby="sc-name-' + c.id + '"' + described +
      ' style="--face:' + Math.max(...faces.map(face => face.length)) + '">' +
      c.options.map((o, i) => '<label' + (o.value === target ? ' data-aim' : '') + '><input type="radio" name="sc-param-' + c.id +
        '" data-param="' + c.id + '" value="' + o.value + '"' + (o.value === value ? ' checked' : '') +
        ' aria-label="' + esc(o.label) + '"><span aria-hidden="true">' + esc(isolateAmounts(faces[i])) + '</span></label>').join('') +
      '</div></div>';
    return open + head +
      '<span class="sc-dial" style="--at:' + dialPosition(c, value) + (goal ? ';--sc-stop:' + dialPosition(c, target) : '') + '">' +
      '<input id="sc-param-' + c.id + '" type="range" dir="ltr"' + described + ' aria-valuetext="' + esc(labelValue(c, value)) +
      '" data-param="' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' +
      (mission || teaching() ? c.missionStep || c.step : c.step) + '" value="' + value + '">' +
      (goal ? '<span class="sc-stop" aria-hidden="true"></span>' : '') + '</span></div>';
  }
  function syncControl(c, value) {
    // Only one group of radio buttons may own the checked setting.
    const inputs = root.querySelectorAll('.sc-visible [data-param="' + c.id + '"]');
    if (!inputs.length) return;
    const display = labelValue(c, value);
    for (const input of inputs) {
      if (input.type === 'radio') input.checked = Number(input.value) === value;
      else {
        input.value = String(value);
        input.setAttribute('aria-valuetext', display);
        input.parentElement.style.setProperty('--at', dialPosition(c, value));
      }
    }
    const control = inputs[0].closest('.sc-control');
    writeUnitReading(control.querySelector('output'), display);
    const goal = control.querySelector('[data-target]');
    if (goal) {
      const reached = String(value === Number(goal.dataset.target));
      if (goal.dataset.reached !== reached) {
        goal.dataset.reached = reached;
        if (reached === 'true' && !reduced.matches) {
          control.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(.98)' }, { transform: 'scale(1)' }], 240);
        }
      }
    }
  }
  function updateParams(patch) {
    stopSample();
    const r = active();
    if (r && r.phase !== 'tune' || teaching() && rec.lesson.phase !== 'change') return;
    if (!r && !teaching() && (scene.freeTrial || scene.originControl && scene.originControl in patch)) {
      stop();
      t = 0;
      const b = $('[data-sc="play"]');
      if (b) b.textContent = freePlayLabel();
    }
    const allowed = teaching() ? demonstration.changed : r ? scenario(scene, r).changed : scene.controls;
    const values = teaching() ? rec.lesson.params : r ? r.params : freeParams;
    for (const c of allowed) {
      if (!(c.id in patch)) continue;
      values[c.id] = snap(c, patch[c.id]);
      syncControl(c, values[c.id]);
    }
    const next = $('[data-sc="lesson-run"], [data-sc="predict"]');
    if (next) {
      const { label, ready } = tuningAction(r);
      next.textContent = label;
      next.classList.toggle('sc-primary', ready);
    }
    syncBoard();
    paint(true);
    deferSave();
  }
  function atlas() {
    const view = scienceMapView(area, path, meta, byId, store, access);
    mapVoice = view.voice;
    return view.html;
  }
  function mapLayout(pageDelta = 0) {
    mapPage = paintScienceMap(root, mapPage, pageDelta, byId);
  }
  // Keep live range inputs mounted when a late font, caption or viewport
  // resize remeasures the same logical page. Replacing one during a drag
  // loses pointer capture and can also lose keyboard focus.
  function showBlocks(sheet, blocks) {
    const old = [...sheet.children];
    const nodes = blocks.map(block => {
      // A dial is the same dial wherever the page puts it.
      const key = block.querySelector('[data-param]')?.dataset.param ||
        [block.dataset.block, block.dataset.word ?? '', block.hasAttribute('data-keep-together') ? 'whole' : block.textContent.length].join('/');
      const existing = old.find(node => node.dataset.pageItem === key);
      if (existing) return existing;
      const node = block.cloneNode(true);
      node.dataset.pageItem = key;
      // A checked copy in the measuring sheet would clear a group of the same name.
      for (const option of node.querySelectorAll('input[type=radio]')) option.name += '-live';
      return node;
    });
    for (const node of [...sheet.childNodes]) if (!nodes.includes(node)) node.remove();
    nodes.forEach((node, index) => {
      if (node !== sheet.children[index]) sheet.insertBefore(node, sheet.children[index] || null);
    });
  }
  // Pages are measured against all the height the panel could give them. The
  // chosen page then takes only the room it needs, so its action follows it.
  function fitPanel(move = '') {
    const panel = $('.sc-panel');
    if (!panel?.clientWidth || !$('template[data-content]')) return;
    const bench = panel.closest('.sc-bench');
    const frames = [panel, panel.parentElement];
    const place = [currentPanelKey, root.clientWidth, root.clientHeight].join('|');
    const measure = () => {
      for (const frame of frames) frame.classList.add('sc-measuring');
      fitPages(panel, bench, move, place);
      for (const frame of frames) frame.classList.remove('sc-measuring');
    };
    const glass = bench && !large && $('.sc-view');
    const lower = height => glass?.offsetWidth && glass.offsetHeight < height;
    measure();
    // Before an upright drawing shrinks to a strip, the dials move to a page of
    // their own, and then the table keeps only the measurement in the drawing.
    if (upright() && lower(88) && $('template[data-content]').content.querySelector('.sc-control')) {
      if (dialsApart !== place) {
        dialsApart = place;
        measure();
      }
      if (lower(88)) bench.classList.add('sc-one-row');
    }
    // A sliver of a drawing shows nothing. The table can use its height.
    if (lower(48)) bench.classList.add('sc-no-glass');
    if (scene && !overlay && !book) {
      const values = teaching() ? rec.lesson.params : mission ? rec.run.params : freeParams;
      for (const c of scene.controls) syncControl(c, values[c.id]);
    }
  }
  // The instrument stands above its page and not beside it.
  const upright = () => root.clientWidth <= 760 && root.clientWidth <= 1.29 * root.clientHeight;
  function fitPages(panel, bench, move, place) {
    const m = $('.sc-measure'),
      v = $('.sc-visible'),
      n = $('.sc-pages'),
      foot = $('.sc-foot'),
      tpl = $('template[data-content]');
    const [previous, status, next] = n.children;
    const dialOn = page => page.some(block => block.querySelector('[data-param]'));
    const selectedControl = !move && (v.contains(document.activeElement) && document.activeElement.dataset.param ||
      v.dataset.selectedControl);
    const activeControl = selectedControl || (!move && v.querySelector('[data-param]')?.dataset.param);
    const dials = [...tpl.content.querySelectorAll('.sc-control')];
    const { clientWidth: width, clientHeight: height } = root;
    const stacked = bench && !large && upright();
    const compact = stacked && width <= 560 && height <= 640;
    // A phone held sideways has width to give a page, but hardly any height.
    const sideways = bench && !large && !stacked && height <= 430;
    const answers = panel.querySelector('.sc-actions [data-choice]');
    const quiz = answers && overlay !== 'hint' &&
      (stacked || bench && !large && width <= 760 && height <= 380 && width >= 1.3 * height);
    // On a phone the page can open over the drawing. Dials only do so when they
    // would shrink the drawing to a strip or be scattered over several pages.
    const unfolds = quiz || stacked && (compact || dialsApart === place || !dials.length) || sideways && !dials.length;
    if (!unfolds) taskReading = false;
    const arrange = (...states) => {
      for (const state of ['quiz-preview', 'task-reading', 'open-sheet', 'glass-only', 'task-only', 'clue-only', 'clue-alone', 'no-extras', 'short-reference', 'lean', 'brief', 'one-row', 'no-glass'])
        bench?.classList.toggle('sc-' + state, states.includes(state));
    };
    arrange(taskReading && dials.length ? 'task-reading' : '');
    delete n.dataset.expand;
    n.hidden = !taskReading;
    for (const part of n.children) part.hidden = false;
    next.textContent = 'הבא ←';
    const blocks = [...tpl.content.children].map((source, index) => {
      const block = source.cloneNode(true);
      block.dataset.block = index;
      return block;
    });
    const show = nodes => {
      showBlocks(v, nodes);
      m.style.bottom = '';
      m.replaceChildren();
    };
    m.replaceChildren(...blocks);
    // How much of the title, the text and the buttons would be cut off. A phone's
    // drawing can give up part of its height before anything is divided.
    const missing = () => Math.max(0, m.scrollHeight - m.clientHeight) +
      Math.max(0, foot.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom + parseFloat(getComputedStyle(panel).paddingBottom));
    const spare = () => {
      const glass = stacked && $('.sc-view');
      return 1 + (glass ? Math.max(0, glass.offsetHeight - Math.max(92, glass.offsetWidth * (dials.length ? .34 : .27))) : 0);
    };
    // What a crowded page gives up, in this order. A photographed measurement
    // keeps its setting and leaves the rest to the comparison. An explanation comes
    // before invitations elsewhere. A clue sends her back to the measurements, so
    // the answers step aside and then the question. A dial matters more than its
    // heading and the small print.
    const view = bench && !large && $('.sc-view');
    const flattened = () => view.offsetWidth && view.offsetHeight < Math.max(120, view.offsetWidth * .27);
    const without = [];
    if (view && !teaching() && !active() && rec.reference && (flattened() || missing() > spare())) {
      without.push('short-reference');
      arrange(...without, taskReading && dials.length ? 'task-reading' : '');
    }
    for (const [state, possible] of [
      ['no-extras', panel.querySelector('.sc-extra')],
      ['clue-only', answers && overlay === 'hint'], ['clue-alone', answers && overlay === 'hint'],
      ['lean', (sideways || stacked) && dials.length],
    ]) {
      if (!possible || missing() <= spare()) continue;
      without.push(state);
      arrange(...without, taskReading && dials.length ? 'task-reading' : '');
    }
    // Upright the heading only makes way when that keeps every dial on one page.
    if (stacked && without.at(-1) === 'lean' && missing() > spare()) {
      without.pop();
      arrange(...without, taskReading && dials.length ? 'task-reading' : '');
    }
    if (!taskReading && missing() <= spare()) {
      show(blocks);
      return;
    }
    if (unfolds && !taskReading && dials.length && selectedControl) {
      // Her hand is on a dial that no longer fits, for example after a rotation.
      taskReading = true;
      fitPages(panel, bench, '', place);
      return;
    }
    if (unfolds && !taskReading) {
      // The instrument stays first. One tap opens the whole page.
      arrange(...without, quiz ? 'quiz-preview' : '');
      readPage = 0;
      n.hidden = false;
      n.dataset.expand = '';
      previous.hidden = status.hidden = true;
      next.disabled = false;
      next.textContent = quiz ? 'לבחירת תשובה ←' : dials.length ? 'לכוון את המכשיר ←'
        : overlay === 'model' ? 'מה המודל מניח? ←' : listing() ? 'לכל הקריאות ←' : tpl.content.querySelector('.sc-response') ? 'להסבר ←' : 'לכל ההנחיות ←';
      m.replaceChildren(...blocks.filter(block => !dialOn([block])));
      while (m.lastElementChild && missing() > spare()) m.lastElementChild.remove();
      const goal = !m.lastElementChild && tpl.content.querySelector('.sc-target');
      if (goal) {
        const line = document.createElement('p');
        line.textContent = goal.textContent;
        m.append(line);
        if (missing() > spare()) line.remove();
      }
      told = [...m.children].map(block => block.dataset.block);
      toldAt = place;
      show([...m.children]);
      if (move) v.dataset.selectedControl = '';
      return;
    }
    // Instructions she has just read beside the drawing leave their room to the dials.
    const pending = taskReading && dials.length && toldAt === place
      ? blocks.filter(block => !told.includes(block.dataset.block)) : blocks;
    let list = [pending];
    if (taskReading) {
      // Give up as little of the experiment as the page allows: a dial keeps the
      // drawing and the live number, answers keep the table of measurements even
      // at the cost of its tools and the small print. Without room for the table
      // at least the drawing she is asked about stays above them.
      const steps = dials.length ? [[], ['open-sheet'], ['open-sheet', 'one-row'], ['open-sheet', 'task-only']].map(step => ['task-reading', ...step])
        : [['open-sheet'], ['open-sheet', 'brief'], ...(stacked ? [['open-sheet', 'glass-only']] : []), ['open-sheet', 'task-only']];
      for (const step of steps) {
        arrange(...without, ...step);
        next.hidden = status.hidden = true;
        m.style.bottom = '';
        m.replaceChildren(...pending);
        const room = spare();
        if (missing() <= room) break;
        next.hidden = status.hidden = false;
        m.style.bottom = 1 - room + 'px';
        const whole = dials.every(control => {
          m.replaceChildren(control.cloneNode(true));
          return m.scrollHeight <= m.clientHeight + 1;
        });
        if (step === steps.at(-1) || dials.length && whole) {
          list = paginateBlocks(m, pending);
          break;
        }
      }
    } else {
      n.hidden = false;
      // Two dials belong on one page, so a page may also use the drawing's spare height.
      m.style.bottom = 1 - spare() + 'px';
      list = paginateBlocks(m, blocks);
      if (stacked && dials.length && list.length > 1) {
        // Rather than one dial here and one there, they get a page of their own.
        dialsApart = place;
        fitPages(panel, bench, move, place);
        return;
      }
    }
    if (move === 'trial-result') {
      // A phone in landscape can put the result on the next sheet. Bring it
      // into view immediately after the learner changes the setting.
      readPage = list.findIndex(page => page.some(block => block.matches('.sc-field-result')));
    } else if (dials.length && (activeControl || move === 'expand')) {
      const anchor = activeControl || dials[0].querySelector('[data-param]').dataset.param;
      const samePage = list.findIndex(page => page.some(block => block.querySelector('[data-param]')?.dataset.param === anchor));
      if (samePage >= 0) readPage = samePage;
    }
    readPage = clampPage(readPage, list.length);
    show(list[readPage] || []);
    if (move) v.dataset.selectedControl = v.querySelector('[data-param]')?.dataset.param || '';
    previous.textContent = taskReading && !readPage ? '↩ חזרה לניסוי' : '→ הקודם';
    previous.disabled = !taskReading && readPage === 0;
    status.textContent = readPage + 1 + ' / ' + list.length;
    next.disabled = readPage >= list.length - 1;
    if (!next.disabled) {
      const upcoming = list[readPage + 1][0];
      if (upcoming?.matches('.sc-reason')) next.textContent = 'למה? ←';
      if (upcoming?.matches('.sc-seal')) next.textContent = 'לחותם ←';
      if (upcoming?.matches('.sc-confirmed')) next.textContent = 'מה קרה? ←';
    }
  }
  function clampPage(i, len) {
    return Math.max(0, Math.min(i, len - 1));
  }
  function panel(title, content, action = '', prediction = false) {
    const quiz = prediction || !overlay && ['reading', 'check'].includes(teaching() && rec.lesson.phase);
    const guide = teaching() && !overlay && !book;
    return (
      '<section class="sc-panel' + (prediction ? ' sc-prediction-panel' : '') + (quiz ? ' sc-quiz' : '') + (guide ? ' sc-guidance' : '') + '">' +
      (prediction ? '<h2 class="sc-prediction-prompt" id="sc-prediction-prompt" tabindex="-1">' : '<h2 tabindex="-1">') +
      (guide
        ? '<img class="sc-guide-face" data-voice-speaker="' + (area === 'physics' ? 'nitza' : 'lyra') + '" alt="" src="./assets/crew-' + (area === 'physics' ? 'nitza' : 'lyra') + '.webp">'
        : '') + esc(title) +
      '</h2>' +
      '<div class="sc-paper"><div class="sc-sheet sc-visible"></div><div class="sc-sheet sc-measure" aria-hidden="true" inert></div></div>' +
      '<template data-content>' +
      content +
      '</template><div class="sc-foot"><div class="sc-pages" hidden>' +
      btn('read-prev', '→ הקודם') +
      '<span aria-live="polite"></span>' +
      btn('read-next', 'הבא ←') +
      '</div><div class="sc-actions"' +
      (prediction ? ' role="group" aria-labelledby="sc-prediction-prompt"' : '') + '>' +
      action +
      '</div></div></section>'
    );
  }
  // Where she is in the visit, in the same place on the tour and on a mission.
  function progress() {
    const lesson = teaching() && rec.lesson.phase, run = active();
    if (!lesson && !run) return '';
    const mystery = run && scene.challenges[run.index].kind === 'mystery';
    const steps = lesson ? ['מכירות את המכשיר', 'מודדות פעם אחת', 'משנות ומודדות', 'משוות תוצאות']
      : mystery ? ['מודדות את א׳', 'מפענחות', 'בודקות'] : ['מודדות את א׳', 'משנות', 'חוזות', 'בודקות'];
    const at = lesson ? { intro:1, landmark:1, observe:2, reading:2, readback:2, change:3, repeat:3, check:4, explain:4 }[lesson]
      : { observe:1, tune:2, predict: mystery ? 2 : 3 }[run.phase] || steps.length;
    return '<span class="sc-steps" role="img" aria-label="שלב ' + at + ' מתוך ' + steps.length + ' · ' + steps[at - 1] + '">' +
      steps.map((_, i) => '<i' + (i + 1 === at ? ' data-now' : i + 1 < at ? ' data-past' : '') + '></i>').join('') +
      '<span class="sc-step-name">' + steps[at - 1] + '</span></span>' + (run ? sealMeter() : '');
  }
  // A seal needs two independent predictions in different experiments.
  const sealRow = (earned, all) => Array.from({length: all}, (_, i) => '<i' + (i < earned ? ' data-earned' : '') + '>✦</i>').join('');
  const sealSlots = () => sealRow(rec.mastered ? 2 : rec.clean.length, 2);
  function sealMeter() {
    const count = Math.min(2, rec.clean.length);
    const words = rec.mastered ? 'החותם הושג' : count + ' מתוך 2 לחותם';
    return '<span class="sc-seal-meter" role="img" aria-label="' + (rec.mastered ? 'חותם התחנה הושג'
      : 'תחזיות עצמאיות לחותם התחנה: ' + count + ' מתוך 2') + '">' + sealSlots() + '<span>' + words + '</span></span>';
  }
  function stationHead(name) {
    const working = scene && !book && (!overlay || overlay === 'hint');
    return (
      '<header class="sc-station-head"><a class="sc-back" href="' +
      route(book ? 'map/' + (chapterGroups.findIndex(group => group.ids.includes(orderedStations[bookIndex])) + 1)
        : stationChapter < 0 ? 'map' : 'map/' + (stationChapter + 1)) +
      '" aria-label="חזרה למפת המסע">' + icon('right') + '<span>למפה</span></a><h1>' +
      esc(name) +
      '</h1>' +
      (working ? '<div class="sc-station-tools">' + progress() +
        // The game asks for a skill she meets on the tour, so it waits until then.
        (!mission && !teaching() ? '<a class="sc-play-target" href="' + route(scene.id) + '/target">◎ <span>קליעה למטרה</span></a>' : '') +
        (teaching() ? btn('lesson-skip', 'דילוג', false, 'aria-label="דילוג על ההדרכה"')
          : overlay ? '' : btn('lesson-replay', 'סיור עם ' + meta.host)) + '</div>' : '') +
      '</header>'
    );
  }
  function canCompareFree() {
    return rec.reference && scene.controls.some((c) => rec.reference[c.id] !== freeParams[c.id]);
  }
  const compareLabel = () => canCompareFree() ? 'השווי למצולם' : 'כווני אחרת והשווי';
  function rememberReference() {
    stop();
    rec.reference = { ...freeParams };
    persist();
    render();
    ($('.sc-visible [data-param]') || $('[data-sc="pin"]'))?.focus({ preventScroll: true });
  }
  function stopCompare() {
    cancelAnimationFrame(compareFrame);
    comparePlaying = false;
    compareClock = null;
  }
  function canReviewFirst() {
    return teaching() ? ['reading', 'change'].includes(rec.lesson.phase) : mission && ['tune', 'predict'].includes(rec.run?.phase);
  }
  function openFirstReading() {
    if (!scene || !canReviewFirst()) return;
    const baseline = teaching() ? demonstration.a : scenario(scene, rec.run).a;
    stop(true);
    comparePair = [baseline];
    compareT = scene.duration;
    overlay = 'first-reading';
    render();
    $('[data-compare-time]')?.focus({ preventScroll: true });
  }
  const reviewing = () => overlay === 'first-reading' || overlay === 'compare';
  // The list of readings repeats one moment in words, so the drawing keeps still.
  const listing = () => overlay === 'diagram-readings';
  // A hint, the account of the model and that list open beside the instrument.
  // Only the readings of a comparison need a page of their own.
  const inRoom = () => !overlay || overlay === 'hint' || overlay === 'model' || listing() && !drawingReturn;
  function reviewPlayLabel() {
    if (comparePlaying) return 'השהיה';
    if (overlay === 'first-reading') return reduced.matches ? 'צעד בזמן' : 'הרצה חוזרת';
    return reduced.matches ? 'צעד משותף' : 'הרצה משותפת';
  }
  function openCompare() {
    if (!scene) return;
    if (teaching()) {
      if (rec.lesson.phase !== 'check' && rec.lesson.phase !== 'explain') return;
      comparePair = [demonstration.a, demonstration.b];
    } else if (mission) {
      if (rec.run.phase !== 'result') return;
      const { a, b } = scenario(scene, rec.run);
      comparePair = [a, b];
    } else {
      if (!canCompareFree()) return;
      comparePair = [settings(scene, rec.reference), { ...freeParams }];
    }
    stop(true);
    compareT = teaching() ? 0 : scene.duration;
    overlay = 'compare';
    readPage = 0;
    render();
    $('[data-compare-time]')?.focus({ preventScroll: true });
  }
  function comparison() {
    const firstOnly = overlay === 'first-reading';
    const changes = firstOnly ? scene.controls : teaching() || mission ? experiment().controls
      : scene.controls.filter(c => comparePair[0][c.id] !== comparePair[1][c.id]);
    const cards = comparePair
      .map((values, i) => {
        return (
          '<figure class="sc-duet-card"><figcaption><b>' +
          (i ? 'מדידה ב׳' : 'מדידה א׳') +
          '</b> ' +
          changes.map((c) => esc(c.label) + ' · ' + esc(labelValue(c, values[c.id]))).join(' / ') +
          '</figcaption>' +
          '<div><canvas data-duet="' +
          i +
          '" role="img" aria-label="הדמיה השוואתית"></canvas></div><output aria-live="off" data-duet-value="' +
          i +
          '"></output></figure>'
        );
      })
      .join('');
    return (
      stationHead(firstOnly ? 'המדידה הראשונה שלך' : 'השוואה בתנועה') +
      '<section class="sc-duet"><div class="sc-duet-cards' + (firstOnly ? ' sc-first-reading' : '') + '">' +
      cards +
      '</div><div class="sc-duet-controls">' +
      btn(
        'compare-play',
        reviewPlayLabel(),
        true,
      ) +
      '<label><span>' + (firstOnly ? 'גררי לרגע בניסוי' : 'זמן משותף') + '</span><input type="range" dir="ltr" data-compare-time min="0" max="100" value="' +
      Math.round((compareT / scene.duration) * 100) +
      '" aria-label="' + (firstOnly ? 'בחירת רגע במדידה הראשונה' : 'זמן משותף לשתי המדידות') + '"></label>' +
      btn('close', 'חזרה לניסוי') +
      '</div></section>'
    );
  }
  function paintCompare() {
    if (!reviewing() || !comparePair) return;
    const canvases = [...root.querySelectorAll('[data-duet]')];
    for (const c of canvases) {
      const i = Number(c.dataset.duet),
        reading = isolateAmounts(instrumentReading(comparePair[i], compareT));
      c.setAttribute('aria-label', reading);
      writeUnitReading($('[data-duet-value="' + i + '"]'), reading);
    }
    const scale = Math.min(
      ...canvases.map((c) => {
        const b = c.getBoundingClientRect();
        return Math.min(b.width / 800, b.height / 400);
      }),
    );
    canvases.forEach((canvas, i) => draw(canvas, scene, comparePair[i], compareT, scale));
    const slider = $('[data-compare-time]');
    if (slider) {
      const percent = Math.round((compareT / scene.duration) * 100);
      slider.value = percent;
      slider.style.setProperty('--at', compareT / scene.duration);
      slider.setAttribute('aria-valuetext', percent + ' אחוזים ממהלך המדידה');
    }
  }
  function toggleCompare() {
    if (comparePlaying) {
      stopCompare();
      render();
      $('[data-sc="compare-play"]')?.focus();
      return;
    }
    if (reduced.matches) {
      compareT =
        compareT >= scene.duration ? 0 : Math.min(scene.duration, compareT + scene.duration / 4);
      paintCompare();
      return;
    }
    if (compareT >= scene.duration) compareT = 0;
    comparePlaying = true;
    compareClock = null;
    const playButton = $('[data-sc="compare-play"]');
    if (playButton) playButton.textContent = 'השהיה';
    const advance = (now) => {
      if (disposed || !reviewing() || !comparePlaying) return;
      compareClock ??= now;
      compareT = Math.min(scene.duration, compareT + (now - compareClock) / 1000);
      compareClock = now;
      paintCompare();
      if (compareT < scene.duration) compareFrame = requestAnimationFrame(advance);
      else {
        stopCompare();
        if (playButton) playButton.textContent = reviewPlayLabel();
      }
    };
    compareFrame = requestAnimationFrame(advance);
  }
  function conceptMarker() {
    const entry = stationGlossary();
    if (!entry) return '';
    const label = 'מה זה? ' + scienceConcepts[entry.object].label;
    return '<button type="button" data-concept="' + esc(entry.object) +
      '" class="concept-point" aria-haspopup="dialog" aria-label="' + esc(label) +
      '"><span aria-hidden="true">i</span></button>';
  }
  function placeConceptMarker() {
    const marker = $('.concept-point'), view = $('.sc-view'), anchor = stationGlossary()?.anchor;
    if (!marker || !view) return;
    if (readingInstrument()) {
      // Keep the magnified evidence clear. The concept remains in the caption.
      marker.classList.remove('at-object');
      return;
    }
    if (!anchor) return;
    const rect = view.getBoundingClientRect();
    const {width, height} = rect;
    const scale = Math.min(width / 800, height / 400);
    const x = width / 2 + (anchor[0] * 8 - 400) * scale;
    const y = height / 2 + (anchor[1] * 4 - 200) * scale;
    // Reserve the entire tap target, including the camera, zoom, and guided
    // landmark. If space is tight, the same control lives beside the reading.
    const safe = width >= 480 && height >= 195 && x >= 22 && width - x >= 22 &&
      y >= 22 && height - y >= 22 && ![...root.querySelectorAll('.sc-display button:not(.concept-point), .sc-etching')]
        .some(node => {
          const box = node.getBoundingClientRect();
          if (!box.width || !box.height) return false;
          return rect.left + x + 22 > box.left && rect.left + x - 22 < box.right &&
            rect.top + y + 22 > box.top && rect.top + y - 22 < box.bottom;
        });
    marker.classList.toggle('at-object', safe);
    if (safe) {
      marker.style.left = (view.offsetLeft + x) + 'px';
      marker.style.top = (view.offsetTop + y) + 'px';
    }
  }
  const letters = { a: 'א׳', b: 'ב׳' };
  // Each setting has a line of its own in the table.
  const settingWords = (params, controls) => controls.map(c => labelValue(c, params[c.id])).join('\n');
  // The whole experiment on one table: the setting that changes, the reading it
  // gives and what is still unknown. The live row belongs to the run in the
  // drawing, so the same frame writes both.
  function experiment() {
    const run = active(), lesson = teaching() && rec.lesson.phase;
    if (!run && !lesson) return { controls: scene.controls, live: 'now', now: freeParams, a: rec.reference && settings(scene, rec.reference) };
    const model = lesson ? demonstration : scenario(scene, run);
    const { a, b, challenge } = model;
    const phase = lesson || run.phase;
    const pick = ['check', 'explain', 'result'].includes(phase);
    return {
      controls: comparedDials(scene, model), a, pick, phase, challenge,
      mystery: challenge.kind === 'mystery',
      b: phase === 'change' ? rec.lesson.params : phase === 'tune' ? run.params : b,
      live: pick ? side : ['change', 'repeat', 'reveal'].includes(phase) ? 'b' : 'a',
    };
  }
  // A reading grows and shrinks while time runs. Its longest form holds the
  // place, so the question beside a running experiment stays still.
  const longestReading = params => unitReadingParts([0, .25, .5, .75, 1]
    .map(at => instrumentReading(params, at * scene.duration))
    .reduce((longest, text) => text.length > longest.length ? text : longest))
    .map((part, i, parts) => parts[i + 1]?.id ? part.text.replace(/ $/, '\u00a0') : part.text).join('');
  function boardRow(key, plan) {
    const live = plan.live === key, asked = plan.phase === 'predict' && key === 'b';
    // Until the mystery is solved its setting is the question and its reading the evidence.
    const hidden = plan.mystery && key === 'b' && !['reveal', 'result'].includes(plan.phase);
    const params = plan[key];
    const badge = key === 'now' ? '<b class="sc-badge">עכשיו</b>' : plan.pick && !listing()
      ? btn('side-' + key, letters[key], false, 'class="sc-badge" aria-label="להציג במכשיר את מדידה ' + letters[key] +
        (teaching() ? key === 'a' ? ', לפני השינוי' : ', אחרי השינוי' : '') + '" aria-pressed="' + (side === key) + '"')
      : '<b class="sc-badge">' + letters[key] + '</b>';
    const setting = hidden ? '?' : params ? settingWords(params, plan.controls) : '';
    const before = teaching() ? '<span class="sc-sr">' + (key === 'a' ? 'לפני השינוי' : 'אחרי השינוי') + ' · </span>' : '';
    let reading;
    if (live) {
      const output = '<span class="sc-live" data-longest="' + esc(longestReading(params)) +
        '"><output class="sc-reading" aria-live="off"></output></span>';
      reading = plan.phase === 'reading' && observation
        ? btn('reading-caption', 'המדידה במילים', false, 'aria-controls="sc-measurement-words" aria-expanded="' + readingCaptionOpen + '"') +
          '<span id="sc-measurement-words"' + (readingCaptionOpen ? '' : ' hidden') + '>' + output + '</span>'
        : before + output;
    } else if (key === 'a' && !params) {
      reading = '<span class="sc-pending">מקום למדידה שתרצי להשוות אליה</span>';
    } else if (key === 'a' || plan.pick) {
      reading = before + '<span class="sc-past" data-past="' + key + '"></span>';
    } else if (hidden && asked) {
      reading = '<strong>המדידה המסתורית</strong> · <span class="sc-past" data-past="mystery"></span>';
    } else {
      reading = '<span class="sc-pending">' + (hidden ? 'מדידה מסתורית. תופיע אחרי מדידה א׳'
        : asked && plan.challenge.kind !== 'transfer' ? '<b>?</b> זו התחזית שלך' : 'עוד לא מדדנו') + '</span>';
    }
    const later = !live && (!params || key === 'b' && ['intro', 'landmark', 'observe', 'reading', 'readback'].includes(plan.phase));
    return '<div class="sc-row" data-row="' + key + '"' + (live ? ' data-live' : '') + (asked ? ' data-asked' : '') + (later ? ' data-later' : '') +
      '>' + badge + '<span class="sc-set" data-set="' + key + '"' + (hidden ? ' data-hidden' : '') + '>' + esc(isolateAmounts(setting)) + '</span>' +
      '<div class="sc-measured">' + reading + '</div></div>';
  }
  function board() {
    const plan = experiment(), free = plan.live === 'now';
    const tools = listing() ? '' : [
      plan.pick ? btn('compare', 'שתיהן יחד', false, 'aria-label="השוואת שתי ההרצות יחד"') : '',
      canReviewFirst() ? btn('review-first', 'שוב את א׳', false, 'aria-label="עיון במדידה א׳"') : '',
      free && !large ? rec.reference
        ? btn('compare-free', compareLabel(), false, canCompareFree() ? '' : 'disabled') +
          btn('pin', '↻', false, 'aria-label="צילום מצב א׳ מחדש"')
        : btn('pin', 'צלמי מצב א׳') : '',
      scene.audition && !neutralHelpOnly() && (window.AudioContext || window.webkitAudioContext)
        ? btn('instrument-sample', scene.audition.label, false, 'aria-pressed="false"') : '',
      conceptMarker(),
    ].join('');
    const keys = free ? ['now', 'a'] : ['a', 'b'];
    const words = Math.max(...keys.map(key => plan[key] ? longestReading(plan[key]).length : 0));
    return '<div class="sc-board' + (plan.pick ? ' sc-sides" role="group" aria-label="בחרי איזו מדידה להציג במכשיר"' : '"') + (free ? ' data-free' : '') +
      ' style="--words:' + words + '"><p class="sc-board-head"><span></span>' +
      '<span><b>' + (free ? 'מכוונות' : plan.mystery ? 'מחפשות' : 'משנות') + ':</b> ' +
      esc(plan.controls.map(c => dialName(scene.id, c)).join('\u00a0· ')) + '</span>' +
      '<span><b>' + (plan.mystery ? 'מדדו' : 'מודדות') + ':</b> ' + esc(measures[scene.id]) + '</span></p>' +
      keys.map(key => boardRow(key, plan)).join('') + (tools ? '<div class="sc-tools">' + tools + '</div>' : '') + '</div>';
  }
  // Finished readings change only with the run. Settings follow the dial.
  function syncBoard() {
    const table = $('.sc-board');
    if (!table) return;
    const plan = experiment();
    for (const cell of table.querySelectorAll('[data-set]:not([data-hidden])')) {
      const params = plan[cell.dataset.set];
      if (params) writeUnitReading(cell, isolateAmounts(settingWords(params, plan.controls)));
    }
    for (const cell of table.querySelectorAll('[data-past]')) {
      const key = cell.dataset.past;
      writeUnitReading(cell, isolateAmounts(key === 'mystery' ? plan.challenge.observation
        : instrumentReading(plan[key], scene.duration)));
    }
    table.querySelector('.sc-live').dataset.longest = longestReading(plan[plan.live]);
    const compare = table.querySelector('[data-sc="compare-free"]');
    if (compare) {
      compare.disabled = !canCompareFree();
      compare.textContent = compareLabel();
    }
  }
  function instrument() {
    const r = active(),
      playable = teaching() ? ['observe','repeat'].includes(rec.lesson.phase) : !r || ['observe', 'reveal'].includes(r.phase),
      free = !r && !teaching();
    return (
      '<div class="sc-display"><div class="sc-view"><canvas class="sc-instrument" role="img" aria-label="' +
      esc(scene.title) +
      '"></canvas>' +
      (teaching() && !overlay && rec.lesson.phase === 'intro'
        ? '<button type="button" class="sc-object-marker" data-sc="lesson-object" aria-label="' +
          esc('מה רואים במסגרת? ' + fieldNote.object) + '"><span aria-hidden="true">?</span></button>' : '') +
      (!mission && scene.curiosity
        ? '<span class="sc-etching" data-etching="' + scene.curiosity.id + '">' +
          '<span class="ss-etch" aria-hidden="true"></span>' + secretSlot(scene.curiosity.id, true) + '</span>'
        : '') +
      (readingInstrument() && readingWindow[2] < 755 && !large
        ? btn('reading-zoom', magnifiedReading ? '↙' : '⌕', false, 'class="sc-enlarge" aria-pressed="' + magnifiedReading +
          '" aria-label="' + (magnifiedReading ? 'חזרה לאיור השלם' : 'הגדלת אזור המדידה') + '"')
        : '<button type="button" class="sc-enlarge" data-sc="enlarge" aria-label="' +
        (large ? 'חזרה למכשירים' : 'הגדלת התצוגה') + '">' +
        (large && teaching() ? '↙ חזרה לסיור' : large ? '↙' : '⛶') + '</button>') +
      (large ? '<p class="sc-turn">סובבי את הטלפון לרוחב, והציור יגדל.</p>' : '') +
      '</div>' +
      ((exploring() || free) && !listing()
        // The instrument's own handle sits under the glass, clear of the drawing.
        ? '<div class="sc-scrub' + (free ? '' : ' sc-rewind') + '">' +
          (free && scene.holdControl ? '<button type="button" class="sc-thrust" data-hand aria-label="החזיקי לדחיפה בעכבר או במקש הרווח, ושחררי לגלישה" aria-pressed="false">החזיקי לדחיפה</button>' : '') +
          (free && instrumentView?.rotate ? '<button type="button" class="sc-rotate" data-sc="rotate-view" aria-label="' + esc(instrumentView.cameraLabel || 'סיבוב תא החלקיקים לזווית אחרת') + '"><span aria-hidden="true">↻</span><span class="sc-rotate-label">' + esc(instrumentView.cameraLabel || 'סיבוב התא') + '</span></button>' : '') +
          '<label><span>' + (free ? 'זמן' : 'חזרה בזמן') +
          '</span><input dir="ltr" type="range" data-scrub min="0" max="100" step="1" value="0" aria-label="' +
          (free ? 'מהלך ההדמיה באחוזים' : 'חזרה לכל רגע במדידה באחוזים') + '"></label></div>' : '') +
      board() +
      (large && playable ? btn('play', free ? freePlayLabel() : playing ? 'השהיה' : 'הפעלה', true) : '') +
      '</div>'
    );
  }
  // Assistance stays available, but only a learner-set dial lights up the
  // primary action. The prediction itself is never previewed during setup.
  function tuningAction(run) {
    const ready = run ? prepared(scene, run) :
      demonstration.changed.every(c => rec.lesson.params[c.id] === demonstration.b[c.id]);
    const label = run
      ? ready ? 'לתחזית שלי' : 'כווני בשבילי ליעד ונעבור לתחזית'
      : ready ? 'נבדוק מה השתנה' : 'כווני בשבילי ליעד והריצי';
    return {label, ready};
  }
  function tuningButton(run) {
    const {label, ready} = tuningAction(run);
    return btn(run ? 'predict' : 'lesson-run', label, ready);
  }
  function replayLesson() {
    stop(true);
    magnifiedReading = false;
    readingCaptionOpen = false;
    if (rec.run && !rec.run.scored) rec.run.helped = true;
    rec.lesson = startLesson(scene, true);
    t = 0;
    large = false;
    persist();
    render(true);
  }
  function leaveLesson(finished) {
    stop();
    large = false;
    rec.lesson.phase = finished ? 'done' : 'skipped';
    restoreRecord(rec);
    persist();
    if (finished && !mission) location.hash = route(scene.id, true);
    else render(true);
  }
  function lessonPanel() {
    const { question, intro, look, change, explain } = scienceLessons[scene.id];
    const { b, changed } = demonstration;
    const phase = rec.lesson.phase;
    if (phase === 'intro')
      return panel(question, p(intro),
        btn('lesson-launch', launchLabels[scene.id] || 'הפעילי את המכשיר', true) +
        btn('lesson-start', 'מה רואים?', false, 'aria-label="מה רואים? ' + esc(fieldNote.object) + '"'));
    if (phase === 'landmark')
      return panel(fieldNote.object, p(fieldNote.landmark), btn('lesson-observe', 'מה לחפש במדידה?', true));
    if (exploring())
      return panel('במה להתבונן?', p(look),
        btn('lesson-review', observation ? 'מה ראיתי?' : 'מה עוד ננסה?', true, rec.lesson.viewed ? '' : 'hidden') +
        btn('play', 'הפעלה'));
    if (phase === 'observe')
      return panel('במה להתבונן?', p(look), btn('play', playing ? 'השהיה' : reduced.matches ? 'הציגי את סוף המדידה' : 'התחילי מדידה ראשונה', true));
    if (phase === 'reading' && observation) {
      const help = rec.lesson.readingClue ? '<p class="sc-field-clue" role="status">' + esc(observation.clue) + '</p>'
        : btn('reading-clue', 'איפה להסתכל?', false, 'class="sc-reading-help"');
      return panel(Number.isInteger(rec.lesson.readingMiss) ? 'עוד לא, בדקי שוב' : 'קוראות את המכשיר', p(observation.prompt) + help,
        (observation.displayChoices || observation.choices).map((choice, index) => btn('reading-answer', isolateAmounts(choice), false,
          'data-choice="' + index + '"' + (observation.displayChoices ? ' aria-label="' + esc(observation.choices[index]) + '"' : '') +
          (index === rec.lesson.readingMiss ? ' disabled data-missed' : ''))).join(''));
    }
    if (phase === 'readback' && observation)
      return panel('קראת נכון!', responseLine('במכשיר ראית', (observation.displayChoices || observation.choices)[observation.answer]) +
        p(observation.explain), btn('reading-next', 'לשנות ולמדוד שוב', true));
    if (phase === 'change')
      return panel('כווני למדידה השנייה', p(change) + changed.map((c) => controlMarkup(c, rec.lesson.params[c.id], b[c.id])).join(''),
        tuningButton());
    if (phase === 'repeat')
      return panel('הניסוי אחרי השינוי', p('עקבי שוב אחרי אותה מדידה. מה השתנה מאז ההפעלה הראשונה?'), btn('play', playing ? 'השהיה' : 'המשיכי את המדידה', true));
    if (phase === 'check') {
      const revisit = rec.lesson.revisit;
      return panel(fieldNote.question,
        revisit ? '<p class="sc-field-clue" role="status"><strong>עוד לא. </strong>' + esc(fieldNote.clue) + '</p>'
          : '<p class="sc-howto">בחרי בלוח בין א׳ לב׳ כדי לראות כל מדידה במכשיר, ואז עני.</p>',
        fieldNote.choices.map((choice, index) => btn('lesson-answer', choice, false, 'data-choice="' + index + '"' +
          (revisit && fieldNote.choices.length === 2 && index !== fieldNote.answer ? ' data-missed' : ''))).join(''));
    }
    return panel('השווית נכון!', responseLine('זיהית', fieldNote.choices[fieldNote.answer]) + p(explain),
      btn('lesson-finish', rec.run && !rec.run.scored ? 'בחזרה לחקירה שלי' : 'למשימת חקר', true));
  }
  function answerButtons(c) {
    return scienceChoiceOrder(c).map(i => btn('answer', isolateAmounts(c.choices[i]), false, 'data-choice="' + i + '"')).join('');
  }
  const clue = (text, coach = true) => '<p class="sc-field-clue" role="status">' +
    (coach ? '<strong>רמז מ' + meta.host + '. </strong>' : '') + esc(text) + '</p>';
  // A clue joins the question. The drawing, the table and the answers stay put.
  function hintPanel() {
    const run = rec.run, c = scenario(scene, run).challenge;
    const answering = run.phase === 'predict';
    return panel(c.predict, clue(c.hint) + '<p class="sc-quiet">החקירה הזאת תיחשב לתרגול. בבאה תוכלי לחזות לבד.</p>',
      (answering ? answerButtons(c) : '') + btn('close', answering ? 'סגירת הרמז' : 'חזרה לכיוון', !answering), true);
  }
  function missionPanel() {
    const r = rec.run,
      { challenge: c, b, changed } = scenario(scene, r);
    const mystery = c.kind === 'mystery';
    const practice = r.guided || r.helped;
    if (r.phase === 'observe')
      return panel(
        mystery ? 'איך כיוונו את המכשיר?' : 'מה ננסה לחזות?',
        (mystery ? p('קודם נמדוד בעצמנו עם כיוון ידוע. אחר כך תגיע מדידה שמישהי אחרת עשתה באותו מכשיר, ותגלי לפיה איך הוא כוון.')
          : '<p class="sc-ask">' + esc(isolateAmounts(c.predict)) + '</p>' +
            p('מתחילות במדידה א׳. אחריה משנות רק את ' + changed.map(v => '״' + dialName(scene.id, v) + '״').join(' ואת ') + ' ועונות לפני שמודדות שוב.')) +
          (r.guided ? '<p class="sc-quiet">' + meta.host + ' מלווה אותך בחקירה הזאת, והיא נחשבת לתרגול.</p>' : ''),
        btn('play', playing ? 'השהיה' : r.t > 0 ? 'המשך המדידה' : 'הפעילי מדידה א׳', true),
      );
    if (r.phase === 'tune')
      return panel(
        'מכינות את מדידה ב׳',
        p(c.task) + changed.map((v) => controlMarkup(v, r.params[v.id], b[v.id])).join('') +
          '<p class="sc-quiet">המכשיר ממשיך להראות את א׳ עד שתבחרי תחזית.</p>',
        tuningButton(r),
      );
    if (r.phase === 'predict')
      // The table already holds the evidence, so the panel keeps to the question.
      return panel(c.predict,
        (c.kind === 'transfer' ? '<p class="sc-quiet"><strong>מקרה חדש.</strong> אותו רעיון שמדדת עובד גם כאן.</p>' : '') +
        (r.guided ? clue(c.hint) : ''),
        answerButtons(c) + (r.guided ? '' : btn('prediction-hint', 'רמז מ' + meta.host + (practice ? '' : ' · יהפוך לתרגול'), false, 'class="sc-question-hint"')), true);
    if (r.phase === 'reveal')
      return panel(
        'נבדוק מה קורה',
        '<p class="sc-ask">' + esc(isolateAmounts(c.predict)) + '</p>' + responseLine('בחרת', c.choices[r.answer]).replace('sc-confirmed', 'sc-guess'),
        btn('play', playing ? 'השהיה' : 'הפעילי מדידה ב׳', true),
      );
    const correct = r.answer === c.answer;
    const invitation = api.postcardForResult?.(scene.id + '-' + r.id);
    const newlyOpened = isPhysics ? physicsLevels.find(level => level.seals === r.openedLevelAt) : undefined;
    const openedIndex = physicsLevels.indexOf(newlyOpened);
    const openedName = newlyOpened && (scienceVoyages.physics[openedIndex]?.name || newlyOpened.title);
    const unlockReceipt = newlyOpened && access.seals >= newlyOpened.seals ?
      '<a href="' + route('map/' + (openedIndex + 1)) + '" class="sc-link sc-primary sc-unlock-receipt"' +
      (celebrateChapter === newlyOpened.seals ? ' data-new-unlock aria-live="polite"' : '') +
      '><span aria-hidden="true">✦</span> פרק ' + (openedIndex + 1) + ' נפתח · ' + esc(openedName) + ' ←</a>' : '';
    const position = orderedStations.indexOf(scene.id);
    const nextStation = rec.mastered && (newlyOpened?.ids.find(id => byId.has(id) && !store.scenes[id]?.mastered) ||
      [...orderedStations.slice(position + 1), ...orderedStations.slice(0, position)]
        .find((id) => allowed(id) && !store.scenes[id]?.mastered));
    const verdict = correct ? (mystery ? 'פענחת את המדידה!' : 'התחזית התאימה!')
      : mystery ? 'הפענוח לא התאים' : 'התחזית לא התאימה';
    // A learner with the seal is offered the next instrument first.
    const onward = nextStation && !unlockReceipt
      ? link(route(nextStation, true), 'לתחנה הבאה · ' + byId.get(nextStation).title, !rec.needsCoach) : '';
    return panel(
      verdict,
      (correct ? '' : responseLine('בחרת', c.choices[r.answer], true)) +
      responseLine(correct ? 'זיהית נכון' : 'לפי המדידה', c.choices[c.answer]) +
      '<p class="sc-reason">' + esc(c.why) + '</p>' +
      '<div class="sc-seal"' + (rec.mastered ? ' data-earned' : '') + ' data-keep-together><span aria-hidden="true">' + sealSlots() + '</span><p>' +
        esc(sealNews(r, correct)) + '</p></div>' +
        (invitation?.outerHTML || ''),
      unlockReceipt + onward + btn('next', rec.needsCoach ? 'לתרגול עם ' + meta.host : 'לחקירה עצמאית', !unlockReceipt && (!onward || rec.needsCoach)) +
        btn('fact', 'תגלית מהעולם', false, 'class="sc-extra"') +
        (correct ? '<middot-invitation class="sc-extra" data-mid-slot="' + area + '" data-mid-context="' + (r.guided ? 'after-help' : 'after-round') + '" data-mid-return="#' + area + '/notebook"></middot-invitation>' : ''),
    );
  }
  // Say what this run added to the seal, and why a helped run did not.
  function sealNews(run, correct) {
    const saved = rec.clean.length && !rec.mastered ? ' התחזית העצמאית שכבר הצלחת נשמרה.' : '';
    const goal = 'שתי תחזיות עצמאיות נכונות, בחקירות שונות, מזכות בחותם.';
    if (!correct) return 'בחקירה הבאה ' + meta.host + ' תלווה אותך.' + (rec.mastered ? ' החותם שלך נשמר.' : saved || ' ' + goal);
    if (run.guided) return 'זה היה תרגול עם ' + meta.host + '. עכשיו תורך לחזות לבד. ' + (rec.mastered ? 'החותם שלך נשמר.' : goal);
    if (run.helped) return 'נעזרת בדרך, לכן זה נרשם כתרגול. נתרגל יחד עוד פעם ואז תחזי לבד.' + (rec.mastered ? ' החותם שלך נשמר.' : saved);
    if (!rec.mastered) return 'תחזית עצמאית אחת נרשמה. עוד אחת בחקירה שונה, והחותם שלך.';
    return rec.clean.length === 2 && rec.clean.includes(run.index)
      ? 'חותם חקר הושג! חזית לבד בשתי חקירות שונות.' : 'חותם החקר של התחנה כבר שלך.';
  }
  function trialCue() {
    return scene.freeTrial.feedback(freeParams, t >= .3);
  }
  function trialNote() {
    const cue = trialCue();
    return '<p aria-live="polite" data-free-trial="' + esc(cue.id) + '">' + esc(cue.text) + '</p>';
  }
  function syncTrialNote() {
    if (!scene.freeTrial || teaching() || mission || overlay) return;
    const template = $('template[data-content]');
    const source = template?.content.querySelector('[data-free-trial]');
    const cue = trialCue();
    if (!source || source.dataset.freeTrial === cue.id) return;
    source.dataset.freeTrial = cue.id;
    source.textContent = cue.text;
    const entry = stationGlossary();
    if (entry) markConcepts(template.content, entry.terms, scienceConcepts);
    keepPunctuation(template.content);
    for (const note of root.querySelectorAll('[data-free-trial]')) {
      note.dataset.freeTrial = cue.id;
      note.replaceChildren(...Array.from(source.childNodes, node => node.cloneNode(true)));
    }
    publishVoice();
    scheduleLayout();
  }
  function modelPanel() {
    return panel('איך פועל הדגם?', p(ideas[scene.id]) +
      '<div class="sc-assumptions"><h3>מה המודל מניח?</h3>' + p(scene.modelNote) + '</div>', btn('close', 'חזרה לניסוי', true));
  }
  function bench() {
    const body = listing() ? readingsPanel() : overlay === 'model' ? modelPanel() : overlay === 'hint' ? hintPanel() : teaching() ? lessonPanel() : mission
      ? missionPanel()
      : panel(
          scene.freeTrial?.title || 'נסי בעצמך',
          (scene.freeTrial ? trialNote() : p(scene.intro)) + scene.controls.map((c) => controlMarkup(c, freeParams[c.id])).join(''),
          btn('play', freePlayLabel(), !scene.holdControl) +
            link(route(scene.id, true), rec.run ? 'להמשך החקירה' : 'למשימת חקר'),
        );
    return (
      stationHead(scene.title) +
      '<div class="sc-bench' +
      (large ? ' sc-theater' : '') +
      '">' +
      instrument() +
      body +
      '</div>'
    );
  }
  function openDrawingReadings() {
    if (!scene) return;
    stop(true);
    stopCompare();
    drawingReturn = overlay;
    const paired = reviewing();
    const at = paired ? compareT : frameTime();
    const setups = paired ? comparePair : [valuesForFrame()];
    drawingRows = setups.map((params, i) => {
      const reading = instrumentReading(params, at);
      const labels = diagramLabels(ctx => scene.draw(ctx, params, at, instrumentView))
        .filter(text => unitReadingParts(text, true).some(part => part.id));
      const signs = labels.filter(text => !reading.includes(text));
      return (paired ? '<h3>' + (i ? 'מדידה ב׳' : 'מדידה א׳') + '</h3>' : '') + p(reading) +
        (signs.length ? '<ul class="sc-signs">' + signs.map(text => '<li data-drawing-row>' + esc(text) + '</li>').join('') + '</ul>' : '');
    });
    overlay = 'diagram-readings';
    large = false;
    readPage = 0;
    render(true);
  }
  function readingsPanel() {
    const units = drawingRows.some(row => row.includes('data-drawing-row') || unitReadingParts(row).some(part => part.id));
    return panel('הקריאות שבאיור', drawingRows.join('') +
      (units ? '<p class="sc-quiet">אפשר לבחור יחידת מידה כדי לשמוע איך קוראים אותה.</p>' : ''), btn('close', 'חזרה למדידה', true));
  }
  function noteScene() {
    return book || overlay === 'book' ? byId.get(orderedStations[bookIndex]) : scene;
  }
  function relatedExperiment(id) {
    const related = relatedInstruments[id];
    if (!related) return '';
    const [destination, station] = related.href.slice(1).split('/');
    const canEnter = destination !== 'physics' ||
      (isPhysics ? access : physicsAccess(load('astromatika.physics.v1').scenes)).available(station);
    const invitation = canEnter ? related.label : 'חידה מהיומן · ' + everydayScience[station].title;
    const href = canEnter ? related.href : '#physics/notebook/' + station;
    return '<a class="sc-link sc-bridge" data-keep-together href="' + esc(href) + '">' +
      esc(invitation) + '<span aria-hidden="true"> ←</span></a>';
  }
  function notebookComparison(which) {
    const { prompt, control, trials } = everydayPair(which);
    const detail = scienceFieldNotes[which.id];
    const buttons = trials.map((params, index) =>
      btn('case-switch', isolateAmounts(labelValue(control, params[control.id])), false,
        'data-index="' + index + '" aria-pressed="' + (index === trialIndex) + '"')).join('');
    return '<p class="sc-field-question">' + esc(prompt) + '</p>' +
      '<div class="sc-field-dials" data-keep-together role="group" aria-label="' + esc(control.label) + '">' +
      buttons + '</div><p role="status" class="sc-field-result">' +
      esc(which.readout(trials[trialIndex], which.duration)) + '</p>' +
      '<p class="sc-field-landmark"><strong>' + esc(detail.object) + '.</strong> ' + esc(detail.landmark) + '</p>';
  }
  function journalFigures(which, record, journal, main) {
    const open = allowed(which.id);
    const unlock = open ? '' : sealGoal(physicsLevelFor(which.id).seals - access.seals);
    const status = !open ? 'עוד ' + unlock + ' לפתיחת הניסוי' :
      record.mastered ? '✦ חותם חקר הושג' :
      record.clean.length ? 'עוד תחזית עצמאית נכונה לחותם' :
      record.discoveries ? 'השוואות שביצעת · ' + record.discoveries :
      lessonInProgress(record.lesson) ? 'התחלת את הסיור' :
      record.lesson?.phase === 'done' ? 'הסיור הושלם' : '';
    const launch = !journal ? {href:route('notebook/' + which.id), label:'ליומן התגליות'} :
      open ? launchStation(area, which.id, store) :
      {href:route('map/' + (physicsLevels.indexOf(access.current) + 1)), label:'לפרק הפתוח'};
    return '<section class="sc-field-preview" aria-label="הניסוי ביומן">' +
      '<header><strong>' + esc(which.title) + '</strong>' +
      (status ? '<small>' + esc(status) + '</small>' : '') + '</header>' +
      '<canvas aria-hidden="true" data-note-preview></canvas>' +
      link(launch.href, launch.label + ' ←', main) + '</section>';
  }
  function everydayNote(which, record, journal) {
    const item = everydayScience[which.id];
    const facts = noteView === 'fact';
    const answered = caseChoice !== null;
    const trial = noteView === 'trial';
    const name = facts ? 'איך זה עובד?' : trial ? 'בודקות במכשיר' : item.title;
    let content;
    if (trial) {
      content = notebookComparison(which);
    } else if (facts) {
      content = p(ideas[which.id]) + '<p class="sc-fact-text">' + esc(which.fact.text) + '</p>';
      const extra = extraDiscoveries[which.id];
      // One block, so that a page never ends with the title of the next one.
      if (record.mastered && extra) content += '<div class="sc-sidebar"><h3>' + esc(extra.title) + '</h3>' + p(extra.text) + '</div>';
      content += relatedExperiment(which.id);
    } else if (answered) {
      const correct = caseChoice === item.answer;
      const feedback = correct ? 'בחרת נכון!' : 'הבחירה לא התאימה. כך זה קורה בפועל';
      content = (correct ? '' : responseLine('בחרת', item.choices[caseChoice], true)) +
        '<p class="sc-case-answer"><small>' + feedback + '</small><strong>' +
        esc(item.choices[item.answer]) + '</strong></p>' + p(item.why);
    } else {
      content = '<p class="sc-case-question">' + esc(item.question) + '</p>' +
        item.choices.map((choice, index) =>
          btn('case-answer', choice, false, 'data-keep-together data-index="' + index + '"')).join('');
    }
    // One button leads on. During the everyday case it belongs to the case,
    // and beside an open experiment it is the way back to that experiment.
    const canTry = answered && allowed(which.id);
    const compare = canTry
      ? btn(trial ? 'case-return' : 'case-try', trial ? 'בחזרה לתשובה' : 'בדקי במכשיר', journal && !trial) : '';
    const toggle = compare + btn(facts ? 'case-show' : 'case-fact', facts ? 'לחידה מהחיים' : 'להסבר המדעי');
    const invitation = '<middot-invitation data-mid-slot="' + area + '" data-mid-context="explore" data-mid-return="#' +
      area + '/notebook"></middot-invitation>';
    const actions = journal
      ? toggle + (answered ? '' : invitation)
      : toggle + btn('close', 'חזרה לניסוי', true);
    const nav = journal ? '<nav class="sc-index" aria-label="דפדוף ביומן">' +
      btn('note-prev','→ הקודמת',false,bookIndex === 0 ? 'disabled' : '') +
      '<span>תחנה ' + (bookIndex + 1) + ' מתוך ' + orderedStations.length + '</span>' +
      btn('note-next','הבאה ←',false,bookIndex === orderedStations.length - 1 ? 'disabled' : '') + '</nav>' : '';
    const heading = stationHead(journal ? 'יומן התגליות' : 'מחברת המעבדה');
    const preview = journalFigures(which, record, journal, journal && (facts || trial || answered && !canTry));
    return '<div class="sc-notebook-head">' + heading + nav + '</div>' +
      '<div class="sc-notes sc-fieldbook" data-view="' + (facts ? 'fact' : trial ? 'trial' : answered ? 'answer' : 'case') + '">' +
      preview + panel(name, content, actions) + '</div>';
  }
  function note() {
    if (listing()) return stationHead(scene.title) + '<div class="sc-gate">' + readingsPanel() + '</div>';
    const which = noteScene();
    return everydayNote(which, currentRecord(which.id), book || overlay === 'book');
  }
  function headerActions() {
    const actions = [];
    if (scene && (!overlay || reviewing()))
      actions.push({label: 'הקריאות שבאיור', run: openDrawingReadings});
    if (scene && !overlay) {
      if (teaching()) {
        if (rec.lesson.phase === 'intro' || rec.lesson.phase === 'explain') {
          actions.push({ label: 'חידה מהחיים', run: () => openNote('fact', 'case') });
        }
        api.setHeaderActions?.(actions);
        return;
      }
      actions.push({ label: 'הדרכה עם ' + meta.host, run: replayLesson });
      if (!mission && instrumentView?.nextAtom) actions.push({
        label:'מעקב אחרי האטום הבא', run:() => { instrumentView.nextAtom();paint(true); },
      });
      if (mission && rec.run.phase === 'result')
        actions.push({ label: 'השוואה בתנועה', run: openCompare });
      if (mission && ['tune', 'predict'].includes(rec.run.phase))
        actions.push({ label: 'רמז למשימה', run: () => openNote('hint') });
      actions.push(
        { label: 'ההסבר המדעי', run: () => openNote('fact') },
        { label: 'איך פועל הדגם?', run: () => openNote('model') },
      );
      if (mission)
        actions.push({
          label: 'חקירה חופשית',
          run: () => {
            if (['tune', 'predict'].includes(rec.run.phase)) {
              rec.run.helped = true;
              persist();
            }
            location.hash = route(scene.id);
          },
        });
      if (scene.audioArrival)
        actions.push({
          label: sound ? 'כיבוי צליל הקליטה' : 'הפעלת צליל קליטה',
          run: () => {
            try {
              if (!sound) {
                if (!audio) {
                  audio = new (window.AudioContext || window.webkitAudioContext)();
                  receiverBus = audio.createGain();
                  receiverBus.gain.value = Number(!window.AstroVoice?.muted);
                  receiverBus.connect(audio.destination);
                }
                audio.resume().catch(() => {});
              }
            } catch {
              return;
            }
            sound = !sound;
            if (receiverBus) receiverBus.gain.setValueAtTime(Number(sound && !window.AstroVoice?.muted), audio.currentTime);
            publishVoice();
            headerActions();
          },
        });
    } else if (overlay) actions.push({ label: 'חזרה לניסוי', run: () => openNote('') });
    if (!book && !scene)
      actions.push({
        label: 'יומן התגליות',
        run: () => {
          if (scene) openNote('book');
          else location.hash = route('notebook');
        },
      });
    api.setHeaderActions?.(actions);
  }
  function openNote(which, view = 'fact') {
    noteView = view;
    caseChoice = null;
    stop();
    if (listing() && !which) {
      overlay = drawingReturn;
      drawingRows = [];
      readPage = 0;
      render(true);
      if (reviewing()) $('[data-compare-time]')?.focus({preventScroll:true});
      return;
    }
    const returningToFirstReading = overlay === 'first-reading' && !which;
    const returningToPrediction = overlay === 'hint' && !which && active()?.phase === 'predict';
    const returningToLessonComparison = teaching() && overlay === 'compare' && !which;
    stopCompare();
    if (active() && which && ['tune', 'predict'].includes(rec.run.phase)) rec.run.helped = true;
    if (which === 'book' && scene) bookIndex = orderedStations.indexOf(scene.id);
    persist();
    overlay = which;
    large = false;
    readPage = 0;
    render(true);
    if (returningToPrediction) $('[data-sc="prediction-hint"]')?.focus({ preventScroll: true });
    if (returningToFirstReading) $('[data-sc="review-first"]')?.focus({ preventScroll: true });
    if (returningToLessonComparison) $('.sc-sides [data-sc="compare"]')?.focus({ preventScroll: true });
  }
  function publishVoice() {
    if ((book || overlay === 'book' || overlay === 'fact') && noteView === 'trial') {
      const which = noteScene();
      api.setNarration?.({
        ...scienceVoice({ area, scene:which, lesson:{phase:'landmark'} }),
      });
      return;
    }
    if ((book || overlay === 'book' || overlay === 'fact') && noteView === 'case') {
      const id = noteScene().id;
      const verdict = caseChoice === null ? '' : caseChoice === everydayScience[id].answer ? 'right' : 'miss';
      api.setNarration?.({ ...withVerdict(everydayNarration(id, caseChoice !== null), verdict), auto:true });
      return;
    }
    if (listing()) {
      api.setNarration?.({...diagramReadingsVoice, exactOnly:true});
      return;
    }
    if (mapVoice && !scene && !requestedScene && !book && !overlay) {
      api.setNarration?.(mapVoice);
      return;
    }
    if (scene?.freeTrial && !teaching() && !mission && !overlay && !book) {
      // Announce the task on arrival. Dragging the weight is one continuous
      // interaction, so later position updates remain available on demand.
      const cue = trialCue();
      api.setNarration?.({...cue, auto:cue.id.endsWith('-ready')});
      return;
    }
    const lesson = teaching() ? rec.lesson : null, run = active();
    const cue = scienceVoice({
      area, scene, book, overlay, locked: !!(requestedScene && !scene),
      notebookScene: book || overlay === 'book' ? byId.get(orderedStations[bookIndex]) : null,
      lesson, run,
      listening: !!(playing && sound && scene?.audioArrival && !window.AstroVoice?.muted),
    });
    let verdict;
    if (!overlay && !book && scene) {
      if (lesson?.phase === 'readback' || lesson?.phase === 'explain') verdict = 'right';
      else if ((lesson?.phase === 'reading' && Number.isInteger(lesson.readingMiss)) ||
        (lesson?.phase === 'check' && lesson.revisit)) verdict = 'again';
      else if (!lesson && run?.phase === 'result')
        verdict = run.answer === scene.challenges[run.index].answer ? 'right' : 'miss';
    }
    api.setNarration?.(withVerdict(cue, verdict));
  }
  function render(focus = false) {
    if (disposed) return;
    stopSample();
    glossary.close(false);
    const locked = requestedScene && !scene;
    const phase = locked ? 'locked' : teaching() ? 'lesson-' + rec.lesson.phase : active()?.phase || 'free';
    const key = [scene?.id, phase, overlay, bookIndex, noteView, caseChoice].join('|');
    if (key !== currentPanelKey) {
      readPage = 0;
      taskReading = false;
      currentPanelKey = key;
    }
    let body;
    if (reviewing()) body = comparison();
    else if (scene && !book && inRoom()) body = bench();
    else if (book || overlay) body = note();
    else if (locked) {
      const level = physicsLevelFor(requestedScene.id);
      const chapterName = scienceVoyages.physics[level.number - 1]?.name || level.title;
      const suggested = orderedStations.find(id => allowed(id) && !store.scenes[id]?.mastered) || meta.first;
      body = stationHead(requestedScene.title) +
        '<div class="sc-gate sc-locked-door">' + panel('פרק ' + level.number + ' נעול · ' + chapterName,
          '<p class="sc-door-seals" aria-hidden="true">' + sealRow(access.seals, level.seals) + '</p>' +
          p('המכשיר ייפתח כשתאספי ' + sealGoal(level.seals) + '. עד עכשיו אספת ' + access.seals + '.') +
          p('כדי לקבל חותם, פענחי בעצמך שתי תחזיות שונות באותה תחנה. אפשר להתחיל עם ניצה.'),
          link(route(suggested, true), 'לניסוי פתוח · ' + byId.get(suggested).title, true)) + '</div>';
    }
    else if (path[0] && path[0] !== 'map' && path[0] !== 'topics')
      body =
        stationHead(meta.title) + '<div class="sc-gate">' +
        panel('המכשיר לא נמצא', p('בחרי תחנה מהמפה.'), link(route('map'), 'למפה', true)) + '</div>';
    else body = atlas();
    root.innerHTML =
      '<section class="sc-app" data-phase="' +
      phase + (scene && !book && overlay && inRoom() ? '" data-help="' + overlay : '') +
      '" data-world="' +
      area +
      '" style="--sc-ambient:url(./assets/' +
      (area === 'physics' ? 'mechanics-bench' : 'sky-gallery') +
      '.webp)">' +
      body +
      '</section>';
    if ($('[data-new-unlock]')) celebrateChapter = 0;
    syncBoard();
    const glossaryEntry = stationGlossary();
    const instructions = $('template[data-content]');
    if (instructions) markUnitText(instructions.content);
    const question = $('.sc-prediction-prompt');
    if (question) markUnitText(question);
    for (const caption of root.querySelectorAll('.sc-duet-card figcaption')) markUnitText(caption);
    if (glossaryEntry && instructions) markConcepts(instructions.content, glossaryEntry.terms, scienceConcepts);
    if (instructions) keepPunctuation(instructions.content);
    for (const part of observedPaper) observer.unobserve(part);
    // A growing table of measurements or a wrapping title takes room from the page without resizing the app.
    observedPaper = [...root.querySelectorAll('.voy-rows, .sc-panel, .sc-panel > h2, .sc-foot')];
    for (const part of observedPaper) observer.observe(part);
    const crew = $('.sc-crew');
    if (crew) api.showCrew?.(crew, 'welcome', area + '-entry');
    headerActions();
    syncFirstLook();
    sampleButton();
    publishVoice();
    layout();
    if (focus) {
      const heading = $('.sc-panel h2') || $('.sc-map h1');
      if (heading) heading.tabIndex = -1;
      const target = exploring() && !heading?.offsetHeight ? $('[data-scrub]') : heading;
      target?.focus({ preventScroll: true });
    }
  }
  function layout() {
    if (disposed) return;
    if (reviewing()) {
      paintCompare();
      return;
    }
    if ($('.sc-map')) mapLayout();
    else {
      fitPanel();
      const preview = $('[data-note-preview]');
      if (preview) {
        const which = noteScene();
        if (noteView === 'trial') {
          paintStationPreview(preview, which, true, everydayPair(which).trials[trialIndex], 1);
        } else if (noteView === 'case') {
          paintStationPreview(preview, which, true, everydayPair(which).trials[0]);
        } else paintStationPreview(preview, which, true);
      }
      paint(true);
      placeConceptMarker();
    }
  }
  function scheduleLayout() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(layout);
  }
  function continueMission() {
    rec.run = null;
    beginMission(scene, rec);
    t = 0;
    side = 'b';
    persist();
    render(true);
  }
  root.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-sc]');
      if (!b || b.disabled) return;
      switch (b.dataset.sc) {
        case 'instrument-sample':
          toggleSample();
          break;
        case 'reading-caption':
          if (!observation || rec.lesson?.phase !== 'reading') break;
          readingCaptionOpen = !readingCaptionOpen;
          b.setAttribute('aria-expanded', String(readingCaptionOpen));
          $('#sc-measurement-words').hidden = !readingCaptionOpen;
          scheduleLayout();
          break;
        case 'reading-zoom':
          if (!readingInstrument()) break;
          magnifiedReading = !magnifiedReading;
          b.setAttribute('aria-pressed', String(magnifiedReading));
          b.setAttribute('aria-label', magnifiedReading ? 'חזרה לאיור השלם' : 'הגדלת אזור המדידה');
          b.textContent = magnifiedReading ? '↙' : '⌕';
          paint(true);
          break;
        case 'prediction-hint':
          if (active()?.phase === 'predict') openNote('hint');
          break;
        case 'reading-clue':
        case 'reading-answer': {
          if (!observation || rec.lesson?.phase !== 'reading') break;
          if (b.dataset.sc === 'reading-answer' && Number(b.dataset.choice) === observation.answer) {
            rec.lesson.phase = 'readback';
          } else {
            rec.lesson.readingClue = true;
            if (b.dataset.sc === 'reading-answer') rec.lesson.readingMiss = Number(b.dataset.choice);
          }
          persist();
          render(true);
          break;
        }
        case 'reading-next':
          if (rec.lesson?.phase !== 'readback') break;
          magnifiedReading = false;
          rec.lesson.phase = 'change';
          persist();
          render(true);
          break;
        case 'rotate-view':
          instrumentView?.rotate();
          if (instrumentView?.cameraLabel) {
            const rotate = $('[data-sc="rotate-view"]');
            rotate.setAttribute('aria-label', instrumentView.cameraLabel);
            rotate.querySelector('.sc-rotate-label').textContent = instrumentView.cameraLabel;
          }
          paint(true);
          break;
        case 'lesson-replay':
          replayLesson();
          break;
        case 'lesson-launch':
          if (!teaching() || rec.lesson.phase !== 'intro') break;
          rec.lesson.phase = 'observe';
          rec.lesson.explore = true;
          t = 0;
          persist();
          if (!exploring()) break;
          if (reduced.matches) {
            t = scene.duration;
            rec.lesson.viewed = true;
            persist();
            render(true);
          } else play();
          break;
        case 'lesson-review':
          if (!exploring() || !rec.lesson.viewed) break;
          delete rec.lesson.explore;
          delete rec.lesson.viewed;
          t = scene.duration;
          ended();
          break;
        case 'lesson-start':
        case 'lesson-object':
          if (!teaching() || rec.lesson.phase !== 'intro') break;
          rec.lesson.phase = 'landmark';
          large = false;
          persist();
          render(true);
          break;
        case 'lesson-observe':
          if (!teaching() || rec.lesson.phase !== 'landmark') break;
          rec.lesson.phase = 'observe';
          persist();
          render(true);
          break;
        case 'lesson-run':
          if (!teaching() || rec.lesson.phase !== 'change') break;
          rec.lesson.params = { ...demonstration.b };
          rec.lesson.phase = 'repeat';
          t = 0;
          persist();
          play();
          break;
        case 'lesson-answer':
          if (!teaching() || rec.lesson.phase !== 'check') break;
          if (Number(b.dataset.choice) === fieldNote.answer) {
            rec.lesson.phase = 'explain';
            delete rec.lesson.revisit;
          } else {
            // The clue replaces the instruction on the page she answered from.
            rec.lesson.revisit = true;
            readPage = 0;
          }
          persist();
          render(true);
          break;
        case 'lesson-finish':
        case 'lesson-skip':
          leaveLesson(b.dataset.sc === 'lesson-finish');
          break;
        case 'play':
          play();
          break;
        case 'pin':
          rememberReference();
          break;
        case 'compare-free':
        case 'compare':
          openCompare();
          break;
        case 'review-first':
          openFirstReading();
          break;
        case 'compare-play':
          toggleCompare();
          break;
        case 'map-prev':
        case 'map-next':
          mapLayout(b.dataset.sc === 'map-next' ? 1 : -1);
          if (e.detail === 0) $('.voy-row:not([hidden])')?.focus({preventScroll:true});
          break;
        case 'read-prev':
        case 'read-next': {
          let move = 'page';
          if (b.dataset.sc === 'read-next' && b.closest('[data-expand]')) {
            taskReading = true;
            readPage = 0;
            move = 'expand';
          } else if (b.dataset.sc === 'read-prev' && taskReading && readPage === 0) {
            taskReading = false;
            move = 'summary';
          } else {
            readPage += b.dataset.sc === 'read-next' ? 1 : -1;
          }
          fitPanel(move);
          paint(true);
          if (move === 'expand' && $('.sc-open-sheet')) $('.sc-panel h2')?.focus({preventScroll:true});
          if (move === 'summary' && $('.sc-pages[data-expand]')) $('[data-sc="read-next"]')?.focus({preventScroll:true});
          break;
        }
        case 'enlarge':
          large = !large;
          render();
          $('[data-sc="enlarge"]')?.focus({ preventScroll: true });
          break;
        case 'predict':
          if (mission && rec.run?.phase === 'tune') {
            if (!prepared(scene, rec.run)) {
              rec.run.params = scenario(scene, rec.run).b;
              rec.run.helped = true;
            }
            rec.run.phase = 'predict';
            persist();
            render(true);
          }
          break;
        case 'answer':
          if (mission && commitPrediction(scene, rec.run, Number(b.dataset.choice))) {
            t = 0;
            persist();
            render(true);
            play();
          }
          break;
        case 'next':
          continueMission();
          break;
        case 'side-a':
        case 'side-b':
          side = b.dataset.sc === 'side-a' ? 'a' : 'b';
          render();
          $('[data-sc="side-' + side + '"]')?.focus();
          break;
        case 'close':
          openNote('');
          break;
        case 'fact':
          openNote('fact');
          break;
        case 'case-answer':
          caseChoice = Number(b.dataset.index);
          render(true);
          break;
        case 'case-try':
          if (caseChoice === null || !allowed(noteScene().id)) break;
          noteView = 'trial';
          trialIndex = 0;
          render(true);
          break;
        case 'case-return':
          noteView = 'case';
          render(true);
          break;
        case 'case-switch':
          trialIndex = Number(b.dataset.index);
          render();
          if (!$('.sc-visible .sc-field-result')) fitPanel('trial-result');
          ($('.sc-visible [data-sc="case-switch"][aria-pressed="true"]') ||
            $('[data-sc="read-prev"]'))?.focus({preventScroll:true});
          break;
        case 'case-show':
        case 'case-fact':
          noteView = b.dataset.sc === 'case-show' ? 'case' : 'fact';
          caseChoice = null;
          render(true);
          break;
        case 'note-prev':
        case 'note-next':
          bookIndex += b.dataset.sc === 'note-next' ? 1 : -1;
          noteView = 'case';
          caseChoice = null;
          if (book) history.replaceState(history.state, '', route('notebook/' + orderedStations[bookIndex]));
          render(true);
          break;
      }
    },
    opt,
  );
  root.addEventListener(
    'input',
    (e) => {
      if (e.target.hasAttribute('data-compare-time')) {
        stopCompare();
        compareT = (Number(e.target.value) * scene.duration) / 100;
        paintCompare();
        const control = $('[data-sc="compare-play"]');
        if (control) control.textContent = reviewPlayLabel();
      }
      if (e.target.dataset.param) {
        updateParams({ [e.target.dataset.param]: e.target.value });
      }
      if (e.target.hasAttribute('data-scrub')) {
        stop();
        t = (scene.duration * Number(e.target.value)) / 100;
        paint(true);
        deferSave();
        if (exploring()) {
          if (t >= scene.duration) rec.lesson.viewed = true;
          syncFirstLook();
        } else {
          const b = $('[data-sc="play"]');
          if (b) b.textContent = freePlayLabel();
        }
      }
    },
    opt,
  );
  root.addEventListener(
    'change',
    (e) => {
      if (e.target.dataset.param) {
        updateParams({ [e.target.dataset.param]: e.target.value });
        persist();
      }
      if (exploring() && e.target.hasAttribute('data-scrub')) persist();
    },
    opt,
  );
  function gesture(e) {
    const c = e.target,
      r = active();
    if (!scene?.gesture || overlay || !c.matches('.sc-instrument') ||
        (teaching() && rec.lesson.phase !== 'change') || (r && r.phase !== 'tune')) return;
    const box = c.getBoundingClientRect(),
      k = Math.min(box.width / 800, box.height / 400);
    const x = (e.clientX - box.x - (box.width - 800 * k) / 2) / (800 * k),
      y = (e.clientY - box.y - (box.height - 400 * k) / 2) / (400 * k);
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    const values = teaching() ? rec.lesson.params : r ? r.params : freeParams;
    if (e.type === 'pointerdown' && !teaching() && !r && instrumentView?.pickAtom &&
        instrumentView.pickAtom(x*800,y*400,frameTime(),values.temperature,Math.min(36,Math.max(14,12/k)))) {
      paint(true);
      return;
    }
    const patch = scene.gesture(x, y, values, instrumentView, frameTime()) || {};
    if (Object.keys(patch).length) updateParams(patch);
  }
  root.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target;
      if (
        !scene?.holdControl ||
        mission ||
        teaching() ||
        overlay ||
        !e.isPrimary ||
        e.button !== 0 ||
        !target.matches('[data-hand],.sc-instrument')
      )
        return;
      e.preventDefault();
      $('[data-hand]')?.focus({ preventScroll: true });
      target.setPointerCapture(e.pointerId);
      beginHand(e.pointerId);
    },
    opt,
  );
  root.addEventListener('pointerup', (e) => releaseHand(e.pointerId), opt);
  root.addEventListener(
    'pointercancel',
    (e) => {
      if (hand?.key === e.pointerId) stop(true);
    },
    opt,
  );
  root.addEventListener(
    'keydown',
    (e) => {
      if (e.target.matches('[data-hand]') && ['Space', 'Enter'].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) beginHand('key');
      }
    },
    opt,
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (hand?.key === 'key' && ['Space', 'Enter'].includes(e.code)) {
        e.preventDefault();
        releaseHand('key');
      }
    },
    opt,
  );
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isPrimary && e.button === 0 && e.target.matches('.sc-instrument') && scene?.gesture) {
        e.target.setPointerCapture(e.pointerId);
        gesture(e);
      }
    },
    opt,
  );
  root.addEventListener(
    'pointermove',
    (e) => {
      if (e.buttons === 1 && e.target.hasPointerCapture?.(e.pointerId)) gesture(e);
    },
    opt,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !e.target.closest('academy-header') && (overlay || large)) {
        e.preventDefault();
        if (overlay) openNote('');
        else {
          large = false;
          render(true);
        }
      }
    },
    opt,
  );
  const suspend = () => {
    stopSample();
    if (hand) {
      stop(true);
      render();
    }
    if (comparePlaying) {
      stopCompare();
      render();
    }
    if (playing) {
      stop(true);
      render();
    } else if (scene) persist();
  };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) suspend();
    },
    opt,
  );
  window.addEventListener('pagehide', suspend, opt);
  window.addEventListener('academy-audio-mute', (event) => {
    if (event.detail.muted) stopSample();
    sampleButton();
    if (receiverBus) receiverBus.gain.setValueAtTime(Number(sound && !event.detail.muted), audio.currentTime);
    if (playing && scene?.audioArrival) publishVoice();
  }, opt);
  window.addEventListener('academy-voice-change', () => {
    if (window.AstroVoice?.active) stopSample();
  }, opt);
  document.addEventListener('click', e => {
    if (endSample && !e.target.closest('[data-sc="instrument-sample"]')) stopSample();
  }, {capture:true, signal:abort.signal});
  document.addEventListener('toggle', e => {
    if (endSample && e.target.matches?.('dialog[open]')) stopSample();
  }, {capture:true, signal:abort.signal});
  window.addEventListener(
    'blur',
    () => {
      if (hand) {
        stop(true);
        render();
      }
    },
    opt,
  );
  const storageKey = 'astromatika.' + area + '.v1';
  function refreshProgress() {
    const fresh = initialScience(api.load());
    store = fresh;
    if (isPhysics) access = physicsAccess(store.scenes);
    if (scene && !allowed(scene.id)) {
      clearTimeout(saveTimer);
      hand = null;
      stop();
      stopCompare();
      overlay = '';
      large = false;
      scene = undefined;
      rec = sceneRecord();
      celebrateChapter = 0;
      render();
      return;
    }
    if (!scene && requestedScene && allowed(requestedScene.id)) {
      scene = requestedScene;
      instrumentView = scene.createView?.(scheduleLayout);
      savedScene = progressSignature(store.scenes[scene.id]);
      restoreRecord(store.scenes[scene.id]);
      persist(true);
      render();
      return;
    }
    if (scene) {
      const record = fresh.scenes[scene.id];
      const snapshot = progressSignature(record);
      if (snapshot === savedScene) return;
      clearTimeout(saveTimer);
      stop();
      stopCompare();
      overlay = '';
      large = false;
      savedScene = snapshot;
      restoreRecord(record);
    }
    if (!playing) render();
  }
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey && !window.AstroAccounts?.status().user) refreshProgress();
  }, opt);
  window.addEventListener('academy-progress-updated', (event) => {
    if (event.detail.keys.includes(storageKey)) refreshProgress();
  }, opt);
  const observer = new ResizeObserver(scheduleLayout);
  observer.observe(root);
  document.fonts.ready.then(() => {
    if (!disposed) scheduleLayout();
  });
  render();
  return () => {
    stop();
    stopSample();
    stopCompare();
    cancelAnimationFrame(layoutFrame);
    clearTimeout(saveTimer);
    if (scene) persist();
    disposed = true;
    glossary.dispose();
    abort.abort();
    observer.disconnect();
    instrumentView?.dispose();
    audio?.close().catch(() => {});
    api.setHeaderActions?.([]);
    root.classList.remove('sc-host');
  };
}
