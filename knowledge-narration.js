import { spokenChoices } from './spoken-choices.js';

export const topicSpeakers = Object.freeze({
  life: 'luma', earth: 'nitza', ocean: 'lyra',
  space: 'lyra', invention: 'roni', patterns: 'kepler',
  people: 'luma', culture: 'pip', heritage: 'kepler',
});

function sentences(parts) {
  return parts.map(part => /[.!?…]$/.test(part) ? part : part + '.').join(' ');
}

export function knowledgeNarration(fact, stage = 'know') {
  const speaker = topicSpeakers[fact.topic];
  let text;
  switch (stage) {
    case 'know': text = sentences([fact.title, fact.body]); break;
    case 'quiz':
      text = fact.question + ' ' + spokenChoices(fact.answers, 'הקשיבי לשלוש האפשרויות ובחרי תשובה אחת');
      break;
    case 'why': text = fact.why; break;
    default: throw new RangeError('Unknown knowledge voice stage: ' + stage);
  }
  return { id: stage + '-' + fact.id, speaker, text };
}
