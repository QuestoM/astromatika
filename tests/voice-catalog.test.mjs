import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { labels, shelfCue } from '../dialogue-catalog.js';
import test from 'node:test';
import { astronomyLessons, scienceLessons } from '../science-lessons.js';
import { science } from '../science-tracks.js';
import { scienceVoice } from '../science-narration.js';
import { everydayNarration } from '../science-everyday.js';
import { observationNarration, physicsObservations } from '../physics-observations.js';
import { scienceFieldNotes, scienceFieldVoiceLines } from '../science-field-notes.js';
import { scienceConcepts, scienceConceptVoiceLines, stationConcepts } from '../science-glossary.js';
import { diagramReadingsVoice } from '../science-unit-readings.js';
import { scienceUnits, scienceUnitVoiceLines } from '../science-units.js';
import { scienceTipPreview } from '../science-tip-previews.js';
import { scienceTipNarration, observatoryTipVoiceLines } from '../science-tip-narration.js';
import { unitReadingParts } from '../science-unit-readings.js';
import { scienceVoyages, scienceVoyageVoiceLines } from '../science-voyages.js';
import { knowledgeFirstVoiceLines } from '../knowledge-first.js';
import { clockDialVoices } from '../clock-dial.js';
import { stationVoiceLines } from '../station-voice-lines.js';
import { recordedExplanation, recordedQuestion, researchRecordings, researchTopicRecordings, researchWorkshopRecordings } from '../research-narration.js';
import { research } from '../research-tracks.js';
import { secrets } from '../secrets-catalog.js';
import { secretNarration } from '../academy-secrets.js';
import { natureFacts } from '../knowledge-nature.js';
import { inventionFacts } from '../knowledge-inventions.js';
import { peopleFacts } from '../knowledge-people.js';
import { knowledgeNarration, topicSpeakers } from '../knowledge-narration.js';
import { knowledgeGuideLines } from '../knowledge-games.js';
import { encounterVoiceLines } from '../companion-encounters.js';
import { algebraHint } from '../five-story-hints.js';
import { leverVoice } from '../physics-lever-yard.js';
import { companionLines } from '../companion-lines.js';
import { everyday } from '../knowledge-everyday.js';
import { fiveVoices } from '../five-voices.js';
import { balanceVoiceLines, balanceLesson } from '../five-balance.js';
import { makeFiveProblem } from '../five-model.js';
import { walkthroughVoiceLines } from '../five-walkthrough-voices.js';
import { orientationContent, orientationVoiceLines } from '../five-orientation-content.js';
import { balanceOrientation, balanceFirstVoiceLines } from '../five-balance-orientation.js';
import { fiveRoadGuides } from '../five-road-lines.js';
import { feelingsGuideLines, reflectionCue } from '../feelings-narration.js';
import { feelingCases } from '../feelings-cases.js';
import { mathTransferLines, transferProblems } from '../math-transfer-lines.js';
import { timesVoices } from '../times-voices.js';
import { duoVoiceLines } from '../middot-duo-content.js';
import { middotVoiceLines } from '../middot-cards.js';

import { pizzaVoiceLines } from '../pizza-orders.js';
import { bodyModelLines } from '../body-model-lines.js';
import { marketVoiceLines } from '../market-prompts.js';
import { roverVoiceLines } from '../rover-prompts.js';
import { arcadeVoiceLines } from '../arcade-prompts.js';
import { directory } from '../game-directory.js';
import { homeFeatureVoiceLines } from '../home-worlds.js';
import { bodyLines } from '../body-prompts.js';
import { cityPhrases } from '../vocabulary-phrases.js';
import { vocabularyRecordings } from '../vocabulary-narration.js';
import { stepCues } from '../five-step-guide.js';
import { firstStepVoices } from '../five-first-steps.js';
import { fiveQuestionVoiceLines } from '../five-question-voices.js';
import { targetVoices } from '../science-target-voice.js';
import { pendingRecordings } from '../scripts/pending-recordings.mjs';

const sandbox = {window:{}};
runInNewContext(await readFile(new URL('../voice-lines.js', import.meta.url), 'utf8'), sandbox);
const lines = sandbox.window.AstroVoiceLines;
const speakers = new Set(['kepler','lyra','roni','nitza','luma','pip']);

function assertRecording({ id, text, speaker }) {
  const clip = lines[id];
  assert.ok(clip, 'Missing recording for ' + id);
  assert.equal(clip.text, text, id);
  assert.equal(clip.speaker, speaker, id);
}

test('changing questions have matching recorded guidance and delivery feedback', () => {
  for (const cue of [...fiveQuestionVoiceLines, ...stepCues, ...firstStepVoices]) assertRecording(cue);
  for (const [id, cue] of Object.entries(targetVoices)) assertRecording({id, ...cue});
  assertRecording({id:'express-retry', speaker:'pip', text:'המשלוח חזר. הקשיבי שוב להודעה ונסי אפשרות אחרת.'});
  assertRecording({id:'express-delivered', speaker:'pip', text:'כל המשלוחים הגיעו! אפשר לצאת לעוד סיבוב.'});
});

test('the atlas, its layers, organ questions, quiz choices and feedback match Nitza’s recordings',()=>{
  for (const [id,text] of Object.entries(bodyLines)) assertRecording({id,text,speaker:'nitza'});
});

test('Pip describes the speaking activity without recording a shelf size', () => {
  for (const lang of Object.keys(labels)) for (const mode of ['mixed','only']) {
    const cue = shelfCue(lang,mode);
    assert.equal(lines[cue.id].text,cue.text);
    assert.equal(lines[cue.id].speaker,cue.speaker);
    assert.doesNotMatch(cue.text,/\d|(?:שני|שלושה|ארבעה|חמישה) סיפורי/);
  }
});

test('Pip reads each city encounter and English practice guide in the displayed wording', () => {
  for (const [word, phrase] of Object.entries(cityPhrases)) {
    assertRecording({id:'city-pip-' + word, speaker:'pip', text:phrase.line});
  }
  for (const [id, clip] of Object.entries(vocabularyRecordings)) assertRecording({id,...clip});
});

test('every registered recording resolves to a packaged MP3 with the same speaker and text', async () => {
  const packaged = new Set(await readdir(new URL('../assets/voices/', import.meta.url)));
  const library = new Set(await readdir(new URL('../assets/guides/', import.meta.url)));
  const guideFiles = new Set();
  const referenced = new Set();
  for (const [id, clip] of Object.entries(lines)) {
    assert.match(id, /^[a-z][a-z0-9-]*$/, id);
    assert.ok(speakers.has(clip.speaker), id);
    if (id.startsWith('city-pip-')) {
      assert.equal(clip.speaker,'pip',id);
      assert.match(clip.text,/[A-Za-z]/,id);
      assert.equal(clip.text,cityPhrases[id.slice('city-pip-'.length)]?.line,id);
    } else assert.match(clip.text, /[א-ת]/, id);
    // A corrected line may wait for its recording, as long as the session list names it.
    if (!clip.src) {
      assert.ok(pendingRecordings[id] && !pendingRecordings[id].heard, id + ' has no recording and is not on the list');
      continue;
    }
    if (clip.src.startsWith('./assets/guides/')) {
      const name = clip.src.slice('./assets/guides/'.length);
      assert.ok(library.has(name), id);
      const content = await readFile(new URL('../assets/guides/' + name, import.meta.url));
      const digest = createHash('sha256').update(content).digest('hex').slice(0, 16);
      assert.equal(name, id + '.' + digest + '.mp3', id);
      guideFiles.add(name);
      continue;
    }
    const match = /^\.\/assets\/voices\/([a-z][a-z0-9-]*)\.mp3$/.exec(clip.src);
    assert.ok(match, id);
    const canonical = lines[match[1]];
    assert.ok(canonical, id);
    assert.equal(canonical.src, clip.src, id);
    assert.equal(canonical.text, clip.text, id);
    assert.equal(canonical.speaker, clip.speaker, id);
    const filename = match[1] + '.mp3';
    assert.ok(packaged.has(filename), id);
    referenced.add(filename);
  }
  assert.deepEqual(packaged, referenced, 'Every packaged recording has a player');
  assert.deepEqual(library, guideFiles, 'Every library recording has a player');
});

test('the list for the next recording session names real lines and what is wrong with their clips', () => {
  for (const [id, {heard}] of Object.entries(pendingRecordings)) {
    const clip = lines[id];
    assert.ok(clip, id);
    assert.equal(Boolean(heard), Boolean(clip.src), id + ' says what its present clip says');
    if (heard) assert.ok(!clip.text.includes(heard), id + ' was corrected in the text');
  }
});

test('every science tour step is recorded for the right guide', () => {
  for (const [scene, lesson] of Object.entries(scienceLessons)) {
    for (const phase of ['intro','look','change','explain']) {
      const clip = lines['tour-' + scene + '-' + phase];
      assert.equal(clip?.text, lesson[phase], scene + ' ' + phase);
      assert.equal(clip.speaker, Object.hasOwn(astronomyLessons, scene) ? 'lyra' : 'nitza');
    }
  }
});

test('every physics glossary term and its expanded explanation have their own matching recording', () => {
  const canonical = new Map(scienceConceptVoiceLines.map(line => [line.id, line]));
  for (const [term, entry] of Object.entries(scienceConcepts)) {
    const id = 'concept-' + term;
    for (const [key, text] of [[id, entry.label + '. ' + entry.brief], [id + '-more', entry.more]]) {
      const expected = { id: key, speaker: 'nitza', text };
      assert.deepEqual(canonical.get(key), expected);
      assertRecording(expected);
    }
    assert.notEqual(lines[id].src, lines[id + '-more'].src);
  }
});

test('each measurement abbreviation has a short reading and a separate recorded explanation', () => {
  const canonical = new Map(scienceUnitVoiceLines.map(line => [line.id, line]));
  for (const [unit, entry] of Object.entries(scienceUnits)) {
    const id = 'unit-' + unit;
    for (const [key, text] of [[id, entry.brief], [id + '-more', entry.more]]) {
      const expected = { id: key, speaker: 'nitza', text };
      assert.deepEqual(canonical.get(key), expected);
      assertRecording(expected);
    }
    assert.notEqual(lines[id].src, lines[id + '-more'].src);
  }
  assert.equal(lines['unit-speed'].text, 'מטרים בשנייה');
  assertRecording(diagramReadingsVoice);
});

test('a single tap reads the displayed meaning, and opening the longer passage reads that text', () => {
  for (const [term, entry] of [
    ...Object.entries(scienceConcepts),
    ...Object.entries(scienceUnits).map(([id, value]) => ['unit-' + id, value]),
  ]) {
    const short = scienceTipNarration(term, false, 'physics');
    assert.equal(short.text, scienceTipPreview(term), term);
    assert.equal(short.speaker, 'nitza');
    assertRecording(short);
    const deep = scienceTipNarration(term, true, 'physics');
    const temperature = term === 'unit-kelvin' || term === 'unit-celsius';
    assert.equal(deep.text, temperature ? scienceConcepts[term.slice(5)].more : entry.more);
    assert.equal(deep.speaker, 'nitza');
    assertRecording(deep);
    assert.notEqual(lines[short.id].src, lines[deep.id].src, term);
  }
});

test('Lyra reads the observatory’s instrument units and topics at both depths', async () => {
  const terms = new Set(['kelvin', 'celsius', 'unit-celsius']);
  for (const scene of await science.astronomy.load()) {
    for (const term of stationConcepts[scene.id]?.terms ?? []) terms.add(term);
    const defaults = Object.fromEntries(scene.controls.map(control => [control.id, control.value]));
    const samples = [JSON.stringify(scene), JSON.stringify(scienceLessons[scene.id])];
    for (const control of scene.controls) {
      if (control.unit) samples.push('2 ' + control.unit);
      if (control.format) samples.push(control.format(control.value));
    }
    for (const t of [0, scene.duration]) samples.push(scene.readout(defaults, t));
    for (const sample of samples) {
      for (const {id} of unitReadingParts(sample)) if (id) terms.add('unit-' + id);
    }
  }
  const reachable = new Set();
  for (const term of terms) {
    for (const expanded of [false, true]) {
      const cue = scienceTipNarration(term, expanded, 'astronomy');
      const reference = scienceTipNarration(term, expanded, 'physics');
      assert.equal(cue.speaker, 'lyra', term);
      assert.equal(cue.text, reference.text);
      assertRecording(cue);
      assert.notEqual(lines[cue.id].src, lines[reference.id].src);
      reachable.add(cue.id);
    }
  }
  assert.deepEqual(reachable, new Set(observatoryTipVoiceLines.map(line => line.id)));
});

test('research welcomes, route choices and both kilogram scale states use the matching cast recording', () => {
  for (const guide of [...researchRecordings, ...researchTopicRecordings, ...researchWorkshopRecordings])
    assertRecording(guide);
});

test('each first physics measurement has its own recording for observation, help and discovery', async () => {
  const cues = new Set();
  for (const scene of await science.physics.load()) {
    const task = physicsObservations[scene.id];
    for (const phase of ['question','clue','explain']) {
      const cue = observationNarration(scene.id, phase);
      assert.equal(cue.id, 'physics-observe-' + scene.id + '-' + phase);
      assert.equal(cue.speaker, 'nitza');
      if (phase === 'question') assert.ok(cue.text.startsWith(task.prompt));
      if (phase === 'clue') assert.ok(cue.text.startsWith(task.clue));
      if (phase === 'explain') assert.equal(cue.text, task.explain);
      assertRecording(cue);
      cues.add(lines[cue.id].src);
    }
  }
  assert.equal(cues.size, Object.keys(physicsObservations).length * 3);
});

test('each playable science challenge, hint and notebook discovery has the matching guide recording', async () => {
  for (const [area, track] of Object.entries(science)) {
    for (const scene of await track.load()) {
      const check = (state) => assertRecording(scienceVoice({ area, scene, ...state }));
      assertRecording(everydayNarration(scene.id, false));
      check({ overlay: 'model' });
      check({ overlay: 'fact' });
      check({ book: true, notebookScene: scene });
      for (const [index, challenge] of scene.challenges.entries()) {
        if (challenge.kind !== 'mystery') check({ run: { index, phase: 'tune' } });
        check({ run: { index, phase: 'predict' } });
        check({ run: { index, phase: 'predict' }, overlay: 'hint' });
        check({ run: { index, phase: 'result' } });
      }
    }
  }
});

test('every station instruction is recorded by its crew member', () => {
  for (const [id, text] of Object.entries(stationVoiceLines)) {
    const area = id.split('-')[0];
    const speaker = { astronomy: 'lyra', physics: 'nitza', morse: 'roni', typing: 'roni' }[area];
    assert.ok(speaker, id);
    assertRecording({ id, text, speaker });
  }
});

test('each field note, guided knowledge experiment and clock action has its own matching cast recording', () => {
  const cues = [...scienceFieldVoiceLines, ...knowledgeFirstVoiceLines, ...clockDialVoices];
  for (const row of cues)
    assertRecording({ id: row.id, speaker: row.speaker || row.character, text: row.text });
  assert.equal(new Set(cues.map(row => lines[row.id].src)).size, cues.length);
  for (const scene of Object.keys(scienceFieldNotes))
    for (const part of ['landmark', 'question', 'clue'])
      assert.ok(lines['field-' + scene + '-' + part], scene + ' ' + part);
});

test('each game preview and action on the map has a cast recording', () => {
  for(const [id,text] of Object.entries(bodyModelLines))assertRecording({id,text,speaker:"nitza"});
  for(const cue of [...homeFeatureVoiceLines,...marketVoiceLines,...pizzaVoiceLines,...roverVoiceLines,...arcadeVoiceLines]) assertRecording(cue);
  for(const group of directory(()=>({}))) for(const game of group.games)
    assert.ok(lines[game.cue]?.src, game.id+' is missing '+game.cue);
  assert.equal(lines['map-pin-classroom-shopping'].speaker,'luma');
  assert.equal(lines['map-pin-skills-programming'].speaker,'roni');
  for(const id of ['home','home-resume','find-game']) assert.equal(lines[id].speaker,'kepler');
});

test('the home, book and account guides introduce the current name using versioned speech', () => {
  for (const [id, speaker] of Object.entries({ home:'kepler', book:'luma', 'account-gate':'roni', 'account-recovery':'roni' })) {
    assert.equal(lines[id].speaker, speaker);
    assert.match(lines[id].text, /משחוק/);
    assert.match(lines[id].src, /\.([a-f0-9]{16})\.mp3$/);
  }
});

test('each science chapter, topic index and station list has its own narrated guide', () => {
  const expected = new Set();
  for (const [area, chapters] of Object.entries(scienceVoyages)) {
    const parts = [...chapters.map((_, index) => index + 1), 'topics', 'stations'];
    for (const part of parts) expected.add('voyage-' + area + '-' + part);
  }
  assert.deepEqual(new Set(scienceVoyageVoiceLines.map(guide => guide.id)), expected);
  for (const guide of scienceVoyageVoiceLines) {
    assert.equal(guide.speaker, guide.id.startsWith('voyage-physics-') ? 'nitza' : 'lyra');
    assertRecording(guide);
  }
  assert.equal(new Set(scienceVoyageVoiceLines.map(guide => lines[guide.id].src)).size, expected.size);
});

test('each hidden activity has an optional cast recording for play and another for its earned discovery', () => {
  for (const secret of secrets) {
    for (const discovered of [false, true]) {
      const guide = secretNarration(secret, discovered);
      assert.equal(guide.speaker, secret.character);
      assert.equal(guide.auto, false);
      assert.ok(guide.text.includes(discovered ? secret.discovery : secret.invitation));
      assertRecording(guide);
    }
  }
});

test('Kepler introduces both routes in each math world and voices the found collection', () => {
  for (const world of ['sequence', 'operation', 'machine', 'path']) {
    const intro = lines['math-routes-' + world];
    assert.equal(intro?.speaker, 'kepler');
    assert.match(intro.text, /בחידות הכוכב/);
    assert.match(intro.text, /במשימת השטח/);
  }
  assertRecording({ id: 'secret-pocket', speaker: 'kepler',
    text: 'כאן נשמרות המציאות שכבר גילית. בחרי אחת כדי לשחק בה שוב.' });
});

test('each library card, quiz and earned explanation has its own matching cast recording', () => {
  for (const fact of [...natureFacts, ...inventionFacts, ...peopleFacts]) {
    for (const stage of ['know', 'quiz', 'why']) assertRecording(knowledgeNarration(fact, stage));
    if (Object.hasOwn(everyday, fact.id))
      assertRecording({ id: 'try-' + fact.id, speaker: topicSpeakers[fact.topic], text: everyday[fact.id].text });
  }
});

test('every companion line and game mission has the matching character and packaged audio', () => {
  const guides = [...companionLines, ...knowledgeGuideLines, ...fiveVoices, ...fiveRoadGuides, ...feelingsGuideLines, ...mathTransferLines, ...timesVoices];
  for (const { id, character: speaker, text } of guides)
    assertRecording({ id, speaker, text });
  assert.equal(lines['academy-stars']?.speaker, 'lyra');
});

test('each optional encounter, algebra move and lever outcome speaks its visible hint', () => {
  for (const guide of encounterVoiceLines) assertRecording(guide);
  for (const problem of transferProblems) {
    assertRecording({id:problem.id+'-move', speaker:'kepler', text:algebraHint(problem)[0]});
  }
  for (const [outcome,text] of Object.entries(leverVoice)) {
    assertRecording({id:'lever-yard-'+outcome, speaker:'nitza', text});
  }
});

test('each worked math example, balance operation and independent solving step has its own Kepler recording', () => {
  const phases = ['equation', 'operation', 'value', 'peek', 'tip', 'guided', 'retry', 'proof', 'summary', 'glossary'];
  const steps = [...balanceVoiceLines, ...walkthroughVoiceLines,
    ...phases.map(phase => fiveVoices.find(line => line.id === 'five-phase-' + phase))];
  const urls = new Set();
  for (const { id, character, text } of steps) {
    assert.equal(character, 'kepler', id);
    assertRecording({ id, speaker: character, text });
    urls.add(lines[id].src);
  }
  assert.equal(urls.size, steps.length, 'Each step resolves to its own recorded words');
});

test('every novice mission, picture legend, prediction and observed outcome plays its own Kepler cue', () => {
  const intros = [...Object.values(orientationContent),
    ...[0, 1, 2].map(level => balanceOrientation(level)), balanceOrientation(0, 'free')];
  const authored = new Map([...orientationVoiceLines, ...balanceFirstVoiceLines].map(line => [line.id, line]));
  const used = new Set();
  for (const scene of intros) {
    const { mission, try: prediction, feedback } = scene.voice;
    assert.equal(feedback.length, scene.choices.length);
    const terms = scene.legend.map(term => term.voiceId);
    assert.equal(scene.voice.legend, terms[0], mission);
    const ids = [mission, ...terms, prediction, ...feedback];
    assert.equal(new Set(ids).size, ids.length, mission);
    for (const id of ids) {
      const cue = authored.get(id);
      assert.equal(cue?.character, 'kepler', id);
      assertRecording({ id, speaker: cue.character, text: cue.text });
      used.add(id);
    }
  }
  const firstBalanceFrame = balanceLesson(makeFiveProblem('balance', 0, 7))[0];
  const bridge = authored.get(firstBalanceFrame.voiceId);
  assert.equal(bridge?.id, 'five-first-balance-to-x');
  assertRecording({ id: bridge.id, speaker: 'kepler', text: bridge.text });
  used.add(bridge.id);
  assert.deepEqual(used, new Set(authored.keys()), 'Every primer cue belongs to a playable scene');
});

test('each real-life math story has a separate opening recording before symbolic choices', () => {
  for (const p of transferProblems) {
    const id = p.id + '-story';
    assertRecording({ id, speaker: 'kepler', text: p.title + '. ' + p.story + ' ' + p.question });
    assert.notEqual(lines[id].src, lines[p.id].src, id);
    assert.notEqual(lines[id].src, lines[p.id + '-why'].src, id);
  }
});

test('each ordered multiplication has a question-only recording and a separate product recording', () => {
  for (let left = 1; left <= 10; left++) {
    for (let right = 1; right <= 10; right++) {
      const key = left + 'x' + right;
      const prompt = lines['times-q-' + key], answer = lines['times-a-' + key];
      assert.match(prompt.text, /^כמה זה [א-ת]+ כפול [א-ת]+\?$/);
      assert.match(answer.text, / שווה /);
      assert.notEqual(prompt.src, answer.src, key);
    }
  }
});

test('the account guide explains sign-in and speaks the gate and recovery options', () => {
  const texts = {
    account: 'כאן רוני. כדי לשחק ולהמשיך מאותו מקום בכל מכשיר, נכנסות עם הכינוי והסיסמה. בפעם הראשונה אפשר ליצור חשבון חדש.',
    'account-gate': 'ברוכות הבאות למשחוק! לחצי על הכפתור וניפגש בכניסה לחשבון. המשחק שבחרת יחכה לך שם.',
    'account-register': 'בחרי כינוי, ואז סיסמה שיש בה לפחות שישה תווים. זכרי אותם כדי שתוכלי לחזור למשחק.',
    'account-recovery': 'שכחת את שם המשתמש או את הסיסמה? אפשר להתקשר עם הורה לצוות משחוק. לחיצה על מספר הטלפון תפתח את החייגן.',
  };
  for (const [id, text] of Object.entries(texts)) assertRecording({ id, text, speaker: 'roni' });
});

test('two-player activities have matching character recordings for their instructions and story snippets', () => {
  for (const { id, voice: speaker, text } of duoVoiceLines) assertRecording({ id, speaker, text });
});

test('every perspective, spoken exchange and optional fictional story teaser has the authored narrator and text', () => {
  for (const { id, character: speaker, text } of middotVoiceLines) assertRecording({ id, speaker, text });
});

test('Luma reads only the ending shown for the selected response', () => {
  for (const story of feelingCases) {
    const recordings = story.responses.map((response, index) => {
      const id = 'feelings-' + reflectionCue(story.id, index);
      assertRecording({ id, speaker: 'luma', text: response.effect });
      return lines[id].src;
    });
    assert.equal(new Set(recordings).size, story.responses.length, story.id);
  }
});

test('Roni can explain the beacon minigame and its step mode', () => {
  assertRecording({ id: 'entry-beacon', speaker: 'roni', text: 'כאן רוני מתחנת הקשר! מצאי את חלון הקליטה על הסרגל. כשהסמן נכנס לתוכו, הקישי על רווח או על כפתור השידור. שלושה אותות יגלו מסר מהירח. אפשר גם לבחור במצב צעדים ולהתקדם לחיצה אחת בכל פעם.' });
});

test('recorded reasoning, English and classroom questions match the actual option set', async () => {
  for (const domain of ['logic','english-words','english-radio','class-clock','class-measure']) {
    const { items } = await research[domain].load();
    for (const item of items) {
      const question = { ...item, domain };
      for (const spoken of [recordedQuestion(question), recordedExplanation(question)]) {
        assert.equal(lines[spoken.id]?.text, spoken.text, spoken.id);
        assert.equal(lines[spoken.id].speaker, spoken.speaker);
      }
    }
  }
});

test('guide prompts keep the six characters distinct and English acting directions out of the spoken text', async () => {
  const { voiceProfiles, recordingPlan } = await import('../scripts/voice-profiles.mjs');
  const { trailVoices } = await import('../science-trail.js');
  assert.deepEqual(new Set(Object.keys(voiceProfiles)), speakers);
  const ids = new Set();
  for (const [speaker, [id, cue, description]] of Object.entries(voiceProfiles)) {
    ids.add(id);
    const line = {speaker, text:'לאיזו תחנה נמשיך?'};
    const plan = recordingPlan(line);
    assert.doesNotMatch(description, /[א-ת]/);
    assert.equal(plan.description, description);
    assert.deepEqual(plan.synthesis, {voice_id:id, model_id:'eleven_v4', prompt:'[' + cue + '] ' + line.text});
    assert.throws(() => recordingPlan(line, 'לקרוא לאט'));
  }
  assert.equal(ids.size, speakers.size);
  for (const clip of Object.values(trailVoices)) assertRecording(clip);
  for (const id of ['journey-math','journey-verbal','five-road-trail','typing-guide-1','typing-guide-2','typing-guide-3','typing-guide-4','typing-guide-5']) {
    assert.equal(lines[id].speaker, id.startsWith('typing-') ? 'roni' : 'kepler');
    assert.match(lines[id].src,/assets\/guides\//);
  }
});

test('the puzzle club and its maps use the recorded Kepler cues',async()=>{
  const { voiceFor } = await import('../mind-prompts.js');
  const { rules } = await import('../mind-rules.js');
  const { spatial } = await import('../mind-spatial.js');
  for (const [id,clip] of Object.entries(voiceFor([...rules,...spatial]))) assertRecording({id,...clip});
});

test('the spoken form of the portal name never leaks into captions or unrelated Hebrew words', async () => {
  const { recordingPlan } = await import('../scripts/voice-profiles.mjs');
  const clips = Object.values(lines).filter(line => line.text.includes('משחוק'));
  assert.ok(clips.length >= 5);
  for (const line of clips) {
    const { prompt } = recordingPlan(line).synthesis;
    assert.ok(prompt.includes('מִסְחוּק'));
    assert.ok(!prompt.includes('משחוק'));
    assert.ok(prompt.endsWith(globalThis.AstroHebrewSpeech(line.text)));
  }
  const sample='משחק, במשחק, משחוקות ושחייה';
  assert.equal(globalThis.AstroHebrewSpeech(sample),sample);
  assert.equal(globalThis.AstroHebrewSpeech('למשחוק! במשחוק?'), 'לְמִסְחוּק! בְּמִסְחוּק?');
  assert.ok(!Object.values(lines).some(({text})=>text.includes('מִסְחוּק')));
});

test('the arcade instructions match the recordings and the library invites continuous reading', async () => {
  const { games } = await import('../arcade-room.js');
  for (const [id,game] of Object.entries(games)) {
    assert.equal(lines['arcade-'+id].text,game.goal);
    assert.match(game.goal,/מורידה לב/);
    assert.match(lines['arcade-'+id+'-end'].text,/הלב האחרון/);
  }
  assert.match(games.reef.goal, /הובילי את הצב לפנינים.*מדוזה או בזרועות שלה.*מגן כחול/);
  assert.doesNotMatch(lines['comic-library'].text, /יום|מחר/);
  assert.ok(!lines['comic-wait']);
});
