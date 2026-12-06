import { scienceConcepts } from './science-glossary.js';
import { scienceUnits } from './science-units.js';
import { scienceTipPreview } from './science-tip-previews.js';

// These are the glossary subjects, measured units and temperature scales in the
// observatory. Lyra explains them there in her own voice, at either depth.
const observatoryTerms = new Set([
  'spectrum', 'light-wavelength', 'absolute-zero', 'unit-kelvin', 'unit-celsius',
  'unit-nanometer', 'unit-degree', 'unit-minute', 'unit-percent',
]);

export function scienceTipNarration(term, expanded, area) {
  // Temperature has both a glossary trigger and a unit symbol. Both show the
  // same short meaning and the same deeper explanation of the temperature scale.
  const key = term === 'kelvin' || term === 'celsius' ? 'unit-' + term : term;
  const isUnit = key.startsWith('unit-');
  const name = isUnit ? key.slice(5) : key;
  const entry = isUnit ? scienceUnits[name] : scienceConcepts[name];
  if (!entry) return;

  const scale = key === 'unit-kelvin' || key === 'unit-celsius';
  const text = expanded ? (scale ? scienceConcepts[name].more : entry.more) : scienceTipPreview(key);
  if (!text) return;

  if (area === 'astronomy' && observatoryTerms.has(key)) {
    return { id: 'tip-astro-' + key + (expanded ? '-more' : ''), speaker: 'lyra', text };
  }
  const deepId = (isUnit && !scale ? 'unit-' : 'concept-') + name + '-more';
  return { id: expanded ? deepId : 'tip-' + key, speaker: 'nitza', text };
}

export const observatoryTipVoiceLines = [...observatoryTerms].flatMap(term => [
  scienceTipNarration(term, false, 'astronomy'),
  scienceTipNarration(term, true, 'astronomy'),
]);
