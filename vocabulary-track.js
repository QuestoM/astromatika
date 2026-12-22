export const vocabularyTrack = {
  title: 'אטלס המילים של פיפ', href: '#english-vocabulary', area: 'english', style: 'vocabulary',
  storage: 'astromatika.vocabulary.v1', total: 5000, art: 'word-archive.webp',
  // The city map opens with the game alone. The 5,000 words start on their way
  // at the same time, and the first card that needs them waits for them.
  loader: async () => {
    const words = () => import('./vocabulary-library.js');
    words().catch(() => {});
    const {mountVocabulary} = await import('./vocabulary-game.js');
    return (root, api) => mountVocabulary(root, api, words);
  },
  resumeHref: () => '#english-vocabulary/resume',
  summary(state) {
    const records = Object.entries(state.words || {});
    const done = records.filter(([id, word]) => !id.startsWith('custom-') && word.stage >= 4).length;
    const label = done === 1 ? 'מילה אחת בחזרה לטווח ארוך' : done + ' מילים בחזרה לטווח ארוך';
    const lists = Object.values(state.lists || {}).filter(list => !list.deleted).length;
    return {done, label, started: Boolean(records.length || lists || state.last),
      detail: records.length ? 'מילים שפגשנו · ' + records.length : lists ? 'רשימות מילים אישיות · ' + lists : '',
      resume: !!state.run, journal: state.run ? 'להמשיך מהכרטיס השמור' :
        state.last?.tried ? 'תשובות נכונות בסיבוב האחרון · ' + state.last.right + ' מתוך ' + state.last.tried :
          state.last?.cards ? 'כרטיסיות בסיבוב האחרון · ' + state.last.cards : null};
  },
};
