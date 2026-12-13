import { spokenChoices } from './spoken-choices.js';
import { energyObservations } from './physics-observations-energy.js';
import { motionObservations } from './physics-observations-motion.js';
import { waveObservations } from './physics-observations-waves.js';

export const physicsObservations = { ...motionObservations, ...waveObservations, ...energyObservations };

export function observationNarration(sceneId, kind) {
  const task = physicsObservations[sceneId];
  let text = task[kind];
  if (kind === 'question' || kind === 'clue') {
    const options = spokenChoices(task.choices, 'הסתכלי במכשיר ובחרי את התיאור שמתאים למה שאת רואה');
    const clue = kind === 'clue' ? task.clue + ' ' : '';
    text = clue + task.prompt + ' ' + options;
  }
  return { id: 'physics-observe-' + sceneId + '-' + kind, speaker: 'nitza', text };
}

// Keep the same 2:1 world window as the full instrument. Pad the measured
// feature on all sides and keep the magnified window inside the drawing.
export function observationWindow([x, y, width, height]) {
  const w = Math.min(800, Math.max(230, width + 40, 2 * (height + 30)));
  const h = w / 2;
  return [Math.max(0, Math.min(800 - w, x + width / 2 - w / 2)),
    Math.max(0, Math.min(400 - h, y + height / 2 - h / 2)), w, h];
}
