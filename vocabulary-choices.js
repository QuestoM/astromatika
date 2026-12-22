import { cityPhrases } from './vocabulary-phrases.js';
import { contextSentence } from './vocabulary-engine.js';
import { spokenChoices } from './spoken-choices.js';

// Build the allow-list from the published atlas and scenes, never from the
// saved round. Private lists, free answers and feedback stay out of the reader.
export function vocabularyChoiceReader(inventory) {
  const entries = new Map(inventory.map(entry => [entry.id,entry]));
  const english = new Set(inventory.map(entry => entry.en));
  const hebrew = new Set(inventory.map(entry => entry.he));
  const meanings = new Set(Object.values(cityPhrases).map(scene => scene.meaning));
  for (const { foils = [] } of [...inventory, ...Object.values(cityPhrases)]) {
    for (const foil of foils) english.add(foil);
  }
  return function choices(run, afterWord = false) {
    const c = run?.current;
    if (run?.source !== 'core' || run.listId || c?.phase !== 'prompt' || !c.options?.length) return;
    const word = entries.get(c.key);
    if (!word) return;
    const city = run.visit && cityPhrases[word.en];
    const allowed = c.mode === 'context' || c.mode === 'word' ? english : city ? meanings : hebrew;
    if (!c.options.every(value => allowed.has(value))) return;
    if (city && c.mode === 'listen') {
      // The English clip itself is the puzzle. Never recite its gloss or clue.
      return spokenChoices(c.options, 'בחרי מה פיפ התכוון לומר');
    }
    if (c.mode === 'listen' || c.mode === 'meaning') {
      const prompt = afterWord ? '' : word.en + '. ';
      return prompt + spokenChoices(c.options, 'בחרי את הפירוש של המילה ששמעת');
    }
    if (c.mode === 'word') {
      return spokenChoices(c.options, 'בחרי את המילה באנגלית שפירושה ' + word.he);
    }
    if (c.mode === 'context') {
      const gap = city ? city.gap : contextSentence(word);
      if (!gap?.includes('____')) return;
      return 'במקום המילה החסרה תשמעי בְּלַנְק. ' + gap.replaceAll('____', 'blank') + ' ' +
        spokenChoices(c.options, 'בחרי את המילה שתשלים את המשפט');
    }
  };
}
