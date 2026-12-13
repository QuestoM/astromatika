import { spokenChoices } from './spoken-choices.js';
import { scienceChoiceOrder } from './science-engine.js';
import { scienceLessons } from './science-lessons.js';
import { observationNarration } from './physics-observations.js';
import { scienceFieldVoiceLines } from './science-field-notes.js';
import { ideas } from './science-ideas.js';
import { stationLine } from './station-narration.js';

const fieldLines = new Map(scienceFieldVoiceLines.map(line => [line.id, line]));

function spokenMeasurement(line) {
  return line.replaceAll('מ׳/שנ׳', 'מטר לשנייה').replaceAll('מ׳/ש׳', 'מטר לשנייה')
    .replaceAll('מ׳ לשנייה', 'מטר לשנייה').replaceAll(' מ׳', ' מטר').replaceAll('שנ׳', 'שניות')
    .replaceAll('ק״ג/מ״ק', 'קילוגרם למטר מעוקב').replaceAll('ק״ג', 'קילוגרם')
    .replaceAll('ס״מ', 'סנטימטר').replaceAll('י״א', 'יחידות אסטרונומיות')
    .replaceAll('Hz', 'הרץ').replaceAll('Ω', 'אוהם').replace(/(\d) K\b/g, '$1 קלווין')
    .replace(/(\d) A\b/g, '$1 אמפר').replaceAll('°C', ' מעלות צלזיוס')
    .replaceAll('°', ' מעלות').replaceAll('%', ' אחוז').replaceAll(' · ', '. ');
}

export function scienceVoice({ area, scene, book, notebookScene, overlay, lesson, run, listening, locked }) {
  const speaker = area === 'physics' ? 'nitza' : 'lyra';
  const line = (phase, auto = true) => stationLine(area + '-' + phase, speaker, auto);
  const authored = (id, text, auto = true, guide) => ({
    id, text, speaker, auto, ...(guide ? { guideId: area + '-' + guide } : {}),
  });
  if (locked) return line('locked');
  if (listening) return { id: area + '-receiver', speaker, text: '', silent: true };
  if (book || overlay === 'book') {
    if (!notebookScene) return line('notebook');
    return authored(area + '-' + notebookScene.id + '-fact', notebookScene.fact.text, true, 'notebook');
  }
  if (!scene) {
    const id = 'area-' + area;
    return authored(id, globalThis.AstroVoiceLines?.[id]?.text || 'בחרי תחנה ונתחיל בחקירה.');
  }
  const stationId = area + '-' + scene.id;
  if (overlay === 'model') return authored(stationId + '-model', spokenMeasurement(ideas[scene.id] + ' ' + scene.modelNote));
  if (overlay === 'fact') return authored(stationId + '-fact', scene.fact.text);
  if (overlay === 'first-reading') return line('measurement-review');
  if (overlay === 'compare') return line('compare');
  const challenge = run && scene.challenges[run.index];
  if (overlay === 'hint' && challenge) {
    const firstHint = scene.challenges.findIndex((other) => other.hint === challenge.hint);
    return authored(stationId + '-hint-' + firstHint, spokenMeasurement(challenge.hint));
  }
  if (lesson) {
    if (area === 'physics' && (lesson.phase === 'reading' || lesson.phase === 'readback')) {
      const kind = lesson.phase === 'readback' ? 'explain' : lesson.readingClue ? 'clue' : 'question';
      return { ...observationNarration(scene.id, kind), auto: true };
    }
    if (lesson.phase === 'landmark' || lesson.phase === 'check') {
      const part = lesson.phase === 'landmark' ? 'landmark' : lesson.revisit ? 'clue' : 'question';
      const field = fieldLines.get('field-' + scene.id + '-' + part);
      return authored(field.id, field.text);
    }
    if (lesson.phase === 'repeat') return line('repeat');
    const step = lesson.phase === 'observe' ? 'look' : lesson.phase;
    return authored('tour-' + scene.id + '-' + step, scienceLessons[scene.id][step]);
  }
  if (!run) return line('free');
  if (run.phase === 'reveal') return line('repeat');
  if (run.phase === 'tune') return authored(stationId + '-adjust-' + run.index, spokenMeasurement(challenge.task), true, 'tune');
  if (run.phase === 'predict') {
    const clue = challenge.observation ? 'המדידה המסתורית. ' + challenge.observation + '. ' : '';
    const instruction = challenge.kind === 'mystery' ? 'היעזרי במדידה ובחרי איזה מצב מתאים לה'
      : challenge.kind === 'transfer' ? 'היעזרי במה שגילית בניסוי ובחרי תשובה למקרה החדש'
      : 'בחרי את התחזית שלך לפני שנבדוק אותה בניסוי';
    const options = scienceChoiceOrder(challenge).map(index => challenge.choices[index]);
    const prompt = clue + challenge.predict + ' ' + spokenChoices(options, instruction);
    return authored(stationId + '-predict-' + run.index, spokenMeasurement(prompt), true, challenge.kind === 'mystery' ? 'mystery' : 'predict');
  }
  if (run.phase === 'result') return authored(stationId + '-explain-' + run.index, spokenMeasurement(challenge.why), true, 'result');
  return line(run.phase);
}
