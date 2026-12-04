export const vocabularyTrack = {
  title: 'אטלס המילים של פיפ', href: '#english-vocabulary', area: 'english', style: 'vocabulary',
  storage: 'astromatika.vocabulary.v1', total: 5000, art: 'word-archive.webp',
  loader: async () => {
    const [{mountVocabulary}, {vocabulary}] = await Promise.all([import('./vocabulary-game.js'), import('./vocabulary-data.js')]);
    return (root, api) => mountVocabulary(root, api, vocabulary);
  },
  resumeHref: () => '#english-vocabulary/resume',
  summary(state) {
    const records = Object.entries(state.words || {});
    const done = records.filter(([id, word]) => !id.startsWith('custom-') && word.stage >= 4).length;
    const label = done + ' מילים בחזרה לטווח ארוך';
    const lists = Object.values(state.lists || {}).filter(list => !list.deleted).length;
    return {done, label, started: Boolean(records.length || lists || state.last),
      detail: records.length ? 'מילים שפגשנו · ' + records.length : lists ? 'רשימות מילים אישיות · ' + lists : '',
      resume: !!state.run, journal: state.run ? 'להמשיך מהכרטיס השמור' :
        state.last?.tried ? 'תשובות נכונות בסיבוב האחרון · ' + state.last.right + ' מתוך ' + state.last.tried :
          state.last?.cards ? 'כרטיסיות בסיבוב האחרון · ' + state.last.cards : null};
  },
};
