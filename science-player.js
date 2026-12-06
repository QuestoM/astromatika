import { secretSlot } from './secrets-catalog.js';
import { scienceVoice } from './science-narration.js';
import { scienceLessons } from './science-lessons.js';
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
  prepared,
  beginMission,
  commitPrediction,
  scienceChoiceOrder,
  finishComparison,
  finishObservation,
} from './science-engine.js';
import { paginateBlocks } from './page-fragments.js';
import { extraDiscoveries } from './science-discoveries.js';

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
const p = (content) => '<p>' + esc(content) + '</p>';
const measured = (text) =>
  String(text).replace(/[-−+]?\d+(?:[.,:/]\d+)*(?:%|°)?/g, (n) => '\u2066' + n + '\u2069');
const factSource = (f) =>
  '<a class="sc-source" href="' +
  esc(f.url) +
  '" target="_blank" rel="noopener noreferrer">' +
  esc(f.source) +
  ' ↗</a>';
const sourceBlock = (f) => '<div class="sc-fact-text">' + p(f.text) + factSource(f) + '</div>';

export function mountScience(root, api, area, scenes) {
  const meta = science[area],
    byId = new Map(scenes.map((s) => [s.id, s]));
  const path = api.path || [],
    requestedScene = byId.get(path[0]),
    mission = path[1] === 'mission';
  let store = initialScience(api.load());
  const isPhysics = area === 'physics';
  let access = physicsAccess(isPhysics ? store.scenes : {});
  const allowed = id => !isPhysics || access.available(id);
  let scene = requestedScene && allowed(requestedScene.id) ? requestedScene : undefined;
  const demonstration = requestedScene && scenario(requestedScene, { index: 0 });
  const fieldNote = requestedScene && scienceFieldNotes[requestedScene.id];
  let book = path[0] === 'notebook',
    overlay = '',
    groupIndex = 0,
    mapPage = 0,
    bookIndex = 0,
    readPage = 0,
    side = 'b',
    large = false;
  let rec = sceneRecord(scene && store.scenes[scene.id]);
  let savedScene = JSON.stringify(scene && store.scenes[scene.id]);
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    abort = new AbortController(),
    opt = { signal: abort.signal };
  const $ = (s) => root.querySelector(s),
    teaching = () => lessonInProgress(rec.lesson),
    active = () => (mission && scene && !teaching() ? rec.run : null);
  const route = (id = '', guided = false) =>
    '#' + area + (id ? '/' + id : '') + (guided ? '/mission' : '');
  root.classList.add('sc-host');
  root.dataset.science = area;
  const currentRecord = (id) => sceneRecord(store.scenes[id]);
  const allIds = meta.groups.flatMap((g) => g.ids);
  const levelGroups = isPhysics ? physicsLevels.map((level, index) => ({
    name: 'שלב ' + (index + 1) + ' · ' + level.title, ids: level.ids.filter(id => byId.has(id)),
  })) : [];
  const mapGroups = [...levelGroups, ...meta.groups];
  const groupFor = (id) =>
    Math.max(
      0,
      mapGroups.findIndex((g) => g.ids.includes(id)),
    );
  const previousPath = () =>
    byId.has(store.last) && allowed(store.last) ? route(store.last, store.lastMode === 'mission') : route(meta.first);
  if (scene) {
    restoreRecord(store.scenes[scene.id]);
    if (!teaching() && !mission && rec.run && ['tune', 'predict'].includes(rec.run.phase)) rec.run.helped = true;
    persist(true);
  } else groupIndex = isPhysics ? physicsLevels.indexOf(access.current) : groupFor(store.last);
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
    const other = fresh.scenes[scene.id];
    const snapshot = JSON.stringify(other);
    if (snapshot !== savedScene) {
      // Another tab changed this instrument since our last read.
      store = fresh;
      savedScene = snapshot;
      restoreRecord(other);
      return;
    }
    const mode = mission ? 'mission' : 'free';
    if (JSON.stringify(rec) !== snapshot) {
      rec.revision = Math.max(Date.now(), (rec.revision || 0) + 1);
      fresh.scenes[scene.id] = rec;
      savedScene = JSON.stringify(rec);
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
    const input = $('[data-param="' + id + '"]'),
      out = $('[data-value="' + id + '"]');
    const display = labelValue(
      scene.controls.find((c) => c.id === id),
      v,
    );
    if (input) {
      input.value = v;
      input.setAttribute('aria-valuetext', display);
    }
    if (out) out.textContent = measured(display);
    const compare = $('[data-sc="compare-free"]');
    if (compare) compare.disabled = !canCompareFree();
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
    const k = Math.min(w / 800, h / 400, (sharedScale ?? Infinity) * dpr);
    ctx.save();
    ctx.translate((w - 800 * k) / 2, (h - 400 * k) / 2);
    ctx.scale(k, k);
    ctx.beginPath();
    ctx.rect(0, 0, 800, 400);
    ctx.clip();
    s.draw(ctx, params, at);
    if (canvas.classList.contains('sc-instrument') && teaching() && !overlay) {
      const [x, y, width, height] = scienceLessons[s.id].focus;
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
      const reading = measured(scene.readout(vals, at));
      const out = $('.sc-reading');
      if (out) out.textContent = reading;
      let looking = '';
      if (teaching() && rec.lesson.phase === 'observe') looking = scienceLessons[scene.id].look + ' ';
      if (teaching() && rec.lesson.phase === 'landmark') looking = fieldNote.object + '. ' + fieldNote.landmark + ' ';
      c.setAttribute('aria-label', scene.title + '. ' + looking + reading);
      const scrub = $('[data-scrub]');
      if (scrub) scrub.value = String(Math.round((at / scene.duration) * 100));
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
  function ended() {
    stop();
    if (teaching()) {
      rec.lesson.phase = rec.lesson.phase === 'observe' ? 'change' : 'check';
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
          const count = physicsAccess({ ...store.scenes, [scene.id]: rec }).seals;
          if (physicsLevels.some(level => level.seals === count)) rec.run.openedLevelAt = count;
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
      if (!mission && !teaching() && t >= scene.duration) {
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
  function controlMarkup(c, value, target) {
    const goal = target === undefined ? '' : '<small class="sc-target" data-target="' + target +
      '" data-reached="' + (value === target) + '">יעד · ' + esc(measured(labelValue(c, target))) + '</small>';
    const label = '<label for="sc-param-' + c.id + '">' + esc(c.label) + goal + '</label>';
    if (c.options)
      return (
        '<div class="sc-control sc-select">' +
        label +
        '<select id="sc-param-' +
        c.id +
        '" data-param="' +
        c.id +
        '">' +
        c.options
          .map(
            (o) =>
              '<option value="' +
              o.value +
              '" ' +
              (o.value === value ? 'selected' : '') +
              '>' +
              esc(o.label) +
              '</option>',
          )
          .join('') +
        '</select></div>'
      );
    return (
      '<div class="sc-control"><div>' +
      label +
      '<output data-value="' +
      c.id +
      '" for="sc-param-' +
      c.id +
      '">' +
      esc(measured(labelValue(c, value))) +
      '</output></div>' +
      '<input id="sc-param-' +
      c.id +
      '" type="range" dir="ltr" aria-valuetext="' +
      esc(labelValue(c, value)) +
      '" data-param="' +
      c.id +
      '" min="' +
      c.min +
      '" max="' +
      c.max +
      '" step="' +
      (mission || teaching() ? c.missionStep || c.step : c.step) +
      '" value="' +
      value +
      '"></div>'
    );
  }
  function syncControl(c, value) {
    const input = $('[data-param="' + c.id + '"]');
    if (!input) return;
    const display = labelValue(c, value);
    input.value = String(value);
    input.setAttribute('aria-valuetext', display);
    const control = input.closest('.sc-control');
    const output = control.querySelector('output');
    if (output) output.textContent = measured(display);
    const goal = control.querySelector('[data-target]');
    if (goal) goal.dataset.reached = String(value === Number(goal.dataset.target));
  }
  function updateParams(patch) {
    const r = active();
    if (r && r.phase !== 'tune' || teaching() && rec.lesson.phase !== 'change') return;
    if (!r && !teaching() && scene.originControl && scene.originControl in patch) {
      stop();
      t = 0;
      const b = $('[data-sc="play"]');
      if (b) b.textContent = 'הפעילי את המכשיר';
    }
    const allowed = teaching() ? demonstration.changed : r ? scenario(scene, r).changed : scene.controls;
    const values = teaching() ? rec.lesson.params : r ? r.params : freeParams;
    for (const c of allowed) {
      if (!(c.id in patch)) continue;
      values[c.id] = snap(c, patch[c.id]);
      syncControl(c, values[c.id]);
    }
    const rerun = $('[data-sc="lesson-run"]');
    if (rerun) rerun.textContent = lessonRunLabel();
    const next = $('[data-sc="predict"]');
    if (next) next.textContent = predictionLabel(r);
    const compare = $('[data-sc="compare-free"]');
    if (compare) compare.disabled = !canCompareFree();
    paint(true);
    deferSave();
  }
  function atlas() {
    const group = mapGroups[groupIndex],
      last = allowed(store.last) && byId.get(store.last);
    const groups = (list, offset) => list.map((g, i) =>
      '<option value="' + (offset + i) + '"' + (groupIndex === offset + i ? ' selected' : '') + '>' + esc(g.name) + '</option>'
    ).join('');
    const goal = access.next
      ? 'לשלב הבא אספי ' + sealGoal(access.next.seals) + '. יש לך ' + access.seals + '.'
      : 'כל ששת השלבים פתוחים.';
    const options = isPhysics
      ? '<optgroup label="שלבי החקר">' + groups(levelGroups, 0) + '</optgroup><optgroup label="נושאי הניסוי">' + groups(meta.groups, levelGroups.length) + '</optgroup>'
      : groups(meta.groups, 0);
    return (
      '<section class="sc-map"><header class="sc-map-hero" style="--sc-art:url(./assets/' +
      meta.art +
      ')"><div><h1>' +
      meta.title +
      '</h1>' +
      p(isPhysics ? 'ניצה תלווה אותך בניסוי הראשון. שתי תחזיות שונות שתפענחי בעצמך באותה תחנה יעניקו לך חותם.' : meta.invitation) +
      link(previousPath(), last ? 'המשיכי ב' + last.title : meta.primary, true) +
      ' ' +
      link(route('notebook'), 'יומן התגליות') +
      '<middot-invitation data-mid-slot="'+area+'" data-mid-context="enter" data-mid-return="#'+area+'"></middot-invitation>' +
      '</div><div class="sc-crew"></div>' + secretSlot(isPhysics ? 'two-suns' : 'queens-crown') + '</header>' +
      '<section class="sc-index" aria-label="בחירת מכשיר"><div class="sc-index-head"><h2>' +
      (area === 'physics' ? 'שולחנות הניסוי' : 'מפת התצפיות') +
      '</h2>' +
      '<select data-group aria-label="' + (isPhysics ? 'בחירת שלב או נושא' : 'בחירת נושא') + '">' + options + '</select>' +
      '<div class="sc-map-pages" hidden>' +
      btn('map-prev', '→', false, 'aria-label="עמוד קודם"') +
      '<span></span>' +
      btn('map-next', '←', false, 'aria-label="עמוד הבא"') +
      '</div></div>' +
      (isPhysics ? '<div class="sc-level-goal" data-seals="' + access.seals + '"><strong>' + esc(access.current.title) + '</strong> · ' + esc(goal) + '</div>' : '') +
      '<div class="sc-cards">' +
      group.ids
        .map((id) => {
          const s = byId.get(id),
            r = currentRecord(id), locked = !allowed(id), level = physicsLevelFor(id);
          return (
            '<a class="sc-card' + (locked ? ' sc-locked' : '') + '" data-station="' + id + '" href="' +
            route(id, !!r.run && r.run.phase !== 'result') +
            '"><div class="sc-mini"><canvas data-preview="' +
            id +
            '" aria-hidden="true"></canvas>' +
            (locked ? '<span class="sc-lock-label">נעול · שלב ' + level.number + '</span>' : '') + '</div>' +
            '<div><strong>' +
            esc(s.title) +
            '</strong><small>' +
            esc(locked ? 'ייפתח כשתאספי ' + sealGoal(level.seals) : r.run && r.run.phase !== 'result' ? 'המשיכי בחקירה שלך' : scienceLessons[id].question) +
            '</small>' +
            (r.mastered ? '<b aria-label="חותם חקר">✦</b>' : '') +
            '</div></a>'
          );
        })
        .join('') +
      '</div></section></section>'
    );
  }
  function mapLayout() {
    const grid = $('.sc-cards');
    if (!grid) return;
    const nav = $('.sc-map-pages'),
      cards = [...grid.children];
    let cols = Math.min(
      cards.length,
      4,
      Math.max(1, Math.floor((grid.clientWidth + 10) / (grid.clientWidth < 620 ? 138 : 180))),
    );
    const rows = Math.min(
      Math.ceil(cards.length / cols),
      Math.max(1, Math.floor((grid.clientHeight + 8) / (grid.clientWidth < 620 ? 100 : 118))),
    );
    if (rows > 1 && cards.length <= cols * rows) cols = Math.ceil(cards.length / rows);
    const cap = cols * rows;
    mapPage = Math.max(0, Math.min(mapPage, Math.ceil(cards.length / cap) - 1));
    grid.style.setProperty('--cols', cols);
    grid.style.setProperty('--rows', rows);
    cards.forEach((card, i) => {
      card.hidden = Math.floor(i / cap) !== mapPage;
      const c = card.querySelector('canvas');
      if (!card.hidden) {
        const s = byId.get(c.dataset.preview);
        draw(c, s, defaults(s), s.duration * 0.42);
      }
    });
    nav.hidden = cards.length <= cap;
    nav.querySelector('span').textContent = mapPage + 1 + ' / ' + Math.ceil(cards.length / cap);
    nav.firstElementChild.disabled = !mapPage;
    nav.lastElementChild.disabled = (mapPage + 1) * cap >= cards.length;
  }
  const pages = () =>
    '<div class="sc-paper"><div class="sc-sheet sc-visible"></div><div class="sc-sheet sc-measure" aria-hidden="true" inert></div></div>' +
    '<div class="sc-pages" hidden>' +
    btn('read-prev', '→ הקודם') +
    '<span aria-live="polite"></span>' +
    btn('read-next', 'הבא ←') +
    '</div>';
  function fitPanel() {
    const m = $('.sc-measure'),
      v = $('.sc-visible'),
      n = $('.sc-pages'),
      tpl = $('template[data-content]');
    if (!m?.clientHeight || !m.clientWidth || !tpl) return;
    n.hidden = true;
    let list = paginateBlocks(m, tpl.content.children);
    if (list.length > 1) {
      n.hidden = false;
      list = paginateBlocks(m, tpl.content.children);
    }
    readPage = clampPage(readPage, list.length);
    v.replaceChildren(...(list[readPage] || []).map((el) => el.cloneNode(true)));
    n.querySelector('span').textContent = readPage + 1 + ' / ' + list.length;
    n.firstElementChild.disabled = readPage === 0;
    n.lastElementChild.disabled = readPage >= list.length - 1;
    if (scene && !overlay && !book) {
      const values = teaching() ? rec.lesson.params : mission ? rec.run.params : freeParams;
      for (const c of scene.controls) syncControl(c, values[c.id]);
    }
  }
  function clampPage(i, len) {
    return Math.max(0, Math.min(i, len - 1));
  }
  function panel(title, content, action = '') {
    return (
      '<section class="sc-panel"><h2 tabindex="-1">' +
      (teaching() && !overlay
        ? '<img class="sc-guide-face" data-voice-speaker="' + (area === 'physics' ? 'nitza' : 'lyra') + '" alt="" src="./assets/crew-' + (area === 'physics' ? 'nitza' : 'lyra') + '.webp">'
        : '') + esc(title) +
      '</h2>' +
      pages() +
      '<template data-content>' +
      content +
      '</template><div class="sc-actions">' +
      action +
      '</div></section>'
    );
  }
  function stationHead(name) {
    const tourPart = teaching() && {intro:1, landmark:1, observe:2, change:3, repeat:3, check:4, explain:4}[rec.lesson.phase];
    return (
      '<header class="sc-station-head"><a href="' +
      route('map') +
      '" aria-label="חזרה למפת התחנות">⌁ <span>למפה</span></a><h1>' +
      esc(name) +
      '</h1>' +
      (teaching() && !overlay ? '<span class="sc-phase sc-tour-part" aria-label="שלב ' + tourPart +
        ' מתוך ארבעה בסיור"><bdi dir="ltr">' + tourPart + '/4</bdi></span>' + btn('lesson-skip', 'דילוג על ההדרכה') :
        scene && !overlay ? '<span class="sc-phase">' + (mission ? 'משימת חקר' : 'חקירה חופשית') + '</span>' +
          btn('lesson-replay', 'סיור עם ' + meta.host) : '') +
      '</header>'
    );
  }
  function canCompareFree() {
    return rec.reference && scene.controls.some((c) => rec.reference[c.id] !== freeParams[c.id]);
  }
  function rememberReference() {
    stop();
    rec.reference = { ...freeParams };
    persist();
    render();
    $('[data-param]')?.focus({ preventScroll: true });
  }
  function stopCompare() {
    cancelAnimationFrame(compareFrame);
    comparePlaying = false;
    compareClock = null;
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
    render(true);
  }
  function comparison() {
    const cards = comparePair
      .map((values, i) => {
        const changes = scene.controls.filter((c) => comparePair[0][c.id] !== comparePair[1][c.id]);
        return (
          '<figure class="sc-duet-card"><figcaption><b>' +
          (i ? 'מדידה ב׳' : 'מדידה א׳') +
          '</b> ' +
          changes.map((c) => esc(c.label) + ' · ' + esc(labelValue(c, values[c.id]))).join(' / ') +
          '</figcaption>' +
          '<div><canvas data-duet="' +
          i +
          '" role="img" aria-label="הדמיה השוואתית"></canvas></div><output data-duet-value="' +
          i +
          '"></output></figure>'
        );
      })
      .join('');
    return (
      stationHead('השוואה בתנועה') +
      '<section class="sc-duet"><div class="sc-duet-cards">' +
      cards +
      '</div><div class="sc-duet-controls">' +
      btn(
        'compare-play',
        comparePlaying ? 'השהיה' : reduced.matches ? 'צעד משותף' : 'הרצה משותפת',
        true,
      ) +
      '<label><span>זמן משותף</span><input type="range" dir="ltr" data-compare-time min="0" max="100" value="' +
      Math.round((compareT / scene.duration) * 100) +
      '" aria-label="זמן משותף לשתי המדידות"></label>' +
      btn('close', 'חזרה') +
      '</div></section>'
    );
  }
  function paintCompare() {
    if (overlay !== 'compare' || !comparePair) return;
    const canvases = [...root.querySelectorAll('[data-duet]')];
    for (const c of canvases) {
      const i = Number(c.dataset.duet),
        reading = measured(scene.readout(comparePair[i], compareT));
      c.setAttribute('aria-label', reading);
      $('[data-duet-value="' + i + '"]').textContent = reading;
    }
    const scale = Math.min(
      ...canvases.map((c) => {
        const b = c.getBoundingClientRect();
        return Math.min(b.width / 800, b.height / 400);
      }),
    );
    canvases.forEach((canvas, i) => draw(canvas, scene, comparePair[i], compareT, scale));
    const slider = $('[data-compare-time]');
    if (slider) slider.value = Math.round((compareT / scene.duration) * 100);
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
      if (disposed || overlay !== 'compare' || !comparePlaying) return;
      compareClock ??= now;
      compareT = Math.min(scene.duration, compareT + (now - compareClock) / 1000);
      compareClock = now;
      paintCompare();
      if (compareT < scene.duration) compareFrame = requestAnimationFrame(advance);
      else {
        stopCompare();
        if (playButton) playButton.textContent = 'הרצה משותפת';
      }
    };
    compareFrame = requestAnimationFrame(advance);
  }
  function instrument() {
    const r = active(),
      playable = teaching() ? ['observe','repeat'].includes(rec.lesson.phase) : !r || ['observe', 'reveal'].includes(r.phase),
      free = !r && !teaching();
    const sensor = teaching() ? ({
      intro: 'לפני ההפעלה',
      landmark: 'לפני ההפעלה',
      observe: 'מדידה ראשונה',
      change: 'תצוגה מקדימה',
      repeat: 'מדידה ב׳',
      explain: 'מדידה ב׳',
    }[rec.lesson.phase] || 'מדידה א׳') : r
      ? r.phase === 'result'
        ? side === 'a'
          ? 'מדידה א׳'
          : 'מדידה ב׳'
        : r.phase === 'reveal'
          ? 'מדידה ב׳'
          : 'מדידה א׳'
      : 'קריאה מהמכשיר';
    return (
      '<div class="sc-display"><div class="sc-view"><canvas class="sc-instrument" role="img" aria-label="' +
      esc(scene.title) +
      '"></canvas>' +
      (teaching() && rec.lesson.phase === 'intro'
        ? '<button type="button" class="sc-object-marker" data-sc="lesson-object" aria-label="' +
          esc('מה רואים במסגרת? ' + fieldNote.object) + '"><span aria-hidden="true">?</span></button>' : '') +
      (!mission && scene.curiosity
        ? '<span class="sc-etching" data-etching="' + scene.curiosity.id + '">' +
          '<span class="ss-etch" aria-hidden="true"></span>' + secretSlot(scene.curiosity.id, true) + '</span>'
        : '') +
      (free && scene.holdControl
        ? '<button type="button" class="sc-thrust" data-hand aria-label="החזיקי לדחיפה בעכבר או במקש הרווח, ושחררי לגלישה" aria-pressed="false">החזיקי לדחיפה</button>'
        : '') +
      (teaching() && rec.lesson.phase === 'intro' ? '' : '<button type="button" class="sc-enlarge" data-sc="enlarge" aria-label="' +
        (large ? 'חזרה למכשירים' : 'הגדלת התצוגה') + '">' +
        (large && teaching() ? '↙ חזרה לסיור' : large ? '↙' : '⛶') + '</button>') +
      '</div>' +
      '<div class="sc-sensor">' + (teaching() && ['check','explain'].includes(rec.lesson.phase)
        ? '<div class="sc-sides" role="group" aria-label="בחרי איזו מדידה להציג במכשיר">' +
          btn('side-a', 'לפני השינוי', false, 'aria-pressed="' + (side === 'a') + '"') +
          btn('side-b', 'אחרי השינוי', false, 'aria-pressed="' + (side === 'b') + '"') + '</div>'
        : '<b>' + sensor + '</b>') + '<output class="sc-reading"></output></div>' +
      (free
        ? '<label class="sc-scrub"><span>מהלך ההדמיה</span><input dir="ltr" type="range" data-scrub min="0" max="100" step="1" value="0" aria-label="מהלך ההדמיה באחוזים"></label>'
        : '') +
      (free && !large
        ? '<div class="sc-capture">' +
          (rec.reference
            ? btn('compare-free', 'השווי למצולם', false, canCompareFree() ? '' : 'disabled') +
              btn('pin', '↻', false, 'aria-label="צילום מצב א׳ מחדש"')
            : btn('pin', 'צלמי מצב א׳')) +
          '</div>'
        : '') +
      (large && playable ? btn('play', free ? freePlayLabel() : playing ? 'השהיה' : 'הפעלה', true) : '') +
      '</div>'
    );
  }
  function lessonRunLabel() {
    const ready = demonstration.changed.every((c) => rec.lesson.params[c.id] === demonstration.b[c.id]);
    return ready ? 'נבדוק מה השתנה' : 'כווני בשבילי ליעד והריצי';
  }
  function predictionLabel(run) {
    return prepared(scene, run) ? 'לתחזית שלי' : 'כווני בשבילי ליעד ונעבור לתחזית';
  }
  function replayLesson() {
    stop(true);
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
    const { a, b, changed } = demonstration;
    const phase = rec.lesson.phase;
    if (phase === 'intro')
      return panel(question, p(intro), btn('lesson-start', 'מה רואים במסגרת?', true));
    if (phase === 'landmark')
      return panel(fieldNote.object, p(fieldNote.landmark), btn('lesson-observe', 'למדידה הראשונה', true));
    if (phase === 'observe')
      return panel('מדידה ראשונה · במה להתבונן?', p(look), btn('play', playing ? 'השהיה' : 'הפעילי את המכשיר', true));
    if (phase === 'change')
      return panel('כווני למדידה השנייה', p(change) + changed.map((c) => controlMarkup(c, rec.lesson.params[c.id], b[c.id])).join(''),
        btn('lesson-run', lessonRunLabel(), true));
    if (phase === 'repeat')
      return panel('הניסוי אחרי השינוי', p('עקבי שוב אחרי אותה מדידה. מה השתנה מאז ההפעלה הראשונה?'), btn('play', playing ? 'השהיה' : 'המשיכי את המדידה', true));
    if (phase === 'check') {
      const clue = rec.lesson.revisit ? '<p class="sc-field-clue" role="status">' + esc(fieldNote.clue) + '</p>' : '';
      return panel(fieldNote.question,
        clue + p('השווי במכשיר בין ״לפני השינוי״ ל״אחרי השינוי״. בחרי מה ראית.') +
          btn('compare', 'שתי ההרצות יחד'),
        fieldNote.choices.map((choice, index) => btn('lesson-answer', choice, false, 'data-choice="' + index + '"')).join(''));
    }
    return panel('מה גילינו?', p(explain) +
      p('לפני השינוי · ' + measured(scene.readout(a, scene.duration))) +
      p('אחרי השינוי · ' + measured(scene.readout(b, scene.duration))),
      btn('lesson-finish', rec.run && !rec.run.scored ? 'בחזרה לחקירה שלי' : 'למשימת חקר', true));
  }
  function missionPanel() {
    const r = rec.run,
      { challenge: c, a, b, changed } = scenario(scene, r);
    if (r.phase === 'observe')
      return panel(
        r.guided ? 'ניסוי עם ' + meta.host : c.kind === 'mystery' ? 'תעלומת המדידה' : 'חיזוי עצמאי',
        p(c.kind === 'mystery' ? c.task : 'הפעילי את המכשיר וצפי במצב המוצא.') +
          p(scene.controls.map((v) => v.label + ' · ' + labelValue(v, a[v.id])).join('  |  ')),
        btn('play', playing ? 'השהיה' : r.t > 0 ? 'המשך המדידה' : 'הפעילי מדידה א׳', true),
      );
    if (r.phase === 'tune')
      return panel(
        'שינוי אחד בניסוי',
        p(c.task) + p('מדידה א׳ נשארת על המסך. את מדידה ב׳ נראה אחרי התחזית שלך.') +
          changed.map((v) => controlMarkup(v, r.params[v.id], b[v.id])).join(''),
        btn('predict', predictionLabel(r), true),
      );
    if (r.phase === 'predict') {
      const clue = c.kind === 'mystery'
        ? p('המדידה המסתורית · ' + measured(c.observation)) + p('במדידה א׳ · ' + measured(c.referenceLabel))
        : '';
      return panel(
        c.predict,
        clue || (r.guided ? p(c.hint) : ''),
        scienceChoiceOrder(c).map(i => btn('answer', measured(c.choices[i]), false, 'data-choice="' + i + '"')).join(''),
      );
    }
    if (r.phase === 'reveal')
      return panel(
        'נבדוק מה קורה',
        p(c.predict) + p('הבחירה שלך · ' + measured(c.choices[r.answer])),
        btn('play', playing ? 'השהיה' : 'הפעילי מדידה ב׳', true),
      );
    const correct = r.answer === c.answer;
    const invitation = api.postcardForResult?.(scene.id + '-' + r.id);
    const newlyOpened = isPhysics ? physicsLevels.find(level => level.seals === r.openedLevelAt) : undefined;
    const ordered = isPhysics ? levelGroups.flatMap(g => g.ids) : allIds;
    const position = ordered.indexOf(scene.id);
    const nextStation = rec.mastered && (newlyOpened?.ids.find(id => byId.has(id) && !store.scenes[id]?.mastered) ||
      [...ordered.slice(position + 1), ...ordered.slice(0, position)]
        .find((id) => allowed(id) && !store.scenes[id]?.mastered));
    return panel(
      correct ? (c.kind === 'mystery' ? 'פענחת את המדידה!' : 'התחזית התאימה!') : 'מה הראו המדידות?',
      '<div class="sc-compare">' +
        btn('side-a', 'א׳', false, 'aria-label="להציג מדידה א" aria-pressed="' + (side === 'a') + '"') +
        '<span>' +
        esc(measured(scene.readout(a, scene.duration))) +
        '</span></div>' +
        '<div class="sc-compare">' +
        btn('side-b', 'ב׳', false, 'aria-label="להציג מדידה ב" aria-pressed="' + (side === 'b') + '"') +
        '<span>' +
        esc(measured(scene.readout(b, scene.duration))) +
        '</span></div>' +
        btn('compare', 'השוואה בתנועה') +
        p(c.why) +
        (rec.mastered ? '<p class="sc-earned">✦ חותם חקר הושג בתחנה</p>' :
          p(rec.clean.length ? 'תחזית עצמאית אחת נרשמה. עוד פענוח עצמאי אחד לחותם.' :
            rec.guidedDone && !rec.needsCoach ? 'עכשיו נסי חיזוי עצמאי בדרך לחותם.' : 'בחקירה הבאה תקבלי ליווי.')) +
        (newlyOpened ? '<p class="sc-earned">נפתח שלב חדש · ' + esc(newlyOpened.title) + '</p>' : '') +
        (invitation?.outerHTML || '') +
        (nextStation ? link(route(nextStation, true), 'לתחנה הבאה · ' + byId.get(nextStation).title) : ''),
      btn('next', 'חקירה חדשה', true) + btn('fact', 'תגלית מהעולם') +
        (correct ? '<middot-invitation data-mid-slot="' + area + '" data-mid-context="' + (r.guided ? 'after-help' : 'after-round') + '" data-mid-return="#' + area + '/notebook"></middot-invitation>' : ''),
    );
  }
  function bench() {
    const body = teaching() ? lessonPanel() : mission
      ? missionPanel()
      : panel(
          'נסי בעצמך',
          p(scene.intro) + scene.controls.map((c) => controlMarkup(c, freeParams[c.id])).join(''),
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
  function note() {
    const journal = book || overlay === 'book';
    const which = journal ? byId.get(allIds[bookIndex]) : scene;
    const r = journal ? currentRecord(which.id) : rec;
    let title = which.title,
      contents = '';
    if (overlay === 'hint') {
      title = 'רמז לחקירה';
      contents = p(scenario(scene, rec.run).challenge.hint);
    } else if (overlay === 'model') {
      title = 'איך פועל הדגם?';
      contents =
        p(ideas[which.id]) + '<h3>מה המודל מניח?</h3>' + p(which.modelNote) + factSource(which.fact);
    } else {
      contents =
        (journal
          ? p(r.discoveries ? 'השוואות שביצעת · ' + r.discoveries : 'התצפית הזאת עוד מחכה לך.')
          : '') + sourceBlock(which.fact);
      if (r.mastered && extraDiscoveries[which.id])
        contents +=
          '<h3>' +
          esc(extraDiscoveries[which.id].title) +
          '</h3>' +
          sourceBlock(extraDiscoveries[which.id]);
      const related = relatedInstruments[which.id];
      if (related)
        contents +=
          '<div><a class="sc-source" href="' + related.href + '">' + esc(related.label) + ' ←</a></div>';
      if (journal && r.mastered) contents += '<p class="sc-earned">✦ חותם חקר</p>';
    }
    const actions = journal
      ? (bookIndex ? btn('note-prev', '→ הקודמת') : '') +
        (bookIndex < allIds.length - 1 ? btn('note-next', 'הבאה ←') : '') +
        link(route(which.id), allowed(which.id) ? 'למכשיר' : 'איך פותחים את המכשיר?', true)
      : btn('close', 'חזרה לניסוי', true) +
        (overlay === 'fact' ? link(route('notebook'), 'ליומן התגליות') : '');
    return (
      stationHead(journal ? 'יומן התגליות' : 'מחברת המעבדה') +
      '<div class="sc-notes" style="--sc-art:url(./assets/' +
      meta.art +
      ')"><div class="sc-note-image"></div>' +
      panel(title, contents, actions + (journal ? '<middot-invitation data-mid-slot="'+area+'" data-mid-context="explore" data-mid-return="#'+area+'/notebook"></middot-invitation>' : '')) +
      '</div>'
    );
  }
  function headerActions() {
    const actions = [];
    if (scene && !overlay) {
      if (teaching()) {
        api.setHeaderActions?.([]);
        return;
      }
      actions.push({ label: 'הדרכה עם ' + meta.host, run: replayLesson });
      if (mission && rec.run.phase === 'result')
        actions.push({ label: 'השוואה בתנועה', run: openCompare });
      if (mission && ['tune', 'predict'].includes(rec.run.phase))
        actions.push({ label: 'רמז למשימה', run: () => openNote('hint') });
      actions.push(
        { label: 'תגלית ומקור מדעי', run: () => openNote('fact') },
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
  function openNote(which) {
    stop();
    stopCompare();
    if (active() && which && ['tune', 'predict'].includes(rec.run.phase)) rec.run.helped = true;
    if (which === 'book' && scene) bookIndex = allIds.indexOf(scene.id);
    persist();
    overlay = which;
    large = false;
    readPage = 0;
    render(true);
  }
  function publishVoice() {
    api.setNarration?.(scienceVoice({
      area, scene, book, overlay, locked: !!(requestedScene && !scene),
      notebookScene: book || overlay === 'book' ? byId.get(allIds[bookIndex]) : null,
      lesson: teaching() ? rec.lesson : null, run: active(),
      listening: !!(playing && sound && scene?.audioArrival && !window.AstroVoice?.muted),
    }));
  }
  function render(focus = false) {
    if (disposed) return;
    const locked = requestedScene && !scene;
    const phase = locked ? 'locked' : teaching() ? 'lesson-' + rec.lesson.phase : active()?.phase || 'free';
    const key = [scene?.id, phase, teaching() && rec.lesson.revisit, overlay, bookIndex].join('|');
    if (key !== currentPanelKey) {
      readPage = 0;
      currentPanelKey = key;
    }
    let body;
    if (overlay === 'compare') body = comparison();
    else if (book || overlay) body = note();
    else if (scene) body = bench();
    else if (locked) {
      const level = physicsLevelFor(requestedScene.id);
      const suggested = levelGroups.flatMap(g => g.ids).find(id => allowed(id) && !store.scenes[id]?.mastered) || meta.first;
      body = stationHead(requestedScene.title) +
        '<div class="sc-gate">' + panel('שלב ' + level.number + ' · ' + level.title,
          p('המכשיר ייפתח כשתאספי ' + sealGoal(level.seals) + '. עד עכשיו אספת ' + access.seals + '.') +
          p('כדי לקבל חותם, פענחי בעצמך שתי תחזיות שונות באותה תחנה. אפשר להתחיל עם ניצה.'),
          link(route(suggested, true), 'לניסוי פתוח · ' + byId.get(suggested).title, true)) + '</div>';
    }
    else if (path[0] && path[0] !== 'map')
      body =
        stationHead(meta.title) +
        panel('המכשיר לא נמצא', p('בחרי תחנה מהמפה.'), link(route('map'), 'למפה', true));
    else body = atlas();
    root.innerHTML =
      '<section class="sc-app" data-phase="' +
      phase +
      '" data-world="' +
      area +
      '" style="--sc-ambient:url(./assets/' +
      (area === 'physics' ? 'mechanics-bench' : 'sky-gallery') +
      '.webp)">' +
      body +
      '</section>';
    const crew = $('.sc-crew');
    if (crew) api.showCrew?.(crew, 'welcome', area + '-entry');
    headerActions();
    publishVoice();
    layout();
    if (focus) {
      const node = $('.sc-panel h2') || $('.sc-map h1');
      if (node) {
        node.tabIndex = -1;
        node.focus({ preventScroll: true });
      }
    }
  }
  function layout() {
    if (disposed) return;
    if (overlay === 'compare') {
      paintCompare();
      return;
    }
    if ($('.sc-map')) mapLayout();
    else {
      fitPanel();
      paint(true);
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
        case 'lesson-replay':
          replayLesson();
          break;
        case 'lesson-start':
        case 'lesson-object':
          if (!teaching() || rec.lesson.phase !== 'intro') break;
          rec.lesson.phase = 'landmark';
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
            rec.lesson.revisit = true;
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
        case 'compare-play':
          toggleCompare();
          break;
        case 'map-prev':
          mapPage--;
          mapLayout();
          break;
        case 'map-next':
          mapPage++;
          mapLayout();
          break;
        case 'read-prev':
        case 'read-next':
          readPage += b.dataset.sc === 'read-next' ? 1 : -1;
          fitPanel();
          break;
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
        case 'note-prev':
        case 'note-next':
          bookIndex += b.dataset.sc === 'note-next' ? 1 : -1;
          readPage = 0;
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
        if (control) control.textContent = reduced.matches ? 'צעד משותף' : 'הרצה משותפת';
      }
      if (e.target.dataset.param) {
        updateParams({ [e.target.dataset.param]: e.target.value });
      }
      if (e.target.hasAttribute('data-scrub')) {
        stop();
        t = (scene.duration * Number(e.target.value)) / 100;
        paint(true);
        deferSave();
        const b = $('[data-sc="play"]');
        if (b) b.textContent = freePlayLabel();
      }
    },
    opt,
  );
  root.addEventListener(
    'change',
    (e) => {
      if (e.target.hasAttribute('data-group')) {
        groupIndex = Number(e.target.value);
        mapPage = 0;
        render();
        $('[data-group]')?.focus();
      } else if (e.target.dataset.param) {
        updateParams({ [e.target.dataset.param]: e.target.value });
        persist();
      }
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
    const patch = scene.gesture(x, y, values) || {};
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
    if (receiverBus) receiverBus.gain.setValueAtTime(Number(sound && !event.detail.muted), audio.currentTime);
    if (playing && scene?.audioArrival) publishVoice();
  }, opt);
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
    if (!scene && requestedScene && allowed(requestedScene.id)) {
      scene = requestedScene;
      savedScene = JSON.stringify(store.scenes[scene.id]);
      restoreRecord(store.scenes[scene.id]);
      persist(true);
      render();
      return;
    }
    if (scene) {
      const record = fresh.scenes[scene.id];
      const snapshot = JSON.stringify(record);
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
    stopCompare();
    cancelAnimationFrame(layoutFrame);
    clearTimeout(saveTimer);
    if (scene) persist();
    disposed = true;
    abort.abort();
    observer.disconnect();
    audio?.close().catch(() => {});
    api.setHeaderActions?.([]);
    root.classList.remove('sc-host');
  };
}
